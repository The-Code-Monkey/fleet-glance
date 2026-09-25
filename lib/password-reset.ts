import { createClient } from "@/lib/supabase/client";

export function confirmationMatches(left: string, right: string): boolean {
  return left === right;
}

export function submitButtonLabel(mode: "request" | "update"): string {
  return mode === "request" ? "Email me a reset link" : "Update password";
}

export async function passwordUpdateStatus(
  password: string,
  confirmation: string
): Promise<{ isComplete: boolean; message: string }> {
  const supabase = createClient();

  if (!confirmationMatches(password, confirmation)) {
    return { isComplete: false, message: "Your passwords do not match." };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error !== null && error !== undefined) {
    return { isComplete: false, message: "We could not update your password. Please request a new reset link." };
  }

  return { isComplete: true, message: "Your password has been updated. You can now sign in." };
}

export async function resetEmailStatus(email: string, origin: string): Promise<{ isComplete: boolean; message: string }> {
  const supabase = createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
  });

  if (error !== null && error !== undefined) {
    return { isComplete: false, message: "We could not send that reset email. Please check the address and try again." };
  }

  return { isComplete: false, message: "Check your inbox for a secure password reset link." };
}