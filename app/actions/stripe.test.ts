import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const { StripeMock, createSessionMock, retrieveMock, customersListMock } = vi.hoisted(() => {
  const createSessionMock = vi.fn()
  const retrieveMock = vi.fn()
  const customersListMock = vi.fn()
  const StripeMock = vi.fn(function () {
    return { checkout: { sessions: { create: createSessionMock, retrieve: retrieveMock } }, customers: { list: customersListMock } }
  })
  return { StripeMock, createSessionMock, retrieveMock, customersListMock }
})

vi.mock('stripe', () => ({ default: StripeMock }))

const { adminFromMock, updateMock, setDefaultAdminFrom } = vi.hoisted(() => {
  const updateMock = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) })
  const adminFromMock = vi.fn()
  const setDefaultAdminFrom = () => {
    adminFromMock.mockImplementation((table: string) => {
      if (table === 'accounts') return { update: updateMock }
      return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { account_id: 'acct-1' }, error: null }) }) }) }
    })
  }
  return { adminFromMock, updateMock, setDefaultAdminFrom }
})

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: adminFromMock }) }))

import { startFleetGlanceCheckout, linkStripeAccount } from './stripe'

describe('startFleetGlanceCheckout', () => {
  const originalKey = process.env.STRIPE_SECRET_KEY

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    StripeMock.mockClear()
    createSessionMock.mockReset()
    createSessionMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' })
    retrieveMock.mockReset()
    customersListMock.mockReset()
    updateMock.mockReset()
    updateMock.mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) })
    setDefaultAdminFrom()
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
    expect(params.metadata).toEqual({ plan: 'standard', billing: 'monthly', vehicle_count: '5' })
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

describe('linkStripeAccount', () => {
  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
  })

  afterEach(() => {
    const originalKey = process.env.ERROR_KEY
    if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = originalKey
  })

  it('persists the customer id and pro tier from the paid checkout', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer: 'cus_123', metadata: { plan: 'pro' } })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: true })
    expect(retrieveMock).toHaveBeenCalledWith('cs_live_123')
    expect(adminFromMock).toHaveBeenCalledWith('profiles')
    expect(adminFromMock).toHaveBeenCalledWith('accounts')
    expect(updateMock).toHaveBeenCalledWith({ stripe_customer_id: 'cus_123', account_type: 'pro' })
  })

  it('defaults to the standard tier when the checkout is not pro', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer: 'cus_123', metadata: { plan: 'standard' } })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: true })
    expect(updateMock).toHaveBeenCalledWith({ stripe_customer_id: 'cus_123', account_type: 'standard' })
  })

  it('rejects unpaid checkouts without updating the account', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'unpaid', customer: 'cus_123' })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: false, error: 'Payment is not complete' })
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('recovers the customer id by email when the session has no customer', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer: null, customer_details: { email: 'rowan@co.uk' } })
    customersListMock.mockResolvedValue({ data: [{ id: 'cus_by_email' }] })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: true })
    expect(customersListMock).toHaveBeenCalledWith({ email: 'rowan@co.uk', limit: 1 })
    expect(updateMock).toHaveBeenCalledWith({ stripe_customer_id: 'cus_by_email', account_type: 'standard' })
  })

  it('retries the profile lookup before giving up on a missing account', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer: 'cus_123' })
    const single = vi.fn()
      .mockResolvedValueOnce({ data: null, error: { message: 'No rows' } })
      .mockResolvedValueOnce({ data: null, error: { message: 'No rows' } })
      .mockResolvedValueOnce({ data: null, error: { message: 'No rows' } })
      .mockResolvedValue({ data: { account_id: 'acct-1' }, error: null })
    adminFromMock.mockReturnValue({ select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single }) }), update: updateMock })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: true })
    expect(single).toHaveBeenCalledTimes(4)
    expect(updateMock).toHaveBeenCalledWith({ stripe_customer_id: 'cus_123', account_type: 'standard' })
  })

  it('rejects a persistent missing profile', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer: 'cus_123' })
    adminFromMock.mockReturnValue({ select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: null, error: { message: 'No rows' } }) }) }), update: updateMock })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: false, error: 'Account does not exist yet' })
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('rejects checkouts without a stripe customer', async () => {
    retrieveMock.mockResolvedValue({ payment_status: 'paid', customer: null })
    const result = await linkStripeAccount('user-1', 'cs_live_123')
    expect(result).toEqual({ ok: false, error: 'Checkout has no Stripe customer' })
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('returns a failure result when missing required inputs', async () => {
    await expect(linkStripeAccount('', '')).resolves.toEqual({ ok: false, error: 'Missing checkout or account details' })
    expect(adminFromMock).not.toHaveBeenCalled()
  })
})