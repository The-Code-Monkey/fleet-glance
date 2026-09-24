import { afterEach, beforeEach,  vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  // eslint-disable-next-line @typescript-eslint/naming-convention
  createClientMock: vi.fn(() => ({ admin: true })),
}));

vi.mock("@supabase/supabase-js", () => ({ createClient: createClientMock }));

describe("lib/supabase/admin", () => {
  beforeEach(() => {
    createClientMock.mockClear();
    vi.resetModules();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("creates a service-role client without a persisted session", async () => {
    const { createAdminClient } = await import("./admin");
    const client = createAdminClient();

    expect(createClientMock).toHaveBeenCalledWith("https://project.supabase.co", "service-role-key", {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      auth: { persistSession: false },
    });
    // eslint-disable-next-line @typescript-eslint/naming-convention
    expect(client).toMatchObject({ admin: true });
  });
});
