import { cam } from './camera.ts';
import { plots, ran, roofs } from './life.ts';
import { BLOCK, TALL } from './map.ts';

/** The free strip around every house. */
const GAP = 0.13;

/**
 * The shader's walk over the grid, on the processor, for pointing. It returns the index in the
 * plot map of the first house or plot under a direction of the screen, or -1.
 */
export function pick(d: readonly number[]): number {
  ran(pick);
  const p = cam.eye;
  let t = p[1] > TALL && d[1] < 0 ? (TALL - p[1]) / d[1] : 0;
  /** How far it is to the end of the square that a point is in. */
  const exit = (x: number, z: number, s: number) =>
    Math.min(
      ((Math.floor(x / s) + +(d[0] > 0)) * s - x) / (d[0] || 1e-9),
      ((Math.floor(z / s) + +(d[2] > 0)) * s - z) / (d[2] || 1e-9),
    );
  for (let i = 0; i < 420; i++) {
    const [x, y, z] = p.map((v, k) => v + d[k] * t);
    if (y > TALL && d[1] >= 0) break;
    const bx = Math.floor(x / BLOCK);
    const bz = Math.floor(z / BLOCK);
    const inside = bx >= 0 && bz >= 0 && bx < 16 && bz < 16;
    const top = inside ? (roofs[(bz * 16 + bx) * 2] / 255) * TALL : 0;
    let s = exit(x, z, BLOCK) + 0.002;
    if (y > top && y + d[1] * s > top) {
      t += s;
      continue;
    }
    if (!inside) break;
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    const kx = cx - bx * BLOCK;
    const kz = cz - bz * BLOCK;
    const at = Math.max(kx, kz) > 15 ? -1 : (bz * 16 + kz) * 256 + bx * 16 + kx;
    const h = at < 0 ? 0 : (plots[at * 4] / 255) * TALL;
    if (h > 0) {
      const g = plots[at * 4 + 3] & 128 ? 0 : GAP;
      const lo = [cx + g, 0, cz + g];
      const hi = [cx + 1 - g, h, cz + 1 - g];
      let near = -1e9;
      let far = 1e9;
      for (let k = 0; k < 3; k++) {
        const a = (lo[k] - p[k]) / (d[k] || 1e-9);
        const b = (hi[k] - p[k]) / (d[k] || 1e-9);
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      }
      if (far > near && near > 0.001) return at;
    }
    s = exit(x, z, 1) + 0.0006;
    if (y + d[1] * s <= 0) return at;
    t += s;
  }
  return -1;
}
