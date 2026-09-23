import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import SignupPage from './page'

const SignupPaymentFormMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('@/app/components/signup-payment-form', () => ({ SignupPaymentForm: SignupPaymentFormMock }))

describe('SignupPage', () => {
  it('renders the payment form', () => {
    render(<SignupPage />)
    expect(SignupPaymentFormMock).toHaveBeenCalledTimes(1)
  })
})