import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import ResetPasswordPage from './page'

const PasswordUpdatePageMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('@/app/components/password-reset-form', () => ({ PasswordUpdatePage: PasswordUpdatePageMock }))

describe('ResetPasswordPage', () => {
  it('renders the update-password form', () => {
    render(<ResetPasswordPage />)
    expect(PasswordUpdatePageMock).toHaveBeenCalledTimes(1)
  })
})