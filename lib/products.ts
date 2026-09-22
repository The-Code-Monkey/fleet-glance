export const PRODUCTS = {
  standardMonthly: { id: 'standard-monthly', name: 'Standard plan', description: 'Email alerts and core vehicle tracking', priceInCents: 500, currency: 'gbp' as const },
  standardYearly: { id: 'standard-yearly', name: 'Standard plan', description: 'Email alerts and core vehicle tracking', priceInCents: 5700, currency: 'gbp' as const },
  proMonthly: { id: 'pro-monthly', name: 'Pro plan', description: 'SMS alerts, multiple users and document storage', priceInCents: 1200, currency: 'gbp' as const },
  proYearly: { id: 'pro-yearly', name: 'Pro plan', description: 'SMS alerts, multiple users and document storage', priceInCents: 13680, currency: 'gbp' as const },
} as const

export type BillingCycle = 'monthly' | 'yearly'
export type Plan = 'standard' | 'pro'

export function getProduct(plan: Plan, billing: BillingCycle) {
  return PRODUCTS[`${plan}${billing === 'monthly' ? 'Monthly' : 'Yearly'}` as keyof typeof PRODUCTS]
}
