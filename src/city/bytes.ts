import { MAX } from './map.ts';
import { encode, split, type Part } from './parts.ts';

export { hex } from './bytes-format.ts';
export { encode };

/** The page's own bytes, zeros after the last one. */
export const B = new Uint8Array(MAX);

export const file = {
  weight: 0,
  text: '',
  parts: [] as Part[],
  lines: [0],
  /** True when the page could not fetch itself, so its numbers are only close. */
  approx: false,
  /** True when the address was wrong. */
  lost: false,
};

const dec = new TextDecoder();

/**
 * The response body is already unpacked, so gzip on the host does not change a single number.
 * The status is ignored on purpose: a static host serves this same file as its 404 page.
 */
export async function read(arrived: () => void): Promise<void> {
  try {
    const r = await fetch(location.href.split('#')[0], { cache: 'force-cache' });
    file.lost = !r.ok;
    const stream = r.body?.getReader();
    if (!stream) throw 0;
    for (;;) {
      const { done, value } = await stream.read();
      if (done) break;
      if (file.weight + value.length > MAX) throw 0;
      B.set(value, file.weight);
      file.weight += value.length;
      arrived();
    }
  } catch {
    // The browser quotes every attribute, and the file does not: without this no element is found.
    // The tag's name is cut short, or the page's own script would never end: see HTML, "double escaped".
    const own = encode(
      '<!doctype html>' +
        document.documentElement.outerHTML.replace(/^[^]*<scrip/, (m) =>
          m.replace(/="([^\s"]+)"/g, '=$1'),
        ),
    );
    file.weight = Math.min(own.length, MAX);
    file.approx = true;
    B.set(own.subarray(0, MAX));
  }
  file.text = dec.decode(B.subarray(0, file.weight));
  for (let i = 0; i < file.weight; i++) if (B[i] === 10) file.lines.push(i + 1);
  file.parts = split(file.text, file.weight, MAX);
  arrived();
}

export const part = (name: string): Part =>
  file.parts.find((p) => p.name === name) ?? { name, a: 0, b: 0 };

const bytesBefore = (i: number) => encode(file.text.slice(0, i)).length;

/** Byte range of a piece of text in the file. */
export function find(needle: string, from = 0): [number, number] | null {
  const i = file.text.indexOf(needle, from);
  if (i < 0) return null;
  const a = bytesBefore(i);
  return [a, a + encode(needle).length];
}

/** Byte range of the element whose tag carries this attribute, from its < to its closing >. */
export function element(attr: string): [number, number] | null {
  const i = file.text.indexOf(attr);
  if (i < 0) return null;
  const a = file.text.lastIndexOf('<', i);
  const tag = /^<(\w+)/.exec(file.text.slice(a, a + 20))?.[1] ?? '';
  const z = file.text.indexOf(`</${tag}>`, i) + tag.length + 3;
  return [bytesBefore(a), bytesBefore(z)];
}

/** What stands at an offset: a whole character, even when it takes several buildings. */
export function tell(o: number) {
  let a = o;
  while (a > 0 && (B[a] & 192) === 128) a--;
  let z = a + 1;
  while (z < file.weight && (B[z] & 192) === 128) z++;
  let lo = 0;
  let hi = file.lines.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (file.lines[mid] <= o) lo = mid;
    else hi = mid - 1;
  }
  const start = file.lines[lo];
  const line = dec.decode(B.subarray(start, (file.lines[lo + 1] ?? file.weight + 1) - 1));
  return {
    a,
    z,
    char: dec.decode(B.subarray(a, z)),
    line,
    row: lo,
    col: dec.decode(B.subarray(start, a)).length,
    empty: o >= file.weight,
  };
}
