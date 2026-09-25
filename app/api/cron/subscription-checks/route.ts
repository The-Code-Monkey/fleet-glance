import { Stripe } from "stripe";

import { isUnauthorizedRequest, resendHeaders } from "@/lib/cron";
import { env } from "@/lib/env";
import {
  buildPaymentReminderEmail,
  buildPaymentReminderSubject,
  buildPaymentReminderText,
} from "@/lib/payment-alert-email";
import { createAdminClient } from "@/lib/supabase/admin";

interface Account {
  account_type: string;
  id: string;
  owner_email: string | null;
  stripe_customer_id: string | null;
}

async function findFailingSubscriptions(secretKey: string, accounts: Account[]) {
  const stripe = new Stripe(secretKey);
  const results = await Promise.all(
    accounts
      .filter(hasStripeCustomerId)
      .map(async (account) => {
        const { data } = await stripe.subscriptions.list({ customer: account.stripe_customer_id, status: "all" });
        const hasPaymentDue = data.some(
          (subscription) => subscription.status === "past_due" || subscription.status === "unpaid"
        );

        return hasPaymentDue ? account : null;
      })
  );

  return results.filter((entry): entry is Account & { stripe_customer_id: string } => entry !== null);
}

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

function hasStripeCustomerId(account: Account): account is Account & { stripe_customer_id: string } {
  return typeof account.stripe_customer_id === "string";
}

async function loadPaidAccounts(): Promise<Account[]> {
  const admin = createAdminClient();
  const { data: accounts } = await admin
    .from("accounts")
    .select("id, account_type, stripe_customer_id")
    .neq("stripe_customer_id", null)
    .is("cancelled_at", null);

  if (accounts === null || accounts.length === 0) {
    return [];
  }

  const { data: owners } = await admin
    .from("profiles")
    .select("account_id, email")
    .in(
      "account_id",
      accounts.map((account) => account.id)
    )
    .eq("role", "owner");

  const ownerByAccount = new Map(owners?.map((owner) => [owner.account_id, owner.email as string | null]) ?? []);

  return accounts.map((account) => ({
    account_type: account.account_type,
    id: account.id,
    owner_email: ownerByAccount.get(account.id) ?? null,
    stripe_customer_id: account.stripe_customer_id,
  }));
}

function routeConfig(): { apiKey: string; domain: string; error: string | null; secretKey: string } {
  const secretKey = env("STRIPE_SECRET_KEY");
  const apiKey = env("RESEND_API_KEY");
  const domain = env("RESEND_EMAIL_DOMAIN") ?? "fleetglance.co.uk";

  if (secretKey === undefined || secretKey === "") {
    return { apiKey: "", domain, error: "Stripe is not configured", secretKey: "" };
  }

  if (apiKey === undefined || apiKey === "") {
    return { apiKey: "", domain, error: "Email service is not configured", secretKey: "" };
  }

  return { apiKey, domain, error: null, secretKey };
}

export { GET };