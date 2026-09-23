'use server'

import Stripe from 'stripe'
import { getProduct, type BillingCycle, type Plan } from '@/lib/products'
import { createAdminClient } from '@/lib/supabase/admin'

export async function startFleetGlanceCheckout(plan: Plan, billing: BillingCycle, vehicleCount = 1) {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) throw new Error('Stripe is not configured')

  const stripe = new Stripe(secretKey)
  const product = getProduct(plan, billing)
  const extraVehicles = Math.max(0, Math.floor(vehicleCount) - 5)
  const extraPrice = plan === 'standard' ? 200 : 400
  const yearlyMultiplier = billing === 'yearly' ? 12 * 0.95 : 1
  const totalInCents = product.priceInCents + Math.round(extraVehicles * extraPrice * yearlyMultiplier)
  const origin = 'https://fleetglance.co.uk'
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
    metadata: { plan, billing, vehicle_count: String(Math.max(1, Math.floor(vehicleCount))) },
    integration_identifier: `fleetglance_${Math.random().toString(36).slice(2, 10)}`,
  })

  if (!session.url) throw new Error('Unable to create checkout session')
  return session.url
}

export async function linkStripeAccount(userId: string, sessionId: string) {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey || !sessionId || !userId) return { ok: false, error: 'Missing checkout or account details' }

  const stripe = new Stripe(secretKey)
  const session = await stripe.checkout.sessions.retrieve(sessionId)
  if (session.payment_status !== 'paid') return { ok: false, error: 'Payment is not complete' }
  const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null
  if (!customerId) return { ok: false, error: 'Checkout has no Stripe customer' }

  const plan: Plan = session.metadata?.plan === 'pro' ? 'pro' : 'standard'
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('account_id').eq('id', userId).single()
  if (!profile) return { ok: false, error: 'Account does not exist' }
  const { error } = await admin.from('accounts').update({ stripe_customer_id: customerId, account_type: plan }).eq('id', profile.account_id)
  return { ok: !error, error: error?.message }
}
