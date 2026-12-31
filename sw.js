// Service worker de Gestion Soirée Gala
// - la page vient TOUJOURS du réseau quand il est disponible (pas d'ancienne version bloquée) ;
// - sans réseau, la dernière version enregistrée s'ouvre, avec les bibliothèques nécessaires au scan.
const CACHE = 'gala-hors-ligne-v1';
const BASE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (u.searchParams.has('nocache')) return;               // vérification de version : réseau seul
    const key = (r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html')) ? './index.html' : r;
    e.respondWith(
      fetch(r).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(key, cp)); } return res; })
              .catch(() => caches.match(key).then(m => m || caches.match('./index.html')))
    );
    return;
  }
  // Bibliothèques (Firebase, lecteur de QR, Excel) : copie gardée, versions figées dans leurs adresses
  if (/(^|\.)gstatic\.com$|(^|\.)jsdelivr\.net$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; })));
  }
});
