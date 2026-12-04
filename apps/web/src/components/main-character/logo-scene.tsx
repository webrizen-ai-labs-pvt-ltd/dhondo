'use client';

import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Binoculars } from './binoculars';

/**
 * The hero's 3D stage: just the Dhondo binoculars, lit like a product shot.
 * A warm key light from above, a cool fill from the left and a marigold rim
 * from behind, so the dark mark separates from the dark hero.
 */

function Stage({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight position={[3, 5, 6]} intensity={1.4} color="#FFF3DA" />
      <directionalLight position={[-6, 1, 3]} intensity={0.7} color="#B9C8FF" />
      <pointLight position={[0, 1.5, -3]} intensity={30} distance={12} color="#F2B53C" />

      <Binoculars reduceMotion={reduceMotion} />

      {/* Studio reflections made from shapes, so nothing is downloaded. */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3}
          position={[0, 5, 2]}
          rotation-x={Math.PI / 2}
          scale={[10, 3, 1]}
          color="#FFF6E6"
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[-6, 0, 2]}
          rotation-y={Math.PI / 2}
          scale={[6, 4, 1]}
          color="#AFC2FF"
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[6, -1, 1]}
          rotation-y={-Math.PI / 2}
          scale={[4, 6, 1]}
          color="#F2B53C"
        />
        <Lightformer form="ring" intensity={1.4} position={[0, 0, 6]} scale={4} color="#EBEFFA" />
      </Environment>
    </>
  );
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function LogoScene({ eventSource }: { eventSource: RefObject<HTMLElement | null> }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState(false);
  const [inView, setInView] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    setSupported(hasWebGL());
    setReduceMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const el = wrapper.current;
    if (!el) return;
    // Stop rendering when the hero is scrolled away.
    const observer = new IntersectionObserver(([entry]) =>
      setInView(entry?.isIntersecting ?? true),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapper} className="absolute inset-0" aria-hidden>
      {supported && (
        <Canvas
          eventSource={eventSource as RefObject<HTMLElement>}
          eventPrefix="client"
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 2]}
          camera={{ position: [0, 0, 10], fov: 30 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          className="animate-in fade-in duration-1000"
        >
          <Stage reduceMotion={reduceMotion} />
        </Canvas>
      )}
    </div>
  );
}
