import type { Lang } from './content/live.ts';

/** What the visitor is looking at. One object, changed only by the router and the controls. */
export const site = {
  tongue: 'en' as Lang,
  page: '',
  /** The section whose turn it is, and how far through it we are, 0 to 1. */
  scene: 'top',
  root: document.body as HTMLElement,
  calm: matchMedia('(prefers-reduced-motion)').matches,
  phone: false,
  /** Copies of the file the price page is asking for. */
  cities: 1,
  /** Set while the city is in the visitor's hands. */
  hand: null as null | { x: number; z: number; dist: number; yaw: number },
  /** The byte the source panel is open on, or -1. */
  chosen: -1,
  /** The menu is open, and the city is seen as its own plan. */
  sheet: false,
  /** Something covers the whole city: it is not drawn. */
  still: false,
};
/** Most of the forks in the code are about the language. */
export const ru = () => site.tongue === 'ru';
/** What every address of the language that is on begins with. */
export const base = () => (ru() ? '#/ru/' : '#/');
/** Asks the loop for a frame. Filled in by main. */
export const loop = {
  wake: () => {},
  /** Short movements of the page. They share the city's one frame, and return true to go on. */
  acts: new Set<(now: number) => boolean>(),
};
/** An error in one place is reported there, and everything around it goes on. */
export const safe =
  <A extends unknown[]>(f: (...a: A) => unknown, tell: (e: unknown) => void) =>
  (...a: A): void => {
    try {
      f(...a);
    } catch (e) {
      tell(e);
    }
  };
/** Runs `step` from 0 to 1 over so many milliseconds. */
export function play(ms: number, step: (t: number) => void): void {
  let from = 0;
  const act = (now: number) => {
    from ||= now;
    const t = Math.min(1, (now - from) / ms);
    step(t);
    return t < 1;
  };
  loop.acts.add(act);
  loop.wake();
}
