// api.js — adaptador único para requests
export async function api(path, opts = {}) {
  const base = (localStorage.getItem("BASE_URL") || "http://127.0.0.1:8000").replace(/\/$/,'');
  const token = localStorage.getItem("TOKEN") || "";
  const headers = { ...(opts.headers||{}), ...(token ? {Authorization:`Bearer ${token}`} : {}) };

  const res = await fetch(`${base}${path}`, { ...opts, headers });
  if (!res.ok) {
    const txt = await res.text().catch(()=>"");
    throw new Error(`HTTP ${res.status} ${res.statusText} — ${txt}`);
  }
  const ctype = res.headers.get("content-type") || "";
  return ctype.includes("application/json") ? res.json() : res.text();
}
