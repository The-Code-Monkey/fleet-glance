import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

   
  // eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
export async function GET(request: Request) {
   
  // eslint-disable-next-line total-functions/no-partial-url-constructor
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");
  const destination = next !== null && next !== "" && next.startsWith("/") && !next.startsWith("//") ? next : "/auth/login";

  if (code !== null && code !== "") {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      // eslint-disable-next-line total-functions/no-partial-url-constructor
      return NextResponse.redirect(new URL("/auth/login?error=auth_callback", requestUrl.origin));
    }
  }

   
  // eslint-disable-next-line total-functions/no-partial-url-constructor
  return NextResponse.redirect(new URL(destination, requestUrl.origin));
}
