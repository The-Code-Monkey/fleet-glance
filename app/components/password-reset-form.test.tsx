/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/prefer-destructuring */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PasswordResetForm, PasswordResetPage, PasswordUpdatePage } from "./password-reset-form";

const { supabaseMock } = vi.hoisted(() => ({
  supabaseMock: {
    auth: {
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
  },
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => supabaseMock,
}));

function stubLocation() {
  const original = globalThis.location;

  Object.defineProperty(globalThis, "location", {
     

    configurable: true,
    value: { ...original, origin: "http://localhost:3000" },
     

    writable: true,
  });
}

describe("PasswordResetForm request mode", () => {
  beforeEach(() => {
    supabaseMock.auth.resetPasswordForEmail.mockReset();
    supabaseMock.auth.updateUser.mockReset();
    stubLocation();
  });

  it("renders the recovery form", () => {
    render(<PasswordResetForm mode="request" />);
    expect(screen.getByRole("heading", { name: "Reset your password." })).toBeInTheDocument();
    expect(screen.getByLabelText("Work email")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Email me a reset link" })).toBeInTheDocument();
  });

  it("requests a reset link pointing at the reset page", async () => {
    const user = userEvent.setup();

    supabaseMock.auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    render(<PasswordResetForm mode="request" />);
    await user.type(screen.getByLabelText("Work email"), "fleet@company.co.uk");
    await user.click(screen.getByRole("button", { name: "Email me a reset link" }));
    expect(supabaseMock.auth.resetPasswordForEmail).toHaveBeenCalledWith("fleet@company.co.uk", {
      redirectTo: "http://localhost:3000/auth/callback?next=/auth/reset-password",
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Check your inbox for a secure password reset link.");
  });

  it("shows an error when the reset email cannot be sent", async () => {
    const user = userEvent.setup();

    supabaseMock.auth.resetPasswordForEmail.mockResolvedValue({ error: new Error("rate limited") });
    render(<PasswordResetForm mode="request" />);
    await user.type(screen.getByLabelText("Work email"), "fleet@company.co.uk");
    await user.click(screen.getByRole("button", { name: "Email me a reset link" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "We could not send that reset email. Please check the address and try again."
    );
  });
});

describe("PasswordResetForm update mode", () => {
  beforeEach(() => {
    supabaseMock.auth.resetPasswordForEmail.mockReset();
    supabaseMock.auth.updateUser.mockReset();
  });

  it("renders the new password form", () => {
    render(<PasswordResetForm mode="update" />);
    expect(screen.getByRole("heading", { name: "Set a new password." })).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm new password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update password" })).toBeInTheDocument();
  });

  it("updates the password and shows the completion screen", async () => {
    const user = userEvent.setup();

    supabaseMock.auth.updateUser.mockResolvedValue({ error: null });
    render(<PasswordResetForm mode="update" />);
    await user.type(screen.getByLabelText("New password"), "newpassword1");
    await user.type(screen.getByLabelText("Confirm new password"), "newpassword1");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(supabaseMock.auth.updateUser).toHaveBeenCalledWith({ password: "newpassword1" });
    expect(await screen.findByRole("heading", { name: "You're back in control." })).toBeInTheDocument();
    expect(screen.getByText("Your password has been updated. You can now sign in.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Return to sign in" })).toHaveAttribute("href", "/auth/login");
  });

  it("rejects mismatched passwords", async () => {
    const user = userEvent.setup();

    render(<PasswordResetForm mode="update" />);
    await user.type(screen.getByLabelText("New password"), "newpassword1");
    await user.type(screen.getByLabelText("Confirm new password"), "different1");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(supabaseMock.auth.updateUser).not.toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent("Your passwords do not match.");
  });

  it("shows an error when the update fails", async () => {
    const user = userEvent.setup();

    supabaseMock.auth.updateUser.mockResolvedValue({ error: new Error("link expired") });
    render(<PasswordResetForm mode="update" />);
    await user.type(screen.getByLabelText("New password"), "newpassword1");
    await user.type(screen.getByLabelText("Confirm new password"), "newpassword1");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "We could not update your password. Please request a new reset link."
    );
  });
});

describe("PasswordResetForm wrappers", () => {
  it("PasswordResetPage uses request mode", () => {
    render(<PasswordResetPage />);
    expect(screen.getByRole("heading", { name: "Reset your password." })).toBeInTheDocument();
  });

  it("PasswordUpdatePage uses update mode", () => {
    render(<PasswordUpdatePage />);
    expect(screen.getByRole("heading", { name: "Set a new password." })).toBeInTheDocument();
  });
});
