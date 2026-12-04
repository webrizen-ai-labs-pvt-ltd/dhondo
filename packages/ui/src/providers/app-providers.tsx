'use client';

import type { ReactNode } from 'react';
import { RouteProvider } from './router-provider';

/**
 * Everything the Untitled UI components need from the app.
 * Light theme only for now: the brand is built on Paper and Ink.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return <RouteProvider>{children}</RouteProvider>;
}
