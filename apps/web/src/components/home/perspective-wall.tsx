'use client';

import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef } from 'react';
import { BlurReveal } from '@/components/motion/blur-reveal';
import { PHOTOS, photoSrc, type Photo } from './photos';

const COLUMNS: Photo[][] = [
  [PHOTOS.tools, PHOTOS.plumber, PHOTOS.homes],
  [PHOTOS.tailor, PHOTOS.portrait, PHOTOS.ac],
  [PHOTOS.cook, PHOTOS.appliance, PHOTOS.lane],
  [PHOTOS.electrician, PHOTOS.tailorShop, PHOTOS.workshop],
];

/**
 * "Real work, real people": a wall of photos that starts tipped back in 3D,
 * like a table seen from the side, and swings upright to face you as you
 * scroll. Alternate columns drift in opposite directions, and the edges fade
 * into the page.
 */
export function PerspectiveWall() {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  const settle = useSpring(useTransform(scrollYProgress, [0.05, 0.55], [0, 1], { clamp: true }), {
    stiffness: 90,
    damping: 24,
  });
  const rotateX = useTransform(settle, [0, 1], [48, 8]);
  const rotateZ = useTransform(settle, [0, 1], [-14, 0]);
  const scale = useTransform(settle, [0, 1], [0.78, 1]);
  const up = useTransform(scrollYProgress, [0, 1], [120, -120]);
  const down = useTransform(scrollYProgress, [0, 1], [-60, 60]);

  return (
    <section
      ref={section}
      aria-labelledby="wall-title"
      data-stage="paper"
      className="relative min-h-svh overflow-hidden pt-28 pb-16 md:pt-40"
    >
      <div className="mx-auto max-w-3xl px-4 text-center">
        <p className="eyebrow text-stage-accent">The people</p>
        <BlurReveal
          id="wall-title"
          text="Real work. Real people. Near you."
          light="Near you."
          className="headline text-display-sm text-stage-fg md:text-display-xl mt-3"
        />
        <p className="text-stage-muted mt-5 text-lg">
          The skilled people who already keep every Indian home running, now one search away.
        </p>
      </div>

      <div className="mt-6 [perspective:1400px] md:mt-10">
        <motion.div
          style={reduce ? undefined : { rotateX, rotateZ, scale, transformOrigin: '50% 30%' }}
          className="relative left-1/2 grid w-[max(135vw,1100px)] -translate-x-1/2 grid-cols-4 gap-3 [mask-image:radial-gradient(75%_70%_at_50%_45%,#000_55%,transparent)] md:w-[115vw] md:gap-5"
        >
          {COLUMNS.map((column, c) => (
            <motion.div
              key={c}
              style={reduce ? undefined : { y: c % 2 ? down : up }}
              className="flex flex-col gap-3 md:gap-5"
            >
              {column.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-mist-deep relative aspect-[4/5] overflow-hidden rounded-[18px] shadow-[0_24px_48px_-24px_rgb(21_22_46/0.5)] md:rounded-[26px]"
                >
                  <Image
                    src={photoSrc(photo, 700)}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 768px) 35vw, 30vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
