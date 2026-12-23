import './ui/glyphs.ts';
import { byteAt } from './city/map.ts';
import { element, file, find, hex, part, read } from './city/bytes.ts';
import { aimSun, blend, cam, clamp, ray, steer, type Pose } from './city/camera.ts';
import { webgl, type Renderer } from './city/gl.ts';
import {
  clear,
  DONE,
  life,
  live as grow,
  mine,
  point,
  ran,
  rebuild,
  restore,
  settle,
  shine,
} from './city/life.ts';
import { paper } from './city/paper.ts';
import { closer, gate, view } from './city/scenes.ts';
import { pick, walk } from './city/walk.ts';
import type { Lang } from './content/live.ts';
import { loop, site } from './state.ts';
import { snap, turn } from './ui/bits.ts';
import { dress } from './ui/buttons.ts';
import { $, $$, all, here, html, land, memory, on } from './ui/dom.ts';
import { address, byte, deploy, enter, name, price, unfold } from './ui/forms.ts';
import { menu } from './ui/menu.ts';
import { letter } from './ui/pen.ts';
import { aim, open, shut, tether } from './ui/source.ts';

const canvas = $<HTMLCanvasElement>('#city');

/* ---------- drawing ---------- */

let draw: Renderer | null = null;
/** No WebGL at all: the city is printed as a plan. */
let flat = false;

/** Runs after the first paint, so the words never wait for the shader. */
function start(): void {
  draw = webgl(canvas, FRAG, loop.wake);
  if (!draw) {
    flat = site.calm = true;
    html.classList.add('nogl');
    draw = paper(canvas);
  }
  loop.wake = () => {
    clearTimeout(nap);
    if (!queued) queued = requestAnimationFrame(frame);
  };
  loop.wake();
}
/** CSS pixels per drawn pixel. Large pixels are the look, and also the reserve of speed. */
const fine = Math.max(1, Math.round((devicePixelRatio || 1) * 1.5)) / (devicePixelRatio || 1);
let grain = fine;
/** The same while flying, if the card cannot keep up. At rest the picture is always sharp. */
let rough = fine;
let slow = { ms: 0, n: 0 };

function size(): void {
  site.phone = innerWidth <= 760;
  if (flat) return;
  canvas.width = Math.ceil(innerWidth / grain);
  canvas.height = Math.ceil(innerHeight / grain);
}
function regrain(to: number): void {
  if (grain === to) return;
  grain = to;
  size();
}

/* ---------- where the scroll has brought us ---------- */

const sceneOf = (s: HTMLElement) => s.id.split('/').pop() || 'top';
let stops: { scene: string; a: number; b: number }[] = [];
/** Top and bottom of every slab on the page. */
let slabs: number[][] = [];
let flight: { from: Pose; t: number; ms: number } | null = null;
let shown = '';
/** The first two seconds of a visit. */
let entry = false;
function settleDown(): void {
  entry = false;
  html.classList.remove('in');
}

function measure(): void {
  const h = innerHeight;
  stops = all('main.on section').map((s) => {
    const top = s.offsetTop;
    return { scene: sceneOf(s), a: top, b: Math.max(top, top + s.offsetHeight - h) };
  });
  slabs = all('main.on .c').map((c) => {
    const r = c.getBoundingClientRect();
    return [r.top + scrollY, r.bottom + scrollY];
  });
  aim();
}
function target(): Pose {
  const y = scrollY;
  let i = 0;
  while (i < stops.length - 1 && y > (stops[i].b + stops[i + 1].a) / 2) i++;
  const s = stops[i];
  if (s.scene !== shown) arrive(s.scene);
  const through = (k: number) => {
    const q = stops[k];
    return clamp((y - q.a + innerHeight / 2) / (q.b - q.a + innerHeight));
  };
  if (site.calm) return closer(view(s.scene, 0.5));
  const j = y < s.a ? i - 1 : y > s.b ? i : -1;
  if (j < 0 || j >= stops.length - 1) return closer(view(s.scene, through(i)));
  const t = (y - stops[j].b) / (stops[j + 1].a - stops[j].b);
  // Half of the way is linear, so the camera never stands still under a moving hand.
  const e = (t + t * t * (3 - 2 * t)) / 2;
  const [a, b] = [view(stops[j].scene, through(j)), view(stops[j + 1].scene, through(j + 1))];
  return closer(blend(a, b, e, Math.min(12, 3 + Math.hypot(a.x - b.x, a.z - b.z) / 16)));
}

/** A new section: its words light up, and some sections have their own business in the city. */
function arrive(scene: string): void {
  shown = scene;
  site.scene = scene;
  // The other language is one click away, on this very section.
  const { id } = all('main.on section').find((e) => sceneOf(e) === scene) as HTMLElement;
  here<HTMLAnchorElement>('.lang').href = '#' + (site.lang === 'ru' ? id.slice(3) : '/ru' + id);
  if (!file.text) return;
  life.held = [-1, -1];
  if (scene === 'pricing') price();
  if (touched) hand.on = false;
  if (scene === 'house' && !flown) {
    const h = here('[id$=house]');
    const at = element(`id=${h.id} `);
    const tag = at && find('<h2>', file.text.indexOf(`id=${h.id} `));
    // On a phone the words already fill the lower half, so only the house rises there.
    if (tag && site.phone) life.sel = [tag[1], tag[1] + (site.lang === 'ru' ? 2 : 1)];
    else if (tag) open(tag[1]);
  } else if (!flown) shut();
  // The bytes of the words on screen light up.
  const r = element(`id=${id} `);
  if (r) shine(...r);
  life.dirty = true;
}

/* ---------- the one loop ---------- */

let queued = 0;
let nap: ReturnType<typeof setTimeout>;
let last = 0;
let clock = 0;
const hand = { x: 0, y: 0, on: false };

function frame(now: number): void {
  ran(frame);
  queued = 0;
  if (!draw?.ready()) return loop.wake();
  const gap = now - last;
  const dt = Math.min(50, gap);
  last = now;
  clock += dt / 1000;
  for (const act of [...loop.acts]) act(now);
  let busy = loop.acts.size > 0;
  if (site.still) {
    if (busy) loop.wake();
    return;
  }

  if (life.built < DONE && file.weight) {
    // Houses go up as fast as the bytes come in, but never faster than the eye can follow.
    life.built = Math.min(file.text ? DONE : file.weight, life.built + dt * (entry ? 62 : 270));
    if (site.calm || life.built > 118e3) life.built = DONE;
    busy = true;
  }
  let to = target();
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / flight.ms);
    const t = flight.t;
    if (entry) {
      // Already moving when the page opens, and slower and slower towards the first screen.
      to = blend(flight.from, to, t * (2 - t));
      if (t === 1) settleDown();
    } else to = blend(flight.from, to, t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, 18);
    if (t > 0.8) html.classList.remove('in');
    if (t === 1) flight = null;
    busy = true;
  } else if (cam.pose && !site.calm) {
    const k = 1 - Math.exp(-dt / 150);
    const p = blend(cam.pose, to, k);
    const off =
      Math.abs(p.yaw - to.yaw) * 40 +
      Math.hypot(p.x - to.x, p.y - to.y, p.z - to.z) / (to.dist * 0.02 + 0.1) +
      Math.abs(p.dist / to.dist - 1) * 40 +
      Math.abs(p.night - to.night) * 9;
    if (off > 0.02) {
      busy = true;
      to = p;
    }
  }
  steer(to, dt, site.calm);
  if (cam.bank) busy = true;

  const wide = innerWidth / innerHeight;
  const drift = site.calm ? 0 : Math.sin(clock * 0.21) * 0.25;
  const [u, v] = hand.on ? [hand.x, hand.y] : [(to.u + drift) * wide, to.v];
  if (aimSun(u, v, site.calm ? 1 : 1 - Math.exp(-dt / 120)) > 0.004) busy = true;
  const changed = grow(dt);
  if (changed) busy = true;

  if (busy) regrain(rough);
  if (draw?.draw(clock % 600, file.parts.length - 1, changed)) busy = true;
  tether();
  if (!site.hand) where();

  // If the last stretch of flight was slow, the next one spends fewer pixels.
  if (busy && gap < 200 && !flat) {
    slow.ms += gap;
    slow.n++;
    // The first look comes early: some machines have no graphics card at all.
    if (slow.ms > (rough > fine ? 2000 : 600)) {
      const k = slow.ms / slow.n / 17;
      if (k > 1.25) rough = Math.min(6, rough * Math.min(2, k));
      slow = { ms: 0, n: 0 };
    }
  }
  if (document.hidden) return;
  if (busy) loop.wake();
  else if (grain !== fine)
    nap = setTimeout(() => {
      regrain(fine);
      loop.wake();
    }, 200);
  else if (!site.calm && !flat) nap = setTimeout(loop.wake, rough > fine ? 120 : 32);
}

/** The readout: address of the house in the middle of the picture. */
let under = -1;
let asked = 0;
function where(): void {
  if ((clock - asked < 0.12 && !site.calm) || !file.weight) return;
  asked = clock;
  const p = cam.pose as Pose;
  const hit = walk(cam.eye, ray(p.sx, p.sy)).at;
  if (hit >= 0) under = byteAt[hit];
  const e = here('.at');
  const text = (file.approx ? '≈ ' : '') + hex(Math.max(0, site.byte < 0 ? under : site.byte));
  if (e.textContent !== text) e.textContent = text;
  // On a phone the button that hands over the city must not lie on the words.
  html.classList.toggle(
    'lap',
    slabs.some(([a, b]) => a < scrollY + innerHeight && b > scrollY + innerHeight - 66),
  );
}
const link = (o: number) => `#/${site.lang === 'ru' ? 'ru/' : ''}${hex(o)}`;

/* ---------- addresses ---------- */

/** True while the panel was opened by an address or a tap, so sections do not close it. */
let flown = false;
/** Where the page stood when the panel opened: a small nudge does not close it. */
let parked = 0;
const park = () => {
  flown = true;
  parked = scrollY;
};

function route(first = false): void {
  const m = /^#\/(ru(?:\/|$))?(.*)$/.exec(location.hash);
  const rest = m?.[2] ?? '';
  const lang: Lang = m?.[1] ? 'ru' : 'en';
  const at = /^0x/i.test(rest) ? address(rest) : -1;
  // Every section carries its address as an id, so the markup itself is the table of routes.
  const section =
    at < 0 && (m || location.hash.length < 2)
      ? document.getElementById((lang === 'ru' ? '/ru/' : '/') + rest)
      : null;
  const page = at < 0 ? (section?.closest('main')?.dataset.p ?? '404') : '';
  const moved = page !== site.page || first;
  const spoke = lang !== site.lang || first;
  // The same page in the other language: everything stays where it is, only the letters change.
  const same = spoke && !moved;
  const was = same ? snap() : null;
  const [y0, s0, byte0] = [scrollY, stops.find((s) => s.scene === site.scene), site.byte];
  const tongue = here('.lang')?.textContent;
  const typed = all<HTMLInputElement>('input');
  Object.assign(site, { lang, page, root: $(`.w[lang=${lang}]`) });
  memory.set('64k-lang', lang);
  html.lang = lang;
  for (const w of $$('.w')) w.classList.toggle('on', w === site.root);
  for (const e of all('main')) e.classList.toggle('on', e.dataset.p === page);
  for (const a of all('nav a'))
    a.ariaCurrent = page && a.getAttribute('href')?.endsWith('/' + page) ? 'page' : null;
  const head = here('main.on h1');
  document.title =
    (page ? ($('.v', head) ?? head).textContent + '. ' : '') +
    (page ? '64K' : site.root.dataset.title);
  release();
  if (spoke) letter(site.root, site.phone);
  if (file.text) dress(site.root);
  measure();
  flown = false;
  shut();
  if (page === '404') clear(0x170, 0x1d0);
  else restore();
  if (cam.pose && !site.calm && (moved || at >= 0)) {
    // The shorter way round.
    const from = { ...cam.pose };
    from.yaw = Math.atan2(Math.sin(from.yaw), Math.cos(from.yaw));
    flight = { from, t: 0, ms: 1500 };
  }
  shown = '';
  if (was && s0) {
    const s = stops.find((e) => e.scene === s0.scene) ?? s0;
    const k = (y0 - s0.a) / (s0.b - s0.a || 1);
    scrollTo({ top: y0 > s0.b ? s.b + y0 - s0.b : s.a + k * (s.b - s.a), behavior: 'instant' });
    all<HTMLInputElement>('input').forEach((e, i) => {
      e.value = typed[i].value;
      e.checked = typed[i].checked;
    });
    const own = section && element(`id=${section.id} `);
    if (own) rebuild(...own);
    turn(was, tongue);
    land(here('.lang'));
    if (byte0 >= 0) {
      open(byte0);
      park();
    }
  } else if (moved || spoke) scrollTo({ top: section?.offsetTop ?? 0, behavior: 'instant' });
  else if (at < 0)
    scrollTo({ top: section?.offsetTop ?? 0, behavior: site.calm ? 'instant' : 'smooth' });
  if (at >= 0) {
    if (file.text) open(at, !first);
    park();
  } else if (!first && !same) {
    const focus = section?.querySelector<HTMLElement>('h1,h2') ?? head;
    focus.tabIndex = -1;
    land(focus);
  }
  loop.wake();
}

/** The link always wins, then the last choice, then the browser. */
if (!location.hash) {
  const ru =
    (memory.get('64k-lang') ?? (navigator.language.startsWith('ru') ? 'ru' : 'en')) === 'ru';
  if (ru) history.replaceState(null, '', '#/ru/');
}

/* ---------- hands ---------- */

const plane = (e: { clientX: number; clientY: number }): [number, number] => [
  (e.clientX * 2 - innerWidth) / innerHeight,
  1 - (e.clientY * 2) / innerHeight,
];
const bare = (e: Event) => {
  const t = e.target as Element;
  // The printed plan is only looked at.
  return !flat && (t === canvas || t.matches('html,body,main,section,.w'));
};

on(window, 'pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    [hand.x, hand.y] = plane(e);
    hand.on = true;
    if (bare(e) && !drag.size) {
      const at = pick(ray(hand.x, hand.y));
      if (at < 0) point();
      else point(byteAt[at]);
      html.style.cursor = at < 0 ? '' : 'pointer';
    }
    loop.wake();
  }
});
on(html, 'pointerleave', () => {
  hand.on = false;
  point();
});

let moved = 0;
function tap(e: MouseEvent): void {
  if (moved > 8 || !bare(e) || !file.text) return;
  const at = pick(ray(...plane(e)));
  if (at < 0) shut();
  else {
    park();
    open(byteAt[at]);
  }
}
on(window, 'click', tap);

/** The city in hand: one finger drags the ground, two fingers bring it closer. */
const drag = new Map<number, { x: number; y: number }>();
on(canvas, 'pointerdown', (e) => {
  moved = 0;
  if (!site.hand) return;
  canvas.setPointerCapture(e.pointerId);
  drag.set(e.pointerId, { x: e.clientX, y: e.clientY });
  shut();
});
on(canvas, 'pointermove', (e) => {
  const was = drag.get(e.pointerId);
  const h = site.hand;
  if (!was || !h) return;
  const others = [...drag].filter(([id]) => id !== e.pointerId);
  if (others.length) {
    const o = others[0][1];
    h.dist *=
      Math.hypot(was.x - o.x, was.y - o.y) / (Math.hypot(e.clientX - o.x, e.clientY - o.y) || 1);
  } else {
    const k = (h.dist * 1.43) / innerHeight;
    const [dx, dy] = [(e.clientX - was.x) * k, (e.clientY - was.y) * k * 1.6];
    h.x += -dx * Math.cos(h.yaw) + dy * Math.sin(h.yaw);
    h.z += dx * Math.sin(h.yaw) + dy * Math.cos(h.yaw);
  }
  moved += Math.abs(e.clientX - was.x) + Math.abs(e.clientY - was.y);
  h.x = clamp(h.x, 0, 272);
  h.z = clamp(h.z, 0, 272);
  h.dist = clamp(h.dist, 14, 320);
  drag.set(e.pointerId, { x: e.clientX, y: e.clientY });
  loop.wake();
});
for (const end of ['pointerup', 'pointercancel'] as const)
  on(canvas, end, (e) => drag.delete(e.pointerId));
on(
  canvas,
  'wheel',
  (e) => {
    if (!site.hand) return;
    e.preventDefault();
    site.hand.dist = clamp(site.hand.dist * 1.0015 ** e.deltaY, 14, 320);
    loop.wake();
  },
  { passive: false },
);
let touched = false;
on(window, 'pointerdown', (e) => {
  moved = 0;
  // A finger moves the sun too, and the sun stays there until the next section.
  touched = e.pointerType !== 'mouse';
  if (touched && bare(e)) {
    [hand.x, hand.y] = plane(e);
    hand.on = true;
    loop.wake();
  }
});

function hold(): void {
  const p = cam.pose as Pose;
  site.hand = {
    x: clamp(p.x, 8, 264),
    z: clamp(p.z, 8, 264),
    dist: 60,
    yaw: p.yaw,
  };
  shut();
  html.classList.add('free');
  touchLabel(true);
}
function release(): void {
  if (!site.hand) return;
  site.hand = null;
  html.classList.remove('free');
  touchLabel(false);
  shut();
  loop.wake();
}
function touchLabel(on: boolean): void {
  const b = here('.touch');
  const text = b.textContent;
  b.textContent = b.dataset.off ?? '';
  b.dataset.off = text;
  b.ariaPressed = String(on);
}

/* ---------- controls ---------- */

on(document, 'click', (e) => {
  const t = e.target as Element;
  if (t.closest('.menu')) menu();
  if (t.closest('.touch')) {
    if (site.hand) release();
    else hold();
    loop.wake();
  }
  if (t.closest('.at')) location.hash = link(Math.max(0, under));
  const again = t.closest<HTMLElement>('.re');
  if (again) unfold(again);
  const skip = t.closest('[data-skip]');
  if (skip) {
    e.preventDefault();
    const m = here('main.on');
    m.tabIndex = -1;
    m.focus();
  }
  const q = t.closest<HTMLElement>('[data-q]');
  if (q) {
    e.preventDefault();
    const p = part(q.dataset.q ?? '');
    life.held = [p.a, p.b];
    life.dirty = true;
    loop.wake();
  }
  const kb = t.closest<HTMLElement>('[data-w]')?.dataset.w;
  if (kb) {
    const w = here<HTMLInputElement>('[name=w]');
    w.value = String(25 * Math.log10(+kb || file.weight / 1000));
    price();
  }
});
on(document, 'input', (e) => {
  if ((e.target as Element).closest('[data-f=price]')) price();
});
on(document, 'submit', (e) => {
  e.preventDefault();
  const f = e.target as HTMLFormElement;
  if (f.dataset.f === 'name') name(f);
  if (f.dataset.f === 'deploy') void deploy(f);
  if (f.dataset.f === 'byte') {
    const n = byte(f);
    if (n >= 0) {
      // The address changes, but the visitor stays by the form.
      history.pushState(null, '', link(n));
      open(n, true);
      park();
    }
  }
});
on(window, 'keydown', (e) => {
  if (e.key === 'Escape') {
    if (site.hand) release();
    shut(true);
  }
});
// Any impatience finishes the construction at once.
function hasten(): void {
  if (file.text) life.built = DONE;
  if (!entry) return;
  flight = cam.pose = null;
  settleDown();
}
for (const k of ['wheel', 'keydown', 'pointerdown', 'touchstart'] as const)
  on(window, k, hasten, { passive: true });

on(
  window,
  'scroll',
  () => {
    if (Math.abs(scrollY - parked) > innerHeight / 4) flown = false;
    loop.wake();
  },
  { passive: true },
);
on(window, 'hashchange', () => route());
on(window, 'visibilitychange', () => loop.wake());
// A folded form or a printed log moves everything below it.
new ResizeObserver(measure).observe(document.body);
on(window, 'resize', () => {
  const was = site.phone;
  size();
  if (was !== site.phone) letter(site.root, site.phone);
  loop.wake();
});

/* ---------- start ---------- */

html.classList.add('js');
size();
route(true);
try {
  // The whole way in once a visit. Afterwards the city only shakes itself up, in half a second.
  if (!sessionStorage.getItem('64k-seen') && !site.calm && /^(#\/(ru\/)?)?$/.test(location.hash)) {
    entry = true;
    html.classList.add('in');
    flight = { from: gate(), t: 0, ms: 2300 };
  }
  sessionStorage.setItem('64k-seen', '1');
} catch {
  /* No storage: the short way every time. */
}
void read(() => {
  life.dirty = true;
  loop.wake();
}).then(() => {
  const who = memory.get('64k-name');
  if (who) {
    settle(who);
    life.lodge.up = 1;
    enter(who);
  }
  dress(site.root);
  // One house is lit before anyone has opened it: the place where its own colour is written.
  mine.fill(1, ...(find('#ff3dbe') ?? [0, 0]));
  shown = '';
  const at = address(location.hash.split('/').pop() ?? '');
  if (/0x/i.test(location.hash) && at >= 0) {
    open(at);
    park();
  }
  loop.wake();
});
requestAnimationFrame(() => setTimeout(start));
