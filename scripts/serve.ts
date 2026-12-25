import { existsSync, readFileSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { write } from './build.ts';

/**
 * Behaves like GitHub Pages: gzip on, unknown addresses answered with 404.html and status 404,
 * and the site also reachable from a subfolder, /64k/.
 */
const args = process.argv.slice(2);
const port = Number(args[args.indexOf('--port') + 1]) || 5205;
const dist = new URL('../dist/', import.meta.url);

if (args.includes('--watch')) {
  await write();
  let timer: NodeJS.Timeout | undefined;
  watch(new URL('../src', import.meta.url), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => write().catch(console.error), 60);
  });
}

createServer((req, res) => {
  const path = decodeURI(new URL(req.url ?? '/', 'http://x').pathname).replace(/^\/64k(?=\/)/, '');
  const name = path.endsWith('/') ? 'index.html' : path.slice(1);
  const found = path === '/' || (/^[\w.-]+$/.test(name) && existsSync(new URL(name, dist)));
  const body = readFileSync(new URL(found ? name : '404.html', dist));
  const zip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
  res.writeHead(found ? 200 : 404, {
    'content-type': name.endsWith('.jpg') ? 'image/jpeg' : 'text/html; charset=utf-8',
    'cache-control': args.includes('--watch') ? 'no-store' : 'max-age=600',
    ...(zip && { 'content-encoding': 'gzip' }),
  });
  res.end(zip ? gzipSync(body) : body);
}).listen(port, () => console.log(`http://127.0.0.1:${port}/`));
