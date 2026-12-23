import { cam } from './camera.ts';
import { plots, ran, roofs } from './life.ts';
import { BLOCK, TALL } from './map.ts';

/** What a ray met. side: 0 ground, 1 roof, 2 and 3 walls, -1 sky. at: index in the plot map. */
export interface Hit {
  t: number;
  side: number;
  at: number;
}

const GAP = 0.13;
/** One bit per quarter, in file order: set means it is printed in reverse. The shader has the same number. */
export const PRINTED = 213;
type V3 = readonly [number, number, number];

/** The shader's walk over the grid, on the processor: for pointing, and for drawing without WebGL. */
export function walk(p: V3, d: V3, steps = 420): Hit {
  let t = p[1] > TALL && d[1] < 0 ? (TALL - p[1]) / d[1] : 0;
  const exit = (gx: number, gz: number, cx: number, cz: number, s: number) =>
    Math.min(
      ((cx + (d[0] > 0 ? 1 : 0)) * s - gx) / (d[0] || 1e-9),
      ((cz + (d[2] > 0 ? 1 : 0)) * s - gz) / (d[2] || 1e-9),
    );
  for (let i = 0; i < steps; i++) {
    const x = p[0] + d[0] * t;
    const y = p[1] + d[1] * t;
    const z = p[2] + d[2] * t;
    if (y > TALL && d[1] >= 0) break;
    const bx = Math.floor(x / BLOCK);
    const bz = Math.floor(z / BLOCK);
    const inside = bx >= 0 && bz >= 0 && bx < 16 && bz < 16;
    const top = inside ? (roofs[bz * 16 + bx] / 255) * TALL : 0;
    let s = exit(x, z, bx, bz, BLOCK) + 0.002;
    if (y > top && y + d[1] * s > top) {
      t += s;
      continue;
    }
    if (!inside) return { t: -p[1] / d[1], side: 0, at: -1 };
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    const kx = cx - bx * BLOCK;
    const kz = cz - bz * BLOCK;
    const at = kx === 16 || kz === 16 ? -1 : (bz * 16 + kz) * 256 + bx * 16 + kx;
    const h = at < 0 ? 0 : (plots[at * 4] / 255) * TALL;
    if (h > 0) {
      const g = plots[at * 4 + 3] & 128 ? 0 : GAP;
      const lo = [cx + g, 0, cz + g];
      const hi = [cx + 1 - g, h, cz + 1 - g];
      let near = -1e9;
      let far = 1e9;
      let side = 1;
      for (let k = 0; k < 3; k++) {
        const v = d[k] || 1e-9;
        const a = (lo[k] - p[k]) / v;
        const b = (hi[k] - p[k]) / v;
        if (Math.min(a, b) > near) {
          near = Math.min(a, b);
          side = k === 1 ? 1 : k ? 3 : 2;
        }
        far = Math.min(far, Math.max(a, b));
      }
      if (far > near && near > 0.001) return { t: near, side, at };
    }
    s = exit(x, z, cx, cz, 1) + 0.0006;
    if (y + d[1] * s <= 0) return { t: -p[1] / d[1], side: 0, at };
    t += s;
  }
  return { t: 1e4, side: -1, at: -1 };
}

/** Index in the plot map under a screen direction, or -1. */
export function pick(d: V3): number {
  ran(pick);
  return walk(cam.eye, d).at;
}
