import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'FleetGlance — Vehicle operations',
  description: 'Lightweight fleet management for UK businesses.',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f4f5f0',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}
