'use server'

import Stripe from 'stripe'
import { getProduct, type BillingCycle, type Plan } from '@/lib/products'

export async function startFleetGlanceCheckout(plan: Plan, billing: BillingCycle, vehicleCount = 1) {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) throw new Error('Stripe is not configured')

  const stripe = new Stripe(secretKey)
  const product = getProduct(plan, billing)
  const extraVehicles = Math.max(0, Math.floor(vehicleCount) - 5)
  const extraPrice = plan === 'standard' ? 200 : 400
  const yearlyMultiplier = billing === 'yearly' ? 12 * 0.95 : 1
  const totalInCents = product.priceInCents + Math.round(extraVehicles * extraPrice * yearlyMultiplier)
  const origin = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL?.replace(/\/auth\/callback$/, '') || 'http://localhost:3000'
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: product.currency,
        unit_amount: totalInCents,
        recurring: { interval: billing === 'monthly' ? 'month' : 'year' },
        product_data: { name: `${product.name} · ${billing}`, description: `${product.description}. Includes ${Math.max(1, Math.floor(vehicleCount))} vehicles.` },
      },
    }],
    success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/?checkout=cancelled`,
    billing_address_collection: 'required',
    integration_identifier: `fleetglance_${Math.random().toString(36).slice(2, 10)}`,
  })

  if (!session.url) throw new Error('Unable to create checkout session')
  return session.url
}
