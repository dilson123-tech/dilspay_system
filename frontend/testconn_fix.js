(function () {
  async function testConn() {
    try {
      const baseFn = (window.apiBase ? window.apiBase() : "").replace(/\/+$/, "");
      if (!baseFn) throw new Error("BASE_URL vazio; preencha e salve a config");
      const url = baseFn + "/api/v1/health";
      const r = await fetch(url, { method: "GET" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const txt = await r.text();
      (window.showBanner || ((m)=>alert(m)))("Conexão OK", "ok");
      console.log("[testConn] OK", url, txt);
    } catch (e) {
      (window.showBanner || ((m)=>alert(m)))("Falha conexão: " + (e?.message || e), "error");
      console.error("[testConn] ERR", e);
    }
  }

  // expõe e re-binda o botão, sem travar outros cliques
  window.testConn = testConn;
  const btn = document.getElementById("testConn");
  if (btn && !btn.dataset._bound_testconn) {
    btn.addEventListener("click", (ev) => { ev.preventDefault(); testConn(); }, { passive: true });
    btn.dataset._bound_testconn = "1";
    console.log("[bind] testConn OK");
  }
})();
