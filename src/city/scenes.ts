import { ru, site } from '../state.ts';
import { part } from './bytes.ts';
import { blend, clamp, type Pose } from './camera.ts';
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

/** The land at the end of the file, where the visitor's name becomes a house. */
export const home = () => place(LODGE + (life.lodge.bytes.length || 8) / 2);

/** In front of that house, near enough to read its windows. */
const near = (ph: boolean): Pose => ({
  ...base,
  ...at(home()),
  y: 4,
  // A long name needs a step back on a narrow screen.
  dist: ph ? 11 + life.lodge.bytes.length : 16,
  yaw: -0.9,
  pitch: -0.2,
  sy: ph ? 0.2 : 0,
  u: 0.7,
  v: 0.6,
});
/** All of the file in one picture, with that house in the corner nearest to the visitor. */
const whole = (ph: boolean): Pose => ({
  ...base,
  dist: ph ? 760 : 430,
  yaw: -0.9,
  pitch: -0.7,
  // Beside the slab, which comes back when the light has crossed the city. On a phone above it:
  // the slab is about 400 pixels high there, and the visitor's house must not end up behind it.
  sx: ph ? 0 : 0.85 * Math.min(1, innerWidth / innerHeight / 1.6),
  sy: ph ? 400 / innerHeight + 0.05 : 0,
  u: 0.9,
  v: 1.2,
});

/** Milliseconds of the visitor's event, and the moments in it. */
export const EVENT = { near: 1100, wave: 2500, away: 2300, end: 6600, last: 9600 };

/** The event: to the empty land, a look at the house going up, and away with the light. */
export function voyage(from: Pose, t: number): Pose {
  const a = near(site.phone);
  a.yaw += (t - EVENT.away) / 9000;
  if (t < EVENT.near) return blend(from, a, ease(t / EVENT.near), 18);
  const all = whole(site.phone);
  let b = blend(a, all, ease((t - EVENT.away) / (EVENT.end - EVENT.away)));
  // And on, until this file is one city of the thirty-seven that a usual page would fill.
  if (t > EVENT.end)
    b = blend(
      b,
      { ...all, ...views.many(1, site.phone), sx: all.sx, sy: all.sy },
      ease((t - EVENT.end) / (EVENT.last - EVENT.end - 300)),
    );
  // The night comes with the light. The camera arrives after it.
  return { ...b, night: +(t >= EVENT.last) };
}

/**
 * One view for every section. `w` is the way through the section, so a long one can be a flight.
 * The phone gets its own framing: the words have the lowest third, the subject has the rest.
 */
const views: Record<string, (w: number, ph: boolean) => Partial<Pose>> = {
  top: (w, ph) => ({
    x: 79,
    z: 74,
    yaw: 0.72 + w * 0.3,
    dist: ph ? 21 : 30,
    pitch: ph ? -0.42 : -0.34,
    lens: 1.35,
    // The house that is looked at stands in the part of the screen the words leave free.
    sx: ph ? 0 : 0.55,
    sy: ph ? 0.15 : -0.42,
    u: ph ? 0.4 : 0.7,
    v: ph ? 0.75 : 0.45,
  }),
  street: (w, ph) => {
    const { x, z } = over(ru() ? 'russian' : 'english');
    const b = clamp(Math.floor(x / BLOCK), 0, 14);
    // Slowly over the roofs at first, then faster and down, until the cars pass on both sides,
    // and up again: the way to the next section leads through the houses.
    const t = clamp((w - 0.16) / 0.64);
    return {
      // Over the middle of an avenue. A Russian letter is twice as high as an English one.
      x: b * BLOCK + 16.5,
      z: z - 16 + 60 * t * (0.3 + 0.7 * t),
      y: 1.2 + (ru() ? 11.2 : 5.4) * (1 - ease(t / 0.75)) + 12 * ease(w * 9 - 6.3),
      // The camera turns on the spot, or a hand could push it into a wall.
      dist: 0.5,
      yaw: 0,
      pitch: 0.26 * t - 0.2 - t * (1 - t),
      lens: (ph ? 1.15 : 1.4) - 0.3 * t,
      sx: ph ? 0 : 0.35,
      sy: ph ? 0.45 : 0.2,
      night: 1,
      u: 0.2,
      v: 0.75,
    };
  },
  plan: (w, ph) => ({
    ...at(middle(...block())),
    dist: ph ? 25 : 28,
    yaw: 0.3 + w * 0.4,
    pitch: -1.5,
    sx: ph ? 0 : -0.5,
    sy: ph ? 0.32 : -0.1,
    u: 0.8,
    v: 0.8,
  }),
  house: (w, ph) => {
    const [x, z] = place(Math.max(0, life.sel[0]));
    return {
      x: x + 0.5,
      z,
      y: 7,
      dist: ph ? 15 : 19,
      yaw: 0.55 + w * 0.5,
      pitch: -0.36,
      sx: ph ? 0 : 0.3,
      sy: 0.25,
      night: ru() ? 0 : 1,
      u: -0.6,
      v: 0.9,
    };
  },
  code: (w, ph) => ({
    ...at(middle(...busiest())),
    dist: ph ? 19 : 25,
    yaw: 2.3 + w * 0.5,
    pitch: -0.62,
    roll: 0.16,
    sx: ph ? 0 : -0.35,
    sy: ph ? 0.35 : 0.1,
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
      dist: ph ? 74 : 62,
      // Aslant, with the sun at the viewer's shoulder: head on, every wall would be in shadow.
      yaw: fromEdge(x, z) + 0.4 + w * 0.2,
      pitch: 0.066,
      lens: 2.2,
      sx: ph ? 0 : -0.45,
      sy: ph ? 0 : -0.3,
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
    sy: ph ? 0.5 : 0.1,
    night: 1,
    u: 0.9,
    v: 0.6,
  }),
  // From the end of the file the camera climbs until it sees all of it.
  file: (w, ph) => ({
    ...blend(near(ph), { ...whole(ph), ...(ph && { dist: 620, sy: 0.2 }) }, ease(w * 2.2 - 0.5)),
    night: 1,
  }),
  many: (w, ph) => {
    // And higher, until it sees the other thirty-six. The last half of the way they stand still.
    const k = Math.min(1, w * 2);
    return {
      x: 136 + 700 * k,
      z: 136 + 750 * k,
      dist: 430 * (ph ? 10 : 7) ** k,
      yaw: 1.7 * k - 0.9,
      pitch: -0.7 - k * 0.25,
      lens: 1.35,
      sx: ph ? 0 : -0.55 * k,
      sy: ph ? 0.35 : -0.05,
      cities: 37,
      u: -3,
      v: 0.5,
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
    dist: ph ? 34 : 46,
    yaw: -0.7 + w * 1.4,
    pitch: -0.3,
    sx: ph ? 0 : 0.35,
    sy: ph ? 0.55 : -0.2,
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
      dist: ph ? 24 : 27,
      yaw: 0.5,
      pitch: -0.75,
      sy: ph ? 0.4 : -0.3,
      night: 1,
      u: 0.9,
      v: 0.5,
    };
  },
};

const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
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
export const right = () => /plan|code|centre|many|byte/.test(site.scene);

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
