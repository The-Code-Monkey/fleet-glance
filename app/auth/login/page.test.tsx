import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import LoginPage from './page'

const AuthFormMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('@/app/components/auth-form', () => ({ AuthForm: AuthFormMock }))

describe('LoginPage', () => {
  it('passes login mode to AuthForm', () => {
    render(<LoginPage />)
    expect(AuthFormMock).toHaveBeenCalledWith({ mode: 'login' }, undefined)
  })
})