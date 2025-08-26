(function(){
  const $ = s => document.querySelector(s);
  const show = (m,k='ok')=>{
    const b=$('#banner'); if(!b) return console[k==='ok'?'log':'warn'](m);
    b.textContent=m; b.className='banner '+(k==='ok'?'ok':(k==='erro'?'err':'warn'));
    b.style.display='block'; setTimeout(()=>b.style.display='none',2500);
  };
  const getBase = ()=> (localStorage.getItem('BASE_URL')||location.origin).replace(/\/+$/,'');
  const fmt = n => (typeof n==='number' ? n.toLocaleString('pt-BR',{minimumFractionDigits:2}) : (n??''));

  async function fetchWallets(){
    const res = await fetch(getBase()+'/api/v1/wallets',{headers:{Accept:'application/json',
      ...(localStorage.getItem('TOKEN')?{Authorization:'Bearer '+localStorage.getItem('TOKEN')}:{})
    }});
    if(!res.ok) throw new Error('HTTP '+res.status);
    return res.json();
  }

  function normalize(list){
    if (!Array.isArray(list)) list = list?.items || list?.results || [];
    return list.map(w=>({
      id: w.id ?? '',
      nome: w.nome ?? w.name ?? ('Usuário #'+(w.user_id??'')),
      saldo: (typeof w.saldo==='number' ? w.saldo : (typeof w.balance==='number'? w.balance : 0)),
      moeda: w.moeda ?? w.currency ?? 'BRL',
      criado_em: w.criado_em ?? w.created_at ?? ''
    }));
  }

  function render(list){
    const tb = $('#tbWallets');
    tb.innerHTML = list.map(w=>`
      <tr>
        <td>${w.id}</td>
        <td>${w.nome}</td>
        <td>${fmt(w.saldo)}</td>
        <td>${w.moeda}</td>
      </tr>
    `).join('');
    $('#totalCount').textContent = list.length;
  }

  async function reload(){
    try{
      $('#btnReload').disabled = true;
      show('Carregando carteiras…','warn');
      const data = await fetchWallets();
      const norm = normalize(data);
      render(norm);
      show('Carteiras carregadas ✅','ok');
    }catch(e){
      console.warn('[wallets] erro:', e);
      render([]); $('#totalCount').textContent='0';
      show('Falha ao carregar carteiras ❌','erro');
    }finally{
      $('#btnReload').disabled = false;
    }
  }

  window.addEventListener('DOMContentLoaded', ()=>{
    const btn=$('#btnReload'); if(btn && !btn.dataset.bound){ btn.addEventListener('click',ev=>{ev.preventDefault(); reload();}); btn.dataset.bound='1'; }
    reload();
  });
})();

/* atalho global: recarrega carteiras simulando clique no botão */
;(()=>{ window.reloadWallets = ()=> document.getElementById('btnReload')?.click(); })();

/* Atalho global pra usar no console: */
;(()=>{ 
  window.reloadWallets = ()=> document.getElementById('btnReload')?.click();
  console.log("[wallets] reloadWallets() pronto ✅");
})();

/* Delegação: clique em qualquer linha abre o Extrato dessa carteira */
;(() => {
  const tb = document.getElementById('tbWallets');
  if (!tb || tb.dataset.boundClick) return;
  tb.addEventListener('click', (ev) => {
    const tr = ev.target.closest('tr');
    if (!tr) return;
    const id = (tr.cells?.[0]?.textContent || '').trim();
    if (!id) return;
    localStorage.setItem('WALLET_ID', id);
    window.location.href = '/';
  });
  tb.dataset.boundClick = '1';
})();
