import type { Copy } from './en.ts';

/** Two-digit names keep every button's own address unique in the file. */
type Button = { id: string; text: string; href?: string; quiet?: boolean };

/**
 * The whole site in one language, as plain HTML. It is read at build time and also by the
 * script, which looks the elements up in the page's own source.
 */
export function page(t: Copy, lang: 'en' | 'ru'): string {
  const at = lang === 'ru' ? '#/ru' : '#';
  const id = (s: string) => (at + '/' + s).slice(1);
  const link = (s: string) => `${at}/${s}`;
  const h = (n: 1 | 2, s: string) =>
    `<h${n}>${s.replaceAll('/', '<wbr>').replaceAll('|', ' <br>')}</h${n}>`;
  const p = (s: string, cls = '') => `<p${cls && ` class=${cls}`}>${s}</p>`;
  const button = (b: Button) => {
    const key = `data-b="${lang}${b.id}"`;
    const cls = b.quiet ? ' class=q' : '';
    return b.href
      ? `<a${cls} ${key} href="${b.href}">${b.text}</a>`
      : `<button${cls} ${key}>${b.text}</button>`;
  };
  const row = (...b: Button[]) => `<div class=go>${b.map(button).join('')}</div>`;
  const scene = (name: string, cls: string, inner: string) =>
    `<section id="${id(name)}" class="${cls}"><div class=c>${inner}</div></section>`;
  const main = (name: string, inner: string) => `<main data-p="${name}">\n${inner}\n</main>`;
  const field = (name: string, label: string, attrs: string) =>
    `<label for=${lang + name}>${label}</label><input id=${lang + name} name=${name} ${attrs} autocomplete=off aria-describedby=${lang + name}-e><p class=err id=${lang + name}-e role=alert></p>`;
  const deploy = (n: string) => ({ id: n, text: t.top.a, href: link('deploy') });

  const names = Object.entries(t.receipt.names)
    .map(
      ([k, v]) =>
        `<tr><th scope=row><a href="#" data-q=${k}>${v}</a><td data-from=${k}>{from:${k}}<td data-n=${k}>{${k}}`,
    )
    .join('\n');

  const home = [
    scene(
      '',
      't l',
      h(1, t.top.h) +
        p(t.top.p, 'lede') +
        row(deploy('a1'), { id: 'a2', text: t.top.b, href: link('pricing'), quiet: true }) +
        p(t.top.hint, 'hint') +
        p(t.top.flat, 'flat'),
    ),
    scene('street', 'n m', h(2, t.street.h) + p(t.street.p) + p(t.street.q)),
    scene('plan', 'r', h(2, t.plan.h) + p(t.plan.p) + p(t.plan.q)),
    scene(
      'house',
      lang === 'ru' ? 'l' : 'n l',
      h(2, t.house.h) + p(t.house.p) + p(t.house.q, 'hint'),
    ),
    scene('code', 'n r', h(2, t.code.h) + p(t.code.p) + p(t.code.q)),
    scene(
      'centre',
      't m',
      h(2, t.centre.h) +
        p(t.centre.p) +
        row({ id: 'a3', text: t.centre.a, href: lang === 'ru' ? '#/' : '#/ru/', quiet: true }),
    ),
    scene(
      'receipt',
      'n l',
      h(2, t.receipt.h) +
        p(t.receipt.p) +
        `<table><thead><tr><th scope=col>${t.receipt.part}<th scope=col>${t.receipt.from}<th scope=col>${t.receipt.bytes}</thead><tbody>${names}
<tr class=own hidden><th scope=row>${t.receipt.house} <span></span><td><td></tbody><tfoot><tr><th scope=row>${t.receipt.total}<td><td data-n=size>{size}<tr><th scope=row>${t.receipt.left}<td data-from=free>{from:free}<td data-n=free>{free}</tfoot></table>` +
        p(t.receipt.q),
    ),
    scene(
      'many',
      't r',
      h(2, t.many.h) +
        p(t.many.p) +
        `<p><a href="https://almanac.httparchive.org/en/2025/page-weight">${t.many.src}</a></p>` +
        row({ id: 'a4', text: t.many.a, href: link('pricing') }),
    ),
    scene(
      'lot',
      'n l',
      h(2, t.lot.h) +
        p(t.lot.p) +
        `<form data-f=name novalidate>${field('name', t.lot.label, 'maxlength=16')}${row({ id: 'a5', text: t.lot.go })}<p class=hint role=status>${t.lot.stay}</p></form>` +
        row({ ...deploy('a6'), quiet: true }) +
        p(t.foot, 'hint'),
    ),
  ].join('\n');

  const pricing = scene(
    'pricing',
    'l',
    h(1, t.pricing.h) +
      p(t.pricing.p) +
      `</div><div class=c><form data-f=price><label for=${lang}w>${t.pricing.weight} <output data-o=w></output></label><input id=${lang}w name=w type=range min=0 max=100 step=any value=40><label for=${lang}v>${t.pricing.visits} <output data-o=v></output></label><input id=${lang}v name=v type=range min=20 max=80 value=50>
<fieldset><legend>${t.pricing.sizes}</legend><button type=button data-w=14>${t.pricing.trip}</button><button type=button data-w=0>${t.pricing.one}</button><button type=button data-w=2412>${t.pricing.median}</button></fieldset></form>
<table><tbody><tr><th scope=row>${t.pricing.cities}<td data-o=c><tr><th scope=row>${t.pricing.sent}<td data-o=s></tbody><tfoot><tr><th scope=row>${t.pricing.month}<td data-o=m></tfoot></table>` +
      row(deploy('b1')),
  );

  const docs = [
    scene(
      'docs',
      'n l',
      h(1, t.docs.h) +
        p(t.docs.p) +
        `<dl><dt><code>build = "npm run build"</code><dd>${t.docs.build}<dt><code>serve = "dist"</code><dd>${t.docs.serve}<dt><code>limit = 65536</code><dd>${t.docs.limit}</dl>` +
        row(deploy('c1')),
    ),
    scene(
      'byte',
      'r',
      h(2, t.docs.h2) +
        p(t.docs.p2) +
        `<form data-f=byte novalidate>${field('byte', t.docs.label, 'placeholder=0x3A2F')}${row({ id: 'c2', text: t.docs.go })}</form>`,
    ),
    scene(
      'legend',
      'n l',
      h(2, t.docs.h3) + `<dl>${t.docs.legend.map(([a, b]) => `<dt>${a}<dd>${b}`).join('')}</dl>`,
    ),
  ].join('\n');

  const order = scene(
    'deploy',
    'n l',
    h(1, t.deploy.h) +
      p(t.deploy.p) +
      `<form data-f=deploy novalidate>${field('repo', t.deploy.repo, 'placeholder=you/your-site autocapitalize=off spellcheck=false')}<fieldset aria-describedby=${lang}reg-e><legend>${t.deploy.regions}</legend>${t.deploy.r.map((r, i) => `<label class=k><input type=checkbox name=r value="${r}"${i < 2 ? ' checked' : ''}>${r}</label>`).join('')}<p class=err id=${lang}reg-e role=alert></p></fieldset><label class=k><input type=checkbox name=limit checked>${t.deploy.limit}</label>${row({ id: 'd1', text: t.deploy.go })}</form>
<div class=log role=log aria-label="${t.deploy.log}" hidden></div>`,
  );

  const lost = scene(
    '404',
    'n t m',
    h(1, t.lost.h) +
      p(t.lost.p) +
      row(
        { id: 'e1', text: t.lost.a, href: link('') },
        { id: 'e2', text: t.lost.b, href: link('pricing'), quiet: true },
      ),
  );

  return `<div class=w lang=${lang} data-title="${t.title}">
<header><a class=skip href="${link('')}" data-skip>${t.skip}</a><a class=logo href="${link('')}" aria-label="${t.home}">64K</a><nav aria-label="${t.menu}">${Object.entries(
    t.nav,
  )
    .map(([k, v]) => `<a href="${link(k)}">${v}</a>`)
    .join(
      '',
    )}</nav><button class=touch data-off="${t.release}" aria-pressed=false>${t.touch}</button><button class=at title="${t.where}">0x0000</button><a class=lang lang=${t.otherLang} href="${lang === 'ru' ? '#/' : '#/ru/'}">${t.other}</a><button class=menu aria-haspopup=dialog>${t.menu}</button></header>
${main('', home)}
${main('pricing', pricing)}
${main('docs', docs)}
${main('deploy', order)}
${main('404', lost)}
</div>`;
}
