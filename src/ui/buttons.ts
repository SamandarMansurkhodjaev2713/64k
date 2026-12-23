import { B, element } from '../city/bytes.ts';
import { life, ran, rebuild } from '../city/life.ts';
import { live } from '../content/live.ts';
import { loop, site } from '../state.ts';
import { $$, on } from './dom.ts';

/** Skyline of a run of bytes. `down` flattens it from the left, as the city does. */
function skyline(a: number, b: number, t = 1): string {
  ran(skyline);
  const n = b - a;
  let d = 'M0 32';
  for (let i = 0; i < n; i++) {
    const k =
      t < 0.24 ? 1 - t / 0.24 : Math.min(1, Math.max(0, ((t - 0.24) / 0.76) * 1.7 - (i / n) * 0.7));
    d += `V${(32 - (B[a + i] / 255) * 30 * k).toFixed(1)}H${i + 1}`;
  }
  return d + 'V32Z';
}

export const own = (b: Element) => element(`data-b=${(b as HTMLElement).dataset.b}`);

/** Gives every button the skyline and the weight of its own bytes. */
export function dress(root: ParentNode): void {
  for (const b of $$('[data-b]', root)) {
    const r = own(b);
    if (!r || b.querySelector('svg')) continue;
    const n = r[1] - r[0];
    b.insertAdjacentHTML(
      'beforeend',
      `<small>${n}${live[site.lang].b}</small><svg class=sky aria-hidden=true preserveAspectRatio=none viewBox="0 0 ${n} 32"><path d="${skyline(...r)}"/></svg>`,
    );
    const glow = (to: [number, number]) => () => {
      life.hot = to;
      loop.wake();
    };
    for (const k of ['pointerenter', 'focus'] as const) on(b, k, glow(r));
    for (const k of ['pointerleave', 'blur'] as const) on(b, k, glow([-1, -1]));
    on(b, 'click', (e) => {
      const to = b.getAttribute('href');
      if (site.calm) return;
      raze(b, r);
      // A hand sees the houses fall before the page changes. A key press goes at once.
      if (!to || !e.detail || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      setTimeout(() => (location.hash = to), 230);
    });
  }
}

/** The press: the button's own houses come down, here and in the city, and go up again. */
function raze(b: Element, r: [number, number]): void {
  rebuild(...r);
  loop.wake();
  const path = b.querySelector('path') as SVGPathElement;
  const t0 = performance.now();
  const id = setInterval(() => {
    const t = Math.min(1, (performance.now() - t0) / 680);
    path.setAttribute('d', skyline(r[0], r[1], t));
    if (t === 1) clearInterval(id);
  }, 33);
}
