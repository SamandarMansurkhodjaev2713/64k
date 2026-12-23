import { clamp } from './camera.ts';
import { B, encode, file, find } from './bytes.ts';
import { LODGE, MAX, spot } from './map.ts';

/** What the renderer sees. Four channels per plot: height, light, the byte itself, quarter. */
export const plots = new Uint8Array(MAX * 4);
/**
 * Two channels per block: its tallest roof, so a ray can cross a low block in one stride,
 * and its own number in the file, which is the order of construction.
 */
export const roofs = new Uint8Array(512);
for (let o = 0; o < MAX; o += 256) roofs[block(o) + 1] = o >> 8;
/** Bytes of houses the visitor has opened or built. Their windows stay lit. */
export const mine = new Uint8Array(MAX);

const light = new Float32Array(MAX);
/** Where a byte's block stands in `roofs`. */
function block(o: number): number {
  return (((spot[o] >> 12) << 4) | ((spot[o] >> 4) & 15)) * 2;
}

export const life = {
  /** How far construction has gone, in bytes. The shader drops them from here. */
  built: 0,
  /** Bytes under the pointer or under a focused button. */
  hot: [-1, -1] as [number, number],
  /** The chosen character and how far its building has risen. */
  sel: [-1, -1] as [number, number],
  rise: 0,
  /** The visitor's house on the vacant lot. */
  lodge: { at: MAX, bytes: new Uint8Array(0), up: 0 },
  /** A quarter kept lit by the page that talks about it. */
  held: [-1, -1] as [number, number],
  dirty: true,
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
  for (const w of works) if (!w.rebuild) Object.assign(w, { rebuild: true, t: DOWN });
}

/** Points at some bytes. Nothing is redrawn while the hand stays on the same house. */
export function point(a = -1, b = a + 1): void {
  if (life.hot[0] === a) return;
  life.hot = a < 0 ? [-1, -1] : [a, b];
  life.dirty = true;
}

/** Functions that ran since the last frame. Their own source text is their address in the file. */
type Fn = (...args: never[]) => unknown;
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

/** The street of the function that has been running longest: the one that draws the city. */
export const busiest = () => [...running.values()][0]?.range ?? [0, 0];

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
    if (!moving && !light[o]) continue;
    const i = spot[o] * 4;
    light[o] = light[o] > 0.004 ? light[o] * fade : 0;
    const own = o >= life.lodge.at && o < life.lodge.at + life.lodge.bytes.length;
    const near = (o >= life.sel[0] && o < life.sel[1]) || (o >= life.hot[0] && o < life.hot[1]);
    const on = own || near || (o >= life.held[0] && o < life.held[1]);
    plots[i + 1] = on ? 255 : light[o] * 255;
    if (!moving) continue;
    while (q < file.parts.length - 1 && o >= file.parts[q].b) q++;
    const v = height(o);
    plots[i] = v;
    plots[i + 2] = own ? life.lodge.bytes[o - life.lodge.at] : B[o];
    plots[i + 3] = q | (own ? 128 : 0) | (own || near || mine[o] ? 64 : 0);
    const b = block(o);
    if (v > roofs[b]) roofs[b] = v;
  }
  return moving;
}
