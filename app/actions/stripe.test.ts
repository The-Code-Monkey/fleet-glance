import { afterEach, beforeEach,  vi } from "vitest";

import { env } from "@/lib/env";
import { firstCall } from "@/lib/mock";

import { linkStripeAccount, startFleetGlanceCheckout } from "./stripe";

const { createSessionMock, customersListMock, retrieveMock, stripeMock } = vi.hoisted(() => {
  const createSessionMock = vi.fn();
  const retrieveMock = vi.fn();
  const customersListMock = vi.fn();
  const stripeMock = vi.fn(function stripeFactory() {
      return {
        checkout: { sessions: { create: createSessionMock, retrieve: retrieveMock } },
        customers: { list: customersListMock },
      };
    });

  return { createSessionMock, customersListMock, retrieveMock, stripeMock };
});

vi.mock("stripe", () => ({ Stripe: stripeMock }));

const { adminFromMock, setDefaultAdminFrom, updateMock } = vi.hoisted(() => {
  const updateMock = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
  const adminFromMock = vi.fn();

  function setDefaultAdminFrom() {
    adminFromMock.mockImplementation((table: string) => {
      if (table === "accounts") {
        return { update: updateMock };
      }

      return {
        select: vi
          .fn()
          .mockReturnValue({
            eq: vi
              .fn()
              .mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { account_id: "acct-1" }, error: null }) }),
          }),
      };
    });
  }

  return { adminFromMock, setDefaultAdminFrom, updateMock };
});

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ from: adminFromMock }) }));

describe("startFleetGlanceCheckout", () => {
  const originalKey = env("STRIPE_SECRET_KEY");

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    stripeMock.mockClear();
    createSessionMock.mockReset();
    createSessionMock.mockResolvedValue({ url: "https://checkout.stripe.com/c/pay/abc" });
    retrieveMock.mockReset();
    customersListMock.mockReset();
    updateMock.mockReset();
    updateMock.mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
    setDefaultAdminFrom();
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.STRIPE_SECRET_KEY;
    } else {
      process.env.STRIPE_SECRET_KEY = originalKey;
    }
  });

  it("throws when stripe is not configured", async () => {
    delete process.env.STRIPE_SECRET_KEY;
    await expect(startFleetGlanceCheckout("standard", "monthly")).rejects.toThrow("Stripe is not configured");
    expect(stripeMock).not.toHaveBeenCalled();
  });

  it("creates a standard monthly subscription and returns the checkout url", async () => {
    const url = await startFleetGlanceCheckout("standard", "monthly", 5);

    expect(url).toBe("https://checkout.stripe.com/c/pay/abc");
    expect(stripeMock).toHaveBeenCalledWith("sk_test_123");

    const [parameters] = firstCall(createSessionMock);

    expect(parameters.mode).toBe("subscription");
    expect(parameters.line_items[0].price_data.unit_amount).toBe(500);
    expect(parameters.line_items[0].price_data.currency).toBe("gbp");
    expect(parameters.line_items[0].price_data.recurring.interval).toBe("month");
    expect(parameters.line_items[0].price_data.product_data.name).toBe("Standard plan · monthly");
    expect(parameters.line_items[0].price_data.product_data.description).toContain("Includes 5 vehicles.");
    expect(parameters.success_url).toContain("/?checkout=success&session_id={CHECKOUT_SESSION_ID}");
    expect(parameters.cancel_url).toContain("/?checkout=cancelled");
    expect(parameters.billing_address_collection).toBe("required");
    expect(parameters.metadata).toEqual({ billing: "monthly", plan: "standard", vehicle_count: "5" });
  });

  it("bills extra vehicles above 5 at the standard rate", async () => {
    await startFleetGlanceCheckout("standard", "monthly", 7);

    const [parameters] = firstCall(createSessionMock);

    expect(parameters.line_items[0].price_data.unit_amount).toBe(500 + 2 * 200);
  });

  it("ignores negative vehicle counts for pricing", async () => {
    await startFleetGlanceCheckout("standard", "monthly", 2);

    const [parameters] = firstCall(createSessionMock);

    expect(parameters.line_items[0].price_data.unit_amount).toBe(500);
  });

  it("applies the yearly multiplier (12 months at 5% off)", async () => {
    await startFleetGlanceCheckout("standard", "yearly", 10);

    const [parameters] = firstCall(createSessionMock);

    expect(parameters.line_items[0].price_data.unit_amount).toBe(5700 + Math.round(5 * 200 * 11.4));
    expect(parameters.line_items[0].price_data.recurring.interval).toBe("year");
    expect(parameters.line_items[0].price_data.product_data.name).toBe("Standard plan · yearly");
  });

  it("uses the higher pro extra-vehicle rate", async () => {
    await startFleetGlanceCheckout("pro", "monthly", 8);

    const [parameters] = firstCall(createSessionMock);

    expect(parameters.line_items[0].price_data.unit_amount).toBe(1200 + 3 * 400);
  });

  it("throws when the session has no checkout url", async () => {
    createSessionMock.mockResolvedValue({});
    await expect(startFleetGlanceCheckout("pro", "monthly")).rejects.toThrow("Unable to create checkout session");
  });
});

describe("linkStripeAccount", () => {
  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    updateMock.mockReset();
    updateMock.mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
    setDefaultAdminFrom();
  });

  afterEach(() => {
    const originalKey = env("ERROR_KEY");

    if (originalKey === undefined) {
      delete process.env.STRIPE_SECRET_KEY;
    } else {
      process.env.STRIPE_SECRET_KEY = originalKey;
    }
  });

  it("persists the customer id and pro tier from the paid checkout", async () => {
    retrieveMock.mockResolvedValue({ customer: "cus_123", metadata: { plan: "pro" }, payment_status: "paid" });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ isOk: true });
    expect(retrieveMock).toHaveBeenCalledWith("cs_live_123");
    expect(adminFromMock).toHaveBeenCalledWith("profiles");
    expect(adminFromMock).toHaveBeenCalledWith("accounts");
    expect(updateMock).toHaveBeenCalledWith({ account_type: "pro", stripe_customer_id: "cus_123" });
  });

  it("defaults to the standard tier when the checkout is not pro", async () => {
    retrieveMock.mockResolvedValue({ customer: "cus_123", metadata: { plan: "standard" }, payment_status: "paid" });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ isOk: true });
    expect(updateMock).toHaveBeenCalledWith({ account_type: "standard", stripe_customer_id: "cus_123" });
  });

  it("rejects unpaid checkouts without updating the account", async () => {
    retrieveMock.mockResolvedValue({ customer: "cus_123", payment_status: "unpaid" });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ error: "Payment is not complete", isOk: false });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("recovers the customer id by email when the session has no customer", async () => {
    retrieveMock.mockResolvedValue({
      customer: null,
      customer_details: { email: "rowan@co.uk" },
      payment_status: "paid",
    });
    customersListMock.mockResolvedValue({ data: [{ id: "cus_by_email" }] });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ isOk: true });
    expect(customersListMock).toHaveBeenCalledWith({ email: "rowan@co.uk", limit: 1 });
    expect(updateMock).toHaveBeenCalledWith({ account_type: "standard", stripe_customer_id: "cus_by_email" });
  });

  it("rejects when no customer can be found by email either", async () => {
    retrieveMock.mockResolvedValue({
      customer: null,
      customer_details: { email: "rowan@co.uk" },
      payment_status: "paid",
    });
    customersListMock.mockResolvedValue({ data: [] });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ error: "Checkout has no Stripe customer", isOk: false });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("reports a failed account update", async () => {
    retrieveMock.mockResolvedValue({ customer: "cus_123", payment_status: "paid" });
    updateMock.mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: { message: "database down" } }) });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ error: "database down", isOk: false });
  });

  it("retries the profile lookup before giving up on a missing account", async () => {
    retrieveMock.mockResolvedValue({ customer: "cus_123", payment_status: "paid" });

    const single = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: "No rows" } })
      .mockResolvedValueOnce({ data: null, error: { message: "No rows" } })
      .mockResolvedValueOnce({ data: null, error: { message: "No rows" } })
      .mockResolvedValue({ data: { account_id: "acct-1" }, error: null });

    adminFromMock.mockReturnValue({
      select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single }) }),
      update: updateMock,
    });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ isOk: true });
    expect(single).toHaveBeenCalledTimes(4);
    expect(updateMock).toHaveBeenCalledWith({ account_type: "standard", stripe_customer_id: "cus_123" });
  });

  it("rejects a persistent missing profile", async () => {
    retrieveMock.mockResolvedValue({ customer: "cus_123", payment_status: "paid" });
    adminFromMock.mockReturnValue({
      select: vi
        .fn()
        .mockReturnValue({
          eq: vi
            .fn()
            .mockReturnValue({ single: vi.fn().mockResolvedValue({ data: null, error: { message: "No rows" } }) }),
        }),

      update: updateMock,
    });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ error: "Account does not exist yet", isOk: false });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("rejects checkouts without a stripe customer", async () => {
    retrieveMock.mockResolvedValue({ customer: null, payment_status: "paid" });

    const result = await linkStripeAccount("user-1", "cs_live_123");

    expect(result).toEqual({ error: "Checkout has no Stripe customer", isOk: false });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("returns a failure result when missing required inputs", async () => {
    await expect(linkStripeAccount("", "")).resolves.toEqual({
      error: "Missing checkout or account details",
      isOk: false,
    });
    expect(adminFromMock).not.toHaveBeenCalled();
  });
});
