'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * The Dhondo mark in 3D: two d's back to back make binoculars.
 *
 * Built from the logo's own outline (brand/assets/dhondo-symbol-ink.svg,
 * 130 x 100 units): the stems are extruded from the real path with a soft
 * bevel, the lenses are rings with a sheet of glass in front of the marigold
 * pupils. It is always looking for you:
 *   - the whole mark turns towards the pointer, on a spring
 *   - the pupils follow the pointer inside their lenses
 *   - they widen when the pointer comes close, and the mark blinks now and then
 *   - click it and it blinks twice and gives a little nod
 */

const S = 0.02; // logo units to scene units
const X = (x: number) => (x - 65) * S;
const Y = (y: number) => -(y - 50) * S;

const DEPTH = 14 * S; // as thick as the stroke is wide
const LENS_R = 23 * S;
const LENS_TUBE = 7 * S;
const PUPIL_R = 6 * S;
const PUPIL_TRAVEL = LENS_R - LENS_TUBE - PUPIL_R - 0.03;
const LENSES: [number, number][] = [
  [X(30), Y(68)],
  [X(100), Y(68)],
];

/** One "d" stem: the logo path M x 9 a7 7 0 0 1 14 0 V98 H x Z, extruded with a bevel. */
function stemGeometry(left: number) {
  const shape = new THREE.Shape();
  shape.moveTo(X(left), Y(98));
  shape.lineTo(X(left), Y(9));
  shape.absarc(X(left + 7), Y(9), 7 * S, Math.PI, 0, true);
  shape.lineTo(X(left + 14), Y(98));
  shape.closePath();
  const bevel = 2.2 * S;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 8,
    curveSegments: 48,
  });
  geometry.translate(0, 0, -(DEPTH - bevel * 2) / 2);
  return geometry;
}

function bridgeGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(X(58), Y(56));
  shape.lineTo(X(58), Y(46));
  shape.lineTo(X(72), Y(46));
  shape.lineTo(X(72), Y(56));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: DEPTH * 0.8, bevelEnabled: false });
  geometry.translate(0, 0, -(DEPTH * 0.8) / 2);
  return geometry;
}

export function Binoculars({ reduceMotion = false }: { reduceMotion?: boolean }) {
  const { viewport, size } = useThree();
  const rig = useRef<THREE.Group>(null);
  const mark = useRef<THREE.Group>(null);
  const pupils = useRef<(THREE.Mesh | null)[]>([]);
  const look = useMemo(() => new THREE.Vector2(0.45, 0.45), []);
  const blink = useRef({ next: 2.5, t: -1, count: 0 });
  const nod = useRef(0);
  const [hovered, setHovered] = useState(false);

  const geometries = useMemo(
    () => ({ left: stemGeometry(46), right: stemGeometry(70), bridge: bridgeGeometry() }),
    [],
  );

  // Fill about half the hero's height (never more than 78% of its width), centred a
  // little low so it sits across the lower half of the big "dhondo" behind it.
  const scale = Math.min((viewport.height * 0.42) / (89 * S), (viewport.width * 0.7) / (130 * S));
  const yOffset = viewport.height * (size.width < 768 ? -0.04 : 0.005);

  useFrame(({ pointer, clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 1 / 20);

    // Where to look: the pointer, or (before it moves) up and to the right, like the logo.
    const px = pointer.x === 0 && pointer.y === 0 ? 0.45 : pointer.x;
    const py = pointer.x === 0 && pointer.y === 0 ? 0.45 : pointer.y;
    look.x = THREE.MathUtils.damp(look.x, px, 6, dt);
    look.y = THREE.MathUtils.damp(look.y, py, 6, dt);
    const reach = Math.min(1, Math.hypot(look.x, look.y));
    const dir = new THREE.Vector2(look.x, look.y).normalize().multiplyScalar(reach);

    // Blink: every 3.5 to 6.5 seconds, or twice on click.
    const b = blink.current;
    if (!reduceMotion && b.t < 0 && t > b.next) b.t = 0;
    let lid = 1;
    if (b.t >= 0) {
      b.t += dt;
      const phase = b.t / 0.16; // 0..1 closing, 1..2 opening
      lid = phase < 1 ? 1 - phase : Math.min(1, phase - 1);
      lid = Math.max(0.08, lid);
      if (phase >= 2) {
        b.t = b.count > 0 ? 0 : -1;
        b.count = Math.max(0, b.count - 1);
        b.next = t + 3.5 + Math.random() * 3;
      }
    }

    const dilate = hovered ? 1.28 : 1;
    pupils.current.forEach((pupil, i) => {
      if (!pupil) return;
      const [cx, cy] = LENSES[i]!;
      pupil.position.x = THREE.MathUtils.damp(pupil.position.x, cx + dir.x * PUPIL_TRAVEL, 10, dt);
      pupil.position.y = THREE.MathUtils.damp(pupil.position.y, cy + dir.y * PUPIL_TRAVEL, 10, dt);
      const s = THREE.MathUtils.damp(pupil.scale.x, dilate, 8, dt);
      pupil.scale.set(s, s * lid, s);
    });

    if (rig.current) {
      // turn towards the pointer, gently
      rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, look.x * 0.42, 4, dt);
      rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, -look.y * 0.26, 4, dt);
    }
    if (mark.current) {
      // a slow breathing float, plus the nod after a click
      nod.current = THREE.MathUtils.damp(nod.current, 0, 5, dt);
      const float = reduceMotion ? 0 : Math.sin(t * 0.9) * 0.04;
      mark.current.position.y = float - nod.current * 0.12;
      mark.current.rotation.z = reduceMotion ? 0 : Math.sin(t * 0.6) * 0.015;
      mark.current.rotation.x = nod.current * 0.35;
    }
  });

  const lacquer = (
    // Pearl lacquer: the brand's Paper mark, the version made for dark backgrounds.
    <meshPhysicalMaterial
      color="#F3F1EC"
      roughness={0.24}
      metalness={0.02}
      clearcoat={1}
      clearcoatRoughness={0.06}
      sheen={0.5}
      sheenColor="#FBE09A"
      sheenRoughness={0.5}
      iridescence={0.18}
      iridescenceIOR={1.3}
      envMapIntensity={1}
    />
  );

  return (
    <group position={[0, yOffset, 0]} scale={scale}>
      <group ref={rig}>
        <group
          ref={mark}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onClick={() => {
            blink.current = { ...blink.current, t: 0, count: 1 };
            nod.current = 1;
          }}
        >
          <mesh geometry={geometries.left}>{lacquer}</mesh>
          <mesh geometry={geometries.right}>{lacquer}</mesh>
          <mesh geometry={geometries.bridge}>{lacquer}</mesh>

          {LENSES.map(([x, y], i) => (
            <group key={i} position={[x, y, 0]}>
              <mesh>
                <torusGeometry args={[LENS_R, LENS_TUBE, 48, 128]} />
                {lacquer}
              </mesh>
              {/* the dark inside of the barrel, so the pupil has something to sit on */}
              <mesh position={[0, 0, -DEPTH * 0.3]}>
                <circleGeometry args={[LENS_R - LENS_TUBE * 0.5, 64]} />
                <meshStandardMaterial color="#0B0C1C" roughness={0.9} />
              </mesh>
              {/* a sheet of glass across the front of the lens */}
              <mesh position={[0, 0, LENS_TUBE * 0.55]}>
                <circleGeometry args={[LENS_R - LENS_TUBE * 0.4, 64]} />
                <meshPhysicalMaterial
                  transparent
                  opacity={0.22}
                  color="#BFD0FF"
                  roughness={0.05}
                  metalness={0}
                  clearcoat={1}
                  clearcoatRoughness={0}
                  envMapIntensity={2.2}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}

          {LENSES.map(([x, y], i) => (
            <mesh
              key={`pupil-${i}`}
              ref={(mesh) => {
                pupils.current[i] = mesh;
              }}
              position={[x + 0.45 * PUPIL_TRAVEL, y + 0.45 * PUPIL_TRAVEL, 0]}
            >
              <sphereGeometry args={[PUPIL_R, 48, 48]} />
              <meshPhysicalMaterial
                color="#F2B53C"
                emissive="#E0A020"
                emissiveIntensity={0.55}
                roughness={0.22}
                clearcoat={1}
                clearcoatRoughness={0.05}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
