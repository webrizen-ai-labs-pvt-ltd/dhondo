'use client';

import { useEffect } from 'react';

export type Stage = 'mist' | 'paper' | 'ink';

/**
 * Watches every `[data-stage]` section and, when one crosses the middle of
 * the screen, puts its stage on <html>. globals.css does the rest: the
 * background and text colours ease over to the new palette. A soft glow in
 * the stage's colour sits behind everything and drifts as you scroll.
 */
export function StageController() {
  useEffect(() => {
    const root = document.documentElement;
    const sections = document.querySelectorAll<HTMLElement>('[data-stage]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            root.dataset.stage = (entry.target as HTMLElement).dataset.stage;
        }
      },
      // a one-pixel line across the middle of the screen
      { rootMargin: '-50% 0px -50% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
      delete root.dataset.stage;
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(60%_50%_at_80%_15%,var(--stage-glow),transparent_70%),radial-gradient(50%_45%_at_10%_90%,var(--stage-glow),transparent_70%)]"
    />
  );
}
