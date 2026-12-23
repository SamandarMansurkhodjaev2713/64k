import { B, file, find, hex } from '../city/bytes.ts';
import { ran } from '../city/life.ts';
import { live } from '../content/live.ts';
import { site } from '../state.ts';
import { $, $$ } from './dom.ts';
import { pen, plan } from './pen.ts';

const box = document.createElement('dialog');
box.addEventListener('click', (e) => {
  if ((e.target as Element).closest('a,button')) box.close();
});

/** One street, or two on a wide screen, as a line of a hex dump. */
function row(o: number, base: string, n: number): string {
  const cells = [...B.subarray(o, o + n)];
  const code = cells.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  const text = cells.map((b) => (b > 32 && b < 127 ? String.fromCharCode(b) : '·')).join('');
  return `<a tabindex=-1 href="${base}${hex(o)}"><span>${hex(o)}</span><span>${code}</span><span>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</span></a>`;
}

/** The menu is the file itself: a dump that opens at the address of every chapter's headline. */
export function menu(): void {
  ran(menu);
  const t = live[site.lang];
  const base = site.lang === 'ru' ? '#/ru/' : '#/';
  const chapters = $$('main:not([data-p="404"]) section', site.root)
    .filter((s) => !/house|street|centre|plan|byte|legend/.test(s.id))
    .map((s) => {
      const h = $('h1,h2', s);
      const tag = file.text.indexOf('<h', file.text.indexOf(`id="${s.id}"`));
      return {
        id: s.id,
        h: $('.v', h).textContent,
        plan: plan(h, site.phone ? '|' : ''),
        at: find('<h', tag)?.[0] ?? 0,
      };
    });
  const n = innerWidth > 1340 ? 32 : 16;
  const lines = Math.max(1, Math.floor(((innerHeight - 50) / chapters.length - 54) / 22));
  box.className = 'n';
  box.lang = site.lang;
  box.ariaLabel = $('.menu', site.root).textContent;
  box.innerHTML = `<div class=dump><button>${t.close}</button>${chapters
    .map(
      (c) =>
        `<a class=big href="#${c.id}"><span>${hex(c.at)}</span><span><span class=v>${c.h}</span>${pen(c.plan, 1.4)}</span></a>` +
        Array.from({ length: Math.min(lines, 5) }, (_, i) => row(c.at + i * n, base, n)).join(''),
    )
    .join('')}</div>`;
  if (!box.isConnected) document.body.append(box);
  box.showModal();
}
