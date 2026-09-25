import { isUnauthorizedRequest, parsedJsonBody, resendHeaders } from "@/lib/cron";
import { env } from "@/lib/env";
import {
  buildMonthlyAlertEmail,
  buildMonthlyAlertSubject,
  buildMonthlyAlertText,
  type MonthlyAlertItem,
} from "@/lib/monthly-alert-email";

interface Recipient {
  email: string;
  items: MonthlyAlertItem[];
}

interface ResendConfig {
  apiKey: string;
  domain: string;
}

function GET(request: Request) {
  if (isUnauthorizedRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  return Response.json({ message: "Monthly alert job is ready. Connect recipient data to send alerts.", sent: 0 });
}

async function POST(request: Request) {
  if (isUnauthorizedRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recipients = (((await parsedJsonBody(request)) as { recipients?: Recipient[] } | null)?.recipients ?? []);

  if (recipients.length === 0) {
    return Response.json({ sent: 0 });
  }

  const config = resendConfig();

  if (config.error !== null) {
    return Response.json({ error: config.error }, { status: 503 });
  }

  return Response.json(await sendMonthlyAlerts(recipients, config));
}

function resendConfig(): { apiKey: string; domain: string; error: string | null } {
  const apiKey = env("RESEND_API_KEY");
  const domain = env("RESEND_EMAIL_DOMAIN") ?? "fleetglance.co.uk";

  if (apiKey === undefined || apiKey === "") {
    return { apiKey: "", domain, error: "Email service is not configured" };
  }

  return { apiKey, domain, error: null };
}

async function sendMonthlyAlerts(recipients: Recipient[], config: ResendConfig) {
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

export { GET, POST };