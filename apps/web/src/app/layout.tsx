import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVariables } from '@dhondo/ui/fonts';
import { AppProviders } from '@dhondo/ui/providers/app-providers';
import { FluidScroll } from '@/components/motion/fluid-scroll';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Dhondo · Trusted local help, found quickly',
    template: '%s · Dhondo',
  },
  description:
    'Find trusted plumbers, electricians, house help and repair pros near you. Verified people, clear prices, help at your door within the hour.',
  applicationName: 'Dhondo',
};

export const viewport: Viewport = {
  themeColor: '#15162E',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="page-texture min-h-dvh antialiased">
        <AppProviders>
          <FluidScroll>{children}</FluidScroll>
        </AppProviders>
      </body>
    </html>
  );
}
