import puppeteer from 'puppeteer-core';

const SETS = [
  { name: 'headful-angle-gl-ignore', headless: false, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'] },
  { name: 'headless-angle-gl-ignore', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'] },
  { name: 'headful-default-ignore', headless: false, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }
];

for (const set of SETS) {
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: '/usr/bin/chromium',
      headless: set.headless,
      args: set.args,
      env: { ...process.env, DISPLAY: ':99', LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' }
    });
    const page = await browser.newPage();
    const result = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      let err = '';
      canvas.addEventListener('webglcontextcreationerror', (e) => { err = e.statusMessage; });
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return { ok: false, err };
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return { ok: true, renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
    });
    console.log(set.name, '=>', result);
  } catch (error) {
    console.log(set.name, '=> launch error', error.message.split('\n')[0]);
  } finally {
    await browser?.close();
  }
}
