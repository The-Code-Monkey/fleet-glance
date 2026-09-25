"use client";

import React, { useEffect } from "react";

import MarketingHome from "./components/MarketingHome";
import { polyfilledFetch, SafeSearchParameters } from "./lib/compatPolyfills";
import { readonlyUrl } from "./lib/urlHelpers";

interface CheckoutVerifyResponse {
  email?: string;
  isPaid: boolean;
}

function handleAuth(parameters: Readonly<SafeSearchParameters>): void {
  const authCode = parameters.get("code");

  if (authCode !== null && authCode !== "" && globalThis.location.pathname === "/") {
    const callbackUrl = readonlyUrl(globalThis.location.origin, "/auth/callback", {
      code: authCode,
      next: "/auth/login",
    });

    globalThis.location.replace(callbackUrl);
  }
}

function Page() {
  useEffect(() => {
    async function run() {
      try {
        const parameters = new SafeSearchParameters(globalThis.location.search);

        handleAuth(parameters);


        const result = await verifySession(parameters);

        if (result === null || !result.isPaid) {
          return;
        }


        redirectCreateAccount(result.email, result.sessionId);
      } catch {
        // Ignore error
      }
    }

    void run();
  }, []);

  return <MarketingHome />;
}

function redirectCreateAccount(email: string | undefined, sessionId: string): void {
  const nextUrl = readonlyUrl(globalThis.location.origin, "/auth/create-account", {
    sessionId,
    ...(email !== undefined && email !== "" ? { email } : {}),
  });

  globalThis.location.assign(nextUrl);
}

async function verifySession(
  parameters: Readonly<SafeSearchParameters>
): Promise<{ email?: string; isPaid: boolean; sessionId: string } | null> {
  const sessionId = parameters.get("session_id");

  if (sessionId === null || sessionId === "" || parameters.get("checkout") !== "success") {
    return null;
  }

  const resp = await polyfilledFetch(`/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}`);

  const response: CheckoutVerifyResponse = await resp.json();
  const email = typeof response.email === "string" ? response.email : undefined;

  return { email, isPaid: response.isPaid, sessionId };
}

export default Page;
