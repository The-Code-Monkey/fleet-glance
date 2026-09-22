import { buildMonthlyAlertEmail, buildMonthlyAlertSubject, buildMonthlyAlertText, type MonthlyAlertItem } from '@/lib/monthly-alert-email'

type Recipient = { email: string; items: MonthlyAlertItem[] }

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return Response.json({ sent: 0, message: 'Monthly alert job is ready. Connect recipient data to send alerts.' })
}

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null) as { recipients?: Recipient[] } | null
  const recipients = body?.recipients ?? []
  if (!recipients.length) return Response.json({ sent: 0 })

  const apiKey = process.env.RESEND_API_KEY
  const domain = process.env.RESEND_EMAIL_DOMAIN ?? 'fleetglance.co.uk'
  if (!apiKey) return Response.json({ error: 'Email service is not configured' }, { status: 503 })

  const results = await Promise.all(recipients.map(async (recipient) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `FleetGlance <alerts@${domain}>`,
        to: [recipient.email],
        subject: buildMonthlyAlertSubject(recipient.items),
        html: buildMonthlyAlertEmail(recipient.items),
        text: buildMonthlyAlertText(recipient.items),
      }),
    })
    return { email: recipient.email, ok: response.ok }
  }))

  return Response.json({ sent: results.filter((result) => result.ok).length, results })
}
