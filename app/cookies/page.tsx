import type { Metadata } from "next";

import { LegalShell } from "@/app/components/legal-shell";

// eslint-disable-next-line import/no-unused-modules
export const metadata: Metadata = {
  description: "How FleetGlance uses cookies and similar technologies.",
  title: "Cookie Policy",
};

export default function CookiePage() {
  return (
    <LegalShell>
      <h1>Cookie Policy</h1>
      <p className="legal-updated">Last updated: 23 September 2026</p>

      <h2>1. What are cookies?</h2>
      <p>
        Cookies are small text files stored on your device by your browser. They help websites work correctly and
        remember your preferences.
      </p>

      <h2>2. Strictly necessary cookies</h2>
      <p>
        FleetGlance uses only strictly necessary cookies that are required for the service to function, specifically the
        session cookie that keeps you signed in to your account. These cookies do not collect personal information for
        marketing purposes and cannot be switched off in the service.
      </p>

      <h2>3. No third-party or advertising cookies</h2>
      <p>
        FleetGlance does not use third-party tracking cookies, advertising cookies, or cookies from marketing or
        analytics partners that profile your browsing. We do not build advertising profiles of you.
      </p>

      <h2>4. Consent</h2>
      <p>
        Because the only cookies we set are strictly necessary, you do not need to give separate consent for them under
        the Privacy and Electronic Communications Regulations 2003. No cookie consent banner is required.
      </p>

      <h2>5. Managing cookies</h2>
      <p>
        You can block or delete cookies in your browser settings. Blocking the session cookie will prevent you from
        signing in to FleetGlance.
      </p>

      <h2>6. Contact</h2>
      <p>
        Questions about this policy can be sent to <a href="mailto:hello@fleetglance.co.uk">hello@fleetglance.co.uk</a>.
      </p>
    </LegalShell>
  );
}
