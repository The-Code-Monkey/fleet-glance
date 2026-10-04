import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";
import { hasText } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

export type AccountActionResult = { isOk: true; message: string } | { error: string; isOk: false };

export type AccountContext = {
  admin: ReturnType<typeof createAdminClient>;
  profile: { email: string | null; accountId: string | null } | null;
};

export async function accountContext(userId: string): Promise<AccountContext> {
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("email, accountId:account_id").eq("id", userId).single();

  return { admin, profile: (profile ?? null) as AccountContext["profile"] };
}

export type SessionUser = { id: string };

export async function currentUser(): Promise<SessionUser> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user === null || user.id === "") {
    throw new Error("Not signed in");
  }

  return user as SessionUser;
}

export async function replaceAccountEmail(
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

export async function replaceAccountName(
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

export async function requirePassword(profile: { email: string | null }, password: string): Promise<string | null> {
  const { email } = profile;

  if (!hasText(email)) {
    return "This account has no email address to verify against.";
  }

  return (await verifyPassword(email, password)) ? null : "Incorrect password.";
}

export async function guardedPassword(profile: { email: string | null } | null, password: string): Promise<string | null> {
  return profile === null ? null : await requirePassword(profile, password);
}

export async function verifyPassword(email: string, password: string) {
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