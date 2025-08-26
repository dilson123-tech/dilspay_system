(function () {
  const BACKEND = "http://127.0.0.1:8000";
  try {
    localStorage.setItem("BASE_URL", BACKEND);
    if (!localStorage.getItem("WALLET_ID")) localStorage.setItem("WALLET_ID", "1");

    const elU = document.getElementById("BASE_URL");
    const elL = document.getElementById("baseUrl");
    if (elU) elU.value = BACKEND;
    if (elL) elL.value = BACKEND;

    console.log("[boot_fix] BASE_URL aplicado:", BACKEND);
  } catch (e) {
    console.error("[boot_fix] falhou:", e);
  }
})();
