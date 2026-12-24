import { site } from '../state.ts';

export const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) =>
  root.querySelector(q) as T;
export const $$ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(q),
];

/** The same inside the language that is on now. */
export const here = <T extends Element = HTMLElement>(q: string) => $<T>(q, site.root);
export const all = <T extends Element = HTMLElement>(q: string) => $$<T>(q, site.root);
/**
 * The way to every address. A link left to the browser would first throw the page to the section
 * and only then tell us about it.
 */
export function go(to: string): void {
  history.pushState(null, '', to);
  dispatchEvent(new Event('popstate'));
}
/** Moves the focus and leaves the page where it is. */
export const land = (e: HTMLElement | null) => (landed = e)?.focus({ preventScroll: true });
/** The same for a place that takes no focus by itself: a headline, a page. */
export function stand(e: HTMLElement): void {
  e.tabIndex = -1;
  land(e);
}
/** The last place it was sent to. Behind an open menu it has to be sent again. */
export let landed: HTMLElement | null;

export const html = document.documentElement;
export const PRESS = 'pointerdown';
/** A pointer comes over something, or the keyboard does. */
export const OVER: ('pointerenter' | 'focus')[] = ['pointerenter', 'focus'];
/** A mood of the whole page: a class on its root. */
export const mood = (name: string, yes: boolean) => html.classList.toggle(name, yes);
/** The browser's own answer to an event is not wanted. */
export const mute = (e: Event) => e.preventDefault();
/** A click that wants a new tab or window is left to the browser. */
export const aside = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey;
/** A new element with a class. `put` adds it to the page at once. */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, name = '') {
  const e = document.createElement(tag);
  e.className = name;
  return e;
}

export const put = <T extends HTMLElement>(e: T): T => {
  document.body.append(e);
  return e;
};

type Events = WindowEventMap &
  DocumentEventMap &
  HTMLElementEventMap & {
    webglcontextlost: Event;
    webglcontextrestored: Event;
  };
export const on = <K extends keyof Events>(
  t: EventTarget,
  kind: K | K[],
  f: (e: Events[K]) => void,
  how?: AddEventListenerOptions,
) => [kind].flat().forEach((k) => t.addEventListener(k as string, f as EventListener, how));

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
