import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LIMIT = 65536;
const file = readFileSync(new URL('../dist/index.html', import.meta.url));
const text = file.toString('utf8');
const comma = (n: number) => n.toLocaleString('en-US');

const problems = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const list: string[] = [];
  problems.set(page, list);
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => {
    // The test for a missing address expects its 404.
    if (m.type() === 'error' && !/status of 404/.test(m.text())) list.push(m.text());
  });
});
test.afterEach(({ page }) => expect(problems.get(page)).toEqual([]));

/** The city is ready when the buttons know their own weight and the slabs have made room for it. */
const ready = async (page: Page) => {
  await expect(page.locator('.on [data-b] small').first()).toBeAttached();
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
};

test.describe('the file', () => {
  test('fits into 65,536 bytes and leaves room for a house', () => {
    // The visitor's house and the deployed one stand in the first wholly empty block.
    expect(Math.ceil(file.length / 256) * 256 + 256).toBeLessThanOrEqual(LIMIT);
  });

  test('is one file: no libraries, fonts, pictures or styles from outside', () => {
    expect(text).not.toMatch(/<script[^>]+src|<link[^>]+stylesheet|<img|@font-face|@import/);
    expect(text.match(/url\((?!#)/g)).toBeNull();
  });

  test('has a script that ends', () => {
    // After <!-- the characters <script inside a script keep it open, and it never runs.
    expect(text.slice(text.lastIndexOf('<script>') + 8)).not.toMatch(/<script[\s/>]/);
  });

  test('is black and white with one colour, and keeps it for the bytes of the visitor', () => {
    const css = text.slice(text.indexOf('<style>'), text.indexOf('</style>'));
    for (const c of css.match(/#[\da-f]{3,8}\b/gi) ?? [])
      expect(['#000', '#fff', '#fff0', '#0000', '#ff4ac4']).toContain(c);
    expect(css).not.toMatch(/rgb|hsl|oklch/);
  });

  test('keeps byte 0x194 empty', () => expect(file[0x194]).toBe(32));

  test('states its own size and the size of its free land', () => {
    for (const locale of ['en-US', 'ru-RU'])
      for (const n of [file.length, LIMIT - file.length])
        expect(text).toContain(n.toLocaleString(locale));
  });

  test('is served byte for byte the same as its 404 page', () => {
    expect(readFileSync(new URL('../dist/404.html', import.meta.url)).equals(file)).toBe(true);
  });
});

test('gzip on the host does not change the numbers', async ({ page }) => {
  const [res] = await Promise.all([page.waitForResponse(/5205\/$/), page.goto('./#/')]);
  expect(res.headers()['content-encoding']).toBe('gzip');
  expect(gzipSync(file).length).toBeLessThan(file.length / 2);
  await ready(page);
  await expect(page.locator('.on .lede [data-n], .on .lede')).toContainText(comma(file.length));
  // The page finds a byte that the test knows from the file on disk.
  const o = text.length === file.length ? 100 : Buffer.from(text.slice(0, 400)).length;
  await page.evaluate((a) => (location.hash = '#/0x' + a.toString(16)), o);
  await expect(page.locator('.src p')).toContainText(` ${file[o]} `);
});

test('a link in a messenger has a picture, and the page itself never loads it', async ({
  page,
}) => {
  expect(text).toMatch(/og:image content=https:\/\/\S+\/64k\/cover\.jpg>/);
  for (const name of ['og:title', 'og:description', 'twitter:card']) expect(text).toContain(name);
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.goto('./#/');
  await ready(page);
  expect(asked.filter((u) => /cover/.test(u))).toEqual([]);
  const answer = await page.request.get('./cover.jpg');
  expect((await answer.body()).length).toBeLessThan(300_000);
  const size = await page.evaluate(async () => {
    const i = new Image();
    i.src = './cover.jpg';
    await i.decode();
    return [i.naturalWidth, i.naturalHeight];
  });
  expect(size).toEqual([1200, 630]);
});

test('mouse: from the city to a finished deploy, and home', async ({ page }) => {
  // The first screen has only the field for a name.
  await page.goto('./#/many');
  await ready(page);
  await page.locator('.on [data-b=ena6]').click();
  await expect(page).toHaveURL(/#\/deploy$/);
  const go = page.locator('[data-b=end1]');
  await go.click();
  await expect(page.locator('#enrepo-e')).toContainText('owner/name');
  await expect(page.locator('#enrepo-e')).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator('.on [name=repo]')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('.on [name=repo]').fill('ann/site');
  await go.click();
  await expect(go).toBeDisabled();
  await expect(page.locator('.on .log .yes')).toContainText('Deployed', { timeout: 15_000 });
  await expect(go).toBeEnabled();
  // The answer is on the screen together with the headline, which the header does not cover.
  await expect(page.locator('.on .log .yes')).toBeInViewport({ ratio: 0.98 });
  const top = await page.locator('main.on h1 svg').evaluate((e) => e.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(47);
  await page.locator('[data-b=end2]').click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('main.on h1')).toBeInViewport();
});

test('a heavy page is stopped, and an outage is explained', async ({ page }) => {
  await page.goto('./#/deploy');
  await ready(page);
  for (const [repo, answer] of [
    ['ann/heavy', 'one byte over'],
    ['offline/site', 'Try again'],
  ]) {
    const go = page.locator('[data-b=end1]');
    await page.locator('.on [name=repo]').fill(repo);
    await go.click();
    await expect(page.locator('.on .log .no')).toContainText(answer, { timeout: 15_000 });
    await expect(go).toContainText('Once more');
    await go.click();
    await expect(page.locator('.on [name=repo]')).toBeFocused();
  }
});

test('keyboard: menu, address, source, back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no keyboard');
  await page.goto('./#/');
  await ready(page);
  await page.locator('.on .menu').focus();
  await page.keyboard.press('Enter');
  const menu = page.locator('dialog');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.locator('.on .menu')).toBeFocused();
  await page.goto('./#/docs');
  await page.locator('.w[lang=en] [name=byte]').fill('nonsense');
  await page.keyboard.press('Enter');
  await expect(page.locator('#enbyte-e')).toContainText('0x3A2F');
  await page.locator('.w[lang=en] [name=byte]').fill('0x0002');
  await page.keyboard.press('Enter');
  await expect(page.locator('.src')).toContainText('0x0002');
  await expect(page.locator('.src pre')).toBeFocused();
  // The byte opens where the visitor stands, and only the address changes.
  await expect(page).toHaveURL(/#\/0x0002$/);
  await expect(page.locator('main.on')).toHaveAttribute('data-p', 'docs');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.src')).toContainText('0x0003');
  await page.keyboard.press('Escape');
  await expect(page.locator('.src')).toBeHidden();
});

test('a laptop window shows the first slab of every page whole', async ({ page, isMobile }) => {
  test.skip(isMobile, 'it is about a window 780 pixels high');
  // Eight pages, and a machine without a graphics card draws a few frames in a second.
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1440, height: 780 });
  for (const path of ['', 'docs', 'deploy', '404', 'ru/', 'ru/docs', 'ru/deploy', 'ru/404']) {
    await page.goto('about:blank');
    await page.goto(`./#/${path}`);
    await ready(page);
    const slab = page.locator('main.on .c').first();
    await expect(slab, path).not.toHaveClass(/gone/);
    const { bottom } = await box(page, 'main.on section:first-child .c:first-child');
    expect(bottom, path).toBeLessThanOrEqual(780);
  }
  // It does not leave at the first move of the wheel.
  await page.goto('./#/docs');
  await ready(page);
  await page.evaluate(() => scrollTo(0, 200));
  await page.waitForTimeout(400);
  await expect(page.locator('main.on .c').first()).not.toHaveClass(/gone/);
});

test('sound starts with its own button, is remembered, and stops when nobody looks', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const made: AudioContext[] = [];
    Object.assign(window, { made });
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        made.push(this);
      }
    };
  });
  const made = () => page.evaluate(() => (window as unknown as { made: unknown[] }).made.length);
  await page.goto('./#/');
  await ready(page);
  const button = page.locator('.on .snd');
  await page.locator('main.on h1').click();
  expect(await made()).toBe(0);
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await made()).toBe(1);
  await page.reload();
  await ready(page);
  // The choice is kept, but a page may not start to play on its own.
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await made()).toBe(0);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

/** Dots of the canvas for one pixel of the window, times the size a dot has on a calm machine: 1. */
const print = (page: Page) =>
  page.evaluate(() => {
    const d = devicePixelRatio;
    const dot = innerWidth / (document.querySelector('canvas')?.width ?? 0);
    return dot / (Math.max(1, Math.round(d * 1.5)) / d);
  });
/** The page gets a clock of its own, so a slow test machine does not count as a slow visitor. */
const clock = (page: Page) =>
  page.addInitScript(() => {
    const next = window.requestAnimationFrame.bind(window);
    const w = Object.assign(window, { step: 16.7 });
    let t = 0;
    w.requestAnimationFrame = (f) => next(() => f((t += w.step)));
  });
const press = async (page: Page, q: string) => {
  await page.locator(`.w.on ${q}`).click();
  await page.waitForTimeout(400);
};
/** The way of a visitor with the sound on. At its end everything has to answer as at its start. */
async function visit(page: Page): Promise<void> {
  await page.goto('./#/');
  await ready(page);
  await press(page, '.snd');
  await press(page, '.lang');
  await press(page, '.menu');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden({ timeout: 1500 });
  await page.locator('.w.on [name=name]').fill('Анна');
  await press(page, '[data-f=name] button');
  await page.waitForTimeout(1500);
  await press(page, '.lang');
  await press(page, '.menu');
  await expect(page.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden({ timeout: 1500 });
  // The city still draws: only a frame writes the address.
  const at = page.locator('.on .at');
  await page.goto('./#/0x4000');
  await expect(at).toHaveText('0x4000');
  await page.goto('./#/0x8000');
  await expect(at).toHaveText('0x8000');
  expect(await print(page)).toBeCloseTo(1, 1);
}

for (const rate of [44100, 48000])
  test(`sound on, and everything goes on: a card of ${rate} Hz`, async ({ page }) => {
    await clock(page);
    await page.addInitScript((sampleRate) => {
      const Real = window.AudioContext;
      const rates: number[] = [];
      Object.assign(window, { rates });
      window.AudioContext = class extends Real {
        constructor() {
          super({ sampleRate });
          rates.push(this.sampleRate);
        }
      };
    }, rate);
    await visit(page);
    await expect(page.locator('.on .snd')).toHaveAttribute('aria-pressed', 'true');
    // One context for the whole page.
    expect(await page.evaluate(() => (window as unknown as { rates: number[] }).rates)).toEqual([
      rate,
    ]);
  });

test('sound that fails in every note takes nothing with it', async ({ page }) => {
  await clock(page);
  await page.addInitScript(() => {
    AudioParam.prototype.setTargetAtTime = () => {
      throw new DOMException('refused', 'NotSupportedError');
    };
  });
  await visit(page);
});

test('a machine without sound says so on the button and keeps the rest', async ({ page }) => {
  await clock(page);
  await page.addInitScript(() => {
    window.AudioContext = function () {
      throw new DOMException('no device', 'NotSupportedError');
    } as unknown as typeof AudioContext;
  });
  await visit(page);
  await expect(page.locator('.on .snd')).toHaveAttribute('aria-pressed', 'false');
});

test('one bad frame does not stop the city', async ({ page }) => {
  await clock(page);
  await page.goto('./#/code');
  await ready(page);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const w = Object.assign(window, { bad: 3 });
    const { padStart } = String.prototype;
    String.prototype.padStart = function (...a) {
      if (w.bad-- > 0) throw new Error('a bad frame');
      return padStart.apply(this, a);
    };
  });
  // Three frames fail one after another, and the city comes to the fourth.
  const left = () => page.evaluate(() => (window as unknown as { bad: number }).bad);
  // A machine that draws with its processor needs a while for that.
  await expect.poll(left, { timeout: 25_000 }).toBeLessThan(0);
  // They are told, not hidden, and nothing else went wrong.
  expect(new Set(problems.get(page))).toEqual(new Set(['a bad frame']));
  problems.get(page)?.splice(0);
  await page.goto('./#/0x4000');
  await expect(page.locator('.on .at')).toHaveText('0x4000');
});

test('the dots grow only for a slow card, twice at most, and go back', async ({ page }) => {
  test.setTimeout(90_000);
  await clock(page);
  await page.goto('./#/street');
  await ready(page);
  const pace = (step: number) =>
    page.evaluate((step) => void Object.assign(window, { step }), step);
  await page.evaluate(() => {
    // The page is kept moving: a city at rest is not measured.
    setInterval(() => scrollTo(0, innerHeight * (2 + Math.sin(performance.now() / 900))), 30);
  });
  await page.waitForTimeout(2500);
  expect(await print(page)).toBeCloseTo(1, 1);
  await pace(45);
  await expect.poll(() => print(page), { timeout: 20_000 }).toBeGreaterThan(1.1);
  // Now that the dots are larger the card is quick again.
  await pace(16.7);
  expect(await print(page)).toBeLessThan(2.1);
  await expect.poll(() => print(page), { timeout: 50_000 }).toBeCloseTo(1, 1);
});

test('a double press is one press', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a finger has no double click');
  await page.goto('./#/');
  await ready(page);
  await page.locator('.on .snd').dblclick();
  await expect(page.locator('.on .snd')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.on .menu').dblclick();
  await page.waitForTimeout(700);
  await expect(page.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
  await page.locator('.on .touch').dblclick();
  await page.waitForTimeout(300);
  await expect(page.locator('html')).toHaveClass(/free/);
  await page.keyboard.press('Escape');
  await page.locator('.on nav a').last().dblclick();
  await page.waitForTimeout(700);
  await expect(page).toHaveURL(/#\/deploy$/);
});

test('the menu closes at once: by Escape, by a press beside it, by going back', async ({
  page,
}) => {
  await page.goto('./#/docs');
  await page.goto('./#/pricing');
  await ready(page);
  const sheet = page.locator('dialog');
  const open = async () => {
    await page.locator('.on .menu').click();
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(1200);
  };
  await open();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden({ timeout: 700 });
  await open();
  await page.mouse.click(5, 5);
  await expect(sheet).toBeHidden({ timeout: 700 });
  await open();
  await page.goBack();
  await expect(sheet).toBeHidden({ timeout: 700 });
  await expect(page).toHaveURL(/#\/docs$/);
});

test('a far section is there at once, with nothing in between', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  await page.waitForTimeout(1200);
  const jump = (to: string) =>
    page.evaluate(async (to) => {
      const seen = new Set<number>();
      const a = document.createElement('a');
      a.href = to;
      document.body.append(a);
      a.click();
      const t0 = performance.now();
      while (performance.now() - t0 < 1500) {
        await new Promise(requestAnimationFrame);
        seen.add(Math.round(scrollY));
      }
      return seen.size;
    }, to);
  // The old place and the new one, and nothing between them.
  expect(await jump('#/many')).toBeLessThanOrEqual(2);
  await expect(page.locator('[id="/many"] .c')).toBeInViewport();
});

test('a new page or language has its words in the first frame, and no others', async ({ page }) => {
  await page.goto('./#/ru/centre');
  await ready(page);
  await page.waitForTimeout(500);
  for (const to of ['#/centre', '#/ru/centre', '#/ru/deploy', '#/ru/many', '#/ru/']) {
    const words = await page.evaluate(async (to) => {
      history.pushState(null, '', to);
      dispatchEvent(new Event('popstate'));
      await new Promise(requestAnimationFrame);
      return [...document.querySelectorAll('.w.on main.on .c')]
        .filter((c) => !getComputedStyle(c).clipPath.includes('100%'))
        .map((c) => c.parentElement?.id);
    }, to);
    expect(words, to).toEqual([to.slice(1)]);
  }
});

test('a change of the language does not make the page longer than its last slab', async ({
  page,
}) => {
  await page.goto('./#/many');
  await ready(page);
  await page.locator('.on .lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.waitForTimeout(1200);
  for (const [to, id] of [
    ['#/ru/many', '/ru/many'],
    ['#/ru/deploy', '/ru/deploy'],
  ]) {
    await page.evaluate(async (to) => {
      history.pushState(null, '', to);
      dispatchEvent(new Event('popstate'));
      scrollTo(0, 1e5);
      await new Promise((ok) => setTimeout(ok, 700));
    }, to);
    await expect(page.locator(`[id="${id}"] .c`).first()).not.toHaveClass(/gone/);
  }
});

test('from the last screen a press leads to a form that is there at once', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  for (const lang of ['en', 'ru']) {
    for (const [i, form] of ['deploy', 'price'].entries()) {
      await page.evaluate(() => scrollTo(0, 1e6));
      await page.waitForTimeout(400);
      await page.locator('.w.on [id$=many] a[data-b]').nth(i).click();
      const slab = page.locator(`.w.on main.on .c:has([data-f=${form}])`);
      await expect(slab).toBeInViewport({ timeout: 500 });
      await expect(slab).not.toHaveClass(/gone/, { timeout: 500 });
      // Whoever scrolls on at once does not lose it either.
      await page.evaluate(() => scrollTo(0, 1e6));
      await page.waitForTimeout(400);
      await expect(slab).toBeInViewport();
      await expect(slab).not.toHaveClass(/gone/);
      await page.goBack();
      await expect(page.locator('.w.on main.on [id$=many]')).toBeAttached();
    }
    if (lang === 'en') await page.locator('.w.on .lang').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  }
});

test('the menu opens at real addresses', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  await page.locator('.on .menu').click();
  const row = page.locator('dialog .big', { hasText: 'Three lines' });
  const at = parseInt(await row.locator('span').first().innerText(), 16);
  expect(file.subarray(at, at + 4).toString()).toBe('<h1>');
  await row.click();
  await expect(page).toHaveURL(/#\/docs$/);
});

const box = (page: Page, q: string) =>
  page.locator(q).evaluate((e) => {
    const { left, right, top, bottom } = e.getBoundingClientRect();
    return { left, right, top, bottom };
  });

test('the menu fits every width, and nothing lies on its headlines', async ({ page }) => {
  for (const width of [360, 390, 768, 1000, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('about:blank');
    await page.goto('./#/ru/');
    await ready(page);
    await page.locator('.on .menu').click();
    await expect(page.locator('dialog')).toBeVisible();
    const button = await box(page, 'dialog button');
    for (const line of await page.locator('dialog .big svg').all()) {
      const r = await line.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
      expect(r.right, `${width}`).toBeLessThanOrEqual(width);
      expect(r.top, `${width}`).toBeGreaterThanOrEqual(button.bottom);
    }
  }
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});

test('the source panel leaves the words of its section free', async ({ page }) => {
  // A window higher than it is wide has the layout of a phone: there the house rises without a panel.
  for (const width of [840, 1000, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('about:blank');
    await page.goto('./#/ru/house');
    await ready(page);
    await expect(page.locator('.src')).toBeVisible();
    const words = await box(page, '[id="/ru/house"] .c');
    expect((await box(page, '.src')).left, `${width}`).toBeGreaterThan(words.right);
  }
});

test('a name becomes a house, lights the city, and goes on the receipt', async ({
  page,
  isMobile,
}) => {
  await page.goto('./#/');
  await ready(page);
  const field = page.locator('.on [name=name]');
  const build = page.locator('.on [data-b=ena5]');
  await build.click();
  await expect(page.locator('#enname-e')).toContainText('Write your name here');
  await expect(field).toBeFocused();
  await field.fill('Анна');
  // A phone has no form in its bar, so there the quiet way to it is open from the start.
  await expect(page.locator('.on [data-b=ena1]')).toBeVisible({ visible: isMobile });
  await build.click();
  // What has happened is said at once, and the house wears its name.
  await expect(page.locator('.how')).toContainText('8 bytes', { timeout: 500 });
  await expect(page.locator('.how')).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator('.mine')).toHaveText('Анна');
  // The words step aside while the house goes up, and come back with its address.
  const slab = page.locator('main.on .c').first();
  await expect(slab).toHaveClass(/gone/);
  await expect(slab).not.toHaveClass(/gone/, { timeout: 20_000 });
  await expect(page.locator('.on [role=status]')).toContainText('8 bytes');
  // The camera is home again: the house stands in sight, and the next step is offered.
  await expect(page.locator('.how')).toBeHidden();
  await expect(page.locator('.on [data-b=ena1]')).toBeVisible();
  await expect(page.locator('.mine')).toBeInViewport({ timeout: 10_000 });
  await page.reload();
  await ready(page);
  await expect(page.locator('.on .own')).toContainText('Анна');
  await expect(page.locator('.on tfoot tr').first()).toContainText(comma(file.length + 8));
});

test('a quarter on the receipt can be pressed: its line stays marked', async ({ page }) => {
  await page.goto('./#/receipt');
  await ready(page);
  const rows = page.locator('.w.on tbody tr:has(a)');
  const paint = (i: number) => rows.nth(i).evaluate((e) => getComputedStyle(e).backgroundColor);
  await rows.nth(1).locator('a').click();
  await expect.poll(() => paint(1)).toBe('rgb(255, 255, 255)');
  expect(await paint(3)).not.toBe('rgb(255, 255, 255)');
  const { height } = await rows.nth(3).evaluate((e) => e.getBoundingClientRect());
  expect(height).toBeGreaterThanOrEqual(32);
});

test('the event can be cut short, and scrolling brings the page back', async ({ page }) => {
  await page.goto('./#/ru/');
  await ready(page);
  await page.locator('.on [name=name]').fill('Ян');
  await page.keyboard.press('Enter');
  // The focus is on the button now, and even so nothing stands in front of the house.
  await expect(page.locator('main.on .c').first()).toHaveCSS('clip-path', /100%/);
  await page.waitForTimeout(1600);
  await page.keyboard.press('Shift');
  await expect(page.locator('main.on .c').first()).not.toHaveClass(/gone/);
  await page.evaluate(() => scrollTo(0, innerHeight * 1.6));
  await expect(page.locator('[id="/ru/street"] .c')).not.toHaveClass(/gone/);
});

test('price: the median page is almost 37 cities', async ({ page }) => {
  await page.goto('./#/pricing');
  await ready(page);
  await page.locator('.on [data-w="2412"]').click();
  await expect(page.locator('.on [data-o=c]')).toHaveText('36.8');
  // 2,412 kB × 100,000 visits is 241.2 GB, and 231.2 of them are paid.
  await expect(page.locator('.on [data-o=m]')).toHaveText('€18.50');
});

test('languages: the link wins, then the choice, then the browser', async ({ browser }) => {
  const c = await browser.newContext({ locale: 'ru-RU' });
  const p = await c.newPage();
  await p.goto('./');
  await expect(p).toHaveURL(/#\/ru\/$/);
  await expect(p.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Каждый');
  await p.locator('.on .lang').click();
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Every');
  await p.goto('about:blank');
  await p.goto('./');
  await expect(p.locator('html')).toHaveAttribute('lang', 'en');
  await p.goto('about:blank');
  await p.goto('./#/ru/docs');
  await expect(p.locator('html')).toHaveAttribute('lang', 'ru');
  await c.close();
});

test('unknown addresses lead to the empty plot', async ({ page }) => {
  await page.goto('./#/nowhere');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('0x194');
  const res = await page.goto('./no/such/page');
  expect(res?.status()).toBe(404);
  // The same file under a wrong path is still the whole site, and it knows that the path was wrong.
  await ready(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('0x194');
  await page.locator('.on [data-b=ene1]').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Every byte');
  await page.goto('./ru/no/such/page');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('0x194');
});

test('back and reload return to the line that was left', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  await page.evaluate(() => scrollTo(0, innerHeight * 4));
  const y = await page.evaluate(() => scrollY);
  await page.waitForTimeout(400);
  await page.reload();
  await ready(page);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1);
  await page.evaluate(() => (location.hash = '#/docs'));
  await expect(page.locator('main.on')).toHaveAttribute('data-p', 'docs');
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1);
});

test('turning the screen keeps the section', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'only a phone turns');
  await page.goto('./#/centre');
  await ready(page);
  await page.waitForTimeout(500);
  const slab = page.locator('[id="/centre"] .c');
  await expect(slab).toBeInViewport();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500);
  await expect(slab).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await expect(slab).toBeInViewport();
});

test('a section has its own address on any page', async ({ page }) => {
  await page.goto('./#/ru/byte');
  await ready(page);
  await expect(page.locator('main.on')).toHaveAttribute('data-p', 'docs');
  await expect(page.locator('.w[lang=ru] [name=byte]')).toBeInViewport();
});

test('works from a subfolder, as on a project page', async ({ page }) => {
  await page.goto('/64k/#/many');
  await ready(page);
  await page.locator('.on [data-b=ena6]').click();
  await expect(page).toHaveURL(/\/64k\/#\/deploy$/);
});

test('the city can be taken in hand, and it says how', async ({ page, isMobile }) => {
  await page.goto('./#/file');
  await ready(page);
  // The header of a phone has no room for this button, so the slab of the whole file has one.
  await page.locator(isMobile ? '.on .hold' : '.on .touch').click();
  await expect(page.locator('html')).toHaveClass(/free/);
  await expect(page.locator('.how')).toContainText('Drag the city');
  await expect(page.locator('.how')).toBeInViewport({ ratio: 0.98 });
  await page.waitForTimeout(700);
  const under = page.locator('.on .at');
  const was = await under.textContent();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(under).not.toHaveText(was ?? '');
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.click(width / 2, height * 0.45);
  await expect(page.locator('.src')).toBeVisible();
  await expect(page.locator('.how')).toBeHidden();
  // The first Escape closes the panel, the second one gives the page back.
  await page.keyboard.press('Escape');
  await expect(page.locator('.src')).toBeHidden();
  await expect(page.locator('html')).toHaveClass(/free/);
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).not.toHaveClass(/free/);
  await page.locator(isMobile ? '.on .hold' : '.on .touch').click();
  await page.locator('.on .touch').click();
  await expect(page.locator('html')).not.toHaveClass(/free/);
  await expect(page.locator('.how')).toBeHidden();
});

test('two frames of the same moment do not blind the city', async ({ page }) => {
  // A browser may give one time to two frames. Divided by nothing, the print once stayed white.
  await page.addInitScript(() => {
    const next = window.requestAnimationFrame.bind(window);
    let n = 0;
    let last = 0;
    window.requestAnimationFrame = (f) => next((t) => f((last = ++n % 5 ? t : last)));
  });
  await page.goto('./#/plan');
  await ready(page);
  await page.waitForTimeout(1500);
  const png = (await page.locator('#city').screenshot()).toString('base64');
  const black = await page.evaluate(async (png) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 200;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.drawImage(img, 0, 0, 200, 200);
    const { data } = g.getImageData(0, 0, 200, 100);
    return data.filter((v, i) => i % 4 === 0 && v < 128).length / 20000;
  }, png);
  expect(black).toBeGreaterThan(0.15);
});

test('the city comes back after the graphics card has been away', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  const pixel = () =>
    page.evaluate(async () => {
      const c = document.querySelector('canvas') as HTMLCanvasElement;
      const gl = c.getContext('webgl2') as WebGL2RenderingContext;
      await new Promise((ok) => requestAnimationFrame(ok));
      gl.finish();
      return !!gl.getParameter(gl.CURRENT_PROGRAM) && !gl.isContextLost();
    });
  expect(await pixel()).toBe(true);
  await page.evaluate(async () => {
    const c = document.querySelector('canvas') as HTMLCanvasElement;
    const lose = c.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    await new Promise((ok) => setTimeout(ok, 300));
    lose?.restoreContext();
  });
  // The program is in use again only when the page has finished building it.
  await expect.poll(pixel).toBe(true);
});

test('a hand turns the scene sideways, and only a click opens a byte', async ({
  page,
  isMobile,
}) => {
  await page.goto('./#/code');
  await ready(page);
  await page.waitForTimeout(1800);
  const at = page.locator('.on .at');
  const was = await at.textContent();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.move(width * 0.3, height * 0.4);
  await page.mouse.down();
  await page.mouse.move(width * 0.6, height * 0.4, { steps: 8 });
  await page.mouse.up();
  await expect(at).not.toHaveText(was ?? '');
  await expect(page.locator('.src')).toBeHidden();
  // WebKit for Linux sends no click after the tap of a test, so the click is sent by itself.
  await page.mouse.click(width * (isMobile ? 0.5 : 0.3), height * (isMobile ? 0.4 : 0.5));
  await expect(page.locator('.src')).toBeVisible();
});

test('a slab is either whole or rolled up, wherever the page stops', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  // The first visit has a way in, and this is not about it.
  await page.waitForTimeout(1600);
  // And there is something to read at every stop, or the visitor thinks that the page is over.
  const cut = await page.evaluate(async () => {
    const bad: string[] = [];
    const end = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y < end; y += innerHeight * 0.37) {
      scrollTo(0, y);
      await new Promise((ok) => setTimeout(ok, 260));
      const open = document.querySelectorAll<HTMLElement>('.w.on main.on .c:not(.gone)');
      if (!open.length) bad.push(`no words at ${Math.round(y)}`);
      for (const c of open) {
        const { top, bottom } = c.getBoundingClientRect();
        // Only a slab taller than the screen may move with the page, while it is being read.
        const off = Math.abs(top - parseFloat(c.style.top)) > 3;
        if (c.style.top && (off || top < 46 || bottom > innerHeight + 3))
          bad.push(`${c.parentElement?.id} at ${Math.round(y)}: ${top} to ${bottom}`);
      }
    }
    return bad;
  });
  expect(cut).toEqual([]);
});

test('without JavaScript both languages can be read', async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false });
  const p = await c.newPage();
  await p.goto('./');
  await expect(p.getByRole('heading', { name: 'Every byte is a house' })).toBeVisible();
  await expect(p.getByRole('heading', { name: 'Каждый байт это дом' })).toBeVisible();
  await expect(p.getByText(comma(file.length)).first()).toBeVisible();
  await c.close();
});

test('without WebGL the city is printed as a plan', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
      return kind === 'webgl2' ? null : Reflect.apply(get, this, [kind]);
    } as typeof get;
  });
  await page.goto('./#/');
  await ready(page);
  await expect(page.locator('.on .flat')).toBeVisible();
  await page.waitForTimeout(1500);
  const shades = await page.evaluate(() => {
    const c = document.querySelector('canvas') as HTMLCanvasElement;
    const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data ?? [];
    let dark = 0;
    for (let i = 0; i < d.length; i += 4) dark += d[i] ? 0 : 1;
    return dark / (d.length / 4);
  });
  expect(shades).toBeGreaterThan(0.1);
  expect(shades).toBeLessThan(0.9);
});

test('with storage forbidden everything still works', async ({ page }) => {
  await page.addInitScript(() => {
    for (const k of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, k, {
        get() {
          throw new DOMException('denied', 'SecurityError');
        },
      });
  });
  await page.goto('./#/');
  await ready(page);
  await page.locator('.on [name=name]').fill('Ann');
  await page.locator('[data-b=ena5]').click();
  await expect(page.locator('.on [role=status]')).toContainText('3 bytes');
});

test('reduced motion: the picture stands still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/');
  await ready(page);
  await page.waitForTimeout(900);
  const a = await page.screenshot();
  await page.waitForTimeout(600);
  expect((await page.screenshot()).equals(a)).toBe(true);
});

test('the first visit has a way in, and it holds nobody', async ({ page }) => {
  await page.goto('./#/', { waitUntil: 'commit' });
  await expect(page.locator('.on main.on h1')).toBeInViewport();
  await page.evaluate(() => scrollBy(0, 400));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(400);
});

test('the first paint has a city, and no words in the wrong language', async ({ page }) => {
  // The page as it is on a slow network: everything has arrived but the script.
  const body = text.slice(0, text.indexOf('<script>'));
  await page.route('**/*', (r) => r.fulfill({ body, contentType: 'text/html' }));
  await page.goto('./#/ru/');
  expect(await page.locator('.w:visible').count()).toBe(0);
  const far = page.locator('#far path');
  await expect(far).toHaveCSS('fill', 'rgb(0, 0, 0)');
  const [wide, high] = await far.evaluate((e) => {
    const { width, height } = e.getBoundingClientRect();
    return [width / innerWidth, height / innerHeight];
  });
  expect(wide).toBeGreaterThan(0.4);
  expect(high).toBeGreaterThan(0.1);
});

test('the language changes in place: scroll, form and history stay', async ({ page }) => {
  await page.goto('./#/byte');
  await ready(page);
  await page.evaluate(() => ((window as unknown as { same: boolean }).same = true));
  await page.locator('.w[lang=en] [name=byte]').fill('Ann');
  await page.locator('.on .lang').click();
  await expect(page).toHaveURL(/#\/ru\/byte$/);
  await expect(page.locator('.w[lang=ru] [name=byte]')).toHaveValue('Ann');
  await expect(page.locator('.w[lang=ru] [name=byte]')).toBeInViewport();
  await expect(page.locator('.on .lang')).toBeFocused();
  await expect(page.locator('main .tag')).toContainText('→');
  await expect(page.locator('[role=status][lang=ru]')).toHaveText('Русский');
  await expect(page.locator('.on [data-b=ruc2]')).toContainText('Найти');
  await page.goBack();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.w[lang=en] [name=byte]')).toBeInViewport();
  await expect(page.locator('.on [data-b=enc2]')).toContainText('Go');
  expect(await page.evaluate(() => (window as unknown as { same: boolean }).same)).toBe(true);
});

test('the menu can be turned back halfway and returns the focus', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  const button = page.locator('.on .menu');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
});

for (const path of ['', 'pricing', 'docs', 'deploy', '404'])
  for (const lang of ['', 'ru/'])
    test(`axe finds nothing: /${lang}${path}`, async ({ page }) => {
      await page.goto(`./#/${lang}${path}`);
      await ready(page);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    });

const SIZES = '1920x1080 1440x900 1280x720 1200x550 768x1024 390x844 360x740 320x640'.split(' ');
test('no sideways scroll at any size, in both languages', async ({ page }) => {
  // Eighty page loads: a busy machine needs more than the usual limit.
  test.setTimeout(150_000);
  for (const size of SIZES) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    for (const path of [
      '',
      'pricing',
      'docs',
      'deploy',
      '404',
      'ru/',
      'ru/pricing',
      'ru/docs',
      'ru/deploy',
      'ru/404',
    ]) {
      await page.goto(`./#/${path}`);
      const over = await page.evaluate(() => {
        const wide = document.documentElement.scrollWidth - innerWidth;
        const out = [...document.querySelectorAll('.on main.on *')].filter(
          (e) => !e.closest('.v') && e.getBoundingClientRect().right > innerWidth + 1,
        );
        return wide > 0 ? 'scroll' : (out[0]?.outerHTML.slice(0, 90) ?? '');
      });
      expect(over, `${size} ${path}`).toBe('');
    }
  }
});
