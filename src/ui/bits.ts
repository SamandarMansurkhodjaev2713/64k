import { encode } from '../city/bytes.ts';
import { ran } from '../city/life.ts';
import { live } from '../content/live.ts';
import { play, site } from '../state.ts';
import { $, $$, all, make, put } from './dom.ts';
import { plan, trace } from './pen.ts';
import { sing } from './sound.ts';

/**
 * Text on its way to other text. Every letter keeps the high bits of the old one and has
 * already taken the low bits of the new one, so it passes through whatever stands between.
 */
export function between(from: string, to: string, t: number): string {
  ran(between);
  let s = '';
  for (let i = 0; i < to.length; i++) {
    const b = to.charCodeAt(i);
    const k = Math.floor((t * 1.7 - (i / to.length) * 0.7) * 11);
    // Spaces and row breaks stay where they are, or the lines would jump.
    if (k > 10 || b === 32 || b === 160 || b === 124) s += to[i];
    else {
      const low = (1 << Math.max(0, k)) - 1;
      const c = ((from.charCodeAt(i) || 0) & ~low) | (b & low);
      const l = String.fromCharCode(c);
      s += /[\wа-яё]/i.test(l) ? l : c & 1;
    }
  }
  return s;
}

/** The slabs on screen and the header above them. */
export function seen(): HTMLElement[] {
  return all('header,main.on .c').filter((e) => {
    const r = e.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  });
}
function words(e: Element): Text[] {
  const w = document.createTreeWalker(e, 4); // text only
  const out: Text[] = [];
  while (w.nextNode()) {
    const n = w.currentNode as Text;
    if (n.data.trim() && !n.parentElement?.closest('.v,[role]')) out.push(n);
  }
  return out;
}
/** What is written on the screen now: running text, and headlines drawn by the pen. */
export const snap = () => {
  const s = seen();
  return {
    text: s.flatMap(words).map((n) => n.data),
    head: s.flatMap((e) => $$('h1,h2', e)).map((e) => plan(e)),
  };
};

const voice = put(make('p', 'v'));
voice.role = 'status';
let hurry: (() => void) | null = null;

/** The page changes its language bit by bit, and a tag counts the bytes of the letters. */
export function turn(was: ReturnType<typeof snap>, name: string): void {
  hurry?.();
  const slabs = seen();
  const nodes = slabs.flatMap(words).map((n, i) => ({ n, a: was.text[i] ?? '', b: n.data }));
  const heads = slabs
    .flatMap((e) => $$('h1,h2', e))
    .map((e, i) => ({
      p: $('path', e),
      a: was.head[i] ?? '',
      b: plan(e),
    }));
  const count = (s: string[]) => encode(s.join('')).length;
  const tag = make('b', 'tag');
  tag.ariaHidden = 'true';
  const boxes = slabs.slice(1);
  boxes[0]?.append(tag);
  boxes.forEach((e) => (e.style.height = `${e.offsetHeight}px`));
  sing(encode(name), 0.05, 0.06);
  let step = -1;
  const show = (t: number) => {
    // Fourteen steps are enough for eleven bits, and the lines are laid out only that often.
    // The first of them is there in the very frame of the click.
    const k = Math.ceil(t * 14) || 1;
    if (k === step) return;
    step = k;
    nodes.forEach((w) => (w.n.data = between(w.a, w.b, k / 14)));
    heads.forEach((h) => h.p.setAttribute('d', trace(between(h.a, h.b, k / 14)).d));
    tag.textContent = `${count(was.text)} → ${count(nodes.map((w) => w.n.data))}${live[site.tongue].b}`;
    if (k === 14) {
      hurry = null;
      boxes.forEach((e) => (e.style.height = ''));
      setTimeout(() => tag.remove(), 1400);
      voice.lang = site.tongue;
      voice.textContent = name;
    }
  };
  if (site.calm) show(1);
  else {
    hurry = () => show(1);
    show(0);
    play(760, (t) => hurry && show(t));
  }
}
