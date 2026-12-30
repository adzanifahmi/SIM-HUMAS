// SIM-HUMAS (HUMAS IAIHM) — Service Worker (Offline Ringan untuk App Shell & Inventaris)
const SW_VERSION = 'humas-iaihm-v113';
const SHELL_CACHE = 'simhumas-shell-v113';
const SHELL_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/icons.js',
  './js/i18n.js',
  './js/store.js',
  './js/api.js',
  './js/views-portal.js',
  './js/views-sarpras.js',
  './js/views-kebersihan.js',
  './js/views-media-humas.js',
  './js/views-manajerial.js',
  './js/theme-moments.js',
  './js/tour.js',
  './js/app.js',
  './js/vendor/qrcode.min.js',
  './assets/logo-simhumas.png',
  './assets/app-icon-192.png'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(SHELL_ASSETS.map(function (u) {
        return cache.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === SHELL_CACHE ? Promise.resolve() : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  if (/^\/api\//i.test(reqUrl.pathname) || /\/manifest\.json$/i.test(reqUrl.pathname)) return;

  const isCodeOrDoc = event.request.mode === 'navigate' || /\.(html|js|css)$/i.test(reqUrl.pathname) || reqUrl.pathname === '/';
  const netReq = isCodeOrDoc ? new Request(event.request, { cache: 'no-cache' }) : event.request;
  event.respondWith(
    fetch(netReq).then(function (resp) {
      if (resp && resp.ok && resp.type === 'basic') {
        const clone = resp.clone();
        caches.open(SHELL_CACHE).then(function (c) { c.put(event.request, clone); }).catch(function () {});
      }
      return resp;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    })
  );
});
