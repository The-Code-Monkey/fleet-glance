import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { loadFleetData } from '@/lib/fleet-data'
import Dashboard from '@/app/components/dashboard'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.id) redirect('/auth/login')
  const fleet = await loadFleetData(supabase, user.id)
  if (!fleet.accountHasName) redirect('/dashboard/settings')
  return <Dashboard fleet={fleet} />
}