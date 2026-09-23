import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Topbar } from './topbar'

const { supabaseMock, assignMock } = vi.hoisted(() => {
  const supabaseMock = { auth: { signOut: vi.fn() } }
  const assignMock = vi.fn()
  return { supabaseMock, assignMock }
})

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => supabaseMock,
}))

function stubLocation() {
  const original = window.location
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { ...original, assign: assignMock },
  })
}

const props = { date: 'Tuesday, 22 October 2024', heading: 'Good morning, Rowan.', accountName: 'Rowan & Co.', accountInitial: 'RC' }

describe('Topbar', () => {
  beforeEach(() => {
    assignMock.mockClear()
    supabaseMock.auth.signOut.mockReset()
    supabaseMock.auth.signOut.mockResolvedValue({ error: null })
    stubLocation()
  })

  it('renders the greeting, date and profile', () => {
    render(<Topbar {...props} />)
    expect(screen.getByRole('heading', { name: 'Good morning, Rowan.' })).toBeInTheDocument()
    expect(screen.getByText('Tuesday, 22 October 2024')).toBeInTheDocument()
    expect(screen.getByText('Rowan & Co.')).toBeInTheDocument()
    expect(screen.getByText('RC')).toBeInTheDocument()
  })

  it('opens the menu from the profile button', async () => {
    const user = userEvent.setup()
    render(<Topbar {...props} />)
    await user.click(screen.getByRole('button', { name: /Rowan & Co\./ }))
    expect(screen.getByRole('menuitem', { name: /Account settings/ })).toHaveAttribute('href', '/dashboard/settings')
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument()
  })

  it('signs out and returns to the login page', async () => {
    const user = userEvent.setup()
    render(<Topbar {...props} />)
    await user.click(screen.getByRole('button', { name: /Rowan & Co\./ }))
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))
    expect(supabaseMock.auth.signOut).toHaveBeenCalledTimes(1)
    expect(assignMock).toHaveBeenCalledWith('/auth/login')
  })
})