const GAS_URL = 'https://script.google.com/macros/s/AKfycbwNPXjUp1wMVjHULZ_j2_pldSTJkD2ij2AppPPvKPyzFoSuVZJw2Q76ZzuVZT0hzN3N3Q/exec';

function simpleHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h.toString(36);
}

async function fetchCustomIcon() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const resp = await fetch(GAS_URL + '?action=public.bootstrap&_t=' + Date.now(), {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal
    });
    if (!resp.ok) return '';
    const json = await resp.json();
    const val = json && json.data && json.data.settings && json.data.settings.CUSTOM_APP_ICON;
    return typeof val === 'string' ? val.trim() : '';
  } catch (e) {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  const custom = await fetchCustomIcon();
  let icons;

  if (custom.indexOf('data:image/') === 0) {
    const mimeMatch = custom.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const hash = simpleHash(custom);
    const iconUrl = '/api/app-icon?v=' + hash;
    icons = [
      { src: iconUrl, sizes: '192x192', type: mime, purpose: 'any' },
      { src: iconUrl, sizes: '192x192', type: mime, purpose: 'maskable' }
    ];
  } else {
    icons = [
      { src: 'assets/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'assets/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: 'assets/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'assets/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ];
  }

  const manifest = {
    name: 'HUMAS IAIHM',
    short_name: 'HUMAS IAIHM',
    description: 'SIM-HUMAS — Sistem Informasi Media, Humas & Sarana Prasarana IAI KH. Ahmad Hasyim Muzadi',
    start_url: '/index.html',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#0A0C10',
    theme_color: '#0B2945',
    icons: icons
  };

  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.status(200).send(JSON.stringify(manifest, null, 2));
};
