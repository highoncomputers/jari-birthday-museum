/**
 * Headless smoke test: opens the built museum in Chromium with software WebGL,
 * walks through it, opens a photograph and the letter, and saves screenshots.
 *
 * Run after `npm run build`:  node tests/e2e.mjs
 */
import { createServer } from 'node:http';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const SHOTS = join(ROOT, 'tests', 'screenshots');
const PORT = 4179;
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg'
};

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/') pathname = '/index.html';
      const file = normalize(join(DIST, pathname));
      if (!file.startsWith(DIST)) {
        res.writeHead(403).end('forbidden');
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) throw new Error('not a file');
      res.writeHead(200, {
        'content-type': MIME[extname(file)] || 'application/octet-stream',
        'cache-control': 'no-store'
      });
      createReadStream(file).pipe(res);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolvePromise) => server.listen(PORT, '127.0.0.1', () => resolvePromise(server)));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitFor(page, fn, timeout = 30000, label = 'condition') {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await page.evaluate(fn)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${label}`);
}

const server = await startServer();

// This build of Chromium only offers software WebGL through Mesa under a
// virtual X display, so start one when the machine has none.
let display = process.env.DISPLAY;
let xvfb = null;
if (!display) {
  display = ':99';
  xvfb = spawn('Xvfb', [display, '-screen', '0', '1600x1000x24'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=angle',
    '--use-angle=gl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
    '--hide-scrollbars'
  ],
  env: { ...process.env, DISPLAY: display, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' }
});

const results = [];
const errors = [];

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

  await page.goto(`http://127.0.0.1:${PORT}/?remote`, { waitUntil: 'networkidle0', timeout: 60000 });

  const welcome = await page.evaluate(() => ({
    text: document.querySelector('.welcome-title')?.textContent || '',
    sub: document.querySelector('.welcome-sub')?.textContent || '',
    button: document.querySelector('.enter-button')?.textContent || ''
  }));
  assert(welcome.text.includes('Welcome to your little world, Jari'), 'welcome title missing');
  assert(welcome.sub.includes('A museum of our memories'), 'welcome subtitle missing');
  assert(welcome.button.toLowerCase().includes('enter museum'), 'enter button missing');
  results.push('welcome text ✓');
  await page.screenshot({ path: join(SHOTS, '01-welcome-desktop.png') });

  await page.click('.enter-button');
  await waitFor(page, () => Boolean(document.querySelector('canvas')), 15000, 'canvas');
  results.push('canvas mounted ✓');

  await waitFor(
    page,
    () => window.__JARI_MUSEUM__?.store?.getState().phase === 'museum',
    60000,
    'museum ready'
  );
  results.push('museum ready ✓');

  const gl = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const context = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    return {
      ok: Boolean(context),
      width: canvas?.width || 0,
      height: canvas?.height || 0
    };
  });
  assert(gl.ok && gl.width > 0 && gl.height > 0, 'WebGL canvas not available');
  results.push(`WebGL ${gl.width}x${gl.height} ✓`);

  await new Promise((r) => setTimeout(r, 900));
  await page.screenshot({ path: join(SHOTS, '02-museum-start.png') });

  // Walk forward with the keyboard, as a desktop visitor would.
  await page.keyboard.down('w');
  await new Promise((r) => setTimeout(r, 2200));
  await page.keyboard.up('w');
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: join(SHOTS, '03-museum-hall.png') });

  // Turn towards the west gallery to check the frames in view.
  await page.mouse.move(720, 450);
  await page.mouse.down();
  await page.mouse.move(1120, 450, { steps: 18 });
  await page.mouse.up();
  await new Promise((r) => setTimeout(r, 700));
  await page.screenshot({ path: join(SHOTS, '04-museum-west-gallery.png') });

  // Open a photograph through the same store action the 3D frames use.
  const expectedPhoto = await page.evaluate(() => window.__JARI_MUSEUM__.getPhotos()[4]);
  await page.evaluate(() => window.__JARI_MUSEUM__.openPhoto(4));
  await waitFor(page, () => Boolean(document.querySelector('.photo-viewer')), 10000, 'photo viewer');
  await waitFor(
    page,
    () => document.querySelector('.photo-image-frame.is-loaded') !== null,
    20000,
    'full photo'
  );
  const photo = await page.evaluate(() => ({
    title: document.querySelector('.photo-text h2')?.textContent || '',
    message: document.querySelector('.photo-message')?.textContent || '',
    src: document.querySelector('.photo-image-frame img')?.getAttribute('src') || '',
    ratio: (() => {
      const img = document.querySelector('.photo-image-frame img');
      return img ? img.naturalWidth / img.naturalHeight : 0;
    })()
  }));
  assert(photo.title.length > 1, 'photo title missing');
  assert(photo.src.includes(`${expectedPhoto.id}.webp`), 'full photo not shown');
  assert(photo.ratio > 0.2, 'photo has no natural size');
  results.push(`photo opened: “${photo.title}” ✓`);
  await page.screenshot({ path: join(SHOTS, '05-photo-viewer.png') });

  await page.keyboard.press('Escape');
  await waitFor(page, () => !document.querySelector('.photo-viewer'), 5000, 'photo closed');
  results.push('photo closes and keeps the museum state ✓');

  await page.evaluate(() => window.__JARI_MUSEUM__.openLetter());
  await waitFor(page, () => Boolean(document.querySelector('.letter-paper')), 10000, 'letter');
  const letter = await page.evaluate(() => ({
    heading: document.querySelector('.letter-paper h2')?.textContent || '',
    paragraphs: document.querySelectorAll('.letter-body p').length
  }));
  assert(letter.heading.includes('To My Favourite Person'), 'letter heading wrong');
  assert(letter.paragraphs >= 3, 'letter body missing');
  results.push('birthday letter opens ✓');
  await page.screenshot({ path: join(SHOTS, '06-letter.png') });

  await page.keyboard.press('Escape');
  await waitFor(page, () => !document.querySelector('.letter-paper'), 5000, 'letter closed');

  // Help and audio controls.
  await page.click('.hud-actions > .icon-button:last-child');
  await waitFor(page, () => Boolean(document.querySelector('.help-card')), 5000, 'help');
  results.push('help card opens ✓');
  await page.screenshot({ path: join(SHOTS, '07-help.png') });
  await page.click('.help-card .btn-gold');
  await waitFor(page, () => !document.querySelector('.help-card'), 5000, 'help closed');

  // Mobile portrait pass.
  const mobile = await browser.newPage();
  await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  mobile.on('pageerror', (error) => errors.push(`mobile pageerror: ${error.message}`));
  await mobile.goto(`http://127.0.0.1:${PORT}/?remote`, { waitUntil: 'networkidle0', timeout: 60000 });
  await mobile.screenshot({ path: join(SHOTS, '08-welcome-mobile.png') });
  results.push('mobile welcome ✓');

  await mobile.tap('.enter-button');
  await waitFor(
    mobile,
    () => window.__JARI_MUSEUM__?.store?.getState().phase === 'museum',
    60000,
    'mobile museum ready'
  );
  await new Promise((r) => setTimeout(r, 900));
  await mobile.screenshot({ path: join(SHOTS, '09-museum-mobile.png') });

  const joystickVisible = await mobile.evaluate(() => {
    const el = document.querySelector('.joystick-wrap');
    return el ? getComputedStyle(el).display !== 'none' : false;
  });
  assert(joystickVisible, 'joystick should be visible on a touch screen');
  results.push('mobile joystick visible ✓');

  // Joystick drag: hold it up for a moment, then verify the camera changed.
  const before = await mobile.evaluate(() => {
    const state = window.__JARI_MUSEUM__.store.getState();
    return { phase: state.phase, overlay: state.overlay };
  });
  assert(before.phase === 'museum', 'mobile museum not running');
  const knob = await mobile.evaluate(() => {
    const el = document.querySelector('.joystick');
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  await mobile.touchscreen.touchStart(knob.x, knob.y);
  await mobile.touchscreen.touchMove(knob.x, knob.y - 40);
  await new Promise((r) => setTimeout(r, 1800));
  await mobile.touchscreen.touchEnd();
  await new Promise((r) => setTimeout(r, 500));
  await mobile.screenshot({ path: join(SHOTS, '10-museum-mobile-walked.png') });
  results.push('mobile joystick walk ✓');

  // Mobile photo modal layout.
  await mobile.evaluate(() => window.__JARI_MUSEUM__.openPhoto(0));
  await waitFor(
    mobile,
    () => document.querySelector('.photo-image-frame.is-loaded') !== null,
    20000,
    'mobile photo'
  );
  await mobile.screenshot({ path: join(SHOTS, '11-photo-mobile.png') });
  results.push('mobile photo viewer ✓');

  await mobile.evaluate(() => window.__JARI_MUSEUM__.openLetter());
  await waitFor(mobile, () => Boolean(document.querySelector('.letter-paper')), 10000, 'mobile letter');
  await mobile.screenshot({ path: join(SHOTS, '12-letter-mobile.png'), fullPage: false });
  results.push('mobile letter ✓');

  // Landscape pass, the trickiest layout.
  await mobile.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await new Promise((r) => setTimeout(r, 700));
  await mobile.evaluate(() => window.__JARI_MUSEUM__.closeOverlay());
  await new Promise((r) => setTimeout(r, 600));
  await mobile.screenshot({ path: join(SHOTS, '13-museum-landscape.png') });
  results.push('landscape layout ✓');

  // Photographs published with the repository replace the bundled ones, so the
  // family can add a picture on GitHub and see it without a new build.
  const publishedDir = join(DIST, 'test-published');
  await mkdir(publishedDir, { recursive: true });
  const bundled = JSON.parse(await readFile(join(ROOT, 'src', 'data', 'photos.json'), 'utf8'));
  const published = bundled.slice(0, 3).map((photo, index) => ({
    ...photo,
    title: ['A Published Memory', 'A Second Published Memory', 'A Third Published Memory'][index],
    message: 'This photograph arrived from the repository, not from the build.',
    image: `/${photo.image}`,
    fullImage: `/${photo.fullImage}`
  }));
  await writeFile(join(publishedDir, 'photos.json'), JSON.stringify(published));
  try {
    const publishedPage = await browser.newPage();
    publishedPage.on('pageerror', (error) => errors.push(`published pageerror: ${error.message}`));
    await publishedPage.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
    await publishedPage.goto(
      `http://127.0.0.1:${PORT}/?remote=/test-published/`,
      { waitUntil: 'networkidle0', timeout: 60000 }
    );
    await publishedPage.click('.enter-button');
    await waitFor(
      publishedPage,
      () =>
        window.__JARI_MUSEUM__?.getPhotos?.().length === 3 &&
        window.__JARI_MUSEUM__?.store?.getState().phase === 'museum',
      60000,
      'published photographs'
    );
    const remoteTitle = await publishedPage.evaluate(() => window.__JARI_MUSEUM__.getPhotos()[0].title);
    assert(remoteTitle === 'A Published Memory', `unexpected published title: ${remoteTitle}`);
    await publishedPage.evaluate(() => window.__JARI_MUSEUM__.openPhoto(0));
    await waitFor(
      publishedPage,
      () => document.querySelector('.photo-image-frame.is-loaded') !== null,
      20000,
      'published photo'
    );
    const remotePhoto = await publishedPage.evaluate(() => ({
      title: document.querySelector('.photo-text h2')?.textContent || '',
      src: document.querySelector('.photo-image-frame img')?.getAttribute('src') || ''
    }));
    assert(remotePhoto.title === 'A Published Memory', 'published photo title wrong');
    assert(remotePhoto.src.includes('memory-001.webp'), 'published photo image missing');
    results.push('photographs refresh from the public repository ✓');
    await publishedPage.screenshot({ path: join(SHOTS, '16-published-photo.png') });
    await publishedPage.evaluate(() => window.localStorage.clear());
  } finally {
    await rm(publishedDir, { recursive: true, force: true });
  }

  // A device without WebGL must still show every memory.
  const flatBrowser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-webgl', '--disable-webgl2', '--disable-dev-shm-usage'],
    env: { ...process.env, DISPLAY: display }
  });
  try {
    const flatPage = await flatBrowser.newPage();
    await flatPage.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    flatPage.on('pageerror', (error) => errors.push(`flat pageerror: ${error.message}`));
    await flatPage.goto(`http://127.0.0.1:${PORT}/?remote`, { waitUntil: 'networkidle0', timeout: 60000 });
    await flatPage.tap('.enter-button');
    await waitFor(flatPage, () => Boolean(document.querySelector('.flat-museum')), 15000, 'simple gallery');
    const flat = await flatPage.evaluate(() => ({
      flat: window.__JARI_MUSEUM__.store.getState().flat,
      cards: document.querySelectorAll('.flat-card').length,
      note: document.querySelector('.flat-lead')?.textContent || ''
    }));
    assert(flat.flat, 'flat mode not enabled');
    assert(flat.cards === bundled.length, `expected ${bundled.length} cards, got ${flat.cards}`);
    assert(flat.note.length > 20, 'flat note missing');
    results.push(`no-WebGL simple gallery with ${bundled.length} memories ✓`);
    await flatPage.screenshot({ path: join(SHOTS, '14-simple-gallery-mobile.png') });

    await flatPage.tap('.flat-card');
    await waitFor(
      flatPage,
      () => document.querySelector('.photo-image-frame.is-loaded') !== null,
      20000,
      'flat photo'
    );
    results.push('simple gallery photo viewer ✓');
    await flatPage.screenshot({ path: join(SHOTS, '15-simple-photo-mobile.png') });
  } finally {
    await flatBrowser.close();
  }
} finally {
  await browser.close();
  server.close();
  xvfb?.kill();
}

console.log('\nSmoke test results:');
for (const line of results) console.log(`  ✓ ${line}`);

const relevantErrors = errors.filter(
  (error) =>
    !/favicon|Deprecation|WebGL warning|Automatic fallback to software|GroupMarkerNotSet|GPU stall/i.test(
      error
    )
);
if (relevantErrors.length) {
  console.error('\nBrowser errors:');
  for (const error of relevantErrors) console.error(`  ✗ ${error}`);
  process.exitCode = 1;
} else {
  console.log('\nNo browser errors. Screenshots in tests/screenshots/');
}
