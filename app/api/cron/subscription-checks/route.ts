import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { buildPaymentReminderEmail, buildPaymentReminderSubject, buildPaymentReminderText } from '@/lib/payment-alert-email'

type Account = { id: string; account_type: string; stripe_customer_id: string | null; owner_email: string | null }

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const secretKey = process.env.STRIPE_SECRET_KEY
  const apiKey = process.env.RESEND_API_KEY
  const domain = process.env.RESEND_EMAIL_DOMAIN ?? 'fleetglance.co.uk'
  if (!secretKey) return Response.json({ error: 'Stripe is not configured' }, { status: 503 })
  if (!apiKey) return Response.json({ error: 'Email service is not configured' }, { status: 503 })

  const accounts = await loadPaidAccounts()
  const affected = await findFailingSubscriptions(secretKey, accounts)

  const results = await Promise.all(affected.map(async (account) => {
    if (!account.owner_email) return { email: null, ok: false }
    const planName = account.account_type === 'pro' ? 'Pro' : 'Standard'
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `FleetGlance <alerts@${domain}>`,
        to: [account.owner_email],
        subject: buildPaymentReminderSubject(),
        html: buildPaymentReminderEmail(planName),
        text: buildPaymentReminderText(planName),
      }),
    })
    return { email: account.owner_email, ok: response.ok }
  }))

  return Response.json({
    checked: accounts.length,
    affected: affected.length,
    sent: results.filter((result) => result.ok).length,
  })
}

async function loadPaidAccounts(): Promise<Account[]> {
  const admin = createAdminClient()
  const { data: accounts } = await admin.from('accounts').select('id, account_type, stripe_customer_id').neq('stripe_customer_id', null).is('cancelled_at', null)
  if (!accounts?.length) return []

  const { data: owners } = await admin
    .from('profiles')
    .select('account_id, email')
    .in('account_id', accounts.map((account) => account.id))
    .eq('role', 'owner')

  const ownerByAccount = new Map(owners?.map((owner) => [owner.account_id, owner.email as string | null]) ?? [])
  return accounts.map((account) => ({ id: account.id, account_type: account.account_type, stripe_customer_id: account.stripe_customer_id, owner_email: ownerByAccount.get(account.id) ?? null }))
}

async function findFailingSubscriptions(secretKey: string, accounts: Account[]) {
  const stripe = new Stripe(secretKey)
  const failing: Account[] = []
  for (const account of accounts) {
    if (!account.stripe_customer_id) continue
    const { data } = await stripe.subscriptions.list({ customer: account.stripe_customer_id, status: 'all' })
    const needsPayment = data.some((subscription) => subscription.status === 'past_due' || subscription.status === 'unpaid')
    if (needsPayment) failing.push(account)
  }
  return failing
}