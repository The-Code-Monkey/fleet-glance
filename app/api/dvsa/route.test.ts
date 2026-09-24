// @vitest-environment node


import { POST } from "./route";

describe("POST /api/dvsa", () => {
  function request(body: string | null) {
    return new Request("http://localhost/api/dvsa", {
      body: body ?? undefined,
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
  }

  it("accepts a registration and returns a pending lookup", async () => {
    const response = await POST(request(JSON.stringify({ registration: "  lk21 xpt  " })));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      message: "DVSA lookup service stub ready.",
      registration: "LK21 XPT",
      status: "lookup_pending",
    });
  });

  it("rejects a missing registration", async () => {
    const response = await POST(request(JSON.stringify({})));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "A vehicle registration is required." });
  });

  it("rejects a non-string registration", async () => {
    const response = await POST(request(JSON.stringify({ registration: 123 })));

    expect(response.status).toBe(400);
  });

  it("rejects invalid JSON bodies", async () => {
    const response = await POST(request("{ not json"));

    expect(response.status).toBe(400);
  });
});
