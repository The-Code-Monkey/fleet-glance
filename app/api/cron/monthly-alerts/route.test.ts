// @vitest-environment node
import { afterEach, beforeEach, type Mock, vi } from "vitest";

import { env } from "@/lib/env";
import { firstCall, parseEmailPayload, parseResponseJson } from "@/lib/mock";

import { GET, POST } from "./route";

type FetchProcedure = (input: RequestInfo | URL, init: RequestInit) => Promise<Response>;

type MonthlyAlertResult = { results: { email: string; isOk: boolean }[]; sent: number };

const recipient = {
  email: "fleet@example.co.uk",
  items: [{ dueDate: "14 Mar 2025", item: "MOT", registration: "LK21 XPT", vehicle: "Ford Transit Custom" }],
};

function bodyRequest(payload: unknown, authorization?: string) {
  const headers: { [key: string]: string } = { "Content-Type": "application/json" };

  if (authorization !== undefined) {
    headers.authorization = authorization;
  }

  return new Request("http://localhost/api/cron/monthly-alerts", {
    body: JSON.stringify(payload),
    headers,
    method: "POST",
  });
}

function expectResendAlert(fetchMock: Mock<FetchProcedure>, to: string, subject: string) {
  const [, init] = firstCall(fetchMock);

  expect(firstCall(fetchMock)[0]).toBe("https://api.resend.com/emails");
  expect(init.method).toBe("POST");
  expect(init.headers).toEqual({ Authorization: "Bearer re_key", "Content-Type": "application/json" });

  const payload = parseEmailPayload(init.body);

  expect(payload.from).toBe("FleetGlance <alerts@alerts.example.co.uk>");
  expect(payload.to).toEqual([to]);
  expect(payload.subject).toBe(subject);
  expect(payload.html).toContain("<html>");
  expect(payload.text).toContain("LK21 XPT");
}

describe("/api/cron/monthly-alerts", () => {
  const originalCron = env("CRON_SECRET");
  const originalApi = env("RESEND_API_KEY");
  const originalDomain = env("RESEND_EMAIL_DOMAIN");

  beforeEach(() => {
    process.env.CRON_SECRET = "";
    process.env.RESEND_API_KEY = "";
  });

  afterEach(() => {
    for (const [key, value] of Object.entries({
      CRON_SECRET: originalCron,
      RESEND_API_KEY: originalApi,
      RESEND_EMAIL_DOMAIN: originalDomain,
    })) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }

    vi.unstubAllGlobals();
  });

  describe("GET", () => {
    it("reports the job is ready when no secret is configured", async () => {
      delete process.env.CRON_SECRET;

      const response = GET(new Request("http://localhost/api/cron/monthly-alerts"));

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({ sent: 0 });
    });

    it("rejects requests without the bearer token when a secret is set", async () => {
      process.env.CRON_SECRET = "secret123";

      const response = GET(new Request("http://localhost/api/cron/monthly-alerts"));

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
    });

    it("accepts the correct bearer token", () => {
      process.env.CRON_SECRET = "secret123";

      const response = GET(
        new Request("http://localhost/api/cron/monthly-alerts", { headers: { authorization: "Bearer secret123" } })
      );

      expect(response.status).toBe(200);
    });
  });

  describe("POST", () => {
    it("rejects unauthorized requests when a secret is set", async () => {
      process.env.CRON_SECRET = "secret123";

      const response = await POST(bodyRequest({ recipients: [recipient] }));

      expect(response.status).toBe(401);
    });

    it("returns sent zero when there are no recipients", async () => {
      const response = await POST(bodyRequest({}));

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ sent: 0 });
    });

    it("returns sent zero when the request body is not valid JSON", async () => {
      const request = new Request("http://localhost/api/cron/monthly-alerts", {
        body: "not-json",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const response = await POST(request);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ sent: 0 });
    });

    it("returns 503 when the email service is not configured", async () => {
      delete process.env.RESEND_API_KEY;

      const response = await POST(bodyRequest({ recipients: [recipient] }));

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({ error: "Email service is not configured" });
    });

    it("sends emails via Resend and counts successful sends", async () => {
      process.env.RESEND_API_KEY = "re_key";
      process.env.RESEND_EMAIL_DOMAIN = "alerts.example.co.uk";

      const fetchMock = vi
        .fn<FetchProcedure>()
        .mockResolvedValueOnce(new Response(null, { status: 200 }))
        .mockResolvedValueOnce(new Response(null, { status: 400 }));

      vi.stubGlobal("fetch", fetchMock);

      const response = await POST(
        bodyRequest({ recipients: [recipient, { email: "second@example.co.uk", items: [] }] })
      );

      expect(response.status).toBe(200);

      const json = await parseResponseJson<MonthlyAlertResult>(response);

      expect(json.sent).toBe(1);
      expect(json.results).toEqual([
        { email: "fleet@example.co.uk", isOk: true },
        { email: "second@example.co.uk", isOk: false },
      ]);

      expect(fetchMock).toHaveBeenCalledTimes(2);

      expectResendAlert(fetchMock, "fleet@example.co.uk", "1 fleet item needs your attention");
    });

    it("uses the default email domain when none is configured", async () => {
      process.env.RESEND_API_KEY = "re_key";
      delete process.env.RESEND_EMAIL_DOMAIN;

      const fetchMock = vi.fn<FetchProcedure>().mockResolvedValue(new Response(null, { status: 200 }));

      vi.stubGlobal("fetch", fetchMock);

      await POST(bodyRequest({ recipients: [recipient] }));

      const [, init] = firstCall(fetchMock);
      const payload = parseEmailPayload(init.body);

      expect(payload.from).toBe("FleetGlance <alerts@fleetglance.co.uk>");
    });
  });
});
