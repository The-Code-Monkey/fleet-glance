import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://fleetglance.co.uk'),
  title: {
    default: 'FleetGlance | Fleet Management for UK Businesses',
    template: '%s | FleetGlance',
  },
  description: 'Simple fleet management for UK businesses. Track MOTs, servicing, tax and vehicle recalls in one clear dashboard.',
  keywords: ['fleet management software', 'vehicle compliance', 'MOT reminders', 'fleet servicing', 'UK business fleet management'],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://fleetglance.co.uk',
    siteName: 'FleetGlance',
    title: 'FleetGlance | Keep Your Fleet Moving Forward',
    description: 'Track MOTs, servicing, tax and recalls in one clear dashboard built for growing UK businesses.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FleetGlance | Fleet Management for UK Businesses',
    description: 'Stay ahead of MOTs, servicing, tax and vehicle recalls with FleetGlance.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f4f5f0',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
