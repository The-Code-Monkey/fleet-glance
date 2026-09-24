import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import SettingsPage from "./page";

const supabaseMock = vi.hoisted(() => ({
  auth: { getUser: vi.fn() },
  from: vi.fn(),
}));

interface SettingsFormProps {
  readonly accountName: string;
  readonly email: string;
  readonly hasBilling: boolean;
  readonly isCancelled: boolean;
  readonly plan: string;
}

const settingsFormMock = vi.hoisted(() =>
  vi.fn(({ accountName, email, hasBilling, isCancelled, plan }: SettingsFormProps) => (
    <div
      aria-label="settings-form"
      data-billing={String(hasBilling)}
      data-cancelled={String(isCancelled)}
      data-email={email}
      data-name={accountName}
      data-plan={plan}
    />
  ))
);
const sidebarMock = vi.hoisted(() => vi.fn(() => null));
const redirectMock = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  })
);

vi.mock("@/lib/supabase/server", () => ({
  // eslint-disable-next-line @typescript-eslint/require-await
  createClient: async () => supabaseMock,
}));
// eslint-disable-next-line @typescript-eslint/naming-convention
vi.mock("@/app/components/settings-form", () => ({ SettingsForm: settingsFormMock }));
// eslint-disable-next-line @typescript-eslint/naming-convention
vi.mock("@/app/components/dashboard/sidebar", () => ({ Sidebar: sidebarMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
function chain(mock: ReturnType<typeof vi.fn>, data: unknown) {
  mock.mockReturnValueOnce({
    select: vi
      .fn()
      .mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data, error: null }) }) }),
  });
}

describe("SettingsPage", () => {
  beforeEach(() => {
    supabaseMock.auth.getUser.mockReset();
    supabaseMock.from.mockReset();
    settingsFormMock.mockClear();
    redirectMock.mockClear();
  });

  it("redirects to login when there is no session", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: null } });
    await expect(SettingsPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith("/auth/login");
  });

  it("renders the settings form with profile and account values", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    chain(supabaseMock.from, { accountId: "acct-1", email: "rowan@co.uk" });
    chain(supabaseMock.from, {
      accountType: "pro",
      cancelledAt: null,
      name: "Rowan & Co.",
      stripeCustomerId: "cus_123",
    });

    const element = await SettingsPage();

    render(element);

    const form = screen.getByLabelText("settings-form");

    expect(form).toHaveAttribute("data-email", "rowan@co.uk");
    expect(form).toHaveAttribute("data-name", "Rowan & Co.");
    expect(form).toHaveAttribute("data-plan", "pro");
    expect(form).toHaveAttribute("data-cancelled", "false");
    expect(form).toHaveAttribute("data-billing", "true");
  });
});
