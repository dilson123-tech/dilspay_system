(function () {
  const BACKEND = 'http://127.0.0.1:8000';

  function ensureEnv() {
    try {
      localStorage.setItem('BASE_URL', BACKEND);
      if (!localStorage.getItem('WALLET_ID')) localStorage.setItem('WALLET_ID', '1');
      const inp = document.querySelector('#baseUrl,[name=base_url]');
      if (inp) inp.value = BACKEND;
    } catch (_) {}
  }

  function urlWithFilters() {
    const base = BACKEND;
    const id = (localStorage.getItem('WALLET_ID') || '1').trim() || '1';
    const pick = (sel) => document.querySelector(sel);
    const val = (sel) => (pick(sel)?.value || '').trim();

    const start = val('#dateStart') || val('#dataInicio') || val('[name="start"]') || val('[name="data_inicio"]');
    const end   = val('#dateEnd')   || val('#dataFinal')  || val('[name="end"]')   || val('[name="data_final"]');
    const tipo0 = val('#tipo') || val('[name="tipo"]') || 'TODOS';
    const tipo  = (tipo0 || 'TODOS').toUpperCase();

    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end)   params.set('end', end);
    if (['CREDITO','DEBITO','TODOS'].includes(tipo)) params.set('tipo', tipo);

    return `${base}/api/v1/ledger/${encodeURIComponent(id)}/export.csv` + (params.toString() ? `?${params}` : '');
  }

  function bind(btn) {
    if (!btn || btn.dataset._bound === '1') return;
    btn.textContent = btn.textContent.includes('Exportar') ? btn.textContent : 'Exportar CSV (Filtros)';
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      try {
        ensureEnv();
        const href = urlWithFilters();
        // dispara download
        window.location.href = href;
      } catch (e) {
        alert('Falha ao exportar CSV. Veja o console.');
        console.error('[export_fix click]', e);
      }
    }, { passive: false });
    btn.dataset._bound = '1';
  }

  function scan() {
    ensureEnv();
    // tenta por id criado por nós
    const byId = document.getElementById('btnExportCsv');
    if (byId) bind(byId);

    // fallback: tenta achar botão pelo texto
    const candidates = Array.from(document.querySelectorAll('button, a[role="button"]'));
    for (const el of candidates) {
      const t = (el.textContent || '').trim().toLowerCase();
      if (t.includes('exportar csv')) bind(el);
    }
  }

  // tenta repetidamente por 3s
  let tries = 0;
  const iv = setInterval(() => {
    scan();
    tries++;
    if (tries >= 30) clearInterval(iv);
  }, 100);

  // e observa novas mutações no DOM
  const mo = new MutationObserver(() => scan());
  mo.observe(document.documentElement, { childList: true, subtree: true });

  // primeiro disparo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scan);
  } else {
    scan();
  }
})();
