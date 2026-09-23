import { redirect } from 'next/navigation'
import { AuthForm } from '@/app/components/auth-form'

export default async function CreateAccountPage({ searchParams }: { searchParams: Promise<{ email?: string; session_id?: string }> }) {
  const params = await searchParams
  if (!params.email) redirect('/')
  return <AuthForm mode="signup" initialEmail={params.email} sessionId={params.session_id} />
}
