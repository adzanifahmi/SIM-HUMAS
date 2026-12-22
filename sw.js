// SIM-HUMAS (HUMAS IAIHM) — Service Worker dengan Dukungan Logo Kustom Admin Darurat
const SW_VERSION = 'humas-iaihm-v6';
const ICON_STORE_CACHE = 'humas-iaihm-icon-store';

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bstr = atob(parts[1] || '');
  let n = bstr.length;
  const u8 = new Uint8Array(n);
  while (n--) u8[n] = bstr.charCodeAt(n);
  return new Blob([u8], { type: mime });
}

function simpleHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h.toString(36);
}

self.addEventListener('message', function (event) {
  const d = event.data;
  if (!d || d.type !== 'SET_CUSTOM_ICON') return;
  const val = String(d.value || '').trim();
  event.waitUntil(
    caches.open(ICON_STORE_CACHE).then(async function (cache) {
      if (val.indexOf('data:image/') === 0) {
        const blob = dataUrlToBlob(val);
        const hash = simpleHash(val);
        await cache.put('/__custom_icon_meta.json', new Response(JSON.stringify({ mode: 'custom', hash: hash }), {
          headers: { 'Content-Type': 'application/json' }
        }));
        await cache.put('/__custom_icon.bin', new Response(blob, {
          headers: { 'Content-Type': blob.type || 'image/png', 'Cache-Control': 'no-cache' }
        }));
      } else {
        await cache.delete('/__custom_icon_meta.json');
        await cache.delete('/__custom_icon.bin');
      }
    }).catch(function () {})
  );
});

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === ICON_STORE_CACHE ? Promise.resolve() : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);

  if (reqUrl.origin === self.location.origin && /\/assets\/custom-app-icon\.png$/i.test(reqUrl.pathname)) {
    event.respondWith(
      caches.open(ICON_STORE_CACHE).then(function (cache) {
        return cache.match('/__custom_icon.bin').then(function (hit) {
          return hit || fetch('assets/app-icon-512.png');
        });
      }).catch(function () { return fetch('assets/app-icon-512.png'); })
    );
    return;
  }

  if (reqUrl.origin === self.location.origin && /\/manifest\.json$/i.test(reqUrl.pathname)) {
    event.respondWith(
      Promise.all([
        fetch(event.request),
        caches.open(ICON_STORE_CACHE).then(function (c) { return c.match('/__custom_icon_meta.json'); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; })
      ]).then(function (pair) {
        const resp = pair[0];
        const customMeta = pair[1];
        return resp.json().then(function (manifest) {
          let i192 = 'assets/app-icon-192.png';
          let i512 = 'assets/app-icon-512.png';
          if (customMeta && customMeta.mode === 'custom') {
            const q = '?v=' + (customMeta.hash || '1');
            i192 = 'assets/custom-app-icon.png' + q;
            i512 = 'assets/custom-app-icon.png' + q;
          }
          manifest.icons = [
            { src: i192, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: i192, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: i512, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: i512, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
          ];
          return new Response(JSON.stringify(manifest), {
            status: 200,
            headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' }
          });
        });
      }).catch(function () { return fetch(event.request); })
    );
    return;
  }

  event.respondWith(
    fetch(event.request).catch(function () {
      return caches.match(event.request);
    })
  );
});
