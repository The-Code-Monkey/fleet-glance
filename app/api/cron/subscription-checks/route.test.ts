// @vitest-environment node
import { afterEach, beforeEach, type Mock, vi } from "vitest";

import { env } from "@/lib/env";
import { firstCall, parseEmailPayload } from "@/lib/mock";

import { GET } from "./route";

type FetchProcedure = (input: RequestInfo | URL, init: RequestInit) => Promise<Response>;

const accountsSelectMock = vi.fn();
const profilesSelectMock = vi.fn();
const subscriptionsListMock = vi.fn().mockResolvedValue({ data: [] });

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => (table === "accounts" ? { select: accountsSelectMock } : { select: profilesSelectMock }),
  }),
}));

vi.mock("stripe", () => ({
  Stripe: class {
    get subscriptions() {
      return { list: subscriptionsListMock };
    }
  },
}));

function expectAlertPayload(fetchMock: Mock<FetchProcedure>, to: string) {
  const [, init] = firstCall(fetchMock);

  expect(firstCall(fetchMock)[0]).toBe("https://api.resend.com/emails");
  expect(init.headers).toEqual({ Authorization: "Bearer re_key", "Content-Type": "application/json" });

  const payload = parseEmailPayload(init.body);

  expect(payload.from).toBe("FleetGlance <alerts@alerts.example.co.uk>");
  expect(payload.to).toEqual([to]);
  expect(payload.subject).toContain("payment");
  expect(payload.html).toContain("Pro plan");
  expect(payload.text).toContain("Pro plan");
}

const originalCron = env("CRON_SECRET");
const originalApi = env("RESEND_API_KEY");
const originalDomain = env("RESEND_EMAIL_DOMAIN");
const originalStripe = env("STRIPE_SECRET_KEY");

const accounts = [{ account_type: "pro", id: "acct-1", stripe_customer_id: "cus_123" }];
const owners = [{ account_id: "acct-1", email: "fleet@example.co.uk" }];

function setUpPaidAccount() {
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.RESEND_API_KEY = "re_key";
  accountsSelectMock.mockReturnValue({
    neq: vi.fn().mockReturnValue({ is: vi.fn().mockResolvedValue({ data: accounts }) }),
  });
  profilesSelectMock.mockReturnValue({
    in: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: owners }) }),
  });
}

describe("/api/cron/subscription-checks", () => {
  beforeEach(() => {
    process.env.CRON_SECRET = "";
    process.env.RESEND_API_KEY = "";
    process.env.STRIPE_SECRET_KEY = "";
    accountsSelectMock.mockReset();
    profilesSelectMock.mockReset();
  });

  afterEach(() => {
    for (const [key, value] of Object.entries({
      CRON_SECRET: originalCron,
      RESEND_API_KEY: originalApi,
      RESEND_EMAIL_DOMAIN: originalDomain,
      STRIPE_SECRET_KEY: originalStripe,
    })) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }

    vi.unstubAllGlobals();
  });

  it("rejects requests without the bearer token when a secret is set", async () => {
    process.env.CRON_SECRET = "secret123";

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("returns 503 when stripe is not configured", async () => {
    delete process.env.STRIPE_SECRET_KEY;

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: "Stripe is not configured" });
  });

  it("returns 503 when the email service is not configured", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    delete process.env.RESEND_API_KEY;

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: "Email service is not configured" });
  });

  it("reports checked and sent counts when no subscriptions need attention", async () => {
    setUpPaidAccount();
    process.env.RESEND_EMAIL_DOMAIN = "alerts.example.co.uk";

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ affected: 0, checked: 1, sent: 0 });
    expect(subscriptionsListMock).toHaveBeenCalledWith({ customer: "cus_123", status: "all" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("emails the owner of an account with a past-due subscription", async () => {
    setUpPaidAccount();
    process.env.RESEND_EMAIL_DOMAIN = "alerts.example.co.uk";
    subscriptionsListMock.mockResolvedValue({ data: [{ status: "past_due" }] });

    const fetchMock = vi.fn<FetchProcedure>().mockResolvedValue(new Response(null, { status: 200 }));

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ affected: 1, checked: 1, sent: 1 });

    expect(fetchMock).toHaveBeenCalledTimes(1);

    expectAlertPayload(fetchMock, "fleet@example.co.uk");
  });

  it("uses the default email domain when none is configured", async () => {
    setUpPaidAccount();
    delete process.env.RESEND_EMAIL_DOMAIN;
    subscriptionsListMock.mockResolvedValue({ data: [{ status: "unpaid" }] });

    const fetchMock = vi.fn<FetchProcedure>().mockResolvedValue(new Response(null, { status: 200 }));

    vi.stubGlobal("fetch", fetchMock);

    await GET(new Request("http://localhost/api/cron/subscription-checks"));

    const [, init] = firstCall(fetchMock);
    const payload = parseEmailPayload(init.body);

    expect(payload.from).toBe("FleetGlance <alerts@fleetglance.co.uk>");
  });

  it("skips accounts without a stripe customer id", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    process.env.RESEND_API_KEY = "re_key";
    accountsSelectMock.mockReturnValue({
      neq: vi.fn().mockReturnValue({ is: vi.fn().mockResolvedValue({ data: [] }) }),
    });

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ affected: 0, checked: 0, sent: 0 });
    expect(subscriptionsListMock).not.toHaveBeenCalled();
  });

  it("excludes cancelled accounts from the scan", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    process.env.RESEND_API_KEY = "re_key";

    const isMock = vi.fn().mockResolvedValue({ data: [] });

    accountsSelectMock.mockReturnValue({ neq: vi.fn().mockReturnValue({ is: isMock }) });

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ affected: 0, checked: 0, sent: 0 });
    expect(accountsSelectMock).toHaveBeenCalledWith("id, account_type, stripe_customer_id");
    expect(isMock).toHaveBeenCalledWith("cancelled_at", null);
  });

  it("skips an affected account that has no owner email", async () => {
    setUpPaidAccount();
    process.env.RESEND_EMAIL_DOMAIN = "alerts.example.co.uk";
    subscriptionsListMock.mockResolvedValue({ data: [{ status: "past_due" }] });
    profilesSelectMock.mockReturnValue({
      in: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: [{ account_id: "acct-1", email: null }] }) }),
    });

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    await expect(response.json()).resolves.toEqual({ affected: 1, checked: 1, sent: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("handles a profile query without any owners", async () => {
    setUpPaidAccount();
    profilesSelectMock.mockReturnValue({
      in: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: null }) }),
    });
    subscriptionsListMock.mockResolvedValue({ data: [{ status: "past_due" }] });

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    await expect(response.json()).resolves.toEqual({ affected: 1, checked: 1, sent: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores an account with no stripe customer id", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    process.env.RESEND_API_KEY = "re_key";
    accountsSelectMock.mockReturnValue({
      neq: vi
        .fn()
        .mockReturnValue({
          is: vi.fn().mockResolvedValue({ data: [{ account_type: "pro", id: "acct-1", stripe_customer_id: null }] }),
        }),
    });
    profilesSelectMock.mockReturnValue({
      in: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: owners }) }),
    });

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/cron/subscription-checks"));

    await expect(response.json()).resolves.toEqual({ affected: 0, checked: 1, sent: 0 });
    expect(subscriptionsListMock).not.toHaveBeenCalled();
  });
});
