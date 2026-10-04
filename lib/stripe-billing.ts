import { Stripe } from "stripe";

import { sleep } from "@/lib/async";
import { BASE36_RADIX, BASE_VEHICLE_ALLOWANCE, BILLING_MULTIPLIER, CENTS_PER_POUND, EXTRA_RATES, PROFILE_LOOKUP_RETRIES, PROFILE_LOOKUP_RETRY_DELAY_MS } from "@/lib/constants";
import { env } from "@/lib/env";
import { hasText } from "@/lib/guard";
import { type BillingCycle, getProduct, type Plan } from "@/lib/products";
import { createAdminClient } from "@/lib/supabase/admin";

async function findAccountProfile(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  attemptsLeft: number
): Promise<{ account_id: string } | null> {
  if (attemptsLeft === 0) {
    return null;
  }

  const { data } = await admin.from("profiles").select("account_id").eq("id", userId).single();

  if (data) {
    return data;
  }

  if (attemptsLeft === 1) {
    return null;
  }

  await sleep(PROFILE_LOOKUP_RETRY_DELAY_MS);

  return findAccountProfile(admin, userId, attemptsLeft - 1);
}

async function linkBoughtAccount(userId: string, stripeCustomerId: string, plan: Plan) {
  const admin = createAdminClient();
  const profile = await findAccountProfile(admin, userId, PROFILE_LOOKUP_RETRIES);

  if (profile === null) {
    return { error: "Account does not exist yet", isOk: false };
  }

  const { error } = await admin
    .from("accounts")
    .update({ account_type: plan, stripe_customer_id: stripeCustomerId })
    .eq("id", profile.account_id);

  if (error) {
    return { error: error.message, isOk: false };
  }

  return { isOk: true };
}

function planFor(metadata: Stripe.Checkout.Session["metadata"]): Plan {
  return metadata?.plan === "pro" ? "pro" : "standard";
}

function priceFor(productPriceInCents: number, plan: Plan, billing: BillingCycle, vehicleCount: number): number {
  const extraVehicles = Math.max(0, Math.floor(vehicleCount) - BASE_VEHICLE_ALLOWANCE);
  const extraPrice = EXTRA_RATES[plan] * CENTS_PER_POUND;

  return productPriceInCents + Math.round(extraVehicles * extraPrice * BILLING_MULTIPLIER[billing]);
}

async function resolveStripeCustomer(stripe: Stripe, session: Stripe.Checkout.Session): Promise<string | null> {
  const customerId = typeof session.customer === "string" ? session.customer : (session.customer?.id ?? null);

  if (customerId !== null) {
    return customerId;
  }

  // Checkout creates the Stripe customer up front, so the id can always be
  // recovered by email even when the session payload omits it.
  const email = session.customer_details?.email ?? session.customer_email ?? null;

  if (email === null) {
    return null;
  }

  const { data: customers } = await stripe.customers.list({ email, limit: 1 });

  return customers[0]?.id ?? null;
}

export async function linkStripeAccount(userId: string, sessionId: string) {
  const secretKey = env("STRIPE_SECRET_KEY");

  if (!hasText(secretKey) || !hasText(sessionId) || !hasText(userId)) {
    return { error: "Missing checkout or account details", isOk: false };
  }

  const stripe = new Stripe(secretKey);
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== "paid") {
    return { error: "Payment is not complete", isOk: false };
  }

  const resolvedCustomerId = await resolveStripeCustomer(stripe, session);

  if (resolvedCustomerId === null) {
    return { error: "Checkout has no Stripe customer", isOk: false };
  }

  return linkBoughtAccount(userId, resolvedCustomerId, planFor(session.metadata));
}

export async function startFleetGlanceCheckout(plan: Plan, billing: BillingCycle, vehicleCount = 1) {
  const secretKey = env("STRIPE_SECRET_KEY");

  if (!hasText(secretKey)) {
    throw new Error("Stripe is not configured");
  }

  const stripe = new Stripe(secretKey);
  const product = getProduct(plan, billing);
  const totalInCents = priceFor(product.priceInCents, plan, billing, vehicleCount);
  const origin = "https://fleetglance.co.uk";
  const session = await stripe.checkout.sessions.create({
    billing_address_collection: "required",
    cancel_url: `${origin}/?checkout=cancelled`,
    integration_identifier: `fleetglance_${Date.now().toString(BASE36_RADIX)}`,

    line_items: [
      {
        price_data: {
          currency: product.currency,

          product_data: {
            description: `${product.description}. Includes ${Math.max(1, Math.floor(vehicleCount))} vehicles.`,
            name: `${product.name} · ${billing}`,
          },

          recurring: { interval: billing === "monthly" ? "month" : "year" },
          unit_amount: totalInCents,
        },

        quantity: 1,
      },
    ],

    metadata: { billing, plan, vehicle_count: String(Math.max(1, Math.floor(vehicleCount))) },
    mode: "subscription",
    success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
  });

  if (!hasText(session.url)) {
    throw new Error("Unable to create checkout session");
  }

  return session.url;
}

export async function cancelSubscriptions(stripeCustomerId: string): Promise<void> {
  const secretKey = env("STRIPE_SECRET_KEY");

  if (!hasText(secretKey)) {
    return;
  }

  const stripe = new Stripe(secretKey);
  const { data: subscriptions } = await stripe.subscriptions.list({
    customer: stripeCustomerId,
    status: "all",
  });

  await Promise.all(subscriptions.map(async (subscription) => await stripe.subscriptions.cancel(subscription.id)));
}

export async function cancelAccountSubscriptions(admin: ReturnType<typeof createAdminClient>, accountId: string | null): Promise<void> {
  if (accountId === null) {
    return;
  }

  const { data: account } = await admin.from("accounts").select("stripeCustomerId:stripeCustomerId").eq("id", accountId).single();
  const stripeCustomerId = typeof account?.stripeCustomerId === "string" ? account.stripeCustomerId : null;

  if (stripeCustomerId !== null) {
    await cancelSubscriptions(stripeCustomerId);
  }
}