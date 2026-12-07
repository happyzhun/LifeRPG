// 应用外壳缓存 — 更新版本时改 CACHE_VER
const CACHE_VER = 'liferpg-v5.4.37';
const APP_SHELL = [
  './', './index.html', './manifest.webmanifest', './css/style.css', './egg-gallery.html',
    './pet-gallery.html',
  './js/main.js', './js/data.js', './js/state.js', './js/logic.js', './js/pet.js', './js/petBrain.js', './js/share.js',
  './js/i18n.js', './js/pixel-icons.js', './js/pixify.js', './js/weather.js',
    './js/backup.js',
    './js/notify.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VER).then(c => c.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== CACHE_VER).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_VER).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
