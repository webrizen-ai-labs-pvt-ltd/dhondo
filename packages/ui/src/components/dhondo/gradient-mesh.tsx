'use client';

import { useEffect, useRef } from 'react';
import { cx } from '../../utils/cx';

/**
 * An animated gradient mesh drawn by a WebGL fragment shader: four brand
 * colours flowing through domain-warped noise, bending towards the pointer.
 *
 * Plain WebGL (no three.js), so it costs a few kilobytes. If WebGL is missing
 * the CSS gradient underneath shows instead. With "reduce motion" on, it
 * draws one still frame.
 */

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uColorD;

// 2D simplex noise (Ashima Arts, MIT)
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  vec2 p = uv * vec2(uResolution.x / uResolution.y, 1.0);
  float t = uTime * 0.06;

  // pull the field gently towards the pointer
  vec2 toPointer = uPointer - uv;
  p += toPointer * 0.18 * exp(-dot(toPointer, toPointer) * 6.0);

  // domain warping: noise feeding noise gives the soft, folded "mesh" look
  vec2 q = vec2(snoise(p * 1.1 + t), snoise(p * 1.1 - t + 4.7));
  vec2 r = vec2(snoise(p * 1.6 + q * 1.4 + t * 1.3 + 1.7), snoise(p * 1.6 + q * 1.4 - t + 9.2));
  float f = snoise(p * 1.2 + r * 1.2);

  // Base colours carry most of the field. Marigold and the highlight are kept
  // to soft glows (brand rule: marigold is a highlight, about 10%).
  vec3 color = mix(uColorA, uColorB, smoothstep(-0.7, 0.8, f));
  color = mix(color, uColorC, smoothstep(0.2, 1.1, r.x * 0.8 + f * 0.3) * 0.5);
  color = mix(color, uColorD, smoothstep(0.55, 1.2, q.y) * 0.18);

  // soft vignette and film grain
  color *= 1.0 - 0.18 * length(uv - 0.5);
  color += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.035;

  gl_FragColor = vec4(color, 1.0);
}
`;

const hexToRgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const MESH_PALETTES = {
  /** dark: mostly ink, with marigold light leaking through */
  night: ['#15162E', '#26284A', '#E0A020', '#F6F2EA'],
  /** light: mostly paper, with marigold warmth */
  day: ['#F6F2EA', '#FBE09A', '#F2B53C', '#15162E'],
} as const;

export interface GradientMeshProps {
  palette?: keyof typeof MESH_PALETTES;
  /** Animation speed multiplier. */
  speed?: number;
  className?: string;
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[gradient-mesh] shader failed', gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

export function GradientMesh({ palette = 'night', speed = 1, className }: GradientMeshProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = MESH_PALETTES[palette];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl || gl.isContextLost()) return; // the CSS gradient fallback stays visible

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return;
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    // one triangle that covers the whole screen
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uResolution = u('uResolution');
    const uTime = u('uTime');
    const uPointer = u('uPointer');
    (['uColorA', 'uColorB', 'uColorC', 'uColorD'] as const).forEach((name, i) =>
      gl.uniform3fv(u(name), hexToRgb(colors[i]!)),
    );

    const pointer = { x: 0.6, y: 0.6, tx: 0.6, ty: 0.6 };
    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = (event.clientX - rect.left) / rect.width;
      pointer.ty = 1 - (event.clientY - rect.top) / rect.height;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const resize = () => {
      // Half resolution: the mesh is soft anyway, and this keeps phones cool.
      const scale = Math.min(window.devicePixelRatio, 2) * 0.5;
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let visible = true;
    const start = performance.now();

    const draw = (now: number) => {
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      gl.uniform1f(uTime, ((now - start) / 1000) * speed + 12);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduceMotion && visible) frame = requestAnimationFrame(draw);
    };

    // stop drawing while scrolled off screen
    const io = new IntersectionObserver(([entry]) => {
      const wasVisible = visible;
      visible = entry?.isIntersecting ?? true;
      if (visible && !wasVisible && !reduceMotion) frame = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    frame = requestAnimationFrame(draw);
    canvas.dataset.ready = 'true';

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      // Free GPU objects, but keep the context: the same canvas may be set up again
      // (React runs effects twice in dev), and a lost context can't be reused.
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [colors, speed]);

  return (
    <div
      aria-hidden
      className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{
        background: `radial-gradient(80% 60% at 70% 30%, ${colors[2]}55, transparent 60%), radial-gradient(60% 60% at 20% 80%, ${colors[1]}, transparent 70%), ${colors[0]}`,
      }}
    >
      <canvas
        ref={canvasRef}
        className="size-full opacity-0 transition-opacity duration-700 data-[ready=true]:opacity-100"
      />
    </div>
  );
}
