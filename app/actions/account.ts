"use server";

import { createClient } from "@supabase/supabase-js";

import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { env } from "@/lib/env";
import { hasText } from "@/lib/guard";
import { cancelAccountSubscriptions } from "@/lib/stripe-billing";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

type AccountActionResult = { isOk: true; message: string } | { error: string; isOk: false };

async function accountContext(userId: string) {
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("email, accountId:account_id").eq("id", userId).single();

  return { admin, profile };
}

async function cancelSubscription(password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const passwordError = await guardedPassword(profile, password);

  if (passwordError !== null) {
    return { error: passwordError, isOk: false };
  }

  await cancelAccountSubscriptions(admin, profile?.accountId ?? null);

  const { error } = await admin.from("accounts").update({ cancelled_at: new Date().toISOString() }).eq("id", profile?.accountId);

  return error
    ? { error: "Could not cancel your subscription.", isOk: false }
    : { isOk: true, message: "Subscription cancelled." };
}

async function changePassword(currentPassword: string, newPassword: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`, isOk: false };
  }

  const passwordError = await guardedPassword(profile, currentPassword);

  if (passwordError !== null) {
    return { error: passwordError, isOk: false };
  }

  const { error } = await admin.auth.admin.updateUserById(user.id, { password: newPassword });

  return error ? { error: "Could not change your password.", isOk: false } : { isOk: true, message: "Password updated." };
}

async function currentUser() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user === null || user.id === "") {
    throw new Error("Not signed in");
  }

  return user;
}

async function deleteAccount(password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const passwordError = await guardedPassword(profile, password);

  if (passwordError !== null) {
    return { error: passwordError, isOk: false };
  }

  await cancelAccountSubscriptions(admin, profile?.accountId ?? null);

  const { error } = await admin.auth.admin.deleteUser(user.id);

  if (error) {
    return { error: "Could not delete your account.", isOk: false };
  }

  return { isOk: true, message: "Account deleted." };
}

async function guardedPassword(profile: { email: string | null } | null, password: string): Promise<string | null> {
  return profile === null ? null : await requirePassword(profile, password);
}

async function replaceAccountEmail(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  trimmed: string
): Promise<AccountActionResult> {
  const { error: authError } = await admin.auth.admin.updateUserById(userId, { email: trimmed });

  if (authError) {
    return { error: "Could not update your email address.", isOk: false };
  }

  const { error: profileError } = await admin.from("profiles").update({ email: trimmed }).eq("id", userId);

  if (profileError) {
    return { error: "Could not update your email address.", isOk: false };
  }

  return { isOk: true, message: "Email address updated." };
}

async function replaceAccountName(
  admin: ReturnType<typeof createAdminClient>,
  accountId: string | null,
  trimmed: string
): Promise<AccountActionResult> {
  const { error } = await admin.from("accounts").update({ name: trimmed }).eq("id", accountId);

  if (error) {
    return { error: "Could not update your account name.", isOk: false };
  }

  return { isOk: true, message: "Account name updated." };
}

async function requirePassword(profile: { email: string | null }, password: string): Promise<string | null> {
  const { email } = profile;

  if (!hasText(email)) {
    return "This account has no email address to verify against.";
  }

  return (await verifyPassword(email, password)) ? null : "Incorrect password.";
}

async function updateAccountEmail(email: string, password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const trimmed = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/v.test(trimmed)) {
    return { error: "Enter a valid email address.", isOk: false };
  }

  const passwordError = await guardedPassword(profile, password);

  if (passwordError !== null) {
    return { error: passwordError, isOk: false };
  }

  return await replaceAccountEmail(admin, user.id, trimmed);
}

async function updateAccountName(name: string, password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const trimmed = name.trim();
  const passwordError = await guardedPassword(profile, password);

  if (passwordError !== null) {
    return { error: passwordError, isOk: false };
  }

  if (!hasText(trimmed)) {
    return { error: "Enter an account name.", isOk: false };
  }

  return await replaceAccountName(admin, profile?.accountId ?? null, trimmed);
}

async function verifyPassword(email: string, password: string) {
  const anon = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL")!,
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")!,
    {
      auth: { persistSession: false },
    }
  );
  const { error } = await anon.auth.signInWithPassword({ email, password });

  return !error;
}

export { cancelSubscription, changePassword, deleteAccount, updateAccountEmail, updateAccountName };