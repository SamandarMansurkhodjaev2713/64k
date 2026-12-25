import { clamp } from './camera.ts';
import { B, encode, file, find } from './bytes.ts';
import { byteAt, LODGE, MAX, SITE, spot } from './map.ts';

/** What the renderer sees. Four channels per plot: height, light, the byte itself, quarter. */
export const plots = new Uint8Array(MAX * 4);
/**
 * Two channels per block: its tallest roof, so a ray can cross a low block in one stride,
 * and its own number in the file, which is the order of construction.
 */
export const roofs = new Uint8Array(512);
/** Where a byte's block stands in `roofs`. */
function block(o: number): number {
  return (((spot[o] >> 12) << 4) | ((spot[o] >> 4) & 15)) * 2;
}
for (let o = 0; o < MAX; o += 256) roofs[block(o) + 1] = o >> 8;
/** Bytes of houses the visitor has opened. Their windows stay clear. */
export const mine = new Uint8Array(MAX);
/** Milliseconds of light left in the houses that the visitor has only passed by. */
const warm = new Float32Array(MAX);

const light = new Float32Array(MAX);

type Fn = (...args: never[]) => unknown;

export const life = {
  /** How far construction has gone, in bytes. It begins with a part of the city, not with none. */
  built: 75e3,
  /** Bytes under the pointer or under a focused button. */
  hot: [-1, -1] as [number, number],
  /** The chosen character and how far its building has risen. */
  sel: [-1, -1] as [number, number],
  rise: 0,
  /** The visitor's house on the vacant lot. */
  lodge: { at: MAX, bytes: [] as ArrayLike<number>, up: 0 },
  /** A quarter kept lit by the page that talks about it. */
  held: [-1, -1] as [number, number],
  dirty: true,
  /** Middle and reach of the light around the visitor's house, in world units. */
  lamp: [270, 0, 0.001],
  /** The light that runs from the visitor's new house: where from, and how far it has got. */
  wave: [0, 0, 0],
  /** Pixels in one dot of the print: 1 at rest, more while the camera flies. */
  haste: 1,
  /** The function that draws the picture. */
  brush: null as Fn | null,
};

/** Past this byte even the last one has landed and stood up. */
export const DONE = 2e5;

/** Runs of buildings that are coming down and going up again. */
const works: { a: number; b: number; t: number; rebuild: boolean }[] = [];

export const DOWN = 160;
export const UP = 520;

/** From `DOWN` on the houses only go up, for ground that was empty before. */
export function rebuild(a: number, b: number, t = 0): void {
  works.push({ a, b, t, rebuild: true });
}
/** Clears plots for good, until `restore`. */
export function clear(a: number, b: number): void {
  works.push({ a, b, t: 0, rebuild: false });
}
export function restore(): void {
  for (const w of works)
    if (!w.rebuild) {
      w.rebuild = true;
      w.t = DOWN;
    }
}

/** Points at some bytes. Nothing is redrawn while the hand stays on the same house. */
export function point(a = -1, b = a + 1): void {
  if (life.hot[0] === a) return;
  life.hot = a < 0 ? [-1, -1] : [a, b];
  life.dirty = true;
}

/** Functions that ran since the last frame. Their own source text is their address in the file. */
const running = new Map<Fn, { range: [number, number]; at: number }>();

export function ran(fn: Fn): void {
  if (!file.text) return;
  let r = running.get(fn);
  if (!r) {
    r = { range: find(fn.toString()) ?? [0, 0], at: 0 };
    running.set(fn, r);
  }
  const len = r.range[1] - r.range[0];
  // A reading head travels through the function, so its street lights up in order.
  for (let i = 0; i < 26 && len; i++) light[r.range[0] + ((r.at + i) % len)] = 1;
  if (len) r.at = (r.at + 7) % len;
}

/** The street of the function that draws the city: of all of them it never rests. */
export const busiest = () => running.get(life.brush as Fn)?.range ?? [0, 0];

/** Lights the houses around a byte. They go out one by one, each in its own time. */
export function touch(o: number, r: number): void {
  const [x, y] = [spot[o] & 255, spot[o] >> 8];
  for (let i = -r | 0; i <= r; i++)
    for (let j = -r | 0; j <= r; j++)
      if (i * i + j * j <= r * r && !((x + i) & -256) && !((y + j) & -256)) {
        const b = byteAt[((y + j) << 8) + x + i];
        warm[b] = Math.max(warm[b], 300 + ((b * 797) % 1900));
      }
}

export function shine(a: number, b: number, v = 1): void {
  for (let i = Math.max(0, a); i < b && i < MAX; i++) light[i] = Math.max(light[i], v);
  life.dirty = true;
}

export function settle(name: string): void {
  const bytes = encode(name).subarray(0, 32);
  life.lodge = { at: LODGE, bytes, up: 0 };
  life.dirty = true;
}

/** The last chosen house: it needs an address while it sinks back. */
let was: [number, number] = [0, 0];

/** Height of one plot in bytes, with everything that is happening to it. */
function height(o: number): number {
  const h = life.lodge;
  let v = B[o];
  if (o >= h.at && o < h.at + h.bytes.length)
    v = h.bytes[o - h.at] * ease(h.up * 1.6 - (o - h.at) / 48);
  for (const w of works)
    if (o >= w.a && o < w.b) {
      const k = (o - w.a) / (w.b - w.a);
      v *= Math.max(1 - w.t / DOWN, ease(((w.t - DOWN) / UP) * 1.7 - k * 0.7));
    }
  if (life.rise) {
    // The chosen house grows to full height, and its neighbours bow to let it be seen.
    const [i, j] = [spot[o], spot[was[0]]];
    if (o >= was[0] && o < was[1]) v += (255 - v) * life.rise;
    else if (Math.abs((i & 255) - (j & 255)) < 6 && Math.abs((i >> 8) - (j >> 8)) < 6)
      v *= 1 - 0.8 * life.rise;
  }
  return v;
}
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Moves the city on by dt milliseconds. Returns true while something is still moving. */
export function live(dt: number): boolean {
  const want = life.sel[0] < 0 ? 0 : 1;
  if (want) was = life.sel;
  const step = dt / 260;
  if (life.rise !== want) {
    life.rise = clamp(life.rise + (want ? step : -step));
    life.dirty = true;
  }
  if (life.lodge.up < 1 && life.lodge.bytes.length) {
    life.lodge.up = Math.min(1, life.lodge.up + dt / 1600);
    life.dirty = true;
  }
  for (let i = works.length - 1; i >= 0; i--) {
    const w = works[i];
    if (!w.rebuild && w.t >= DOWN) continue;
    w.t = Math.min(w.t + dt, w.rebuild ? DOWN + UP : DOWN);
    if (w.t >= DOWN + UP) works.splice(i, 1);
    life.dirty = true;
  }
  const moving = life.dirty;
  life.dirty = false;
  const fade = Math.exp(-dt / 420);
  if (moving) for (let i = 0; i < 512; i += 2) roofs[i] = 0;
  let q = 0;
  for (let o = 0; o < MAX; o++) {
    // Dark houses that stand still, and that is most of them, are left alone.
    if (!moving && !light[o] && !warm[o]) continue;
    const i = spot[o] * 4;
    light[o] = light[o] > 0.004 ? light[o] * fade : 0;
    const own = o >= life.lodge.at && o < life.lodge.at + life.lodge.bytes.length;
    const near = (o >= life.sel[0] && o < life.sel[1]) || (o >= life.hot[0] && o < life.hot[1]);
    warm[o] = Math.max(0, warm[o] - dt);
    const on = own || near || (o >= life.held[0] && o < life.held[1]);
    plots[i + 1] = on ? 255 : light[o] * 255;
    while (q < file.parts.length - 1 && o >= file.parts[q].b) q++;
    plots[i + 3] =
      q | (own || (mine[o] && o >= SITE) ? 128 : 0) | (near || mine[o] || warm[o] ? 64 : 0);
    if (!moving) continue;
    const v = height(o);
    plots[i] = v;
    plots[i + 2] = own ? life.lodge.bytes[o - life.lodge.at] : B[o];
    const b = block(o);
    if (v > roofs[b]) roofs[b] = v;
  }
  return moving;
}
