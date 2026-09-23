import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/app/components/dashboard/sidebar'
import { SettingsForm } from '@/app/components/settings-form'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.id) redirect('/auth/login')

  const { data: profile } = await supabase.from('profiles').select('email, account_id').eq('id', user.id).single()
  const { data: account } = profile?.account_id
    ? await supabase.from('accounts').select('name, account_type, stripe_customer_id, cancelled_at').eq('id', profile.account_id).single()
    : { data: null }

  return (
    <div className="app-shell">
      <Sidebar active="settings" />
      <main className="main-content">
        <header className="topbar"><div><p className="eyebrow">Account</p><h1>Settings</h1></div></header>
        <SettingsForm
          email={profile?.email ?? ''}
          accountName={account?.name ?? ''}
          plan={account?.account_type ?? 'standard'}
          cancelled={Boolean(account?.cancelled_at)}
          hasBilling={Boolean(account?.stripe_customer_id)}
        />
      </main>
    </div>
  )
}