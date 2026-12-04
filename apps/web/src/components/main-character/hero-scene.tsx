'use client';

import dynamic from 'next/dynamic';
import type { RefObject } from 'react';

// three.js is big: load it in the browser only, after the page is up.
const LogoScene = dynamic(() => import('./logo-scene'), { ssr: false });

export function HeroScene({ eventSource }: { eventSource: RefObject<HTMLElement | null> }) {
  return <LogoScene eventSource={eventSource} />;
}
