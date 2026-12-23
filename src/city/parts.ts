/** One quarter of the city: a named run of bytes in the file. */
export interface Part {
  name: string;
  a: number;
  b: number;
}

/**
 * The file marks its own quarters with comments such as `=styles`.
 * The build and the browser both read them here, so they cannot disagree.
 */
export function split(text: string, size: number, max: number): Part[] {
  const enc = new TextEncoder();
  const parts: Part[] = [{ name: 'head', a: 0, b: 0 }];
  for (const m of text.matchAll(/(?:<!--|\/\*!)=(\w+)/g))
    parts.push({ name: m[1], a: enc.encode(text.slice(0, m.index)).length, b: 0 });
  parts.push({ name: 'free', a: size, b: max });
  parts.forEach((p, i) => (p.b = parts[i + 1]?.a ?? max));
  return parts;
}
