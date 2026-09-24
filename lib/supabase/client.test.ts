import { beforeEach,  vi } from "vitest";

const { createBrowserClientMock } = vi.hoisted(() => ({
  createBrowserClientMock: vi.fn(() => ({ brand: "browser" })),
}));

vi.mock("@supabase/ssr", () => ({ createBrowserClient: createBrowserClientMock }));

describe("lib/supabase/client", () => {
  beforeEach(() => {
    createBrowserClientMock.mockClear();
    vi.resetModules();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
  });

  it("creates a browser client with the configured env values", async () => {
    const { createClient } = await import("./client");
    const client = createClient();

    expect(createBrowserClientMock).toHaveBeenCalledWith("https://project.supabase.co", "publishable-key");
    expect(client).toMatchObject({ brand: "browser" });
  });

  it("memoises the client across calls", async () => {
    const { createClient } = await import("./client");
    const first = createClient();
    const second = createClient();

    expect(second).toBe(first);
    expect(createBrowserClientMock).toHaveBeenCalledTimes(1);
  });
});
