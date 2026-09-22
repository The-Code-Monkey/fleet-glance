'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'

export function PasswordResetForm({ mode }: { mode: 'request' | 'update' }) {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [complete, setComplete] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    if (mode === 'request') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      })
      setMessage(error ? 'We could not send that reset email. Please check the address and try again.' : 'Check your inbox for a secure password reset link.')
    } else if (password !== confirmation) {
      setMessage('Your passwords do not match.')
    } else {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setMessage('We could not update your password. Please request a new reset link.')
      } else {
        setComplete(true)
        setMessage('Your password has been updated. You can now sign in.')
      }
    }

    setLoading(false)
  }

  if (complete) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <AuthBrand />
          <div className="auth-copy">
            <p className="eyebrow">Password updated</p>
            <h1>You&apos;re back in control.</h1>
            <p>{message}</p>
          </div>
          <a className="primary-button auth-submit auth-link-button" href="/auth/login">Return to sign in</a>
        </section>
      </main>
    )
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <AuthBrand />
        <div className="auth-copy">
          <p className="eyebrow">{mode === 'request' ? 'Account recovery' : 'Choose a new password'}</p>
          <h1>{mode === 'request' ? 'Reset your password.' : 'Set a new password.'}</h1>
          <p>{mode === 'request' ? 'Enter your work email and we&apos;ll send a secure link to get you back into FleetGlance.' : 'Choose a strong password for your FleetGlance account.'}</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'request' ? (
            <>
              <label htmlFor="reset-email">Work email</label>
              <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.co.uk" required />
            </>
          ) : (
            <>
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required />
              <label htmlFor="confirm-password">Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Repeat your new password" minLength={6} required />
            </>
          )}
          <button className="primary-button auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'request' ? 'Email me a reset link' : 'Update password'}</button>
          {message && <p className="auth-message" role="status">{message}</p>}
        </form>
        <p className="auth-switch"><a href="/auth/login">Back to sign in</a></p>
      </section>
    </main>
  )
}

function AuthBrand() {
  return <a className="brand auth-brand" href="/"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></a>
}

export function PasswordResetPage() {
  return <PasswordResetForm mode="request" />
}

export function PasswordUpdatePage() {
  return <PasswordResetForm mode="update" />
}
