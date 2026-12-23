import { encode, file, hex } from '../city/bytes.ts';
import { life, ran, settle, shine } from '../city/life.ts';
import { MAX } from '../city/map.ts';
import { live } from '../content/live.ts';
import { loop, site } from '../state.ts';
import { $, $$, memory } from './dom.ts';

export const number = (n: number, digits = 0) =>
  n.toLocaleString(site.lang === 'ru' ? 'ru-RU' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

function complain(form: HTMLFormElement, name: string, text: string): boolean {
  const input = form.elements.namedItem(name);
  const err = $(`#${site.lang}${name}-e`, form);
  err.textContent = text;
  if (input instanceof HTMLInputElement) {
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    if (text) input.focus();
  }
  return !text;
}

/** First 10 GB free, then eight cents. The weight runs on a logarithm, from 1 kB to 10 MB. */
export function price(): void {
  ran(price);
  const f = $<HTMLFormElement>('[data-f=price]', site.root);
  const t = live[site.lang];
  const get = (n: string) => +(f.elements.namedItem(n) as HTMLInputElement).value;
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
    w: `${number(kb)} ${site.lang === 'ru' ? 'кБ' : 'kB'}`,
    v: number(visits),
    c: number(site.cities, 1),
    s: `${number(mb / 1000 ** unit, unit ? 1 : 0)} ${t.units[unit]}`,
    m: site.lang === 'ru' ? `${euro} €` : `€${euro}`,
  };
  for (const e of $$('[data-o]', site.root)) e.textContent = out[e.dataset.o ?? ''];
  $$('input', f).forEach((e, i) => e.setAttribute('aria-valuetext', i ? out.v : out.w));
  loop.wake();
}

/** The visitor's house goes on the receipt and takes its bytes from the empty land. */
export function enter(name: string): void {
  const n = encode(name).length;
  for (const row of $$('.own')) {
    const cells = row.children;
    row.hidden = !n;
    $('span', row).textContent = name;
    cells[1].textContent = hex(life.house.at);
    cells[2].textContent = String(n);
  }
  for (const e of $$('[data-n=size]'))
    if (e.closest('table')) e.textContent = number(file.size + n);
  for (const e of $$('[data-n=free]'))
    if (e.closest('table')) e.textContent = number(MAX - file.size - n);
}

export function name(form: HTMLFormElement): void {
  ran(name);
  const v = (form.elements.namedItem('name') as HTMLInputElement).value.trim();
  if (!complain(form, 'name', v ? '' : live[site.lang].badName)) return;
  settle(v);
  if (site.calm) life.house.up = 1;
  memory.set('64k-name', v);
  enter(v);
  $('[role=status]', form).textContent = live[site.lang].built(
    encode(v).length,
    hex(life.house.at),
  );
  loop.wake();
}

/** Accepts 14895, 14,895 and 0x3A2F. Returns -1 when there is no such address. */
export function address(s: string): number {
  const v = s.trim().replace(/[\s,]/g, '');
  const n = /^0x[\da-f]+$/i.test(v) ? parseInt(v, 16) : /^\d+$/.test(v) ? +v : -1;
  return n < MAX ? n : -1;
}

export function byte(form: HTMLFormElement): number {
  const n = address((form.elements.namedItem('byte') as HTMLInputElement).value);
  complain(form, 'byte', n < 0 ? live[site.lang].badByte : '');
  return n;
}

let tries = 0;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, site.calm ? 0 : ms));

/** The demo order. `heavy` in the name breaks the limit, an `offline/` owner fails once. */
export async function deploy(form: HTMLFormElement): Promise<void> {
  ran(deploy);
  const t = live[site.lang];
  const repo = (form.elements.namedItem('repo') as HTMLInputElement).value.trim();
  const regions = $$<HTMLInputElement>('[name=r]:checked', form).map((r) => r.value);
  if (!complain(form, 'reg', regions.length ? '' : t.badRegion))
    $<HTMLInputElement>('[name=r]', form).focus();
  if (!complain(form, 'repo', /^[\w.-]+\/[\w.-]+$/.test(repo) ? '' : t.badRepo) || !regions.length)
    return;
  const go = $<HTMLButtonElement>('[data-b]', form);
  const label = go.firstChild as Text;
  const ready = label.data;
  const log = $('.log', site.root);
  log.hidden = false;
  log.textContent = '';
  go.disabled = true;
  label.data = t.busy;
  const say = async (s: string) => {
    log.append(s + '\n');
    log.scrollIntoView({ block: 'nearest', behavior: site.calm ? 'auto' : 'smooth' });
    // The city works too: each step sweeps light over another stretch of the script.
    shine(Math.random() * file.size, file.size, 0.9);
    loop.wake();
    await wait(650);
  };
  await say(`${t.steps[0]} ${repo}`);
  if (repo.startsWith('offline/') && !tries++) await say(t.offline);
  else {
    await say(t.steps[1]);
    if (repo.includes('heavy') && $<HTMLInputElement>('[name=limit]', form).checked)
      await say(t.over);
    else {
      await say(t.steps[2]);
      for (const r of regions) await say(`${t.steps[3]} ${r}`);
      await say(t.done);
    }
  }
  go.disabled = false;
  label.data = ready;
}
