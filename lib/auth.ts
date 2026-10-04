import { createClient } from "@/lib/supabase/client";

export type AuthOutcome = {
  data: {
    session?: { access_token: string } | null;
    user?: { id?: string } | null;
  };
  error: { message: string } | null;
};

export async function signInWithPassword(email: string, password: string): Promise<AuthOutcome> {
  const supabase = createClient();
  const outcome = await supabase.auth.signInWithPassword({ email, password });

  return outcome as AuthOutcome;
}

export async function signUpWithPassword(email: string, password: string, callbackUrl: string): Promise<AuthOutcome> {
  const supabase = createClient();
  const outcome = await supabase.auth.signUp({
    email,
    options: { emailRedirectTo: `${callbackUrl}?next=${encodeURIComponent("/auth/login")}` },
    password,
  });

  return outcome as AuthOutcome;
}