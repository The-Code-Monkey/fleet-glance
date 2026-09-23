import { describe, expect, it } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Dashboard from './dashboard'

const { supabaseMock, replaceMock, loadFleetDataMock } = vi.hoisted(() => ({
  supabaseMock: {
    auth: {
      getUser: vi.fn(),
    },
  },
  replaceMock: vi.fn(),
  loadFleetDataMock: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => supabaseMock,
}))

vi.mock('@/lib/fleet-data', () => ({
  loadFleetData: loadFleetDataMock,
  addVehiclesToFleet: vi.fn().mockResolvedValue(undefined),
}))

const sampleFleet = {
  accountId: 'acct-1',
  accountName: 'Rowan & Co.',
  greetingName: 'Rowan',
  accountInitial: 'RC',
  date: 'Tuesday, 22 October 2024',
  heading: 'Good morning, Rowan.',
  vehicles: [
    { id: 'v1', registration: 'LK21 XPT', vehicle: 'Ford Transit Custom', mot: 'Valid', motDate: '14 Mar 2025', tax: 'Valid', recalls: 0 },
    { id: 'v2', registration: 'MA72 ROU', vehicle: 'Vauxhall Vivaro', mot: 'Valid', motDate: '22 Jan 2025', tax: 'Valid', recalls: 0 },
  ],
}

function stubLocation() {
  const original = window.location
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { ...original, replace: replaceMock },
  })
}

async function renderDashboard() {
  const result = render(<Dashboard />)
  expect(screen.queryByText(/Good morning, Rowan/)).not.toBeInTheDocument()
  expect(screen.getByText('Loading FleetGlance…')).toBeInTheDocument()
  await screen.findByText('Good morning, Rowan.')
  return result
}

describe('Dashboard', () => {
  beforeEach(() => {
    supabaseMock.auth.getUser.mockReset()
    replaceMock.mockClear()
    loadFleetDataMock.mockReset()
    loadFleetDataMock.mockResolvedValue(sampleFleet)
    stubLocation()
  })

  it('shows a loading state before the session resolves', () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    render(<Dashboard />)
    expect(screen.getByText('Loading FleetGlance…')).toBeInTheDocument()
  })

  it('redirects to the login page when there is no session', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: null } })
    render(<Dashboard />)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(replaceMock).toHaveBeenCalledWith('/auth/login')
  })

  it('renders the fleet summary and vehicle table for a signed-in user', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    await renderDashboard()
    expect(screen.getByText('Total vehicles')).toBeInTheDocument()
    expect(screen.getByText('LK21 XPT')).toBeInTheDocument()
    expect(screen.getByText('Ford Transit Custom')).toBeInTheDocument()
    expect(screen.getAllByText('Valid').length).toBeGreaterThan(0)
    expect(screen.getByText('Rowan & Co.')).toBeInTheDocument()
  })

  it('adds a single vehicle via the registration form', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    const input = screen.getByLabelText('Vehicle registration')
    await user.type(input, 'lk21 xpt')
    await user.click(screen.getByRole('button', { name: 'Check & add vehicle' }))
    expect(screen.getByRole('status')).toHaveTextContent('LK21 XPT added to your fleet')
  })

  it('opens the bulk modal, adds multiple vehicles and closes it', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '＋ Add bulk VRMs' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add bulk VRMs' })
    const textarea = screen.getByLabelText('Vehicle registrations')
    await user.type(textarea, 'AB12 CDE\nfg34 hij, KL56 MN')
    await user.click(screen.getByRole('button', { name: 'Check & add vehicles' }))
    expect(screen.getByRole('status')).toHaveTextContent('3 vehicles added to your fleet')
    expect(dialog).not.toBeInTheDocument()
  })

  it('cancelling the bulk dialog closes it without adding vehicles', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '＋ Add bulk VRMs' }))
    await screen.findByRole('dialog', { name: 'Add bulk VRMs' })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes the bulk dialog from its × close button', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '＋ Add bulk VRMs' }))
    await screen.findByRole('dialog', { name: 'Add bulk VRMs' })
    await user.click(screen.getByRole('button', { name: 'Close bulk vehicle dialog' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows a notice when refresh data is clicked', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '↻ Refresh data' }))
    expect(screen.getByRole('status')).toHaveTextContent('Fleet data is up to date')
  })

  it('ignores an empty single vehicle submission', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.type(screen.getByLabelText('Vehicle registration'), '   ')
    await user.click(screen.getByRole('button', { name: 'Check & add vehicle' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryAllByText('Vehicle lookup pending')).toHaveLength(0)
  })

  it('ignores an empty bulk submission', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '＋ Add bulk VRMs' }))
    await screen.findByRole('dialog', { name: 'Add bulk VRMs' })
    await user.click(screen.getByRole('button', { name: 'Check & add vehicles' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('closes the bulk modal when the backdrop is clicked', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '＋ Add bulk VRMs' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add bulk VRMs' })
    fireEvent.mouseDown(dialog.parentElement!)
    expect(dialog).not.toBeInTheDocument()
  })

  it('uses a singular notice when a single bulk vehicle is added', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: '1' } } })
    const user = userEvent.setup()
    await renderDashboard()
    await user.click(screen.getByRole('button', { name: '＋ Add bulk VRMs' }))
    await screen.findByRole('dialog', { name: 'Add bulk VRMs' })
    await user.type(screen.getByLabelText('Vehicle registrations'), 'AB12 CDE')
    await user.click(screen.getByRole('button', { name: 'Check & add vehicles' }))
    expect(screen.getByRole('status')).toHaveTextContent('1 vehicle added to your fleet')
  })
})