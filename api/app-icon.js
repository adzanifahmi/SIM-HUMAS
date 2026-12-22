const fs = require('fs');
const path = require('path');

const GAS_URL = 'https://script.google.com/macros/s/AKfycbwNPXjUp1wMVjHULZ_j2_pldSTJkD2ij2AppPPvKPyzFoSuVZJw2Q76ZzuVZT0hzN3N3Q/exec';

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

  if (custom.indexOf('data:image/') === 0) {
    const m = custom.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (m) {
      const mime = m[1];
      const buf = Buffer.from(m[2], 'base64');
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
      return res.status(200).send(buf);
    }
  }

  try {
    const fallbackPath = path.join(process.cwd(), 'assets', 'app-icon-192.png');
    const buf = fs.readFileSync(fallbackPath);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    return res.status(200).send(buf);
  } catch (e) {
    res.writeHead(302, { Location: '/assets/app-icon-192.png' });
    return res.end();
  }
};
