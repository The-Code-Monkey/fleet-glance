import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

   

export async function GET(request: Request) {
   

  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");
  const destination = next !== null && next !== "" && next.startsWith("/") && !next.startsWith("//") ? next : "/auth/login";

  if (code !== null && code !== "") {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {

      return NextResponse.redirect(new URL("/auth/login?error=auth_callback", requestUrl.origin));
    }
  }

   

  return NextResponse.redirect(new URL(destination, requestUrl.origin));
}
