const { chromium } = require('playwright');
const TARGET = process.env.AUDIT_URL || 'http://127.0.0.1:3000/extrato.html';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // intercepta respostas para pegar content-type e os 16 primeiros chars
  const seen = new Map();
  page.on('response', async (res) => {
    try {
      const url = res.url();
      if (!/\.js(\?|$)/i.test(url)) return;
      if (seen.has(url)) return;
      seen.set(url, true);
      const ct = res.headers()['content-type'] || '';
      const buf = await res.body().catch(()=>Buffer.from(''));
      const head = buf.slice(0, 16).toString('utf8');
      const codes = head.split('').map(c => c.charCodeAt(0));
      console.log(`[external] ${url}`);
      console.log(`  content-type: ${ct}`);
      console.log(`  head: "${head.replace(/\n/g,'\\n')}" codes=${JSON.stringify(codes)}`);
    } catch {}
  });

  await page.goto(TARGET, { waitUntil: 'load', timeout: 20000 });

  // inspeciona todos os <script>
  const scripts = await page.evaluate(() => {
    const out = [];
    let i = 0;
    for (const s of document.querySelectorAll('script')) {
      const src = s.getAttribute('src') || '';
      const type = s.getAttribute('type') || '';
      const id = s.id || '';
      const text = src ? '' : (s.textContent || '');
      const head = text.trim().slice(0, 16);
      const codes = head.split('').map(c => c.charCodeAt(0));
      out.push({ idx: i++, id, type, src, head, codes, isInline: !src });
    }
    return out;
  });

  console.log('=== SCRIPTS RUNTIME ===');
  for (const s of scripts) {
    console.log(`[${s.idx}] ${s.isInline ? 'inline' : 'external'} id=${s.id||'-'} type=${s.type||'-'}`);
    console.log(`  src=${s.src || '(inline)'}`);
    console.log(`  head="${s.head.replace(/\n/g,'\\n')}" codes=${JSON.stringify(s.codes)}`);
  }

  await browser.close();
})();
