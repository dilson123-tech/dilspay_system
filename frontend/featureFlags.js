/* featureFlags.js — liga/desliga sem tocar no velho */
export const FF = {
  testarConexaoNova: JSON.parse(localStorage.getItem("FF_testarConexaoNova") || "false"),
};

window.setFF = (k, v) => localStorage.setItem(`FF_${k}`, JSON.stringify(!!v));
window.getFF = (k) => JSON.parse(localStorage.getItem(`FF_${k}`) || "false");
