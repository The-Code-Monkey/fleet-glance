import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LegalShell } from './legal-shell'

describe('LegalShell', () => {
  it('renders the navigation and footer links', () => {
    render(<LegalShell>content</LegalShell>)
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getByText('content')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'Cookies' })).toHaveAttribute('href', '/cookies')
  })
})