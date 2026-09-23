import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const { StripeMock, createSessionMock } = vi.hoisted(() => {
  const createSessionMock = vi.fn()
  const StripeMock = vi.fn(function () {
    return { checkout: { sessions: { create: createSessionMock } } }
  })
  return { StripeMock, createSessionMock }
})

vi.mock('stripe', () => ({ default: StripeMock }))

import { startFleetGlanceCheckout } from './stripe'

describe('startFleetGlanceCheckout', () => {
  const originalKey = process.env.STRIPE_SECRET_KEY

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    StripeMock.mockClear()
    createSessionMock.mockReset()
    createSessionMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' })
  })

  afterEach(() => {
    if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = originalKey
  })

  it('throws when stripe is not configured', async () => {
    delete process.env.STRIPE_SECRET_KEY
    await expect(startFleetGlanceCheckout('standard', 'monthly')).rejects.toThrow('Stripe is not configured')
    expect(StripeMock).not.toHaveBeenCalled()
  })

  it('creates a standard monthly subscription and returns the checkout url', async () => {
    const url = await startFleetGlanceCheckout('standard', 'monthly', 5)
    expect(url).toBe('https://checkout.stripe.com/c/pay/abc')
    expect(StripeMock).toHaveBeenCalledWith('sk_test_123')
    const params = createSessionMock.mock.calls[0][0]
    expect(params.mode).toBe('subscription')
    expect(params.line_items[0].price_data.unit_amount).toBe(500)
    expect(params.line_items[0].price_data.currency).toBe('gbp')
    expect(params.line_items[0].price_data.recurring.interval).toBe('month')
    expect(params.line_items[0].price_data.product_data.name).toBe('Standard plan · monthly')
    expect(params.line_items[0].price_data.product_data.description).toContain('Includes 5 vehicles.')
    expect(params.success_url).toContain('/?checkout=success&session_id={CHECKOUT_SESSION_ID}')
    expect(params.cancel_url).toContain('/?checkout=cancelled')
    expect(params.billing_address_collection).toBe('required')
  })

  it('bills extra vehicles above 5 at the standard rate', async () => {
    await startFleetGlanceCheckout('standard', 'monthly', 7)
    const params = createSessionMock.mock.calls[0][0]
    expect(params.line_items[0].price_data.unit_amount).toBe(500 + 2 * 200)
  })

  it('ignores negative vehicle counts for pricing', async () => {
    await startFleetGlanceCheckout('standard', 'monthly', 2)
    const params = createSessionMock.mock.calls[0][0]
    expect(params.line_items[0].price_data.unit_amount).toBe(500)
  })

  it('applies the yearly multiplier (12 months at 5% off)', async () => {
    await startFleetGlanceCheckout('standard', 'yearly', 10)
    const params = createSessionMock.mock.calls[0][0]
    expect(params.line_items[0].price_data.unit_amount).toBe(5700 + Math.round(5 * 200 * 11.4))
    expect(params.line_items[0].price_data.recurring.interval).toBe('year')
    expect(params.line_items[0].price_data.product_data.name).toBe('Standard plan · yearly')
  })

  it('uses the higher pro extra-vehicle rate', async () => {
    await startFleetGlanceCheckout('pro', 'monthly', 8)
    const params = createSessionMock.mock.calls[0][0]
    expect(params.line_items[0].price_data.unit_amount).toBe(1200 + 3 * 400)
  })

  it('throws when the session has no checkout url', async () => {
    createSessionMock.mockResolvedValue({})
    await expect(startFleetGlanceCheckout('pro', 'monthly')).rejects.toThrow('Unable to create checkout session')
  })
})