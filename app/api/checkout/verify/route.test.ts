// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const { StripeMock, retrieveMock } = vi.hoisted(() => {
  const retrieveMock = vi.fn()
  const StripeMock = vi.fn(function () {
    return { checkout: { sessions: { retrieve: retrieveMock } } }
  })
  return { StripeMock, retrieveMock }
})

vi.mock('stripe', () => ({ default: StripeMock }))

import { GET } from './route'

describe('GET /api/checkout/verify', () => {
  const originalKey = process.env.STRIPE_SECRET_KEY

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    StripeMock.mockClear()
    retrieveMock.mockReset()
  })

  afterEach(() => {
    if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = originalKey
  })

  function request(sessionId: string | null) {
    const url = sessionId ? `http://localhost/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}` : 'http://localhost/api/checkout/verify'
    return new Request(url)
  }

  it('returns unpaid 400 when session_id is missing', async () => {
    const response = await GET(request(null))
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ paid: false })
    expect(retrieveMock).not.toHaveBeenCalled()
  })

  it('returns unpaid 400 when stripe is not configured', async () => {
    delete process.env.STRIPE_SECRET_KEY
    const response = await GET(request('cs_test_1'))
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ paid: false })
  })

  it('reports paid sessions with the customer email from customer_details', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer_details: { email: 'fleet@example.co.uk' } })
    const response = await GET(request('cs_test_1'))
    expect(response.status).toBe(200)
    expect(StripeMock).toHaveBeenCalledWith('sk_test_123')
    expect(retrieveMock).toHaveBeenCalledWith('cs_test_1')
    await expect(response.json()).resolves.toEqual({ paid: true, email: 'fleet@example.co.uk' })
  })

  it('falls back to customer_email when customer_details are missing', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer_details: null, customer_email: 'fallback@example.co.uk' })
    const response = await GET(request('cs_test_1'))
    await expect(response.json()).resolves.toEqual({ paid: true, email: 'fallback@example.co.uk' })
  })

  it('returns email as null when the session has no email', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'unpaid', customer_details: null })
    const response = await GET(request('cs_test_1'))
    await expect(response.json()).resolves.toEqual({ paid: false, email: null })
  })

  it('returns unpaid 400 when the Stripe lookup fails', async () => {
    retrieveMock.mockRejectedValue(new Error('no session'))
    const response = await GET(request('cs_test_1'))
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ paid: false })
  })
})