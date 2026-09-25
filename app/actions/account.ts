"use server";

import {
  type AccountActionResult,
  accountContext,
  currentUser,
  guardedPassword,
  replaceAccountEmail,
  replaceAccountName,
} from "@/lib/account-service";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { hasText } from "@/lib/guard";
import { cancelAccountSubscriptions } from "@/lib/stripe-billing";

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

export { cancelSubscription, changePassword, deleteAccount, updateAccountEmail, updateAccountName };