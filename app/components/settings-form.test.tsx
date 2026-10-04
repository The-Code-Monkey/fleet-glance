
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import { SettingsForm } from "./settings-form";

const actionsMock = vi.hoisted(() => ({
  cancelSubscription: vi.fn(),
  changePassword: vi.fn(),
  deleteAccount: vi.fn(),
  updateAccountEmail: vi.fn(),
  updateAccountName: vi.fn(),
}));

vi.mock("@/app/actions/account", () => actionsMock);

const props = { accountName: "Rowan & Co.", email: "rowan@co.uk", hasBilling: true, isCancelled: false, plan: "pro" };

describe("SettingsForm", () => {
  beforeEach(() => {
    Object.values(actionsMock).forEach((mock) => {
      mock.mockReset();
    });
  });

  it("renders every settings section", () => {
    render(<SettingsForm {...props} />);
    expect(screen.getByRole("heading", { name: "Account name" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Email address" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Change password" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Subscription" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Delete account" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel subscription" })).toBeInTheDocument();
  });

  it("updates the account name with the current password", async () => {
    const user = userEvent.setup();

    actionsMock.updateAccountName.mockResolvedValue({ isOk: true, message: "Account name updated." });
    render(<SettingsForm {...props} />);

    const form = within(screen.getByRole("region", { name: "Account name" }));
    const name = form.getByLabelText("Business name");

    await user.clear(name);
    await user.type(name, "Green Fleet");
    await user.type(form.getByLabelText("Current password"), "s3cret");
    await user.click(form.getByRole("button", { name: "Save name" }));
    await waitFor(() => {
      expect(actionsMock.updateAccountName).toHaveBeenCalledWith("Green Fleet", "s3cret");
    });
    expect(await screen.findByText("Account name updated.")).toBeInTheDocument();
  });

  it("updates the email address with the current password", async () => {
    const user = userEvent.setup();

    actionsMock.updateAccountEmail.mockResolvedValue({ isOk: true, message: "Email address updated." });
    render(<SettingsForm {...props} />);

    const form = within(screen.getByRole("region", { name: "Email address" }));
    const email = form.getByLabelText("Email address");

    await user.clear(email);
    await user.type(email, "new@co.uk");
    await user.type(form.getByLabelText("Current password"), "s3cret");
    await user.click(form.getByRole("button", { name: "Save email" }));
    await waitFor(() => {
      expect(actionsMock.updateAccountEmail).toHaveBeenCalledWith("new@co.uk", "s3cret");
    });
    expect(await screen.findByText("Email address updated.")).toBeInTheDocument();
  });

  it("changes the password against the current password", async () => {
    const user = userEvent.setup();

    actionsMock.changePassword.mockResolvedValue({ isOk: true, message: "Password updated." });
    render(<SettingsForm {...props} />);

    const form = within(screen.getByRole("region", { name: "Change password" }));

    await user.type(form.getByLabelText("New password"), "newpass");
    await user.type(form.getByLabelText("Current password"), "oldpass");
    await user.click(form.getByRole("button", { name: "Update password" }));
    await waitFor(() => {
      expect(actionsMock.changePassword).toHaveBeenCalledWith("oldpass", "newpass");
    });
    expect(await screen.findByText("Password updated.")).toBeInTheDocument();
  });

  it("cancels the subscription with the current password", async () => {
    const user = userEvent.setup();

    actionsMock.cancelSubscription.mockResolvedValue({ isOk: true, message: "Subscription cancelled." });
    render(<SettingsForm {...props} />);

    const form = within(screen.getByRole("region", { name: "Subscription" }));

    await user.type(form.getByLabelText("Current password"), "s3cret");
    await user.click(form.getByRole("button", { name: "Cancel subscription" }));
    await waitFor(() => {
      expect(actionsMock.cancelSubscription).toHaveBeenCalledWith("s3cret");
    });
    expect(await screen.findByText("Subscription cancelled.")).toBeInTheDocument();
  });

  it("deletes the account with the current password", async () => {
    const user = userEvent.setup();

    actionsMock.deleteAccount.mockResolvedValue({ isOk: true, message: "Account deleted." });
    render(<SettingsForm {...props} />);

    const form = within(screen.getByRole("region", { name: "Delete account" }));

    await user.type(form.getByLabelText("Current password"), "s3cret");
    await user.click(form.getByRole("button", { name: "Delete account" }));
    await waitFor(() => {
      expect(actionsMock.deleteAccount).toHaveBeenCalledWith("s3cret");
    });
    expect(await screen.findByText("Account deleted.")).toBeInTheDocument();
  });

  it("shows the failure message when an action is rejected", async () => {
    const user = userEvent.setup();

    actionsMock.updateAccountName.mockResolvedValue({ error: "Incorrect password.", isOk: false });
    render(<SettingsForm {...props} />);

    const form = within(screen.getByRole("region", { name: "Account name" }));

    await user.type(form.getByLabelText("Business name"), "Green Fleet");
    await user.type(form.getByLabelText("Current password"), "wrong");
    await user.click(form.getByRole("button", { name: "Save name" }));
    expect(await screen.findByText("Incorrect password.")).toBeInTheDocument();
  });

  it("shows the cancelled state without a cancel form", () => {
    render(<SettingsForm {...props} isCancelled />);
    expect(screen.queryByRole("button", { name: "Cancel subscription" })).not.toBeInTheDocument();
    expect(screen.getByText(/has been cancelled/v)).toBeInTheDocument();
  });

  it("notes when no recurring payment is linked", () => {
    render(<SettingsForm {...props} hasBilling={false} />);
    expect(screen.getByText("No recurring payment is linked to this account.")).toBeInTheDocument();
  });

  it("labels the enterprise plan for billing copy", () => {
    render(<SettingsForm {...props} plan="enterprise" />);
    expect(screen.getByRole("heading", { name: "Subscription" })).toBeInTheDocument();
    expect(screen.getByText(/You are on the Enterprise plan/v)).toBeInTheDocument();
  });
});
