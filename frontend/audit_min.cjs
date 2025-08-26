const { chromium } = require('playwright');

const TARGET = process.env.AUDIT_URL || 'http://127.0.0.1:8080/extrato.html';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // Captura window.onerror
  await page.addInitScript(() => {
    window.addEventListener('error', function (evt) {
      const src = evt?.filename || (evt?.target && evt.target.src) || '';
      const ln  = evt?.lineno ?? '';
      const cn  = evt?.colno  ?? '';
      const msg = evt?.message || 'Uncaught error';
      console.error(`[window.onerror] ${msg} @ ${src}:${ln}:${cn}`);
    }, true);
  });

  // Captura pageerror com stack
  page.on('pageerror', (err) => {
    console.error('[pageerror]', err.message);
    if (err?.stack) console.error('[stack]\\n' + err.stack);
  });

  await page.goto(TARGET, { waitUntil: 'load', timeout: 15000 });
  await page.waitForTimeout(2000);

  await browser.close();
})();
