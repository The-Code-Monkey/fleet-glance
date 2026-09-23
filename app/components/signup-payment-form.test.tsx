import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SignupPaymentForm } from './signup-payment-form'

const { startCheckoutMock, assignMock } = vi.hoisted(() => ({
  startCheckoutMock: vi.fn(),
  assignMock: vi.fn(),
}))

vi.mock('@/app/actions/stripe', () => ({
  startFleetGlanceCheckout: startCheckoutMock,
}))

function stubLocation() {
  const original = window.location
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { ...original, assign: assignMock, href: 'http://localhost:3000/auth/signup' },
  })
}

describe('SignupPaymentForm', () => {
  beforeEach(() => {
    startCheckoutMock.mockReset()
    startCheckoutMock.mockResolvedValue('https://checkout.stripe.com/c/pay/xyz')
    assignMock.mockClear()
    stubLocation()
  })

  it('renders the plan options and a default monthly price', () => {
    render(<SignupPaymentForm />)
    expect(screen.getByRole('heading', { name: 'Start with your fleet.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /StandardEmail/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ProSMS/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Continue for £5.00 \/ month/ })).toBeInTheDocument()
  })

  it('switches to yearly billing and updates the price', async () => {
    const user = userEvent.setup()
    render(<SignupPaymentForm />)
    await user.click(screen.getByRole('button', { name: /Yearly/ }))
    expect(screen.getByRole('button', { name: /Continue for £57.00 \/ year/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /ProSMS/ }))
    expect(screen.getByRole('button', { name: /Continue for £136\.80 \/ year/ })).toBeInTheDocument()
  })

  it('adds extra vehicle charges above five', () => {
    render(<SignupPaymentForm />)
    const count = screen.getByLabelText(/How many vehicles/)
    fireEvent.change(count, { target: { value: '7' } })
    expect(screen.getByRole('button', { name: /Continue for £9.00 \/ month/ })).toBeInTheDocument()
  })

  it('prices the pro plan on monthly billing', async () => {
    const user = userEvent.setup()
    render(<SignupPaymentForm />)
    await user.click(screen.getByRole('button', { name: /ProSMS/ }))
    expect(screen.getByRole('button', { name: /Continue for £12.00 \/ month/ })).toBeInTheDocument()
  })

  it('switches back to monthly billing from yearly', async () => {
    const user = userEvent.setup()
    render(<SignupPaymentForm />)
    await user.click(screen.getByRole('button', { name: /Yearly/ }))
    expect(screen.getByRole('button', { name: /Continue for £57.00 \/ year/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Monthly' }))
    expect(screen.getByRole('button', { name: /Continue for £5.00 \/ month/ })).toBeInTheDocument()
  })

  it('falls back to the base price when the vehicle count is cleared', async () => {
    render(<SignupPaymentForm />)
    const count = screen.getByLabelText('How many vehicles?')
    fireEvent.change(count, { target: { value: '7' } })
    expect(screen.getByRole('button', { name: /Continue for £9.00 \/ month/ })).toBeInTheDocument()
    fireEvent.change(count, { target: { value: '' } })
    expect(screen.getByRole('button', { name: /Continue for £5.00 \/ month/ })).toBeInTheDocument()
  })

  it('selects the standard plan', async () => {
    render(<SignupPaymentForm />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Yearly/ }))
    await user.click(screen.getByRole('button', { name: /ProSMS/ }))
    expect(screen.getByRole('button', { name: /Continue for £136\.80 \/ year/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /StandardEmail/ }))
    expect(screen.getByRole('button', { name: /Continue for £57.00 \/ year/ })).toBeInTheDocument()
  })

  it('opens the enterprise contact mailto link', async () => {
    const user = userEvent.setup()
    render(<SignupPaymentForm />)
    await user.click(screen.getByRole('button', { name: /Enterprise/ }))
    expect(window.location.href).toBe('mailto:hello@fleetglance.co.uk?subject=Enterprise%20FleetGlance%20quote')
  })

  it('starts checkout with the selected plan, billing and vehicle count', async () => {
    const user = userEvent.setup()
    render(<SignupPaymentForm />)
    await user.click(screen.getByRole('button', { name: /Yearly/ }))
    await user.click(screen.getByRole('button', { name: /ProSMS/ }))
    fireEvent.change(screen.getByLabelText(/How many vehicles/), { target: { value: '10' } })
    await user.click(screen.getByRole('button', { name: /Continue for £/ }))
    expect(startCheckoutMock).toHaveBeenCalledWith('pro', 'yearly', 10)
    expect(assignMock).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/xyz')
  })

  it('shows an error and re-enables the button when checkout fails', async () => {
    const user = userEvent.setup()
    startCheckoutMock.mockRejectedValue(new Error('stripe down'))
    render(<SignupPaymentForm />)
    await user.click(screen.getByRole('button', { name: /Continue for £/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Checkout is temporarily unavailable. Please try again.')
    expect(screen.getByRole('button', { name: /Continue for £/ })).toBeEnabled()
    expect(assignMock).not.toHaveBeenCalled()
  })
})