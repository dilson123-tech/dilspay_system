(function () {
  const BACKEND = 'http://127.0.0.1:8000';

  // 1) Diagnóstico: exibir erros JS na tela e no console
  window.addEventListener('error', (ev) => {
    console.error('[global_click_fix error]', ev.error || ev.message);
    try {
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;background:#f43f5e;color:#fff;padding:8px 12px;border-radius:8px;font:12px/1.3 system-ui,Arial';
      box.textContent = 'Erro JS: ' + (ev.error?.message || ev.message || 'desconhecido');
      document.body.appendChild(box);
      setTimeout(()=>box.remove(), 5000);
    } catch(_) {}
  });

  // 2) Força ambiente
  function ensureEnv() {
    try {
      localStorage.setItem('BASE_URL', BACKEND);
      if (!localStorage.getItem('WALLET_ID')) localStorage.setItem('WALLET_ID','1');
      const baseInp = document.querySelector('#baseUrl,[name=base_url]');
      if (baseInp) baseInp.value = BACKEND;
    } catch(_) {}
  }

  // 3) Monta URL com filtros atuais
  function buildExportUrl() {
    const base = BACKEND;
    const id = (localStorage.getItem('WALLET_ID') || '1').trim() || '1';
    const q = (sel) => document.querySelector(sel);
    const v = (sel) => (q(sel)?.value || '').trim();

    const start = v('#dateStart') || v('#dataInicio') || v('[name="start"]') || v('[name="data_inicio"]');
    const end   = v('#dateEnd')   || v('#dataFinal')  || v('[name="end"]')   || v('[name="data_final"]');
    const tipo0 = v('#tipo') || v('[name="tipo"]') || 'TODOS';
    const tipo  = (tipo0 || 'TODOS').toUpperCase();

    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end)   params.set('end', end);
    if (['CREDITO','DEBITO','TODOS'].includes(tipo)) params.set('tipo', tipo);

    return `${base}/api/v1/ledger/${encodeURIComponent(id)}/export.csv` + (params.toString()?`?${params}`:'');
  }

  // 4) Delegação global: reativa todos os botões; export reconhecido por texto/id
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('button, a[role="button"], .btn');
    if (!el) return;


    ensureEnv();

    const txt = (el.textContent || '').toLowerCase();
    const isExport = el.id === 'btnExportCsv' || txt.includes('exportar csv');

    if (isExport) {
      ev.preventDefault(); ev.stopPropagation();
      try {
        const url = buildExportUrl();
        window.location.href = url; // dispara download
      } catch (e) {
        console.error('[global export click]', e);
        alert('Falha ao exportar CSV.');
      }
      return;
    }

    // fallback: se o botão não é o de export, apenas não deixe a página quebrar
    // e logue o clique para depurar
    console.log('[global click]', 'Botão acionado:', el.id || el.className || txt);
  }, true); // capturar cedo

  // 5) Evita overlay bloquear clique
  try {
    const style = document.createElement('style');
    style.textContent = `
      [data-overlay], .modal, .dialog, .backdrop { pointer-events: none !important; }
      button, a[role="button"] { pointer-events: auto !important; }
    `;
    document.head.appendChild(style);
  } catch(_) {}

  // 6) Rodada inicial
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureEnv);
  } else {
    ensureEnv();
  }
})();
