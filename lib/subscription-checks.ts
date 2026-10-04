import { Stripe } from "stripe";

import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Account {
  account_type: string;
  id: string;
  owner_email: string | null;
  stripe_customer_id: string | null;
}

export async function findFailingSubscriptions(secretKey: string, accounts: Account[]) {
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

export function hasStripeCustomerId(account: Account): account is Account & { stripe_customer_id: string } {
  return typeof account.stripe_customer_id === "string";
}

export async function loadPaidAccounts(): Promise<Account[]> {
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

export function routeConfig(): { apiKey: string; domain: string; error: string | null; secretKey: string } {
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