import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import Loading from './loading'

describe('Dashboard loading', () => {
  it('renders a full dashboard skeleton', () => {
    const { container } = render(<Loading />)
    expect(screen.getByLabelText('Loading your fleet')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument()
    expect(container.querySelectorAll('.skeleton-line').length).toBeGreaterThan(8)
    expect(container.querySelector('.table-wrap')).not.toBeNull()
  })
})