import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'PropIQ — AI Powered Real Estate Investment Intelligence',
    template: '%s · PropIQ',
  },
  description:
    'Calculate ROI and ROE for Dubai real estate in under 60 seconds. An intelligent investment analysis platform built for property investors.',
  keywords: [
    'Dubai real estate',
    'ROI calculator',
    'ROE calculator',
    'property investment',
    'investment analysis',
  ],
  openGraph: {
    title: 'PropIQ — AI Powered Real Estate Investment Intelligence',
    description:
      'Calculate ROI and ROE for Dubai real estate in under 60 seconds.',
    type: 'website',
    locale: 'en_AE',
    siteName: 'PropIQ',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#07090D',
  width: 'device-width',
  initialScale: 1,
};

/**
 * Editorial serif for select display moments. Self-hosted stack for now
 * (no build-time font fetching); a licensed editorial face can drop into
 * this variable in Phase 5 without touching components.
 */
const editorialSerif =
  "'New York', 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      style={{ ['--font-editorial' as string]: editorialSerif }}
    >
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
