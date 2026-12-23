/* Katriel · funcionamiento sin internet */
const VERSION = 'katriel-v1';
const APP = ['./', './index.html', './nube.js', './firebase-config.js', './manifest.webmanifest', './devocionales.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png',
  './galeria/foto1.jpg', './galeria/foto2.jpg', './galeria/foto3.jpg', './galeria/foto4.jpg',
  './galeria/foto5.jpg', './galeria/foto6.jpg', './galeria/foto7.jpg', './galeria/foto8.jpg'];
const CDN = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(APP.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== VERSION + '-cdn').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // la app: primero la red (para recibir actualizaciones), si no hay internet, la copia guardada
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  if (CDN.includes(u.hostname)) {
    // librerías y letras: copia guardada al instante y se actualiza en segundo plano
    e.respondWith(caches.open(VERSION + '-cdn').then(c => c.match(r).then(m => {
      const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m);
      return m || net;
    })));
  }
});
