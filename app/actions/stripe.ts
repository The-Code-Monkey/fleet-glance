"use server";

import type { BillingCycle, Plan } from "@/lib/products";
import { linkStripeAccount as linkStripeAccountImpl, startFleetGlanceCheckout as startFleetGlanceCheckoutImpl } from "@/lib/stripe-billing";

export async function linkStripeAccount(userId: string, sessionId: string) {
  return await linkStripeAccountImpl(userId, sessionId);
}

export async function startFleetGlanceCheckout(plan: Plan, billing: BillingCycle, vehicleCount = 1) {
  return await startFleetGlanceCheckoutImpl(plan, billing, vehicleCount);
}