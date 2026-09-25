import { NextResponse } from "next/server";
import { readonlyURL } from "readonly-types";

import { createClient } from "@/lib/supabase/server";

async function GET(request: Request) {
  const requestUrl = readonlyURL(request.url);
  const code = validatedExchangeCode(requestUrl?.searchParams.get("code") ?? null);
  const destination = safeDestination(requestUrl?.searchParams.get("next") ?? null);
  const origin = requestUrl?.origin;

  if (code !== null) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        readonlyURL("/auth/login?error=auth_callback", origin)?.toString() ?? "/auth/login?error=auth_callback"
      );
    }
  }

  return NextResponse.redirect(readonlyURL(destination, origin)?.toString() ?? destination);
}

function safeDestination(next: string | null): string {
  if (next === null || next === "") {
    return "/auth/login";
  }

  return next.startsWith("/") && !next.startsWith("//") ? next : "/auth/login";
}

function validatedExchangeCode(code: string | null): string | null {
  if (code === null || code === "") {
    return null;
  }

  return code;
}

export { GET };