import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import SettingsPage from './page'

const supabaseMock = vi.hoisted(() => ({
  auth: { getUser: vi.fn() },
  from: vi.fn(),
}))
const SettingsFormMock = vi.hoisted(() => vi.fn(({ email, accountName, plan, cancelled, hasBilling }) => (
  <div data-testid="settings-form" data-email={email} data-name={accountName} data-plan={plan} data-cancelled={String(cancelled)} data-billing={String(hasBilling)} />
)))
const SidebarMock = vi.hoisted(() => vi.fn(() => null))
const redirectMock = vi.hoisted(() => vi.fn(() => { throw new Error('NEXT_REDIRECT') }))

vi.mock('@/lib/supabase/server', () => ({ createClient: async () => supabaseMock }))
vi.mock('@/app/components/settings-form', () => ({ SettingsForm: SettingsFormMock }))
vi.mock('@/app/components/dashboard/sidebar', () => ({ Sidebar: SidebarMock }))
vi.mock('next/navigation', () => ({ redirect: redirectMock }))

function chain(mock: ReturnType<typeof vi.fn>, data: unknown) {
  mock.mockReturnValueOnce({ select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data, error: null }) }) }) })
}

describe('SettingsPage', () => {
  beforeEach(() => {
    supabaseMock.auth.getUser.mockReset()
    supabaseMock.from.mockReset()
    SettingsFormMock.mockClear()
    redirectMock.mockClear()
  })

  it('redirects to login when there is no session', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: null } })
    await expect(SettingsPage()).rejects.toThrow('NEXT_REDIRECT')
    expect(redirectMock).toHaveBeenCalledWith('/auth/login')
  })

  it('renders the settings form with profile and account values', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    chain(supabaseMock.from, { email: 'rowan@co.uk', account_id: 'acct-1' })
    chain(supabaseMock.from, { name: 'Rowan & Co.', account_type: 'pro', stripe_customer_id: 'cus_123', cancelled_at: null })
    const element = await SettingsPage()
    render(element)
    const form = screen.getByTestId('settings-form')
    expect(form).toHaveAttribute('data-email', 'rowan@co.uk')
    expect(form).toHaveAttribute('data-name', 'Rowan & Co.')
    expect(form).toHaveAttribute('data-plan', 'pro')
    expect(form).toHaveAttribute('data-cancelled', 'false')
    expect(form).toHaveAttribute('data-billing', 'true')
  })
})