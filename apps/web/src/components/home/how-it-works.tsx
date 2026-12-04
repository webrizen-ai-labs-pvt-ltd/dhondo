'use client';

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { BlurIn, BlurReveal } from '@/components/motion/blur-reveal';
import { ParallaxPhoto } from '@/components/motion/parallax-photo';
import type { Photo } from './photos';

export interface Step {
  title: string;
  body: string;
  icon: ReactNode;
  photo: Photo;
}

/**
 * Three steps. The left column stays put while you scroll: a big step number
 * that changes as each step reaches the middle of the screen, and a line that
 * fills. The steps on the right blur into focus one by one.
 */
export function HowItWorks({ steps }: { steps: Step[] }) {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 60%', 'end 60%'] });
  const fill = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  useMotionValueEvent(scrollYProgress, 'change', (p) =>
    setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length)))),
  );

  return (
    <section
      aria-labelledby="how-title"
      data-stage="mist"
      className="mx-auto min-h-svh max-w-[1600px] px-5 pt-28 pb-28 md:px-12 md:pt-40 md:pb-40"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="lg:sticky lg:top-28 lg:h-[calc(100svh-10rem)]">
          <p className="eyebrow text-stage-accent">How it works</p>
          <BlurReveal
            id="how-title"
            text="Three steps. No fuss."
            light="No fuss."
            className="headline text-display-sm text-stage-fg md:text-display-xl mt-3"
          />
          <p className="text-stage-muted mt-5 max-w-sm text-lg">
            From &ldquo;the tap is leaking&rdquo; to &ldquo;sorted&rdquo;, without calling five
            numbers.
          </p>

          <div className="mt-12 hidden items-end gap-6 lg:flex">
            <div className="bg-stage-line relative h-40 w-px">
              <motion.div
                className="bg-stage-fg absolute inset-x-0 top-0"
                style={{ height: fill }}
              />
            </div>
            <div className="relative h-40 w-40 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={active}
                  initial={{ y: '60%', opacity: 0, filter: 'blur(14px)' }}
                  animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                  exit={{ y: '-60%', opacity: 0, filter: 'blur(14px)' }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display text-stage-fg absolute bottom-0 left-0 text-[10rem] leading-[0.8] font-light"
                >
                  {active + 1}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <ol ref={list} className="flex flex-col gap-6 lg:gap-[18vh] lg:pb-[20vh]">
          {steps.map((step, i) => (
            <BlurIn
              as="li"
              key={step.title}
              className="surface-card overflow-hidden rounded-[28px]"
            >
              <ParallaxPhoto
                photo={step.photo}
                strength={0.12}
                sizes="(max-width: 1024px) 100vw, 640px"
                className="h-56 md:h-72"
              />
              <div className="flex items-start gap-5 p-6 md:p-8">
                <IconTile
                  tone={i === active ? 'ink' : 'light'}
                  className="transition-all duration-500"
                >
                  {step.icon}
                </IconTile>
                <div>
                  <p className="eyebrow text-tertiary">Step {i + 1}</p>
                  <h3 className="font-display text-ink mt-1 text-3xl">{step.title}</h3>
                  <p className="text-tertiary mt-2">{step.body}</p>
                </div>
              </div>
            </BlurIn>
          ))}
        </ol>
      </div>
    </section>
  );
}
