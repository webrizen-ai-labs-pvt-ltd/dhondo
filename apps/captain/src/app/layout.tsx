import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVariables } from '@dhondo/ui/fonts';
import { AppProviders } from '@dhondo/ui/providers/app-providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Dhondo Captain', template: '%s · Dhondo Captain' },
  description: 'Get local jobs near you. Dhondo is free for Captains: no commission on what you earn.',
  applicationName: 'Dhondo Captain',
};

export const viewport: Viewport = {
  themeColor: '#15162E',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="page-texture flex min-h-dvh flex-col antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
