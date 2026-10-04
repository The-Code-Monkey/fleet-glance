import { NextResponse } from "next/server";
import { readonlyURL } from "readonly-types";

import { safeDestination, validatedExchangeCode } from "@/lib/auth-callback";
import { createClient } from "@/lib/supabase/server";

async function GET(request: Request) {
  const requestUrl = readonlyURL(request.url);
  const code = validatedExchangeCode(requestUrl?.searchParams.get("code") ?? null);
  const destination = safeDestination(requestUrl?.searchParams.get("next") ?? null);
  const requestOrigin = requestUrl?.origin;

  if (code !== null) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        readonlyURL("/auth/login?error=auth_callback", requestOrigin)?.toString() ?? "/auth/login?error=auth_callback"
      );
    }
  }

  return NextResponse.redirect(readonlyURL(destination, requestOrigin)?.toString() ?? destination);
}

export { GET };