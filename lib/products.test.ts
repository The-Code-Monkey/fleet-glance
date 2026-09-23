import { describe, expect, it } from 'vitest'
import { getProduct, PRODUCTS } from './products'

describe('PRODUCTS', () => {
  it('exposes four plans with GBP prices', () => {
    expect(PRODUCTS.standardMonthly).toMatchObject({ id: 'standard-monthly', name: 'Standard plan', priceInCents: 500, currency: 'gbp' })
    expect(PRODUCTS.standardYearly).toMatchObject({ id: 'standard-yearly', priceInCents: 5700, currency: 'gbp' })
    expect(PRODUCTS.proMonthly).toMatchObject({ id: 'pro-monthly', priceInCents: 1200, currency: 'gbp' })
    expect(PRODUCTS.proYearly).toMatchObject({ id: 'pro-yearly', priceInCents: 13680, currency: 'gbp' })
  })

  it('yearly plans price at 12 months minus 5%', () => {
    expect(PRODUCTS.standardYearly.priceInCents).toBe(PRODUCTS.standardMonthly.priceInCents * 12 * 0.95)
    expect(PRODUCTS.proYearly.priceInCents).toBe(PRODUCTS.proMonthly.priceInCents * 12 * 0.95)
  })
})

describe('getProduct', () => {
  it('returns the standard monthly product', () => {
    expect(getProduct('standard', 'monthly')).toBe(PRODUCTS.standardMonthly)
  })

  it('returns the standard yearly product', () => {
    expect(getProduct('standard', 'yearly')).toBe(PRODUCTS.standardYearly)
  })

  it('returns the pro monthly product', () => {
    expect(getProduct('pro', 'monthly')).toBe(PRODUCTS.proMonthly)
  })

  it('returns the pro yearly product', () => {
    expect(getProduct('pro', 'yearly')).toBe(PRODUCTS.proYearly)
  })
})