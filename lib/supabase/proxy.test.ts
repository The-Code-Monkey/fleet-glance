// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach,  vi } from "vitest";

import { updateSession } from "./proxy";

const { createServerClientMock, getUserMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(),
  getUserMock: vi.fn().mockResolvedValue({ data: { user: null } }),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

describe("lib/supabase/proxy", () => {
  beforeEach(() => {
    createServerClientMock.mockClear();
    getUserMock.mockClear();
    getUserMock.mockResolvedValue({ data: { user: null } });
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
  });

  it("passes env config and cookie readers to the server client", async () => {
    const request = new NextRequest("http://localhost/", { headers: { cookie: "sb=x" } });

    // eslint-disable-next-line @typescript-eslint/naming-convention
    createServerClientMock.mockImplementation((_url, _key, options) => {
      options.cookies.setAll = (
        cookiesToSet: { name: string; options?: { [key: string]: string }; value: string }[]
      ) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
      };

      return { auth: { getUser: getUserMock } };
    });

    const response = await updateSession(request);

    expect(createServerClientMock).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "publishable-key",
      expect.any(Object)
    );
    expect(getUserMock).toHaveBeenCalled();
    expect(response.ok).toBe(true);
  });

  it("surfaces cookies from the request via getAll", async () => {
    const request = new NextRequest("http://localhost/", { headers: { cookie: "first=1; second=2" } });

    let options:
      | {
          cookies: { getAll: () => { name: string; value: string }[]; setAll: (c: unknown[]) => void };
        }
      | undefined;

    // eslint-disable-next-line @typescript-eslint/naming-convention
    createServerClientMock.mockImplementation((_url, _key, options_) => {
      options = options_;

      return { auth: { getUser: getUserMock } };
    });

    await updateSession(request);

    expect(options!.cookies.getAll()).toEqual([
      { name: "first", value: "1" },
      { name: "second", value: "2" },
    ]);
  });

  it("copies set cookies onto the request and the response", async () => {
    const request = new NextRequest("http://localhost/");

    let capturedOptions: {
      cookies: {
        getAll: () => { name: string; value: string }[];
        setAll: (c: { name: string; options?: { [key: string]: string }; value: string }[]) => void;
      };
    };

    createServerClientMock.mockImplementation((_url, _key, options) => {
      capturedOptions = options;

      return { auth: { getUser: getUserMock } };
    });
    getUserMock.mockImplementation(async () => {
      capturedOptions.cookies.setAll([{ name: "session", options: { path: "/" }, value: "abc" }]);

      return { data: { user: null } };
    });

    const response = await updateSession(request);

    expect(request.cookies.get("session")?.value).toBe("abc");
    expect(response.cookies.get("session")?.value).toBe("abc");
  });
});
