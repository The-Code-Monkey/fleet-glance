'use server'

import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type AccountActionResult = { ok: true; message: string } | { ok: false; error: string }

async function currentUser() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.id) throw new Error('Not signed in')
  return user
}

async function verifyPassword(email: string, password: string) {
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  )
  const { error } = await anon.auth.signInWithPassword({ email, password })
  return !error
}

async function requirePassword(profile: { email: string | null }, password: string): Promise<string | null> {
  const email = profile.email
  if (!email) return 'This account has no email address to verify against.'
  return (await verifyPassword(email, password)) ? null : 'Incorrect password.'
}

async function accountContext(userId: string) {
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('email, account_id').eq('id', userId).single()
  return { admin, profile }
}

export async function updateAccountName(name: string, password: string): Promise<AccountActionResult> {
  const user = await currentUser()
  const { admin, profile } = await accountContext(user.id)
  const trimmed = name.trim()
  if (!trimmed) return { ok: false, error: 'Enter an account name.' }
  const passwordError = profile ? await requirePassword(profile, password) : null
  if (passwordError) return { ok: false, error: passwordError || 'Incorrect password.' }
  const { error } = await admin.from('accounts').update({ name: trimmed }).eq('id', profile!.account_id)
  return error ? { ok: false, error: 'Could not update your account name.' } : { ok: true, message: 'Account name updated.' }
}

export async function updateAccountEmail(email: string, password: string): Promise<AccountActionResult> {
  const user = await currentUser()
  const { admin, profile } = await accountContext(user.id)
  const trimmed = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return { ok: false, error: 'Enter a valid email address.' }
  const passwordError = profile ? await requirePassword(profile, password) : null
  if (passwordError) return { ok: false, error: passwordError || 'Incorrect password.' }
  const { error: authError } = await admin.auth.admin.updateUserById(user.id, { email: trimmed })
  if (authError) return { ok: false, error: 'Could not update your email address.' }
  const { error: profileError } = await admin.from('profiles').update({ email: trimmed }).eq('id', user.id)
  return profileError ? { ok: false, error: 'Could not update your email address.' } : { ok: true, message: 'Email address updated.' }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<AccountActionResult> {
  const user = await currentUser()
  const { admin, profile } = await accountContext(user.id)
  if (newPassword.length < 6) return { ok: false, error: 'New password must be at least 6 characters.' }
  const passwordError = profile ? await requirePassword(profile, currentPassword) : null
  if (passwordError) return { ok: false, error: passwordError || 'Incorrect password.' }
  const { error } = await admin.auth.admin.updateUserById(user.id, { password: newPassword })
  return error ? { ok: false, error: 'Could not change your password.' } : { ok: true, message: 'Password updated.' }
}

export async function cancelSubscription(password: string): Promise<AccountActionResult> {
  const user = await currentUser()
  const { admin, profile } = await accountContext(user.id)
  const passwordError = profile ? await requirePassword(profile, password) : null
  if (passwordError) return { ok: false, error: passwordError || 'Incorrect password.' }

  const { data: account } = await admin.from('accounts').select('stripe_customer_id').eq('id', profile!.account_id).single()
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (account?.stripe_customer_id && secretKey) {
    const stripe = new Stripe(secretKey)
    const { data: subscriptions } = await stripe.subscriptions.list({ customer: account.stripe_customer_id, status: 'all' })
    await Promise.all(subscriptions.map(subscription => stripe.subscriptions.cancel(subscription.id)))
  }

  const { error } = await admin.from('accounts').update({ cancelled_at: new Date().toISOString() }).eq('id', profile!.account_id)
  return error ? { ok: false, error: 'Could not cancel your subscription.' } : { ok: true, message: 'Subscription cancelled.' }
}

export async function deleteAccount(password: string): Promise<AccountActionResult> {
  const user = await currentUser()
  const { admin, profile } = await accountContext(user.id)
  const passwordError = profile ? await requirePassword(profile, password) : null
  if (passwordError) return { ok: false, error: passwordError || 'Incorrect password.' }

  const { data: account } = await admin.from('accounts').select('stripe_customer_id').eq('id', profile!.account_id).single()
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (account?.stripe_customer_id && secretKey) {
    const stripe = new Stripe(secretKey)
    const { data: subscriptions } = await stripe.subscriptions.list({ customer: account.stripe_customer_id, status: 'all' })
    await Promise.all(subscriptions.map(subscription => stripe.subscriptions.cancel(subscription.id)))
  }

  const { error } = await admin.auth.admin.deleteUser(user.id)
  return error ? { ok: false, error: 'Could not delete your account.' } : { ok: true, message: 'Account deleted.' }
}