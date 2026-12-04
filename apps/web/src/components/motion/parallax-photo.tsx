'use client';

import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { cx } from '@dhondo/ui/utils/cx';
import { photoSrc, type Photo } from '@/components/home/photos';

/**
 * A photo in a frame that moves slower than the page (parallax): the image is
 * taller than its frame and slides inside it as you scroll. It also settles
 * from a slight zoom to rest.
 */
export function ParallaxPhoto({
  photo,
  className,
  strength = 0.18,
  sizes = '100vw',
  priority = false,
  children,
}: {
  photo: Photo;
  className?: string;
  /** How far the image travels, as a share of the frame's height. */
  strength?: number;
  sizes?: string;
  priority?: boolean;
  children?: React.ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-strength * 100}%`, `${strength * 100}%`]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [1.12, 1]);

  return (
    <div ref={frame} className={cx('relative overflow-hidden', className)}>
      <motion.div
        className="absolute inset-x-0 -inset-y-[20%]"
        style={reduce ? undefined : { y, scale }}
      >
        <Image
          src={photoSrc(photo)}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      </motion.div>
      {children}
    </div>
  );
}
