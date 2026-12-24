import { ran } from './life.ts';

/**
 * A view of the city. The camera orbits a point on the ground, and the lens can be shifted
 * (sx, sy) so that the subject stands beside the text and not under it.
 */
export interface Pose {
  x: number;
  y: number;
  z: number;
  dist: number;
  yaw: number;
  pitch: number;
  lens: number;
  roll: number;
  sx: number;
  sy: number;
  /** How many copies of this file stand side by side. */
  cities: number;
  /** 0 is ink on paper, 1 is paper on ink. */
  night: number;
  /** Where the sun hangs when nobody is pointing at it, in screen halves. */
  u: number;
  v: number;
}

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function blend(a: Pose, b: Pose, t: number, hop = 0): Pose {
  const p = { ...a };
  for (const k of Object.keys(a) as (keyof Pose)[]) p[k] = mix(a[k], b[k], t);
  // Distance is felt as a ratio, so it is mixed as one.
  p.dist = a.dist * (b.dist / a.dist) ** t;
  p.y += hop * Math.sin(Math.PI * t) ** 2;
  // On the way the eyes stay on the houses, or half of a flight would be empty sky.
  if (hop) p.pitch = mix(a.pitch, b.pitch, b.pitch > a.pitch ? t ** 4 : 1 - (1 - t) ** 4);
  return p;
}

type V3 = [number, number, number];

export const cam = {
  pose: null as Pose | null,
  bank: 0,
  eye: [0, 9, 0] as V3,
  right: [1, 0, 0] as V3,
  up: [0, 1, 0] as V3,
  fwd: [0, 0, 1] as V3,
  sun: [0.3, 0.5, 0.8] as V3,
};

/** Banked turn: the lean that lets a plane follow this turn at this speed. */
const GRAVITY = 90;

export function steer(p: Pose, dt: number, calm: boolean): void {
  ran(steer);
  const old = cam.pose ?? p;
  const eye: V3 = [
    p.x - Math.sin(p.yaw) * Math.cos(p.pitch) * p.dist,
    Math.max(0.2, p.y - Math.sin(p.pitch) * p.dist),
    p.z - Math.cos(p.yaw) * Math.cos(p.pitch) * p.dist,
  ];
  const s = dt / 1000 || 1;
  const speed = Math.hypot(eye[0] - cam.eye[0], eye[2] - cam.eye[2]) / s;
  const lean = calm ? 0 : Math.atan((((p.yaw - old.yaw) / s) * speed) / (GRAVITY + p.dist));
  cam.bank = mix(clamp(lean, -0.55, 0.55), cam.bank, Math.exp(-dt / 260));
  if (Math.abs(cam.bank) < 0.001) cam.bank = 0;
  cam.pose = p;
  cam.eye = eye;
  const [sy, cy] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const [sp, cp] = [Math.sin(p.pitch), Math.cos(p.pitch)];
  const r = p.roll - cam.bank;
  const [sr, cr] = [Math.sin(r), Math.cos(r)];
  const right: V3 = [cy, 0, -sy];
  const up: V3 = [-sy * sp, cp, -cy * sp];
  cam.fwd = [sy * cp, sp, cy * cp];
  cam.right = right.map((v, i) => v * cr + up[i] * sr) as V3;
  cam.up = right.map((v, i) => up[i] * cr - v * sr) as V3;
}

/** Direction through a point of the screen. x and y run from -1 to 1 along the height. */
export function ray(x: number, y: number): V3 {
  const p = cam.pose as Pose;
  const d = cam.fwd.map((f, i) => f * p.lens + cam.right[i] * (x - p.sx) + cam.up[i] * (y - p.sy));
  const l = Math.hypot(...d);
  return d.map((v) => v / l) as V3;
}

/**
 * The sun sits behind the pointer. When the pointer is over the ground the sun keeps its
 * bearing and climbs, so shadows always fall from the hand towards the viewer.
 */
export function aimSun(x: number, y: number, k: number): number {
  const [dx, dy, dz] = ray(x, y);
  const h = dy > 0.07 ? dy : 0.07 + (0.07 - dy) * 0.5;
  const l = Math.hypot(dx, h, dz);
  const to = [dx / l, h / l, dz / l];
  let far = 0;
  cam.sun = cam.sun.map((v, i) => {
    far = Math.max(far, Math.abs(to[i] - v));
    return mix(v, to[i], k);
  }) as V3;
  return far;
}

/** World point to CSS pixels, or null behind the camera. */
export function project(x: number, y: number, z: number, w: number, h: number) {
  const p = cam.pose as Pose;
  const v = [x - cam.eye[0], y - cam.eye[1], z - cam.eye[2]];
  const dot = (a: V3) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
  const depth = dot(cam.fwd);
  if (depth < 0.05) return null;
  const X = (dot(cam.right) / depth) * p.lens + p.sx;
  const Y = (dot(cam.up) / depth) * p.lens + p.sy;
  return [w / 2 + (X * h) / 2, h / 2 - (Y * h) / 2, depth] as const;
}
