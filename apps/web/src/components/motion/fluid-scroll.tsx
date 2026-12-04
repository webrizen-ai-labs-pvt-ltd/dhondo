'use client';

import { ReactLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import { useEffect, useState, type ReactNode } from 'react';

/**
 * Fluid (inertia) scrolling for the whole page, with Lenis. Turned off for
 * people who ask their system for reduced motion: they get normal scrolling.
 */
export function FluidScroll({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setEnabled(!query.matches);
    const onChange = () => setEnabled(!query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  if (!enabled) return <>{children}</>;
  return (
    <ReactLenis root options={{ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true }}>
      {children}
    </ReactLenis>
  );
}
