import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import CreateAccountPage from './page'

const AuthFormMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('next/navigation', () => ({ redirect: redirectMock }))

const redirectMock = vi.hoisted(() => vi.fn(() => { throw new Error('NEXT_REDIRECT:missing email') }))

vi.mock('@/app/components/auth-form', () => ({ AuthForm: AuthFormMock }))

async function renderPage(email?: string) {
  const element = await CreateAccountPage({ searchParams: Promise.resolve(email ? { email } : {}) })
  return render(element)
}

describe('CreateAccountPage', () => {
  beforeEach(() => {
    redirectMock.mockClear()
    AuthFormMock.mockClear()
  })

  it('redirects to the home page when no email is provided', async () => {
    await expect(CreateAccountPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_REDIRECT')
    expect(redirectMock).toHaveBeenCalledWith('/')
  })

  it('passes the email and signup mode to AuthForm', async () => {
    render(<div />)
    const element = await CreateAccountPage({ searchParams: Promise.resolve({ email: 'fleet@company.co.uk' }) })
    expect(AuthFormMock).not.toHaveBeenCalled()
    expect(element.type).toBe(AuthFormMock)
    expect(element.props).toEqual({ mode: 'signup', initialEmail: 'fleet@company.co.uk', sessionId: undefined })
  })

  it('passes the checkout session id through to AuthForm', async () => {
    render(<div />)
    const element = await CreateAccountPage({ searchParams: Promise.resolve({ email: 'fleet@company.co.uk', session_id: 'cs_live_123' }) })
    expect(element.props).toEqual({ mode: 'signup', initialEmail: 'fleet@company.co.uk', sessionId: 'cs_live_123' })
  })
})