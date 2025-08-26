/**
 * Auditoria Playwright — extrato.html
 * - Captura console com arquivo:linha
 * - Captura window.onerror com arquivo:linha
 * - pageerror com stack completo
 * - Loga requests falhos
 * - Lista botões e testa cliques
 */
const { chromium } = require('playwright');

const TARGET = process.env.AUDIT_URL || 'http://127.0.0.1:8080/extrato.html';
const TIMEOUT = 15000;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  const errors = [];
  const reqFails = [];
  const consoleMsgs = [];

  // Captura window.onerror com arquivo:linha antes de qualquer script da página
  await page.addInitScript(() => {
    window.addEventListener('error', function (evt) {
      try {
        const src = evt?.filename || (evt?.target && evt.target.src) || '';
        const ln = evt?.lineno != null ? evt.lineno : '';
        const cn = evt?.colno != null ? evt.colno : '';
        const msg = evt?.message || 'Uncaught error';
        console.error(`[window.onerror] ${msg} @ ${src}:${ln}:${cn}`);
      } catch (e) {
        console.error('[window.onerror] (failed to serialize)', e?.message || e);
      }
    }, true);
  });

  page.on('console', (msg) => {
    const type = msg.type();
    const txt = msg.text();
    let where = '';
    try {
      const loc = msg.location?.() || {};
      if (loc && (loc.url || loc.lineNumber != null)) {
        where = (loc.url ? `${loc.url}` : '') +
                (loc.lineNumber != null ? `:${loc.lineNumber}:${loc.columnNumber ?? 0}` : '');
      }
    } catch {}
    const enriched = where ? `${txt}  @ ${where}` : txt;
    consoleMsgs.push({ type, txt: enriched });
    if (['error', 'warning'].includes(type)) errors.push(`[console.${type}] ${enriched}`);
  });

  page.on('pageerror', (err) => {
    const stack = err?.stack || '';
    errors.push(`[pageerror] ${err.message}` + (stack ? `\n[stack]\n${stack}` : ''));
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    const method = req.method();
    const failure = req.failure()?.errorText || 'unknown';
    reqFails.push({ method, url, failure });
    if (/\.css(\?|$)/i.test(url)) {
      errors.push(`[requestfailed:CSS] ${url} -> ${failure}`);
    }
  });

  // Navega
  const t0 = Date.now();
  const resp = await page.goto(TARGET, { waitUntil: 'load', timeout: TIMEOUT }).catch(e => {
    errors.push(`[navigation] ${e.message}`);
    return null;
  });
  const status = resp?.status();
  const loadMs = Date.now() - t0;

  await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUT }).catch(() => {});

  // Coleta botões
  const buttons = await page.$$eval(
    'button, [role="button"], a[role="button"], [onclick], .btn, input[type="button"], input[type="submit"]',
    (els) =>
      els.map((el, i) => {
        const text = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 80);
        const id = el.id ? `#${el.id}` : '';
        const cls = el.className ? '.' + String(el.className).trim().split(/\s+/).join('.') : '';
        const tag = el.tagName.toLowerCase();
        const sel = id || `${tag}${cls}`;
        return { idx: i, text, selectorGuess: sel };
      })
  );

  // Testa cliques
  const clickResults = [];
  for (let i = 0; i < buttons.length; i++) {
    const b = buttons[i];
    try {
      const handle = (await page.$$('button, [role="button"], a[role="button"], [onclick], .btn, input[type="button"], input[type="submit"]'))[i];
      if (!handle) throw new Error('Elemento não encontrado no índice');
      const beforeUrl = page.url();
      await Promise.race([
        handle.click({ timeout: 3000 }),
        page.waitForTimeout(1000)
      ]);
      await page.waitForTimeout(300);
      if (page.url() !== beforeUrl) {
        clickResults.push({ ...b, ok: true, note: 'navegou' });
        await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
      } else {
        clickResults.push({ ...b, ok: true, note: 'click sem navegação' });
      }
    } catch (e) {
      clickResults.push({ ...b, ok: false, note: e.message });
      errors.push(`[click] ${b.selectorGuess || b.text} -> ${e.message}`);
    }
  }

  // Relatório
  const line = (s = '') => console.log(s);
  line('=== AUDITORIA DilsPay (Playwright) ===');
  line(`URL: ${TARGET}`);
  line(`HTTP: ${status ?? 'n/a'} | load: ${loadMs} ms`);
  line(`Botões detectados: ${buttons.length}`);
  line('');

  if (reqFails.length) {
    line('— Requests com falha:');
    for (const r of reqFails.slice(0, 20)) {
      line(`  ${r.method} ${r.url} -> ${r.failure}`);
    }
    if (reqFails.length > 20) line(`  ... +${reqFails.length - 20} mais`);
    line('');
  }

  if (consoleMsgs.length) {
    line('— Console messages:');
    for (const m of consoleMsgs.slice(0, 30)) {
      line(`  [${m.type}] ${m.txt}`);
    }
    if (consoleMsgs.length > 30) line(`  ... +${consoleMsgs.length - 30} mais`);
    line('');
  }

  if (clickResults.length) {
    const ok = clickResults.filter(c => c.ok).length;
    const fail = clickResults.length - ok;
    line(`— Teste de cliques: OK=${ok} | FAIL=${fail}`);
    for (const c of clickResults) {
      line(`  [${c.ok ? 'OK' : 'FAIL'}] ${c.selectorGuess || '(sem seletor)'} | "${c.text}" — ${c.note}`);
    }
    line('');
  }

  if (errors.length) {
    line('— ERROS DETECTADOS —');
    for (const e of errors) line('  ' + e);
    line('');
  }

  await browser.close();
  if (errors.length) process.exit(1);
})();
