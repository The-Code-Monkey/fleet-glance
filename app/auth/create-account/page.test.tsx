import { render } from "@testing-library/react";
import { vi } from "vitest";

import CreateAccountPage from "./page";

const authFormMock = vi.hoisted(() => vi.fn(() => null));

const redirectMock = vi.hoisted(() => vi.fn(() => {
  throw new Error("NEXT_REDIRECT:missing email");
}));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));

vi.mock("@/app/components/auth-form", () => ({
  AuthForm: authFormMock,
}));

describe("CreateAccountPage", () => {
  beforeEach(() => {
    redirectMock.mockClear();
    authFormMock.mockClear();
  });

  it("redirects to the home page when no email is provided", async () => {
    const searchParameters = Promise.resolve<{ email?: string; session_id?: string }>({});

    await expect(CreateAccountPage({ searchParams: searchParameters })).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith("/");
  });

  it("passes the email and signup mode to AuthForm", async () => {
    render(<div />);

    const searchParameters = Promise.resolve<{ email?: string; session_id?: string }>({
      email: "fleet@company.co.uk",
    });
    const element = await (CreateAccountPage as any)({ searchParams: searchParameters });

    expect(authFormMock).not.toHaveBeenCalled();
    expect(element.type).toBe(authFormMock);
    expect(element.props).toEqual({ initialEmail: "fleet@company.co.uk", mode: "signup", sessionId: undefined });
  });

  it("passes the checkout session id through to AuthForm", async () => {
    render(<div />);

    const searchParameters = Promise.resolve<{ email?: string; session_id?: string }>({
      email: "fleet@company.co.uk",
      session_id: "cs_live_123",
    });
    const element = await (CreateAccountPage as any)({ searchParams: searchParameters });

    expect(element.props).toEqual({ initialEmail: "fleet@company.co.uk", mode: "signup", sessionId: "cs_live_123" });
  });
});