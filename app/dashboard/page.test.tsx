import { describe, expect, it, vi } from 'vitest'
import DashboardPage from './page'

const supabaseMock = vi.hoisted(() => ({ auth: { getUser: vi.fn() } }))
const loadFleetDataMock = vi.hoisted(() => vi.fn())
const DashboardMock = vi.hoisted(() => vi.fn(() => null))
const redirectMock = vi.hoisted(() => vi.fn(() => { throw new Error('NEXT_REDIRECT') }))

vi.mock('@/lib/supabase/server', () => ({ createClient: () => supabaseMock }))
vi.mock('@/lib/fleet-data', () => ({ loadFleetData: loadFleetDataMock }))
vi.mock('next/navigation', () => ({ redirect: redirectMock }))
vi.mock('@/app/components/dashboard', () => ({ default: DashboardMock }))

const sampleFleet = { accountId: 'acct-1', accountName: 'Rowan & Co.', greetingName: 'Rowan', accountInitial: 'RC', date: 'Tuesday, 22 October 2024', heading: 'Good morning, Rowan.', accountHasName: true, cancelled: false, vehicles: [] }

describe('DashboardPage', () => {
  beforeEach(() => {
    supabaseMock.auth.getUser.mockReset()
    loadFleetDataMock.mockReset()
    DashboardMock.mockClear()
    redirectMock.mockClear()
  })

  it('redirects to login when there is no session', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: null } })
    await expect(DashboardPage()).rejects.toThrow('NEXT_REDIRECT')
    expect(redirectMock).toHaveBeenCalledWith('/auth/login')
    expect(loadFleetDataMock).not.toHaveBeenCalled()
  })

  it('loads the fleet and renders the Dashboard with the data', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    loadFleetDataMock.mockResolvedValue(sampleFleet)
    const element = await DashboardPage()
    expect(loadFleetDataMock).toHaveBeenCalledWith(supabaseMock, 'user-1')
    expect(element.type).toBe(DashboardMock)
    expect(element.props).toEqual({ fleet: sampleFleet })
  })

  it('redirects to settings when the account has no name', async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    loadFleetDataMock.mockResolvedValue({ ...sampleFleet, accountHasName: false })
    await expect(DashboardPage()).rejects.toThrow('NEXT_REDIRECT')
    expect(redirectMock).toHaveBeenCalledWith('/dashboard/settings')
    expect(DashboardMock).not.toHaveBeenCalled()
  })
})