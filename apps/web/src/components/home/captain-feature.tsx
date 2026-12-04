'use client';

import { ArrowUpRight, Check } from '@untitledui/icons';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { GradientMesh } from '@dhondo/ui/dhondo/gradient-mesh';
import { BlurReveal } from '@/components/motion/blur-reveal';
import { TiltCard } from '@/components/motion/tilt-card';
import { PHOTOS, photoSrc } from './photos';

const perks = [
  'Jobs from your own neighbourhood',
  'Zero commission: keep everything you earn',
  'Join free with just your email',
  'Get verified once, get trusted everywhere',
];

/** For Captains: a tilting photo in a glass frame beside the pitch, on ink. */
export function CaptainFeature({ captainUrl }: { captainUrl: string }) {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  const badgeY = useTransform(scrollYProgress, [0, 1], [80, -80]);

  return (
    <section ref={section} aria-labelledby="captain-title" data-stage="ink">
      <div className="grain bg-ink text-paper relative isolate flex min-h-svh items-center overflow-hidden">
        <GradientMesh palette="night" speed={0.5} className="-z-10" />
        <div
          aria-hidden
          className="from-ink/40 to-ink/85 pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r"
        />

        <div className="mx-auto grid w-full max-w-[1600px] items-center gap-12 px-5 py-24 md:px-12 md:py-32 lg:grid-cols-2 lg:gap-20">
          <div className="relative mx-auto w-full max-w-md xl:max-w-lg">
            <TiltCard className="rounded-[30px] bg-white/10 p-3 shadow-[0_50px_100px_-40px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.3)] ring-1 ring-white/20 backdrop-blur-xl ring-inset">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[22px]">
                <Image
                  src={photoSrc(PHOTOS.tailorShop, 900)}
                  alt={PHOTOS.tailorShop.alt}
                  fill
                  sizes="(max-width: 1024px) 90vw, 440px"
                  className="object-cover"
                />
              </div>
              <div className="absolute -right-4 bottom-10 [transform:translateZ(60px)] rounded-2xl bg-white/15 px-4 py-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.4)] ring-1 ring-white/25 backdrop-blur-xl md:-right-10">
                <p className="text-paper/70 text-xs">Commission</p>
                <p className="font-display text-3xl">0%</p>
              </div>
            </TiltCard>
            <motion.div
              style={reduce ? undefined : { y: badgeY }}
              className="bg-marigold text-ink absolute -top-6 -left-4 rounded-2xl px-4 py-3 shadow-[0_20px_40px_-15px_rgb(242_181_60/0.6)] md:-left-10"
            >
              <p lang="hi" className="text-lg leading-none">
                काम ढूंढो
              </p>
              <p className="mt-1 text-xs">find work</p>
            </motion.div>
          </div>

          <div>
            <p className="eyebrow text-marigold">For Captains</p>
            <BlurReveal
              id="captain-title"
              text="Your skills. More local jobs."
              light="More local jobs."
              className="headline text-display-md text-paper md:text-display-xl mt-4"
            />
            <p className="text-paper/70 mt-5 max-w-md text-lg">
              Plumber, electrician, tailor, cook, repair pro? Dhondo brings the work in your area to
              your phone, and we never take a cut.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {perks.map((perk) => (
                <li key={perk} className="text-paper/85 flex items-start gap-3 text-sm">
                  <span className="bg-marigold/20 ring-marigold/40 mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ring-1">
                    <Check className="text-marigold size-3" aria-hidden />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
            <a
              href={captainUrl}
              className="liquid-glass group text-paper outline-focus-ring mt-10 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Join as a Captain
              <ArrowUpRight
                className="text-marigold size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
