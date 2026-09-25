// @vitest-environment node
import { afterEach, beforeEach,  vi } from "vitest";

import { env } from "@/lib/env";

import { GET } from "./route";

const { retrieveMock, stripeMock } = vi.hoisted(() => {
  const retrieveMock = vi.fn();
  const stripeMock = vi.fn(function stripeFactory() {
    return { checkout: { sessions: { retrieve: retrieveMock } } };
  });

  return { retrieveMock, stripeMock };
});

vi.mock("stripe", () => ({ Stripe: stripeMock }));

describe("GET /api/checkout/verify", () => {
  const originalKey = env("STRIPE_SECRET_KEY");

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    stripeMock.mockClear();
    retrieveMock.mockReset();
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.STRIPE_SECRET_KEY;
    } else {
      process.env.STRIPE_SECRET_KEY = originalKey;
    }
  });

  function request(sessionId: string | null) {
    const url = sessionId === null
      ? "http://localhost/api/checkout/verify"
      : `http://localhost/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}`;

    return new Request(url);
  }

  it("returns unpaid 400 when session_id is missing", async () => {
    const response = await GET(request(null));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ isPaid: false });
    expect(retrieveMock).not.toHaveBeenCalled();
  });

  it("returns unpaid 400 when stripe is not configured", async () => {
    delete process.env.STRIPE_SECRET_KEY;

    const response = await GET(request("cs_test_1"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ isPaid: false });
  });

  it("reports paid sessions with the customer email from customer_details", async () => {
    retrieveMock.mockResolvedValue({ customer_details: { email: "fleet@example.co.uk" }, payment_status: "paid" });

    const response = await GET(request("cs_test_1"));

    expect(response.status).toBe(200);
    expect(stripeMock).toHaveBeenCalledWith("sk_test_123");
    expect(retrieveMock).toHaveBeenCalledWith("cs_test_1");
    await expect(response.json()).resolves.toEqual({ email: "fleet@example.co.uk", isPaid: true });
  });

  it("falls back to customer_email when customer_details are missing", async () => {
    retrieveMock.mockResolvedValue({
      customer_details: null,
      customer_email: "fallback@example.co.uk",
      payment_status: "paid",
    });

    const response = await GET(request("cs_test_1"));

    await expect(response.json()).resolves.toEqual({ email: "fallback@example.co.uk", isPaid: true });
  });

  it("returns email as null when the session has no email", async () => {
    retrieveMock.mockResolvedValue({ customer_details: null, payment_status: "unpaid" });

    const response = await GET(request("cs_test_1"));

    await expect(response.json()).resolves.toEqual({ email: null, isPaid: false });
  });

  it("returns unpaid 400 when the Stripe lookup fails", async () => {
    retrieveMock.mockRejectedValue(new Error("no session"));

    const response = await GET(request("cs_test_1"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ isPaid: false });
  });
});
