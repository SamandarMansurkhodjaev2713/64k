/*!=script*/
/** Where every byte lives. The page has room for 65,536 of them. */
export const MAX = 65536;
/** Tallest possible building, in world units: one unit is one building plot. */
export const TALL = 13;
/** A block is 16 × 16 buildings plus one avenue, so blocks repeat every 17 units. */
export const BLOCK = 17;

/**
 * Blocks follow a Hilbert curve: neighbours in the file stay neighbours in the city,
 * so a stylesheet becomes a compact quarter instead of a thin stripe.
 */
function hilbert(d: number): [number, number] {
  let x = 0;
  let y = 0;
  for (let s = 1; s < 16; s *= 2) {
    const rx = 1 & (d >> 1);
    const ry = 1 & (d ^ rx);
    if (!ry) {
      if (rx) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      [x, y] = [y, x];
    }
    x += s * rx;
    y += s * ry;
    d >>= 2;
  }
  return [x, y];
}

/** Two streets of the very last block, which the file never reaches: the visitor's and the deploy's. */
export const LODGE = 0xff70;
export const SITE = 0xffb0;

/** Byte offset to index in the 256 × 256 map texture, and back. */
export const spot = new Uint16Array(MAX);
export const byteAt = new Uint16Array(MAX);
for (let o = 0; o < MAX; o++) {
  const [x, y] = hilbert(o >> 8);
  const i = (((y << 4) | ((o >> 4) & 15)) << 8) | (x << 4) | (o & 15);
  spot[o] = i;
  byteAt[i] = o;
}

/** Centre of a byte's plot in world units. */
export function place(o: number): [number, number] {
  const i = spot[o & 65535];
  const x = i & 255;
  const z = i >> 8;
  return [x + (x >> 4) + 0.5, z + (z >> 4) + 0.5];
}

/** Middle of a run of bytes, weighed by blocks. */
export function middle(a: number, b: number): [number, number] {
  let x = 0;
  let z = 0;
  let n = 0;
  for (let o = a; o < b; o += 64) {
    const p = place(o);
    x += p[0];
    z += p[1];
    n++;
  }
  return n ? [x / n, z / n] : place(a);
}
