import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, transform } from 'esbuild';
import { minify, type FormatOptions, type MinifyOptions } from 'terser';
import ts from 'typescript';
import { hex } from '../src/city/bytes-format.ts';
import { split } from '../src/city/parts.ts';
import { en, type Copy } from '../src/content/en.ts';
import { page } from '../src/content/page.ts';
import { ru } from '../src/content/ru.ts';

/** The part of the minifier's own tree that is read here. */
type Tree = { ast: { variables: Map<string, { references: unknown[] }> } };

/**
 * `function name(a) {}` is eight bytes longer than `name = (a) => {}`, and the script has some
 * seventy of them. A function called before its own line would not be there yet, so in the source
 * they stand in the order in which they are needed.
 */
function arrows(code: string): string {
  let out = '';
  let from = 0;
  for (const s of ts.createSourceFile('a.js', code, ts.ScriptTarget.Latest).statements) {
    if (!ts.isFunctionDeclaration(s) || !s.body || !s.name) continue;
    const start = code.indexOf(s.modifiers ? 'async' : 'function', s.pos);
    const args = code.slice(s.parameters.pos, s.parameters.end);
    out += `${code.slice(from, start)}var ${s.name.text}=${s.modifiers ? 'async' : ''}(${args})=>${code.slice(s.body.pos, s.end)};`;
    from = s.end;
  }
  return out + code.slice(from);
}

const LIMIT = 65536;
/** The source panel cuts lines around the chosen byte, so they may be long, but not endless. */
const LINE = 1200;
const at = (p: string) => new URL('../' + p, import.meta.url);
const size = (s: string) => new TextEncoder().encode(s).length;

/** Words of the shader language. Every other name in the shader is ours and may be short. */
const GLSL = new Set(
  'define float vec2 vec3 vec4 ivec2 uvec2 uvec4 int uint bool usampler2D uniform const out precision highp void main return if else for continue true false sin cos exp exp2 log log2 sqrt ceil pow abs min max mix sign step smoothstep clamp floor fract mod dot length normalize equal texelFetch gl_FragCoord roofs D'.split(
    ' ',
  ),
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
  coarse: '[8].y',
  lamp: '[9]',
  wave: '[10]',
};

/** Words of the language itself that repeat too often to be written out. */
const TERSE =
  'float vec3 vec2 ivec2 smoothstep floor fract texelFetch int bool return if else abs min max length'.split(
    ' ',
  );

/** Single letters first, then pairs. Lower case belongs to the variables of the shader itself. */
const LETTERS = 'ABCEFGHIJKLMNOPQRSTUVWXYZ';
const names = [
  ...LETTERS,
  'u',
  '_',
  ...[...LETTERS].map((c) => c + '_'),
  ...[...LETTERS].map((c) => c + '0'),
];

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
    .trim();
  // The most frequent names get the shortest ones. A name that lives in one function may be the
  // same as a name of another function: only the words that meet in one place must differ.
  const count = new Map<string, number>();
  const homes = new Map<string, Set<number>>();
  code.split(/(?<=\})(?=(?!else)\w+ \w+\()/).forEach((part, i, { length }) => {
    for (const [w] of part.matchAll(/(?<![.\w])[A-Za-z_]\w+/g)) {
      if (GLSL.has(w) && !TERSE.includes(w)) continue;
      count.set(w, (count.get(w) ?? 0) + 1);
      const all = TERSE.includes(w) || !i ? Array.from({ length }, (_, k) => k) : [i];
      homes.set(w, new Set([...(homes.get(w) ?? []), ...all]));
    }
  });
  const given = new Map<string, string>();
  for (const [w] of [...count].sort((a, b) => b[1] - a[1])) {
    const mine = [...(homes.get(w) ?? [])];
    const taken = [...given].filter(([o]) => mine.some((k) => homes.get(o)?.has(k)));
    given.set(w, names.find((n) => !taken.some(([, t]) => t === n)) ?? w);
  }
  const to = (w: string) => given.get(w) ?? w;
  const words = TERSE.map((w) => `#define ${to(w)} ${w}\n`);
  const body = code
    .replace(/(?<![.\w]|precision highp )[A-Za-z_]\w+/g, to)
    .replace(/(.{300,400}?[;{}])/g, '$1\n')
    .trim();
  return `${version}\n${words.join('')}${body}`;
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
    format: 'esm',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'inline',
    // Our own property names, none of which the browser or a string knows.
    mangleProps:
      /^(phone|calm|built|held|rise|rebuild|parts|hand|page|root|scene|pose|bank|hot|sel|dirty|yaw|pitch|dist|lens|night|cities|lines|calls|badName|badRepo|badRegion|badByte|units|steps|offline|busy|names|weight|lodge|wake|again|empty|range|text|bytes|acts|still|eye|fwd|sun|char|free|prev|next|over|bit|rows|right|roll|side|head|brush|haste|lamp|bare|slab|chosen|tongue|sheet|jump|wave|near|away|loud|lost)$/,
    lineLimit: LINE,
    define: { FRAG: 'FRAG' },
  });
  // A second pass finds what the first one leaves. The marks of the quarters survive it.
  // `Math.` is written some ninety times, so its functions get names of their own.
  const used = new Set<string>();
  const short = js.outputFiles[0].text
    .replace(/(?<![.\w])(innerHeight|innerWidth|devicePixelRatio)\b/g, 'window.$1')
    .replace(/\bMath\.(\w+)/g, (_, k) => {
      used.add(k);
      return `$${k}`;
    });
  const own = [...used].map((k) => `${k}:$${k}`).join();
  // The browser's own long names are written once and looked up by a short one after that.
  const often = [...new Set(short.match(/(?<=\.)[a-z]\w{4,}/gi))].filter((k) => {
    const times = short.split(new RegExp(`\\.${k}\\b`)).length - 1;
    return times * (k.length - 3) > k.length + 4;
  });
  const terse = short.replace(/(\?)?\.([a-z]\w{4,})\b/gi, (whole, q, k) =>
    often.includes(k) ? `${q ? '?.' : ''}[_${k}]` : whole,
  );
  // The same for the few globals that stand in the script everywhere.
  const world = ['document', 'window', 'location'];
  const global = new RegExp(`(?<![.\\w"'\`-])(${world.join('|')})\\b(?!["'\`:-])`, 'g');
  const keys = `const[${world.map((k) => '$' + k)}]=[${world}],[${often.map((k) => '_' + k)}]="${often.join(' ')}".split(" ");`;
  const whole = arrows(`const{${own}}=Math;${keys}${terse.replace(global, '$$$1')}`);
  const squeeze = (more: MinifyOptions) =>
    minify(whole, {
      ecma: 2020,
      toplevel: true,
      compress: {
        passes: 6,
        unsafe: true,
        unsafe_arrows: true,
        unsafe_math: true,
        keep_fargs: false,
        pure_getters: true,
        hoist_props: false,
        unsafe_methods: true,
        unsafe_comps: true,
        sequences: false,
        booleans_as_integers: true,
      },
      ...more,
    });
  // The names of the script itself are given twice. The first time only shows how often each one
  // is used. The second time the most frequent ones get the single letters.
  const first = await squeeze({ format: { ast: true, code: false } as FormatOptions });
  const uses = [...(first as unknown as Tree).ast.variables].map(([name, { references }]) => ({
    name,
    n: references.length,
  }));
  const single = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$_'];
  const props = Object.fromEntries(
    uses
      .sort((a, b) => b.n - a.n)
      .slice(0, single.length)
      .map(({ name }, i) => ['$' + name, single[i]]),
  );
  const { code = '' } = await squeeze({
    nameCache: { vars: { props } },
    format: { comments: /^!=/, max_line_len: LINE },
  });
  const head = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name=color-scheme content=light><title>${en.title}</title>
<meta name=description property=og:description content="Hosting for small sites. This page is a city built from its own bytes.">
`;
  // The plots around 0x194 stay low on purpose: that is where the 404 page stands.
  const lot = `<!--0x194 is kept empty`.padEnd(0x1d0 - size(head) - 3) + '-->\n';
  const icon = `<link rel=icon href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'><path d='M0 0h8v8H7V4H6v4H5V2H3v6H2V5H1v3H0z'/></svg>">\n`;
  // The picture that messengers show beside a link. It is a file of its own: the page neither loads
  // it nor counts it.
  const share = `<meta property=og:title content="${en.title}"><meta property=og:image content=https://samandarmansurkhodjaev2713.github.io/64k/cover.jpg><meta name=twitter:card content=summary_large_image>\n`;
  // The towers of the first paint are the letters of the first line. The last three bits of a
  // letter are the height of its tower, and a space is a street. They stand in the right half, as
  // the real ones do, on the line where the water begins.
  let height = 0;
  const towers = [...`${en.top.h}|`].map((c) => {
    const was = height;
    height = /[| ]/.test(c) ? 0 : 2 + (c.charCodeAt(0) & 7);
    return `v${was - height}h1`;
  });
  const lead =
    `<svg id=far fill=none viewBox="-21 -29 42 50" preserveAspectRatio=none><path d="M0 0${towers.join('')}"/></svg>` +
    '<canvas id=city aria-hidden=true></canvas><svg id=lead></svg>\n';
  const body = (t: Copy, lang: 'en' | 'ru') => page(t, lang) + '\n';
  const raw = `${head}${lot}${icon}${share}<!--=styles--><style>${css.code
    .trim()
    .replace(/--(i|p)(nk|aper)\b/g, '--$1')
    .replace(/(--\w): /g, '$1:')
    // Only plus and minus need their spaces inside calc().
    .replace(/ ([*/]) /g, '$1')
    .replace(/, /g, ',')}</style>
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
  copyFileSync(at('docs/media/share.jpg'), at('dist/cover.jpg'));
  const n = size(html);
  for (const p of split(html, n, LIMIT)) console.log(p.name.padEnd(10), hex(p.a), p.b - p.a);
  console.log(`index.html ${n} of ${LIMIT} bytes`);
  return n;
}

if (import.meta.main && (await write()) > LIMIT) {
  console.error('One byte over the limit is too many.');
  process.exit(1);
}
