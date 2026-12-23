import type { Lang } from './content/live.ts';

/** What the visitor is looking at. One object, changed only by the router and the controls. */
export const site = {
  lang: 'en' as Lang,
  page: '',
  /** The section whose turn it is, and how far through it we are, 0 to 1. */
  scene: 'top',
  root: document.body as HTMLElement,
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  phone: false,
  /** Copies of the file the price page is asking for. */
  cities: 1,
  /** Set while the city is in the visitor's hands. */
  hand: null as null | { x: number; z: number; dist: number; yaw: number },
  /** The byte the source panel is open on, or -1. */
  byte: -1,
};
/** Asks the loop for a frame. Filled in by main. */
export const loop = { wake: () => {} };
