// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const cookieStoreMock = {
  getAll: vi.fn(() => [{ name: 'sb', value: 'token' }]),
  set: vi.fn(),
}

type CreateServerClientOptions = {
  cookies: {
    getAll: () => Array<{ name: string; value: string }>
    setAll: (cookies: Array<{ name: string; value: string; options?: { path?: string } }>) => void
  }
}

const { createServerClientMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(
    (_url: string, _key: string, _options: CreateServerClientOptions) => ({ server: true }),
  ),
}))

vi.mock('@supabase/ssr', () => ({ createServerClient: createServerClientMock }))

vi.mock('next/headers', () => ({
  cookies: () => cookieStoreMock,
}))

import { createClient } from './server'

describe('lib/supabase/server', () => {
  beforeEach(() => {
    createServerClientMock.mockClear()
    cookieStoreMock.getAll.mockClear()
    cookieStoreMock.set.mockClear()
    cookieStoreMock.set.mockReset()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'publishable-key'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('creates a server client with env config and cookie access', async () => {
    const client = await createClient()
    expect(createServerClientMock).toHaveBeenCalledWith(
      'https://project.supabase.co',
      'publishable-key',
      expect.any(Object),
    )
    expect(client).toMatchObject({ server: true })
  })

  it('exposes the cookie store through getAll', async () => {
    await createClient()
    const options = createServerClientMock.mock.calls[0][2]
    expect(options.cookies.getAll()).toEqual([{ name: 'sb', value: 'token' }])
  })

  it('writes cookies back through the cookie store', async () => {
    await createClient()
    const options = createServerClientMock.mock.calls[0][2]
    options.cookies.setAll([{ name: 'a', value: 'b', options: { path: '/' } }])
    expect(cookieStoreMock.set).toHaveBeenCalledWith('a', 'b', { path: '/' })
  })

  it('swallows errors when the cookie store cannot be written', async () => {
    cookieStoreMock.set.mockImplementation(() => {
      throw new Error('not writable')
    })
    await createClient()
    const options = createServerClientMock.mock.calls[0][2]
    expect(() => options.cookies.setAll([{ name: 'a', value: 'b' }])).not.toThrow()
  })
})