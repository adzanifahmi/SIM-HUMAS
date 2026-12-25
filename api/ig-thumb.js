// Vercel Serverless Proxy untuk Thumbnail Postingan / Reels Instagram
// Mengatasi pemblokiran Cross-Origin-Resource-Policy & redirect login /media/?size=m di browser

function decodeHtmlUrl(u) {
  return String(u || '')
    .replace(/\\u0026/g, '&')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&')
    .trim();
}

async function fetchWithTimeout(url, headers, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 6000);
  try {
    return await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: headers || {},
      signal: ctrl.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

async function extractIgImageUrl(code) {
  const embedUrls = [
    'https://www.instagram.com/p/' + encodeURIComponent(code) + '/embed/captioned/',
    'https://www.instagram.com/reel/' + encodeURIComponent(code) + '/embed/captioned/'
  ];
  const patterns = [
    /class="EmbeddedMediaImage"[^>]*\bsrc="([^"]+)"/i,
    /\bsrc="([^"]+)"[^>]*class="EmbeddedMediaImage"/i,
    /\bposter="([^"]+)"/i,
    /"display_url"\s*:\s*"([^"]+)"/i,
    /"thumbnail_src"\s*:\s*"([^"]+)"/i,
    /"thumbnail_url"\s*:\s*"([^"]+)"/i,
    /src="(https:\/\/scontent[^"]+)"/i,
    /background-image:\s*url\(['"]?(https:\/\/scontent[^'")]+)['"]?\)/i
  ];

  // 1. Coba endpoint /p/ dan /reel/ embed/captioned
  for (let u = 0; u < embedUrls.length; u++) {
    try {
      const r1 = await fetchWithTimeout(
        embedUrls[u],
        {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml'
        },
        7500
      );
      if (r1.ok) {
        const html = await r1.text();
        for (let i = 0; i < patterns.length; i++) {
          const m = html.match(patterns[i]);
          if (m && m[1]) {
            const url = decodeHtmlUrl(m[1]);
            if (/^https:\/\//i.test(url) && !/static\.cdninstagram\.com\/rsrc/i.test(url)) return url;
          }
        }
      }
    } catch (_) {}
  }

  // 2. Fallback: coba crawler UA (WhatsApp / Facebook bot) untuk og:image
  try {
    const r2 = await fetchWithTimeout(
      'https://www.instagram.com/p/' + encodeURIComponent(code) + '/',
      {
        'User-Agent': 'WhatsApp/2.23.20.0',
        'Accept': 'text/html'
      },
      7000
    );
    if (r2.ok) {
      const html2 = await r2.text();
      const og = html2.match(/property="og:image"\s+content="([^"]+)"/i) || html2.match(/content="([^"]+)"\s+property="og:image"/i);
      if (og && og[1]) {
        const url = decodeHtmlUrl(og[1]);
        if (/^https:\/\//i.test(url) && !/static\.cdninstagram\.com\/rsrc/i.test(url)) return url;
      }
    }
  } catch (_) {}

  return '';
}

module.exports = async function handler(req, res) {
  const code = String((req.query && req.query.code) || '').trim();
  if (!/^[A-Za-z0-9_-]{5,40}$/.test(code)) {
    return res.status(400).send('Invalid shortcode');
  }

  try {
    // Coba langsung /media/?size=l terlebih dahulu bila server mengembalikan image/*
    try {
      const direct = await fetchWithTimeout(
        'https://www.instagram.com/p/' + encodeURIComponent(code) + '/media/?size=l',
        { 'User-Agent': 'WhatsApp/2.23.20.0' },
        5000
      );
      const ctDirect = String(direct.headers.get('content-type') || '');
      if (direct.ok && /^image\//i.test(ctDirect)) {
        const buf = Buffer.from(await direct.arrayBuffer());
        res.setHeader('Content-Type', ctDirect);
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        return res.status(200).send(buf);
      }
    } catch (_) {}

    const imgUrl = await extractIgImageUrl(code);
    if (!imgUrl) {
      return res.status(404).send('Thumbnail not available');
    }

    const imgResp = await fetchWithTimeout(imgUrl, {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }, 6000);
    const ct = String(imgResp.headers.get('content-type') || '');
    if (!imgResp.ok || !/^image\//i.test(ct)) {
      return res.status(404).send('Thumbnail fetch failed');
    }

    const buf = Buffer.from(await imgResp.arrayBuffer());
    res.setHeader('Content-Type', ct);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(502).send('Proxy error');
  }
};
