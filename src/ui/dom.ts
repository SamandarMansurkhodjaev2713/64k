import { site } from '../state.ts';

export const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) =>
  root.querySelector(q) as T;
export const $$ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(q),
];

/** The same inside the language that is on now. */
export const here = <T extends Element = HTMLElement>(q: string) => $<T>(q, site.root);
export const all = <T extends Element = HTMLElement>(q: string) => $$<T>(q, site.root);
/** Moves the focus and leaves the page where it is. */
export const land = (e: HTMLElement | null) => e?.focus({ preventScroll: true });

export const html = document.documentElement;
/** A mood of the whole page: a class on its root. */
export const mood = (name: string, yes: boolean) => html.classList.toggle(name, yes);
/** The browser's own answer to an event is not wanted. */
export const mute = (e: Event) => e.preventDefault();
/** A new element with a class. */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, name = '') {
  const e = document.createElement(tag);
  e.className = name;
  return e;
}

type Events = WindowEventMap & DocumentEventMap & HTMLElementEventMap;
export const on = <K extends keyof Events>(
  t: EventTarget,
  kind: K,
  f: (e: Events[K]) => void,
  how?: AddEventListenerOptions,
) => t.addEventListener(kind, f as EventListener, how);

/** Storage may be forbidden; the site then simply forgets. */
export const memory = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string): void {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* The house stands until the tab is closed. */
    }
  },
};
