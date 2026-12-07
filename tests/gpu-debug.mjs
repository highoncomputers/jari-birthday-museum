import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: false,
  dumpio: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--enable-logging=stderr', '--v=1'],
  env: { ...process.env, DISPLAY: ':99', LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' }
});
const page = await browser.newPage();
const result = await page.evaluate(() => {
  const canvas = document.createElement('canvas');
  let err = '';
  canvas.addEventListener('webglcontextcreationerror', (e) => { err = e.statusMessage; });
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  return { ok: Boolean(gl), err };
});
console.log('RESULT', result);
await page.goto('chrome://gpu');
await new Promise((r) => setTimeout(r, 2500));
const text = await page.evaluate(() => document.body.innerText);
console.log('GPU PAGE\n', text.slice(0, 4000));
await browser.close();
