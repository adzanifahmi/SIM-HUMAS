// SIM-HUMAS (HUMAS IAIHM) — Service Worker dengan Auto-Update Ikon Momen H-15 & Logo Kustom Admin
const SW_VERSION = 'humas-iaihm-v5';
const ICON_STORE_CACHE = 'humas-iaihm-icon-store';

const SW_MOMENTS = [
  { key: 'tahun_baru', fixed: '01-01' },
  { key: 'isra_miraj', dates: ['2026-01-16', '2027-01-06', '2027-12-26', '2028-12-15', '2029-12-04', '2030-11-23', '2031-11-12'] },
  { key: 'ramadan', dates: ['2026-02-18', '2027-02-08', '2028-01-28', '2029-01-16', '2030-01-05', '2030-12-26', '2031-12-15'] },
  { key: 'idul_fitri', dates: ['2026-03-20', '2027-03-10', '2028-02-27', '2029-02-15', '2030-02-04', '2031-01-25'] },
  { key: 'hardiknas', fixed: '05-02' },
  { key: 'idul_adha', dates: ['2026-05-27', '2027-05-17', '2028-05-05', '2029-04-24', '2030-04-13', '2031-04-03'] },
  { key: 'tahun_baru_islam', dates: ['2026-06-16', '2027-06-06', '2028-05-26', '2029-05-15', '2030-05-04', '2031-04-23'] },
  { key: 'kemerdekaan', fixed: '08-17' },
  { key: 'maulid', dates: ['2026-08-25', '2027-08-15', '2028-08-03', '2029-07-24', '2030-07-13', '2031-07-02'] },
  { key: 'hari_santri', fixed: '10-22' }
];

function getSwActiveMomentKey() {
  const dt = new Date();
  const todayMs = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const yr = dt.getFullYear();
  let best = null;
  SW_MOMENTS.forEach(function (m) {
    const cands = m.fixed ? [(yr - 1) + '-' + m.fixed, yr + '-' + m.fixed, (yr + 1) + '-' + m.fixed] : (m.dates || []);
    cands.forEach(function (ds) {
      const p = ds.split('-').map(Number);
      const tMs = Date.UTC(p[0], p[1] - 1, p[2]);
      const diff = Math.round((tMs - todayMs) / 86400000);
      if (diff <= 15 && diff >= -2) {
        if (!best || Math.abs(diff) < Math.abs(best.diff)) best = { key: m.key, diff: diff };
      }
    });
  });
  return best ? best.key : '';
}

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
      } else if (val === 'normal') {
        await cache.put('/__custom_icon_meta.json', new Response(JSON.stringify({ mode: 'normal' }), {
          headers: { 'Content-Type': 'application/json' }
        }));
        await cache.delete('/__custom_icon.bin');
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
          let i192, i512;
          if (customMeta && customMeta.mode === 'custom') {
            const q = '?v=' + (customMeta.hash || '1');
            i192 = 'assets/custom-app-icon.png' + q;
            i512 = 'assets/custom-app-icon.png' + q;
          } else if (customMeta && customMeta.mode === 'normal') {
            i192 = 'assets/app-icon-192.png';
            i512 = 'assets/app-icon-512.png';
          } else {
            const activeKey = getSwActiveMomentKey();
            i192 = activeKey ? ('assets/moments/' + activeKey + '-192.png?v=20261222b') : 'assets/app-icon-192.png';
            i512 = activeKey ? ('assets/moments/' + activeKey + '-512.png?v=20261222b') : 'assets/app-icon-512.png';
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
