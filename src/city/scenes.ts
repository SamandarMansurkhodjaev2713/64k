import { ru, site } from '../state.ts';
import { part } from './bytes.ts';
import { clamp, type Pose } from './camera.ts';
import { busiest, life } from './life.ts';
import { LODGE, SITE, BLOCK, middle, place } from './map.ts';

const base: Pose = {
  x: 136,
  y: 0,
  z: 136,
  dist: 100,
  yaw: 0.8,
  pitch: -0.4,
  lens: 1.5,
  roll: 0,
  sx: 0,
  sy: 0,
  cities: 1,
  night: 0,
  u: 0.5,
  v: 0.4,
};

const at = ([x, z]: [number, number]) => ({ x, z });
const over = (name: string) => {
  const p = part(name);
  return at(middle(p.a, p.b));
};

/** Bearing that looks at a point from the nearest edge of the city. */
function fromEdge(x: number, z: number): number {
  const d = [x, 272 - x, z, 272 - z];
  return [Math.PI / 2, -Math.PI / 2, 0, Math.PI][d.indexOf(Math.min(...d))];
}

/** The block that the plan is about: 256 bytes out of the middle of the stylesheet. */
export function block(): [number, number] {
  const p = part('styles');
  const a = ((p.a + p.b) >> 1) & -256;
  return [a, a + 256];
}

/**
 * One view for every section. `w` is the way through the section, so a long one can be a flight.
 * The phone gets its own framing: the subject above or below the text, never beside it.
 */
const views: Record<string, (w: number, ph: boolean) => Partial<Pose>> = {
  top: (w, ph) => ({
    x: 79,
    z: 74,
    yaw: 0.72 + w * 0.3,
    dist: ph ? 26 : 30,
    pitch: -0.34,
    lens: ph ? 1.1 : 1.35,
    // The house that is looked at stands in the part of the screen the words leave free.
    sx: ph ? 0 : 0.55,
    sy: ph ? -0.7 : -0.42,
    // On a phone the words would cut the sun in two, so it stands outside.
    u: ph ? 2.5 : 0.7,
    v: 0.45,
  }),
  street: (w, ph) => {
    const { x, z } = over(ru() ? 'russian' : 'english');
    const b = clamp(Math.floor(x / BLOCK), 0, 14);
    return {
      // Over the middle of an avenue, among the roofs: a Russian letter is twice as high.
      x: b * BLOCK + 16.5,
      z: z + w * 9,
      y: ru() ? 8 : 3.5,
      dist: 14,
      yaw: 0,
      pitch: -0.2,
      lens: ph ? 1 : 1.4,
      sy: 0.36,
      night: 1,
      u: 0.2,
      v: 0.75,
    };
  },
  plan: (w, ph) => ({
    ...at(middle(...block())),
    dist: ph ? 34 : 28,
    yaw: 0.3 + w * 0.4,
    pitch: -1.5,
    sx: ph ? 0 : -0.5,
    sy: ph ? 0.45 : -0.1,
    u: 0.8,
    v: 0.8,
  }),
  house: (w, ph) => {
    const [x, z] = place(Math.max(0, life.sel[0]));
    return {
      x: x + 0.5,
      z,
      y: 7,
      dist: ph ? 18 : 19,
      yaw: 0.55 + w * 0.5,
      pitch: -0.36,
      sx: ph ? 0 : 0.3,
      sy: ph ? 0.32 : 0.25,
      night: ru() ? 0 : 1,
      u: -0.6,
      v: 0.9,
    };
  },
  code: (w, ph) => ({
    ...at(middle(...busiest())),
    dist: 27,
    yaw: 2.3 + w * 0.5,
    pitch: -0.62,
    roll: 0.16,
    sx: ph ? 0 : -0.35,
    sy: ph ? 0.4 : 0.1,
    night: 1,
    u: -0.9,
    v: 0.7,
  }),
  centre: (w, ph) => {
    const { x, z } = over('russian');
    return {
      x,
      z,
      y: 9,
      dist: ph ? 88 : 80,
      // Aslant, with the sun at the viewer's shoulder: head on, every wall would be in shadow.
      yaw: fromEdge(x, z) + 0.4 + w * 0.2,
      pitch: 0.066,
      lens: ph ? 1.7 : 2.2,
      sy: ph ? -0.5 : -0.45,
      u: -2.4,
      v: 0.9,
    };
  },
  receipt: (w, ph) => ({
    x: 7 * BLOCK + 16.5,
    z: 20 + w * 210,
    y: 0,
    dist: 17,
    yaw: 0,
    pitch: -0.38,
    lens: 1.1,
    sx: ph ? 0 : 0.5,
    sy: ph ? 0.4 : 0.1,
    night: 1,
    u: 0.9,
    v: 0.6,
  }),
  many: (w, ph) => ({
    // The camera climbs away from the first city until it sees the other thirty-six.
    x: 1500 * w * w,
    z: 1700 * w * w,
    dist: 60 * 250 ** w,
    yaw: 0.5 + w * 0.3,
    pitch: -0.2 - w * 0.7,
    lens: ph ? 1 : 1.3,
    sx: ph ? 0 : -0.55,
    sy: ph ? -0.4 : -0.1,
    cities: 37,
    u: -3,
    v: 0.5,
  }),
  lot: (w, ph) => {
    const h = life.lodge;
    const own = h.bytes.length;
    const [x, z] = place(LODGE + Math.min(own || 16, 16) / 2);
    return {
      x,
      z,
      y: own ? 4 : 1.5,
      // The visitor's house is seen from the pavement, the empty lot from a rooftop. A phone
      // stands in front of it and steps back until the whole name fits.
      dist: own ? (ph ? 12 + own : 17) : ph ? 32 : 27,
      yaw: w * 0.3 - 0.9,
      pitch: own ? -0.24 : -0.46,
      sx: ph ? 0 : 0.6,
      sy: ph ? (own ? 0.1 : 0.82) : 0,
      night: 1,
      u: 0.8,
      // High enough for the light to come over the roofs of the city and reach the ground.
      v: ph ? 2.7 : 1.9,
    };
  },
  pricing: (w, ph) => {
    const n = site.cities;
    const wide = 290 * Math.min(6, Math.ceil(n));
    const deep = 290 * Math.ceil(n / 6);
    return {
      x: wide / 2,
      z: deep / 2,
      dist: Math.max(wide, deep) * (ph ? 2.3 : 1.35),
      yaw: 0.35,
      pitch: -0.85,
      sx: ph ? 0 : 0.5,
      // On a phone the plan climbs above the sliders as the thumb reaches them.
      sy: ph ? -0.6 + w * 1.9 : 0,
      cities: Math.max(1, n),
      u: 0.9,
      v: 0.8,
    };
  },
  docs: (w, ph) => ({
    ...over('script'),
    dist: 46,
    yaw: -0.7 + w * 1.4,
    pitch: -0.3,
    sx: ph ? 0 : 0.35,
    sy: -0.2,
    night: 1,
    u: 0.8,
    v: 0.6,
  }),
  byte: (w, ph) => ({ ...views.plan(w, ph), ...over('english') }),
  legend: (w, ph) => views.receipt(w, ph),
  deploy: (w, ph) => {
    // A repository builds its house there.
    const [x, z] = place(SITE + 8);
    return {
      x,
      z,
      y: 4,
      dist: ph ? 44 : 25,
      yaw: w * 0.3 - 0.9,
      pitch: -0.26,
      sx: ph ? 0 : 0.6,
      sy: ph ? 0.7 : 0,
      night: 1,
      u: 0.6,
      v: 1.7,
    };
  },
  '404': (_w, ph) => {
    const [x, z] = place(0x194);
    return {
      x: x + 2,
      z,
      dist: ph ? 34 : 27,
      yaw: 0.5,
      pitch: -0.75,
      sy: ph ? -0.4 : -0.3,
      night: 1,
      u: 0.9,
      v: 0.5,
    };
  },
};

/** The way in: down an avenue between the first houses, with the bytes still falling. */
export const gate = (): Pose => ({
  ...view('top', 0),
  x: 50.9,
  y: 6,
  z: 40,
  dist: 46,
  yaw: 0,
  pitch: 0.1,
});

export function view(scene: string, w: number): Pose {
  const p = { ...base, ...views[scene](w, site.phone) };
  // A shift is counted in screen heights, so a narrow window would push the subject out of sight.
  p.sx *= Math.min(1, innerWidth / innerHeight / 1.5);
  return p;
}

/** Sections whose words stand on the right. */
export const right = () => /plan|code|many|byte/.test(site.scene);

/** A plain look down at the middle of the screen. */
const level = { y: 0, roll: 0, sx: 0, sy: 0, cities: 1 };

/** The view of one chosen byte, or of the city in the visitor's hands, laid over any section. */
export function closer(p: Pose): Pose {
  const h = site.hand;
  if (h) return { ...p, ...level, ...h, pitch: -0.62, lens: 1.4 };
  // Behind the menu the camera climbs until the streets lie like the lines of a dump.
  if (site.menu) return { ...p, ...level, dist: 90, yaw: 0, pitch: -1.55, lens: 1.5 };
  if (site.byte < 0) return p;
  const [x, z] = place(site.byte);
  return {
    ...p,
    x,
    z,
    y: 7,
    dist: 22,
    pitch: -0.42,
    lens: 1.5,
    roll: 0,
    // Beside the text, on whichever side of the screen is free.
    sx: site.phone ? 0 : right() ? -0.5 : 0.6,
    sy: site.phone ? 0.3 : 0.25,
    cities: 1,
  };
}
