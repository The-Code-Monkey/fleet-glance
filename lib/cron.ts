import type { MonthlyAlertItem } from "@/lib/monthly-alert-email";
import { buildMonthlyAlertEmail, buildMonthlyAlertSubject, buildMonthlyAlertText } from "@/lib/monthly-alert-email";
import { env } from "@/lib/env";

export interface Recipient {
  email: string;
  items: MonthlyAlertItem[];
}

export interface ResendConfig {
  apiKey: string;
  domain: string;
}

export function isUnauthorizedRequest(request: Request): boolean {
  const cronSecret = env("CRON_SECRET");

  return cronSecret !== undefined && cronSecret !== "" && request.headers.get("authorization") !== `Bearer ${cronSecret}`;
}

export async function parsedJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function parsedRecipients(request: Request): Promise<Recipient[]> {
  const body = await parsedJsonBody(request);

  if (typeof body !== "object" || body === null || !("recipients" in body) || !Array.isArray(body.recipients)) {
    return [];
  }

  return body.recipients as Recipient[];
}

export function resendHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
}

export function resendConfig(): { apiKey: string; domain: string; error: string | null } {
  const apiKey = env("RESEND_API_KEY");
  const domain = env("RESEND_EMAIL_DOMAIN") ?? "fleetglance.co.uk";

  if (apiKey === undefined || apiKey === "") {
    return { apiKey: "", domain, error: "Email service is not configured" };
  }

  return { apiKey, domain, error: null };
}

export async function sendMonthlyAlerts(recipients: Recipient[], config: ResendConfig) {
  const results = await Promise.all(
    recipients.map(async (recipient) => {
      const response = await fetch("https://api.resend.com/emails", {
        body: JSON.stringify({
          from: `FleetGlance <alerts@${config.domain}>`,

          html: buildMonthlyAlertEmail(recipient.items),

          subject: buildMonthlyAlertSubject(recipient.items),

          text: buildMonthlyAlertText(recipient.items),

          to: [recipient.email],
        }),

        headers: resendHeaders(config.apiKey),
        method: "POST",
      });

      return {
        email: recipient.email,

        isOk: response.ok,
      };
    })
  );

  return { results, sent: results.filter((result) => result.isOk).length };
}