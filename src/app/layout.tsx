import type { Metadata, Viewport } from 'next';
import { Notifications } from '@/components/Notifications';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Nepal Wood 2027 — Exhibitor Portal',
    template: '%s · Nepal Wood 2027',
  },
  description: 'Exhibitor management portal for the 12th Nepal Wood International Expo, 28–31 January 2027, Bhrikuti Mandap, Kathmandu.',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#211917',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" >
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-ui focus:bg-honey-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-timber-950">
          Skip to content
        </a>
        {children}
        <Notifications />
      </body>
    </html>
  );
}
