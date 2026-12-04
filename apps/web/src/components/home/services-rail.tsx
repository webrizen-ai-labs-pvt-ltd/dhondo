'use client';

import Image from 'next/image';
import {
  motion,
  type MotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BlurReveal } from '@/components/motion/blur-reveal';
import { photoSrc, type Photo } from './photos';

export interface RailService {
  name: string;
  hindi: string;
  line: string;
  examples: string[];
  photo: Photo;
  icon: ReactNode;
}

/**
 * "Every fix, one tap away": the page pins, and scrolling down moves a rail
 * of tall photo cards sideways. Each photo drifts a little inside its card
 * (parallax), each caption is a pane of frosted glass, and the whole rail
 * picks up a touch of motion blur and lean when you scroll fast.
 */
export function ServicesRail({ services }: { services: RailService[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [distance, setDistance] = useState(0);

  // How far the rail has to travel: its width minus the screen's.
  useEffect(() => {
    const measure = () => {
      if (!track.current) return;
      setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { scrollYProgress, scrollY } = useScroll({
    target: section,
    offset: ['start start', 'end end'],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const smoothX = useSpring(x, { stiffness: 140, damping: 30, mass: 0.4 });

  // Motion blur and lean from scroll speed.
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 300, damping: 50 });
  const blur = useTransform(velocity, [-3000, 0, 3000], [6, 0, 6], { clamp: true });
  const filter = useTransform(blur, (b) => `blur(${b.toFixed(2)}px)`);
  const skewX = useTransform(velocity, [-3000, 0, 3000], [4, 0, -4], { clamp: true });
  const progress = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  return (
    <section
      ref={section}
      aria-labelledby="services-title"
      data-stage="mist"
      className="relative"
      // Tall enough to scroll the whole rail past while it stays pinned.
      style={{ height: reduce ? 'auto' : `calc(100svh + ${distance}px)` }}
    >
      <div
        className={
          reduce ? 'py-24' : 'sticky top-0 flex h-svh flex-col justify-center overflow-hidden'
        }
      >
        <div className="mx-auto flex w-full max-w-[1600px] items-end justify-between gap-6 px-5 md:px-12">
          <div>
            <p className="eyebrow text-stage-accent">Services</p>
            <BlurReveal
              id="services-title"
              text="Every fix, one tap away."
              light="one tap away."
              className="headline text-display-sm text-stage-fg md:text-display-xl mt-3"
            />
          </div>
          <div className="hidden w-48 shrink-0 md:block">
            <p className="text-stage-muted text-right text-sm">
              {services.length} services to start · more every month
            </p>
            <div className="bg-stage-line mt-3 h-px w-full">
              <motion.div className="bg-stage-fg h-px" style={{ width: progress }} />
            </div>
          </div>
        </div>

        <motion.div
          ref={track}
          style={reduce ? undefined : { x: smoothX, filter, skewX }}
          className={
            reduce
              ? 'scrollbar-hide mt-10 flex gap-5 overflow-x-auto px-5 md:px-12'
              : 'mt-10 flex w-max gap-5 px-5 will-change-transform md:mt-14 md:gap-7 md:px-12'
          }
        >
          {services.map((service, i) => (
            <RailCard key={service.name} service={service} index={i} railX={smoothX} />
          ))}
          {/* a last, quiet card so the rail doesn't end on a hard edge */}
          <div className="border-stage-line flex w-[min(78vw,360px)] shrink-0 flex-col justify-end rounded-[28px] border border-dashed p-8">
            <p className="font-display text-stage-fg text-3xl font-light">
              And every fix in between.
            </p>
            <p className="text-stage-muted mt-2 text-sm">
              Painters, carpenters, pest control and more are on the way.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function RailCard({
  service,
  index,
  railX,
}: {
  service: RailService;
  index: number;
  railX: MotionValue<number>;
}) {
  // Each photo slides a little inside its card depending on where the card is
  // on screen: right of centre it leans right, left of centre it leans left.
  const card = useRef<HTMLElement>(null);
  // null until measured after mount, so the first client render matches the server (no shift).
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => setLeft(card.current?.offsetLeft ?? 0), []);
  const shift = useTransform(railX, (x) => {
    if (left === null) return 0;
    const centre = (left + x) / window.innerWidth - 0.4;
    return Math.max(-36, Math.min(36, centre * -60));
  });

  return (
    <article
      ref={card}
      className="group bg-ink ring-ink/10 relative aspect-[3/4] w-[min(78vw,400px)] shrink-0 overflow-hidden rounded-[28px] shadow-[0_30px_60px_-30px_rgb(21_22_46/0.6)] ring-1 md:w-[min(420px,calc((100svh-18rem)*0.75))] 2xl:w-[min(520px,calc((100svh-18rem)*0.75))]"
    >
      <motion.div className="absolute -inset-x-[10%] inset-y-0" style={{ x: shift }}>
        <Image
          src={photoSrc(service.photo, 900)}
          alt={service.photo.alt}
          fill
          sizes="(max-width: 768px) 80vw, 420px"
          className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
        />
      </motion.div>
      <div
        aria-hidden
        className="from-ink/30 to-ink/80 absolute inset-0 bg-gradient-to-b via-transparent"
      />

      <div className="text-paper absolute inset-x-0 top-0 flex items-start justify-between p-5">
        <span className="font-display text-5xl leading-none font-light">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span
          lang="hi"
          className="rounded-full bg-white/10 px-3 py-1 text-sm ring-1 ring-white/20 backdrop-blur-md ring-inset"
        >
          {service.hindi}
        </span>
      </div>

      {/* frosted glass caption */}
      <div className="text-paper absolute inset-x-3 bottom-3 rounded-[22px] bg-white/12 p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] ring-1 ring-white/20 backdrop-blur-xl ring-inset">
        <div className="flex items-center gap-3">
          <span className="text-marigold flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 *:size-5">
            {service.icon}
          </span>
          <h3 className="font-display text-2xl leading-none md:text-3xl">{service.name}</h3>
        </div>
        <p className="text-paper/80 mt-3 text-sm">{service.line}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {service.examples.map((example) => (
            <li key={example} className="bg-ink/35 text-paper/85 rounded-full px-2.5 py-1 text-xs">
              {example}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
