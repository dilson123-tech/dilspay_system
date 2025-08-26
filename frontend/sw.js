/* SW com logs pra depurar */
self.addEventListener('install', e => {
  console.log('[SW] install');
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  console.log('[SW] activate');
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', e => {
  try {
    const u = new URL(e.request.url);
    if (u.origin === self.location.origin) console.log('[SW] fetch:', u.pathname);
  } catch {}
});
self.addEventListener('message', e => {
  console.log('[SW] mensagem recebida:', e.data);
});
self.addEventListener('message', e => {
  console.log('[SW] mensagem recebida:', e.data);
  e.source.postMessage("pong: " + e.data);
});
self.addEventListener('message', e => {
  console.log('[SW] mensagem recebida:', e.data);
  // responde de volta
  e.source.postMessage("pong do SW");
});

self.addEventListener('message', e => {
  console.log('[SW] mensagem recebida:', e.data);
  // responde para a página
  e.source.postMessage("pong do SW");
});
