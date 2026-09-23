import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import RootLayout, { metadata, viewport } from './layout'

const AnalyticsMock = vi.hoisted(() => vi.fn(() => <div data-testid="analytics" />))

vi.mock('@vercel/analytics/next', () => ({ Analytics: AnalyticsMock }))

vi.mock('./globals.css', () => ({}))

describe('RootLayout', () => {
  it('renders children inside an English document with analytics', () => {
    render(<RootLayout><p>Dashboard content</p></RootLayout>)
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    expect(screen.getByText('Dashboard content')).toBeInTheDocument()
    expect(screen.getByTestId('analytics')).toBeInTheDocument()
  })

  it('configures defaults for metadata and viewport', () => {
    expect(metadata).toMatchObject({
      title: { default: 'FleetGlance | Fleet Management for UK Businesses', template: '%s | FleetGlance' },
      description: expect.stringContaining('MOTs'),
    })
    expect(metadata.openGraph).toMatchObject({ siteName: 'FleetGlance', locale: 'en_GB' })
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' })
    expect(viewport).toMatchObject({ colorScheme: 'light', themeColor: '#f4f5f0' })
  })
})