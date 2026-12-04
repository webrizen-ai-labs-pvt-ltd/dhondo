'use client';

import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { BlurReveal } from '@/components/motion/blur-reveal';
import { ParallaxPhoto } from '@/components/motion/parallax-photo';
import { PHOTOS, photoSrc } from './photos';

/**
 * "Help that lives down the road": a big street photo in a frame, with panes
 * of frosted glass floating over it. Each pane moves at its own speed as you
 * scroll, so they read as layers at different depths.
 */
export function Neighbourhood() {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  const near = useTransform(scrollYProgress, [0, 1], [140, -140]);
  const mid = useTransform(scrollYProgress, [0, 1], [70, -70]);
  const far = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const tilt = useTransform(scrollYProgress, [0, 1], [-6, 6]);

  return (
    <section
      ref={section}
      aria-labelledby="neighbourhood-title"
      data-stage="ink"
      className="relative"
    >
      <ParallaxPhoto
        photo={PHOTOS.street}
        strength={0.16}
        sizes="100vw"
        className="h-[max(115svh,780px)] w-full"
      >
        <div
          aria-hidden
          className="from-ink/85 via-ink/45 to-ink/10 absolute inset-0 bg-gradient-to-r"
        />
        <div
          aria-hidden
          className="from-ink/70 absolute inset-0 bg-gradient-to-t via-transparent to-transparent"
        />

        <div className="text-paper relative mx-auto flex h-full max-w-[1600px] flex-col justify-between px-5 pt-24 pb-14 md:px-12 md:pt-32 md:pb-20">
          <div className="max-w-xl">
            <p className="eyebrow text-marigold">Your neighbourhood</p>
            <BlurReveal
              id="neighbourhood-title"
              text="Help that lives down the road."
              light="down the road."
              className="headline text-display-md text-paper md:text-display-xl mt-4"
            />
            <motion.p
              style={reduce ? undefined : { y: far }}
              className="text-paper/75 mt-6 max-w-md text-lg"
            >
              Dhondo connects you with people who already work in your area: the electrician two
              lanes over, the tailor by the market, the plumber your building already trusts. Closer
              means faster, and it keeps the money in the neighbourhood.
            </motion.p>
          </div>

          <div className="relative grid gap-4 md:grid-cols-3 md:items-end">
            <GlassPane y={reduce ? undefined : mid} title="Within the hour">
              Captains are matched from near you, not from across town.
            </GlassPane>
            <GlassPane
              y={reduce ? undefined : near}
              title="ID-checked"
              className="md:-translate-y-16"
            >
              Every Captain is verified before their profile goes live.
            </GlassPane>
            <GlassPane y={reduce ? undefined : far} title={<span lang="hi">ढूंढो</span>}>
              Our name means &ldquo;go find&rdquo;. Finding the right person is the whole job.
            </GlassPane>
          </div>
        </div>

        {/* a smaller photo, floating nearest of all */}
        <motion.div
          style={reduce ? undefined : { y: near, rotate: tilt }}
          className="absolute top-[14%] right-[6%] hidden aspect-[4/5] w-[min(24vw,300px)] overflow-hidden rounded-[22px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)] ring-8 ring-white/15 lg:block"
        >
          <Image
            src={photoSrc(PHOTOS.lane, 700)}
            alt={PHOTOS.lane.alt}
            fill
            sizes="300px"
            className="object-cover"
          />
        </motion.div>
      </ParallaxPhoto>
    </section>
  );
}

function GlassPane({
  title,
  children,
  y,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  y?: MotionValue<number>;
  className?: string;
}) {
  return (
    <motion.div
      style={y ? { y } : undefined}
      className={`rounded-[24px] bg-white/10 p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_30px_60px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/20 backdrop-blur-xl ring-inset ${className ?? ''}`}
    >
      <p className="font-display text-paper text-3xl">{title}</p>
      <p className="text-paper/75 mt-2 text-sm">{children}</p>
    </motion.div>
  );
}
