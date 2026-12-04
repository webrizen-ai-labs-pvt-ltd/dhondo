'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { GradientMesh } from '@dhondo/ui/dhondo/gradient-mesh';
import { HeroScene } from './hero-scene';

/**
 * The hero ("main character" energy): an ink scene that fills the whole
 * screen under the header. Back to front:
 *   1. the WebGL gradient mesh, calmed down
 *   2. a giant "dhondo", fading out towards the bottom
 *   3. the 3D binoculars, sitting in front of the word and watching the pointer
 *   4. the headline and small print (children, rendered on the server)
 * `bar` sits along the bottom of the scene.
 *
 * As you scroll away the scene tips back in perspective, recedes and rounds
 * its corners into a card, uncovering the page's stage colour around it, and
 * the giant word drifts up faster than the page (parallax).
 */
export function MainCharacter({ children, bar }: { children: ReactNode; bar?: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [0, 14]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.88]);
  const opacity = useTransform(scrollYProgress, [0.4, 1], [1, 0.35]);
  const borderRadius = useTransform(scrollYProgress, [0, 0.35], [0, 36]);
  const wordY = useTransform(scrollYProgress, [0, 1], ['0%', '-35%']);

  return (
    <section ref={section} data-stage="ink" className="relative [perspective:1600px]">
      <motion.div
        ref={stage}
        style={
          reduce ? undefined : { rotateX, scale, opacity, borderRadius, transformOrigin: '50% 0%' }
        }
        className="grain bg-ink text-paper relative isolate h-[calc(100svh-7rem)] min-h-[620px] overflow-hidden"
      >
        <GradientMesh palette="night" speed={0.6} className="-z-30" />
        {/* calm the mesh: it is a backdrop, not the subject */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-30 bg-[radial-gradient(70%_60%_at_50%_55%,rgb(21_22_46/0.15),rgb(21_22_46/0.55))]"
        />

        <motion.p
          aria-hidden
          style={reduce ? undefined : { y: wordY }}
          className="from-paper/45 via-paper/15 to-paper/0 font-display pointer-events-none absolute inset-x-0 top-[36%] -z-20 bg-gradient-to-b bg-clip-text text-center text-[clamp(6rem,21vw,20rem)] leading-[0.85] font-light tracking-[-0.06em] text-transparent select-none md:top-[21%]"
        >
          dhondo
        </motion.p>

        <div className="absolute inset-0 -z-10">
          <HeroScene eventSource={stage} />
        </div>

        {/* soften the bottom so the small print and the bar read */}
        <div
          aria-hidden
          className="to-ink/70 pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-b from-transparent"
        />

        {children}

        {bar && <div className="absolute inset-x-0 bottom-5 z-10 md:bottom-8">{bar}</div>}
      </motion.div>
    </section>
  );
}
