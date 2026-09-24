// eslint-disable-next-line @typescript-eslint/naming-convention
export const PRODUCTS = {
  proMonthly: {
    currency: "gbp" as const,
    description: "SMS alerts, multiple users and document storage",
    id: "pro-monthly",
    name: "Pro plan",
    priceInCents: 1200,
  },

  proYearly: {
    currency: "gbp" as const,
    description: "SMS alerts, multiple users and document storage",
    id: "pro-yearly",
    name: "Pro plan",
    priceInCents: 13_680,
  },

  standardMonthly: {
    currency: "gbp" as const,
    description: "Email alerts and core vehicle tracking",
    id: "standard-monthly",
    name: "Standard plan",
    priceInCents: 500,
  },

  standardYearly: {
    currency: "gbp" as const,
    description: "Email alerts and core vehicle tracking",
    id: "standard-yearly",
    name: "Standard plan",
    priceInCents: 5700,
  },
} as const;

export type BillingCycle = "monthly" | "yearly";
export type Plan = "standard" | "pro";

export function getProduct(plan: Plan, billing: BillingCycle) {
  return PRODUCTS[`${plan}${billing === "monthly" ? "Monthly" : "Yearly"}`];
}
