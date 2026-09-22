'use client'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { startFleetGlanceCheckout } from '@/app/actions/stripe'

function MarketingHome({ onLaunch, onSignIn }: { onLaunch: () => void; onSignIn: () => void }) {
  return (
    <main className="marketing-shell">
      <nav className="marketing-nav" aria-label="Main navigation">
        <a className="marketing-brand" href="#top"><span className="brand-mark">F</span><span><strong>FleetGlance</strong><small>Vehicle operations</small></span></a>
        <div className="marketing-links"><a href="#how-it-works">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a></div>
        <div className="marketing-nav-actions"><button className="text-button" type="button" onClick={onSignIn}>Sign in</button><button className="lime-button" type="button" onClick={onLaunch}>Start tracking</button></div>
      </nav>

      <section className="marketing-hero" id="top">
        <div className="hero-copy"><p className="eyebrow light-eyebrow">Fleet compliance, without the chase</p><h1>Keep your fleet<br /><em>moving forward.</em></h1><p className="hero-lede">FleetGlance gives growing businesses one clear view of MOTs, servicing, tax and recalls — so nothing gets missed and every vehicle stays on the road.</p><div className="hero-actions"><button className="lime-button large-button" type="button" onClick={onLaunch}>Get started today <span>→</span></button><a className="hero-secondary" href="#how-it-works">See how it works <span>↓</span></a></div><div className="hero-proof"><span className="proof-avatars"><i>J</i><i>M</i><i>A</i></span><span><strong>Built for busy fleet teams</strong><small>Simple enough to use from day one</small></span></div></div>
        <div className="hero-visual" aria-label="Fleet overview preview"><div className="visual-top"><span>Fleet overview</span><span className="sync-pill"><i />Live data</span></div><div className="visual-title"><strong>Good morning, Rowan.</strong><small>Tuesday, 22 October 2024</small></div><div className="visual-stats"><span><small>Total vehicles</small><b>24</b></span><span><small>MOT compliant</small><b>22<em>/24</em></b></span></div><div className="visual-alert"><span className="alert-icon">!</span><span><strong>3 vehicles need attention</strong><small>Upcoming MOTs and an open recall</small></span><b>→</b></div><div className="mini-table"><div><span>LK21 XPT</span><i>Valid</i><small>Ford Transit Custom</small></div><div><span>YR19 KDV</span><i className="warn">Due soon</i><small>Mercedes-Benz Sprinter</small></div><div><span>BD68 LHF</span><i className="danger">Expired</i><small>Peugeot Boxer</small></div></div></div>
      </section>

      <section className="logo-strip"><span>For the teams keeping Britain moving</span><div><b>CONSTRUCTION</b><b>FIELD SERVICES</b><b>DELIVERY</b><b>CARE SERVICES</b></div></section>
      <section className="story-section" id="how-it-works"><div className="section-kicker">Less admin. More road.</div><div><h2>The calm in your<br /><em>busy fleet.</em></h2><p>Fleet management should not mean chasing spreadsheets, digging through inboxes or remembering every renewal date. FleetGlance brings the important details together and tells you what to do next.</p><button className="dark-button" type="button" onClick={onLaunch}>Explore FleetGlance <span>→</span></button></div></section>
      <section className="feature-section" id="features"><div className="feature-heading"><div><p className="section-kicker">Everything in one glance</p><h2>Stay ahead of<br /><em>every deadline.</em></h2></div><p>From one van to a growing fleet, FleetGlance turns compliance into a clear, manageable routine.</p></div><div className="feature-grid"><article><span className="feature-number">01</span><div className="feature-symbol">◷</div><h3>Never miss an MOT</h3><p>See upcoming tests before they become urgent, with clear status for every vehicle.</p></article><article><span className="feature-number">02</span><div className="feature-symbol">⌁</div><h3>Know what needs attention</h3><p>One focused view of servicing, tax and recalls, without the spreadsheet overhead.</p></article><article><span className="feature-number">03</span><div className="feature-symbol">↗</div><h3>Keep your team moving</h3><p>Give everyone the confidence that the fleet is safe, compliant and ready to work.</p></article></div></section>
      <section className="pricing-banner" id="pricing"><div><p className="section-kicker">Straightforward pricing</p><h2>Small fleet or<br /><em>scaling fast?</em></h2></div><div className="pricing-copy"><p>Plans start at just <strong>£5 per month</strong> for up to five vehicles. Add vehicles as you grow, with no complicated setup or hidden fees.</p><button className="lime-button large-button" type="button" onClick={onLaunch}>Choose your plan <span>→</span></button></div></section>
      <footer className="marketing-footer"><a className="marketing-brand" href="#top"><span className="brand-mark">F</span><span><strong>FleetGlance</strong><small>Vehicle operations</small></span></a><span>© 2024 FleetGlance.co.uk</span><span>Made for businesses that keep moving.</span></footer>
    </main>
  )
}

function PaymentWall({ onContinue }: { onContinue: () => void }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [plan, setPlan] = useState<'standard' | 'pro'>('standard')
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly')
  const [vehicleCount, setVehicleCount] = useState(5)

  const extraVehicles = Math.max(0, vehicleCount - 5)
  const base = plan === 'standard' ? (billing === 'monthly' ? 5 : 57) : (billing === 'monthly' ? 12 : 136.8)
  const extra = plan === 'standard' ? 2 : 4
  const total = base + extraVehicles * extra * (billing === 'yearly' ? 11.4 : 1)

  async function checkout() {
    setLoading(true)
    setError('')
    try {
      const url = await startFleetGlanceCheckout(plan, billing, vehicleCount)
      window.location.assign(url)
    } catch {
      setError('Checkout is temporarily unavailable. Please try again.')
      setLoading(false)
    }
  }

  return <main className="auth-shell"><section className="auth-card paywall-card"><div className="brand auth-brand"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></div><div className="auth-copy"><p className="eyebrow">Fleet compliance, without the chase</p><h1>Know what needs attention.</h1><p>Choose the plan that fits your fleet, then create your account.</p></div><div className="billing-toggle" role="group" aria-label="Billing cycle"><button type="button" className={billing === 'monthly' ? 'selected' : ''} onClick={() => setBilling('monthly')}>Monthly</button><button type="button" className={billing === 'yearly' ? 'selected' : ''} onClick={() => setBilling('yearly')}>Yearly <small>5% off</small></button></div><div className="tier-grid"><button type="button" className={`tier-option ${plan === 'standard' ? 'selected' : ''}`} onClick={() => setPlan('standard')}><strong>Standard</strong><span>Email alerts &amp; core tracking</span><b>£{billing === 'monthly' ? '5.00' : '57.00'}<small> / {billing === 'monthly' ? 'month' : 'year'}</small></b></button><button type="button" className={`tier-option ${plan === 'pro' ? 'selected' : ''}`} onClick={() => setPlan('pro')}><strong>Pro</strong><span>SMS, multiple users &amp; documents</span><b>£{billing === 'monthly' ? '12.00' : '136.80'}<small> / {billing === 'monthly' ? 'month' : 'year'}</small></b></button></div><button className="enterprise-card" type="button" onClick={() => window.location.href = 'mailto:hello@fleetglance.co.uk?subject=Enterprise%20FleetGlance%20quote'}><span><strong>Enterprise</strong><small>Everything in Pro, plus direct API access, bulk CSV scheduling, custom reporting and a dedicated account manager.</small></span><span className="enterprise-link">Contact us for a tailored quote <b>→</b></span></button><label className="vehicle-count" htmlFor="vehicle-count">How many vehicles? <input id="vehicle-count" type="number" min={1} value={vehicleCount} onChange={(event) => setVehicleCount(Math.max(1, Number(event.target.value) || 1))} /></label><div className="plan-card"><div><strong>{plan === 'standard' ? 'Standard' : 'Pro'} plan</strong><p>{extraVehicles ? `Includes ${extraVehicles} additional vehicle${extraVehicles === 1 ? '' : 's'}` : 'Base price includes 1–5 vehicles'}</p></div><strong className="plan-price">£{total.toFixed(2)} <small>per {billing === 'monthly' ? 'month' : 'year'}</small></strong></div><button className="primary-button auth-submit" type="button" onClick={checkout} disabled={loading}>{loading ? 'Opening secure checkout…' : `Continue for £${total.toFixed(2)}`}</button>{error && <p className="auth-message" role="alert">{error}</p>}<p className="paywall-note">Secure payment powered by Stripe. Already paid? <button type="button" onClick={onContinue}>Sign in</button></p></section></main>
}

function AuthScreen({ initialEmail = '', paidSignup = false }: { initialEmail?: string; paidSignup?: boolean }) {
  const supabase = createClient()
  const [mode, setMode] = useState<'login' | 'signup'>(paidSignup ? 'signup' : 'login')
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
          },
        })

    if (result.error) {
      setMessage(result.error.message.toLowerCase().includes('confirm') ? 'Check your email to confirm your account.' : 'Invalid email or password.')
    } else if (mode === 'signup' && !result.data.session) {
      setMessage('Check your email to confirm your FleetGlance account.')
    }
    setLoading(false)
  }

  return <main className="auth-shell"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></div><div className="auth-copy"><p className="eyebrow">Fleet operations, simplified</p><h1>{mode === 'login' ? 'Welcome back.' : 'Set up your fleet.'}</h1><p>{mode === 'login' ? 'Sign in to see your vehicles, MOTs and compliance status.' : 'Create your FleetGlance account and keep every vehicle moving.'}</p></div><form className="auth-form" onSubmit={submit}><label htmlFor="auth-email">Work email</label><input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.co.uk" required /><label htmlFor="auth-password">Password</label><input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required /><button className="primary-button auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in to FleetGlance' : 'Create account'}</button>{message && <p className="auth-message" role="status">{message}</p>}</form><p className="auth-switch">{mode === 'login' ? 'New to FleetGlance?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage('') }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p></section></main>
}

type Vehicle = {
  registration: string
  vehicle: string
  mot: 'Valid' | 'Due soon' | 'Expired'
  motDate: string
  tax: 'Valid' | 'Due soon' | 'Expired'
  recalls: number
}

const initialVehicles: Vehicle[] = [
  { registration: 'LK21 XPT', vehicle: 'Ford Transit Custom', mot: 'Valid', motDate: '14 Mar 2025', tax: 'Valid', recalls: 0 },
  { registration: 'YR19 KDV', vehicle: 'Mercedes-Benz Sprinter', mot: 'Due soon', motDate: '08 Nov 2024', tax: 'Valid', recalls: 1 },
  { registration: 'MA72 ROU', vehicle: 'Vauxhall Vivaro', mot: 'Valid', motDate: '22 Jan 2025', tax: 'Valid', recalls: 0 },
  { registration: 'BD68 LHF', vehicle: 'Peugeot Boxer', mot: 'Expired', motDate: '30 Sep 2024', tax: 'Expired', recalls: 2 },
]

function Status({ value }: { value: string }) {
  const tone = value === 'Valid' ? 'success' : value === 'Due soon' ? 'warning' : 'danger'
  return <span data-status={tone}><i aria-hidden="true" />{value}</span>
}

export default function Page() {
  const [showMarketing, setShowMarketing] = useState(true)
  const [showLogin, setShowLogin] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [hasPaid, setHasPaid] = useState(false)
  const [checkoutEmail, setCheckoutEmail] = useState('')
  const [checkoutCompleted, setCheckoutCompleted] = useState(false)
  const [vehicles, setVehicles] = useState(initialVehicles)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    if (!sessionId || params.get('checkout') !== 'success') {
      setAuthLoading(false)
      return
    }
    fetch(`/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}`)
      .then((response) => response.json())
      .then(({ paid, email }) => {
        setHasPaid(Boolean(paid))
        setCheckoutEmail(email ?? '')
        setCheckoutCompleted(Boolean(paid))
        setAuthLoading(false)
      })
      .catch(() => setAuthLoading(false))
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      setUser(data.user)
      setAuthLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => setUser(session?.user ?? null))
    return () => listener.subscription.unsubscribe()
  }, [])
  const [plate, setPlate] = useState('')
  const [bulkPlates, setBulkPlates] = useState('')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [notice, setNotice] = useState('')

  function addVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const registration = plate.trim().toUpperCase()
    if (!registration) return
    setVehicles((current) => [{ registration, vehicle: 'Vehicle lookup pending', mot: 'Valid', motDate: 'Checking…', tax: 'Valid', recalls: 0 }, ...current])
    setPlate('')
    setNotice(`${registration} added to your fleet`)
  }

  if (showMarketing) return <MarketingHome onLaunch={() => setShowMarketing(false)} onSignIn={() => { setShowMarketing(false); setShowLogin(true) }} />
  if (authLoading) return <main className="auth-shell"><div className="auth-loading">Loading FleetGlance…</div></main>
  if (showLogin && !user) return <AuthScreen />
  if (!hasPaid) return <PaymentWall onContinue={() => setHasPaid(true)} />
  if (!user) return <AuthScreen initialEmail={checkoutEmail} paidSignup={checkoutCompleted} />

  function addBulkVehicles(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const registrations = bulkPlates.split(/[\\n,]+/).map((value) => value.trim().toUpperCase()).filter(Boolean)
    if (!registrations.length) return
    setVehicles((current) => [...registrations.map((registration) => ({ registration, vehicle: 'Vehicle lookup pending' as const, mot: 'Valid' as const, motDate: 'Checking…', tax: 'Valid' as const, recalls: 0 })), ...current])
    setBulkPlates('')
    setBulkOpen(false)
    setNotice(`${registrations.length} vehicle${registrations.length === 1 ? '' : 's'} added to your fleet`)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></div>
        <nav aria-label="Primary navigation">
          <a className="active" href="#dashboard"><span aria-hidden="true">◈</span>Dashboard</a>
          <a href="#add-vehicle"><span aria-hidden="true">＋</span>Add vehicle</a>
          <a href="#settings"><span aria-hidden="true">⚙</span>Settings</a>
        </nav>
        <div className="sidebar-footer"><span className="status-dot" />DVSA connection active<br /><small>Last synced 4 min ago</small></div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar"><div><p className="eyebrow">Tuesday, 22 October 2024</p><h1>Good morning, Rowan.</h1></div><div className="profile"><span className="avatar">RC</span><span><strong>Rowan & Co.</strong><small>Fleet manager</small></span><span aria-hidden="true">⌄</span></div></header>

        <section className="intro"><div><p className="eyebrow">Fleet overview</p><h2>Keep every vehicle moving.</h2><p>Monitor your fleet&apos;s compliance, MOTs and recalls from one place.</p></div><div className="intro-actions"><button className="secondary-button" type="button" onClick={() => setBulkOpen(true)}>＋ Add bulk VRMs</button><a className="primary-button" href="#add-vehicle">＋ Add vehicle</a></div></section>

        <section className="stats" aria-label="Fleet summary">
          <article><span className="stat-label">Total vehicles</span><strong>{vehicles.length}</strong><small><b>+1</b> this month</small></article>
          <article><span className="stat-label">MOT compliant</span><strong>{vehicles.filter((v) => v.mot === 'Valid').length}<em>/{vehicles.length}</em></strong><small className="good">● 75% of fleet</small></article>
          <article><span className="stat-label">Needs attention</span><strong>{vehicles.filter((v) => v.mot !== 'Valid' || v.tax !== 'Valid' || v.recalls > 0).length}</strong><small className="alert">● Review items below</small></article>
          <article><span className="stat-label">Open recalls</span><strong>{vehicles.reduce((sum, v) => sum + v.recalls, 0)}</strong><small className="alert">● Across 2 vehicles</small></article>
        </section>

        <section className="fleet-section"><div className="section-heading"><div><h2>Your fleet</h2><p>Live compliance status for all registered vehicles.</p></div><button className="secondary-button" type="button" onClick={() => setNotice('Fleet data is up to date')}>↻ Refresh data</button></div>
          {notice && <p className="notice" role="status">{notice}</p>}
          <div className="table-wrap"><table><thead><tr><th>Registration</th><th>Make &amp; model</th><th>MOT status</th><th>Tax status</th><th>Recalls</th><th aria-label="Actions" /></tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.registration}><td><strong className="plate">{vehicle.registration}</strong></td><td>{vehicle.vehicle}</td><td><Status value={vehicle.mot} /><small>{vehicle.motDate}</small></td><td><Status value={vehicle.tax} /></td><td><span className={vehicle.recalls ? 'recall-count' : 'recall-clear'}>{vehicle.recalls ? `${vehicle.recalls} open` : 'None'}</span></td><td><button className="row-action" type="button" aria-label={`Open ${vehicle.registration}`}>•••</button></td></tr>)}</tbody></table></div>
        </section>

        {bulkOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setBulkOpen(false) }}><section className="bulk-modal" role="dialog" aria-modal="true" aria-labelledby="bulk-title"><button className="modal-close" type="button" aria-label="Close bulk vehicle dialog" onClick={() => setBulkOpen(false)}>×</button><p className="eyebrow">Fleet import</p><h2 id="bulk-title">Add bulk VRMs</h2><p>Paste registrations separated by commas or one per line. We&apos;ll check each one with DVSA.</p><form onSubmit={addBulkVehicles}><label htmlFor="bulk-registrations">Vehicle registrations</label><textarea id="bulk-registrations" value={bulkPlates} onChange={(event) => setBulkPlates(event.target.value)} placeholder={'LK21 XPT\nYR19 KDV\nMA72 ROU'} rows={6} /><div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setBulkOpen(false)}>Cancel</button><button className="primary-button" type="submit">Check &amp; add vehicles</button></div></form></section></div>}

        <section className="add-section" id="add-vehicle"><div><p className="eyebrow">New vehicle</p><h2>Add to your fleet</h2><p>Enter a registration to check its DVSA record.</p></div><form onSubmit={addVehicle}><label htmlFor="registration">Vehicle registration</label><div className="form-row"><input id="registration" name="registration" value={plate} onChange={(event) => setPlate(event.target.value)} placeholder="e.g. LK21 XPT" /><button className="primary-button" type="submit">Check &amp; add vehicle</button></div></form></section>
      </main>
    </div>
  )
}

export { initialVehicles }

