import { B, file, find, hex } from '../city/bytes.ts';
import { ran } from '../city/life.ts';
import { live } from '../content/live.ts';
import { loop, play, site } from '../state.ts';
import { between } from './bits.ts';
import { $, $$, all, here, land, make, on } from './dom.ts';
import { pen, plan, trace } from './pen.ts';

const box = make('dialog', 'n');
let lines: Animation[] = [];
let goal: string | null = null;

const expand = (yes: boolean) => (here('.menu').ariaExpanded = String((site.menu = yes)));

/** The dump folds back line by line from wherever it is, and the camera comes down again. */
async function close(to?: string | null): Promise<void> {
  goal = to ?? goal;
  if (!site.menu) return;
  expand(false);
  site.still = false;
  loop.wake();
  for (const a of lines) {
    a.updatePlaybackRate(1.7);
    a.reverse();
  }
  await Promise.all(lines.map((a) => a.finished));
  box.close();
  // Safari does not focus a button when it is clicked, so the dialog has nothing to give back.
  if (goal) location.hash = goal;
  else land(here('.menu'));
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
  const chapters = all('main:not([data-p="404"]) section')
    .filter((s) => !/house|street|centre|plan|byte|legend/.test(s.id))
    .map((s) => {
      const h = $('h1,h2', s);
      const tag = file.text.indexOf('<h', file.text.indexOf(`id=${s.id} `));
      return {
        id: s.id,
        h: $('.v', h).textContent,
        name: here(`nav a[href='#${s.id}']`)?.textContent,
        rows: plan(h, two ? '|' : ''),
        at: find('<h', tag)?.[0] ?? 0,
      };
    });
  const n = innerWidth > 1340 ? 32 : 16;
  const rows = Math.max(
    1,
    Math.floor(((innerHeight - 180) / chapters.length - (two ? 85 : 54)) / 24),
  );
  // All headlines share one scale, set by the longest of them.
  const widest = Math.max(...chapters.map((c) => trace(c.rows).width));
  box.lang = site.lang;
  box.ariaLabel = here('.menu').textContent;
  box.innerHTML = `<div class=dump style=--x:${widest};--h:${two ? 0.4 : 0.78}vh><p><button>${t.close}</button></p>${chapters
    .map(
      (c) =>
        `<a class=big data-h="${c.rows}" href="#${c.id}"${c.id.endsWith('/' + site.scene) || (site.scene === 'top' && /^\/(ru\/)?$/.test(c.id)) ? ' aria-current=true' : ''}><span>${hex(c.at)}</span><span>${c.name ? `<b>${c.name}</b>` : ''}<span class=v>${c.h}</span>${pen(c.rows, 1.4)}</span></a>` +
        Array.from({ length: Math.min(rows, 5) }, (_, i) => row(c.at + i * n, base, n)).join(''),
    )
    .join('')}<i></i></div>`;
  if (!box.isConnected) document.body.append(box);
  box.showModal();
  expand(true);
  goal = null;
  // A line hangs on the one above it, like a sheet folded along every line, and falls open.
  lines = site.calm
    ? []
    : $$('.dump > *', box).map((e, i) =>
        e.animate(
          { transform: ['perspective(900px) rotateX(-90deg)', 'perspective(900px) rotateX(0)'] },
          { duration: 340, delay: i * 9, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' },
        ),
      );
  loop.wake();
  // Once the sheet covers the city there is nothing to draw behind it.
  void Promise.all(lines.map((a) => a.finished)).then(() => (site.still = site.menu));
  if (site.calm) return;
  for (const e of $$('.big', box)) {
    const o = parseInt(e.textContent, 16);
    const to = e.dataset.h ?? '';
    const cells = [...B.subarray(o, o + to.length)].map((b) => b.toString(16)).join('');
    const read = () =>
      play(420, (t) => $('path', e).setAttribute('d', trace(between(cells, to, t)).d));
    on(e, 'pointerenter', read);
    on(e, 'focus', read);
  }
}
