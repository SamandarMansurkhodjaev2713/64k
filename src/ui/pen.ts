import { ran } from '../city/life.ts';
import { GLYPHS } from './glyphs.ts';

const LINE = 8.6;

/** The path of the site's own pen for some text, and its size. `|` starts a new row. */
export function trace(text: string) {
  ran(trace);
  let d = '';
  let width = 0;
  let y = 0;
  for (const row of text.toUpperCase().split('|')) {
    if (/[ЙЁ]/.test(row)) y += 2.8;
    let x = 0;
    for (const c of row.trim()) {
      const strokes = GLYPHS[c];
      if (!strokes) {
        x += 3;
        continue;
      }
      let m = 0;
      for (const s of strokes.split(' ')) {
        for (let i = 0; i < s.length; i += 2) {
          m = Math.max(m, +s[i]);
          d += `${i ? 'L' : 'M'}${x + +s[i]} ${(y + (+s[i + 1] > 7 ? 3.5 - +s[i + 1] * 0.7 : +s[i + 1])).toFixed(1)}`;
        }
        if (s.length === 2) d += 'l.01 0';
      }
      x += m + 2.3;
    }
    width = Math.max(width, x - 2.3);
    y += LINE;
    // Feet and commas need room of their own.
    if (/[,ДЦЩ]/.test(row)) y++;
  }
  return { d, width, height: y - LINE + 6 };
}

export function pen(text: string, weight = 1.55): string {
  const { d, width, height } = trace(text);
  const w = width + weight;
  const h = height + weight;
  const o = -weight / 2;
  return `<svg aria-hidden=true viewBox="${o} ${o} ${w.toFixed(2)} ${h.toFixed(2)}" style="--w:${w.toFixed(2)}"><path d="${d}" fill=none stroke=currentColor stroke-width=${weight} stroke-linecap=square stroke-miterlimit=3 /></svg>`;
}

/** The headline's own markup is the plan: <br> breaks a line. */
export const plan = (e: HTMLElement, br = '|') =>
  (e.dataset.pen ??= e.innerHTML.replaceAll('&nbsp;', ' ')).replaceAll('<br>', br);

/** Replaces the look of every headline, and leaves its text for screen readers. */
export function letter(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('h1,h2,.logo').forEach((e) => {
    const lines = plan(e);
    e.innerHTML = `<span class=v>${plan(e, '')}</span>${pen(lines)}`;
  });
}
