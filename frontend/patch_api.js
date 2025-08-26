(function () {
  function apiBasePatched() {
    const elU = document.getElementById("BASE_URL");
    const elL = document.getElementById("baseUrl");
    const v = (elU?.value || elL?.value || localStorage.getItem("BASE_URL") ||
      (typeof window.BASE_URL_DEFAULT !== "undefined" ? window.BASE_URL_DEFAULT : "")
    ).trim();
    return v.replace(/\/+$/, "");
  }
  function apiTokenPatched() {
    const el = document.getElementById("token");
    return (el?.value || localStorage.getItem("TOKEN") || "").trim();
  }
  // sobrescreve as versões antigas
  window.apiBase  = apiBasePatched;
  window.apiToken = apiTokenPatched;
  console.log("[patch_api] apiBase=", apiBasePatched());
})();
