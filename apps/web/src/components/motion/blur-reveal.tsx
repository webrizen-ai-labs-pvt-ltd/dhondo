'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ElementType } from 'react';

/**
 * Text that arrives word by word, each word sliding up out of a blur.
 * (In the spirit of React Bits' BlurText.) `light` words render in Stoke's
 * light weight, which is how we emphasise in headings.
 */
export function BlurReveal({
  id,
  text,
  light,
  as = 'h2',
  className,
  delay = 0,
}: {
  /** So a section can point at its heading with aria-labelledby. */
  id?: string;
  text: string;
  /** Words (or a phrase) at the end of `text` to set in the light weight. */
  light?: string;
  as?: ElementType;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const Tag = as;
  const words = text.split(' ');
  const lightCount = light ? light.split(' ').length : 0;

  return (
    <Tag id={id} className={className} aria-label={text}>
      {words.map((word, i) => {
        const isLight = i >= words.length - lightCount;
        return (
          <motion.span
            key={`${word}-${i}`}
            aria-hidden
            className="inline-block will-change-[filter,transform]"
            style={isLight ? { fontWeight: 300 } : undefined}
            initial={reduce ? false : { opacity: 0, y: '0.35em', filter: 'blur(12px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, margin: '0px 0px -12% 0px' }}
            transition={{ duration: 0.8, delay: delay + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
          >
            {word}
            {i < words.length - 1 && ' '}
          </motion.span>
        );
      })}
    </Tag>
  );
}

/** Anything that fades up out of a blur as it scrolls into view. */
export function BlurIn({
  children,
  className,
  delay = 0,
  as = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'li' | 'p' | 'section';
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}
