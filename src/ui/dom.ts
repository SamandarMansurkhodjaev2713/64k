export const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) =>
  root.querySelector(q) as T;
export const $$ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(q),
];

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
