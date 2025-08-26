(() => {
  console.log("[Boot] pix_dev_boot.js loaded");
  if (typeof window.gerarPix === "function") {
    console.log("[Boot] gerarPix já existe no window");
    return;
  }
  const BASE = localStorage.getItem("BASE_URL") || "http://127.0.0.1:8000";

  window.gerarPix = async function(userId, valor) {
    try {
      const qs = new URLSearchParams({ user_id: String(userId), valor: String(valor) });
      const h = {};
      const tok = localStorage.getItem("TOKEN");
      if (tok) h["Authorization"] = `Bearer ${tok}`;

      const resp = await fetch(`${BASE}/api/v1/pix/invoices?${qs.toString()}`, {
        method: "POST",
        headers: h
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      console.log("[Boot] PIX criado:", data);
      return data;
    } catch (e) {
      console.error("[Boot gerarPix] erro:", e);
      alert("Falha ao gerar PIX (boot)");
    }
  };
  console.log("[Boot] window.gerarPix definido");
})();

// ===== Botão DEV para chamar gerarPix sem console =====
(() => {
  if (document.getElementById('btnPixBoot')) return; // evita duplicar
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.id = 'btnPixBoot';
    b.textContent = 'Gerar PIX (R$12,50)';
    Object.assign(b.style, {
      position: 'fixed', right: '12px', bottom: '12px', zIndex: 9999,
      padding: '10px 14px', borderRadius: '10px', border: '0',
      background: '#007bff', color: '#fff', cursor: 'pointer',
      boxShadow: '0 4px 10px rgba(0,0,0,.2)'
    });
    b.addEventListener('click', async () => {
      try {
        b.disabled = true; const old = b.textContent; b.textContent = 'Gerando...';
        if (typeof window.gerarPix !== 'function') throw new Error('gerarPix indisponível');
        const r = await gerarPix(1, 12.50);
        console.log('[Boot Btn] retorno:', r);
        const out = document.querySelector('#pixOutput');
        if (out) out.scrollIntoView({ behavior: 'smooth', block: 'center' });
        b.textContent = old; b.disabled = false;
      } catch (e) {
        console.error(e); alert('Falha ao gerar PIX');
        b.textContent = 'Gerar PIX (R$12,50)'; b.disabled = false;
      }
    });
    document.body.appendChild(b);
  });
})();

// --- Fix CSS do botão (overrides com !important) ---
(function fixPixBootBtn(){
  const sid = 'pix-boot-style';
  if (document.getElementById(sid)) return;
  const st = document.createElement('style');
  st.id = sid;
  st.textContent = `
  #btnPixBoot{
    position: fixed !important;
    right: 12px !important;
    bottom: 12px !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: auto !important;
    min-width: 180px !important;
    max-width: 240px !important;
    padding: 10px 14px !important;
    border: 0 !important;
    border-radius: 10px !important;
    background: #007bff !important;
    color: #fff !important;
    white-space: nowrap !important;
    z-index: 999999 !important;
    box-shadow: 0 4px 10px rgba(0,0,0,.2) !important;
    font: 500 14px/1.2 system-ui, -apple-system, Segoe UI, Roboto, sans-serif !important;
  }
  #btnPixBoot:hover{ filter: brightness(1.05) !important; }
  `;
  document.head.appendChild(st);
})();

// ===== Layout & Saldo =====
document.addEventListener('DOMContentLoaded', () => {
  try {
    // 1) Agrupar cabeçalho e filtros iniciais numa grade
    const topContainer = document.querySelector('.top-grid') || document.querySelector('.filters, .panel, .box');
    if (topContainer && !topContainer.classList.contains('top-grid')) {
      topContainer.classList.add('top-grid');
    }

    // 2) Achar o bloco "Saldo Atual" por texto e transformá-lo em mini card
    const allBlocks = Array.from(document.querySelectorAll('div,section,article'));
    const saldoBlock = allBlocks.find(el => /Saldo\s*Atual/i.test(el.textContent));
    if (saldoBlock && !saldoBlock.classList.contains('saldo-mini')) {
      saldoBlock.classList.add('saldo-mini');
      // Se estiver ‘no meio’, move para o topo à direita (segunda coluna)
      if (topContainer && saldoBlock.parentElement !== topContainer) {
        topContainer.appendChild(saldoBlock);
      }
      // Limpa estilos exagerados inline
      saldoBlock.style.width = 'auto';
      saldoBlock.style.height = 'auto';
    }

    // 3) Atualizar saldo automaticamente
    (async function updateSaldo(){
      const saldoEl = saldoBlock || document.querySelector('.saldo-mini');
      if (!saldoEl) return;

      // tenta pegar o ledger selecionado/digitado
      const sel = document.querySelector('select, input[type="number"], input[type="text"]');
      let ledgerId = 1;
      // heurística: há um input ao lado do label "ou digite:"
      try {
        const byLabel = Array.from(document.querySelectorAll('label')).find(l=>/ou\s*digite/i.test(l.textContent));
        if (byLabel) {
          const inp = byLabel.parentElement.querySelector('input');
          if (inp && inp.value) ledgerId = Number(inp.value) || 1;
        }
      } catch(_) {}
      // fallback: se houver um <select> de ledger
      try {
        const s = Array.from(document.querySelectorAll('select')).find(s=>/ledger/i.test((s.id||'')+(s.name||'')));
        if (s && s.value) ledgerId = Number(s.value) || ledgerId;
      } catch(_) {}

      const BASE = localStorage.getItem('BASE_URL') || 'http://127.0.0.1:8000';
      const headers = {};
      const tok = localStorage.getItem('TOKEN'); if (tok) headers['Authorization'] = `Bearer ${tok}`;

      // 3a) tenta endpoint de saldo direto (se existir)
      let valor = null;
      try {
        const r = await fetch(`${BASE}/api/v1/ledger/${ledgerId}/balance`, { headers });
        if (r.ok) { const d = await r.json(); valor = Number(d?.saldo ?? d?.balance ?? d?.valor ?? 0); }
      } catch(_){}

      // 3b) se não houver endpoint, tenta somar a coluna "VALOR" da tabela
      if (valor === null) {
        try {
          const ths = Array.from(document.querySelectorAll('table thead th'));
          const idx = ths.findIndex(th => /valor/i.test(th.textContent));
          if (idx >= 0) {
            let sum = 0;
            const rows = Array.from(document.querySelectorAll('table tbody tr'));
            for (const tr of rows) {
              const tds = tr.querySelectorAll('td');
              const cell = tds[idx];
              if (!cell) continue;
              const num = Number(String(cell.textContent).replace(/[^\d,.-]/g,'').replace('.','').replace(',','.'));
              if (!Number.isNaN(num)) sum += num;
            }
            valor = sum;
          }
        } catch(_){}
      }

      // 3c) Render no cartão
      const content = `
        <h4>💰 Saldo Atual <small>(ledger ${ledgerId})</small></h4>
        <div class="valor">R$ ${Number(valor ?? 0).toFixed(2)}</div>
      `;
      saldoEl.innerHTML = content;
    })();

  } catch(e) {
    console.warn('[layout/saldo]', e);
  }
});

// ---- Hotfix layout topo: remove .top-grid errada e coloca saldo acima da tabela ----
(function fixLayoutSafe(){
  // 1) remove qualquer .top-grid que eu tenha adicionado
  document.querySelectorAll('.top-grid').forEach(el => el.classList.remove('top-grid'));

  // 2) acha o cartão de saldo
  const saldo = document.querySelector('.saldo-mini');
  if (!saldo) return;

  // 3) acha a "primeira seção de tabela" para ancorar o saldo acima
  const tableAnchor =
    document.querySelector('.table-wrap') ||
    document.querySelector('table')?.closest('section,div') ||
    document.querySelector('#tabela, .lista, .content, main, body');

  if (tableAnchor && tableAnchor.parentElement) {
    try { tableAnchor.parentElement.insertBefore(saldo, tableAnchor); } catch(_) {}
  }

  // 4) estilos seguros
  Object.assign(saldo.style, {
    maxWidth: '360px',
    margin: '12px auto',
    width: 'auto',
    height: 'auto'
  });
})();

// ---- v6: Fix robusto de posicionamento do Saldo ----
(() => {
  console.log("[Boot v6] saldo-card fix start");

  function findTableAnchor() {
    return (
      document.querySelector('.table-wrap') ||
      (document.querySelector('table') && document.querySelector('table').closest('section,div')) ||
      document.querySelector('#tabela, .lista, .content, main, body')
    );
  }

  function ensureSaldoCard() {
    // tenta achar por classe que criamos
    let card = document.querySelector('.saldo-mini');
    if (card) return card;

    // tenta achar por texto “Saldo Atual”
    const candidates = Array.from(document.querySelectorAll('div,section,article'));
    card = candidates.find(el => /Saldo\s*Atual/i.test(el.textContent || ""));
    if (card) {
      card.classList.add('saldo-mini');
      return card;
    }

    // não achou? cria do zero
    card = document.createElement('div');
    card.className = 'saldo-mini';
    card.innerHTML = `
      <h4>💰 Saldo Atual <small>(ledger 1)</small></h4>
      <div class="valor">R$ 0,00</div>
    `;
    return card;
  }

  async function placeAndUpdate() {
    const anchor = findTableAnchor();
    const card = ensureSaldoCard();
    if (!anchor || !card) return false;

    if (card.parentElement !== anchor.parentElement) {
      try { anchor.parentElement.insertBefore(card, anchor); } catch {}
    }

    // estilos seguros
    Object.assign(card.style, {
      maxWidth: '360px',
      margin: '12px auto',
      width: 'auto',
      height: 'auto'
    });

    // tenta atualizar saldo
    try {
      const BASE = localStorage.getItem('BASE_URL') || 'http://127.0.0.1:8000';
      const headers = {};
      const tok = localStorage.getItem('TOKEN'); if (tok) headers['Authorization'] = `Bearer ${tok}`;

      // heurística pro ledgerId
      let ledgerId = 1;
      const byLabel = Array.from(document.querySelectorAll('label')).find(l=>/ou\s*digite/i.test(l.textContent||''));
      const inp = byLabel?.parentElement?.querySelector('input');
      if (inp && inp.value) ledgerId = Number(inp.value) || 1;

      let valor = null;
      try {
        const r = await fetch(`${BASE}/api/v1/ledger/${ledgerId}/balance`, { headers });
        if (r.ok) { const d = await r.json(); valor = Number(d?.saldo ?? d?.balance ?? d?.valor ?? 0); }
      } catch {}

      const valEl = card.querySelector('.valor');
      if (valEl) valEl.textContent = `R$ ${Number(valor ?? 0).toFixed(2)}`;
      const small = card.querySelector('h4 small');
      if (small) small.textContent = `(ledger ${ledgerId})`;
    } catch (e) {
      console.warn("[Boot v6] update saldo erro:", e);
    }

    console.log("[Boot v6] saldo-card OK");
    return true;
  }

  // retries (DOM pode montar depois)
  let tries = 0;
  const iv = setInterval(async () => {
    tries++;
    const ok = await placeAndUpdate();
    if (ok || tries > 30) clearInterval(iv);
    if (tries === 1) console.log("[Boot v6] tentando posicionar saldo...");
  }, 300);
})();

// v7 — layout polish: saldo à esquerda + respiro nos CSV/badges
document.addEventListener('DOMContentLoaded', () => {
  // 1) Saldo Atual: gruda à esquerda
  const card = document.getElementById('saldoCard');
  if (card) {
    // tira centralização e aproxima do topo esquerdo
    card.style.margin = '14px 0 8px 0';
    card.style.maxWidth = '360px';
  }

  // 2) Respiro entre "Baixar CSV" e os badges de Crédito/Débito/Saldo
  try {
    // acha qualquer elemento que contenha "Crédito R$"
    const badgeNode = Array.from(document.querySelectorAll('*')).find(n =>
      /Cr[eê]dito\s*R\$\s*/i.test((n.textContent || '').trim())
    );
    if (badgeNode) {
      // sobe ao container e aplica margin-top
      const wrap = badgeNode.closest('div, section, article') || badgeNode.parentElement;
      if (wrap) wrap.style.marginTop = '10px';
    }

    // garante também um espaçamento embaixo da fileira dos botões "Baixar CSV"
    const csvBtn = Array.from(document.querySelectorAll('button'))
      .find(b => /Baixar\s*CSV/i.test(b.textContent || ''));
    if (csvBtn) {
      const row = csvBtn.closest('div, section, article') || csvBtn.parentElement;
      if (row) row.style.marginBottom = '10px';
    }
  } catch (e) {
    console.warn('[v7 layout polish]', e);
  }
});

// ===== Layout & Saldo =====
document.addEventListener('DOMContentLoaded', () => {
  try {
    // 1) Agrupar cabeçalho e filtros iniciais numa grade
    const topContainer = document.querySelector('.top-grid') || document.querySelector('.filters, .panel, .box');
    if (topContainer && !topContainer.classList.contains('top-grid')) {
      topContainer.classList.add('top-grid');
    }

    // 2) Achar o bloco "Saldo Atual" por texto e transformá-lo em mini card
    const allBlocks = Array.from(document.querySelectorAll('div,section,article'));
    const saldoBlock = allBlocks.find(el => /Saldo\s*Atual/i.test(el.textContent));
    if (saldoBlock && !saldoBlock.classList.contains('saldo-mini')) {
      saldoBlock.classList.add('saldo-mini');
      // Se estiver ‘no meio’, move para o topo à direita (segunda coluna)
      if (topContainer && saldoBlock.parentElement !== topContainer) {
        topContainer.appendChild(saldoBlock);
      }
      // Limpa estilos exagerados inline
      saldoBlock.style.width = 'auto';
      saldoBlock.style.height = 'auto';
    }

    // 3) Atualizar saldo automaticamente
    (async function updateSaldo(){
      const saldoEl = saldoBlock || document.querySelector('.saldo-mini');
      if (!saldoEl) return;

      // tenta pegar o ledger selecionado/digitado
      const sel = document.querySelector('select, input[type="number"], input[type="text"]');
      let ledgerId = 1;
      // heurística: há um input ao lado do label "ou digite:"
      try {
        const byLabel = Array.from(document.querySelectorAll('label')).find(l=>/ou\s*digite/i.test(l.textContent));
        if (byLabel) {
          const inp = byLabel.parentElement.querySelector('input');
          if (inp && inp.value) ledgerId = Number(inp.value) || 1;
        }
      } catch(_) {}
      // fallback: se houver um <select> de ledger
      try {
        const s = Array.from(document.querySelectorAll('select')).find(s=>/ledger/i.test((s.id||'')+(s.name||'')));
        if (s && s.value) ledgerId = Number(s.value) || ledgerId;
      } catch(_) {}

      const BASE = localStorage.getItem('BASE_URL') || 'http://127.0.0.1:8000';
      const headers = {};
      const tok = localStorage.getItem('TOKEN'); if (tok) headers['Authorization'] = `Bearer ${tok}`;

      // 3a) tenta endpoint de saldo direto (se existir)
      let valor = null;
      try {
        const r = await fetch(`${BASE}/api/v1/ledger/${ledgerId}/balance`, { headers });
        if (r.ok) { const d = await r.json(); valor = Number(d?.saldo ?? d?.balance ?? d?.valor ?? 0); }
      } catch(_){}

      // 3b) se não houver endpoint, tenta somar a coluna "VALOR" da tabela
      if (valor === null) {
        try {
          const ths = Array.from(document.querySelectorAll('table thead th'));
          const idx = ths.findIndex(th => /valor/i.test(th.textContent));
          if (idx >= 0) {
            let sum = 0;
            const rows = Array.from(document.querySelectorAll('table tbody tr'));
            for (const tr of rows) {
              const tds = tr.querySelectorAll('td');
              const cell = tds[idx];
              if (!cell) continue;
              const num = Number(String(cell.textContent).replace(/[^\d,.-]/g,'').replace('.','').replace(',','.'));
              if (!Number.isNaN(num)) sum += num;
            }
            valor = sum;
          }
        } catch(_){}
      }

      // 3c) Render no cartão
      const content = `
        <h4>💰 Saldo Atual <small>(ledger ${ledgerId})</small></h4>
        <div class="valor">R$ ${Number(valor ?? 0).toFixed(2)}</div>
      `;
      saldoEl.innerHTML = content;
    })();

  } catch(e) {
    console.warn('[layout/saldo]', e);
  }
});

// ---- Hotfix layout topo: remove .top-grid errada e coloca saldo acima da tabela ----
(function fixLayoutSafe(){
  // 1) remove qualquer .top-grid que eu tenha adicionado
  document.querySelectorAll('.top-grid').forEach(el => el.classList.remove('top-grid'));

  // 2) acha o cartão de saldo
  const saldo = document.querySelector('.saldo-mini');
  if (!saldo) return;

  // 3) acha a "primeira seção de tabela" para ancorar o saldo acima
  const tableAnchor =
    document.querySelector('.table-wrap') ||
    document.querySelector('table')?.closest('section,div') ||
    document.querySelector('#tabela, .lista, .content, main, body');

  if (tableAnchor && tableAnchor.parentElement) {
    try { tableAnchor.parentElement.insertBefore(saldo, tableAnchor); } catch(_) {}
  }

  // 4) estilos seguros
  Object.assign(saldo.style, {
    maxWidth: '360px',
    margin: '12px auto',
    width: 'auto',
    height: 'auto'
  });
})();

// v8 — organiza topo em grade real (Form à esquerda, Ações à direita)
document.addEventListener('DOMContentLoaded', () => {
  try {
    // acha o bloco do formulário (tem o label/base_url)
    const baseUrlInput = Array.from(document.querySelectorAll('input,textarea'))
      .find(el => /http:\/\/127\.0\.0\.1:18000|BASE_URL/i.test(el.value || el.placeholder || '')) ||
      Array.from(document.querySelectorAll('label')).find(l => /BASE_URL/i.test(l.textContent || ''));
    const formBox = baseUrlInput ? (baseUrlInput.closest('section,div') || baseUrlInput.parentElement) : null;

    // acha o bloco de ações (tem "Salvar Config"/"Limpar"/"Atualizar lista")
    const actionBtn = Array.from(document.querySelectorAll('button'))
      .find(b => /(Salvar Config|Limpar|Atualizar lista)/i.test(b.textContent || ''));
    const actionsBox = actionBtn ? (actionBtn.closest('section,div') || actionBtn.parentElement) : null;

    if (!formBox || !actionsBox) return;

    // host = ancestral comum
    const host = (function h(a, b) {
      const seen = new Set();
      for (let n = a; n; n = n.parentElement) seen.add(n);
      for (let m = b; m; m = m.parentElement) if (seen.has(m)) return m;
      return document.body;
    })(formBox, actionsBox);

    // aplica classes
    host.classList.add('split-host');
    formBox.classList.add('split-left');
    actionsBox.classList.add('split-right');

    // pequenos ajustes para limpar bordas/linha central
    host.style.border = 'none';
    if (host.style.backgroundImage) host.style.backgroundImage = 'none';
    host.querySelectorAll('[style*="border-right"],[style*="border-left"]').forEach(el => {
      el.style.borderRight = '0';
      el.style.borderLeft = '0';
    });

  } catch (e) {
    console.warn('[v8 layout grid]', e);
  }
});

// v9 — limpeza de saldo duplicado + grid robusto topo + respiros
document.addEventListener('DOMContentLoaded', () => {
  // 1) Remover qualquer "Saldo Atual" que não seja nosso #saldoCard
  try {
    const keep = document.getElementById('saldoCard');
    const nodes = Array.from(document.querySelectorAll('div,section,article'));
    nodes.forEach(n => {
      if (n === keep) return;
      const txt = (n.textContent || '').replace(/\s+/g,' ').trim();
      if (/^💰\s*Saldo\s*Atual/i.test(txt) || /\bSaldo\s*Atual\b/i.test(txt)) {
        // Se contém input/labels de filtro, não é o card (pula)
        if (n.querySelector('input,select,textarea,label,button')) return;
        // remove só o bloco visual que faz o cardzão
        if (n.parentElement) {
          try { n.parentElement.removeChild(n); } catch {}
        }
      }
    });
  } catch (e) { console.warn('[v9] limpar saldo duplicado', e); }

  // 2) Topo em duas colunas (Form à esquerda, Ações à direita)
  try {
    // util: encontra elemento por texto aproximado
    const findByText = (sel, re) =>
      Array.from(document.querySelectorAll(sel)).find(el => re.test((el.textContent||'').trim()));

    // container do formulário: pegue o primeiro bloco que contenha BASE_URL, Token, Entrar
    let formBox = null;
    {
      const hit = findByText('label,div,section,article', /(BASE_URL|Token|Entrar)/i);
      if (hit) formBox = hit.closest('section,div,article') || hit.parentElement;
    }

    // container das ações: pegue bloco que contenha "Salvar Config"
    let actionsBox = null;
    {
      const btn = findByText('button', /Salvar\s*Config/i);
      if (btn) actionsBox = btn.closest('section,div,article') || btn.parentElement;
    }

    if (formBox && actionsBox) {
      // ancestral comum
      const common = (() => {
        const seen = new Set();
        for (let a = formBox; a; a = a.parentElement) seen.add(a);
        for (let b = actionsBox; b; b = b.parentElement) if (seen.has(b)) return b;
        return document.body;
      })();

      // aplica grid no ancestral e remove quaisquer bordas/linhas verticais
      Object.assign(common.style, {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '16px',
        maxWidth: '1100px',
        margin: '0 auto'
      });
      if (window.innerWidth >= 1100) {
        common.style.gridTemplateColumns = '1fr 1fr';
      }

      // garante que os dois blocos se comportem como colunas
      Object.assign(formBox.style, { alignSelf: 'start' });
      Object.assign(actionsBox.style, { alignSelf: 'start' });

      // mata linhas verticais/bordas internas teimosas
      [common, formBox, actionsBox].forEach(el => {
        if (!el) return;
        el.style.backgroundImage = 'none';
        if (el.style.borderLeft) el.style.borderLeft = '0';
        if (el.style.borderRight) el.style.borderRight = '0';
      });

      // botões de ação sem width total
      actionsBox.querySelectorAll('button').forEach(b => {
        b.style.width = 'auto';
        b.style.minWidth = '160px';
        b.style.margin = '6px 0';
      });
    }
  } catch (e) { console.warn('[v9] grid topo', e); }

  // 3) Respiro entre "Baixar CSV" e badges
  try {
    const csvBtn = Array.from(document.querySelectorAll('button'))
      .find(b => /Baixar\s*CSV/i.test((b.textContent||'')));
    if (csvBtn) {
      const row = csvBtn.closest('div,section,article') || csvBtn.parentElement;
      if (row) row.style.marginBottom = '10px';
    }
    const badgeNode = Array.from(document.querySelectorAll('*'))
      .find(n => /Cr[eê]dito\s*R\$/i.test((n.textContent||'')));
    if (badgeNode) {
      const wrap = badgeNode.closest('div,section,article') || badgeNode.parentElement;
      if (wrap) wrap.style.marginTop = '10px';
    }
  } catch (e) { console.warn('[v9] respiros', e); }
});

// v11 — organiza faixa de filtros/CSV em linha com wrap e tamanhos consistentes
document.addEventListener('DOMContentLoaded', () => {
  // acha um container que tenha os botões de período/CSV/limpar
  const hasKeywords = (n) => /(Hoje|Últimos\s*7d|Últimos\s*30d|Este mês|Aplicar Filtros|Baixar CSV|Limpar)/i.test((n.textContent||''));
  const panel = Array.from(document.querySelectorAll('div,section,article'))
    .find(n => hasKeywords(n) && n.querySelector('button'));

  if (!panel) return;

  // vira um flex row com wrap
  Object.assign(panel.style, {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    alignItems: 'center',
    padding: '12px',
  });

  // padroniza botões
  panel.querySelectorAll('button').forEach(b => {
    b.style.width = 'auto';
    b.style.minWidth = /Hoje|Últimos|Este mês/i.test(b.textContent||'') ? '100px' : '140px';
    b.style.padding = '8px 12px';
    b.style.borderRadius = '10px';
    b.style.margin = '0';
    b.style.display = 'inline-flex';
    b.style.alignItems = 'center';
    b.style.justifyContent = 'center';
    b.style.height = 'auto';
  });

  // se existir algum bloco-embalagem que deixou o "Limpar" gigante, desmonta
  const limparBtn = Array.from(panel.querySelectorAll('button')).find(b => /Limpar/i.test(b.textContent||''));
  if (limparBtn) {
    const wrap = limparBtn.parentElement;
    // se o wrapper tem dimensões exageradas, neutraliza
    if (wrap && wrap !== panel) {
      wrap.style.width = 'auto';
      wrap.style.height = 'auto';
      wrap.style.padding = '0';
      wrap.style.margin = '0';
      wrap.style.display = 'contents'; // preserva o fluxo, mata a caixa
    }
  }

  // respiros com a tabela/badges
  const badges = Array.from(document.querySelectorAll('*')).find(n => /Cr[eê]dito\s*R\$/i.test((n.textContent||'')));
  if (badges) {
    const badgesWrap = badges.closest('div,section,article') || badges.parentElement;
    if (badgesWrap) badgesWrap.style.marginTop = '10px';
  }
  const csvAny = Array.from(panel.querySelectorAll('button')).find(b => /Baixar\s*CSV/i.test(b.textContent||''));
  if (csvAny) {
    (panel.closest('div,section,article') || panel).style.marginBottom = '10px';
  }
});
