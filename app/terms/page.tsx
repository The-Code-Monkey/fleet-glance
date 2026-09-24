import type { Metadata } from "next";

import { LegalShell } from "@/app/components/legal-shell";

// eslint-disable-next-line import/no-unused-modules
export const metadata: Metadata = {
  description: "The terms that govern your use of FleetGlance.",
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <LegalShell>
      <h1>Terms of Service</h1>
      <p className="legal-updated">Last updated: 23 September 2026</p>

      <h2>1. Agreement</h2>
      <p>
        These terms form a contract between you (the customer) and FleetGlance, a company based in the United Kingdom.
        By creating an account or using the service you accept these terms. If you are using FleetGlance on behalf of a
        business, you confirm that you are authorised to bind that business.
      </p>

      <h2>2. The service</h2>
      <p>
        FleetGlance is a fleet management tool that tracks vehicle compliance information you enter, including MOT, tax
        and service records, and sends reminders. You are responsible for the accuracy of the information you provide
        and for continuing to comply with all legal requirements for your vehicles.
      </p>

      <h2>3. Your account</h2>
      <p>
        You must keep your login details secure and not share them. You are responsible for activity on your account. We
        may suspend or close accounts that breach these terms.
      </p>

      <h2>4. Subscriptions and payment</h2>
      <p>
        Paid plans are billed monthly or annually in advance through Stripe. Subscriptions renew automatically until
        cancelled. You can cancel at any time; access continues until the end of the paid period. Refunds are at our
        discretion and are not provided unless required by law.
      </p>

      <h2>5. Acceptable use</h2>
      <p>
        You will not misuse the service, attempt to access other customers&apos; data, or use the service unlawfully.
        You may not scrape, resell or redistribute FleetGlance data or features.
      </p>

      <h2>6. Intellectual property</h2>
      <p>
        FleetGlance and its software, design and content are owned by FleetGlance. Nothing in these terms grants you any
        rights except to use the service as permitted.
      </p>

      <h2>7. Limitation of liability</h2>
      <p>
        The service is provided &ldquo;as is&rdquo;. To the maximum extent permitted by law, FleetGlance is not liable
        for indirect or consequential losses, including lost profits, or for losses resulting from reliance on
        compliance information in the service. Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2>8. Termination</h2>
      <p>
        You may stop using FleetGlance at any time. We may terminate access on reasonable notice, or immediately if you
        breach these terms. On termination your data is deleted in line with our Privacy Policy.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update these terms from time to time. Material changes will be communicated by email to your account
        address. Continued use after changes take effect confirms your acceptance.
      </p>

      <h2>10. Law and contact</h2>
      <p>
        These terms are governed by English law. Questions about these terms can be sent to{" "}
        <a href="mailto:hello@fleetglance.co.uk">hello@fleetglance.co.uk</a>.
      </p>
    </LegalShell>
  );
}
