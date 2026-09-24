// @vitest-environment node
import { afterEach, beforeEach,  vi } from "vitest";

import { createClient } from "./server";

const cookieStoreMock = {
  getAll: vi.fn(() => [{ name: "sb", value: "token" }]),
  set: vi.fn(),
};

interface CreateServerClientOptions {
  cookies: {
    getAll: () => { name: string; value: string }[];
    setAll: (cookies: { name: string; options?: { path?: string }; value: string }[]) => void;
  };
}

const { createServerClientMock } = vi.hoisted(() => ({
  // eslint-disable-next-line @typescript-eslint/naming-convention
  createServerClientMock: vi.fn((_url: string, _key: string, _options: CreateServerClientOptions) => ({
    // eslint-disable-next-line @typescript-eslint/naming-convention
    server: true,
  })),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient: createServerClientMock }));

vi.mock("next/headers", () => ({
  cookies: () => cookieStoreMock,
}));

describe("lib/supabase/server", () => {
  beforeEach(() => {
    createServerClientMock.mockClear();
    cookieStoreMock.getAll.mockClear();
    cookieStoreMock.set.mockClear();
    cookieStoreMock.set.mockReset();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a server client with env config and cookie access", async () => {
    const client = await createClient();

    expect(createServerClientMock).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "publishable-key",
      expect.any(Object)
    );
    // eslint-disable-next-line @typescript-eslint/naming-convention
    expect(client).toMatchObject({ server: true });
  });

  it("exposes the cookie store through getAll", async () => {
    await createClient();

    const options = createServerClientMock.mock.calls[0]![2];

    expect(options.cookies.getAll()).toEqual([{ name: "sb", value: "token" }]);
  });

  it("writes cookies back through the cookie store", async () => {
    await createClient();

    const options = createServerClientMock.mock.calls[0]![2];

    options.cookies.setAll([{ name: "a", options: { path: "/" }, value: "b" }]);
    expect(cookieStoreMock.set).toHaveBeenCalledWith("a", "b", { path: "/" });
  });

  it("swallows errors when the cookie store cannot be written", async () => {
    cookieStoreMock.set.mockImplementation(() => {
      throw new Error("not writable");
    });
    await createClient();

    const options = createServerClientMock.mock.calls[0]![2];

    expect(() => {
      options.cookies.setAll([{ name: "a", value: "b" }]);
    }).not.toThrow();
  });
});
