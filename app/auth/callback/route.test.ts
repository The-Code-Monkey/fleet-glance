// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { exchangeCodeMock, setErrorMock } = vi.hoisted(() => ({
  exchangeCodeMock: vi.fn(),
  setErrorMock: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { exchangeCodeForSession: exchangeCodeMock },
  })),
}))

import { GET } from './route'

function request(url: string) {
  return new Request(url)
}

describe('GET /auth/callback', () => {
  beforeEach(() => {
    exchangeCodeMock.mockReset()
    exchangeCodeMock.mockResolvedValue({ error: null })
    setErrorMock.mockReset()
  })

  it('redirects to /auth/login when there is no code', async () => {
    const response = await GET(request('http://localhost/auth/callback'))
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost/auth/login')
    expect(exchangeCodeMock).not.toHaveBeenCalled()
  })

  it('exchanges the code and follows a safe next destination', async () => {
    const response = await GET(request('http://localhost/auth/callback?code=abc&next=/dashboard'))
    expect(exchangeCodeMock).toHaveBeenCalledWith('abc')
    expect(response.headers.get('location')).toBe('http://localhost/dashboard')
  })

  it('defaults to the login page when next is not local', async () => {
    const response = await GET(request('http://localhost/auth/callback?code=abc&next=//evil.example'))
    expect(response.headers.get('location')).toBe('http://localhost/auth/login')
  })

  it('defaults to the login page when next starts without a slash', async () => {
    const response = await GET(request('http://localhost/auth/callback?code=abc&next=dashboard'))
    expect(response.headers.get('location')).toBe('http://localhost/auth/login')
  })

  it('redirects to an error page when code exchange fails', async () => {
    exchangeCodeMock.mockResolvedValue({ error: new Error('invalid code') })
    const response = await GET(request('http://localhost/auth/callback?code=bad'))
    expect(response.headers.get('location')).toBe('http://localhost/auth/login?error=auth_callback')
  })
})