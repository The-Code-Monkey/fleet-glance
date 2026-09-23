import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthForm } from './auth-form'

const { supabaseMock, assignMock, linkStripeAccountMock } = vi.hoisted(() => {
  const supabaseMock = {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
    },
  }
  const assignMock = vi.fn()
  const linkStripeAccountMock = vi.fn()
  return { supabaseMock, assignMock, linkStripeAccountMock }
})

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => supabaseMock,
}))

vi.mock('@/app/actions/stripe', () => ({
  linkStripeAccount: linkStripeAccountMock,
}))

function stubLocation() {
  const original = window.location
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { ...original, assign: assignMock },
  })
}

describe('AuthForm', () => {
  beforeEach(() => {
    assignMock.mockClear()
    supabaseMock.auth.signInWithPassword.mockReset()
    supabaseMock.auth.signUp.mockReset()
    linkStripeAccountMock.mockReset()
    stubLocation()
  })

  describe('login mode', () => {
    it('renders login heading, inputs and helper links', () => {
      render(<AuthForm mode="login" />)
      expect(screen.getByRole('heading', { name: 'Welcome back.' })).toBeInTheDocument()
      expect(screen.getByLabelText('Work email')).toBeInTheDocument()
      expect(screen.getByLabelText('Password')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/auth/forgot-password')
      expect(screen.getByRole('link', { name: /Choose a plan/ })).toHaveAttribute('href', '/auth/signup')
      expect(screen.getByRole('button', { name: 'Sign in to FleetGlance' })).toBeInTheDocument()
    })

    it('signs the user in and navigates to the dashboard', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signInWithPassword.mockResolvedValue({ error: null, data: { session: {} } })
      render(<AuthForm mode="login" />)
      await user.type(screen.getByLabelText('Work email'), 'rowan@company.co.uk')
      await user.type(screen.getByLabelText('Password'), 's3cret-pass')
      await user.click(screen.getByRole('button', { name: 'Sign in to FleetGlance' }))
      expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'rowan@company.co.uk', password: 's3cret-pass' })
      expect(assignMock).toHaveBeenCalledWith('/dashboard')
    })

    it('shows an invalid credentials message on sign-in error', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' }, data: {} })
      render(<AuthForm mode="login" />)
      await user.type(screen.getByLabelText('Work email'), 'rowan@company.co.uk')
      await user.type(screen.getByLabelText('Password'), 'wrong')
      await user.click(screen.getByRole('button', { name: 'Sign in to FleetGlance' }))
      expect(await screen.findByRole('status')).toHaveTextContent('Invalid email or password.')
      expect(assignMock).not.toHaveBeenCalled()
    })
  })

  describe('signup mode', () => {
    it('renders signup copy and button', () => {
      render(<AuthForm mode="signup" />)
      expect(screen.getByRole('heading', { name: 'Set up your fleet.' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /Forgot your password/ })).not.toBeInTheDocument()
    })

    it('signs the user up with a callback URL and confirms by email', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signUp.mockResolvedValue({ error: null, data: { session: null } })
      render(<AuthForm mode="signup" initialEmail="asi@company.co.uk" />)
      expect(screen.getByLabelText('Work email')).toHaveValue('asi@company.co.uk')
      await user.type(screen.getByLabelText('Password'), 'password1')
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      expect(supabaseMock.auth.signUp).toHaveBeenCalledTimes(1)
      const [options] = supabaseMock.auth.signUp.mock.calls[0]
      expect(options.email).toBe('asi@company.co.uk')
      expect(options.options.emailRedirectTo).toContain('/auth/callback')
      expect(options.options.emailRedirectTo).toContain('next=%2Fauth%2Flogin')
      expect(await screen.findByRole('status')).toHaveTextContent(/Check your email to confirm your FleetGlance account/)
    })

    it('maps confirmation errors to a friendly message', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signUp.mockResolvedValue({ error: { message: 'Signups are disabled until email is confirmed' }, data: {} })
      render(<AuthForm mode="signup" />)
      await user.type(screen.getByLabelText('Work email'), 'a@b.co')
      await user.type(screen.getByLabelText('Password'), 'password1')
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      expect(await screen.findByRole('status')).toHaveTextContent('Check your email to confirm your account.')
    })

    it('shows no message when signup returns an active session', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signUp.mockResolvedValue({ error: null, data: { session: { access_token: 'tok' } } })
      render(<AuthForm mode="signup" />)
      await user.type(screen.getByLabelText('Work email'), 'a@b.co')
      await user.type(screen.getByLabelText('Password'), 'password1')
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      expect(supabaseMock.auth.signUp).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(assignMock).not.toHaveBeenCalled()
    })

    it('links the paid checkout to the created account', async () => {
      const user = userEvent.setup()
      linkStripeAccountMock.mockResolvedValue({ ok: true })
      supabaseMock.auth.signUp.mockResolvedValue({ error: null, data: { session: null, user: { id: 'user-1' } } })
      render(<AuthForm mode="signup" initialEmail="asi@company.co.uk" sessionId="cs_live_123" />)
      await user.type(screen.getByLabelText('Password'), 'password1')
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      await screen.findByRole('status')
      expect(linkStripeAccountMock).toHaveBeenCalledWith('user-1', 'cs_live_123')
    })

    it('warns the user when stripe linking fails but still confirms the account', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signUp.mockResolvedValue({ error: null, data: { session: null, user: { id: 'user-1' } } })
      linkStripeAccountMock.mockResolvedValue({ ok: false, error: 'Payment is not complete' })
      render(<AuthForm mode="signup" initialEmail="asi@company.co.uk" sessionId="cs_live_123" />)
      await user.type(screen.getByLabelText('Password'), 'password1')
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      const status = await screen.findByRole('status')
      expect(status).toHaveTextContent(/could not link it to your account/)
      expect(status).not.toHaveTextContent(/Check your email to confirm/)
      expect(linkStripeAccountMock).toHaveBeenCalledWith('user-1', 'cs_live_123')
    })

    it('skips stripe linking when there is no checkout session', async () => {
      const user = userEvent.setup()
      supabaseMock.auth.signUp.mockResolvedValue({ error: null, data: { session: null, user: { id: 'user-1' } } })
      render(<AuthForm mode="signup" initialEmail="asi@company.co.uk" />)
      await user.type(screen.getByLabelText('Password'), 'password1')
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      await screen.findByRole('status')
      expect(linkStripeAccountMock).not.toHaveBeenCalled()
    })
  })

  it('disables the submit button and shows a loading label while submitting', async () => {
    const user = userEvent.setup()
    let resolve: (value: { error: null; data: { session: null } }) => void
    supabaseMock.auth.signInWithPassword.mockReturnValue(new Promise((r) => { resolve = r }))
    render(<AuthForm mode="login" />)
    await user.type(screen.getByLabelText('Work email'), 'a@b.co')
    await user.type(screen.getByLabelText('Password'), 'password1')
    await user.click(screen.getByRole('button', { name: 'Sign in to FleetGlance' }))
    expect(await screen.findByRole('button', { name: 'Please wait…' })).toBeDisabled()
    resolve!({ error: null, data: { session: null } })
  })
})