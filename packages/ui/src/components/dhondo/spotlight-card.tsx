'use client';

import { useRef, type ReactNode } from 'react';
import { cx } from '../../utils/cx';

/**
 * A raised card with a soft marigold light that follows the pointer, and a
 * border that catches it. Inspired by Aceternity UI's spotlight cards.
 */
export function SpotlightCard({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'article';
}) {
  const ref = useRef<HTMLElement>(null);
  return (
    <Tag
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      onPointerMove={(event: React.PointerEvent<HTMLElement>) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
        el.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
      }}
      className={cx(
        'surface-card group/spot relative overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-0.5',
        // the light
        'before:pointer-events-none before:absolute before:inset-0 before:opacity-0 before:transition before:duration-300 hover:before:opacity-100',
        'before:bg-[radial-gradient(420px_circle_at_var(--spot-x,50%)_var(--spot-y,0%),rgb(242_181_60/0.14),transparent_45%)]',
        // the border catching it
        'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:p-px after:opacity-0 after:transition after:duration-300 hover:after:opacity-100',
        'after:bg-[radial-gradient(240px_circle_at_var(--spot-x,50%)_var(--spot-y,0%),rgb(224_160_32/0.7),transparent_60%)]',
        'after:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]',
        className,
      )}
    >
      <div className="relative">{children}</div>
    </Tag>
  );
}
