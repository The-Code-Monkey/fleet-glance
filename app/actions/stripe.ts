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
  const email = session.customer_details?.email ?? session.customer_email ?? null

  // Checkout creates the Stripe customer up front, so the id can always be
  // recovered by email even when the session payload omits it.
  let resolvedCustomerId = customerId
  if (!resolvedCustomerId && email) {
    const { data: customers } = await stripe.customers.list({ email, limit: 1 })
    resolvedCustomerId = customers[0]?.id ?? null
  }
  if (!resolvedCustomerId) return { ok: false, error: 'Checkout has no Stripe customer' }

  const plan: Plan = session.metadata?.plan === 'pro' ? 'pro' : 'standard'
  const admin = createAdminClient()

  // The profile and account are created by an AFTER INSERT trigger on
  // auth.users; usually present by the time the client returns from signUp,
  // but retry briefly to absorb trigger lag.
  let profile: { account_id: string } | null = null
  for (let attempt = 0; attempt < 4 && !profile; attempt += 1) {
    const { data } = await admin.from('profiles').select('account_id').eq('id', userId).single()
    if (data) profile = data
    else if (attempt < 3) await new Promise(timeout => setTimeout(timeout, 400))
  }
  if (!profile) return { ok: false, error: 'Account does not exist yet' }

  const { error } = await admin.from('accounts').update({ stripe_customer_id: resolvedCustomerId, account_type: plan }).eq('id', profile.account_id)
  return error ? { ok: !error, error: error?.message } : { ok: true }
}
