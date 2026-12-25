import { B, encode, file, hex } from '../city/bytes.ts';
import { clear, DOWN, life, mine, ran, rebuild, restore, settle, shine, UP } from '../city/life.ts';
import { SITE, MAX } from '../city/map.ts';
import { live, type Lang } from '../content/live.ts';
import { loop, ru, site } from '../state.ts';
import { raze } from './buttons.ts';
import { plate } from './signs.ts';
import { sing } from './sound.ts';
import { $, $$, all, here, land, make, memory } from './dom.ts';

export const number = (n: number, digits = 0) =>
  n.toLocaleString(site.tongue, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const field = (form: HTMLFormElement, name: string) => $<HTMLInputElement>(`[name=${name}]`, form);

export function complain(form: HTMLFormElement, name: string, text: string): boolean {
  const input = field(form, name);
  const id = site.tongue + name + '-e';
  let err = document.getElementById(id);
  if (!err) {
    // The line for complaints is written the first time there is something to complain about.
    err = make('p', 'err');
    err.id = id;
    err.role = 'alert';
    input[name === 'reg' ? 'append' : 'after'](err);
    input.setAttribute('aria-describedby', id);
  }
  err.textContent = text;
  if (name !== 'reg') input.ariaInvalid = text ? 'true' : null;
  if (text) {
    input.focus();
    sing([30, 0]);
  }
  return !text;
}

/** First 10 GB free, then eight cents. The weight runs on a logarithm, from 1 kB to 10 MB. */
export function price(): void {
  ran(price);
  const f = here<HTMLFormElement>('[data-f=price]');
  const t = live[site.tongue];
  const get = (n: string) => +field(f, n).value;
  const kb = Math.max(1, Math.round(10 ** (get('w') / 25)));
  const visits = Math.round(10 ** (get('v') / 10) / 10) * 10;
  const mb = (kb * visits) / 1000;
  const unit = mb < 1000 ? 0 : mb < 1e6 ? 1 : 2;
  const euro = number(Math.max(0, mb / 1000 - 10) * 0.08, 2);
  site.cities = (kb * 1000) / MAX;
  // Smaller than a city: light up the quarter this page would fill.
  life.held = site.cities < 1 ? [0, kb * 1000] : [-1, -1];
  life.dirty = true;
  const out: Record<string, string> = {
    w: `${number(kb)} ${ru() ? 'кБ' : 'kB'}`,
    v: number(visits),
    c: number(site.cities, 1),
    s: `${number(mb / 1000 ** unit, unit ? 1 : 0)} ${t.units[unit]}`,
    m: ru() ? `${euro} €` : `€${euro}`,
  };
  all('[data-o]').forEach((e) => (e.textContent = out[e.dataset.o ?? '']));
  $$('input', f).forEach((e, i) => (e.ariaValueText = i ? out.v : out.w));
  loop.wake();
}

/** The visitor's house goes on the receipt and takes its bytes from the empty land. */
export function enter(name: string): void {
  const n = encode(name).length;
  $$('.own').forEach((row) => {
    const cells = row.children;
    row.hidden = !n;
    $('span', row).textContent = name;
    cells[1].textContent = hex(life.lodge.at);
    cells[2].textContent = String(n);
  });
  plate.textContent = name;
  const sum = file.weight + n;
  $$('[data-n]').forEach((e) => (e.textContent = number(e.dataset.n ? MAX - sum : sum)));
  $$<HTMLInputElement>('[name=name]').forEach((e) => (e.value = name));
  // The voice that names the language stands outside of both of them.
  $$('.w [role=status]').forEach((e) => {
    const { lang } = e.closest('.w') as HTMLElement;
    e.textContent = live[lang as Lang].built(n, hex(life.lodge.at));
  });
}

/** Returns true when there is something to build. */
export function name(form: HTMLFormElement): boolean {
  ran(name);
  const v = field(form, 'name').value.trim();
  if (!complain(form, 'name', v ? '' : live[site.tongue].badName)) return false;
  settle(v);
  if (site.calm) life.lodge.up = 1;
  memory.set('64k-name', v);
  enter(v);
  // The keyboard of a phone goes away, and the button keeps the focus.
  land($('button', form));
  // Its own few notes, one with every floor that goes up.
  sing(life.lodge.bytes, 0.1, 0.13, site.calm ? 0 : 1.1);
  loop.wake();
  return true;
}

/** Accepts 14895, 14,895 and 0x3A2F. Returns -1 when there is no such address. */
export function address(s: string): number {
  const v = s.replace(/[\s,]/g, '');
  return /^(0x[\da-f]+|\d+)$/i.test(v) && +v < MAX ? +v : -1;
}

export function byte(form: HTMLFormElement): number {
  const n = address(field(form, 'byte').value);
  complain(form, 'byte', n < 0 ? live[site.tongue].badByte : '');
  return n;
}

let tries = 0;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, site.calm ? 0 : ms));

/**
 * The demo order. The repository's own name builds a house on the empty land. `heavy` in the
 * name breaks the limit, and the house comes down; an `offline/` owner fails once, before it.
 */
export async function deploy(form: HTMLFormElement): Promise<void> {
  ran(deploy);
  const t = live[site.tongue];
  const go = $<HTMLButtonElement>('[data-b]', form);
  const label = go.firstChild as Text;
  const log = here('.log');
  const input = field(form, 'repo');
  if (!log.hidden) {
    log.hidden = true;
    label.data = go.dataset.t ?? '';
    input.focus();
    return;
  }
  const repo = input.value.trim();
  const regions = $$<HTMLInputElement>('[name=r]:checked', form).map(
    (r) => r.parentElement?.textContent,
  );
  if (!complain(form, 'reg', regions.length ? '' : t.badRegion))
    $<HTMLInputElement>('[name=r]', form).focus();
  if (!complain(form, 'repo', /^[\w.-]+\/[\w.-]+$/.test(repo) ? '' : t.badRepo) || !regions.length)
    return;
  go.dataset.t = label.data;
  log.hidden = false;
  log.textContent = '';
  go.disabled = true;
  label.data = t.busy;
  const say = async (s: string, end = '') => {
    const line = make('p', end);
    line.textContent = s;
    log.append(line);
    line.scrollIntoView({ block: 'nearest' });
    // A waiting button is at work: its own houses go up again with every step.
    if (!site.calm) raze(go);
    // The city works too: each step sweeps light over another stretch of the script.
    shine(Math.random() * file.weight, file.weight, 0.9);
    loop.wake();
    await wait(650);
  };
  const a = SITE;
  const bytes = encode(repo).subarray(0, 48);
  const z = a + bytes.length;
  B.fill(0, a, a + 48);
  await say(`${t.steps[0]} ${repo}`);
  if (repo.startsWith('offline/') && !tries++) await say(t.offline, 'no');
  else {
    B.set(bytes, a);
    rebuild(a, z, site.calm ? DOWN + UP : DOWN);
    life.held = [a, z];
    mine.fill(1, a, z);
    await say(t.steps[1]);
    await say(t.steps[2]);
    if (repo.includes('heavy') && $<HTMLInputElement>('[name=limit]', form).checked) {
      clear(a, z);
      await say(t.over, 'no');
      B.fill(0, a, z);
      mine.fill(0, a, z);
      restore();
    } else {
      for (const r of regions) await say(`${t.steps[3]} ${r}`);
      sing(bytes, 0.05);
      await say(t.done, 'yes');
    }
  }
  go.disabled = false;
  label.data = t.again;
  land(go);
}
