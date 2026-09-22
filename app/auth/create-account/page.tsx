import { AuthForm } from '@/components/auth-form'

export default async function CreateAccountPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const params = await searchParams
  return <AuthForm mode="signup" initialEmail={params.email ?? ''} />
}
