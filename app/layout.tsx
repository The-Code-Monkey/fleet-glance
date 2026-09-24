import "./globals.css";

import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },

  description:
    "Simple fleet management for UK businesses. Track MOTs, servicing, tax and vehicle recalls in one clear dashboard.",

  keywords: [
    "fleet management software",
    "vehicle compliance",
    "MOT reminders",
    "fleet servicing",
    "UK business fleet management",
  ],

  // eslint-disable-next-line compat/compat
  metadataBase: new URL("https://fleetglance.co.uk"),

  openGraph: {
    description: "Track MOTs, servicing, tax and recalls in one clear dashboard built for growing UK businesses.",
    locale: "en_GB",
    siteName: "FleetGlance",
    title: "FleetGlance | Keep Your Fleet Moving Forward",
    type: "website",
    url: "https://fleetglance.co.uk",
  },


  robots: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    follow: true,
    // eslint-disable-next-line @typescript-eslint/naming-convention
    index: true,
  },

  title: {
    default: "FleetGlance | Fleet Management for UK Businesses",
    template: "%s | FleetGlance",
  },

  twitter: {
    card: "summary_large_image",
    description: "Stay ahead of MOTs, servicing, tax and vehicle recalls with FleetGlance.",
    title: "FleetGlance | Fleet Management for UK Businesses",
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f4f5f0",
};

export default function RootLayout({ children }: Readonly<{ readonly children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
