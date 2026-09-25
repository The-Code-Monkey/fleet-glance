import { vi } from "vitest";

import { cancelSubscription, changePassword, deleteAccount, updateAccountEmail, updateAccountName } from "./account";

const { adminMock, anonClientMock, stripeMock, subscriptionsCancelMock, subscriptionsListMock, supabaseMock } =
  vi.hoisted(() => {
    const supabase = { auth: { getUser: vi.fn() } };
    const admin = {
      auth: { admin: { deleteUser: vi.fn(), updateUserById: vi.fn() } },
      from: vi.fn(),
    };
    const anonClient = { auth: { signInWithPassword: vi.fn() } };
    const subscriptionsCancel = vi.fn();
    const subscriptionsList = vi.fn();
    const stripe = vi.fn(function stripeFactory() {
      return {
        subscriptions: {
          cancel: subscriptionsCancel,
          list: subscriptionsList,
        },
      };
    });

    return {
      adminMock: admin,
      anonClientMock: anonClient,
      stripeMock: stripe,
      subscriptionsCancelMock: subscriptionsCancel,
      subscriptionsListMock: subscriptionsList,
      supabaseMock: supabase,
    };
  });

vi.mock("@/lib/supabase/server", () => ({ createClient: () => supabaseMock }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => adminMock }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => anonClientMock }));
vi.mock("stripe", () => ({ Stripe: stripeMock }));

interface RowBuilder<T> {
  readonly data: T;
  readonly error: null;
}

function from(
  selects: {
    readonly accounts:
      | RowBuilder<{ readonly stripeCustomerId: string | null } | null>
      | ((value: string) => RowBuilder<{ readonly stripeCustomerId: string | null } | null>);
    readonly profiles: RowBuilder<{ readonly accountId: string; readonly email: string | null } | null>;
  },
  updateError: unknown = null
) {
  return (table: string) => {
    if (table === "profiles") {
      return {
        select: vi
          .fn()
          .mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue(selects.profiles) }) }),

        update: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: updateError }) }),
      };
    }

    return {
      select: vi.fn((value: string) => ({
        eq: vi
          .fn()
          .mockReturnValue({
            single: vi
              .fn()
              .mockResolvedValue(typeof selects.accounts === "function" ? selects.accounts(value) : selects.accounts),
          }),
      })),

      update: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: updateError }) }),
    };
  };
}

const activeUser = { auth: undefined, id: "user-1" };

function setProcessEnvironment() {
  process.env.STRIPE_SECRET_KEY = "sk_test_123";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "anon-key";
}

function setUp(
  overrides: { cancelledCustomer?: string | null; profileEmail?: string | null; updateError?: unknown } = {}
) {
  adminMock.from.mockImplementation(
    from(
      {
        accounts: {
          data: {
            stripeCustomerId: overrides.cancelledCustomer === undefined ? "cus_123" : overrides.cancelledCustomer,
          },

          error: null,
        },

        profiles: { data: { accountId: "acct-1", email: overrides.profileEmail ?? "rowan@co.uk" }, error: null },
      },
      overrides.updateError
    )
  );
  anonClientMock.auth.signInWithPassword.mockResolvedValue({ error: null });
}

beforeEach(() => {
  supabaseMock.auth.getUser.mockReset();
  adminMock.from.mockReset();
  adminMock.auth.admin.updateUserById.mockReset();
  adminMock.auth.admin.deleteUser.mockReset();
  anonClientMock.auth.signInWithPassword.mockReset();
  subscriptionsListMock.mockReset();
  subscriptionsCancelMock.mockReset();
  subscriptionsListMock.mockResolvedValue({ data: [] });
  supabaseMock.auth.getUser.mockResolvedValue({ data: { user: activeUser } });
  setProcessEnvironment();
});

afterEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
});

describe("settings account actions: updates", () => {
  it("updates the account name after verifying the password", async () => {
    setUp();

    const result = await updateAccountName("  Green Fleet ", "s3cret");

    expect(result).toEqual({ isOk: true, message: "Account name updated." });
    expect(anonClientMock.auth.signInWithPassword).toHaveBeenCalledWith({ email: "rowan@co.uk", password: "s3cret" });
    expect(adminMock.from).toHaveBeenCalledWith("accounts");
  });

  it("rejects a name update with the wrong password", async () => {
    setUp();
    anonClientMock.auth.signInWithPassword.mockResolvedValue({ error: { message: "Invalid login" } });

    const result = await updateAccountName("Green Fleet", "wrong");

    expect(result).toEqual({ error: "Incorrect password.", isOk: false });
  });

  it("rejects an empty account name", async () => {
    setUp();

    const result = await updateAccountName("   ", "s3cret");

    expect(result).toEqual({ error: "Enter an account name.", isOk: false });
  });

  it("updates the auth email and profile email after verifying the password", async () => {
    setUp();
    adminMock.auth.admin.updateUserById.mockResolvedValue({ error: null });

    const result = await updateAccountEmail("NEW@CO.UK ", "s3cret");

    expect(result).toEqual({ isOk: true, message: "Email address updated." });
    expect(adminMock.auth.admin.updateUserById).toHaveBeenCalledWith("user-1", { email: "new@co.uk" });
  });

  it("rejects an invalid email address", async () => {
    setUp();

    const result = await updateAccountEmail("not-an-email", "s3cret");

    expect(result).toEqual({ error: "Enter a valid email address.", isOk: false });
  });

  it("changes the password after verifying the current password", async () => {
    setUp();
    adminMock.auth.admin.updateUserById.mockResolvedValue({ error: null });

    const result = await changePassword("oldpass", "newpass1");

    expect(result).toEqual({ isOk: true, message: "Password updated." });
    expect(adminMock.auth.admin.updateUserById).toHaveBeenCalledWith("user-1", { password: "newpass1" });
  });

  it("rejects a short new password", async () => {
    setUp();

    const result = await changePassword("oldpass", "1234567");

    expect(result).toEqual({ error: "New password must be at least 8 characters.", isOk: false });
  });
});

describe("settings account actions: cancellations, deletions and failures", () => {
  it("cancels stripe subscriptions and marks the account cancelled", async () => {
    setUp();
    subscriptionsListMock.mockResolvedValue({ data: [{ id: "sub_1" }, { id: "sub_2" }] });

    const result = await cancelSubscription("s3cret");

    expect(result).toEqual({ isOk: true, message: "Subscription cancelled." });
    expect(subscriptionsListMock).toHaveBeenCalledWith({ customer: "cus_123", status: "all" });
    expect(subscriptionsCancelMock).toHaveBeenCalledTimes(2);
  });

  it("marks the account cancelled even without a stripe customer", async () => {
    setUp({ cancelledCustomer: null });

    const result = await cancelSubscription("s3cret");

    expect(result).toEqual({ isOk: true, message: "Subscription cancelled." });
    expect(subscriptionsListMock).not.toHaveBeenCalled();
  });

  it("deletes the user and their subscriptions", async () => {
    setUp();
    subscriptionsListMock.mockResolvedValue({ data: [{ id: "sub_1" }] });
    adminMock.auth.admin.deleteUser.mockResolvedValue({ error: null });

    const result = await deleteAccount("s3cret");

    expect(result).toEqual({ isOk: true, message: "Account deleted." });
    expect(adminMock.auth.admin.deleteUser).toHaveBeenCalledWith("user-1");
  });

  it("reports a failed account name update", async () => {
    setUp({ updateError: { message: "database down" } });

    const result = await updateAccountName("Green Fleet", "s3cret");

    expect(result).toEqual({ error: "Could not update your account name.", isOk: false });
  });

  it("reports a failed email update", async () => {
    setUp({ updateError: { message: "database down" } });
    adminMock.auth.admin.updateUserById.mockResolvedValue({ error: null });

    const result = await updateAccountEmail("new@co.uk", "s3cret");

    expect(result).toEqual({ error: "Could not update your email address.", isOk: false });
  });

  it("reports a failed password change", async () => {
    setUp();
    adminMock.auth.admin.updateUserById.mockResolvedValue({ error: { message: "weak password" } });

    const result = await changePassword("oldpass", "newpass1");

    expect(result).toEqual({ error: "Could not change your password.", isOk: false });
  });

  it("reports a failed subscription cancellation", async () => {
    setUp({ updateError: { message: "database down" } });

    const result = await cancelSubscription("s3cret");

    expect(result).toEqual({ error: "Could not cancel your subscription.", isOk: false });
  });

  it("rejects a subscription cancellation with the wrong password", async () => {
    setUp();
    anonClientMock.auth.signInWithPassword.mockResolvedValue({ error: { message: "Invalid login" } });

    const result = await cancelSubscription("wrong");

    expect(result).toEqual({ error: "Incorrect password.", isOk: false });
    expect(subscriptionsListMock).not.toHaveBeenCalled();
  });

  it("reports a failed account deletion", async () => {
    setUp();
    adminMock.auth.admin.deleteUser.mockResolvedValue({ error: { message: "database down" } });

    const result = await deleteAccount("s3cret");

    expect(result).toEqual({ error: "Could not delete your account.", isOk: false });
  });

  it("rejects an account deletion with the wrong password", async () => {
    setUp();
    anonClientMock.auth.signInWithPassword.mockResolvedValue({ error: { message: "Invalid login" } });

    const result = await deleteAccount("wrong");

    expect(result).toEqual({ error: "Incorrect password.", isOk: false });
    expect(adminMock.auth.admin.deleteUser).not.toHaveBeenCalled();
  });
});
