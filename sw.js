// SIM-HUMAS (HUMAS IAIHM) — Service Worker (Offline Ringan untuk App Shell & Inventaris)
const SW_VERSION = 'humas-iaihm-v193';
const SHELL_CACHE = 'simhumas-shell-v193';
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
      .then(function () {
        return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
          cs.forEach(function (c) { c.postMessage({ type: 'SW_UPDATED', version: SW_VERSION }); });
        });
      })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  if (/^\/api\//i.test(reqUrl.pathname) || /\/(manifest\.json|sw\.js)$/i.test(reqUrl.pathname)) return;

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
        if (hit) return hit;
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'Gateway Timeout' });
      });
    })
  );
});

let _swBadgeCount = 0;
function applySwBadge(n) {
  _swBadgeCount = Math.max(0, Number(n) || 0);
  try {
    if (self.navigator && self.navigator.setAppBadge) {
      if (_swBadgeCount > 0) self.navigator.setAppBadge(_swBadgeCount).catch(function () {});
      else if (self.navigator.clearAppBadge) self.navigator.clearAppBadge().catch(function () {});
    }
  } catch (_) {}
}

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SET_BADGE') {
    applySwBadge(event.data.count);
  }
});

self.addEventListener('push', function (event) {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {
    data = { title: 'SIM-HUMAS IAIHM', body: event.data ? event.data.text() : 'Ada pembaruan baru.' };
  }
  const title = data.title || 'SIM-HUMAS IAIHM';
  const options = {
    body: data.body || 'Ada pembaruan atau tugas baru di SIM-HUMAS.',
    icon: './assets/app-icon-192.png',
    badge: './assets/app-icon-192.png',
    tag: data.tag || ('simhumas-' + Date.now()),
    renotify: true,
    vibrate: [150, 80, 150],
    data: {
      url: data.url || '/#/',
      title: title,
      body: data.body || '',
      isPopup: Boolean(data.isPopup || (data.url && String(data.url).indexOf('notif_body=') !== -1)),
      itemType: data.itemType || 'arsip',
      item: data.item || null
    }
  };
  applySwBadge((typeof data.badgeCount === 'number' ? data.badgeCount : (_swBadgeCount + 1)));
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, options),
    self.registration.update().catch(function () {}),
    (data.item ? caches.open('simhumas-push-cache').then(function (cache) {
      return cache.match('/_push_pending_items.json').then(function (r) {
        return r ? r.json().catch(function () { return []; }) : [];
      }).then(function (arr) {
        const list = [{ itemType: data.itemType || 'arsip', item: data.item }].concat(Array.isArray(arr) ? arr : []).slice(0, 12);
        return cache.put('/_push_pending_items.json', new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } }));
      });
    }).catch(function () {}) : Promise.resolve()),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      clientList.forEach(function (c) {
        try { c.postMessage({ type: 'PUSH_RECEIVED', url: data.url || '/#/', title: title, itemType: data.itemType || 'arsip', item: data.item || null }); } catch (_) {}
      });
    })
  ]));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const nd = (event.notification && event.notification.data) || {};
  const targetPath = nd.url || '/#/';
  const targetUrl = new URL(targetPath, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const c = clientList[i];
        if (c.url && c.url.indexOf(self.location.origin) === 0 && 'focus' in c) {
          try {
            c.postMessage({
              type: 'PUSH_CLICK_ACTION',
              url: targetPath,
              title: nd.title || 'Notifikasi SIM-HUMAS',
              body: nd.body || '',
              isPopup: Boolean(nd.isPopup),
              itemType: nd.itemType || 'arsip',
              item: nd.item || null
            });
          } catch (_) {}
          if (!nd.isPopup) {
            c.navigate(targetUrl).catch(function () {});
          }
          return c.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
