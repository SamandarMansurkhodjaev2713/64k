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

/** The city is ready when the buttons know their own weight. */
const ready = (page: Page) => expect(page.locator('.on [data-b] small').first()).toBeAttached();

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

test('mouse: from the city to a finished deploy', async ({ page, isMobile }) => {
  // On a phone the first screen has only the field for a name.
  await page.goto(isMobile ? './#/many' : './#/');
  await ready(page);
  await page.locator(`.on [data-b=${isMobile ? 'ena6' : 'ena1'}]`).click();
  await expect(page).toHaveURL(/#\/deploy$/);
  const go = page.locator('[data-b=end1]');
  await go.click();
  await expect(page.locator('#enrepo-e')).toContainText('owner/name');
  await expect(page.locator('#enrepo')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#enrepo').fill('ann/site');
  await go.click();
  await expect(go).toBeDisabled();
  await expect(page.locator('.on .log .yes')).toContainText('Deployed', { timeout: 15_000 });
  await expect(go).toBeEnabled();
  // The answer is on the screen together with the headline, which the header does not cover.
  await expect(page.locator('.on .log .yes')).toBeInViewport({ ratio: 0.98 });
  const top = await page.locator('main.on h1 svg').evaluate((e) => e.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(47);
});

test('a heavy page is stopped, and an outage is explained', async ({ page }) => {
  await page.goto('./#/deploy');
  await ready(page);
  for (const [repo, answer] of [
    ['ann/heavy', 'one byte over'],
    ['offline/site', 'Nothing has changed'],
  ]) {
    const go = page.locator('[data-b=end1]');
    await page.locator('#enrepo').fill(repo);
    await go.click();
    await expect(page.locator('.on .log .no')).toContainText(answer, { timeout: 15_000 });
    await expect(go).toContainText('Back to the form');
    await go.click();
    await expect(page.locator('#enrepo')).toBeFocused();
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
  await page.locator('#enbyte').fill('nonsense');
  await page.keyboard.press('Enter');
  await expect(page.locator('#enbyte-e')).toContainText('0x3A2F');
  await page.locator('#enbyte').fill('0x0002');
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
  for (const width of [768, 1000, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('about:blank');
    await page.goto('./#/ru/house');
    await ready(page);
    await expect(page.locator('.src')).toBeVisible();
    const words = await box(page, '[id="/ru/house"] .c');
    expect((await box(page, '.src')).left, `${width}`).toBeGreaterThan(words.right);
  }
});

test('a name becomes a house, lights the city, and goes on the receipt', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  const field = page.locator('.on [name=name]');
  const build = page.locator('.on [data-b=ena5]');
  await build.click();
  await expect(page.locator('#enname-e')).not.toBeEmpty();
  await field.fill('Анна');
  await build.click();
  // The words step aside while the house goes up, and come back with its address.
  const slab = page.locator('main.on .c').first();
  await expect(slab).toHaveClass(/gone/);
  await expect(slab).not.toHaveClass(/gone/, { timeout: 20_000 });
  await expect(page.locator('.on [role=status]')).toContainText('8 bytes');
  await page.reload();
  await ready(page);
  await expect(page.locator('.on .own')).toContainText('Анна');
  await expect(page.locator('.on tfoot tr').first()).toContainText(comma(file.length + 8));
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
  // The same file under a wrong path is still the whole site.
  await ready(page);
  await expect(page.locator('html')).toHaveClass(/js/);
});

test('a section has its own address on any page', async ({ page }) => {
  await page.goto('./#/ru/byte');
  await ready(page);
  await expect(page.locator('main.on')).toHaveAttribute('data-p', 'docs');
  await expect(page.locator('#rubyte')).toBeInViewport();
});

test('works from a subfolder, as on a project page', async ({ page }) => {
  await page.goto('/64k/#/many');
  await ready(page);
  await page.locator('.on [data-b=ena6]').click();
  await expect(page).toHaveURL(/\/64k\/#\/deploy$/);
});

test('the city can be taken in hand and a click opens a byte', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone turns the scene with a finger instead');
  await page.goto('./#/centre');
  await ready(page);
  await page.locator('.on .touch').click();
  await expect(page.locator('html')).toHaveClass(/free/);
  await page.waitForTimeout(700);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.click(width / 2, height * 0.6);
  await expect(page.locator('.src')).toBeVisible();
  await page.locator('.src button').nth(2).click();
  await page.locator('.on .touch').click();
  await expect(page.locator('html')).not.toHaveClass(/free/);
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
  if (isMobile) await page.touchscreen.tap(width / 2, height * 0.4);
  else await page.mouse.click(width * 0.3, height * 0.5);
  await expect(page.locator('.src')).toBeVisible();
});

test('a slab is either whole or rolled up, wherever the page stops', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  // The first slab falls from the sky on a first visit.
  await page.waitForTimeout(1600);
  const cut = await page.evaluate(async () => {
    const bad: string[] = [];
    const end = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y < end; y += innerHeight * 0.37) {
      scrollTo(0, y);
      await new Promise((ok) => setTimeout(ok, 260));
      for (const c of document.querySelectorAll<HTMLElement>('main.on .c:not(.gone)')) {
        const { top, bottom } = c.getBoundingClientRect();
        // Only a slab taller than the screen may pass under the header, while it is being read.
        if (c.style.position && (top < 46 || bottom > innerHeight + 1))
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

test('the first visit has a way in, and any key finishes it', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.locator('html')).toHaveClass(/in/);
  await expect(page.locator('.on main.on h1')).toBeInViewport();
  await page.keyboard.press('Shift');
  await expect(page.locator('html')).not.toHaveClass(/\bin\b/);
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/\bin\b/);
});

test('the language changes in place: scroll, form and history stay', async ({ page }) => {
  await page.goto('./#/byte');
  await ready(page);
  await page.evaluate(() => ((window as unknown as { same: boolean }).same = true));
  await page.locator('#enbyte').fill('Ann');
  await page.locator('.on [data-lang]').click();
  await expect(page).toHaveURL(/#\/ru\/byte$/);
  await expect(page.locator('#rubyte')).toHaveValue('Ann');
  await expect(page.locator('#rubyte')).toBeInViewport();
  await expect(page.locator('.on [data-lang]')).toBeFocused();
  await expect(page.locator('.tag')).toContainText('→');
  await expect(page.locator('[role=status][lang=ru]')).toHaveText('Русский');
  await expect(page.locator('.on [data-b=ruc2]')).toContainText('Найти');
  await page.goBack();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#enbyte')).toBeInViewport();
  await expect(page.locator('.on [data-b=enc2]')).toContainText('Go');
  expect(await page.evaluate(() => (window as unknown as { same: boolean }).same)).toBe(true);
});

test('the menu can be turned back halfway and returns the focus', async ({ page }) => {
  await page.goto('./#/');
  await ready(page);
  const button = page.locator('.on [data-menu]');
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
