const { chromium } = require('playwright');

const TARGET = process.env.AUDIT_URL || 'http://127.0.0.1:8080/extrato.html';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto(TARGET, { waitUntil: 'load', timeout: 20000 });

  // Coleta info de TODOS os <script>
  const scripts = await page.evaluate(() => {
    const arr = [];
    const list = document.querySelectorAll('script');
    let i = 0;
    for (const s of list) {
      const src = s.getAttribute('src') || '';
      const type = s.getAttribute('type') || '';
      const id = s.getAttribute('id') || '';
      const deferAttr = s.hasAttribute('defer');
      const asyncAttr = s.hasAttribute('async');
      // pega um preview do conteúdo inline (sem queimar performance)
      const txt = (!src ? (s.textContent || '') : '').trim().slice(0, 80);
      arr.push({ idx: i++, id, type, defer: deferAttr, async: asyncAttr, src, preview: txt });
    }
    return arr;
  });

  console.log('=== SCRIPTS ENCONTRADOS ===');
  for (const s of scripts) {
    console.log(`[${s.idx}] id=${s.id||'-'} type=${s.type||'-'} defer=${s.defer} async=${s.async}`);
    console.log(`    src=${s.src||'(inline)'}`);
    if (!s.src) console.log(`    preview="${s.preview.replace(/\n/g,' ')}"`);
  }

  await browser.close();
})();
