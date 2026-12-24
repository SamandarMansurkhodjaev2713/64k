import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, transform } from 'esbuild';
import { minify } from 'terser';
import { hex } from '../src/city/bytes-format.ts';
import { split } from '../src/city/parts.ts';
import { en, type Copy } from '../src/content/en.ts';
import { page } from '../src/content/page.ts';
import { ru } from '../src/content/ru.ts';

const LIMIT = 65536;
/** The source panel cuts lines around the chosen byte, so they may be long, but not endless. */
const LINE = 480;
const at = (p: string) => new URL('../' + p, import.meta.url);
const size = (s: string) => new TextEncoder().encode(s).length;

/** Names inside the shader that nobody outside it uses, longest first. */
const SHORT =
  'ALIVE alive warm dot_ foot high lift roof turned grown bayer steps along paved plot cell edge walk hash side road glow part fine line pane front TALL GAP in_ far lit rim hit way car top passed'.split(
    ' ',
  );

/** Where each value sits in the shader's array D, in the order `gl.ts` sends them. */
const PLACE: Record<string, string> = {
  eye: '[0]',
  right: '[1]',
  up: '[2]',
  fwd: '[3]',
  sun: '[4]',
  res: '[5].xy',
  lens: '[5].z',
  shift: '[6].xy',
  night: '[6].z',
  time: '[7].x',
  cities: '[7].y',
  built: '[7].z',
  land: '[8].x',
  lamp: '[9]',
  wave: '[10]',
};

/** Words of the language itself that repeat too often to be written out. */
const TERSE = { float: 'F', vec3: 'V', vec2: 'W', ivec2: 'I', uvec4: 'U' };

/** The shader without comments, spaces and long names. It stands in the page as one string. */
function shader(): string {
  const [version, ...rest] = readFileSync(at('src/city/city.frag'), 'utf8').split('\n');
  const code = rest
    .join('\n')
    .replace(/\/\/.*$/gm, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{}();,=+\-*/<>?:&|!^%]) ?/g, '$1')
    .replace(/\bres\.y\b/g, 'D[5].y')
    .replace(/(?<!\.)\b[a-z]+\b/g, (w) => (w in PLACE ? 'D' + PLACE[w] : w))
    .replace(/(?<!precision highp )\b\w+\b/g, (w) => TERSE[w as keyof typeof TERSE] ?? w)
    .replace(/\b[A-Za-z_]+\b/g, (w) => {
      const i = SHORT.indexOf(w);
      return i < 0 ? w : 'Z' + String.fromCharCode(65 + i + (i > 25 ? 6 : 0));
    })
    .replace(/(.{70,110}?[;{}])/g, '$1\n')
    .trim();
  const words = Object.entries(TERSE).map(([k, v]) => `#define ${v} ${k}\n`);
  return `${version}\n${words.join('')}${code}`;
}

/** Short Russian words and numbers must not hang at the end of a line. */
const bind = (s: string) =>
  s
    .replace(/(^|[\s(])([а-яё]{1,2}|не|что|№) /gi, '$1$2\u00a0')
    .replace(/(\d) (?=\d|[а-яё€])/gi, '$1\u00a0');
const tie = <T>(v: T): T =>
  (typeof v === 'string'
    ? /^#|<|"/.test(v)
      ? v
      : bind(v)
    : Array.isArray(v)
      ? v.map(tie)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tie(x)]))
        : v) as T;

export async function make(): Promise<string> {
  const css = await transform(readFileSync(at('src/style.css'), 'utf8'), {
    loader: 'css',
    minify: true,
    lineLimit: LINE,
    target: ['chrome120', 'safari16'],
  });
  const js = await build({
    entryPoints: [at('src/main.ts').pathname],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'inline',
    // Our own property names, none of which the browser or a string knows.
    mangleProps:
      /^(phone|calm|built|held|rise|approx|rebuild|parts|hand|page|root|scene|pose|bank|hot|sel|dirty|yaw|pitch|dist|lens|night|cities|lines|calls|badName|badRepo|badRegion|badByte|units|steps|offline|busy|names|weight|lodge|wake|again|empty|range|text|bytes|acts|still|eye|fwd|sun|char|free|prev|next|over|bit|rows|right|roll|side|head)$/,
    lineLimit: LINE,
    define: { FRAG: 'FRAG' },
  });
  // A second pass finds what the first one leaves. The marks of the quarters survive it.
  // `Math.` is written some ninety times, so its functions get names of their own.
  const used = new Set<string>();
  const short = js.outputFiles[0].text.replace(/\bMath\.(\w+)/g, (_, k) => {
    used.add(k);
    return `$${k}`;
  });
  const own = [...used].map((k) => `${k}:$${k}`).join();
  const { code = '' } = await minify(`const{${own}}=Math;${short}`, {
    ecma: 2020,
    toplevel: true,
    compress: {
      passes: 6,
      unsafe: true,
      unsafe_arrows: true,
      unsafe_math: true,
      keep_fargs: false,
      pure_getters: true,
    },
    format: { comments: /^!=/, max_line_len: LINE },
  });
  const head = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${en.title}</title>
<meta name=description content="Hosting for small sites. This page is a city built from its own bytes.">
`;
  // The plots around 0x194 stay low on purpose: that is where the 404 page stands.
  const lot = `<!--0x194 is kept empty`.padEnd(0x1d0 - size(head) - 3) + '-->\n';
  const icon = `<link rel=icon href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M0 0h8v8H7V4H6v4H5V2H3v6H2V5H1v3H0z'/%3E%3C/svg%3E">\n`;
  const lead = '<canvas id=city aria-hidden=true></canvas><svg id=lead aria-hidden=true></svg>\n';
  const body = (t: Copy, lang: 'en' | 'ru') => page(t, lang) + '\n';
  const raw = `${head}${lot}${icon}<!--=styles--><style>${css.code
    .trim()
    .replace(/--(i|p)(nk|aper)\b/g, '--$1')
    .replace(/(--\w): /g, '$1:')}</style>
<!--=english--><body>${lead}${body(en, 'en')}<!--=russian-->${body(tie(ru), 'ru')}<script>/*!=shader*/const FRAG=\`${shader()}\`;
${code.trim()}</script>`;

  // The page states its own weight, and the statement has a weight too: repeat until it holds.
  let out = raw;
  // Near a round number there may be no answer: 999 bytes free takes less ink than 1,000.
  // Then a space is added until there is one.
  let pad = 0;
  for (let i = 1, was = ''; out !== was; i++) {
    if (i % 12 === 0) pad++;
    was = out;
    const parts = split(was, size(was), LIMIT);
    const cut = raw.indexOf('<!--=russian-->');
    const fill = (s: string, locale: string) =>
      s.replace(/\{(from:)?(\w+)\}/g, (all, from, name) => {
        const p = parts.find((q) => q.name === name);
        const n = name === 'size' ? size(was) : p ? p.b - p.a : NaN;
        return Number.isNaN(n) ? all : from ? hex(p?.a ?? 0) : n.toLocaleString(locale);
      });
    const end = raw.indexOf('<script>');
    out =
      fill(raw.slice(0, cut), 'en-US') +
      fill(raw.slice(cut, end), 'ru-RU') +
      ' '.repeat(pad) +
      raw.slice(end);
  }
  return out;
}

export async function write(): Promise<number> {
  const html = await make();
  mkdirSync(at('dist'), { recursive: true });
  writeFileSync(at('dist/index.html'), html);
  // A static host answers unknown addresses with this copy, byte for byte the same page.
  copyFileSync(at('dist/index.html'), at('dist/404.html'));
  writeFileSync(at('dist/.nojekyll'), '');
  const n = size(html);
  for (const p of split(html, n, LIMIT)) console.log(p.name.padEnd(10), hex(p.a), p.b - p.a);
  console.log(`index.html ${n} of ${LIMIT} bytes`);
  return n;
}

if (import.meta.main && (await write()) > LIMIT) {
  console.error('One byte over the limit is too many.');
  process.exit(1);
}
