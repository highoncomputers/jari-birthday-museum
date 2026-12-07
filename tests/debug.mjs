import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const PORT = 4181;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const f = normalize(join(DIST, p));
    const info = await stat(f);
    if (!info.isFile()) throw new Error('no');
    res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });
    createReadStream(f).pipe(res);
  } catch { res.writeHead(404).end('nf'); }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
page.on('console', (m) => console.log('[console]', m.type(), m.text().slice(0, 300)));
page.on('pageerror', (e) => console.log('[pageerror]', e.stack?.slice(0, 1200)));
page.on('requestfailed', (r) => console.log('[failed]', r.url(), r.failure()?.errorText));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
console.log('welcome', await page.evaluate(() => document.querySelector('.welcome-title')?.textContent));
await page.click('.enter-button');
for (let i = 1; i <= 8; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  const state = await page.evaluate(() => {
    const s = window.__JARI_MUSEUM__?.store?.getState();
    return {
      phase: s?.phase,
      progress: s?.progress,
      canvas: Boolean(document.querySelector('canvas')),
      loading: Boolean(document.querySelector('.loading')),
      hud: Boolean(document.querySelector('.hud-top')),
      gl: (() => { const c = document.querySelector('canvas'); const g = c?.getContext('webgl2') || c?.getContext('webgl'); return Boolean(g); })()
    };
  });
  console.log(i * 3 + 's', state);
}
await mkdir(join(ROOT, 'tests', 'screenshots'), { recursive: true });
await page.screenshot({ path: join(ROOT, 'tests', 'screenshots', 'debug-stuck.png') });
await browser.close();
server.close();
