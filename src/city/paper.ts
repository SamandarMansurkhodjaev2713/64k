import { cam, ray, type Pose } from './camera.ts';
import type { Renderer } from './gl.ts';
import { plots } from './life.ts';
import { TALL } from './map.ts';
import { PRINTED, walk } from './walk.ts';

/** Milliseconds of one frame that the drawing may take, so the page itself stays quick. */
const SLICE = 14;

function bayer(x: number, y: number): number {
  let v = 0;
  for (let i = 0; i < 3; i++) v = (v << 2) | ((((x ^ y) >> i) & 1) << 1) | ((y >> i) & 1);
  return (v + 0.5) / 64;
}

/** Tone of one point of the picture: the shader's rules, without its finest details. */
function tone(x: number, y: number): number {
  const s = cam.sun;
  const d = ray(x, y);
  const { t, side, at } = walk(cam.eye, d, 220);
  let turned = (cam.pose?.night ?? 0) > 0.5;
  let k: number;
  if (side < 0) {
    // The disc stays round under a wide lens, as in the shader.
    const p = cam.pose as Pose;
    const on = (a: number[]) => s[0] * a[0] + s[1] * a[1] + s[2] * a[2];
    const z = on(cam.fwd) / p.lens;
    const far = z > 0 ? Math.hypot(x - p.sx - on(cam.right) / z, y - p.sy - on(cam.up) / z) : 9;
    k = far < 0.125 ? 0 : 1 - 0.2 * Math.exp(-d[1] * 16);
  } else {
    const n = [0, side < 2 ? 1 : 0, 0];
    if (side === 2) n[0] = -Math.sign(d[0]);
    if (side === 3) n[2] = -Math.sign(d[2]);
    const q = [0, 1, 2].map((i) => cam.eye[i] + d[i] * t + n[i] * 0.004);
    let lit = Math.max(0, n[0] * s[0] + n[1] * s[1] + n[2] * s[2]);
    if (lit && walk(q as [number, number, number], s, 80).side >= 0) lit = 0;
    k = side === 1 ? (lit ? 1 : 0.66) : side ? (lit ? 0.28 + lit / 2 : 0.03) : lit ? 0.9 : 0.04;
    if (at >= 0) {
      const [h, light, bits, part] = plots.subarray(at * 4, at * 4 + 4);
      if ((PRINTED >> (part & 127)) & 1) turned = !turned;
      if (side === 1 && light > 25) k = 0;
      if (side > 1 && t < 70) {
        const up = (q[1] / ((h / 255) * TALL)) * 8;
        const along = q[side === 2 ? 2 : 0] % 1;
        if (light > 25) k = 1;
        if (Math.abs((up % 1) - 0.5) < 0.27 && Math.abs(along - 0.5) < 0.2)
          k = (bits >> Math.min(7, up)) & 1 ? (k > 0.3 ? 0 : 1) : k > 0.3 ? k * 0.7 : 0.12;
      }
    }
  }
  return turned ? 1 - k : k;
}

/**
 * The same city without a graphics card. A coarse sketch appears at once, then the processor
 * walks the same rays one by one and prints the full picture over it, line by line.
 */
export function paper(canvas: HTMLCanvasElement): Renderer | null {
  const c = canvas.getContext('2d');
  if (!c) return null;
  let key = '';
  let row = 0;

  function print(from: number, to: number, step: number): void {
    const { width: w, height: h } = canvas;
    const im = (c as CanvasRenderingContext2D).createImageData(w, to - from);
    const px = new Uint32Array(im.data.buffer);
    for (let y = from; y < to; y += step)
      for (let x = 0; x < w; x += step) {
        const k = tone((x * 2 + step - w) / h, 1 - (y * 2 + step) / h);
        for (let j = y; j < Math.min(to, y + step); j++)
          for (let i = x; i < Math.min(w, x + step); i++)
            px[(j - from) * w + i] = k > bayer(i, j) ? 0xffffffff : 0xff000000;
      }
    c?.putImageData(im, 0, from);
  }

  return {
    draw(_time, _land, changed) {
      const now = JSON.stringify([cam.eye, cam.fwd, cam.sun, canvas.width]);
      if (changed || now !== key) {
        key = now;
        row = 0;
        print(0, canvas.height, 8);
        return true;
      }
      const t = performance.now();
      while (row < canvas.height && performance.now() - t < SLICE) print(row, ++row, 1);
      return row < canvas.height;
    },
  };
}
