"use client";

import { useEffect } from "react";

import { handleAuth, redirectCreateAccount, verifySession } from "@/lib/auth-redirect";

import MarketingHome from "./components/MarketingHome";
import { SafeSearchParameters } from "./lib/compatPolyfills";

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

export default Page;