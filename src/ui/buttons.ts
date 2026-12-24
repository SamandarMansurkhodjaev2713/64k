import { B, element, encode } from '../city/bytes.ts';
import { clamp } from '../city/camera.ts';
import { point, ran, rebuild } from '../city/life.ts';
import { live } from '../content/live.ts';
import { loop, play, site } from '../state.ts';
import { $, $$, on, mute } from './dom.ts';

/**
 * Skyline of every fourth byte of a run: houses wide enough to be seen as houses. A name begins
 * at zero and is shown whole, or its Cyrillic letters would be nothing but their first halves.
 */
function skyline(a: number, b: number, from: Uint8Array, t = 1): string {
  ran(skyline);
  const n = (b - a) >> 2;
  let d = 'M0 32';
  for (let i = 0; i < n; i++) {
    const k = t < 0.24 ? 1 - t / 0.24 : clamp(((t - 0.24) / 0.76) * 1.7 - (i / n) * 0.7);
    d += `V${(32 - (from[(a + i * (a ? 4 : 1)) % from.length] / 255) * 30 * k).toFixed(1)}H${i + 1}`;
  }
  return d + 'V32Z';
}

const own = (b: Element) => element(`data-b=${(b as HTMLElement).dataset.b}`);

/**
 * Whose bytes a button wears: its own, but the one that builds a house wears those of the name,
 * from the first letter on.
 */
function wear(b: Element, r: [number, number]): [number, number, Uint8Array] {
  const input = $<HTMLInputElement>('input', b.parentElement as Element);
  const v = encode(input ? input.value : '');
  return v.length && !b.matches('.q') ? [0, r[1] - r[0], v] : [...r, B];
}
/** Draws a button again after a letter has been typed. */
export function redress(b: Element): void {
  const r = own(b) as [number, number];
  const look = wear(b, r);
  $('path', b).setAttribute('d', skyline(...look));
  $('small', b).textContent = (look[2] === B ? r[1] - r[0] : look[2].length) + live[site.lang].b;
}

/** Gives every button the skyline and the weight of its own bytes. */
export function dress(root: ParentNode): void {
  for (const b of $$('[data-b]', root)) {
    const r = own(b);
    if (!r || b.querySelector('svg')) continue;
    const n = r[1] - r[0];
    b.insertAdjacentHTML(
      'beforeend',
      `<small></small><svg class=sky aria-hidden=true preserveAspectRatio=none viewBox="0 0 ${n >> 2} 32"><path/></svg>`,
    );
    redress(b);
    const glow = (to: number[]) => () => {
      point(...to);
      loop.wake();
    };
    for (const k of ['pointerenter', 'focus'] as const) on(b, k, glow(r));
    for (const k of ['pointerleave', 'blur'] as const) on(b, k, glow([]));
    on(b, 'click', (e) => {
      const to = b.getAttribute('href');
      if (site.calm) return;
      raze(b, r);
      // A hand sees the houses fall before the page changes. A key press goes at once.
      if (!to || !e.detail || e.metaKey || e.ctrlKey || e.shiftKey) return;
      mute(e);
      setTimeout(() => (location.hash = to), 230);
    });
  }
}

/** The press: the button's own houses come down, here and in the city, and go up again. */
export function raze(b: Element, r = own(b) as [number, number]): void {
  rebuild(...r);
  const path = b.querySelector('path') as SVGPathElement;
  const look = wear(b, r);
  play(680, (t) => path.setAttribute('d', skyline(...look, t)));
}
