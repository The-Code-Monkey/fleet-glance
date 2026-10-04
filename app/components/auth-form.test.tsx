
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { firstCall } from "@/lib/mock";

import { AuthForm } from "./auth-form";

type AuthResponse = { data: Record<string, unknown>; error: { message: string } | null };

const { assignMock, linkStripeAccountMock, supabaseMock } = vi.hoisted(() => {
  const supabase = {
    auth: {
      signInWithPassword: vi.fn<
        (parameters: { readonly email: string; readonly password: string }) => Promise<AuthResponse>
      >(),
      signUp: vi.fn<
        (parameters: {
          readonly email: string;
          readonly options: { readonly emailRedirectTo: string };
          readonly password: string;
        }) => Promise<AuthResponse>
      >(),
    },
  };
  const assign = vi.fn();
  const linkStripeAccount = vi.fn();

  return { assignMock: assign, linkStripeAccountMock: linkStripeAccount, supabaseMock: supabase };
});

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => supabaseMock,
}));

vi.mock("@/app/actions/stripe", () => ({
  linkStripeAccount: linkStripeAccountMock,
}));

function stubLocation() {
  const { location: original } = globalThis;

  Object.defineProperty(globalThis, "location", {
     

    configurable: true,
    value: { ...original, assign: assignMock },
     

    writable: true,
  });
}

describe("AuthForm", () => {
  beforeEach(() => {
    assignMock.mockClear();
    supabaseMock.auth.signInWithPassword.mockReset();
    supabaseMock.auth.signUp.mockReset();
    linkStripeAccountMock.mockReset();
    stubLocation();
  });

  describe("login mode", () => {
    it("renders login heading, inputs and helper links", () => {
      render(<AuthForm mode="login" />);
      expect(screen.getByRole("heading", { name: "Welcome back." })).toBeInTheDocument();
      expect(screen.getByLabelText("Work email")).toBeInTheDocument();
      expect(screen.getByLabelText("Password")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Forgot your password?" })).toHaveAttribute(
        "href",
        "/auth/forgot-password"
      );
      expect(screen.getByRole("link", { name: /Choose a plan/v })).toHaveAttribute("href", "/auth/signup");
      expect(screen.getByRole("button", { name: "Sign in to FleetGlance" })).toBeInTheDocument();
    });

    it("signs the user in and navigates to the dashboard", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signInWithPassword.mockResolvedValue({ data: { session: {} }, error: null });
      render(<AuthForm mode="login" />);
      await user.type(screen.getByLabelText("Work email"), "rowan@company.co.uk");
      await user.type(screen.getByLabelText("Password"), "s3cret-pass");
      await user.click(screen.getByRole("button", { name: "Sign in to FleetGlance" }));
      expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "rowan@company.co.uk",
        password: "s3cret-pass",
      });
      expect(assignMock).toHaveBeenCalledWith("/dashboard");
    });

    it("shows an invalid credentials message on sign-in error", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signInWithPassword.mockResolvedValue({
        data: {},
        error: { message: "Invalid login credentials" },
      });
      render(<AuthForm mode="login" />);
      await user.type(screen.getByLabelText("Work email"), "rowan@company.co.uk");
      await user.type(screen.getByLabelText("Password"), "wrong");
      await user.click(screen.getByRole("button", { name: "Sign in to FleetGlance" }));
      expect(await screen.findByRole("status")).toHaveTextContent("Invalid email or password.");
      expect(assignMock).not.toHaveBeenCalled();
    });
  });

  describe("signup mode", () => {
    it("renders signup copy and button", () => {
      render(<AuthForm mode="signup" />);
      expect(screen.getByRole("heading", { name: "Set up your fleet." })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /Forgot your password/v })).not.toBeInTheDocument();
    });

    it("signs the user up with a callback URL and confirms by email", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
      render(<AuthForm initialEmail="asi@company.co.uk" mode="signup" />);
      expect(screen.getByLabelText("Work email")).toHaveValue("asi@company.co.uk");
      await user.type(screen.getByLabelText("Password"), "password1");
      await user.click(screen.getByRole("button", { name: "Create account" }));
      expect(supabaseMock.auth.signUp).toHaveBeenCalledTimes(1);

      const [options] = firstCall(supabaseMock.auth.signUp);

      expect(options.email).toBe("asi@company.co.uk");
      expect(options.options.emailRedirectTo).toContain("/auth/callback");
      expect(options.options.emailRedirectTo).toContain("next=%2Fauth%2Flogin");
      expect(await screen.findByRole("status")).toHaveTextContent(
        /Check your email to confirm your FleetGlance account/v
      );
    });

    it("maps confirmation errors to a friendly message", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signUp.mockResolvedValue({
        data: {},
        error: { message: "Signups are disabled until email is confirmed" },
      });
      render(<AuthForm mode="signup" />);
      await user.type(screen.getByLabelText("Work email"), "a@b.co");
      await user.type(screen.getByLabelText("Password"), "password1");
      await user.click(screen.getByRole("button", { name: "Create account" }));
      expect(await screen.findByRole("status")).toHaveTextContent("Check your email to confirm your account.");
    });

    it("shows no message when signup returns an active session", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signUp.mockResolvedValue({ data: { session: { access_token: "tok" } }, error: null });
      render(<AuthForm mode="signup" />);
      await user.type(screen.getByLabelText("Work email"), "a@b.co");
      await user.type(screen.getByLabelText("Password"), "password1");
      await user.click(screen.getByRole("button", { name: "Create account" }));
      expect(supabaseMock.auth.signUp).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(assignMock).not.toHaveBeenCalled();
    });

    it("links the paid checkout to the created account", async () => {
      const user = userEvent.setup();

      linkStripeAccountMock.mockResolvedValue({ isOk: true });
      supabaseMock.auth.signUp.mockResolvedValue({ data: { session: null, user: { id: "user-1" } }, error: null });
      render(<AuthForm initialEmail="asi@company.co.uk" mode="signup" sessionId="cs_live_123" />);
      await user.type(screen.getByLabelText("Password"), "password1");
      await user.click(screen.getByRole("button", { name: "Create account" }));
      expect(await screen.findByRole("status")).toBeInTheDocument();
      expect(linkStripeAccountMock).toHaveBeenCalledWith("user-1", "cs_live_123");
    });

    it("warns the user when stripe linking fails but still confirms the account", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signUp.mockResolvedValue({ data: { session: null, user: { id: "user-1" } }, error: null });
      linkStripeAccountMock.mockResolvedValue({ error: "Payment is not complete", isOk: false });
      render(<AuthForm initialEmail="asi@company.co.uk" mode="signup" sessionId="cs_live_123" />);
      await user.type(screen.getByLabelText("Password"), "password1");
      await user.click(screen.getByRole("button", { name: "Create account" }));

      const status = await screen.findByRole("status");

      expect(status).toHaveTextContent(/could not link it to your account/v);
      expect(status).not.toHaveTextContent(/Check your email to confirm/v);
      expect(linkStripeAccountMock).toHaveBeenCalledWith("user-1", "cs_live_123");
    });

    it("skips stripe linking when there is no checkout session", async () => {
      const user = userEvent.setup();

      supabaseMock.auth.signUp.mockResolvedValue({ data: { session: null, user: { id: "user-1" } }, error: null });
      render(<AuthForm initialEmail="asi@company.co.uk" mode="signup" />);
      await user.type(screen.getByLabelText("Password"), "password1");
      await user.click(screen.getByRole("button", { name: "Create account" }));
      expect(await screen.findByRole("status")).toBeInTheDocument();
      expect(linkStripeAccountMock).not.toHaveBeenCalled();
    });
  });

  it("disables the submit button and shows a loading label while submitting", async () => {
    const user = userEvent.setup();

    let resolveSubmission: ((value: { readonly data: { readonly session: null }; readonly error: null }) => void) | null =
      null;

    function settleSubmission(value: { readonly data: { readonly session: null }; readonly error: null }): void {
      resolveSubmission?.(value);
    }

    supabaseMock.auth.signInWithPassword.mockReturnValue(
      new Promise<{ readonly data: { readonly session: null }; readonly error: null }>((resolve) => {
        resolveSubmission = resolve;
      })
    );
    render(<AuthForm mode="login" />);
    await user.type(screen.getByLabelText("Work email"), "a@b.co");
    await user.type(screen.getByLabelText("Password"), "password1");
    await user.click(screen.getByRole("button", { name: "Sign in to FleetGlance" }));
    expect(await screen.findByRole("button", { name: "Please wait…" })).toBeDisabled();
    settleSubmission({ data: { session: null }, error: null });
  });
});
