import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import ForgotPasswordPage from './page'

const PasswordResetPageMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('@/app/components/password-reset-form', () => ({ PasswordResetPage: PasswordResetPageMock }))

describe('ForgotPasswordPage', () => {
  it('renders the request-password reset form', () => {
    render(<ForgotPasswordPage />)
    expect(PasswordResetPageMock).toHaveBeenCalledTimes(1)
  })
})