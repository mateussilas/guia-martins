// Service worker: deixa o site abrir rápido e funcionar sem sinal nas páginas já visitadas.
const VERSAO = 'gm-__VERSAO__';
// o Cloudflare Pages serve /offline.html como /offline (com redirecionamento), então guardamos /offline
const BASE = ['/', '/offline', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // painel, API e dados internos nunca ficam guardados no aparelho
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/painel') || url.pathname.startsWith('/_dados/') || url.pathname.startsWith('/admin')) return;
  if (req.mode === 'navigate') {
    // páginas: rede primeiro, cópia guardada se não houver sinal
    e.respondWith(fetch(req).then((r) => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(VERSAO).then((k) => k.put(req, c)); } return r; })
      .catch(() => caches.match(req).then((r) => r || caches.match('/offline'))));
    return;
  }
  // arquivos: cópia guardada primeiro
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const c = r.clone(); caches.open(VERSAO).then((k) => k.put(req, c)); }
    return r;
  })));
});
