const { chromium } = require('playwright');

const TARGET = process.env.AUDIT_URL || 'http://127.0.0.1:3000/extrato.html';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await (await browser.newContext()).newPage();
  await page.goto(TARGET, { waitUntil: 'load', timeout: 20000 });
  const html = await page.content();
  const fs = require('fs');
  fs.writeFileSync('received_extrato.html', html, 'utf8');
  console.log('SALVO: received_extrato.html');
  await browser.close();
})();
