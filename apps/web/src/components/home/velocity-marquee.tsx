'use client';

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from 'motion/react';
import { useRef, type ReactNode } from 'react';

/**
 * Two rows of big words that drift sideways forever, and speed up (and blur)
 * with your scrolling: scroll down and they rush one way, scroll up and they
 * turn round. In the spirit of React Bits' ScrollVelocity.
 */
export function VelocityMarquee({ rows }: { rows: ReactNode[] }) {
  return (
    <section aria-hidden data-stage="mist" className="overflow-hidden py-24 md:py-32">
      {rows.map((row, i) => (
        <Row key={i} baseVelocity={i % 2 ? 2.2 : -2.2}>
          {row}
        </Row>
      ))}
    </section>
  );
}

function Row({ children, baseVelocity }: { children: ReactNode; baseVelocity: number }) {
  const reduce = useReducedMotion();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const blur = useTransform(
    velocity,
    (v) => `blur(${Math.min(5, Math.abs(v) / 500).toFixed(2)}px)`,
  );
  const direction = useRef(1);
  const x = useTransform(base, (v) => `${wrap(-25, -50, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = direction.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) direction.current = -1;
    else if (f > 0) direction.current = 1;
    move += direction.current * move * f;
    base.set(base.get() + move);
  });

  return (
    <div className="flex overflow-hidden whitespace-nowrap">
      <motion.div style={{ x, filter: blur }} className="flex shrink-0 gap-10 pr-10">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="font-display text-stage-fg flex shrink-0 items-center gap-10 text-[clamp(3.5rem,10vw,9rem)] leading-[1.1] font-light"
          >
            {children}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
