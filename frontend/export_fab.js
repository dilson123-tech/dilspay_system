(function () {
  const FAB_ID = 'export-csv-fab';
  if (document.getElementById(FAB_ID)) return;

  const style = document.createElement('style');
  style.textContent = `
    #${FAB_ID}{
      position:fixed; right:16px; bottom:16px; z-index:2147483647;
      width:56px; height:56px; border-radius:50%;
      background:#2563eb; color:#fff; border:none; cursor:pointer;
      box-shadow:0 6px 18px rgba(0,0,0,.25); font:600 12px/1 system-ui,Arial;
    }
    #${FAB_ID}:hover{ filter:brightness(1.05); }
  `;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.id = FAB_ID;
  btn.title = 'Exportar CSV (Filtros)';
  btn.textContent = 'CSV';

  function q(sel){ return document.querySelector(sel); }
  function val(sel){ return (q(sel)?.value || '').trim(); }

  function baseUrl(){
    const fallback = 'http://127.0.0.1:8000';
    try{
      return (localStorage.getItem('BASE_URL') || val('#baseUrl') || fallback).trim() || fallback;
    }catch(_){ return fallback; }
  }
  function walletId(){
    return (localStorage.getItem('WALLET_ID') || val('#walletId') || '1').trim() || '1';
  }
  function buildUrl(){
    const base = baseUrl();
    const id = walletId();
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

  btn.addEventListener('click', (e)=>{
    e.preventDefault(); e.stopPropagation();
    const url = buildUrl();
    window.location.href = url;
  }, {passive:false});

  document.body.appendChild(btn);
})();
