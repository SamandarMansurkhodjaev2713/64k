import './ui/glyphs.ts';
import { byteAt } from './city/map.ts';
import { B, element, encode, file, find, hex, read } from './city/bytes.ts';
import { aimSun, blend, cam, clamp, mix, ray, steer, type Pose } from './city/camera.ts';
import { webgl, type Renderer } from './city/gl.ts';
import {
  clear,
  DONE,
  life,
  live as grow,
  point,
  ran,
  rebuild,
  restore,
  settle,
  shine,
  touch,
} from './city/life.ts';
import { paper } from './city/paper.ts';
import { block, closer, EVENT, gate, home, view, voyage } from './city/scenes.ts';
import { pick } from './city/walk.ts';
import { live, type Lang } from './content/live.ts';
import { base, loop, ru, safe, site } from './state.ts';
import { snap, turn } from './ui/bits.ts';
import { dress, lift, redress } from './ui/buttons.ts';
import {
  $,
  $$,
  all,
  aside,
  go,
  here,
  html,
  land,
  memory,
  on,
  mood,
  mute,
  PRESS,
  stand,
} from './ui/dom.ts';
import { address, byte, complain, deploy, enter, name, price } from './ui/forms.ts';
import { close, menu } from './ui/menu.ts';
import { letter } from './ui/pen.ts';
import { say, sign } from './ui/signs.ts';
import { drone, hush, sing, sound } from './ui/sound.ts';
import { aim, open, shut, tether } from './ui/source.ts';

const canvas = $<HTMLCanvasElement>('#city');
/** The head speaks English until the page is asked for Russian. */
const { title } = document;

/* ---------- drawing ---------- */

let draw: Renderer | null = null;
/** No WebGL at all: the city is printed as a plan. */
let flat = false;

/** Runs after the first paint, so the words never wait for the shader. */
function start(): void {
  draw = webgl(canvas, FRAG, loop.wake);
  if (!draw) {
    flat = site.calm = true;
    mood('nogl', true);
    draw = paper(canvas);
  }
  life.brush = draw.draw;
  loop.wake = () => {
    clearTimeout(nap);
    if (!queued) queued = requestAnimationFrame(tick);
  };
  loop.wake();
}
/** CSS pixels per drawn pixel. Large pixels are the look, and also the reserve of speed. */
const fine = Math.max(1, Math.round(devicePixelRatio * 1.5)) / devicePixelRatio;
let grain = fine;
/** The last frames, the pace before the dots grew, and how many times they still may. */
let spent = 0;
let count = 0;
let worst = 0;
let tries = 3;

function size(): void {
  // A tablet that stands upright is a sheet with a caption too.
  site.phone = innerWidth <= 760 || innerWidth < innerHeight;
  if (flat) return;
  canvas.width = Math.ceil(innerWidth / grain);
  canvas.height = Math.ceil(innerHeight / grain);
}

/* ---------- where the scroll has brought us ---------- */

const sceneOf = (s: HTMLElement) => s.id.split('/').pop() || 'top';
/**
 * A slab stands still from `a` to `b` while the city moves behind it. For the first `d` and the
 * last `d` of this way the camera is still arriving or already leaving.
 */
type Stop = { scene: string; a: number; b: number; d: number; pin: boolean; slab: HTMLElement };
let stops: Stop[] = [];
let flight: { from: Pose; t: number; ms: number } | null = null;
/** The camera leaves for the new place from where it is, by the shorter way round. */
function fly(ms: number): void {
  const from = { ...(cam.pose as Pose) };
  from.yaw = Math.atan2(Math.sin(from.yaw), Math.cos(from.yaw));
  flight = { from, t: 0, ms };
}
let shown = '';
/** The first two seconds of a visit. */
let entry = false;

/** Height of the page, or of the sections measured so far. Only the window, the language and an open form can change it. */
let tall = 0;
function measure(): void {
  const h = innerHeight;
  tall = 0;
  /** Where its slab leaves its place, or 0 if it has none. */
  let last = 0;
  stops = all('main.on section')
    // First everything is read and then everything is written, so the page is laid out once.
    .map((s) => {
      const slab = s.firstElementChild as HTMLElement;
      const css = getComputedStyle(s);
      const sizes = [css.paddingTop, css.paddingBottom, css.height].map((v) => parseFloat(v));
      return { s, slab, sizes: [...sizes, slab.offsetHeight] };
    })
    .map(({ s, slab, sizes: [up, down, high, own] }) => {
      // A slab that fits is held in place, the first one under the header and the rest at the
      // foot of the screen. A long one, and a pair of them, scroll like any page.
      const pin = !s.children[1] && own < h - up - 16;
      const y = s.matches('.t') && !site.phone ? up : Math.max(up, h - down - own);
      slab.style.top = pin ? `${y}px` : '';
      // A slab opens at the moment in which the one before it rolls up. So there are words at
      // every stop, and the flight from one view to the next happens under them.
      const near = pin ? Math.max(0, tall + up - y) : tall;
      const a = (pin && last) || near;
      s.style.marginTop = `${a - near}px`;
      tall += high + a - near;
      const b = tall - (pin ? down + own + y : h);
      last = pin ? b : 0;
      return { scene: sceneOf(s), a, b, d: pin ? Math.min(h / 4, (b - a) / 2) : 0, pin, slab };
    });
  aim();
}
/** Remembers a place, and finds it again when the heights of the sections have changed. */
function mark(y: number): () => void {
  const here = () => stops.find((s) => s.scene === site.scene);
  const was = here();
  return () => {
    const s = here();
    if (!s || !was) return;
    const k = (y - was.a) / (was.b - was.a || 1);
    scrollTo(0, y > was.b ? s.b + y - was.b : s.a + k * (s.b - s.a));
  };
}
/** Where to scroll for a section: its slab is open and the camera has arrived. */
const goal = (s: HTMLElement | null) => {
  const q = stops.find(({ slab }) => slab === s?.firstElementChild);
  return q?.a ? q.a + q.d : 0;
};

/** Slabs roll up like blinds when their turn is over and open where they stand. */
function blinds(): void {
  // The keyboard focus holds a slab open, but not in front of the visitor's own event.
  const away = tour >= 0;
  mood('ev', away);
  stops.forEach(({ a, b, pin, slab }) =>
    slab.classList.toggle(
      'gone',
      away || (pin ? scrollY < a - 2 || scrollY > b + 2 : sunk(slab.getBoundingClientRect())),
    ),
  );
}
/** A slab that scrolls stays until half of it is under the header. */
const sunk = (r: DOMRect) => r.bottom < Math.min(innerHeight * 0.4, r.height / 2 + 48);
/** The visitor's event: how long ago the name was given, or -1, and the view it began from. */
let tour = -1;
let origin: Pose;
/** How far a hand has turned the scene. */
let spin = 0;
let grip: number | null = null;

function event(): void {
  if (site.calm || flat) return;
  // Quick hands can be done before the first frame, when the camera stands nowhere yet.
  origin = { ...(cam.pose ?? target()) };
  tour = 0;
  // The keyboard of a phone may have moved the page.
  scrollTo(0, 0);
  life.lodge.up = -0.7;
  say(here('.hint').textContent);
}
function calmDown(): void {
  // The light has brought the night with it, and the night stays until the camera is home again.
  (cam.pose as Pose).night = +(tour > EVENT.end);
  leave();
  // Back to the first screen, where the new house stands beside the words.
  fly(1600);
  loop.wake();
}
function leave(): void {
  tour = -1;
  life.wave = [0, 0, 0];
  say();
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
  const j = y < s.a + s.d ? i - 1 : y > s.b - s.d ? i : -1;
  if (j < 0 || j >= stops.length - 1) return closer(view(s.scene, through(i)));
  const from = stops[j].b - stops[j].d;
  const t = (y - from) / (stops[j + 1].a + stops[j + 1].d - from);
  // Half of the way is linear, so the camera never stands still under a moving hand.
  const e = (t + t * t * (3 - 2 * t)) / 2;
  const [a, b] = [view(stops[j].scene, through(j)), view(stops[j + 1].scene, through(j + 1))];
  return closer(blend(a, b, e, Math.min(14, 7 + Math.hypot(a.x - b.x, a.z - b.z) / 20)));
}

/** A new section: its words light up, and some sections have their own business in the city. */
function arrive(scene: string): void {
  shown = scene;
  site.scene = scene;
  // The other language is one click away, on this very section.
  const { id } = all('main.on section').find((e) => sceneOf(e) === scene) as HTMLElement;
  here<HTMLAnchorElement>('.lang').href = '#' + (ru() ? id.slice(3) : '/ru' + id);
  if (!file.text) return;
  life.held = [-1, -1];
  if (scene === 'pricing') price();
  if (scene === 'plan') life.held = block();
  if (touched) hand.on = false;
  if (scene === 'house' && !flown) {
    const h = here('[id$=house]');
    const at = element(`id=${h.id} `);
    const tag = at && find('<h2>', file.text.indexOf(`id=${h.id} `));
    // On a phone the words already fill the lower half, so only the house rises there.
    if (tag && site.phone) life.sel = [tag[1], tag[1] + (ru() ? 2 : 1)];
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
/** Where the page stood a frame ago. */
let seen = 0;
/** Where the pointer is. `bare` means that nothing lies between it and the city. */
const hand = { x: 0, y: 0, on: false, bare: false };

/** True when the last frame came to its end and asked for this one. */
let flow = false;
function frame(now: number): void {
  ran(frame);
  queued = 0;
  const steady = flow;
  flow = false;
  if (!draw?.ready()) return loop.wake();
  // Two frames can carry the same time, and everything below divides by the time between them.
  const gap = Math.max(1, now - last);
  const dt = Math.min(50, gap);
  last = now;
  clock += dt / 1000;
  // Each one is taken out first and says whether it goes on, so one that fails is not met again.
  [...loop.acts].forEach((act) => {
    loop.acts.delete(act);
    if (act(now)) loop.acts.add(act);
  });
  let busy = loop.acts.size > 0;
  if (site.still) {
    if (busy) loop.wake();
    return;
  }

  if (life.built < DONE && file.text) {
    // Houses go up no faster than the eye can follow. The first quarter is already there, so the
    // very first picture is a picture of a city. Whoever has been here before finds it finished.
    life.built += dt * 30;
    if (!entry || life.built > 118e3) life.built = DONE;
    busy = true;
  }
  let to = target();
  if (grip === null) spin *= Math.exp(-dt / 2600);
  if (Math.abs(spin) > 0.002) busy = true;
  else spin = 0;
  to.yaw += spin;
  if (tour >= 0) {
    // By the clock: on a slow machine the event has fewer frames, but it is not longer.
    tour += Math.min(gap, 500);
    to = voyage(origin, tour);
    // Slow through the first streets, then faster than the camera can leave.
    const k = Math.max(0, tour - EVENT.wave) / (EVENT.end - EVENT.wave);
    life.wave = [...home(), 1600 * k ** 3];
    busy = true;
    if (tour > EVENT.last) calmDown();
  }
  // Fewer and larger dots on the way, but never so large that the city could not be read.
  let haste = clamp((Math.abs(scrollY - seen) / innerHeight / gap) * 1e3 - 6);
  seen = scrollY;
  if (tour >= 0) flight = null;
  else if (flight) {
    flight.t = Math.min(1, flight.t + dt / flight.ms);
    const t = flight.t;
    haste = entry ? 3 * (1 - t * 3.5) : 1.4 * Math.sin(Math.PI * t);
    if (entry) {
      // Already moving when the page opens, and slower and slower towards the first screen.
      to = blend(flight.from, to, t * (2 - t));
      if (t === 1) entry = false;
    } else to = blend(flight.from, to, t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, 18);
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
  life.haste = entry ? Math.max(1, haste) : mix(1 + haste, life.haste, Math.exp(-dt / 60));
  if (life.haste < 1.04) life.haste = 1;
  else busy = true;
  steer(to, dt, site.calm);
  if (cam.bank) busy = true;

  const wide = innerWidth / innerHeight;
  const drift = site.calm ? 0 : Math.sin(clock * 0.21) * 0.16;
  const [u, v] = hand.on ? [hand.x, hand.y] : [(to.u + drift) * wide, to.v];
  if (aimSun(u, v, site.calm ? 1 : 1 - Math.exp(-dt / 120)) > 0.004) busy = true;
  // The light grows and never jumps.
  life.lamp = life.lamp.map((v, i) => mix(bright[i], v, site.calm ? 0 : Math.exp(-dt / 140)));
  const changed = grow(dt);
  if (changed) busy = true;

  // If the card cannot keep up, the dots grow, twice as large at most, and go back when it can.
  // Only frames that follow each other tell about the card. A pause between two of them does not.
  if (steady && busy && !flat) {
    // One long pause is not a slow card, so no frame counts for more than this.
    spent += Math.min(gap, 200);
    count++;
    const k = spent / count / 17;
    // The first look comes early: some machines have no graphics card at all.
    if (spent > (k > 2.4 ? 600 : 2000)) {
      const was = grain;
      if (worst && k > worst * 0.9 && k < 2.4) {
        // They have not helped: this browser saves its battery and draws every second frame.
        grain = fine;
        tries = 0;
      } else if (k > (tour < 0 ? 1.2 : 2.4) && tries && grain < fine * 2) {
        // By a whole pixel of the screen, or the dots would be of two sizes.
        // The visitor's event is not disturbed unless it would turn into a slide show.
        worst ||= k;
        grain = Math.min(fine * 2, grain + Math.floor(k) / devicePixelRatio);
      } else {
        worst = 0;
        if (k < 1.06 && grain > fine && tries--) grain = fine;
      }
      spent = 0;
      count = 0;
      if (grain !== was) size();
    }
  }

  if (draw?.draw(clock % 600, file.parts.length - 1, changed)) busy = true;
  tether();
  sign(!site.sheet && (tour >= 0 || !!site.hand || /top|file|many/.test(site.scene)));
  blinds();
  where();

  flow = busy;
  if (busy) loop.wake();
  else if (!site.calm && !flat) nap = setTimeout(loop.wake, 32);
}
/** The city does not stop for one bad frame. */
const tick = safe(frame, (e) => {
  reportError(e);
  setTimeout(loop.wake, 200);
});

/** The readout: address of the house under the hand, or else in the middle of the picture. */
let under = -1;
let asked = 0;
/** How far the light of the visitor's house is to reach. */
let bright = life.lamp;
function where(): void {
  if ((clock - asked < 0.08 && !site.calm) || !file.text) return;
  asked = clock;
  const p = cam.pose as Pose;
  const touching = hand.on && hand.bare;
  // Without a hand the gaze wanders a little, as the sun does.
  const sway = site.calm ? 0 : Math.sin(clock * 0.3) * 0.3;
  const hit = pick(touching ? ray(hand.x, hand.y) : ray(p.sx + sway, p.sy));
  const was = under;
  if (hit >= 0) under = byteAt[hit];
  drone(hit < 0 ? hit : under, clamp(24 / p.dist));
  if (touching) {
    point(hit < 0 ? hit : under);
    if (under !== was) sing([B[under]], 0, 0.04);
    html.style.cursor = hit < 0 ? '' : 'pointer';
  }
  // Windows light up around it, and stay lit for a while along the way it has gone.
  if (tour < 0 && p.dist < 200) touch(under, clamp(p.dist / 6, 2, 7));
  // The only light with a colour comes from the house that the visitor has built.
  bright = [
    ...home(),
    life.lodge.bytes.length ? Math.max(1.7 * Math.sqrt(p.dist), p.dist / 9) : 0.001,
  ];
  const e = here('.at');
  const text = hex(Math.max(0, site.chosen < 0 ? under : site.chosen));
  if (e.textContent !== text) e.textContent = text;
}
const link = (o: number) => base() + hex(o);

/* ---------- addresses ---------- */

/** True while the panel was opened by an address or a tap, so sections do not close it. */
let flown = false;
/** The page writes its place down when it has come to rest. */
let rest: ReturnType<typeof setTimeout>;
function keep(): void {
  clearTimeout(rest);
  rest = setTimeout(() => history.replaceState(scrollY, ''), 150);
}
/** Where the page stood when the panel opened: a small nudge does not close it. */
let parked = 0;
const park = () => {
  flown = true;
  parked = scrollY;
};

/** Where the address has led to. */
let spot = 0;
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
  const spoke = lang !== site.tongue || first;
  // The same page in the other language: everything stays where it is, only the letters change.
  const same = spoke && !moved;
  const was = same ? snap() : null;
  const [back, byte0] = [mark(scrollY), site.chosen];
  const tongue = here('.lang')?.textContent;
  const typed = all<HTMLInputElement>('input');
  Object.assign(site, { tongue: lang, page, root: $(`.w[lang=${lang}]`) });
  memory.set('64k-lang', lang);
  html.lang = lang;
  $$('.w').forEach((w) => w.classList.toggle('on', w === site.root));
  all('main').forEach((e) => e.classList.toggle('on', e.dataset.p === page));
  all('nav a').forEach(
    (a) => (a.ariaCurrent = page && a.getAttribute('href')?.endsWith('/' + page) ? 'page' : null),
  );
  const head = here('main.on h1');
  document.title =
    (page ? ($('.v', head) ?? head).textContent + '. ' : '') +
    (page ? '64K' : (site.root.dataset.title ?? title));
  release();
  if (moved && tour >= 0) leave();
  measure();
  flown = false;
  shut();
  if (page === '404') clear(0x170, 0x1d0);
  else restore();
  // Near enough the page glides there. Farther off it is there at once, and only the camera flies.
  // Going back leads to the very line that was left.
  const top = (spot = history.state ?? goal(section));
  // A press that leads to where the page already is lifts the camera and sets it down again.
  const way = Math.abs(top - scrollY);
  const near = !moved && !spoke && !site.calm && way > 1 && way < innerHeight * 1.5;
  if (cam.pose && !site.calm && !same && (at >= 0 || !near)) fly(900);
  shown = '';
  if (was) {
    back();
    blinds();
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
  } else if (moved || spoke || at < 0) {
    scrollTo({ top, behavior: near ? 'smooth' : 'auto' });
  }
  if (at >= 0) {
    if (file.text) open(at, !first);
    park();
  } else if (!first && !same) {
    stand(section?.querySelector<HTMLElement>('h1,h2') ?? head);
  }
  // The words of the new place are there in the first frame, and no others are.
  blinds();
  document.getAnimations().forEach((a) => a.finish());
  keep();
  loop.wake();
}

/** The language of the last visit, or nothing on the first one. */
const before = memory.get('64k-lang');
/** Nothing is asked for: then the last choice decides about the language, or the browser. */
const plain = !location.hash;
if (
  plain &&
  (/\/ru\//.test(location.pathname) || (before ?? navigator.language.slice(0, 2)) === 'ru')
)
  history.replaceState(null, '', '#/ru/');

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
  if (grip !== null && !site.hand) {
    // Sideways only: up and down belong to the scroll.
    spin += ((e.clientX - grip) / innerWidth) * 2.4;
    moved += Math.abs(e.clientX - grip);
    grip = e.clientX;
    if (touched) [hand.x, hand.y] = plane(e);
    asked = 0;
    loop.wake();
  }
  if (e.pointerType === 'mouse') {
    [hand.x, hand.y] = plane(e);
    hand.on = true;
    hand.bare = bare(e) && !drag.size;
    if (!hand.bare) html.style.cursor = '';
    // The answer to a hand does not wait its turn.
    asked = 0;
    loop.wake();
  }
});
on(html, 'pointerleave', () => {
  hand.on = false;
  point();
});

let moved = 0;
function tap(e: MouseEvent): void {
  // The click at the end of a drag is not a tap, and the one after it is.
  const far = moved > 8;
  moved = 0;
  if (far || !bare(e) || !file.text) return;
  const at = pick(ray(...plane(e)));
  if (at < 0) shut();
  else {
    park();
    open(byteAt[at]);
    // Whoever has pressed a house needs no advice any more.
    say();
  }
}
on(window, 'click', tap);

/** The city in hand: one finger drags the ground, two fingers bring it closer. */
const drag = new Map<number, { x: number; y: number }>();
/** Moves the ground by so many pixels of the screen. */
function pull(x: number, y: number): void {
  const h = site.hand;
  if (!h) return;
  const k = (h.dist * 1.43) / innerHeight;
  const [dx, dy, sin, cos] = [x * k, y * k * 1.6, Math.sin(h.yaw), Math.cos(h.yaw)];
  h.x = clamp(h.x - dx * cos + dy * sin, 0, 272);
  h.z = clamp(h.z + dx * sin + dy * cos, 0, 272);
  loop.wake();
}
/** Brings it so many times farther. */
function reach(k: number): void {
  if (!site.hand) return;
  site.hand.dist = clamp(site.hand.dist * k, 14, 320);
  loop.wake();
}
on(canvas, PRESS, (e) => {
  if (!site.hand) return;
  canvas.setPointerCapture(e.pointerId);
  drag.set(e.pointerId, { x: e.clientX, y: e.clientY });
  shut();
});
on(canvas, 'pointermove', (e) => {
  const was = drag.get(e.pointerId);
  if (!was || !site.hand) return;
  const others = [...drag].filter(([id]) => id !== e.pointerId);
  if (others.length) {
    const o = others[0][1];
    reach(
      Math.hypot(was.x - o.x, was.y - o.y) / (Math.hypot(e.clientX - o.x, e.clientY - o.y) || 1),
    );
  } else {
    pull(e.clientX - was.x, e.clientY - was.y);
  }
  moved += Math.abs(e.clientX - was.x) + Math.abs(e.clientY - was.y);
  drag.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
on(
  canvas,
  'wheel',
  (e) => {
    if (!site.hand) return;
    mute(e);
    reach(1.0015 ** e.deltaY);
  },
  { passive: false },
);
let touched = false;
on(window, PRESS, (e) => {
  hasten();
  moved = 0;
  // A finger moves the sun too, and the sun stays there until the next section.
  touched = e.pointerType !== 'mouse';
  mood('tap', touched);
  if (bare(e)) grip = e.clientX;
  if (touched && bare(e)) {
    [hand.x, hand.y] = plane(e);
    hand.on = hand.bare = true;
    loop.wake();
  }
});

on(window, ['pointerup', 'pointercancel'], (e) => {
  grip = null;
  lift();
  drag.delete(e.pointerId);
});
// A drag over the city must not select the words.
on(window, 'mousedown', (e) => bare(e) && mute(e));

function hold(): void {
  const p = cam.pose as Pose;
  site.hand = {
    x: clamp(p.x, 8, 264),
    z: clamp(p.z, 8, 264),
    dist: 40,
    yaw: p.yaw,
  };
  shut();
  mood('free', true);
  touchLabel(true);
  say(live[site.tongue].how);
}
function release(): void {
  if (!site.hand) return;
  site.hand = null;
  mood('free', false);
  touchLabel(false);
  say();
  shut();
  loop.wake();
}
function touchLabel(on: boolean): void {
  const b = here('.touch');
  const text = b.textContent;
  b.textContent = b.dataset.off ?? '';
  b.dataset.off = text;
  b.ariaPressed = String(!!on);
}

/* ---------- controls ---------- */

on(document, 'click', (e) =>
  (e.target as Element).closest('.snd') && e.detail < 2 ? sound() : hush(),
);

on(document, 'click', (e) => {
  const t = e.target as Element;
  // A double press is one press: the second half of it must not undo the first or open what has
  // come under the hand meanwhile.
  if (e.detail > 1) {
    if (t.closest('a')) mute(e);
    return;
  }
  if (t.closest('.menu')) menu();
  if (t.closest('.touch,.hold')) {
    if (site.hand) release();
    else hold();
    loop.wake();
  }
  if (t.closest('.at')) go(link(Math.max(0, under)));
  const skip = t.closest('.skip');
  if (skip) {
    mute(e);
    stand(here('main.on'));
  }
  // The receipt names the quarters in the order they have in the file.
  const q = all('tbody a').indexOf(t as HTMLElement);
  if (q >= 0) {
    mute(e);
    const p = file.parts[q];
    life.held = [p.a, p.b];
    life.dirty = true;
    loop.wake();
  }
  const a = t.closest('a[href^="#/"]');
  if (a && !e.defaultPrevented && !aside(e)) {
    mute(e);
    // A hand sees the button's houses fall before the page changes. A key press goes at once.
    setTimeout(go, e.detail && a.matches('.go *') ? 80 : 0, a.getAttribute('href'));
  }
  const kb = t.closest<HTMLElement>('[data-w]')?.dataset.w;
  if (kb) {
    const w = here<HTMLInputElement>('[name=w]');
    w.value = String(25 * Math.log10(+kb || file.weight / 1000));
    price();
  }
});
on(document, 'input', (e) => {
  const i = e.target as HTMLInputElement;
  const f = i.closest('form');
  // The advice leaves with the first letter.
  if (f && i.ariaInvalid) complain(f, i.name, '');
  if (f?.dataset.f === 'price') price();
  if (f?.dataset.f === 'name') {
    redress($('button', f));
    sing(encode(i.value).slice(-1));
  }
});
on(document, 'submit', (e) => {
  mute(e);
  const f = e.target as HTMLFormElement;
  if (f.dataset.f === 'name' && name(f)) event();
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
  // The arrows pull the city as a finger does, unless they walk from byte to byte.
  const way = e.keyCode - 37;
  if (site.hand && site.chosen < 0 && !(way & -4)) {
    mute(e);
    pull(way & 1 ? 0 : 60 - 60 * way, way & 1 ? 120 - 60 * way : 0);
  }
  reach({ '-': 1.2, '=': 0.8, '+': 0.8 }[e.key] ?? 1);
  // First the panel, and only then the city itself.
  if (e.key === 'Escape' && !site.sheet) {
    if (site.chosen < 0) release();
    shut(true);
  }
});
// Any impatience finishes the construction at once.
function hasten(): void {
  if (tour > EVENT.near) calmDown();
  if (file.text) life.built = DONE;
  if (!entry) return;
  flight = cam.pose = null;
  entry = false;
}
on(window, ['wheel', 'keydown'], hasten, { passive: true });

on(
  window,
  'scroll',
  () => {
    keep();
    if (Math.abs(scrollY - parked) > innerHeight / 4) flown = false;
    loop.wake();
  },
  { passive: true },
);
// Not `hashchange`: that one comes later, and by then the timer has written over the old place.
on(window, 'popstate', (e) => {
  // The button of the browser closes the menu too.
  if (e.isTrusted) void close();
  route();
});
// Safari goes to the element named in the address once more when it has read the whole page.
on(window, 'load', () => setTimeout(() => scrollTo(0, spot)));
// The place on the page belongs to its address.
history.scrollRestoration = 'manual';
on(window, 'visibilitychange', () => hush(false));
// A folded form or a printed log moves everything below it.
const watch = new ResizeObserver(measure);
$$('section .c').forEach((e) => watch.observe(e));
on(window, 'resize', () => {
  const [was, high, back] = [site.phone, tall, mark(seen)];
  size();
  if (was !== site.phone) letter(document);
  measure();
  // The address bar of a phone comes and goes without any of this.
  if (tall !== high) back();
  loop.wake();
});

/* ---------- start ---------- */

mood('js', true);
size();
// Both languages at once, so that a change of language has nothing to draw first.
letter(document);
route(true);
hush(false);
// The whole way in is for the first visit. After it the city simply stands there.
if (!before && !site.calm && /^(#\/(ru\/)?)?$/.test(location.hash)) {
  entry = true;
  flight = { from: gate(), t: 0, ms: 2000 };
}
void read().then(() => {
  life.dirty = true;
  const who = memory.get('64k-name');
  if (who) {
    settle(who);
    life.lodge.up = 1;
    enter(who);
  }
  dress(document);
  shown = '';
  const at = address(location.hash.split('/').pop() ?? '');
  if (/0x/i.test(location.hash) && at >= 0) {
    open(at);
    park();
  }
  // The host has served this same file for a path that does not exist.
  if (file.lost && plain) go(base() + '404');
  loop.wake();
});
requestAnimationFrame(() => setTimeout(start));
