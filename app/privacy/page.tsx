import type { Metadata } from "next";

import { LegalShell } from "@/app/components/legal-shell";

// eslint-disable-next-line import/no-unused-modules
export const metadata: Metadata = {
  description: "How FleetGlance collects, uses and protects your personal data.",
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <LegalShell>
      <h1>Privacy Policy</h1>
      <p className="legal-updated">Last updated: 23 September 2026</p>

      <h2>1. Who we are</h2>
      <p>
        FleetGlance (FleetGlance.co.uk) is the data controller for personal data collected through the service. Contact:{" "}
        <a href="mailto:hello@fleetglance.co.uk">hello@fleetglance.co.uk</a>.
      </p>

      <h2>2. What we collect</h2>
      <p>
        We collect the information you provide to create an account (name, work email address), payment information
        (processed by our payment provider Stripe) and the vehicle and fleet data you enter (registration numbers, MOT,
        tax and service dates). We also collect limited technical data such as IP address for security.
      </p>

      <h2>3. Legal basis</h2>
      <p>
        We process personal data on the following grounds under the UK GDPR and the Data Protection Act 2018:
        performance of our contract with you (providing the service), our legitimate interests (security, preventing
        fraud, improving the service), legal obligations (tax and accounting), and consent where we ask for it.
      </p>

      <h2>4. How we use data</h2>
      <p>
        We use your data to run the service, send operational and reminder emails, process payments, prevent abuse, and
        meet legal obligations. We do not sell your personal data.
      </p>

      <h2>5. Sharing</h2>
      <p>
        We share data only with processors who act on our instructions, including our hosting provider (Vercel),
        database provider (Supabase), email provider (Resend) and payment provider (Stripe). These providers are bound
        by data protection agreements.
      </p>

      <h2>6. Retention</h2>
      <p>
        We keep your data for as long as your account is active and for a reasonable period afterwards to meet legal
        obligations or resolve disputes. You can request deletion of your data at any time.
      </p>

      <h2>7. Your rights</h2>
      <p>
        Under UK GDPR you have the right to access, rectify, erase and port your personal data, restrict or object to
        processing, and withdraw consent. To exercise these rights email{" "}
        <a href="mailto:hello@fleetglance.co.uk">hello@fleetglance.co.uk</a>.
      </p>

      <h2>8. International transfers</h2>
      <p>
        Your data is processed on infrastructure located in the UK and the European Economic Area and, where providers
        route through the United States, under appropriate safeguards such as the UK International Data Transfer
        Agreement.
      </p>

      <h2>9. Security</h2>
      <p>
        We use encryption in transit and at rest, role-based access controls and regular reviews to protect your data.
        No method of transmission is completely secure.
      </p>

      <h2>10. Complaints</h2>
      <p>
        If you believe we have not processed your data lawfully you may also complain to the Information
        Commissioner&apos;s Office: <a href="https://ico.org.uk">ico.org.uk</a>.
      </p>
    </LegalShell>
  );
}
