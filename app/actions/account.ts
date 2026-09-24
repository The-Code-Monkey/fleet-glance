"use server";

import { createClient } from "@supabase/supabase-js";
import { Stripe } from "stripe";

import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

type AccountActionResult = { isOk: true; message: string; } | { error: string; isOk: false };

async function accountContext(userId: string) {
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("email, accountId:account_id").eq("id", userId).single();

  return { admin, profile };
}

async function cancelSubscription(password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const passwordError = profile ? await requirePassword(profile, password) : null;

  if (passwordError !== null) {
    return { error: passwordError || "Incorrect password.", isOk: false };
  }

  const { data: account } = await admin
    .from("accounts")
    .select("stripeCustomerId:stripeCustomerId")
    .eq("id", profile?.accountId)
    .single();
  const secretKey = env("STRIPE_SECRET_KEY");

  if (account?.stripeCustomerId && secretKey) {
    const stripe = new Stripe(secretKey);
    const { data: subscriptions } = await stripe.subscriptions.list({
      customer: account.stripeCustomerId,
      status: "all",
    });

    await Promise.all(subscriptions.map(async (subscription) => await stripe.subscriptions.cancel(subscription.id)));
  }

  const { error } = await admin
    .from("accounts")
    .update({ cancelled_at: new Date().toISOString() })
    .eq("id", profile?.accountId);

  return error
    ? { error: "Could not cancel your subscription.", isOk: false }
    : { isOk: true, message: "Subscription cancelled." };
}

async function changePassword(currentPassword: string, newPassword: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);

  if (newPassword.length < 6) {
    return { error: "New password must be at least 6 characters.", isOk: false };
  }

  const passwordError = profile ? await requirePassword(profile, currentPassword) : null;

  if (passwordError !== null) {
    return { error: passwordError || "Incorrect password.", isOk: false };
  }

  const { error } = await admin.auth.admin.updateUserById(user.id, { password: newPassword });

  return error ? { error: "Could not change your password.", isOk: false } : { isOk: true, message: "Password updated." };
}

async function currentUser() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.id) {
    throw new Error("Not signed in");
  }

  return user;
}

async function deleteAccount(password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const passwordError = profile ? await requirePassword(profile, password) : null;

  if (passwordError !== null) {
    return { error: passwordError || "Incorrect password.", isOk: false };
  }

  const { data: account } = await admin
    .from("accounts")
    .select("stripeCustomerId:stripeCustomerId")
    .eq("id", profile?.accountId)
    .single();
  const secretKey = env("STRIPE_SECRET_KEY");

  if (account?.stripeCustomerId && secretKey) {
    const stripe = new Stripe(secretKey);
    const { data: subscriptions } = await stripe.subscriptions.list({
      customer: account.stripeCustomerId,
      status: "all",
    });

    await Promise.all(subscriptions.map(async (subscription) => await stripe.subscriptions.cancel(subscription.id)));
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);

  return error ? { error: "Could not delete your account.", isOk: false } : { isOk: true, message: "Account deleted." };
}

async function requirePassword(profile: { email: string | null }, password: string): Promise<string | null> {
  const { email } = profile;

  if (!email) {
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

  const passwordError = profile ? await requirePassword(profile, password) : null;

  if (passwordError !== null) {
    return { error: passwordError || "Incorrect password.", isOk: false };
  }

  const { error: authError } = await admin.auth.admin.updateUserById(user.id, { email: trimmed });

  if (authError) {
    return { error: "Could not update your email address.", isOk: false };
  }

  const { error: profileError } = await admin.from("profiles").update({ email: trimmed }).eq("id", user.id);

  return profileError
    ? { error: "Could not update your email address.", isOk: false }
    : { isOk: true, message: "Email address updated." };
}

async function updateAccountName(name: string, password: string): Promise<AccountActionResult> {
  const user = await currentUser();
  const { admin, profile } = await accountContext(user.id);
  const trimmed = name.trim();

  if (!trimmed) {
    return { error: "Enter an account name.", isOk: false };
  }

  const passwordError = profile ? await requirePassword(profile, password) : null;

  if (passwordError !== null) {
    return { error: passwordError || "Incorrect password.", isOk: false };
  }

  const { error } = await admin.from("accounts").update({ name: trimmed }).eq("id", profile?.accountId);

  return error
    ? { error: "Could not update your account name.", isOk: false }
    : { isOk: true, message: "Account name updated." };
}

async function verifyPassword(email: string, password: string) {
  const anon = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL")!,
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")!,
    {

    auth: { persistSession: false },
  });
  const { error } = await anon.auth.signInWithPassword({ email, password });

  return !error;
}

export {
  cancelSubscription,
  changePassword,
  deleteAccount,
  updateAccountEmail,
  updateAccountName,
};
