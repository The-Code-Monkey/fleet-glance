import { isUnauthorizedRequest, resendHeaders } from "@/lib/cron";
import { buildPaymentReminderEmail, buildPaymentReminderSubject, buildPaymentReminderText } from "@/lib/payment-alert-email";
import {
  findFailingSubscriptions,
  loadPaidAccounts,
  routeConfig,
} from "@/lib/subscription-checks";

async function GET(request: Request) {
  if (isUnauthorizedRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = routeConfig();

  if (config.error !== null) {
    return Response.json({ error: config.error }, { status: 503 });
  }

  const accounts = await loadPaidAccounts();
  const affected = await findFailingSubscriptions(config.secretKey, accounts);

  const results = await Promise.all(
    affected.map(async (account) => {
      if (account.owner_email === null || account.owner_email === "") {
        return { email: null, isOk: false };
      }

      const planName = account.account_type === "pro" ? "Pro" : "Standard";
      const response = await fetch("https://api.resend.com/emails", {
        body: JSON.stringify({
          from: `FleetGlance <alerts@${config.domain}>`,

          html: buildPaymentReminderEmail(planName),

          subject: buildPaymentReminderSubject(),

          text: buildPaymentReminderText(planName),

          to: [account.owner_email],
        }),

        headers: resendHeaders(config.apiKey),
        method: "POST",
      });

      return {
        email: account.owner_email,

        isOk: response.ok,
      };
    })
  );

  return Response.json({
    affected: affected.length,
    checked: accounts.length,
    sent: results.filter((result) => result.isOk).length,
  });
}

export { GET };