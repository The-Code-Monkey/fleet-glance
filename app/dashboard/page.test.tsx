import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import DashboardPage from './page'

const DashboardMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('@/app/components/dashboard', () => ({ default: DashboardMock }))

describe('DashboardPage', () => {
  it('renders the Dashboard component', () => {
    render(<DashboardPage />)
    expect(DashboardMock).toHaveBeenCalledTimes(1)
  })
})