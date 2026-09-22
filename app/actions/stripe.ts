'use server'

import Stripe from 'stripe'
import { PRODUCTS } from '@/lib/products'

export async function startFleetGlanceCheckout() {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) throw new Error('Stripe is not configured')

  const stripe = new Stripe(secretKey)
  const product = PRODUCTS.fleetglanceAccess
  const origin = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL?.replace(/\/auth\/callback$/, '') || 'http://localhost:3000'
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: product.currency,
        unit_amount: product.priceInCents,
        product_data: { name: product.name, description: product.description },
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
