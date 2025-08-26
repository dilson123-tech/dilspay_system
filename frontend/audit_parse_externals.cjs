const { chromium } = require('playwright');
const TARGET = process.env.AUDIT_URL || 'http://127.0.0.1:3000/extrato.debug.noinline.html';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto(TARGET, { waitUntil: 'load', timeout: 20000 });

  // pega lista real de scripts externos na página atual
  const externals = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('script[src]')).map(s => new URL(s.getAttribute('src'), location.href).href);
  });

  console.log('=== TESTANDO PARSE DE EXTERNALS ===');
  for (const url of externals) {
    // baixa o conteúdo bruto do JS
    const js = await page.evaluate(async (u) => {
      const r = await fetch(u);
      const t = await r.text();
      return t;
    }, url);

    // tenta apenas PARSE (new Function), sem executar nada
    try {
      new Function(js);
      console.log(`[OK] ${url}`);
    } catch (e) {
      console.log(`[FAIL] ${url}`);
      console.log(`  -> ${e && e.message ? e.message : e}`);
      // mostra um pedaço ao redor do erro (início)
      const head = js.slice(0, 120).replace(/\n/g, '\\n');
      console.log(`  head="${head}"`);
    }
  }

  await browser.close();
})();
