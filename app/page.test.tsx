import { render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import Page from "./page";

const { assignMock, replaceMock } = vi.hoisted(() => ({ assignMock: vi.fn(), replaceMock: vi.fn() }));

function stubLocation(search: string, pathname = "/") {
  const { location: original } = globalThis;

  Object.defineProperty(globalThis, "location", {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    configurable: true,

    value: {
      ...original,
      assign: assignMock,
      href: `http://localhost:3000${pathname}${search}`,
      origin: "http://localhost:3000",
      pathname,
      replace: replaceMock,
      search,
    },

    // eslint-disable-next-line @typescript-eslint/naming-convention
    writable: true,
  });
}

describe("home page", () => {
  beforeEach(() => {
    assignMock.mockClear();
    replaceMock.mockClear();
    stubLocation("");
    vi.unstubAllGlobals();
  });

  it("renders the marketing home page when there is no query string", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { name: /Keep your fleet/v })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/auth/login");
    expect(screen.getByRole("link", { name: "Start tracking" })).toHaveAttribute("href", "/auth/signup");
    expect(assignMock).not.toHaveBeenCalled();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("redirects an auth code through the callback route", () => {
    stubLocation("?code=abc123", "/");
    render(<Page />);
    expect(replaceMock).toHaveBeenCalledWith("http://localhost:3000/auth/callback?code=abc123&next=%2Fauth%2Flogin");
  });

  it("verifies a successful checkout and sends the email to account creation", async () => {
    stubLocation("?checkout=success&session_id=cs_live_123");

    const fetchMock = vi
      .fn()
      // eslint-disable-next-line @typescript-eslint/require-await
      .mockResolvedValue({ json: async () => ({ email: "fleet@company.co.uk", isPaid: true }) });

    vi.stubGlobal("fetch", fetchMock);
    render(<Page />);
    expect(fetchMock).toHaveBeenCalledWith("/api/checkout/verify?session_id=cs_live_123");
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith(
        "http://localhost:3000/auth/create-account?sessionId=cs_live_123&email=fleet%40company.co.uk"
      );
    });
  });

  it("redirects to account creation with the session id when checkout has no email", async () => {
    stubLocation("?checkout=success&session_id=cs_live_123");
    vi.stubGlobal(
      "fetch",
      // eslint-disable-next-line @typescript-eslint/require-await
      vi.fn().mockResolvedValue({ json: async () => ({ email: null, isPaid: true }) })
    );
    render(<Page />);
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/auth/create-account?sessionId=cs_live_123");
    });
  });

  it("handles an unpaid or failed checkout without redirecting", async () => {
    stubLocation("?checkout=success&session_id=cs_live_123");
    vi.stubGlobal(
      "fetch",
      // eslint-disable-next-line @typescript-eslint/require-await
      vi.fn().mockResolvedValue({ json: async () => ({ email: null, isPaid: false }) })
    );
    render(<Page />);
    await waitFor(() => {
      expect(assignMock).not.toHaveBeenCalled();
    });
    expect(screen.getByRole("heading", { name: /Keep your fleet/v })).toBeInTheDocument();
  });

  it("handles a checkout verification error gracefully", async () => {
    stubLocation("?checkout=success&session_id=cs_live_123");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    render(<Page />);
    await waitFor(() => {
      expect(assignMock).not.toHaveBeenCalled();
    });
    expect(screen.getByRole("heading", { name: /Keep your fleet/v })).toBeInTheDocument();
  });
});
