import { B, file, hex, tell } from '../city/bytes.ts';
import { clamp, project } from '../city/camera.ts';
import { life, mine, plots, ran } from '../city/life.ts';
import { MAX, place, spot, TALL } from '../city/map.ts';
import { right } from '../city/scenes.ts';
import { live } from '../content/live.ts';
import { loop, site } from '../state.ts';
import { $, land, make, mood, mute, on, put } from './dom.ts';
import { sing } from './sound.ts';

const box = put(make('aside', 'src'));
box.hidden = true;
box.innerHTML =
  '<div><p aria-live=polite></p><button>←</button><button>→</button><button></button></div><pre tabindex=0></pre>';
const lead = $<SVGSVGElement>('#lead');
let back: HTMLElement | null = null;

/** Opens the source on a byte, raises its house and leads a line between the two. */
export function open(o: number, focus = false): void {
  ran(open);
  const t = live[site.tongue];
  const [prev, next, shut] = box.querySelectorAll('button');
  prev.ariaLabel = t.prev;
  next.ariaLabel = t.next;
  shut.textContent = t.close;
  box.lang = site.tongue;
  site.chosen = clamp(o, 0, MAX - 1);
  const i = tell(site.chosen);
  life.sel = [i.a, i.z];
  sing(B.subarray(i.a, i.z));
  mine.fill(1, i.a, i.z);
  life.rise = Math.min(life.rise, 0.3);
  const what = i.empty ? t.free : (t.names[B[i.a]] ?? `“${i.char}”`);
  $('p', box).textContent = `${hex(site.chosen)}  ${B[site.chosen]}  ${what}`;
  if (box.hidden) back = document.activeElement as HTMLElement;
  box.hidden = false;
  mood('read', true);
  const pre = $('pre', box);
  pre.ariaLabel = t.source;
  pre.textContent = '';
  if (!i.empty) {
    // Long lines are cut so that the marked character stays in the middle of the panel.
    const width = Math.floor((box.clientWidth || 600) / 10.9) - 3;
    const from = Math.max(0, Math.min(i.col - (width >> 1), i.line.length - width));
    for (let r = Math.max(0, i.row - 2); r <= i.row + 2; r++) {
      const line = r === i.row ? i.line : tell(file.lines[r] ?? MAX - 1).line;
      const cut = r < file.lines.length ? line.slice(from, from + width) : '';
      if (r === i.row) {
        const mark = make('mark');
        mark.textContent = i.char === '\n' ? ' ' : i.char;
        pre.append(cut.slice(0, i.col - from), mark, cut.slice(i.col - from + i.char.length), '\n');
      } else pre.append(cut + '\n');
    }
  }
  if (focus) land(pre);
  aim();
  loop.wake();
}

/** Where the marked character stands. It is measured once, not in every frame. */
let end: [number, number] | null = null;
export function aim(): void {
  // The panel keeps to the side that the words leave free.
  box.classList.toggle('l', right());
  const m = box.hidden ? null : box.querySelector('mark')?.getBoundingClientRect();
  end = m ? [m.left + m.width / 2, m.top] : null;
}

export function shut(refocus = false): void {
  life.sel = [-1, -1];
  if (box.hidden) return;
  box.hidden = true;
  mood('read', false);
  site.chosen = -1;
  lead.innerHTML = '';
  if (refocus) land(back);
  loop.wake();
}

on(box, 'click', (e) => {
  const i = [...box.querySelectorAll('button')].indexOf(e.target as HTMLButtonElement);
  if (i === 2) shut(true);
  else if (i >= 0) step(i ? 1 : -1);
});
on(box, 'keydown', (e) => {
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key];
  if (d) {
    mute(e);
    step(d);
  }
  if (e.key === 'Escape') shut(true);
});
/** Walks by whole characters sideways and by streets of sixteen up and down. */
function step(d: number): void {
  const i = tell(site.chosen);
  open(d === 1 ? i.z : d === -1 ? i.a - 1 : site.chosen + d);
}

/** The line from the roof to the marked character, redrawn with every frame of the city. */
export function tether(): void {
  if (box.hidden || site.chosen < 0 || !end) {
    if (lead.firstChild) lead.innerHTML = '';
    return;
  }
  const [x, z] = place(life.sel[0]);
  const p = project(x, (plots[spot[life.sel[0]] * 4] / 255) * TALL, z, innerWidth, innerHeight);
  if (!p) return;
  const d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}V${Math.max(66, p[1] - 34).toFixed(1)}H${end[0].toFixed(1)}V${end[1].toFixed(1)}`;
  lead.innerHTML = `<path d="${d}"/><path d="${d}"/>`;
}
