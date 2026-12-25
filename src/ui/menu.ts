import { B, file, find, hex } from '../city/bytes.ts';
import { clamp } from '../city/camera.ts';
import { ran } from '../city/life.ts';
import { live } from '../content/live.ts';
import { base, loop, play, site } from '../state.ts';
import { between } from './bits.ts';
import {
  $,
  $$,
  all,
  aside,
  go,
  here,
  land,
  landed,
  make,
  mute,
  on,
  OVER,
  PRESS,
  put,
} from './dom.ts';
import { pen, plan, trace } from './pen.ts';
import { sing } from './sound.ts';

const box = put(make('dialog', 'n'));
let lines: Animation[] = [];

const expand = (yes: boolean) => (here('.menu').ariaExpanded = String((site.sheet = !!yes)));

/** The dump folds back line by line from wherever it is, and the camera comes down again. */
export async function close(to?: string | null): Promise<void> {
  // The page changes under the sheet, and the sheet folds back from the new place.
  if (to) go(to);
  if (!site.sheet) return;
  expand(false);
  sing([170, 130, 90, 50], 0.04, 0.06);
  site.still = false;
  loop.wake();
  lines.forEach((a) => {
    a.updatePlaybackRate(1.7);
    a.reverse();
  });
  // All of them fold at once, so the first one tells when it is over.
  await lines[0]?.finished;
  box.close();
  // Safari does not focus a button when it is clicked, so the dialog has nothing to give back.
  land(to ? landed : here('.menu'));
}
on(box, 'click', (e) => {
  const t = (e.target as Element).closest('a,button');
  // The second press of a double one belongs to the button that has opened the sheet.
  if (aside(e) || e.detail > 1) return;
  mute(e);
  // A click past the lines closes the sheet too.
  void close(t?.getAttribute('href'));
});
on(box, 'cancel', (e) => {
  mute(e);
  void close();
});
// Pushed up or down with a finger, the sheet folds too.
let from = 0;
on(box, PRESS, (e) => (from = e.clientY));
on(box, 'touchend', (e) => {
  if (Math.abs(e.changedTouches[0].clientY - from) > 60) void close();
});

/** One street, or two on a wide screen, as a line of a hex dump. */
function row(o: number, n: number): string {
  const cells = [...B.subarray(o, o + n)];
  const code = cells.map((b) => hex(b, 2).slice(2)).join(' ');
  const text = cells.map((b) => (b > 32 && b < 127 ? String.fromCharCode(b) : '·')).join('');
  return `<a tabindex=-1 href="${base()}${hex(o)}"><span>${hex(o)}</span><span>${code}</span><span>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</span></a>`;
}

/** The menu is the file itself: a dump that opens at the address of every chapter's headline. */
export function menu(): void {
  ran(menu);
  const t = live[site.tongue];
  /** A narrow page writes every headline in two lines. */
  const two = innerWidth < 1100;
  const chapters = all('main:not([data-p="404"]) section')
    // Not: house, street, centre and legend, plan, file, byte.
    .filter((s) => !/ho|st|en|la|fi|by/.test(s.id))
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
  const rows = clamp(
    ((innerHeight - 180) / chapters.length - (two ? 85 : 54)) / 24,
    +(innerHeight > 600),
    5,
  );
  // All headlines share one scale, set by the longest of them.
  const widest = Math.max(...chapters.map((c) => trace(c.rows).width));
  box.lang = site.tongue;
  box.ariaLabel = here('.menu').textContent;
  box.innerHTML = `<div class=dump style=--x:${widest};--h:${two ? 0.4 : 0.78}vh><p><button>${t.close}</button></p>${chapters
    .map(
      (c) =>
        `<a class=big data-h="${c.rows}" href="#${c.id}"${c.id.endsWith('/' + site.scene) || (site.scene === 'top' && /^\/(ru\/)?$/.test(c.id)) ? ' aria-current=true autofocus' : ''}><span>${hex(c.at)}</span><span>${c.name ? `<b>${c.name}</b>` : ''}<span class=v>${c.h}</span>${pen(c.rows, 1.4)}</span></a>` +
        Array.from({ length: rows }, (_, i) => row(c.at + i * n, n)).join(''),
    )
    .join('')}<i></i></div>`;
  box.showModal();
  sing([50, 90, 130, 170], 0.04, 0.06);
  expand(true);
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
  void lines.at(-1)?.finished.then(() => (site.still = site.sheet));
  if (site.calm) return;
  $$('.big', box).forEach((e) => {
    const o = parseInt(e.textContent, 16);
    const to = e.dataset.h ?? '';
    const cells = [...B.subarray(o, o + to.length)].map((b) => b.toString(16)).join('');
    const read = () =>
      play(420, (t) => $('path', e).setAttribute('d', trace(between(cells, to, t)).d));
    on(e, OVER, read);
  });
}
