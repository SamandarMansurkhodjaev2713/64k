import { B, file, find, hex } from '../city/bytes.ts';
import { ran } from '../city/life.ts';
import { live } from '../content/live.ts';
import { site } from '../state.ts';
import { $, $$, on } from './dom.ts';
import { pen, plan } from './pen.ts';

const box = document.createElement('dialog');
let lines: Animation[] = [];

/** The dump is taken back line by line, from the last address to the first. */
async function close(to?: string | null): Promise<void> {
  const back = lines;
  // Whoever cannot wait and asks again gets the page at once.
  lines = [];
  for (const a of back) {
    a.updatePlaybackRate(1.6);
    a.reverse();
  }
  await Promise.all(back.map((a) => a.finished));
  box.close();
  if (to) location.hash = to;
}
on(box, 'click', (e) => {
  const t = (e.target as Element).closest('a,button');
  if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  void close(t.getAttribute('href'));
});
on(box, 'cancel', (e) => {
  e.preventDefault();
  void close();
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
  /** A narrow page writes every headline in two lines. */
  const two = innerWidth < 1100;
  const base = site.lang === 'ru' ? '#/ru/' : '#/';
  const chapters = $$('main:not([data-p="404"]) section', site.root)
    .filter((s) => !/house|street|centre|plan|byte|legend/.test(s.id))
    .map((s) => {
      const h = $('h1,h2', s);
      const tag = file.text.indexOf('<h', file.text.indexOf(`id=${s.id} `));
      return {
        id: s.id,
        h: $('.v', h).textContent,
        name: $(`nav a[href='#${s.id}']`, site.root)?.textContent,
        ink: pen(plan(h, two ? '|' : ''), 1.4),
        at: find('<h', tag)?.[0] ?? 0,
      };
    });
  const n = innerWidth > 1340 ? 32 : 16;
  const rows = Math.max(
    1,
    Math.floor(((innerHeight - 180) / chapters.length - (two ? 85 : 54)) / 24),
  );
  // All headlines share one scale, set by the longest of them.
  const widest = Math.max(...chapters.map((c) => parseFloat(c.ink.split('--w:')[1])));
  box.className = 'n';
  box.lang = site.lang;
  box.ariaLabel = $('.menu', site.root).textContent;
  box.innerHTML = `<div class=dump style=--x:${widest};--h:${two ? 0.4 : 0.78}vh><button>${t.close}</button>${chapters
    .map(
      (c) =>
        `<a class=big href="#${c.id}"><span>${hex(c.at)}</span><span>${c.name ? `<b>${c.name}</b>` : ''}<span class=v>${c.h}</span>${c.ink}</span></a>` +
        Array.from({ length: Math.min(rows, 5) }, (_, i) => row(c.at + i * n, base, n)).join(''),
    )
    .join('')}</div>`;
  if (!box.isConnected) document.body.append(box);
  box.showModal();
  const how = { duration: 170, fill: 'backwards', easing: 'steps(16)' } as const;
  const all = site.calm ? [] : $$('a,button', box);
  // Sixteen bytes to a line, sixteen steps to print it, and each address waits for the last.
  lines = all.map((e, i) =>
    e.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0)'] }, { ...how, delay: i * 7 }),
  );
  if (lines[0])
    lines.push(
      box.animate({ clipPath: ['inset(0 0 100%)', 'inset(0)'] }, { duration: all.length * 7 + 60 }),
    );
}
