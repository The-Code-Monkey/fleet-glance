import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import Page from './page'

const { assignMock, replaceMock } = vi.hoisted(() => ({ assignMock: vi.fn(), replaceMock: vi.fn() }))

function stubLocation(search: string, pathname = '/') {
  const original = window.location
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: {
      ...original,
      origin: 'http://localhost:3000',
      pathname,
      search,
      href: `http://localhost:3000${pathname}${search}`,
      assign: assignMock,
      replace: replaceMock,
    },
  })
}

describe('home page', () => {
  beforeEach(() => {
    assignMock.mockClear()
    replaceMock.mockClear()
    stubLocation('')
    vi.unstubAllGlobals()
  })

  it('renders the marketing home page when there is no query string', () => {
    render(<Page />)
    expect(screen.getByRole('heading', { name: /Keep your fleet/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/auth/login')
    expect(screen.getByRole('link', { name: 'Start tracking' })).toHaveAttribute('href', '/auth/signup')
    expect(assignMock).not.toHaveBeenCalled()
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('redirects an auth code through the callback route', () => {
    stubLocation('?code=abc123', '/')
    render(<Page />)
    expect(replaceMock).toHaveBeenCalledWith('http://localhost:3000/auth/callback?code=abc123&next=%2Fauth%2Flogin')
  })

  it('verifies a successful checkout and sends the email to account creation', async () => {
    stubLocation('?checkout=success&session_id=cs_live_123')
    const fetchMock = vi.fn().mockResolvedValue({ json: () => Promise.resolve({ paid: true, email: 'fleet@company.co.uk' }) })
    vi.stubGlobal('fetch', fetchMock)
    render(<Page />)
    expect(fetchMock).toHaveBeenCalledWith('/api/checkout/verify?session_id=cs_live_123')
    await waitFor(() => expect(assignMock).toHaveBeenCalledWith('http://localhost:3000/auth/create-account?email=fleet%40company.co.uk&session_id=cs_live_123'))
  })

  it('redirects to account creation with the session id when checkout has no email', async () => {
    stubLocation('?checkout=success&session_id=cs_live_123')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve({ paid: true, email: null }) }))
    render(<Page />)
    await waitFor(() => expect(assignMock).toHaveBeenCalledWith('http://localhost:3000/auth/create-account?session_id=cs_live_123'))
  })

  it('handles an unpaid or failed checkout without redirecting', async () => {
    stubLocation('?checkout=success&session_id=cs_live_123')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve({ paid: false, email: null }) }))
    render(<Page />)
    await waitFor(() => expect(assignMock).not.toHaveBeenCalled())
    expect(screen.getByRole('heading', { name: /Keep your fleet/ })).toBeInTheDocument()
  })

  it('handles a checkout verification error gracefully', async () => {
    stubLocation('?checkout=success&session_id=cs_live_123')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))
    render(<Page />)
    await waitFor(() => expect(assignMock).not.toHaveBeenCalled())
    expect(screen.getByRole('heading', { name: /Keep your fleet/ })).toBeInTheDocument()
  })
})