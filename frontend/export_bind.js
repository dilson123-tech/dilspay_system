/**
 * Export CSV (limpo, reversível)
 * - Usa BASE_URL do localStorage (fallback: http://127.0.0.1:8000)
 * - Usa WALLET_ID do localStorage/campo (fallback: "1")
 * - Lê filtros (start/end/tipo) se existirem
 * - Apenas vincula o clique; não mexe em outros botões / forms
 */
(function () {
  const fallbackBase = 'http://127.0.0.1:8000';

  const q = (sel) => document.querySelector(sel);
  const val = (sel) => (q(sel)?.value || '').trim();

  function getBaseUrl() {
    try {
      return (localStorage.getItem('BASE_URL') || val('#baseUrl') || fallbackBase).trim() || fallbackBase;
    } catch { return fallbackBase; }
  }

  function getWalletId() {
    return (localStorage.getItem('WALLET_ID') || val('#walletId') || '1').trim() || '1';
  }

  function buildUrl() {
    const base = getBaseUrl();
    const id   = getWalletId();

    const start = val('#dateStart') || val('#dataInicio') || val('[name="start"]') || val('[name="data_inicio"]');
    const end   = val('#dateEnd')   || val('#dataFinal')  || val('[name="end"]')   || val('[name="data_final"]');
    const tipo0 = val('#tipo') || val('[name="tipo"]') || 'TODOS';
    const tipo  = (tipo0 || 'TODOS').toUpperCase();

    const qs = new URLSearchParams();
    if (start) qs.set('start', start);
    if (end)   qs.set('end', end);
    if (['CREDITO','DEBITO','TODOS'].includes(tipo)) qs.set('tipo', tipo);

    return `${base}/api/v1/ledger/${encodeURIComponent(id)}/export.csv` + (qs.toString()?`?${qs}`:'');
  }

  function bind(btn) {
    if (!btn || btn.dataset._exportBound === '1') return;
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const url = buildUrl();
      window.location.href = url;
    }, { passive: false });
    btn.dataset._exportBound = '1';
  }

  function run() {
    // prioriza id conhecido; senão, procura por texto
    const byId = document.getElementById('btnExportCsv');
    if (byId) return bind(byId);

    const nodes = Array.from(document.querySelectorAll('button,a[role="button"]'));
    for (const el of nodes) {
      const t = (el.textContent || '').toLowerCase();
      if (t.includes('exportar csv')) { bind(el); break; }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
