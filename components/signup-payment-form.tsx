'use client'

import { useState } from 'react'
import { startFleetGlanceCheckout } from '@/app/actions/stripe'

export function SignupPaymentForm() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [plan, setPlan] = useState<'standard' | 'pro'>('standard')
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly')
  const [vehicleCount, setVehicleCount] = useState(5)
  const base = plan === 'standard' ? (billing === 'monthly' ? 5 : 57) : (billing === 'monthly' ? 12 : 136.8)
  const extra = plan === 'standard' ? 2 : 4
  const total = base + Math.max(0, vehicleCount - 5) * extra * (billing === 'yearly' ? 11.4 : 1)

  async function checkout() {
    setLoading(true)
    setError('')
    try {
      window.location.assign(await startFleetGlanceCheckout(plan, billing, vehicleCount))
    } catch {
      setError('Checkout is temporarily unavailable. Please try again.')
      setLoading(false)
    }
  }

  return <main className="auth-shell"><section className="auth-card paywall-card"><a className="brand auth-brand" href="/"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></a><div className="auth-copy"><p className="eyebrow">Fleet compliance, without the chase</p><h1>Start with your fleet.</h1><p>Choose your plan and complete payment to create your FleetGlance account.</p></div><div className="billing-toggle" role="group" aria-label="Billing cycle"><button type="button" className={billing === 'monthly' ? 'selected' : ''} onClick={() => setBilling('monthly')}>Monthly</button><button type="button" className={billing === 'yearly' ? 'selected' : ''} onClick={() => setBilling('yearly')}>Yearly <small>5% off</small></button></div><div className="tier-grid"><button type="button" className={`tier-option ${plan === 'standard' ? 'selected' : ''}`} onClick={() => setPlan('standard')}><strong>Standard</strong><span>Email alerts &amp; core tracking</span><b><small className="current-total-label">Current total</small>£{billing === 'monthly' ? '5.00' : '57.00'}<small> / {billing === 'monthly' ? 'month' : 'year'}</small></b></button><button type="button" className={`tier-option ${plan === 'pro' ? 'selected' : ''}`} onClick={() => setPlan('pro')}><strong>Pro</strong><span>SMS, multiple users &amp; documents</span><b>£{billing === 'monthly' ? '12.00' : '136.80'}<small> / {billing === 'monthly' ? 'month' : 'year'}</small></b></button></div><button className="enterprise-card" type="button" onClick={() => window.location.href = 'mailto:hello@fleetglance.co.uk?subject=Enterprise%20FleetGlance%20quote'}><span><strong>Enterprise</strong><small>Everything in Pro, plus direct API access, bulk CSV scheduling, custom reporting and a dedicated account manager.</small></span><span className="enterprise-link">Contact us for a tailored quote <b>→</b></span></button><label className="vehicle-count" htmlFor="vehicle-count">How many vehicles? <input id="vehicle-count" type="number" min={1} max={500} value={vehicleCount} onChange={(event) => setVehicleCount(Math.max(1, Number(event.target.value) || 1))} /></label><div className="plan-card"><span>{plan === 'standard' ? 'Standard' : 'Pro'} plan</span><strong>Base price includes 1–5 vehicles</strong><p>Additional vehicles are £{extra.toFixed(2)} per month each.</p><b>£{total.toFixed(2)} <small>/ {billing === 'monthly' ? 'month' : 'year'}</small></b></div>{error && <p className="auth-message" role="alert">{error}</p>}<button className="primary-button auth-submit" type="button" onClick={checkout} disabled={loading}>{loading ? 'Opening secure checkout…' : `Continue for £${total.toFixed(2)}`}</button><p className="auth-switch">Already have an account? <a href="/auth/login">Sign in</a></p></section></main>
}
