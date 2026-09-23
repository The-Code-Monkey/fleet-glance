'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { linkStripeAccount } from '@/app/actions/stripe'

export function AuthForm({ mode, initialEmail = '', sessionId = '' }: { mode: 'login' | 'signup'; initialEmail?: string; sessionId?: string }) {
  const supabase = createClient()
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    const confirmationUrl = new URL('/auth/callback', window.location.origin)
    confirmationUrl.searchParams.set('next', '/auth/login')
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: confirmationUrl.toString() },
        })
    if (result.error) {
      setMessage(result.error.message.toLowerCase().includes('confirm') ? 'Check your email to confirm your account.' : 'Invalid email or password.')
    } else if (mode === 'signup') {
      const userId = result.data.user?.id
      if (userId && sessionId) {
        try {
          const linked = await linkStripeAccount(userId, sessionId)
          if (!linked.ok) setMessage('Your payment is confirmed, but we could not link it to your account. Contact hello@fleetglance.co.uk with your order reference.')
        } catch {
          setMessage('Your payment is confirmed, but we could not link it to your account. Contact hello@fleetglance.co.uk with your order reference.')
        }
      }
      if (!result.data.session) {
        setMessage(previous => previous || 'Check your email to confirm your FleetGlance account.')
      }
    } else if (mode === 'login') {
      window.location.assign('/dashboard')
    }
    setLoading(false)
  }

  return <main className="auth-shell"><section className="auth-card"><a className="brand auth-brand" href="/"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></a><div className="auth-copy"><p className="eyebrow">Fleet operations, simplified</p><h1>{mode === 'login' ? 'Welcome back.' : 'Set up your fleet.'}</h1><p>{mode === 'login' ? 'Sign in to see your vehicles, MOTs and compliance status.' : 'Your payment is complete. Create your FleetGlance password to access your dashboard.'}</p></div><form className="auth-form" onSubmit={submit}><label htmlFor="auth-email">Work email</label><input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.co.uk" required /><label htmlFor="auth-password">Password</label><input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required /><button className="primary-button auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in to FleetGlance' : 'Create account'}</button>{mode === 'login' && <a className="auth-forgot" href="/auth/forgot-password">Forgot your password?</a>}{message && <p className="auth-message" role="status">{message}</p>}</form>{mode === 'login' && <p className="auth-switch">New to FleetGlance? <a href="/auth/signup">Choose a plan</a></p>}</section></main>
}
