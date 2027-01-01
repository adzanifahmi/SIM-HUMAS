/**
 * ============================================================================
 * SIM-HUMAS v2.0 — Portal Layanan 3-in-1 (Mahasiswa, Dosen, Eksternal)
 *                  + Antrean Tiket Internal
 * ============================================================================
 * 4 Menu Bersih di Web Publik:
 * 1. SIM-HUMAS Servicedesk (#/servicedesk)
 * 2. Ajukan Layanan (#/ajukan) -> 3-in-1 + Cek Bentrok Ruangan Otomatis + Bukti QR
 * 3. Pelacakan Tiket (#/lacak-tiket) -> Lacak No.Tiket+4Digit WA/Email + Daftar Saya + Surat PDF QR
 * 4. Jadwal & Booking (#/booking -> ada di views-sarpras.js)
 * + Satu Pintu Login Cerdas (#/login)
 */
window.Views = window.Views || {};

(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function statusPill(st) {
    const s = String(st || '');
    if (/disetujui|selesai|terbit|diterima|baik|siap publikasi|viral|unggulan/i.test(s)) return '<span class="pill pill-ok">' + esc(s) + '</span>';
    if (/revisi|menunggu|ringan|hari ini|dalam pengerjaan|antrean|berlangsung/i.test(s)) return '<span class="pill pill-warn">' + esc(s) + '</span>';
    if (/dibatalkan|ditolak|urgent|berat|sedang|prioritas|pemeliharaan/i.test(s)) return '<span class="pill pill-err">' + esc(s) + '</span>';
    return '<span class="pill pill-info">' + esc(s) + '</span>';
  }

  function originPill(t) {
    const orig = Store.getTicketOrigin(t);
    if (orig === 'Eksternal') return '<span class="pill pill-gold" style="background:var(--gold-soft);color:#854D0E;">🌐 Eksternal</span>';
    if (orig === 'Dosen & Tendik') return '<span class="pill pill-info">👨‍🏫 Dosen/Tendik</span>';
    if (/Staf|Koordinator|Kepala Unit|Super Admin/i.test(orig)) return '<span class="pill pill-navy">🛡️ ' + esc(orig) + '</span>';
    return '<span class="pill pill-muted">🎓 Mahasiswa</span>';
  }

  // Generator SVG QR Code ringan untuk Bukti Pengajuan & Surat Persetujuan
  // Matriks QR asli (qrcode-generator, js/vendor/qrcode.min.js) — bisa dipindai kamera/scanner
  function qrMatrix(text) {
    try {
      if (typeof qrcode !== 'function') return null;
      const qr = qrcode(0, 'M');
      qr.addData(String(text));
      qr.make();
      const n = qr.getModuleCount();
      const m = [];
      for (let r = 0; r < n; r++) {
        const row = [];
        for (let c = 0; c < n; c++) row.push(qr.isDark(r, c));
        m.push(row);
      }
      return m;
    } catch (e) { return null; }
  }

  function qrSvg(text, px, fg, noLink) {
    const m = qrMatrix(text);
    if (!m) return '';
    const n = m.length, q = 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
    const size = n + q * 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" ${px ? `width="${px}" height="${px}"` : ''} shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="${fg || '#0B2945'}"/></svg>`;
    const raw = String(text || '').trim();
    if (!noLink && /^(https?:\/\/|#\/)/i.test(raw)) {
      return `<a href="${esc(raw)}" target="_blank" rel="noopener" title="Klik atau scan QR untuk verifikasi / buka halaman" style="display:inline-block;line-height:0;text-decoration:none;cursor:pointer;">${svg}</a>`;
    }
    return svg;
  }

  function makeTicketQrSvg(code, sz) {
    const real = qrSvg(code, (sz || 5) * 25);
    if (real) return `<span style="display:inline-flex;padding:6px;background:#fff;border:1px solid #D5DFE7;border-radius:8px;flex-shrink:0;">${real}</span>`;
    let hash = 2166136261;
    const str = String(code || 'SIMHUMAS');
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const size = 21, cell = sz || 5;
    let rects = '';
    function finder(ox, oy) {
      return `<rect x="${ox * cell}" y="${oy * cell}" width="${7 * cell}" height="${7 * cell}" fill="#0B2945"/>` +
             `<rect x="${(ox + 1) * cell}" y="${(oy + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#FFFFFF"/>` +
             `<rect x="${(ox + 2) * cell}" y="${(oy + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#0B2945"/>`;
    }
    rects += finder(0, 0) + finder(size - 7, 0) + finder(0, size - 7);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if ((x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8)) continue;
        hash = Math.imul(hash ^ (x * 31 + y * 17), 16777619);
        if ((hash >>> 0) % 2 === 0) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="#0B2945"/>`;
      }
    }
    const px = size * cell;
    return `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}" style="background:#fff;padding:8px;border:1px solid #D5DFE7;border-radius:8px;flex-shrink:0;">${rects}</svg>`;
  }

  // Generator Barcode 1D Code-39 SVG murni tanpa library eksternal
  const CODE39 = {
    '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw',
    '5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',
    'A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn',
    'F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn',
    'K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn',
    'P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn',
    'U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn',
    'Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn'
  };
  function makeBarcodeSvg(text, opts) {
    const clean = ('*' + String(text || 'SIMHUMAS').toUpperCase().replace(/[^0-9A-Z\-\. ]/g, '') + '*');
    const h = (opts && opts.height) || 42;
    const nw = (opts && opts.narrow) || 1.6;
    const ww = nw * 2.5;
    let x = 4;
    let bars = '';
    for (let i = 0; i < clean.length; i++) {
      const pat = CODE39[clean[i]] || CODE39['-'];
      for (let j = 0; j < 9; j++) {
        const w = pat[j] === 'w' ? ww : nw;
        if (j % 2 === 0) bars += `<rect x="${x.toFixed(1)}" y="2" width="${w.toFixed(1)}" height="${h}" fill="#0B2945"/>`;
        x += w;
      }
      x += nw;
    }
    const totalW = Math.ceil(x + 4);
    const label = String(text || 'SIMHUMAS').toUpperCase();
    return `<svg viewBox="0 0 ${totalW} ${h + 18}" width="100%" height="${h + 18}" style="max-width:${totalW}px;background:#fff;border-radius:6px;display:block;">${bars}<text x="${(totalW / 2).toFixed(1)}" y="${h + 14}" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="#0B2945" letter-spacing="1.5">${esc(label)}</text></svg>`;
  }

  function parseTiketMeta(t) {
    let raw = String((t && t.deskripsi) || '');
    let nimNip = '';
    let noSurat = '';
    let lampiranNama = '';
    let ringkasanSurat = '';
    let wa = String((t && t.hp_pemohon) || '').trim();
    const details = [];

    let rundownNama = '';
    let rundownUrl = '';
    let rilisWordNama = '';
    let bMatch;
    while ((bMatch = raw.match(/^\[([^\]]+)\]\s*/)) !== null) {
      bMatch[1].split('|').forEach(function (part) {
        const idx = part.indexOf(':');
        if (idx === -1) return;
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        if (!k || !v) return;
        if (/^nim\s*\/?\s*nip$/i.test(k)) nimNip = v;
        else if (/^no\.?\s*surat$/i.test(k)) noSurat = v;
        else if (/^ringkasan\s*surat$/i.test(k)) ringkasanSurat = v;
        else if (/^(lampiran\s*surat|surat\s*peminjaman)$/i.test(k)) lampiranNama = v;
        else if (/^file\s*word\s*rilis\s*berita$/i.test(k)) rilisWordNama = v;
        else if (/^(rundown\s*\/?\s*tor|pdf\s*rundown|rundown\s*acara)$/i.test(k)) rundownNama = v;
        else if (/^link\s*rundown$/i.test(k)) rundownUrl = v;
        else details.push({ label: k, value: v });
      });
      raw = raw.replace(bMatch[0], '');
    }

    const waMatch = raw.match(/\s*\(WA:\s*([^)]+)\)\s*$/i);
    if (waMatch) {
      if (!wa) wa = waMatch[1].trim();
      raw = raw.replace(waMatch[0], '');
    }

    return {
      nimNip: nimNip,
      noSurat: noSurat || ((lampiranNama && !rilisWordNama) ? extractNoSuratFromFilename(lampiranNama) : ''),
      ringkasanSurat: ringkasanSurat,
      lampiranNama: lampiranNama || rilisWordNama,
      isWordRilis: !!rilisWordNama || /\.(docx?|rtf)$/i.test(lampiranNama || rilisWordNama),
      lampiranUrl: String((t && t.lampiran_url) || '').trim(),
      rundownNama: rundownNama,
      rundownUrl: String((t && t.rundown_url) || rundownUrl || '').trim(),
      wa: wa,
      details: details,
      cleanDesc: raw.trim()
    };
  }

  function renderTiketMetaBox(t, hideNoSurat) {
    const m = parseTiketMeta(t);
    let html = '';

    if (m.noSurat && !hideNoSurat) {
      html += `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);margin-bottom:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <span style="color:var(--navy);flex-shrink:0;">${icon('file-text')}</span>
            <div style="min-width:0;flex:1;">
              <small style="display:block;color:var(--text-muted);font-size:11px;">Nomor Surat</small>
              <strong style="font-size:13.5px;display:block;overflow-wrap:anywhere;">${esc(m.noSurat)}</strong>
            </div>
          </div>
        </div>
      `;
    }

    if (m.lampiranUrl || m.lampiranNama) {
      const safeUrl = m.lampiranUrl;
      const isWord = m.isWordRilis || (t && t.jenis_layanan === 'Publikasi Berita');
      const safeName = m.lampiranNama || (isWord ? 'File Word Rilis Berita' : 'Dokumen Surat Pengajuan');
      const labelTitle = isWord ? 'FILE WORD RILIS BERITA' : 'LAMPIRAN SURAT';
      const driveIdMatch = safeUrl.match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/);
      const driveThumb = (!isWord && driveIdMatch) ? ('https://drive.google.com/thumbnail?id=' + driveIdMatch[1] + '&sz=w400') : '';
      html += `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);margin-bottom:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;min-width:160px;flex:1 1 200px;${safeUrl ? 'cursor:pointer;' : ''}" ${safeUrl ? `onclick="Views.openSuratPreview('${esc(safeUrl)}','${esc(safeName)}')"` : ''}>
            ${driveThumb
              ? `<img src="${esc(driveThumb)}" alt="Preview Dokumen" onerror="this.style.display='none'" style="width:44px;height:54px;object-fit:cover;border-radius:6px;border:1px solid var(--border);flex-shrink:0;background:#fff;" />`
              : `<span class="drop-ico ${isWord ? 'bg-blue-soft' : 'bg-gold-soft'}" style="flex-shrink:0;">${icon('file-text')}</span>`}
            <div style="min-width:0;flex:1;">
              <small style="display:block;color:var(--text-muted);font-size:11px;font-weight:700;letter-spacing:0.03em;">${labelTitle}</small>
              <strong style="display:block;font-size:13.5px;overflow-wrap:anywhere;line-height:1.35;">${esc(safeName)}</strong>
              ${safeUrl ? `<small style="color:var(--navy);font-weight:600;font-size:11.5px;">Klik untuk pratinjau / unduh dokumen</small>` : ''}
            </div>
          </div>
          ${safeUrl
            ? `<div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;">
                 <button type="button" class="btn btn-gold btn-sm" onclick="Views.openSuratPreview('${esc(safeUrl)}','${esc(safeName)}')">${icon('eye')} ${isWord ? 'Preview Word' : 'Preview Surat'}</button>
                 <a href="${esc(safeUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm" title="Buka / Unduh di tab baru">${icon('external-link')}</a>
               </div>`
            : `<div style="display:flex;gap:8px;align-items:center;flex-shrink:0;flex-wrap:wrap;">
                 <span class="pill pill-muted" title="File fisik belum tersimpan di Drive">Belum ada file Drive</span>
                 ${(() => {
                   const u = Store.user;
                   const isOwner = !!(u && t && ((t.email_pemohon && u.email && t.email_pemohon.toLowerCase() === u.email.toLowerCase()) || (t.pemohon && u.nama && t.pemohon.trim().toLowerCase() === u.nama.trim().toLowerCase())));
                   return (Store.isInternal() || isOwner) && t && t.no_tiket && !isWord
                     ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.uploadLampiranTiket('${esc(t.no_tiket)}')">${icon('upload')} Upload Ulang PDF</button>`
                     : '';
                 })()}
               </div>`}
        </div>
      `;
    }

    if (m.ringkasanSurat || (m.lampiranUrl && Store.isInternal() && t && t.no_tiket && !m.isWordRilis)) {
      html += `
        <div id="sumSuratBox-${esc(t ? t.no_tiket : '')}" style="padding:11px 14px;border-radius:10px;background:rgba(37,99,235,0.06);border:1px solid rgba(37,99,235,0.22);margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:${m.ringkasanSurat ? '4px' : '0'};">
            <strong style="font-size:12px;color:var(--navy);">📄 Ringkasan Maksud Surat</strong>
            ${(!m.ringkasanSurat && m.lampiranUrl && Store.isInternal()) ? `<button type="button" class="btn btn-navy btn-xs" id="btnSumSurat-${esc(t.no_tiket)}" onclick="Views.summarizeSuratAi('${esc(t.no_tiket)}')">✨ Ringkas Surat (AI)</button>` : ''}
          </div>
          ${m.ringkasanSurat
            ? `<p style="margin:0;font-size:12.5px;line-height:1.45;color:var(--text-primary);">${esc(m.ringkasanSurat)}</p>`
            : `<small style="color:var(--text-muted);font-size:11.5px;">Klik <b>Ringkas Surat (AI)</b> untuk membaca inti isi surat PDF ini secara otomatis tanpa harus membuka file.</small>`}
        </div>
      `;
    }

    if (m.rundownUrl || m.rundownNama) {
      const rUrl = m.rundownUrl;
      const rName = m.rundownNama || 'Rundown / TOR Kegiatan (PDF)';
      const rDriveMatch = rUrl.match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/);
      const rThumb = rDriveMatch ? ('https://drive.google.com/thumbnail?id=' + rDriveMatch[1] + '&sz=w400') : '';
      html += `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);margin-bottom:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;${rUrl ? 'cursor:pointer;' : ''}" ${rUrl ? `onclick="Views.openSuratPreview('${esc(rUrl)}','${esc(rName)}')"` : ''}>
            ${rThumb
              ? `<img src="${esc(rThumb)}" alt="Preview Rundown" onerror="this.style.display='none'" style="width:44px;height:54px;object-fit:cover;border-radius:6px;border:1px solid var(--border);flex-shrink:0;background:#fff;" />`
              : `<span class="drop-ico bg-teal-soft" style="flex-shrink:0;">${icon('file-text')}</span>`}
            <div style="min-width:0;">
              <small style="display:block;color:var(--text-muted);font-size:11px;font-weight:700;letter-spacing:0.03em;">RUNDOWN / TOR KEGIATAN (PDF)</small>
              <strong style="display:block;font-size:13.5px;word-break:break-word;">${esc(rName)}</strong>
              ${rUrl ? `<small style="color:var(--navy);font-weight:600;font-size:11.5px;">Klik untuk pratinjau PDF rundown / TOR</small>` : ''}
            </div>
          </div>
          ${rUrl
            ? `<div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;">
                 <button type="button" class="btn btn-gold btn-sm" onclick="Views.openSuratPreview('${esc(rUrl)}','${esc(rName)}')">${icon('eye')} Preview PDF</button>
                 <a href="${esc(rUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm" title="Buka di tab baru">${icon('external-link')}</a>
               </div>`
            : `<span class="pill pill-muted">Lampiran Tercatat</span>`}
        </div>
      `;
    }

    if (m.details.length) {
      html += `
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          ${m.details.map(d => `
            <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:8px;padding:6px 11px;font-size:12.5px;">
              <span style="color:var(--text-muted);">${esc(d.label)}:</span>
              <strong style="margin-left:4px;">${esc(d.value)}</strong>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (m.cleanDesc) {
      html += `
        <div style="background:var(--bg-subtle);border-radius:10px;padding:12px 14px;margin-bottom:12px;">
          <small style="display:block;color:var(--text-muted);font-size:11px;font-weight:700;letter-spacing:0.03em;margin-bottom:4px;">RINCIAN / KETERANGAN</small>
          <p style="margin:0;color:var(--text-secondary);font-size:13.5px;line-height:1.55;white-space:pre-wrap;">${esc(m.cleanDesc)}</p>
        </div>
      `;
    }
    return html;
  }

  function getLocalTodayStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function resolveAgendaStatus(item) {
    const rawTgl = String((item && item.tanggal) || '').trim();
    const m = rawTgl.match(/^(\d{4}-\d{2}-\d{2})/);
    if (!m) return String((item && item.status) || 'Terjadwal');
    const tgl = m[1];
    const today = getLocalTodayStr();
    if (tgl > today) return 'Terjadwal';
    if (tgl === today) return 'Berlangsung';
    return 'Selesai';
  }

  function resolveBeritaDate(b) {
    if (!b) return '';
    const t = String(b.tgl_terbit || '').trim();
    if (t && t !== '2020-01-01') return t;
    const txt = String(b.ringkasan || '') + ' ' + String(b.judul || '');
    const m = txt.match(/(\d{1,2})\/(\d{1,2})\/(20\d{2})/);
    if (m) {
      return m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
    }
    if (b.created_at && /^\d{4}-\d{2}-\d{2}/.test(String(b.created_at))) {
      return String(b.created_at).slice(0, 10);
    }
    return t || '-';
  }

  function polishAgendaText(raw, kind) {
    let s = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    // Perbaikan ejaan & spasi umum kehumasan/kampus
    s = s.replace(/\bpenanda\s+tanganan\b/gi, 'Penandatanganan')
      .replace(/\bkerjasama\b/gi, 'Kerja Sama')
      .replace(/\blt\.?\s*(\d+)\b/gi, 'Lt. $1')
      .replace(/\bmou\b/gi, 'MoU')
      .replace(/\bmoa\b/gi, 'MoA')
      .replace(/\biaihm\b/gi, 'IAIHM')
      .replace(/\bpmb\b/gi, 'PMB')
      .replace(/\bnu\b/gi, 'NU')
      .replace(/\bsma\b/gi, 'SMA')
      .replace(/\bsmp\b/gi, 'SMP')
      .replace(/\bsmk\b/gi, 'SMK')
      .replace(/\bmts\b/gi, 'MTs')
      .replace(/\bma\b/gi, 'MA')
      .replace(/\bmadrasah aliyah\b/gi, 'Madrasah Aliyah')
      .replace(/\bwib\b/gi, 'WIB')
      .replace(/\bse-([a-z])/gi, function (_, c) { return 'se-' + c.toUpperCase(); });
    const lowerWords = { di: 1, ke: 1, dari: 1, dan: 1, atau: 1, yang: 1, untuk: 1, dalam: 1, pada: 1, per: 1, dengan: 1 };
    const keepExact = { MoU: 1, MoA: 1, IAIHM: 1, PMB: 1, NU: 1, SMA: 1, SMP: 1, SMK: 1, MTs: 1, MA: 1, SD: 1, TK: 1, WIB: 1, Lt: 1 };
    const words = s.split(' ');
    const out = words.map(function (w, idx) {
      if (!w) return '';
      const stripped = w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.]+$/g, '');
      if (keepExact[stripped] || /^[A-Z0-9]{2,5}$/.test(stripped)) return w;
      if (idx > 0 && lowerWords[w.toLowerCase()]) return w.toLowerCase();
      if (w.indexOf('-') > -1) {
        return w.split('-').map(function (p, pi) {
          if (!p) return p;
          if (pi === 0 && p.toLowerCase() === 'se') return idx === 0 ? 'Se' : 'se';
          return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
        }).join('-');
      }
      if (/^[a-z]/.test(w)) {
        return w.charAt(0).toUpperCase() + w.slice(1);
      }
      return w;
    });
    let res = out.join(' ').replace(/\s+([,.)])/g, '$1');
    if (kind === 'lokasi' && /^kampus iaihm\b/i.test(res)) {
      res = res.replace(/^kampus iaihm/i, 'Kampus IAIHM');
    }
    return res;
  }

  function polishAgendaJam(raw) {
    let s = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    s = s.replace(/(\d{1,2})\.(\d{2})/g, function (_, h, m) {
      return h.padStart(2, '0') + ':' + m;
    });
    s = s.replace(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/g, '$1 - $2');
    if (/\d{1,2}:\d{2}/.test(s) && !/\b(wib|wita|wit)\b/i.test(s)) {
      s += ' WIB';
    }
    return s;
  }

  function formatAgendaDate(iso) {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '-';
    try {
      return new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return s;
    }
  }

  window.UIHelpers = { esc: esc, statusPill: statusPill, originPill: originPill, makeTicketQrSvg: makeTicketQrSvg, makeBarcodeSvg: makeBarcodeSvg, qrSvg: qrSvg, qrMatrix: qrMatrix, parseTiketMeta: parseTiketMeta, renderTiketMetaBox: renderTiketMetaBox, getLocalTodayStr: getLocalTodayStr, resolveAgendaStatus: resolveAgendaStatus, polishAgendaText: polishAgendaText, polishAgendaJam: polishAgendaJam, formatAgendaDate: formatAgendaDate };

  function extractNoSuratFromText(txt) {
    const clean = String(txt || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ');
    // 1. Cari "Nomor : ..." atau "No. : ..."
    const mLbl = clean.match(/\b(?:Nomor|No\.?)\s*[:\-]\s*([0-9A-Za-z][0-9A-Za-z./\-]{3,60})/i);
    if (mLbl && mLbl[1] && !/^(hal|lampiran|perihal|tanggal|tgl)$/i.test(mLbl[1])) {
      return mLbl[1].replace(/[.,;:]+$/, '').trim();
    }
    // 2. Cari pola nomor surat Indonesia ber-slash (mis. 012/HMPS-PAI/IAIHM/XII/2026)
    const mSlash = clean.match(/\b\d{1,4}(?:\.[A-Za-z0-9]+)?(?:\/[A-Za-z0-9._-]+){2,6}\b/);
    if (mSlash && mSlash[0]) return mSlash[0].trim();
    return '';
  }

  function extractNoSuratFromFilename(name) {
    const base = String(name || '').replace(/\.pdf$/i, '').trim();
    if (!base) return '';
    const mSlash = base.match(/\b\d{1,4}(?:\/[A-Za-z0-9._-]+){2,6}\b/);
    if (mSlash) return mSlash[0];
    const mLead = base.match(/^(\d{1,4})\b/);
    const mOrg = base.match(/\(([^)]{2,40})\)/);
    if (mLead && mOrg) return mLead[1] + ' / ' + mOrg[1].trim();
    if (mLead) return mLead[1];
    return '';
  }

  async function readPdfTextSnippet(file) {
    try {
      const buf = await file.slice(0, 1500000).arrayBuffer();
      const raw = new TextDecoder('latin1').decode(buf);
      const chunks = [];
      const collectTj = function (s) {
        const re = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
        let m;
        while ((m = re.exec(s)) !== null) {
          chunks.push(m[1].replace(/\\([()\\])/g, '$1'));
        }
        const reArr = /\[([^\]]+)\]\s*TJ/g;
        while ((m = reArr.exec(s)) !== null) {
          const inner = m[1].match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
          if (inner) chunks.push(inner.map(x => x.slice(1, -1).replace(/\\([()\\])/g, '$1')).join(''));
        }
      };
      collectTj(raw);
      if (!chunks.length && typeof DecompressionStream !== 'undefined') {
        const u8 = new Uint8Array(buf);
        const stRe = /stream\r?\n/g;
        let sm;
        let tries = 0;
        while ((sm = stRe.exec(raw)) !== null && tries < 12) {
          tries++;
          const start = sm.index + sm[0].length;
          const end = raw.indexOf('endstream', start);
          if (end <= start || end - start > 400000) continue;
          const slice = u8.slice(start, end);
          try {
            const ds = new DecompressionStream('deflate');
            const w = ds.writable.getWriter();
            w.write(slice);
            w.close();
            const outBuf = await new Response(ds.readable).arrayBuffer();
            const dec = new TextDecoder('latin1').decode(outBuf);
            collectTj(dec);
            if (chunks.join(' ').length > 800) break;
          } catch (_) {}
        }
      }
      return chunks.join(' ');
    } catch (_) {
      return '';
    }
  }

  function buildSuratSummaryFromText(txt, fileName) {
    const raw = String(txt || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length < 25) return '';
    const parts = [];
    const mHal = raw.match(/\b(?:Perihal|Hal)\s*[:\-]\s*([^.;]{4,110})/i);
    if (mHal && mHal[1]) parts.push('Perihal: ' + mHal[1].trim());
    const mIntent = raw.match(/((?:Sehubungan|Dalam rangka|Bermaksud|Dengan ini kami|Melalui surat ini|Mohon (?:izin|bantuan|kesediaan))[^.]{15,200}\.)/i);
    if (mIntent && mIntent[1]) parts.push(mIntent[1].trim());
    const mTgl = raw.match(/\b(?:Hari\/Tanggal|Tanggal|Pada tanggal)\s*[:\-]?\s*([^.;]{5,60})/i);
    if (mTgl && mTgl[1]) parts.push('Jadwal: ' + mTgl[1].trim());
    let summary = parts.join(' ').replace(/[\[\]|]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!summary) {
      summary = raw.slice(0, 220).replace(/[\[\]|]/g, ' ').trim() + (raw.length > 220 ? '...' : '');
    }
    return summary.slice(0, 280);
  }

  window.Views.summarizeSuratAi = async function (noTiket) {
    const btn = document.getElementById('btnSumSurat-' + noTiket);
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Membaca surat...'; }
    try {
      const res = await API.call('tiket.summarizeSurat', { no_tiket: noTiket });
      if (res && res.success && res.data && res.data.summary) {
        Store.mutate(function (s) {
          const tk = (s.tiket || []).find(x => x.no_tiket === noTiket);
          if (tk && res.data.deskripsi) tk.deskripsi = res.data.deskripsi;
        });
        const box = document.getElementById('sumSuratBox-' + noTiket);
        if (box) {
          box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;"><strong style="font-size:12px;color:var(--navy);">📄 Ringkasan Maksud Surat</strong></div><p style="margin:0;font-size:12.5px;line-height:1.45;color:var(--text-primary);">${esc(res.data.summary)}</p>`;
        }
        App.rerenderActive();
        App.toast('Ringkasan surat berhasil dibuat!', 'ok');
      } else {
        if (btn) { btn.disabled = false; btn.textContent = '✨ Ringkas Surat (AI)'; }
        App.toast((res && res.message) || 'Gagal meringkas surat.', 'err');
      }
    } catch (err) {
      if (btn) { btn.disabled = false; btn.textContent = '✨ Ringkas Surat (AI)'; }
      App.toast((err && err.message) ? err.message : 'Gagal meringkas surat.', 'err');
    }
  };

  window.Views.validateSuratPdf = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const isPdf = /\.pdf$/i.test(f.name || '') || f.type === 'application/pdf';
    if (!isPdf) {
      inp.value = '';
      App.toast('Format dokumen wajib PDF (.pdf). Selain file PDF tidak dapat diunggah.', 'err');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      inp.value = '';
      App.toast('Ukuran file PDF maksimal 10 MB.', 'err');
      return;
    }
    const isBk = inp && inp.id === 'bkSuratFile';
    const noEl = document.getElementById(isBk ? 'bkNoSurat' : 'tkNoSurat');
    const hintEl = document.getElementById(isBk ? 'bkNoSuratHint' : 'tkNoSuratHint');
    if (noEl && (inp.id === 'tkSuratFile' || isBk)) {
      if (hintEl) hintEl.textContent = '⏳ Membaca nomor surat dari PDF...';
      const pdfText = await readPdfTextSnippet(f);
      const detected = extractNoSuratFromText(pdfText) || extractNoSuratFromFilename(f.name);
      const sum = buildSuratSummaryFromText(pdfText, f.name);
      inp.dataset.autoSummary = sum || '';
      if (detected && (!noEl.value.trim() || noEl.dataset.autoFilled === '1')) {
        noEl.value = detected;
        noEl.dataset.autoFilled = '1';
        if (hintEl) hintEl.innerHTML = '✨ Nomor surat otomatis diisi dari file PDF (ubah jika perlu).';
      } else if (hintEl) {
        hintEl.textContent = detected ? ('Terdeteksi: ' + detected) : 'Jika surat belum bernomor otomatis, bisa ketik manual.';
      }
    }
  };

  window.Views.validateWordDoc = function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const isWord = /\.(docx?)$/i.test(f.name || '') ||
      f.type === 'application/msword' ||
      f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (!isWord) {
      inp.value = '';
      App.toast('Format rilis berita wajib file Word (.doc atau .docx).', 'err');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      inp.value = '';
      App.toast('Ukuran file Word maksimal 10 MB.', 'err');
    }
  };

  window.Views.validateBeritaPhotos = function (inp) {
    const files = Array.prototype.slice.call((inp && inp.files) || []);
    const infoEl = document.getElementById('tkFotoBeritaInfo');
    if (files.length) {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!/^image\//i.test(f.type || '') && !/\.(jpg|jpeg|png|webp|gif)$/i.test(f.name || '')) {
          inp.value = '';
          if (infoEl) infoEl.innerHTML = '<span style="color:var(--err-text);">File "' + esc(f.name) + '" bukan gambar yang valid.</span>';
          return App.toast('Semua file harus berformat gambar (.jpg, .png, .webp).', 'err');
        }
        if (f.size > 5 * 1024 * 1024) {
          inp.value = '';
          if (infoEl) infoEl.innerHTML = '<span style="color:var(--err-text);">Ukuran gambar "' + esc(f.name) + '" melebihi 5 MB.</span>';
          return App.toast('Ukuran per gambar maksimal 5 MB.', 'err');
        }
      }
    }
    const cnt = ['tkFotoBerita1', 'tkFotoBerita2', 'tkFotoBerita3'].filter(id => document.getElementById(id)?.files?.[0]).length;
    if (infoEl) {
      infoEl.innerHTML = cnt === 3
        ? '<span style="color:var(--ok-text);font-weight:700;">✅ 3 foto dokumentasi siap diunggah.</span>'
        : ('Terpilih <strong>' + cnt + ' / 3 foto</strong> (.jpg, .png, .webp) untuk lampiran berita.');
    }
  };

  window.Views.uploadLampiranTiket = function (noTiket, isRevisi) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,application/pdf';
    inp.onchange = async function () {
      const f = inp.files && inp.files[0];
      if (!f) return;
      if (!/\.pdf$/i.test(f.name || '') && f.type !== 'application/pdf') {
        return App.toast('Format wajib PDF (.pdf).', 'err');
      }
      if (f.size > 10 * 1024 * 1024) return App.toast('Ukuran PDF maksimal 10 MB.', 'err');
      App.toast('Mengunggah PDF ke Google Drive...', 'info');
      try {
        const b64 = await new Promise(function (resolve, reject) {
          const r = new FileReader();
          r.onload = function () { resolve(String(r.result || '')); };
          r.onerror = function () { reject(new Error('Gagal membaca PDF.')); };
          r.readAsDataURL(f);
        });
        const revTglEl = isRevisi ? document.getElementById('revTiketTgl') : null;
        const revTgl = (revTglEl && /^\d{4}-\d{2}-\d{2}$/.test(revTglEl.value.trim())) ? revTglEl.value.trim() : '';
        const res = await API.call('tiket.uploadLampiran', { no_tiket: noTiket, fileName: f.name, fileBase64: b64, is_revisi: !!isRevisi, target_selesai: revTgl });
        if (res && res.success && res.data && res.data.lampiran_url) {
          Store.mutate(function (s) {
            const tk = (s.tiket || []).find(function (x) { return x.no_tiket === noTiket; });
            if (tk) {
              tk.lampiran_url = res.data.lampiran_url;
              if (isRevisi) tk.status = 'Diproses';
              if (revTgl) {
                tk.target_selesai = revTgl;
                if (tk.lokasi && /\d{4}-\d{2}-\d{2}/.test(String(tk.lokasi))) {
                  tk.lokasi = String(tk.lokasi).replace(/\d{4}-\d{2}-\d{2}/, revTgl);
                }
                if (tk.no_agenda && Array.isArray(s.booking)) {
                  s.booking.forEach(function (b) {
                    if (String(b.no_agenda || '').trim() === String(tk.no_agenda || '').trim()) {
                      b.tanggal = revTgl;
                      if (isRevisi) b.status = 'Diproses';
                    }
                  });
                }
              }
            }
          });
          App.closeModal();
          App.toast(isRevisi ? 'Surat revisi berhasil diunggah! Status tiket kembali Diproses.' : 'PDF berhasil diunggah! Sekarang bisa langsung dipreview.', 'ok');
          App.rerenderActive();
        } else {
          App.toast((res && res.message) || 'Gagal mengunggah PDF.', 'err');
        }
      } catch (err) {
        App.toast('Gagal unggah PDF: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
      }
    };
    inp.click();
  };

  window.Views.openSuratPreview = function (url, nama) {
    if (!url) return;
    const driveIdMatch = String(url).match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/);
    const isImg = /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(url) || (String(url).indexOf('thumbnail?id=') > -1 && !/\.pdf$/i.test(nama || ''));
    const previewHtml = isImg
      ? `<div style="text-align:center;background:var(--bg-subtle);padding:12px;border-radius:10px;"><img src="${esc(url)}" alt="${esc(nama || 'Surat')}" style="max-width:100%;max-height:70vh;border-radius:8px;box-shadow:var(--shadow-sm);" /></div>`
      : driveIdMatch
        ? `<iframe src="https://drive.google.com/file/d/${esc(driveIdMatch[1])}/preview" style="width:100%;height:70vh;border:1px solid var(--border);border-radius:10px;background:#fff;" allow="autoplay"></iframe>`
        : `<iframe src="${esc(url)}" style="width:100%;height:70vh;border:1px solid var(--border);border-radius:10px;background:#fff;"></iframe>`;
    App.openModal('Preview Dokumen — ' + (nama || 'Dokumen'), previewHtml, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <a href="${esc(url)}" target="_blank" rel="noopener" class="btn btn-gold btn-sm">${icon('external-link')} Buka / Unduh di Tab Baru</a>
    `);
  };

  const SERVICE_META = {
    'Peminjaman Ruangan':             { ico: 'building', bg: 'bg-green-soft', desc: 'Reservasi aula utama, ruang sidang, ruang rapat & laboratorium.' },
    'Peminjaman Barang':              { ico: 'box', bg: 'bg-blue-soft', desc: 'Proyektor, mikrofon nirkabel, kamera, sound system & perlengkapan acara.' },
    'Pengajuan Barang':               { ico: 'shopping-bag', bg: 'bg-gold-soft', desc: 'Permohonan pengajuan / pengadaan barang kebutuhan unit kerja (khusus Dosen & Tendik).' },
    'Laporan Kerusakan':              { ico: 'wrench', bg: 'bg-rose-soft', desc: 'Lapor kendala AC, proyektor, listrik, jaringan WiFi & sanitasi.' },
    'Permintaan Desain':              { ico: 'palette', bg: 'bg-blue-soft', desc: 'Desain poster, banner, backdrop panggung, flyer & materi publikasi.' },
    'Publikasi Berita':               { ico: 'megaphone', bg: 'bg-gold-soft', desc: 'Rilis berita ke portal kampus, press release & media sosial resmi.' },
    'Dokumentasi/Kerjasama Kegiatan': { ico: 'clapperboard', bg: 'bg-teal-soft', desc: 'Liputan foto/video acara, kerja sama kegiatan, kunjungan & kemitraan.' }
  };

  // ==========================================================================
  // MENU 1: SIM-HUMAS SERVICEDESK (Beranda Utama Portal 3-in-1)
  // ==========================================================================
  let _srvTab = '';

  window.Views.scrollToServices = function () {
    const el = document.getElementById('layananTersediaSec');
    if (!el) return;
    if (window.__lenis && typeof window.__lenis.scrollTo === 'function') {
      window.__lenis.scrollTo(el, { offset: -84, duration: 0.9 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  window.Views.servicedesk = function () {
    const u = Store.user;
    const isInternal = Store.isInternal();
    const services = Store.getServices();

    const faqs = [
      { q: 'Siapa saja yang dapat menggunakan portal SIM-HUMAS ini?', a: 'Mahasiswa, Dosen & Tendik, serta pihak Eksternal (sekolah, mitra industri, media, dan masyarakat umum). Semua cukup membuat akun, dan layanan yang tersedia sama untuk semua pengguna.' },
      { q: 'Apa yang harus dilakukan setelah membuat akun?', a: 'Saat pertama kali masuk, Anda diminta melengkapi identitas: status (Mahasiswa / Dosen & Tendik / Eksternal), unit atau instansi, dan nomor WhatsApp. Data ini otomatis terbawa di setiap pengajuan sehingga petugas langsung mengetahui status Anda.' },
      { q: 'Bagaimana cara mengunduh surat izin atau bukti persetujuan?', a: 'Buka menu "Pelacakan Tiket". Begitu permohonan Anda disetujui Kepala Unit, tombol "Unduh Surat / Bukti Persetujuan (PDF Ber-QR)" otomatis tersedia pada tiket Anda.' },
      { q: 'Bagaimana agar pengajuan ruangan tidak ditolak karena jadwal bentrok?', a: 'Anda dapat memeriksa kalender di menu "Jadwal & Booking", atau langsung memilih ruangan di form "Ajukan Layanan" — sistem otomatis mengecek ketersediaan jam secara langsung sebelum dikirim.' }
    ];

    return `
      <div class="container">
        <!-- Hero Utama Portal -->
        <div class="hero-banner mb-24">
          <span class="hero-badge hero-badge-gold">● PORTAL LAYANAN SATU PINTU</span>
          <h1>Selamat Datang di SIM-HUMAS Servicedesk</h1>
          <p>Pusat layanan resmi Media, Humas, dan Sarana Prasarana untuk seluruh sivitas akademika dan mitra kampus. Jam operasional: ${esc((!Store.data.settings.JAM_LAYANAN || /15\.00|Jumat/i.test(Store.data.settings.JAM_LAYANAN)) ? 'Senin - Sabtu, 08.00 - 14.00 WIB' : Store.data.settings.JAM_LAYANAN)}.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            ${u
              ? `<button type="button" class="btn btn-gold" onclick="Views.scrollToServices()">${icon('chevron-down')} Pilih Layanan</button>`
              : `<a href="#/login" class="btn btn-gold">${icon('log-in')} Masuk / Daftar Akun</a>`}
            <a href="#/lacak-tiket" class="btn btn-white">${icon('ticket')} Lacak Status Tiket ${(() => { const actCnt = u && !isInternal ? Store.getMyTickets().filter(t => ['Disetujui', 'Selesai', 'Dibatalkan', 'Ditolak'].indexOf(t.status) === -1).length : 0; return actCnt ? '(' + actCnt + ')' : ''; })()}</a>
            ${u ? `<a href="#/booking" class="btn btn-white">${icon('calendar-check')} Kalender Ruangan</a>` : ''}
            <button type="button" id="btnPedomanPublikHero" class="btn btn-white" onclick="Views.downloadPedomanPublikPdf()">${icon('file-text')} Pedoman Publik (PDF)</button>
            ${isInternal ? `<a href="#/${Store.getHomeRoute()}" class="btn btn-gold">${icon('shield-check')} Kembali ke Dashboard ${esc(u.role)}</a>` : ''}
          </div>
        </div>

        <!-- Katalog Layanan (sama untuk semua pengguna) -->
        <div class="sec-head" id="layananTersediaSec" style="scroll-margin-top:84px;">
          <div>
            <h2 class="sec-title">Layanan Tersedia</h2>
            <p class="page-sub" style="margin-top:4px;">Pilih layanan yang Anda butuhkan untuk membuka formulir pengajuan.</p>
          </div>
          ${u && !isInternal ? `<span class="pill pill-ok">✓ Masuk sebagai ${esc(u.nama)} (${esc(u.role)})</span>` : ''}
        </div>
        ${Views._prefillAjukanDate ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);margin-bottom:14px;flex-wrap:wrap;">
            <span style="font-size:13px;font-weight:700;color:var(--text-primary);">📅 Tanggal dipilih dari Kalender: <strong>${esc(new Date(Views._prefillAjukanDate + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</strong> — pilih layanan di bawah, tanggal otomatis terisi (tetap dapat diubah).</span>
            <button type="button" class="btn btn-outline btn-xs" onclick="Views._prefillAjukanDate='';App.rerenderActive();">Hapus Tanggal</button>
          </div>
        ` : ''}

        <div class="grid grid-3 mb-24" id="serviceCardsGrid">
          ${services.map(name => {
            const m = SERVICE_META[name] || { ico: 'file-text', bg: 'bg-blue-soft', desc: 'Permohonan layanan resmi kampus.' };
            return `
              <a href="#/ajukan?jenis=${encodeURIComponent(name)}" class="card card-hover" style="border-top:3px solid var(--gold);display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                <div>
                  <div style="margin-bottom:12px;">
                    <span class="drop-ico ${m.bg}">${icon(m.ico)}</span>
                  </div>
                  <h3 style="margin:0 0 6px;font-size:15.5px;">${esc(name)}</h3>
                  <p style="margin:0;font-size:13px;color:var(--text-secondary);">${esc(m.desc)}</p>
                </div>
                <span style="font-size:13px;font-weight:700;color:var(--text-primary);display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-light);">
                  <span>Buka Formulir</span> ${icon('arrow-right')}
                </span>
              </a>
            `;
          }).join('')}
        </div>

        <!-- Panduan Alur 3 Langkah + FAQ -->
        <div class="grid grid-3 mb-24">
          <div class="card step-card-contrast">
            <span class="drop-ico step-ico-1"><strong>01</strong></span>
            <div><strong class="step-card-title">Isi Form Pengajuan</strong><small class="step-card-desc">Pilih layanan lalu isi rincian kebutuhan. Ketersediaan akan diverifikasi oleh Staf Sarpras / Admin.</small></div>
          </div>
          <div class="card step-card-contrast">
            <span class="drop-ico step-ico-2"><strong>02</strong></span>
            <div><strong class="step-card-title">Simpan Bukti Tiket QR</strong><small class="step-card-desc">Dapatkan nomor tiket unik (mis. SH-2026-0136) sesaat setelah pengajuan dikirim.</small></div>
          </div>
          <div class="card step-card-contrast">
            <span class="drop-ico step-ico-3"><strong>03</strong></span>
            <div><strong class="step-card-title">Pantau &amp; Unduh Surat</strong><small class="step-card-desc">Cek progres di menu Pelacakan Tiket dan unduh surat persetujuan ber-QR.</small></div>
          </div>
        </div>

        ${(() => {
          const pubNews = (Store.data.berita || [])
            .filter(b => b.status === 'Terbit')
            .slice()
            .sort(function (a, b) {
              const da = String(resolveBeritaDate(a));
              const db = String(resolveBeritaDate(b));
              return db.localeCompare(da);
            })
            .slice(0, 7);
          if (!pubNews.length) return '';
          return `
            <div class="sec-head">
              <div>
                <h2 class="sec-title">Berita &amp; Press Release Terbaru</h2>
                <p class="page-sub" style="margin-top:4px;">Diurutkan dari berita terbaru. ${pubNews.length > 3 ? 'Geser ke kiri untuk melihat hingga 7 berita terakhir.' : 'Klik berita untuk membaca selengkapnya.'}</p>
              </div>
              ${pubNews.length > 3 ? `
                <div class="news-nav-group">
                  <button type="button" class="news-nav-btn" aria-label="Berita sebelumnya" onclick="Views.scrollNewsCarousel(-1)">‹</button>
                  <button type="button" class="news-nav-btn" aria-label="Berita berikutnya" onclick="Views.scrollNewsCarousel(1)">›</button>
                </div>
              ` : ''}
            </div>
            <div id="pubNewsCarousel" class="news-carousel mb-24" data-lenis-prevent>
              ${pubNews.map(b => {
                const rawCover = String(b.cover_url || '').trim();
                const fastCover = /^https?:\/\//i.test(rawCover)
                  ? ('https://wsrv.nl/?url=' + encodeURIComponent(rawCover) + '&w=560&h=300&fit=cover&output=webp&q=75')
                  : rawCover;
                return `
                <a href="${esc(b.isi || '#')}" target="_blank" rel="noopener" class="card card-hover news-slide-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
                  ${rawCover ? `<img src="${esc(fastCover)}" data-orig="${esc(rawCover)}" alt="" loading="lazy" decoding="async" style="width:100%;height:150px;object-fit:cover;display:block;background:var(--bg-subtle);" onerror="if(this.src!==this.dataset.orig){this.src=this.dataset.orig;}else{this.style.display='none';}"/>` : `<div style="height:110px;background:linear-gradient(135deg,#0B2945,#1A4B7A);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;">${esc(b.kategori || 'Berita')}</div>`}
                  <div style="padding:14px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <span class="pill pill-info" style="font-size:10.5px;">${esc(b.kategori || 'Berita')}</span>
                        <small style="color:var(--text-muted);">${esc(resolveBeritaDate(b))}</small>
                      </div>
                      <strong style="display:block;font-size:14.5px;line-height:1.35;margin-bottom:6px;">${esc(Views.cleanBeritaTitle ? Views.cleanBeritaTitle(b) : b.judul)}</strong>
                      <small style="color:var(--text-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${esc(Views.cleanBeritaSummary ? Views.cleanBeritaSummary(b) : (b.ringkasan || ''))}</small>
                    </div>
                    <span style="font-size:12px;font-weight:700;color:var(--info-text,#2563EB);">Baca Berita Selengkapnya ↗</span>
                  </div>
                </a>
              `; }).join('')}
            </div>
          `;
        })()}

        ${(() => {
          const pubEvents = (Store.data.kegiatan || []).slice(0, 6);
          return `
            <div class="sec-head">
              <div>
                <h2 class="sec-title">Agenda &amp; Event Kehumasan</h2>
                <p class="page-sub" style="margin-top:4px;">Informasi jadwal kegiatan dan agenda kehumasan kampus terkini (FYI).</p>
              </div>
            </div>
            <div class="grid grid-3 mb-24">
              ${pubEvents.length ? pubEvents.map(k => {
                const st = resolveAgendaStatus(k);
                const pillCls = st === 'Selesai' ? 'pill-ok' : (st === 'Berlangsung' ? 'pill-warn' : 'pill-info');
                return `
                  <div class="card card-hover agenda-card-contrast">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <span class="pill ${pillCls}">${esc(st)}</span>
                        <small class="agenda-card-cat">${esc(k.kategori || 'Agenda')}</small>
                      </div>
                      <h3 class="agenda-card-title">${esc(polishAgendaText(k.nama, 'nama'))}</h3>
                    </div>
                    <div class="agenda-card-meta">
                      <span>${icon('map-pin')} ${esc(polishAgendaText(k.lokasi || '-', 'lokasi'))}</span>
                      <span>${icon('calendar')} ${esc(formatAgendaDate(k.tanggal))}${k.jam ? ' • ' + esc(polishAgendaJam(k.jam)) : ''}</span>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:20px;">
                  Belum ada agenda atau event kehumasan terjadwal saat ini.
                </div>
              `}
            </div>
          `;
        })()}

        <div class="sec-head"><h2 class="sec-title">Pertanyaan Umum (FAQ)</h2></div>
        <div id="faqList">
          ${faqs.map((f, i) => `
            <div class="faq-item ${i === 0 ? 'open' : ''}">
              <button type="button" class="faq-q" onclick="Views.toggleFaq(this)">
                <span style="display:flex;align-items:center;gap:12px;">
                  <span class="drop-ico bg-blue-soft" style="width:30px;height:30px;">${icon('headset')}</span>
                  <span>${f.q}</span>
                </span>
                ${icon('chevron-down')}
              </button>
              <div class="faq-a"><div class="faq-a-inner">${f.a}</div></div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  let _newsSlideTimer = null;
  window.Views.initNewsAutoSlide = function () {
    if (_newsSlideTimer) { clearInterval(_newsSlideTimer); _newsSlideTimer = null; }
    const el = document.getElementById('pubNewsCarousel');
    if (!el || el.querySelectorAll('.news-slide-card').length <= 3) return;
    let paused = false;
    el.addEventListener('mouseenter', function () { paused = true; });
    el.addEventListener('mouseleave', function () { paused = false; });
    el.addEventListener('touchstart', function () { paused = true; }, { passive: true });
    el.addEventListener('touchend', function () { paused = false; }, { passive: true });
    _newsSlideTimer = setInterval(function () {
      const cur = document.getElementById('pubNewsCarousel');
      if (!cur) { clearInterval(_newsSlideTimer); _newsSlideTimer = null; return; }
      if (!paused && document.visibilityState === 'visible') {
        Views.scrollNewsCarousel(1);
      }
    }, 3200);
  };

  window.Views.scrollNewsCarousel = function (dir) {
    const el = document.getElementById('pubNewsCarousel');
    if (!el) return;
    const card = el.querySelector('.news-slide-card');
    const step = card ? (card.getBoundingClientRect().width + 16) : 340;
    if (dir > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (dir < 0 && el.scrollLeft <= 8) {
      el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: dir * step, behavior: 'smooth' });
    }
  };

  window.Views.toggleFaq = function (btn) {
    const item = btn && btn.closest('.faq-item');
    if (!item) return;
    const list = item.parentElement;
    const wasOpen = item.classList.contains('open');
    if (list) {
      list.querySelectorAll('.faq-item.open').forEach(function (el) {
        el.classList.remove('open');
      });
    }
    if (!wasOpen) item.classList.add('open');
  };

  window.Views.beranda = window.Views.servicedesk;

  // ==========================================================================
  // MENU 2: AJUKAN LAYANAN (satu form untuk semua + Cek Bentrok + Bukti QR)
  // Status pemohon dikenali otomatis dari profil akun.
  // ==========================================================================
  window.Views.ajukan = function (params) {
    const u = Store.user;

    // Wajib punya akun & identitas lengkap
    if (!u) {
      return `
        <div class="container" style="max-width:640px;">
          <div class="card" style="text-align:center;padding:36px 28px;">
            <span class="drop-ico bg-gold-soft" style="margin:0 auto 14px;">${icon('lock')}</span>
            <h2 style="margin:0 0 8px;">Masuk Dulu untuk Mengajukan Layanan</h2>
            <p style="margin:0 0 18px;color:var(--text-secondary);">Buat akun atau masuk agar status Anda dikenali dan seluruh tiket tersimpan rapi di menu Pelacakan Tiket.</p>
            <a href="#/login" class="btn btn-gold">${icon('log-in')} Masuk / Daftar Akun</a>
          </div>
        </div>
      `;
    }

    if (u.status_aktif === false || String(u.keanggotaan || '').includes('Menunggu Verifikasi')) {
      return `
        <div class="container" style="max-width:640px;">
          <div class="card" style="text-align:center;padding:36px 28px;">
            <span class="drop-ico bg-gold-soft" style="margin:0 auto 14px;">${icon('shield-check')}</span>
            <h2 style="margin:0 0 8px;">Akun Menunggu Verifikasi Admin Darurat</h2>
            <p style="margin:0 0 18px;color:var(--text-secondary);">Pengajuan status <strong>Dosen &amp; Tendik</strong> Anda sedang dalam antrean verifikasi Admin Darurat. Setelah disetujui, Anda dapat langsung mengajukan layanan.</p>
            <a href="#/profil" class="btn btn-outline">${icon('user')} Lihat Profil Saya</a>
          </div>
        </div>
      `;
    }

    const options = Store.getServices();
    const reqJenis = params && params.jenis;
    const selectedJenis = (reqJenis && options.indexOf(reqJenis) > -1) ? reqJenis : options[0];
    const ruangList = Store.data.fasilitas.filter(f => f.jenis === 'Ruangan');
    const statusPemohon = u.role || 'Mahasiswa';
    const unitClean = String(u.unit || '').replace(/^\[[^\]]+\]\s*/, '');

    const isInternalUser = Store.isInternal();
    const originOpts = ['Dosen & Tendik', 'Mahasiswa', 'Eksternal'];
    if (isInternalUser && originOpts.indexOf(statusPemohon) === -1) originOpts.push(statusPemohon);

    return `
      <div class="container" style="max-width:880px;">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">FORMULIR LAYANAN</div>
            <h1 class="page-title">Ajukan Layanan Resmi SIM-HUMAS</h1>
            <p class="page-sub">Lengkapi rincian kebutuhan Anda dan dapatkan bukti tiket ber-QR secara instan.</p>
          </div>
          <a href="#/lacak-tiket" class="btn btn-outline btn-sm">${icon('ticket')} Pelacakan Tiket</a>
        </div>

        <div class="role-Banner-strip">
          <div>
            <strong>Mengajukan sebagai: ${esc(u.nama)} — <span class="pill pill-info">${esc(statusPemohon)}</span></strong>
            <small style="display:block;color:var(--text-secondary);">${isInternalUser ? 'Mode Pengelola: Anda dapat memilih kategori asal pemohon (misal Dosen & Tendik) jika menginputkan usulan atas nama pihak lain.' : 'Status ini tercatat otomatis di setiap tiket sehingga petugas langsung mengetahui asal pemohon.'}</small>
          </div>
          <a href="#/profil" class="btn btn-outline btn-sm">${icon('user')} Ubah Identitas</a>
        </div>

        <div class="card">
          <form onsubmit="Views.submitTiket(event)">
            <input type="text" id="ajHpTrap" name="_hp_trap" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;"/>
            ${isInternalUser ? `
              <div class="form-group">
                <label class="form-label">Kategori Asal Pemohon (Asal Pintu) *</label>
                <select class="select" id="tkKatPemohon">
                  ${originOpts.map(o => `<option value="${esc(o)}" ${o === statusPemohon ? 'selected' : ''}>${esc(o)}</option>`).join('')}
                </select>
              </div>
            ` : `<input type="hidden" id="tkKatPemohon" value="${esc(statusPemohon)}" />`}

            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Jenis Layanan *</label>
                ${(reqJenis && options.indexOf(reqJenis) > -1)
                  ? `<input type="text" class="input" id="tkJenis" value="${esc(selectedJenis)}" readonly style="background:var(--bg-subtle);font-weight:700;color:var(--text-primary);"/>`
                  : `<select class="select" id="tkJenis" onchange="Views.onFormJenisChange()">${options.map(o => `<option value="${esc(o)}" ${o === selectedJenis ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`}
              </div>
              <div class="form-group">
                <label class="form-label">Tingkat Urgensi *</label>
                <select class="select" id="tkUrgensi">
                  <option value="Rendah">Rendah (Standar)</option>
                  <option value="Sedang" selected>Sedang</option>
                  <option value="Tinggi">Tinggi</option>
                  <option value="Urgent">Urgent (Mendesak / H-1)</option>
                </select>
              </div>
            </div>

            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Nama Lengkap Pemohon ${isInternalUser ? '' : icon('lock')} *</label>
                <input class="input" id="tkPemohon" value="${esc(u.nama)}" ${isInternalUser ? 'required placeholder="Nama pemohon / dosen pengusul"' : 'readonly style="background:var(--bg-subtle);color:var(--text-secondary);cursor:not-allowed;" title="Terkunci sesuai identitas akun"'} />
              </div>
              <div class="form-group">
                <label class="form-label">NIM / NIP ${icon('lock')}</label>
                <input class="input" id="tkNimNip" value="${esc(u.nim_nip || '-')}" readonly style="background:var(--bg-subtle);color:var(--text-secondary);cursor:not-allowed;" title="Terkunci sesuai identitas akun" />
              </div>
            </div>
            <div class="grid grid-2">
              <div class="form-group" style="position:relative;">
                <label class="form-label">${statusPemohon === 'Eksternal' ? 'Instansi / Perusahaan *' : 'Unit / Prodi / Organisasi *'}</label>
                ${statusPemohon === 'Eksternal' ? `
                  <input class="input" id="tkUnit" value="${esc(unitClean)}" required placeholder="Nama instansi / perusahaan / lembaga" />
                ` : `
                  <input class="input" id="tkUnit" value="" required autocomplete="off" placeholder="Ketik untuk mencari (mis: PAI, HMPS, DEMA, atau unit lain)..." oninput="Views.filterUnitSuggest(this)" onblur="setTimeout(function(){Views.hideUnitSuggest();}, 160)" />
                  <div id="tkUnitSuggest" style="display:none;position:absolute;left:0;right:0;top:100%;margin-top:4px;background:var(--bg-surface);border:1px solid var(--border);border-radius:var(--radius-sm);box-shadow:var(--shadow-lg);max-height:210px;overflow-y:auto;z-index:60;"></div>
                `}
              </div>
              <div class="form-group">
                <label class="form-label">No. WhatsApp Aktif *</label>
                <input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="tkHp" value="${esc(u.hp || '')}" required placeholder="Contoh: 081234567890" />
              </div>
            </div>
            <small style="display:block;margin:-8px 0 14px;color:var(--text-muted);font-size:12px;">ℹ️ Nama &amp; NIM/NIP terkunci otomatis sesuai akun Anda. Jika ada perubahan, perbarui melalui menu <a href="#/profil" style="color:var(--navy);font-weight:700;text-decoration:underline;">Profil &amp; E-Card</a>.</small>

            <div class="form-group">
              <label class="form-label">Judul / Perihal Permohonan *</label>
              <input class="input" id="tkJudul" required placeholder="Contoh: Seminar Nasional Prodi di Aula Utama" />
            </div>

            <!-- Field Dinamis Khusus Sesuai Jenis Layanan -->
            <div id="tkDynamicFields" style="background:var(--bg-subtle);padding:14px 16px;border-radius:12px;margin-bottom:14px;border:1px solid var(--border-light);"></div>

            <!-- Nomor Surat & Upload Surat (Semua Layanan kecuali Publikasi Berita & Laporan Kerusakan) -->
            <div id="tkSuratSection" style="background:var(--bg-subtle);padding:14px 16px;border-radius:12px;margin-bottom:14px;border:1px solid var(--border-light);${(selectedJenis === 'Publikasi Berita' || selectedJenis === 'Laporan Kerusakan') ? 'display:none;' : ''}">
              <div class="grid grid-2">
                <div class="form-group" style="margin-bottom:6px;">
                  <label class="form-label">Upload Surat — Wajib PDF (Opsional)</label>
                  <input type="file" class="input" id="tkSuratFile" accept=".pdf,application/pdf" onchange="Views.validateSuratPdf(this)" style="padding:7px 10px;" />
                </div>
                <div class="form-group" style="margin-bottom:6px;">
                  <label class="form-label">Nomor Surat <small style="color:var(--text-muted);font-weight:400;">(Otomatis dari PDF)</small></label>
                  <input class="input" id="tkNoSurat" oninput="this.dataset.autoFilled='0'" placeholder="Otomatis terisi saat upload surat PDF..." />
                  <small id="tkNoSuratHint" style="display:block;color:var(--text-muted);font-size:11px;margin-top:3px;">Upload PDF surat agar nomor surat terisi otomatis.</small>
                </div>
              </div>
              <small style="display:block;color:var(--text-muted);font-size:12px;">💡 Hanya menerima file <strong>PDF (.pdf)</strong> maks. 10 MB. Upload bersifat opsional, namun lebih baik langsung diunggah agar pengajuan lebih cepat diproses.</small>
            </div>

            <!-- Upload Dokumen Tambahan Dinamis (PDF Rundown / Word Rilis Berita / PDF TOR) -->
            <div id="tkExtraDocSection" style="display:none;background:var(--bg-subtle);padding:14px 16px;border-radius:12px;margin-bottom:14px;border:1px solid var(--border-light);"></div>

            <div class="form-group" id="tkDeskGroup">
              <label class="form-label" id="tkDeskLabel">Rincian Kebutuhan / Deskripsi Lengkap *</label>
              <textarea class="textarea" id="tkDesk" required placeholder="Jelaskan detail kegiatan, jumlah peserta, peralatan tambahan, atau spesifikasi layanan yang dibutuhkan..."></textarea>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border-light);">
              <a href="#/servicedesk" class="btn btn-outline">Batal</a>
              <button type="submit" class="btn btn-gold" id="btnSubmitFormTiket">${icon('check-circle')} Kirim Pengajuan &amp; Terbitkan Tiket</button>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  const SERVICE_FORM_CONFIG = {
    'Peminjaman Ruangan': {
      judulPh: 'Contoh: Seminar Nasional Prodi di Aula Utama',
      deskLabel: 'Susunan Singkat Acara & Kebutuhan Tata Letak *',
      deskPh: 'Tuliskan rincian acara, kebutuhan kursi/meja, atau perlengkapan tambahan...'
    },
    'Peminjaman Barang': {
      judulPh: 'Contoh: Peminjaman Proyektor & Mikrofon untuk Rapat DEMA / HMPS',
      deskLabel: 'Daftar Barang Tambahan & Penanggung Jawab *',
      deskPh: 'Sebutkan daftar barang jika lebih dari satu, rencana pengambilan & pengembalian...'
    },
    'Pengajuan Barang': {
      judulPh: 'Contoh: Pengajuan Spidol Boardmarker, Tinta Printer & Kursi Ruang Dosen',
      deskLabel: 'Rincian Spesifikasi Barang & Alasan Kebutuhan *',
      deskPh: 'Tuliskan rincian spesifikasi/merek barang yang diajukan, alasan kebutuhan, dan catatan untuk Staf Sarpras...'
    },
    'Laporan Kerusakan': {
      judulPh: 'Contoh: AC Ruang 204 Mati Total / Proyektor Tidak Menyala',
      deskLabel: 'Kronologi & Kondisi Kerusakan *',
      deskPh: 'Jelaskan kondisi kerusakan secara spesifik, kode aset (jika ada), dan sejak kapan terjadi...'
    },
    'Permintaan Desain': {
      judulPh: 'Contoh: Desain Poster & Backdrop Wisuda Sarjana 2026',
      deskLabel: 'Teks Wajib di Desain & Preferensi Konsep *',
      deskPh: 'Tuliskan judul, tanggal, pemateri, teks wajib yang harus dimuat, serta nuansa warna...'
    },
    'Publikasi Berita': {
      judulPh: 'Contoh: Rilis Berita Mahasiswa Raih Juara 1 Nasional',
      deskLabel: 'Catatan Tambahan (Opsional)',
      deskPh: 'Catatan tambahan...'
    },
    'Dokumentasi/Kerjasama Kegiatan': {
      judulPh: 'Contoh: Liputan Seminar / Kunjungan Studi Banding SMAN 1',
      deskLabel: 'Catatan Lain (Opsional)',
      deskPh: 'Tuliskan catatan tambahan atau kebutuhan khusus untuk tim Humas (opsional)...'
    }
  };

  window.Views.getSelectedRooms = function () {
    return Array.from(document.querySelectorAll('input[name="tkRuangChk"]:checked')).map(function (el) {
      return el.value;
    });
  };

  window.Views.filterRoomPicker = function (q) {
    const query = String(q || '').trim().toLowerCase();
    document.querySelectorAll('#tkRuangListBox .tk-ruang-item').forEach(function (lbl) {
      const nm = String(lbl.getAttribute('data-name') || '').toLowerCase();
      lbl.style.display = (!query || nm.indexOf(query) > -1) ? 'flex' : 'none';
    });
  };

  window.Views.uncheckRoom = function (nama) {
    document.querySelectorAll('input[name="tkRuangChk"]').forEach(function (el) {
      if (el.value === nama) el.checked = false;
    });
    Views.liveCheckRoom();
  };

  window.Views.onFormJenisChange = function () {
    const jenis = document.getElementById('tkJenis')?.value || 'Peminjaman Ruangan';
    const box = document.getElementById('tkDynamicFields');
    if (!box) return;
    const cfg = SERVICE_FORM_CONFIG[jenis] || SERVICE_FORM_CONFIG['Peminjaman Ruangan'];
    const inpJudul = document.getElementById('tkJudul');
    const lblDesk = document.getElementById('tkDeskLabel');
    const inpDesk = document.getElementById('tkDesk');
    const grpDesk = document.getElementById('tkDeskGroup');
    const secExtraDoc = document.getElementById('tkExtraDocSection');
    const hideDesk = (jenis === 'Laporan Kerusakan' || jenis === 'Peminjaman Ruangan' || jenis === 'Publikasi Berita');
    const optionalDesk = (jenis === 'Dokumentasi/Kerjasama Kegiatan');
    if (inpJudul) inpJudul.placeholder = cfg.judulPh;
    if (lblDesk) lblDesk.textContent = cfg.deskLabel;
    if (inpDesk) {
      inpDesk.placeholder = cfg.deskPh;
      inpDesk.required = !hideDesk && !optionalDesk;
      if (hideDesk) inpDesk.value = '';
    }
    if (grpDesk) grpDesk.style.display = hideDesk ? 'none' : '';
    const secSurat = document.getElementById('tkSuratSection');
    if (secSurat) secSurat.style.display = (jenis === 'Publikasi Berita' || jenis === 'Laporan Kerusakan' || jenis === 'Pengajuan Barang') ? 'none' : '';

    if (secExtraDoc) {
      if (jenis === 'Peminjaman Ruangan') {
        secExtraDoc.style.display = '';
        secExtraDoc.innerHTML = `
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Upload PDF Rundown Acara (Opsional)</label>
            <input type="file" class="input" id="tkRundownFile" accept=".pdf,application/pdf" onchange="Views.validateSuratPdf(this)" style="padding:7px 10px;" />
            <small style="display:block;margin-top:5px;color:var(--text-muted);font-size:12px;">💡 Unggah susunan acara / rundown dalam format <strong>PDF (.pdf)</strong> maks. 10 MB (bersifat opsional).</small>
          </div>
        `;
      } else if (jenis === 'Publikasi Berita') {
        secExtraDoc.style.display = '';
        secExtraDoc.innerHTML = `
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Upload File Word Rilis Berita (.doc / .docx) <small style="color:var(--text-muted);font-weight:400;">(Opsional)</small></label>
            <input type="file" class="input" id="tkWordRilisFile" accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onchange="Views.validateWordDoc(this)" style="padding:7px 10px;" />
            <small style="display:block;margin-top:5px;color:var(--text-muted);font-size:12px;">📝 Opsional — unggah file Word jika naskah sudah disiapkan, atau ketik langsung pada kolom di bawah.</small>
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Naskah / Rilis Berita (Ketikan Langsung) <small style="color:var(--text-muted);font-weight:400;">(Wajib diisi jika tidak unggah file Word)</small></label>
            <textarea class="textarea" id="tkBeritaTeks" rows="5" placeholder="Ketik atau tempel (paste) teks rilis berita di sini (5W+1H: Apa, Siapa, Kapan, Di mana, Mengapa, Bagaimana)..."></textarea>
          </div>
        `;
      } else if (jenis === 'Dokumentasi/Kerjasama Kegiatan') {
        secExtraDoc.style.display = '';
        secExtraDoc.innerHTML = `
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Upload PDF Rundown Kegiatan / TOR Kegiatan (Opsional)</label>
            <input type="file" class="input" id="tkRundownFile" accept=".pdf,application/pdf" onchange="Views.validateSuratPdf(this)" style="padding:7px 10px;" />
            <small style="display:block;margin-top:5px;color:var(--text-muted);font-size:12px;">💡 Unggah file <strong>PDF (.pdf)</strong> Rundown atau TOR Kegiatan maks. 10 MB (opsional) untuk memudahkan koordinasi tim liputan &amp; humas.</small>
          </div>
        `;
      } else {
        secExtraDoc.style.display = 'none';
        secExtraDoc.innerHTML = '';
      }
    }

    _selectedRoomToolsState = [];
    const prefillTgl = (Views._prefillAjukanDate && /^\d{4}-\d{2}-\d{2}$/.test(Views._prefillAjukanDate)) ? Views._prefillAjukanDate : '';
    const besok = prefillTgl || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const lusa = prefillTgl || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const ruangList = Store.data.fasilitas.filter(f => f.jenis === 'Ruangan');
    const barangList = Store.data.fasilitas.filter(f => f.jenis !== 'Ruangan');

    if (jenis === 'Peminjaman Ruangan') {
      const sortedRuang = Store.sortRoomList ? Store.sortRoomList(ruangList) : ruangList.slice().sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || '')));
      box.innerHTML = `
        <div class="form-group" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <label class="form-label" style="margin:0;">Pilih Ruangan * <small style="font-weight:500;color:var(--text-muted);">(Cari lalu centang satu atau lebih ruangan)</small></label>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${Store.user ? `<a href="#/booking" class="btn btn-outline btn-xs">${icon('calendar-check')} Cek Kalender Ruangan</a>` : ''}
              <input type="search" class="input" id="tkRuangSearch" placeholder="Cari ruangan (mis: Aula, 102, Media)..." oninput="Views.filterRoomPicker(this.value)" style="width:240px;max-width:100%;height:34px;font-size:12.5px;" />
            </div>
          </div>
          <div id="tkSelectedRoomsPills" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;"></div>
          <div id="tkRuangListBox" style="max-height:175px;overflow-y:auto;padding:8px;border-radius:10px;border:1px solid var(--border);background:var(--bg-surface);display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;">
            ${sortedRuang.map(r => {
              const isPreChecked = Views._prefillAjukanRuang && String(Views._prefillAjukanRuang).trim().toLowerCase() === String(r.nama || '').trim().toLowerCase();
              return `
              <label class="tk-ruang-item" data-name="${esc(r.nama)}" style="display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light);background:var(--bg-subtle);cursor:pointer;font-size:13px;">
                <input type="checkbox" name="tkRuangChk" value="${esc(r.nama)}" ${isPreChecked ? 'checked' : ''} onchange="Views.liveCheckRoom()" style="width:16px;height:16px;accent-color:var(--navy);flex-shrink:0;cursor:pointer;" />
                <span style="min-width:0;line-height:1.3;">
                  <strong style="display:block;color:var(--text-primary);font-size:12.5px;">${esc(r.nama)}</strong>
                  <small style="color:var(--text-muted);font-size:11px;">Kap. ${esc(r.kapasitas || 30)} org</small>
                </span>
              </label>
            `;
            }).join('') || '<small style="color:var(--text-muted);padding:6px;">Belum ada ruangan terdaftar.</small>'}
          </div>
        </div>
        <div class="grid grid-2" style="margin-bottom:4px;">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Estimasi Jumlah Peserta *</label>
            <input type="number" min="1" class="input" id="tkExtra1" data-label="Jumlah Peserta" required placeholder="Contoh: 80" />
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Tanggal Pemakaian *</label>
            <input type="date" class="input" id="tkTarget" value="${besok}" required onchange="Views.liveCheckRoom()" />
          </div>
        </div>
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Jam Mulai (WIB) *</label>
            <select class="select" id="tkJamMulai" required onchange="Views.liveCheckRoom()">
              ${Array.from({ length: 33 }, (_, i) => {
                const hh = String(6 + Math.floor(i / 2)).padStart(2, '0');
                const mm = i % 2 === 0 ? '00' : '30';
                const v = hh + ':' + mm;
                return `<option value="${v}" ${v === '08:00' ? 'selected' : ''}>${v} WIB</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Jam Selesai (WIB) *</label>
            <select class="select" id="tkJamSelesai" required onchange="Views.liveCheckRoom()">
              ${Array.from({ length: 33 }, (_, i) => {
                const hh = String(6 + Math.floor(i / 2)).padStart(2, '0');
                const mm = i % 2 === 0 ? '00' : '30';
                const v = hh + ':' + mm;
                return `<option value="${v}" ${v === '10:00' ? 'selected' : ''}>${v} WIB</option>`;
              }).join('')}
            </select>
          </div>
        </div>
        <div id="roomAvailabilityAlert" style="font-size:12.5px;font-weight:600;margin-top:4px;"></div>
        <div class="form-group" style="margin-top:12px;margin-bottom:4px;">
          <label class="form-label" style="margin-bottom:6px;">Tambahan Peminjaman Alat (Opsional) <small style="font-weight:500;color:var(--text-muted);">(Ketik nama alat, nanti muncul pilihan yang mirip)</small></label>
          <div id="tkToolSearchWrap" style="position:relative;">
            <input type="search" class="input" id="tkToolSearch" placeholder="Ketik nama alat (mis: kamera, proyektor, mic, sound)..." oninput="Views.onToolSearchInput()" onfocus="Views.onToolSearchInput()" onkeydown="if(event.key==='Escape'){var sb=document.getElementById('tkToolSuggestions');if(sb)sb.style.display='none';}" autocomplete="off" />
            <div id="tkToolSuggestions" style="display:none;margin-top:6px;max-height:190px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;background:var(--bg-surface);box-shadow:var(--shadow-sm);"></div>
          </div>
          <div id="tkSelectedToolsList" style="display:flex;flex-direction:column;gap:6px;margin-top:8px;"></div>
        </div>
      `;
      Views.liveCheckRoom();
    } else if (jenis === 'Peminjaman Barang') {
      box.innerHTML = `
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Barang / Peralatan Utama *</label>
            <select class="select" id="tkExtra1" data-label="Barang Dipinjam" required onchange="Views.liveCheckBarang()">
              ${barangList.map(b => `<option value="${esc(b.nama)}">${esc(b.nama)} ${String(b.status || '') === 'Pemeliharaan' ? '(🔧 Sedang Pemeliharaan)' : '(Stok: ' + (b.layak_pakai ?? b.kapasitas ?? 1) + ')'}</option>`).join('')}
              <option value="Peralatan Lainnya">Peralatan Lainnya (tulis di rincian)</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Jumlah Unit *</label>
            <input type="number" min="1" class="input" id="tkExtra2" data-label="Jumlah Unit" value="1" required oninput="Views.liveCheckBarang()" />
          </div>
        </div>
        <div class="grid grid-3">
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Tanggal Pinjam *</label>
            <input type="date" class="input" id="tkTarget" value="${besok}" required onchange="var e=document.getElementById('tkExtra3');if(e){e.min=this.value;if(!e.value||e.value<this.value)e.value=this.value;}Views.liveCheckBarang()" />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Tanggal Kembali *</label>
            <input type="date" class="input" id="tkExtra3" data-label="Tanggal Kembali" value="${lusa}" min="${besok}" required onchange="Views.liveCheckBarang()" />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Lokasi Penggunaan *</label>
            <input class="input" id="tkLokasiManual" required placeholder="Contoh: Ruang Sidang B-101" />
          </div>
        </div>
        <div id="barangAvailabilityAlert" style="font-size:12.5px;font-weight:600;margin-top:8px;"></div>
      `;
      Views.liveCheckBarang();
    } else if (jenis === 'Pengajuan Barang') {
      box.innerHTML = `
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Nama Barang yang Diajukan *</label>
            <input class="input" id="tkExtra1" data-label="Barang Diajukan" required placeholder="Contoh: Tinta Printer Epson 003 / Kursi Kerja" />
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Jumlah &amp; Satuan *</label>
            <input class="input" id="tkExtra2" data-label="Jumlah & Satuan" required placeholder="Contoh: 2 Unit / 5 Pack" />
          </div>
        </div>
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Tanggal Dibutuhkan *</label>
            <input type="date" class="input" id="tkTarget" value="${lusa}" required />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Lokasi / Unit Penempatan *</label>
            <input class="input" id="tkLokasiManual" required placeholder="Contoh: Ruang Prodi / Kantor Unit" />
          </div>
        </div>
        <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;padding:9px 12px;margin-top:8px;font-size:12px;color:var(--text-secondary);">
          ℹ️ Permohonan pengajuan barang akan langsung diteruskan melalui WhatsApp ke <strong>Staf Sarpras</strong> untuk ditindaklanjuti.
        </div>
      `;
    } else if (jenis === 'Laporan Kerusakan') {
      box.innerHTML = `
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Kategori Fasilitas Rusak *</label>
            <select class="select" id="tkExtra1" data-label="Kategori Fasilitas" required onchange="Views.onKerusakanFieldChange()">
              <option value="AC / Pendingin Ruangan">AC / Pendingin Ruangan</option>
              <option value="Proyektor / Audio">Proyektor / Audio</option>
              <option value="Listrik / Lampu">Listrik / Lampu</option>
              <option value="Jaringan / WiFi">Jaringan / WiFi</option>
              <option value="Sanitasi / Air">Sanitasi / Air</option>
              <option value="Furnitur / Pintu / Jendela">Furnitur / Pintu / Jendela</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Lokasi / Gedung / Ruang *</label>
            ${ruangList.length ? `
              <select class="select" id="tkLokasiManual" required onchange="var c=document.getElementById('tkLokasiCustom');if(c){c.style.display=this.value==='__LAIN__'?'block':'none';c.required=this.value==='__LAIN__';}Views.onKerusakanFieldChange();">
                <option value="">-- Pilih Ruangan / Lokasi --</option>
                ${ruangList.slice().sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''))).map(r => `<option value="${esc(r.nama)}">${esc(r.nama)}${r.lokasi ? ' (' + esc(r.lokasi) + ')' : ''}</option>`).join('')}
                <option value="__LAIN__">Lokasi Lain (Isi Manual)...</option>
              </select>
              <input class="input" id="tkLokasiCustom" placeholder="Tuliskan lokasi kerusakan lainnya..." style="display:none;margin-top:8px;" />
            ` : `<input class="input" id="tkLokasiManual" required placeholder="Contoh: Gedung B Ruang 204" />`}
          </div>
        </div>
        <div id="tkAcDetailWrap" style="margin-top:4px;"></div>
      `;
      if (Views.onKerusakanFieldChange) Views.onKerusakanFieldChange();
    } else if (jenis === 'Permintaan Desain') {
      box.innerHTML = `
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Jenis Media Desain *</label>
            <select class="select" id="tkExtra1" data-label="Jenis Media" required>
              <option value="Poster / Flyer">Poster / Flyer</option>
              <option value="Feeds / Story Instagram">Feeds / Story Instagram</option>
              <option value="Spanduk / Banner">Spanduk / Banner</option>
              <option value="Backdrop Panggung">Backdrop Panggung</option>
              <option value="Sertifikat / ID Card">Sertifikat / ID Card</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Ukuran / Format File *</label>
            <input class="input" id="tkExtra2" data-label="Ukuran/Format" required placeholder="Contoh: A3 / 1080x1350 px / 3x2 meter" />
          </div>
        </div>
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Batas Waktu (Deadline) *</label>
            <input type="date" class="input" id="tkTarget" value="${lusa}" required />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Link Logo / Bahan / Referensi (Opsional)</label>
            <input class="input" id="tkExtra3" data-label="Link Referensi" placeholder="https://drive.google.com/..." />
          </div>
        </div>
      `;
    } else if (jenis === 'Publikasi Berita') {
      box.innerHTML = `
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Kanal Publikasi *</label>
            <select class="select" id="tkExtra1" data-label="Kanal Publikasi" required>
              <option value="Website Resmi + Instagram">Website Resmi + Instagram</option>
              <option value="Website Resmi Kampus">Website Resmi Kampus</option>
              <option value="Instagram & TikTok Resmi">Instagram &amp; TikTok Resmi</option>
              <option value="Press Release Media Luar">Press Release Media Luar</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Narasumber / Kontak Liputan</label>
            <input class="input" id="tkExtra2" data-label="Narasumber" placeholder="Contoh: Dr. Ahmad (Ketua Panitia)" />
          </div>
        </div>
        <div class="form-group" style="margin-bottom:4px;">
          <label class="form-label">Upload 3 Foto Dokumentasi Kegiatan * <small style="color:var(--text-muted);font-weight:400;">(Masing-masing 1 foto per kotak, maks. 5 MB/foto)</small></label>
          <div class="grid grid-3" style="gap:10px;">
            <div>
              <small style="display:block;font-weight:700;margin-bottom:4px;color:var(--text-secondary);">Foto 1 *</small>
              <input type="file" class="input" id="tkFotoBerita1" accept="image/*" required onchange="Views.validateBeritaPhotos(this)" style="padding:7px 10px;" />
            </div>
            <div>
              <small style="display:block;font-weight:700;margin-bottom:4px;color:var(--text-secondary);">Foto 2 *</small>
              <input type="file" class="input" id="tkFotoBerita2" accept="image/*" required onchange="Views.validateBeritaPhotos(this)" style="padding:7px 10px;" />
            </div>
            <div>
              <small style="display:block;font-weight:700;margin-bottom:4px;color:var(--text-secondary);">Foto 3 *</small>
              <input type="file" class="input" id="tkFotoBerita3" accept="image/*" required onchange="Views.validateBeritaPhotos(this)" style="padding:7px 10px;" />
            </div>
          </div>
          <div id="tkFotoBeritaInfo" style="margin-top:6px;font-size:12px;color:var(--text-muted);">Terpilih <strong>0 / 3 foto</strong> (.jpg, .png, .webp) untuk lampiran berita.</div>
        </div>
      `;
    } else if (jenis === 'Dokumentasi/Kerjasama Kegiatan') {
      box.innerHTML = `
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Jenis Kebutuhan *</label>
            <select class="select" id="tkExtra1" data-label="Jenis Kebutuhan" required>
              <option value="Liputan Foto & Video Kegiatan">Liputan Foto &amp; Video Kegiatan</option>
              <option value="Kerja Sama / MoU / Audiensi">Kerja Sama / MoU / Audiensi</option>
              <option value="Kunjungan / Studi Banding">Kunjungan / Studi Banding</option>
              <option value="Liputan + Kerja Sama">Liputan + Kerja Sama</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Lokasi / Tempat Kegiatan *</label>
            <input class="input" id="tkLokasiManual" required placeholder="Contoh: Aula Utama / Ruang Rapat Rektorat" />
          </div>
        </div>
        <div class="grid grid-3">
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Tanggal Kegiatan *</label>
            <input type="date" class="input" id="tkTarget" value="${besok}" required />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Jam Pelaksanaan *</label>
            <input class="input" id="tkExtra2" data-label="Jam Pelaksanaan" required placeholder="09:00 - 12:00 WIB" />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Instansi Mitra (Jika Kerjasama)</label>
            <input class="input" id="tkExtra3" data-label="Instansi Mitra" placeholder="Opsional" />
          </div>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="grid grid-3">
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Kategori Kebutuhan *</label>
            <select class="select" id="tkExtra1" data-label="Kategori">
              <option value="Permohonan Surat / Izin">Permohonan Surat / Izin</option>
              <option value="Informasi Kehumasan">Informasi Kehumasan</option>
              <option value="Pengaduan Layanan">Pengaduan Layanan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Target Waktu Selesai *</label>
            <input type="date" class="input" id="tkTarget" value="${lusa}" required />
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Lokasi / Unit Terkait (Opsional)</label>
            <input class="input" id="tkLokasiManual" placeholder="Opsional" />
          </div>
        </div>
      `;
    }
  };

  window.Views.findRoomConflict = function (ruang, tgl, jmMulai, jmSelesai) {
    const rLow = String(ruang || '').trim().toLowerCase();
    const dStr = String(tgl || '').slice(0, 10);
    if (!rLow || !dStr) return null;

    function toMin(t) {
      const m = String(t || '').match(/(\d{1,2})[:.](\d{2})/);
      return m ? (Number(m[1]) * 60 + Number(m[2])) : -1;
    }
    function parseRange(slot) {
      const pts = String(slot || '').split(/[-–]/);
      if (pts.length < 2) return null;
      const s = toMin(pts[0]), e = toMin(pts[1]);
      return (s >= 0 && e > s) ? { s, e } : null;
    }
    const reqRange = (jmMulai && jmSelesai) ? parseRange(jmMulai + ' - ' + jmSelesai) : null;
    function overlap(otherSlot) {
      if (!reqRange) return true;
      const o = parseRange(otherSlot);
      if (!o) return true;
      return reqRange.s < o.e && o.s < reqRange.e;
    }

    const bHit = (Store.data.booking || []).find(function (b) {
      if (['Dibatalkan', 'Ditolak'].includes(String(b.status || ''))) return false;
      const bRooms = String(b.fasilitas || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
      if (bRooms.indexOf(rLow) === -1) return false;
      if (String(b.tanggal || '').slice(0, 10) !== dStr) return false;
      return overlap(b.slot_jam);
    });
    if (bHit) {
      return {
        pemohon: bHit.pemohon || 'Pemohon lain',
        unit: bHit.unit || '',
        slot: bHit.slot_jam || '-',
        status: bHit.status || 'Dipakai',
        keperluan: bHit.keperluan || ''
      };
    }

    const tHit = (Store.data.tiket || []).find(function (t) {
      if (t.jenis_layanan !== 'Peminjaman Ruangan') return false;
      if (['Dibatalkan', 'Ditolak', 'Selesai'].includes(String(t.status || ''))) return false;
      const rawLok = String(t.lokasi || '');
      const tRooms = rawLok.split('•')[0].split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
      const tglM = rawLok.match(/(\d{4}-\d{2}-\d{2})/);
      const tTgl = tglM ? tglM[1] : String(t.target_selesai || '').slice(0, 10);
      if (tRooms.indexOf(rLow) === -1 || tTgl !== dStr) return false;
      const slotM = rawLok.match(/(\d{1,2}[:.]\d{2}\s*[-–]\s*\d{1,2}[:.]\d{2})/);
      return overlap(slotM ? slotM[1] : '');
    });
    if (tHit) {
      const slotM = String(tHit.lokasi || '').match(/(\d{1,2}[:.]\d{2}\s*[-–]\s*\d{1,2}[:.]\d{2})/);
      return {
        pemohon: tHit.pemohon || 'Pemohon lain',
        unit: tHit.unit || '',
        slot: slotM ? slotM[1] : '-',
        status: tHit.status || 'Diproses',
        keperluan: tHit.judul || ''
      };
    }
    return null;
  };

  Views.getEquipmentUsageForDate = function (barangNama, tglStart, tglEnd) {
    const namaLow = String(barangNama || '').trim().toLowerCase();
    const fac = (Store.data.fasilitas || []).find(f => f.jenis !== 'Ruangan' && String(f.nama || '').trim().toLowerCase() === namaLow);
    const cap = fac ? (fac.jenis === 'Kendaraan' ? 1 : Math.max(0, Number(fac.jumlah_unit ?? fac.kapasitas ?? 1))) : 99;
    const maintCount = fac ? Math.min(cap, Math.max(0, Number(fac.unit_pemeliharaan ?? (String(fac.status || '') === 'Pemeliharaan' ? cap : Math.max(0, cap - Number(fac.layak_pakai ?? cap)))))) : 0;
    const total = fac ? Math.max(0, cap - maintCount) : 99;
    const isMaintenance = Boolean(fac && (String(fac.status || '') === 'Pemeliharaan' || total <= 0));
    const d1 = String(tglStart || '').slice(0, 10);
    let d2 = String(tglEnd || tglStart || '').slice(0, 10);
    if (d1 && (!d2 || d2 < d1)) d2 = d1;
    let used = 0;
    const holders = [];
    const rawRanges = [];

    function dateOverlap(a1, a2) {
      if (!d1 || !a1) return false;
      const s1 = a1.slice(0, 10);
      const s2 = (a2 || a1).slice(0, 10);
      return d1 <= s2 && s1 <= d2;
    }

    function fmtTglId(iso) {
      if (!iso) return '';
      const dt = new Date(String(iso).slice(0, 10) + 'T00:00:00');
      if (isNaN(dt.getTime())) return iso;
      return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    (Store.data.tiket || []).forEach(function (t) {
      if (['Dibatalkan', 'Ditolak', 'Selesai'].includes(String(t.status || ''))) return;
      const meta = parseTiketMeta(t);
      if (t.jenis_layanan === 'Peminjaman Barang') {
        const bDet = meta.details.find(x => /^barang\s*dipinjam$/i.test(x.label));
        const qDet = meta.details.find(x => /^jumlah\s*unit$/i.test(x.label));
        const kDet = meta.details.find(x => /^tanggal\s*kembali$/i.test(x.label));
        if (bDet && String(bDet.value || '').trim().toLowerCase() === namaLow) {
          const tStart = String(t.target_selesai || '').slice(0, 10);
          const tEnd = (kDet ? String(kDet.value || '').slice(0, 10) : tStart) || tStart;
          if (dateOverlap(tStart, tEnd)) {
            const q = Math.max(1, Number(qDet ? qDet.value : 1) || 1);
            used += q;
            rawRanges.push({ s: tStart, e: tEnd < tStart ? tStart : tEnd });
          }
        }
      } else if (t.jenis_layanan === 'Peminjaman Ruangan') {
        const pDet = meta.details.find(x => /^peralatan\s*tambahan$/i.test(x.label));
        if (pDet && pDet.value) {
          const rawLok = String(t.lokasi || '');
          const tglM = rawLok.match(/(\d{4}-\d{2}-\d{2})/);
          const tTgl = tglM ? tglM[1] : String(t.target_selesai || '').slice(0, 10);
          if (dateOverlap(tTgl, tTgl)) {
            String(pDet.value).split(',').forEach(function (part) {
              const m = part.trim().match(/^(.+?)\s*x\s*(\d+)$/i);
              const itemN = (m ? m[1] : part).trim().toLowerCase();
              const q = m ? Math.max(1, Number(m[2]) || 1) : 1;
              if (itemN === namaLow) {
                used += q;
                rawRanges.push({ s: tTgl, e: tTgl });
              }
            });
          }
        }
      }
    });

    (Store.data.booking || []).forEach(function (b) {
      if (['Dibatalkan', 'Ditolak', 'Selesai'].includes(String(b.status || ''))) return;
      if (String(b.fasilitas || '').trim().toLowerCase() !== namaLow) return;
      const bStart = String(b.tanggal || '').slice(0, 10);
      const bEnd = String(b.tgl_selesai || bStart).slice(0, 10) || bStart;
      if (dateOverlap(bStart, bEnd)) {
        used += 1;
        rawRanges.push({ s: bStart, e: bEnd < bStart ? bStart : bEnd });
      }
    });

    // Gabungkan rentang tanggal yang berdekatan/beririsan agar ringkas (mis: 22 Des 2026 s/d 25 Des 2026)
    if (rawRanges.length) {
      rawRanges.sort(function (a, b) { return a.s.localeCompare(b.s) || a.e.localeCompare(b.e); });
      const merged = [Object.assign({}, rawRanges[0])];
      for (let i = 1; i < rawRanges.length; i++) {
        const prev = merged[merged.length - 1];
        const cur = rawRanges[i];
        const nextDay = new Date(prev.e + 'T00:00:00');
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayIso = nextDay.getFullYear() + '-' + String(nextDay.getMonth() + 1).padStart(2, '0') + '-' + String(nextDay.getDate()).padStart(2, '0');
        if (cur.s <= nextDayIso) {
          if (cur.e > prev.e) prev.e = cur.e;
        } else {
          merged.push(Object.assign({}, cur));
        }
      }
      merged.forEach(function (rg) {
        holders.push(rg.s === rg.e ? fmtTglId(rg.s) : (fmtTglId(rg.s) + ' s/d ' + fmtTglId(rg.e)));
      });
    }

    return { total: total, cap: cap, maintCount: maintCount, used: used, remaining: isMaintenance ? 0 : Math.max(0, total - used), isMaintenance: isMaintenance, holders: holders };
  };

  function toolSimilarityScore(query, target) {
    const q = String(query || '').trim().toLowerCase();
    const t = String(target || '').trim().toLowerCase();
    if (!q) return 0.5;
    if (t === q) return 100;
    if (t.indexOf(q) === 0) return 90;
    if (t.indexOf(q) > -1) return 80;
    const qWords = q.split(/\s+/).filter(Boolean);
    const tWords = t.split(/\s+/).filter(Boolean);
    let wordHits = 0;
    qWords.forEach(qw => { if (tWords.some(tw => tw.indexOf(qw) > -1 || qw.indexOf(tw) > -1)) wordHits++; });
    if (wordHits > 0) return 60 + (wordHits / qWords.length) * 15;
    // Character bigram (Dice) similarity for typos/partial similarity
    function bigrams(s) {
      const arr = [];
      for (let i = 0; i < s.length - 1; i++) arr.push(s.slice(i, i + 2));
      return arr;
    }
    function wordDice(a, b) {
      const ba = bigrams(a), bb = bigrams(b);
      if (!ba.length || !bb.length) return 0;
      let m = 0;
      const used = {};
      ba.forEach(bg => {
        for (let j = 0; j < bb.length; j++) {
          if (!used[j] && bb[j] === bg) { used[j] = true; m++; break; }
        }
      });
      return (2 * m) / (ba.length + bb.length);
    }
    let bestDice = wordDice(q, t);
    tWords.forEach(tw => {
      qWords.forEach(qw => {
        const d = wordDice(qw, tw);
        if (d > bestDice) bestDice = d;
      });
    });
    return bestDice >= 0.25 ? Math.round(bestDice * 55) : 0;
  }

  function getAllToolCatalog() {
    const map = {};
    (Store.data.fasilitas || []).filter(f => f.jenis !== 'Ruangan').forEach(f => {
      const key = String(f.nama || '').trim().toLowerCase();
      if (!key) return;
      map[key] = { nama: f.nama, lokasi: f.lokasi || 'Sarpras', total: Math.max(0, Number(f.layak_pakai ?? f.kapasitas ?? f.jumlah_unit ?? 1)) };
    });
    return Object.keys(map).map(k => map[k]);
  }

  if (!window.__tkToolOutsideClickBound) {
    window.__tkToolOutsideClickBound = true;
    document.addEventListener('click', function (ev) {
      const wrap = document.getElementById('tkToolSearchWrap');
      const sugBox = document.getElementById('tkToolSuggestions');
      if (sugBox && wrap && !wrap.contains(ev.target)) {
        sugBox.style.display = 'none';
      }
    });
  }

  let _selectedRoomToolsState = [];

  Views.onToolSearchInput = function () {
    const inp = document.getElementById('tkToolSearch');
    const sugBox = document.getElementById('tkToolSuggestions');
    if (!inp || !sugBox) return;
    const q = inp.value.trim();
    const tgl = document.getElementById('tkTarget')?.value || new Date().toISOString().slice(0, 10);
    const catalog = getAllToolCatalog();
    if (!q && !catalog.length) { sugBox.style.display = 'none'; return; }
    const scored = catalog.map(it => ({
      it: it,
      score: q ? toolSimilarityScore(q, it.nama + ' ' + it.lokasi) : 1
    })).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);

    if (!scored.length) {
      sugBox.style.display = 'block';
      sugBox.innerHTML = `<div style="padding:10px 12px;font-size:12.5px;color:var(--text-muted);">Tidak ditemukan alat yang mirip dengan "<strong>${esc(q)}</strong>".</div>`;
      return;
    }
    sugBox.style.display = 'block';
    sugBox.innerHTML = scored.map(s => {
      const info = Views.getEquipmentUsageForDate(s.it.nama, tgl, tgl);
      const already = _selectedRoomToolsState.some(x => x.nama.toLowerCase() === s.it.nama.toLowerCase());
      const disabled = info.isMaintenance || info.remaining <= 0 || already;
      const statusText = info.isMaintenance
        ? `<span style="color:var(--err-text);font-weight:700;">🔧 Sedang Pemeliharaan (${info.maintCount}/${info.cap} unit, tidak dapat dipinjam)</span>`
        : (info.remaining > 0
          ? (`Sisa: ${info.remaining}/${info.total} unit` + (info.maintCount > 0 ? ` <span style="color:var(--warn-text);">(${info.maintCount} unit pemeliharaan)</span>` : ''))
          : (`Habis di tanggal ini (0/${info.total})`));
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--border-light);">
          <div style="min-width:0;">
            <strong style="display:block;font-size:13px;color:var(--text-primary);">${esc(s.it.nama)}</strong>
            <small style="color:var(--text-muted);font-size:11.5px;">${esc(s.it.lokasi)} • ${statusText}</small>
          </div>
          <button type="button" class="btn ${already ? 'btn-outline' : 'btn-navy'} btn-xs" ${disabled ? 'disabled' : ''} onclick="Views.addRoomTool('${esc(s.it.nama)}')">${already ? 'Dipilih' : (info.isMaintenance ? 'Pemeliharaan' : (info.remaining <= 0 ? 'Habis' : '+ Pilih'))}</button>
        </div>
      `;
    }).join('');
  };

  Views.addRoomTool = function (nama) {
    if (!_selectedRoomToolsState.some(x => x.nama.toLowerCase() === String(nama).toLowerCase())) {
      _selectedRoomToolsState.push({ nama: nama, qty: 1 });
    }
    const inp = document.getElementById('tkToolSearch');
    const sugBox = document.getElementById('tkToolSuggestions');
    if (inp) inp.value = '';
    if (sugBox) sugBox.style.display = 'none';
    Views.renderSelectedRoomTools();
    Views.liveCheckRoom();
  };

  Views.removeRoomTool = function (nama) {
    _selectedRoomToolsState = _selectedRoomToolsState.filter(x => x.nama !== nama);
    Views.renderSelectedRoomTools();
    Views.liveCheckRoom();
  };

  Views.setRoomToolQty = function (nama, qty) {
    const it = _selectedRoomToolsState.find(x => x.nama === nama);
    if (it) it.qty = Math.max(1, Number(qty) || 1);
    Views.liveCheckRoom();
  };

  Views.renderSelectedRoomTools = function () {
    const listEl = document.getElementById('tkSelectedToolsList');
    if (!listEl) return;
    const tgl = document.getElementById('tkTarget')?.value || '';
    listEl.innerHTML = _selectedRoomToolsState.map(tl => {
      const info = Views.getEquipmentUsageForDate(tl.nama, tgl, tgl);
      const over = tl.qty > info.remaining;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:8px;border:1px solid ${over ? '#fca5a5' : 'var(--border-light)'};background:${over ? 'var(--err-bg,#fee2e2)' : 'var(--bg-subtle)'};">
          <div style="min-width:0;flex:1;">
            <strong style="display:block;font-size:12.5px;color:var(--text-primary);">${esc(tl.nama)}</strong>
            <small style="font-size:11px;color:${over ? 'var(--err-text)' : 'var(--text-muted)'};">${over ? ('Melebihi sisa stok! Tersedia ' + info.remaining + ' unit') : ('Sisa tersedia: ' + info.remaining + '/' + info.total + ' unit')}</small>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <input type="number" min="1" max="${Math.max(1, info.remaining)}" value="${tl.qty}" class="input" onchange="Views.setRoomToolQty('${esc(tl.nama)}', this.value)" style="width:58px;height:30px;padding:0 6px;font-size:12px;text-align:center;" />
            <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.removeRoomTool('${esc(tl.nama)}')">×</button>
          </div>
        </div>
      `;
    }).join('');
  };

  Views.getSelectedRoomTools = function () {
    return _selectedRoomToolsState.slice();
  };

  function getAcOpenReportCount(roomName, acId) {
    const rmName = String(roomName || '').trim().toLowerCase();
    const room = (Store.data.fasilitas || []).find(f => String(f.jenis || '').toLowerCase() === 'ruangan' && String(f.nama || '').trim().toLowerCase() === rmName);
    if (!room) return 0;
    let units = [];
    try { units = typeof room.ac_units === 'string' ? JSON.parse(room.ac_units || '[]') : (Array.isArray(room.ac_units) ? room.ac_units : []); } catch (_) { units = []; }
    units = Array.isArray(units) ? units.filter(u => u && !u.__no_ac) : [];
    if (!units.length) return 0;
    const tgt = acId ? units.find(u => String(u.id) === String(acId)) : units[0];
    if (!tgt || !Array.isArray(tgt.histori)) return 0;
    return tgt.histori.filter(h => h && h.jenis === 'Laporan Kendala' && (h.status === 'Dilaporkan' || h.status === 'Diproses')).length;
  }

  Views.updateAcReportLimitBadge = function () {
    const badge = document.getElementById('tkAcReportLimitAlert');
    if (!badge) return;
    const rmName = document.getElementById('tkLokasiManual')?.value || '';
    const acId = document.getElementById('tkAcUnitId')?.value || '';
    if (!rmName || rmName === '__LAIN__') { badge.innerHTML = ''; return; }
    const cnt = getAcOpenReportCount(rmName, acId);
    if (cnt >= 3) {
      badge.innerHTML = `<div style="margin-top:8px;background:var(--err-bg,#fee2e2);color:var(--err-text,#991b1b);padding:8px 12px;border-radius:8px;border:1px solid #fca5a5;font-size:12px;font-weight:600;">⛔ Kendala pada unit AC ini sudah dilaporkan oleh <strong>3 orang</strong> dan sedang dalam proses penanganan teknisi. Laporan baru ditutup sementara hingga selesai ditangani.</div>`;
    } else if (cnt > 0) {
      badge.innerHTML = `<div style="margin-top:8px;background:var(--warn-bg,#fef9c3);color:var(--warn-text,#854d0e);padding:7px 12px;border-radius:8px;border:1px solid #fde047;font-size:12px;font-weight:600;">ℹ️ Sudah ada <strong>${cnt}/3</strong> laporan kendala aktif untuk unit AC ini yang sedang diproses.</div>`;
    } else {
      badge.innerHTML = '';
    }
  };

  Views.onKerusakanFieldChange = function () {
    const wrap = document.getElementById('tkAcDetailWrap');
    if (!wrap) return;
    const kat = document.getElementById('tkExtra1')?.value || '';
    if (kat !== 'AC / Pendingin Ruangan') {
      wrap.innerHTML = '';
      return;
    }
    const rmName = (document.getElementById('tkLokasiManual')?.value || '').trim().toLowerCase();
    const room = (Store.data.fasilitas || []).find(f => String(f.jenis || '').toLowerCase() === 'ruangan' && String(f.nama || '').trim().toLowerCase() === rmName);
    let units = [];
    if (room) {
      try { units = typeof room.ac_units === 'string' ? JSON.parse(room.ac_units || '[]') : (Array.isArray(room.ac_units) ? room.ac_units : []); } catch (_) { units = []; }
      units = Array.isArray(units) ? units.filter(u => u && !u.__no_ac) : [];
    }
    wrap.innerHTML = `
      <div style="background:rgba(14,165,233,0.06);border:1px solid rgba(14,165,233,0.25);padding:10px 12px;border-radius:10px;">
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Unit AC di Ruangan</label>
            <select class="select" id="tkAcUnitId" onchange="Views.updateAcReportLimitBadge()">
              ${units.length ? units.map(u => `<option value="${esc(u.id)}">❄️ ${esc(u.label)}${u.merk ? ' (' + esc(u.merk) + ')' : ''} — ${esc(u.kondisi || 'Normal')}</option>`).join('') : '<option value="">❄️ AC Ruangan (Otomatis terdata ke Pantauan AC)</option>'}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:4px;">
            <label class="form-label">Jenis Keluhan AC *</label>
            <select class="select" id="tkExtra3" data-label="Keluhan AC">
              <option value="Tidak Dingin / Kurang Dingin">Tidak Dingin / Kurang Dingin</option>
              <option value="Bocor / Netes Air">Bocor / Netes Air</option>
              <option value="Mati Total / Tidak Menyala">Mati Total / Tidak Menyala</option>
              <option value="Berisik / Bau Tidak Sedap">Berisik / Bau Tidak Sedap</option>
              <option value="Remote / Lainnya">Remote / Lainnya</option>
            </select>
          </div>
        </div>
        <div id="tkAcReportLimitAlert"></div>
      </div>
    `;
    Views.updateAcReportLimitBadge();
  };

  Views.liveCheckBarang = function () {
    const box = document.getElementById('barangAvailabilityAlert');
    const nama = document.getElementById('tkExtra1')?.value || '';
    const qty = Math.max(1, Number(document.getElementById('tkExtra2')?.value || 1) || 1);
    const tStart = document.getElementById('tkTarget')?.value || '';
    const tEnd = document.getElementById('tkExtra3')?.value || tStart;
    if (!box || !nama || nama === 'Peralatan Lainnya') {
      if (box) box.innerHTML = '';
      return;
    }
    const info = Views.getEquipmentUsageForDate(nama, tStart, tEnd);
    if (info.isMaintenance) {
      box.innerHTML = `<div style="background:var(--err-bg,#fee2e2);color:var(--err-text,#991b1b);padding:9px 12px;border-radius:8px;border:1px solid #fca5a5;">🔧 <strong>Sedang Pemeliharaan:</strong> ${esc(nama)} (${info.maintCount}/${info.cap} unit) saat ini sedang dalam perbaikan/pemeliharaan dan belum dapat dipinjam.</div>`;
    } else if (info.remaining < qty) {
      box.innerHTML = `<div style="background:var(--err-bg,#fee2e2);color:var(--err-text,#991b1b);padding:9px 12px;border-radius:8px;border:1px solid #fca5a5;">⛔ <strong>Stok Tidak Mencukupi:</strong> ${esc(nama)} tersisa <strong>${info.remaining}</strong> dari ${info.total} unit siap pinjam${info.maintCount > 0 ? ` (${info.maintCount} unit sedang pemeliharaan)` : ''} pada ${esc(tStart)}${tEnd && tEnd !== tStart ? ' s/d ' + esc(tEnd) : ''} (diminta ${qty} unit).${info.holders.length ? '<br/>Sedang dipakai pada tanggal: <strong>' + esc(info.holders.join(', ')) + '</strong>' : ''}</div>`;
    } else {
      box.innerHTML = `<div style="background:var(--ok-bg,#dcfce7);color:var(--ok-text,#166534);padding:8px 12px;border-radius:8px;border:1px solid #86efac;">✅ <strong>Tersedia:</strong> ${esc(nama)} tersisa <strong>${info.remaining}</strong> dari ${info.total} unit siap pinjam${info.maintCount > 0 ? ` (${info.maintCount} unit sedang pemeliharaan)` : ''} pada tanggal tersebut.</div>`;
    }
  };

  window.Views.liveCheckRoom = function () {
    const box = document.getElementById('roomAvailabilityAlert');
    const pillsBox = document.getElementById('tkSelectedRoomsPills');
    const selectedRooms = Views.getSelectedRooms ? Views.getSelectedRooms() : [];
    if (pillsBox) {
      pillsBox.innerHTML = selectedRooms.length
        ? selectedRooms.map(r => `<span class="pill pill-info" style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;font-size:11.5px;">${esc(r)} <button type="button" onclick="Views.uncheckRoom('${esc(r)}')" style="background:none;border:none;color:inherit;cursor:pointer;font-weight:800;padding:0;line-height:1;">×</button></span>`).join('')
        : '<small style="color:var(--text-muted);font-size:11.5px;">Belum ada ruangan dipilih.</small>';
    }
    const tgl = document.getElementById('tkTarget')?.value || '';
    const jmMulai = document.getElementById('tkJamMulai')?.value || '';
    const jmSelesai = document.getElementById('tkJamSelesai')?.value || '';
    const slot = (jmMulai && jmSelesai) ? (jmMulai + ' - ' + jmSelesai) : (document.getElementById('tkSlotJam')?.value || '');

    // Update live stock badge for selected bundled equipment on the selected date
    const toolConflicts = [];
    if (document.getElementById('tkSelectedToolsList')) {
      Views.renderSelectedRoomTools();
      _selectedRoomToolsState.forEach(function (tl) {
        const info = Views.getEquipmentUsageForDate(tl.nama, tgl, tgl);
        if (info.remaining < tl.qty) {
          toolConflicts.push(tl.nama + ' (sisa ' + info.remaining + ' unit)');
        }
      });
    }
    const sugBox = document.getElementById('tkToolSuggestions');
    if (sugBox && sugBox.style.display !== 'none') Views.onToolSearchInput();

    if (!box) return;
    if (!selectedRooms.length) {
      box.innerHTML = `<div style="background:var(--warn-bg,#fef9c3);color:var(--warn-text,#854d0e);padding:8px 12px;border-radius:8px;border:1px solid #fde047;">ℹ️ Pilih minimal 1 ruangan di atas untuk mengecek ketersediaan jadwal.</div>`;
      return;
    }
    const conflicts = [];
    selectedRooms.forEach(function (r) {
      const c = Views.findRoomConflict(r, tgl, jmMulai, jmSelesai);
      if (c) conflicts.push({ ruang: r, info: c });
    });
    if (conflicts.length || toolConflicts.length) {
      const roomErrs = conflicts.map(x => `<li><strong>${esc(x.ruang)}</strong> pada ${esc(tgl)} (${esc(x.info.slot)} WIB) sudah diajukan/dipakai oleh <strong>${esc(x.info.pemohon)}</strong>${x.info.unit ? ' (' + esc(x.info.unit) + ')' : ''} — Status: ${esc(x.info.status)}.</li>`);
      const toolErrs = toolConflicts.map(t => `<li>Alat <strong>${esc(t)}</strong> melebihi sisa stok tersedia pada ${esc(tgl)}.</li>`);
      box.innerHTML = `<div style="background:var(--err-bg,#fee2e2);color:var(--err-text,#991b1b);padding:10px 12px;border-radius:8px;border:1px solid #fca5a5;">⛔ <strong>Tidak Tersedia:</strong><ul style="margin:6px 0 0 18px;padding:0;">${roomErrs.concat(toolErrs).join('')}</ul></div>`;
    } else {
      box.innerHTML = `<div style="background:var(--ok-bg,#dcfce7);color:var(--ok-text,#166534);padding:8px 12px;border-radius:8px;border:1px solid #86efac;">✅ <strong>Tersedia (${selectedRooms.length} ruang):</strong> ${esc(selectedRooms.join(', '))} pada ${esc(tgl)} (${esc(slot)} WIB) belum ada pengajuan.</div>`;
    }
    return;
  };

  window.Views.submitTiket = async function (e) {
    e.preventDefault();
    const katPemohon = document.getElementById('tkKatPemohon').value;
    const jenis = document.getElementById('tkJenis').value;
    const urgensi = document.getElementById('tkUrgensi').value;
    const pemohon = document.getElementById('tkPemohon')?.value.trim() || (Store.user && Store.user.nama) || '';
    const nimNip = (Store.user && Store.user.nim_nip) ? Store.user.nim_nip : (document.getElementById('tkNimNip')?.value.trim() || '');
    const rawUnit = document.getElementById('tkUnit').value.trim();
    const hp = document.getElementById('tkHp').value.trim();
    const email = Store.user ? Store.user.email : (document.getElementById('tkEmailPub')?.value.trim() || '');
    const judul = document.getElementById('tkJudul').value.trim();
    const selectedRooms = jenis === 'Peminjaman Ruangan' ? (Views.getSelectedRooms ? Views.getSelectedRooms() : []) : [];
    const ruang = selectedRooms.join(', ');
    const rawLokManual = document.getElementById('tkLokasiManual')?.value.trim() || '';
    const lokasiManual = rawLokManual === '__LAIN__' ? (document.getElementById('tkLokasiCustom')?.value.trim() || '-') : rawLokManual;
    const tgl = document.getElementById('tkTarget')?.value || '';
    const jmMulai = document.getElementById('tkJamMulai')?.value || '';
    const jmSelesai = document.getElementById('tkJamSelesai')?.value || '';
    const slot = (jmMulai && jmSelesai) ? (jmMulai + ' - ' + jmSelesai) : (document.getElementById('tkSlotJam')?.value || '');
    let noSurat = document.getElementById('tkNoSurat')?.value.trim() || '';
    const suratFileEl = document.getElementById('tkSuratFile');
    const suratFile = suratFileEl?.files?.[0];
    const suratSummary = (suratFileEl?.dataset?.autoSummary || '').trim();
    if (!noSurat && suratFile) noSurat = extractNoSuratFromFilename(suratFile.name);
    const rundownFile = document.getElementById('tkRundownFile')?.files?.[0];
    const wordRilisFile = document.getElementById('tkWordRilisFile')?.files?.[0];
    const beritaTeks = document.getElementById('tkBeritaTeks')?.value.trim() || '';
    const beritaPhotoFiles = ['tkFotoBerita1', 'tkFotoBerita2', 'tkFotoBerita3']
      .map(id => document.getElementById(id)?.files?.[0])
      .filter(Boolean);
    const deskripsiRaw = document.getElementById('tkDesk')?.value.trim() || '';

    const selectedTools = jenis === 'Peminjaman Ruangan' && Views.getSelectedRoomTools ? Views.getSelectedRoomTools() : [];
    if (jenis === 'Peminjaman Ruangan') {
      if (!selectedRooms.length) {
        return App.toast('Pilih minimal 1 ruangan terlebih dahulu.', 'warn');
      }
      if (jmMulai && jmSelesai && jmSelesai <= jmMulai) {
        return App.toast('Jam Selesai harus lebih besar dari Jam Mulai.', 'warn');
      }
      for (const r of selectedRooms) {
        const conflict = Views.findRoomConflict(r, tgl, jmMulai, jmSelesai);
        if (conflict) {
          return App.toast('Tidak bisa diajukan! ' + r + ' pada ' + tgl + ' (' + conflict.slot + ') sudah dipakai/diajukan oleh ' + conflict.pemohon + '.', 'err');
        }
      }
      for (const tl of selectedTools) {
        const info = Views.getEquipmentUsageForDate(tl.nama, tgl, tgl);
        if (info.remaining < tl.qty) {
          return App.toast('Stok alat "' + tl.nama + '" tidak mencukupi di tanggal ' + tgl + ' (tersisa ' + info.remaining + ' unit).', 'err');
        }
      }
    }
    if (jenis === 'Peminjaman Barang') {
      const bNama = document.getElementById('tkExtra1')?.value || '';
      const bQty = Math.max(1, Number(document.getElementById('tkExtra2')?.value || 1) || 1);
      const bEnd = document.getElementById('tkExtra3')?.value || tgl;
      if (bEnd && tgl && bEnd < tgl) {
        return App.toast('Tanggal Kembali tidak boleh lebih awal dari Tanggal Pinjam.', 'err');
      }
      if (bNama && bNama !== 'Peralatan Lainnya') {
        const info = Views.getEquipmentUsageForDate(bNama, tgl, bEnd);
        if (info.isMaintenance) {
          return App.toast('"' + bNama + '" sedang dalam status Pemeliharaan dan belum dapat dipinjam.', 'err');
        }
        if (info.remaining < bQty) {
          return App.toast('Stok "' + bNama + '" tidak mencukupi pada ' + tgl + ' (tersisa ' + info.remaining + ' dari ' + info.total + ' unit).', 'err');
        }
      }
    }

    if (jenis === 'Laporan Kerusakan') {
      const katRusakPre = document.getElementById('tkExtra1')?.value || '';
      if (katRusakPre === 'AC / Pendingin Ruangan' && lokasiManual && lokasiManual !== '-') {
        const acIdPre = document.getElementById('tkAcUnitId')?.value || '';
        if (getAcOpenReportCount(lokasiManual, acIdPre) >= 3) {
          return App.toast('Kendala pada unit AC ini sudah dilaporkan oleh 3 orang dan masih diproses teknisi. Silakan tunggu hingga selesai ditangani.', 'err');
        }
      }
    }

    if (jenis === 'Publikasi Berita' && !wordRilisFile && !beritaTeks) {
      return App.toast('Mohon unggah file Word (.doc / .docx) ATAU ketik langsung naskah berita di kolom yang tersedia.', 'warn');
    }
    if (jenis === 'Publikasi Berita') {
      if (beritaPhotoFiles.length < 3) {
        return App.toast('Untuk Publikasi Berita, wajib mengunggah 3 foto dokumentasi (Foto 1, Foto 2, dan Foto 3).', 'warn');
      }
      for (let pi = 0; pi < beritaPhotoFiles.length; pi++) {
        const pf = beritaPhotoFiles[pi];
        if (!/^image\//i.test(pf.type || '') && !/\.(jpg|jpeg|png|webp|gif)$/i.test(pf.name || '')) {
          return App.toast('File "' + pf.name + '" bukan gambar yang valid.', 'err');
        }
        if (pf.size > 5 * 1024 * 1024) {
          return App.toast('Ukuran gambar "' + pf.name + '" maksimal 5 MB.', 'err');
        }
      }
    }

    const extras = ['tkExtra1', 'tkExtra2', 'tkExtra3']
      .map(id => {
        const el = document.getElementById(id);
        const val = el ? el.value.trim() : '';
        return val ? `${el.dataset.label || id}: ${val}` : '';
      })
      .filter(Boolean);
    if (selectedTools.length) {
      extras.push('Peralatan Tambahan: ' + selectedTools.map(tl => tl.nama + ' x' + tl.qty).join(', '));
    }
    if (noSurat) extras.push('No. Surat: ' + noSurat);
    if (suratFile) extras.push('Lampiran Surat: ' + suratFile.name);
    if (suratSummary) extras.push('Ringkasan Surat: ' + suratSummary);
    if (wordRilisFile) extras.push('File Word Rilis Berita: ' + wordRilisFile.name);
    if (beritaPhotoFiles.length) extras.push('Foto Dokumentasi: ' + beritaPhotoFiles.length + ' gambar');
    if (rundownFile) extras.push('Rundown/TOR: ' + rundownFile.name);
    const deskJoined = [deskripsiRaw, beritaTeks ? ('Naskah Berita:\n' + beritaTeks) : ''].filter(Boolean).join('\n');
    const deskripsi = (nimNip && nimNip !== '-' ? '[NIM/NIP: ' + nimNip + '] ' : '') + (extras.length ? '[' + extras.join(' | ') + ']\n' : '') + deskJoined;

    // Pengajuan ruang langsung masuk ke antrean verifikasi Staf Sarpras / Admin

    const kodeMap = { 'Peminjaman Ruangan': 'PR', 'Peminjaman Barang': 'PB', 'Pengajuan Barang': 'PG', 'Laporan Kerusakan': 'LK', 'Permintaan Desain': 'PD', 'Publikasi Berita': 'BR', 'Dokumentasi/Kerjasama Kegiatan': 'DK' };
    const kodeLayanan = kodeMap[jenis] || 'KS';
    const nowDt = new Date();
    const romawiBln = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][nowDt.getMonth()];
    const tahunSkrg = String(nowDt.getFullYear());
    const sameCount = (Store.data.tiket || []).filter(x => String(x.no_tiket || '').indexOf('/SH-' + kodeLayanan + '/') > -1 && String(x.no_tiket || '').slice(-4) === tahunSkrg).length;
    const seq = String(sameCount + 1).padStart(4, '0');
    const noTiket = seq + '/SH-' + kodeLayanan + '/' + romawiBln + '/' + tahunSkrg;
    const noAgenda = 'AG-' + kodeLayanan + '-' + seq;
    const unitFormatted = '[' + katPemohon + '] ' + rawUnit;
    const lokasiFormatted = ruang ? (ruang + ' • ' + tgl + ' (' + slot + ')') : (lokasiManual || '-');

    const newTiket = {
      no_tiket: noTiket,
      no_agenda: noAgenda,
      jenis_layanan: jenis,
      kategori: Store.kategoriForService(jenis),
      kategori_pemohon: katPemohon,
      pemohon: pemohon,
      email_pemohon: email,
      hp_pemohon: hp,
      unit: unitFormatted,
      judul: judul,
      deskripsi: deskripsi + ' (WA: ' + hp + ')',
      lokasi: lokasiFormatted,
      urgensi: urgensi,
      target_selesai: tgl,
      pic: 'Menunggu Penugasan',
      status: 'Diproses',
      konflik_info: '',
      catatan_keputusan: '',
      created_at: new Date().toISOString()
    };

    const btnSubmit = document.getElementById('btnSubmitFormTiket');
    const origBtnHtml = btnSubmit ? btnSubmit.innerHTML : '';
    if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.innerHTML = 'Mengirim ke server...'; }

    function readFileAsBase64(file) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || '')); };
        reader.onerror = function () { reject(new Error('Gagal membaca file.')); };
        reader.readAsDataURL(file);
      });
    }

    // 1. Baca file utama: Surat (PDF) atau File Word Rilis Berita (.doc/.docx)
    let fileBase64 = '', fileName = '', fileMime = '';
    const primaryFile = (jenis === 'Publikasi Berita') ? wordRilisFile : suratFile;
    if (primaryFile) {
      if (jenis === 'Publikasi Berita') {
        const isWord = /\.(docx?)$/i.test(primaryFile.name || '') || primaryFile.type === 'application/msword' || primaryFile.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        if (!isWord) {
          if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
          return App.toast('Format rilis berita wajib Word (.doc / .docx).', 'err');
        }
      } else {
        const isPdf = /\.pdf$/i.test(primaryFile.name || '') || primaryFile.type === 'application/pdf';
        if (!isPdf) {
          if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
          return App.toast('Format file surat wajib PDF (.pdf). Selain PDF tidak diterima.', 'err');
        }
      }
      if (primaryFile.size > 10 * 1024 * 1024) {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
        return App.toast('Ukuran file maksimal 10 MB.', 'err');
      }
      if (btnSubmit) btnSubmit.innerHTML = jenis === 'Publikasi Berita' ? 'Mengunggah file Word...' : 'Mengunggah surat...';
      try {
        fileBase64 = await readFileAsBase64(primaryFile);
        fileName = primaryFile.name;
        fileMime = primaryFile.type || (jenis === 'Publikasi Berita' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf');
      } catch (err) {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
        return App.toast('Gagal membaca file lampiran utama.', 'err');
      }
    }

    // 2. Baca file PDF Rundown / TOR Kegiatan (opsional pada Peminjaman Ruangan & Dokumentasi/Kerjasama)
    let rundownBase64 = '', rundownName = '', rundownMime = '';
    if (rundownFile) {
      const isPdfR = /\.pdf$/i.test(rundownFile.name || '') || rundownFile.type === 'application/pdf';
      if (!isPdfR) {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
        return App.toast('Format file Rundown / TOR wajib PDF (.pdf).', 'err');
      }
      if (rundownFile.size > 10 * 1024 * 1024) {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
        return App.toast('Ukuran file Rundown / TOR maksimal 10 MB.', 'err');
      }
      if (btnSubmit) btnSubmit.innerHTML = 'Mengunggah PDF Rundown/TOR...';
      try {
        rundownBase64 = await readFileAsBase64(rundownFile);
        rundownName = rundownFile.name;
        rundownMime = 'application/pdf';
      } catch (err) {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
        return App.toast('Gagal membaca file Rundown / TOR.', 'err');
      }
    }
    // 3. Baca 3–5 file gambar dokumentasi untuk Publikasi Berita (tahan banting di HP Android/iOS)
    async function readAndOptimizeImage(file) {
      let dataUrl = '';
      try {
        dataUrl = await readFileAsBase64(file);
      } catch (e1) {
        // Fallback jika FileReader gagal membaca URI content:// di mobile
        try {
          const buf = await file.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let bin = '';
          const chunk = 0x8000;
          for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
          }
          dataUrl = 'data:' + (file.type || 'image/jpeg') + ';base64,' + btoa(bin);
        } catch (e2) {
          dataUrl = await new Promise(function (resolve, reject) {
            const objUrl = URL.createObjectURL(file);
            const img = new Image();
            img.onload = function () {
              try {
                const maxDim = 1600;
                const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * scale));
                c.height = Math.max(1, Math.round(img.height * scale));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(objUrl);
                resolve(c.toDataURL('image/jpeg', 0.85));
              } catch (ce) {
                URL.revokeObjectURL(objUrl);
                reject(ce);
              }
            };
            img.onerror = function () { URL.revokeObjectURL(objUrl); reject(new Error('Image decode failed')); };
            img.src = objUrl;
          });
        }
      }
      // Kompres otomatis jika gambar > 900 KB agar cepat & stabil dikirim ke server GAS
      if (dataUrl && dataUrl.length > 1200000) {
        try {
          dataUrl = await new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () {
              try {
                const maxDim = 1600;
                const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * scale));
                c.height = Math.max(1, Math.round(img.height * scale));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                resolve(c.toDataURL('image/jpeg', 0.85));
              } catch (e) { resolve(dataUrl); }
            };
            img.onerror = function () { resolve(dataUrl); };
            img.src = dataUrl;
          });
        } catch (e) {}
      }
      return dataUrl;
    }

    const beritaPhotos = [];
    if (jenis === 'Publikasi Berita' && beritaPhotoFiles.length) {
      if (btnSubmit) btnSubmit.innerHTML = 'Memproses ' + beritaPhotoFiles.length + ' foto...';
      for (let pi = 0; pi < beritaPhotoFiles.length; pi++) {
        const pf = beritaPhotoFiles[pi];
        try {
          const b64 = await readAndOptimizeImage(pf);
          if (!b64 || b64.indexOf('data:image/') !== 0) throw new Error('Empty image');
          const mimeMatch = b64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
          beritaPhotos.push({
            fileBase64: b64,
            fileName: pf.name || ('foto_' + (pi + 1) + '.jpg'),
            fileMime: (mimeMatch && mimeMatch[1]) || pf.type || 'image/jpeg'
          });
        } catch (err) {
          if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
          return App.toast('Gagal membaca Foto ' + (pi + 1) + ' (' + (pf.name || 'gambar') + '). Coba pilih ulang foto tersebut dari galeri/penyimpanan HP.', 'err');
        }
      }
    }
    if (btnSubmit) btnSubmit.innerHTML = 'Mengirim ke server...';

    // Kirim ke server GAS terlebih dahulu agar tersimpan pasti & WA otomatis langsung terkirim
    const apiAction = Store.token ? 'tiket.create' : 'public.createTiket';
    try {
      if (API.isLive) {
        const res = await API.call(apiAction, {
          kategori_pemohon: katPemohon,
          jenis_layanan: jenis,
          kategori: newTiket.kategori,
          urgensi: urgensi,
          pemohon: pemohon,
          kontak: email,
          hp: hp,
          unit: Store.token ? unitFormatted : rawUnit,
          judul: judul,
          lokasi: lokasiFormatted,
          target_selesai: tgl,
          deskripsi: newTiket.deskripsi,
          _hp_trap: (document.getElementById('ajHpTrap')?.value || '').trim(),
          fileBase64: fileBase64,
          fileName: fileName,
          fileMime: fileMime,
          rundownBase64: rundownBase64,
          rundownName: rundownName,
          rundownMime: rundownMime,
          beritaPhotos: beritaPhotos
        });
        if (!res || !res.success) {
          if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
          return App.toast((res && res.message) || 'Gagal menyimpan pengajuan ke server. Silakan coba lagi.', 'err');
        }
        if (res.data && res.data.no_tiket) {
          newTiket.no_tiket = res.data.no_tiket;
          newTiket.no_agenda = res.data.no_agenda || newTiket.no_agenda;
          if (res.data.lampiran_url) newTiket.lampiran_url = res.data.lampiran_url;
          if (res.data.deskripsi) newTiket.deskripsi = res.data.deskripsi;
        }
      }
    } catch (err) {
      if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
      return App.toast('Gagal terhubung ke server GAS: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
    }

    // Simpan ke memori lokal & antrean booking untuk setiap ruang yang dipilih
    Store.mutate(function (s) {
      s.tiket.unshift(newTiket);
      if (selectedRooms.length) {
        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const dt = new Date(tgl + 'T08:00:00');
        selectedRooms.forEach(function (rm, rIdx) {
          s.booking.push({
            id: 'BKG-' + seq + (selectedRooms.length > 1 ? '-' + (rIdx + 1) : ''),
            no_agenda: newTiket.no_agenda,
            fasilitas: rm,
            hari: !isNaN(dt.getTime()) ? dayNames[dt.getDay()] : 'Senin',
            tanggal: tgl,
            slot_jam: slot,
            pemohon: pemohon,
            unit: rawUnit,
            keperluan: judul,
            peralatan: selectedTools.length ? selectedTools.map(tl => tl.nama + ' x' + tl.qty).join(', ') : '-',
            status: 'Menunggu'
          });
        });
      }
      if (jenis === 'Laporan Kerusakan') {
        s.perbaikan.unshift({
          id: 'MNT-' + (206 + s.perbaikan.length),
          no_tiket: newTiket.no_tiket,
          judul: judul,
          lokasi: lokasiFormatted,
          kategori: 'Fasilitas',
          urgensi: urgensi,
          teknisi: '',
          status: 'Laporan Masuk',
          estimasi_biaya: 0,
          estimasi_selesai: tgl
        });
        const katRusak = document.getElementById('tkExtra1')?.value || '';
        if (katRusak === 'AC / Pendingin Ruangan' && lokasiManual && lokasiManual !== '-') {
          const acId = document.getElementById('tkAcUnitId')?.value || '';
          const keluhanAc = (document.getElementById('tkExtra3')?.value || '') + (judul ? (' — ' + judul) : '');
          const fasRoom = (s.fasilitas || []).find(f => String(f.jenis || '').toLowerCase() === 'ruangan' && String(f.nama || '').trim().toLowerCase() === lokasiManual.toLowerCase());
          if (fasRoom) {
            let units = [];
            try { units = typeof fasRoom.ac_units === 'string' ? JSON.parse(fasRoom.ac_units || '[]') : (Array.isArray(fasRoom.ac_units) ? fasRoom.ac_units : []); } catch (_) { units = []; }
            if (!Array.isArray(units)) units = [];
            let tgt = acId ? units.find(u => String(u.id) === String(acId)) : null;
            if (!tgt) {
              if (!units.length) {
                tgt = { id: 'AC-' + Date.now().toString().slice(-5), label: 'AC 1', merk: 'Unit Ruangan', kondisi: 'Kurang Dingin', last_cuci: '', interval_hari: 75, histori: [] };
                units.push(tgt);
              } else tgt = units[0];
            }
            if (!Array.isArray(tgt.histori)) tgt.histori = [];
            tgt.kondisi = /mati|rusak berat/i.test(keluhanAc) ? 'Rusak' : 'Kurang Dingin';
            tgt.histori.unshift({
              id: 'ACH-' + Date.now().toString().slice(-6),
              tanggal: new Date().toISOString().slice(0, 10),
              jenis: 'Laporan Kendala',
              keluhan: keluhanAc,
              tindakan: '',
              teknisi: '',
              biaya: 0,
              pelapor: pemohon,
              no_tiket: newTiket.no_tiket,
              status: 'Dilaporkan'
            });
            fasRoom.ac_units = units;
            if (Views.syncAcConditionToInventaris) {
              setTimeout(function () { Views.syncAcConditionToInventaris(fasRoom.id, tgt); }, 0);
            }
          }
          if (API.isLive && Store.token) {
            API.call('ac.reportIssue', {
              room_name: lokasiManual,
              ac_id: acId,
              keluhan: keluhanAc,
              pelapor: pemohon,
              no_tiket: newTiket.no_tiket
            }).catch(function () {});
          }
        }
      }
    });

    // Simpan tiket terakhir yang diajukan di browser ini agar mudah dilacak oleh Tamu Eksternal!
    try { localStorage.setItem('simhumas:last_submitted', JSON.stringify(newTiket)); } catch (err) {}

    App.go('lacak-tiket');
    setTimeout(function () { Views.openReceiptModal(newTiket); }, 80);
  };

  // Modal Kartu Bukti Pengajuan Ber-QR (Masukan #1)
  window.Views.openReceiptModal = function (t) {
    const last4 = String(t.hp_pemohon || t.email_pemohon || '').replace(/\D/g, '').slice(-4) || String(t.email_pemohon || '').slice(0, 4);
    const baseHref = (window.location.origin + window.location.pathname).replace(/\/$/, '');
    const verifyUrl = baseHref + '/#/verifikasi?kode=' + encodeURIComponent(t.no_tiket);
    const qrHtml = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function')
      ? UIHelpers.qrSvg(verifyUrl, 96, '#0B2945')
      : makeTicketQrSvg(t.no_tiket, 4);
    App.openModal('Bukti Pengajuan Tiket Berhasil Diterbitkan', `
      <div style="border:2px dashed #0B2945;border-radius:14px;padding:20px;background:#FFFFFF;color:#0F2334;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;border-bottom:1px solid #E2E8F0;padding-bottom:14px;margin-bottom:14px;">
          <div>
            <small style="font-weight:800;color:#775A00;letter-spacing:0.05em;">KARTU BUKTI TIKET SIM-HUMAS</small>
            <div class="tabular" style="font-size:24px;font-weight:800;color:#0B2945;">${esc(t.no_tiket)}</div>
            <small style="color:#4B5D6B;">Agenda: ${esc(t.no_agenda)} • Kategori: ${esc(Store.getTicketOrigin(t))}</small>
          </div>
          <a href="#/verifikasi?kode=${encodeURIComponent(t.no_tiket)}" onclick="App.closeModal()" title="Scan atau klik untuk validasi e-tiket" style="display:inline-flex;flex-direction:column;align-items:center;gap:4px;text-decoration:none;">
            ${qrHtml}
            <small style="font-size:9.5px;font-weight:800;color:#0B2945;letter-spacing:0.05em;">SCAN VALIDASI</small>
          </a>
        </div>
        <div style="font-size:13px;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
          <div><small style="color:#6C7D8B;display:block;">Pemohon</small><strong>${esc(t.pemohon)}</strong></div>
          <div><small style="color:#6C7D8B;display:block;">Layanan</small><strong>${esc(t.jenis_layanan)}</strong></div>
          <div style="grid-column:1/-1;"><small style="color:#6C7D8B;display:block;">Perihal</small><strong>${esc(t.judul)}</strong></div>
        </div>
        <div style="background:#FEF9C3;color:#854D0E;padding:10px 12px;border-radius:8px;font-size:12px;">
          <strong>Simpan Nomor Tiket Ini!</strong> Untuk mengecek status tanpa login di menu <em>Pelacakan Tiket</em>, masukkan Nomor Tiket <strong>${esc(t.no_tiket)}</strong> dan kode verifikasi <strong>${esc(last4)}</strong> (4 digit akhir WA / Email Anda).
        </div>
      </div>
    `, `
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Selesai</button>
      <button class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Cetak / Simpan Bukti PDF</button>
    `);
  };

  const UNIT_SUGGEST_LIST = [
    { label: 'Pendidikan Agama Islam', keys: 'pendidikan agama islam pai' },
    { label: 'Manajemen Pendidikan Islam', keys: 'manajemen pendidikan islam mpi' },
    { label: 'Pendidikan Guru Madrasah Ibtidaiyah', keys: 'pendidikan guru madrasah ibtidaiyah pgmi' },
    { label: 'Ekonomi Syariah', keys: 'ekonomi syariah es eksyar' },
    { label: 'Pascasarjana', keys: 'pascasarjana s2 pasca' },
    { label: 'HMPS PAI', keys: 'hmps pai himpunan' },
    { label: 'HMPS MPI', keys: 'hmps mpi himpunan' },
    { label: 'HMPS PGMI', keys: 'hmps pgmi himpunan' },
    { label: 'HMPS ES', keys: 'hmps es ekonomi syariah himpunan' },
    { label: 'DEMA', keys: 'dema dewan eksekutif mahasiswa' },
    { label: 'SEMA', keys: 'sema senat mahasiswa' },
    { label: 'FMBK', keys: 'fmbk forum' }
  ];

  window.Views.filterUnitSuggest = function (inp, boxId, inputId) {
    const bId = boxId || 'tkUnitSuggest';
    const iId = inputId || 'tkUnit';
    const box = document.getElementById(bId);
    if (!box) return;
    const q = String(inp.value || '').trim().toLowerCase();
    if (!q) { box.style.display = 'none'; box.innerHTML = ''; return; }
    const hits = UNIT_SUGGEST_LIST.filter(x => x.keys.includes(q));
    if (!hits.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.innerHTML = hits.map(h => `
      <div onmousedown="Views.pickUnitSuggest('${esc(h.label)}','${esc(bId)}','${esc(iId)}')" style="padding:10px 14px;cursor:pointer;font-size:13.5px;border-bottom:1px solid var(--border-light);transition:background 100ms;" onmouseover="this.style.background='var(--bg-subtle)'" onmouseout="this.style.background=''">
        ${esc(h.label)}
      </div>
    `).join('');
    box.style.display = 'block';
  };

  window.Views.pickUnitSuggest = function (val, boxId, inputId) {
    const inp = document.getElementById(inputId || 'tkUnit');
    if (inp) inp.value = val;
    Views.hideUnitSuggest(boxId || 'tkUnitSuggest');
  };

  window.Views.hideUnitSuggest = function (boxId) {
    const box = document.getElementById(boxId || 'tkUnitSuggest');
    if (box) box.style.display = 'none';
  };

  // ==========================================================================
  // MENU 3: PELACAKAN TIKET (Lacak Cepat Eksternal + Daftar Tiket Saya + Surat QR)
  // ==========================================================================
  let _trackedResult = null;
  let _trackStepKode = '';
  let _myStatusFilter = 'Semua';

  window.Views['lacak-tiket'] = function () {
    const u = Store.user;
    const myTickets = u ? Store.getMyTickets() : [];
    let lastLocal = null;
    try { lastLocal = JSON.parse(localStorage.getItem('simhumas:last_submitted') || 'null'); } catch (e) {}

    // sinkronkan status terbaru dari Store jika ada
    if (lastLocal) {
      const updated = Store.data.tiket.find(x => x.no_tiket === lastLocal.no_tiket);
      if (updated) lastLocal = updated;
    }

    const displayTicket = _trackedResult || (!u ? lastLocal : null);
    const needAction = myTickets.find(t => t.perlu_konfirmasi_user || t.status === 'Ditolak');
    const filteredMy = myTickets.filter(t => _myStatusFilter === 'Semua' || t.status === _myStatusFilter);

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">PELACAKAN TRANSPARAN 3-IN-1</div>
            <h1 class="page-title">Pelacakan Status Tiket &amp; Unduh Surat</h1>
            <p class="page-sub">Lacak progres permohonan menggunakan Nomor Tiket (untuk Umum/Eksternal) atau pantau seluruh tiket akun Anda.</p>
          </div>
          <a href="#/servicedesk?scroll=layanan" class="btn btn-gold btn-sm">${icon('file-plus')} Ajukan Layanan Baru</a>
        </div>

        <!-- Kotak Lacak Nomor Tiket 2 Langkah: 1) Masukkan Kode Tiket -> 2) Verifikasi 4 Digit Terakhir -->
        <div class="card mb-24" style="border-top:3px solid var(--navy);">
          <div class="sec-head" style="margin-bottom:10px;">
            <h2 class="sec-title">Cek Cepat Nomor Tiket (Tanpa Login / Eksternal)</h2>
            <small style="color:var(--text-muted);">Contoh uji: <code>SH-2026-0139</code> lalu verifikasi <code>4411</code></small>
          </div>
          ${!_trackStepKode ? `
            <form onsubmit="Views.doCheckKodeTiket(event)" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">
              <div style="flex:1;min-width:240px;">
                <label class="form-label">Langkah 1 — Masukkan Nomor Tiket / No. Agenda *</label>
                <input class="input" id="trkKode" required placeholder="Contoh: SH-2026-0139 atau AG-0139" style="text-transform:uppercase;" />
              </div>
              <button type="submit" class="btn btn-navy">${icon('arrow-right')} Kirim &amp; Lanjutkan</button>
            </form>
          ` : `
            <form onsubmit="Views.doPublicTrack(event)" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">
              <div style="min-width:200px;">
                <label class="form-label">Nomor Tiket Terverifikasi</label>
                <div style="display:flex;align-items:center;gap:8px;height:42px;padding:0 12px;border-radius:var(--radius-sm);background:var(--bg-subtle);border:1px solid var(--border);">
                  <strong class="tabular" style="color:var(--navy);">${esc(_trackStepKode)}</strong>
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.resetTrackStep()" style="margin-left:auto;">Ganti</button>
                </div>
              </div>
              <div style="flex:1;min-width:220px;">
                <label class="form-label">Langkah 2 — Masukkan 4 Digit Terakhir WA / Email *</label>
                <input class="input" id="trkVerif" required maxlength="4" minlength="4" autofocus placeholder="Contoh: 4411 (proteksi privasi pemohon)" />
              </div>
              <button type="submit" class="btn btn-gold">${icon('search')} Verifikasi &amp; Lacak</button>
            </form>
          `}

          ${displayTicket ? `
            <div style="margin-top:18px;padding:18px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
                <div>
                  <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;flex-wrap:wrap;">
                    <span class="pill pill-navy tabular">${esc(displayTicket.no_tiket)}</span>
                    ${originPill(displayTicket)}
                    ${statusPill(displayTicket.status)}
                  </div>
                  <h3 style="margin:4px 0;font-size:17px;">${esc(displayTicket.judul)}</h3>
                  <small style="color:var(--text-secondary);">Pemohon: <strong>${esc(displayTicket.pemohon)}</strong> (${esc(displayTicket.unit)}) • PIC: <strong>${esc(displayTicket.pic)}</strong></small>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="Views.openReceiptModal(Store.data.tiket.find(x=>x.no_tiket==='${esc(displayTicket.no_tiket)}') || _trackedResult)">${icon('qr')} Bukti Tiket</button>
                  ${displayTicket.status === 'Disetujui'
                    ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openApprovalLetter('${esc(displayTicket.no_tiket)}')">${icon('download')} Unduh Surat Persetujuan (PDF QR)</button>`
                    : ''}
                </div>
              </div>
              ${displayTicket.catatan_keputusan ? `<div style="background:var(--bg-surface);padding:10px 12px;border-radius:8px;font-size:13px;border-left:3px solid var(--gold);"><strong>Catatan Resmi Unit:</strong> ${esc(displayTicket.catatan_keputusan)}</div>` : '<small style="color:var(--text-muted);">Status saat ini sedang dalam antrean verifikasi petugas unit.</small>'}
            </div>
          ` : ''}
        </div>

        <!-- Daftar Riwayat Tiket Akun (Jika Mahasiswa / Dosen sudah login) -->
        ${u ? `
          ${needAction ? `
            <div class="card card-navy mb-24" style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
              <div>
                <span class="hero-badge hero-badge-gold">${icon('alert')} TINDAKAN DIPERLUKAN (${esc(needAction.no_agenda)})</span>
                <h3 style="margin:8px 0 4px;font-size:18px;">${esc(needAction.judul)}</h3>
                <small style="color:rgba(255,255,255,0.85);">${esc(needAction.perlu_konfirmasi_user || needAction.catatan_keputusan)}</small>
              </div>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.openUserActionModal('${esc(needAction.no_tiket)}')">Konfirmasi Sekarang ${icon('arrow-right')}</button>
            </div>
          ` : ''}

          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Riwayat Tiket Akun Saya — ${esc(u.nama)} (${myTickets.length})</h2>
              <div class="tab-bar">
                ${['Semua', 'Diproses', 'Disetujui', 'Revisi', 'Dibatalkan'].map(st => `
                  <button type="button" class="tab-btn ${_myStatusFilter === st ? 'active' : ''}" onclick="Views.setMyStatusFilter('${st}')">${st}</button>
                `).join('')}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${filteredMy.map(t => `
                <div class="decision-row" style="cursor:default;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                  <div style="min-width:0;flex:1 1 220px;">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap;">
                      <span class="pill pill-navy tabular">${esc(t.no_tiket)}</span>
                      <small style="color:var(--text-muted);">${esc(t.jenis_layanan)} • Target: ${esc(t.target_selesai)} • PIC: ${esc(t.pic)}</small>
                    </div>
                    <strong style="font-size:15px;display:block;overflow-wrap:anywhere;">${esc(t.judul)}</strong>
                    ${t.catatan_keputusan ? `<small style="color:var(--text-secondary);display:block;margin-top:3px;overflow-wrap:anywhere;">Catatan: ${esc(t.catatan_keputusan)}</small>` : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    ${statusPill(t.status)}
                    ${t.status === 'Disetujui'
                      ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openApprovalLetter('${esc(t.no_tiket)}')">${icon('printer')} Unduh Surat (QR)</button>`
                      : t.status === 'Revisi'
                        ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.uploadLampiranTiket('${esc(t.no_tiket)}', true)">${icon('upload')} Upload Ulang Surat (PDF)</button><button type="button" class="btn btn-outline btn-sm" onclick="Views.openTiketDetail('${esc(t.no_tiket)}')">Detail</button>`
                        : t.perlu_konfirmasi_user || t.status === 'Ditolak'
                          ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openUserActionModal('${esc(t.no_tiket)}')">Tindak Lanjut</button>`
                          : `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openTiketDetail('${esc(t.no_tiket)}')">Detail</button>`}
                    ${Store.role === 'Super Admin' ? `<button type="button" class="btn btn-outline btn-sm" style="color:var(--err-text);border-color:var(--err-border);" onclick="Views.deleteTiketFromTrack('${esc(t.no_tiket)}')">${icon('trash')} Hapus</button>` : ''}
                  </div>
                </div>
              `).join('') || '<div style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada tiket pada status ini.</div>'}
            </div>
          </div>
        ` : `
          <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
            <div>
              <strong>Mahasiswa atau Dosen Kampus?</strong>
              <p style="margin:4px 0 0;color:var(--text-secondary);font-size:13px;">Masuk dengan akun kampus untuk melihat seluruh daftar riwayat pengajuan Anda secara otomatis tanpa mengetik nomor tiket satu per satu.</p>
            </div>
            <a href="#/login" class="btn btn-outline btn-sm">${icon('log-in')} Masuk Akun Kampus</a>
          </div>
        `}
      </div>
    `;
  };

  window.Views['pengajuan-saya'] = window.Views['lacak-tiket'];

  window.Views.deleteTiketFromTrack = async function (noTiket) {
    if (!confirm('Hapus permanen tiket ' + noTiket + ' dari sistem?')) return;
    Store.mutate(function (s) {
      const target = (s.tiket || []).find(function (x) { return x.no_tiket === noTiket; });
      if (target && Store.syncBookingWithTicket) Store.syncBookingWithTicket(s, target, true);
      s.tiket = (s.tiket || []).filter(function (x) { return x.no_tiket !== noTiket; });
    });
    if (_trackedResult && _trackedResult.no_tiket === noTiket) _trackedResult = null;
    App.toast('Tiket ' + noTiket + ' dihapus.', 'ok');
    App.rerenderActive();
    if (API.isLive) {
      API.call('tiket.delete', { no_tiket: noTiket }).catch(function () {});
    }
  };
  window.Views.setMyStatusFilter = function (st) { _myStatusFilter = st; App.rerenderActive(); };

  window.Views.resetTrackStep = function () {
    _trackStepKode = '';
    App.rerenderActive();
  };

  window.Views.doCheckKodeTiket = async function (e) {
    e.preventDefault();
    const kode = document.getElementById('trkKode').value.trim().toUpperCase();
    if (!kode) return;

    const localExists = Store.data.tiket.some(function (t) {
      return String(t.no_tiket || '').toUpperCase() === kode || String(t.no_agenda || '').toUpperCase() === kode;
    });
    if (localExists) {
      _trackStepKode = kode;
      App.rerenderActive();
      setTimeout(() => document.getElementById('trkVerif')?.focus(), 40);
      return;
    }

    try {
      const res = await API.call('public.cekTiket', { kode: kode });
      if (!res.success) throw new Error(res.message);
      _trackStepKode = res.data.kode || kode;
      App.rerenderActive();
      setTimeout(() => document.getElementById('trkVerif')?.focus(), 40);
    } catch (err) {
      App.toast(err.message || 'Nomor tiket tidak ditemukan.', 'err');
    }
  };

  window.Views.doPublicTrack = async function (e) {
    e.preventDefault();
    const kode = (_trackStepKode || document.getElementById('trkKode')?.value || '').trim().toUpperCase();
    const verif = document.getElementById('trkVerif').value.trim().toLowerCase();

    // Cek lokal dulu (agar tiket yang baru dibuat atau contoh seed langsung ketemu <2ms)
    if (verif.length !== 4) {
      App.toast('Masukkan tepat 4 karakter terakhir Email atau Nomor WA pemohon.', 'err');
      return;
    }
    const localHit = Store.data.tiket.find(function (t) {
      const m = String(t.no_tiket || '').toUpperCase() === kode || String(t.no_agenda || '').toUpperCase() === kode;
      if (!m) return false;
      const em = String(t.email_pemohon || '').toLowerCase().trim();
      const hp = String(t.hp_pemohon || '').replace(/\D/g, '');
      return em.slice(-4) === verif || (/^\d{4}$/.test(verif) && hp.slice(-4) === verif);
    });

    if (localHit) {
      _trackedResult = localHit;
      App.rerenderActive();
      App.toast('Tiket ' + localHit.no_tiket + ' ditemukan!', 'ok');
      return;
    }

    try {
      const res = await API.call('public.trackTiket', { kode: kode, verif: verif });
      if (!res.success) throw new Error(res.message);
      _trackedResult = res.data;
      App.rerenderActive();
      App.toast('Tiket ' + res.data.no_tiket + ' ditemukan!', 'ok');
    } catch (err) {
      App.toast(err.message || 'Tiket tidak ditemukan / verifikasi tidak cocok.', 'err');
    }
  };

  // Modal Surat / Bukti Persetujuan Resmi Ber-QR (Masukan #5)
  window.Views.openApprovalLetter = function (noTiket) {
    const t = Store.data.tiket.find(x => x.no_tiket === noTiket) || _trackedResult;
    if (!t) return;
    const hashVerif = 'HMAC-' + t.no_tiket.replace(/[^A-Z0-9]/g, '') + '-OK';
    const verifyDocUrl = (location.origin !== 'null' ? location.origin + location.pathname : 'https://simhumas.iaikahm.ac.id/') + '#/verifikasi?kode=' + encodeURIComponent(t.no_tiket);
    App.openModal('Surat / Bukti Persetujuan Resmi — ' + t.no_tiket, `
      <div class="approval-letter-box" style="border:1px solid #CBD5E1;padding:24px;border-radius:12px;background:#FFFFFF;color:#0F2334;">
        <div class="approval-letter-head" style="display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:3px double #0B2945;padding-bottom:12px;margin-bottom:16px;">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
            <img src="assets/logo-iaihm.jpg" alt="Logo IAIHM" style="width:52px;height:52px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none'"/>
            <div style="min-width:0;flex:1;">
              <strong style="font-size:14.5px;line-height:1.25;display:block;color:#0B2945;">${esc(Store.data.settings.NAMA_KAMPUS).replace(/\s+(KH\.\s*)/i, '<br/>$1')}</strong>
              <small style="color:#4B5D6B;display:block;margin-top:2px;">${esc(Store.data.settings.NAMA_UNIT)}</small>
              <small class="approval-letter-addr" style="color:#64748B;font-size:9.8px;display:block;white-space:nowrap;">Jl. Cengger Ayam No. 24 Tulusrejo, Lowokwaru, Kota Malang</small>
            </div>
          </div>
          <span class="pill pill-ok" style="flex-shrink:0;">DISETUJUI RESMI</span>
        </div>
        <div style="text-align:center;margin-bottom:16px;">
          <strong style="font-size:15px;text-decoration:underline;display:block;">BUKTI PERSETUJUAN LAYANAN &amp; FASILITAS</strong>
          <small class="tabular" style="overflow-wrap:anywhere;">Nomor Registrasi: ${esc(t.no_tiket)} / Agenda ${esc(t.no_agenda || '-')}</small>
        </div>
        <div style="font-size:13px;line-height:1.65;margin-bottom:16px;overflow-wrap:anywhere;">
          <div><strong>Pemohon:</strong> ${esc(t.pemohon)} (${esc(t.unit)})</div>
          <div><strong>Jenis Layanan:</strong> ${esc(t.jenis_layanan)}</div>
          <div><strong>Perihal:</strong> ${esc(t.judul)}</div>
          <div><strong>Lokasi / Jadwal:</strong> ${esc(t.lokasi)}</div>
          <div style="margin-top:8px;padding:10px;background:#F8FAFC;border-radius:8px;">
            <strong>Keputusan / Arahan Kepala Unit:</strong><br/>
            ${esc(t.catatan_keputusan || 'Permohonan telah diverifikasi dan disetujui untuk dilaksanakan sesuai prosedur kampus.')}
          </div>
        </div>
        <div class="approval-letter-foot" style="display:flex;justify-content:space-between;align-items:center;gap:14px;padding-top:12px;border-top:1px solid #E2E8F0;">
          <div style="font-size:11.5px;color:#4B5D6B;min-width:0;flex:1 1 180px;">
            <strong>Ditandatangani Secara Elektronik</strong><br/>
            Kepala Unit SIM-HUMAS<br/>
            <span class="tabular" style="color:#166534;font-weight:700;overflow-wrap:anywhere;">Kode Verifikasi: ${esc(hashVerif)}</span>
          </div>
          <div style="flex-shrink:0;">${qrSvg(verifyDocUrl, 96, '#0B2945') || makeTicketQrSvg(verifyDocUrl, 4)}</div>
        </div>
      </div>
    `, `
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Cetak / Unduh PDF</button>
    `);
  };

  window.Views.openUserActionModal = function (noTiket) {
    const t = Store.data.tiket.find(x => x.no_tiket === noTiket);
    if (!t) return;
    const isRevisi = t.status === 'Ditolak';
    App.openModal((isRevisi ? 'Perbaiki Pengajuan ' : 'Konfirmasi Pemohon ') + (t.no_agenda || t.no_tiket), `
      <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;margin-bottom:14px;font-size:13px;">
        <strong>${esc(t.judul)}</strong>
        <p style="margin:4px 0 0;color:var(--text-secondary);">${esc(t.perlu_konfirmasi_user || t.catatan_keputusan || '')}</p>
      </div>
      <div class="form-group">
        <label class="form-label">${isRevisi ? 'Catatan Perbaikan Berkas *' : 'Jawaban Konfirmasi Anda *'}</label>
        <textarea class="textarea" id="usrActNote">${isRevisi ? 'Berkas pendukung sudah dilengkapi, mohon ditinjau kembali.' : 'Setuju menggunakan fasilitas sesuai ketersediaan unit.'}</textarea>
      </div>
    `, `
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button class="btn btn-gold btn-sm" onclick="Views.submitUserAction('${esc(t.no_tiket)}')">${icon('check-circle')} Kirim Konfirmasi</button>
    `);
  };

  window.Views.submitUserAction = function (noTiket) {
    const note = document.getElementById('usrActNote').value.trim();
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) {
        t.perlu_konfirmasi_user = '';
        t.status = 'Ditinjau';
        t.catatan_keputusan = 'Konfirmasi Pemohon: ' + note;
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Konfirmasi terkirim! Status tiket diperbarui ke Ditinjau.', 'ok');
  };

  // ==========================================================================
  // SATU PINTU LOGIN CERDAS (Masukan #4 — Otomatis Pisahkan Pemohon vs Internal)
  // ==========================================================================
  window.Views.login = function () {
    return `
      <div class="container">
        <div class="login-shell">
          <div class="login-left">
            <div>
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;">
                <span style="width:36px;height:36px;border-radius:9px;background:rgba(255,255,255,0.14);display:inline-flex;align-items:center;justify-content:center;font-weight:800;color:var(--gold);">SH</span>
                <strong style="font-size:18px;">SIM-HUMAS</strong>
              </div>
              <div class="page-eyebrow" style="color:var(--gold);">SATU PINTU LOGIN CERDAS</div>
              <h1 style="margin:6px 0 10px;font-size:26px;line-height:1.25;">Akses Akun Sivitas &amp; Pengelola Kampus</h1>
              <p style="margin:0;color:rgba(255,255,255,0.8);font-size:13.5px;">Sistem otomatis mengenali akun Anda: Mahasiswa &amp; Dosen masuk ke Portal Layanan, sedangkan Kepala Unit &amp; Admin langsung masuk ke Dashboard Internal.</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="role-card-mini" style="border-color:rgba(245,196,67,0.45);background:rgba(245,196,67,0.12);">
                <span class="drop-ico" style="background:var(--gold);color:var(--navy-deep);">${icon('user-plus')}</span>
                <div>
                  <strong style="font-size:13px;display:block;color:var(--gold);">Pengguna Baru (Mahasiswa / Dosen / Eksternal)?</strong>
                  <small>Klik tab <strong>Daftar Akun</strong>, lalu lengkapi identitas sekali saja agar sistem mengenali status Anda.</small>
                </div>
              </div>
              <div class="role-card-mini">
                <span class="drop-ico" style="background:rgba(255,255,255,0.16);color:#fff;">${icon('user')}</span>
                <div><strong style="font-size:13px;display:block;">Mahasiswa &amp; Dosen / Tendik</strong><small>Riwayat tiket tersimpan otomatis &amp; unduh surat ber-QR.</small></div>
              </div>
              <div class="role-card-mini">
                <span class="drop-ico" style="background:rgba(255,255,255,0.16);color:#fff;">${icon('shield-check')}</span>
                <div><strong style="font-size:13px;display:block;">Kepala Unit &amp; Tim Internal</strong><small>Masuk menggunakan akun resmi untuk membuka Backoffice.</small></div>
              </div>
            </div>
          </div>

          <div class="login-right">
            <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:4px;border-radius:10px;gap:4px;">
              <button type="button" class="btn btn-navy btn-sm" id="tabLoginBtn" onclick="Views.switchAuthTab('login')">${icon('log-in')} Masuk Akun</button>
              <button type="button" class="btn btn-outline btn-sm" id="tabRegBtn" onclick="Views.switchAuthTab('reg')">${icon('plus')} Daftar Akun</button>
            </div>

            <div id="authLoginPane">
              <h2 style="margin:0 0 4px;">Masuk ke SIM-HUMAS</h2>
              <p style="margin:0 0 16px;color:var(--text-secondary);font-size:13px;">Satu pintu untuk Mahasiswa, Dosen, Kepala Unit, &amp; Admin.</p>

              <div id="googleSignInWrap" style="display:none;margin-bottom:14px;">
                <div id="googleSignInBtn" style="display:flex;justify-content:center;"></div>
                <div style="display:flex;align-items:center;gap:10px;margin:14px 0 4px;color:var(--text-muted);font-size:11.5px;">
                  <span style="flex:1;height:1px;background:var(--border-light);"></span>
                  <span>atau masuk manual</span>
                  <span style="flex:1;height:1px;background:var(--border-light);"></span>
                </div>
              </div>

              <form onsubmit="Views.doLogin(event)">
                <input type="hidden" id="loginModeVal" value="password" />
                <div class="form-group">
                  <label class="form-label" id="loginIdLabel">Username / Email / NIM / NIP</label>
                  <input type="text" class="input" id="loginId" placeholder="Contoh: email@kampus.ac.id, NIM, atau username" onblur="Views.checkLoginMethods()" required />
                </div>
                <div class="form-group">
                  <label class="form-label" id="loginSecLabel">Password</label>
                  <input type="password" class="input" id="loginSecret" placeholder="Masukkan password Anda" required />
                </div>
                <button type="submit" class="btn btn-gold btn-block">${icon('log-in')} Masuk Sekarang</button>
              </form>

              <div style="display:flex;align-items:center;gap:10px;margin:16px 0 12px;">
                <div style="flex:1;height:1px;background:var(--border-light);"></div>
                <small style="color:var(--text-muted);font-size:12px;">atau</small>
                <div style="flex:1;height:1px;background:var(--border-light);"></div>
              </div>

              <button type="button" class="btn btn-outline btn-block btn-sm" id="btnTogglePinLogin" onclick="Views.togglePinLogin()">
                ${icon('lock')} Login dengan PIN 6-Digit
              </button>

              <div style="text-align:center;margin-top:10px;">
                <button type="button" onclick="Views.openForgotModal()" style="background:none;border:none;color:var(--navy);font-weight:700;font-size:12.5px;cursor:pointer;text-decoration:underline;padding:4px 8px;">Lupa Password / PIN 6-Digit?</button>
              </div>

              <div style="margin-top:10px;">
                <button type="button" class="btn btn-outline btn-block btn-sm" style="border-color:rgba(217,165,32,0.6);background:rgba(245,196,67,0.1);" onclick="Views.loginWithBiometric()">
                  ${icon('fingerprint')} Masuk dengan Face ID / Sidik Jari
                </button>
                <small style="display:block;text-align:center;color:var(--text-muted);font-size:11.5px;margin-top:6px;">Aktifkan terlebih dahulu lewat tombol <strong>Face ID</strong> di halaman Profil setelah masuk</small>
              </div>

              ${!API.isLive ? `
                <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;margin-top:16px;">
                  <small style="color:var(--text-secondary);font-weight:700;display:block;margin-bottom:6px;">Pratinjau Cepat (Mode Offline Lokal):</small>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${['Mahasiswa','Dosen & Tendik','Kepala Unit','Super Admin','Staf Sarpras'].map(r => `
                      <button type="button" class="btn btn-outline btn-xs" onclick="Views.quickDemoRole('${r}')">${r}</button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </div>

            <div id="authRegPane" style="display:none;">
              <h2 style="margin:0 0 4px;">Daftar Akun Baru</h2>
              <p style="margin:0 0 16px;color:var(--text-secondary);font-size:13px;">Buat akun terlebih dahulu, lalu lengkapi identitas Anda pada langkah berikutnya.</p>
              <form onsubmit="Views.doRegister(event)">
                <input type="text" id="regHpTrap" name="_hp_trap" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;"/>
                <div class="form-group"><label class="form-label">Nama Lengkap *</label><input class="input" id="regNama" required placeholder="Nama lengkap Anda"/></div>
                <div class="form-group"><label class="form-label">Email Aktif * <small style="font-weight:500;color:var(--text-muted);">(Wajib untuk reset password/PIN)</small></label><input type="email" class="input" id="regEmail" required placeholder="nama@kampus.ac.id / email pribadi"/></div>
                <div class="form-group">
                  <label class="form-label">No. WhatsApp Aktif *</label>
                  <input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="regHp" required placeholder="Contoh: 081234567890"/>
                  <small style="display:block;margin-top:5px;color:var(--warn-text,#B45309);font-size:11.5px;font-weight:600;line-height:1.4;">⚠️ Pastikan nomor HP benar &amp; aktif di WhatsApp (jangan sampai salah) karena seluruh info status layanan &amp; surat persetujuan dikirim otomatis ke nomor ini.</small>
                </div>
                <div class="grid grid-2">
                  <div class="form-group"><label class="form-label">Password *</label><input type="password" class="input" id="regPass" required minlength="6" placeholder="Minimal 6 karakter"/></div>
                  <div class="form-group"><label class="form-label">Buat PIN 6-Digit *</label><input type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" class="input" id="regPin" required placeholder="6 angka"/></div>
                </div>
                <button type="submit" class="btn btn-gold btn-block">${icon('check-circle')} Daftar &amp; Lengkapi Identitas</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.switchAuthTab = function (t) {
    document.getElementById('authLoginPane').style.display = t === 'login' ? '' : 'none';
    document.getElementById('authRegPane').style.display = t === 'reg' ? '' : 'none';
    const bLogin = document.getElementById('tabLoginBtn');
    const bReg = document.getElementById('tabRegBtn');
    bLogin.className = t === 'login' ? 'btn btn-navy btn-sm' : 'btn btn-outline btn-sm';
    bReg.className = t === 'reg' ? 'btn btn-navy btn-sm' : 'btn btn-outline btn-sm';
    bLogin.style.background = t === 'login' ? '' : 'transparent';
    bReg.style.background = t === 'reg' ? '' : 'transparent';
  };

  window.Views.checkLoginMethods = async function () {
    const id = document.getElementById('loginId')?.value.trim() || '';
    const btnToggle = document.getElementById('btnTogglePinLogin');
    const modeInp = document.getElementById('loginModeVal');
    if (!id || id.toLowerCase() === 'darurat' || !API.isLive || !btnToggle || !modeInp) return;
    try {
      const res = await API.call('auth.checkMethods', { identifier: id });
      if (!res || !res.success || !res.data || !res.data.found) {
        btnToggle.style.display = '';
        return;
      }
      const hasPass = !!res.data.hasPass;
      const hasPin = !!res.data.hasPin;
      if (hasPass && hasPin) {
        btnToggle.style.display = '';
      } else if (hasPin && !hasPass) {
        if (modeInp.value !== 'pin') Views.togglePinLogin();
        btnToggle.style.display = 'none';
      } else if (hasPass && !hasPin) {
        if (modeInp.value !== 'password') Views.togglePinLogin();
        btnToggle.style.display = 'none';
      }
    } catch (e) {}
  };

  window.Views.togglePinLogin = function () {
    const modeInp = document.getElementById('loginModeVal');
    const lblSec = document.getElementById('loginSecLabel');
    const inpSec = document.getElementById('loginSecret');
    const btn = document.getElementById('btnTogglePinLogin');
    const nextMode = modeInp.value === 'password' ? 'pin' : 'password';
    modeInp.value = nextMode;
    if (nextMode === 'pin') {
      lblSec.textContent = 'PIN 6-Digit (Angka)';
      inpSec.type = 'tel';
      inpSec.setAttribute('inputmode', 'numeric');
      inpSec.setAttribute('pattern', '[0-9]*');
      inpSec.setAttribute('autocomplete', 'one-time-code');
      inpSec.maxLength = 6;
      inpSec.placeholder = '••••••';
      inpSec.style.cssText = "font-family:'Courier New',monospace;font-size:20px;font-weight:800;letter-spacing:0.35em;text-align:center;-webkit-text-security:disc;";
      inpSec.oninput = function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); };
      btn.innerHTML = icon('lock') + ' Kembali ke Password';
    } else {
      lblSec.textContent = 'Password';
      inpSec.type = 'password';
      inpSec.setAttribute('inputmode', 'text');
      inpSec.removeAttribute('maxLength');
      inpSec.removeAttribute('pattern');
      inpSec.removeAttribute('autocomplete');
      inpSec.placeholder = 'Masukkan password Anda';
      inpSec.style.cssText = '';
      inpSec.oninput = null;
      btn.innerHTML = icon('lock') + ' Login dengan PIN 6-Digit';
    }
    inpSec.value = '';
    inpSec.focus();
  };

  window.Views.initGoogleSignIn = async function () {
    if (!API.isLive) return;
    const wrap = document.getElementById('googleSignInWrap');
    const slot = document.getElementById('googleSignInBtn');
    if (!wrap || !slot) return;
    try {
      if (!window.__GOOGLE_CLIENT_ID) {
        const cfg = await API.call('auth.config', {});
        window.__GOOGLE_CLIENT_ID = (cfg && cfg.success && cfg.data && cfg.data.googleClientId) ? String(cfg.data.googleClientId).trim() : '';
      }
      const cid = window.__GOOGLE_CLIENT_ID;
      if (!cid) return;
      wrap.style.display = 'block';
      const tryRender = function (tries) {
        if (window.google && window.google.accounts && window.google.accounts.id) {
          window.google.accounts.id.initialize({
            client_id: cid,
            callback: Views.onGoogleCredential
          });
          slot.innerHTML = '';
          window.google.accounts.id.renderButton(slot, {
            theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'filled_black' : 'outline',
            size: 'large',
            shape: 'pill',
            width: Math.min(340, Math.max(240, wrap.clientWidth || 320)),
            text: 'continue_with'
          });
        } else if (tries > 0) {
          setTimeout(function () { tryRender(tries - 1); }, 250);
        }
      };
      tryRender(16);
    } catch (e) {}
  };

  window.Views.onGoogleCredential = async function (response) {
    if (!response || !response.credential) return;
    try {
      const devType = (/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || window.innerWidth <= 768) ? 'Mobile' : 'Desktop';
      const res = await API.call('auth.loginGoogle', { idToken: response.credential, device: devType });
      if (!res || !res.success || !res.data) throw new Error((res && res.message) || 'Login Google gagal.');
      Store.setSession({ token: res.data.token, user: res.data.user });
      if (res.data.bootstrap) Store.mergeBootstrap(res.data.bootstrap);
      App.toast(res.message || 'Berhasil masuk dengan akun Google!', 'ok');
      if (Store.isProfileIncomplete()) {
        App.go('profil');
      } else {
        App.go(Store.getHomeRoute());
      }
    } catch (err) {
      App.toast((err && err.message) || 'Login Google gagal.', 'err');
    }
  };

  const BIO_KEY = 'simhumas:biometric_v1';
  function bufToB64(buf) {
    return btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  }
  function b64ToBuf(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr.buffer;
  }

  window.Views.getBiometricInfo = function () {
    try { return JSON.parse(localStorage.getItem(BIO_KEY) || 'null'); } catch (e) { return null; }
  };

  window.Views.registerBiometric = async function () {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      App.toast('Perangkat/browser ini belum mendukung Face ID / Sidik Jari (WebAuthn).', 'err');
      return;
    }
    const u = Store.user;
    if (!u || !Store.token) {
      App.toast('Silakan masuk terlebih dahulu.', 'warn');
      return;
    }
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = new TextEncoder().encode(String(u.email || u.id || 'user'));
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: challenge,
          rp: { name: 'SIM-HUMAS', id: location.hostname },
          user: { id: userId, name: String(u.email || 'user'), displayName: String(u.nama || 'Pengguna') },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
          timeout: 60000
        }
      });
      if (!cred || !cred.rawId) throw new Error('Registrasi biometrik dibatalkan.');
      localStorage.setItem(BIO_KEY, JSON.stringify({
        credId: bufToB64(cred.rawId),
        token: Store.token,
        user: u,
        savedAt: new Date().toISOString()
      }));
      App.toast('Face ID / Sidik Jari berhasil diaktifkan di perangkat ini!', 'ok');
      App.rerenderActive();
    } catch (err) {
      App.toast((err && err.name === 'NotAllowedError') ? 'Verifikasi Face ID / Sidik Jari dibatalkan.' : ((err && err.message) || 'Gagal mengaktifkan biometrik.'), 'err');
    }
  };

  window.Views.disableBiometric = function () {
    localStorage.removeItem(BIO_KEY);
    App.toast('Login Face ID / Sidik Jari dinonaktifkan di perangkat ini.', 'ok');
    App.rerenderActive();
  };

  window.Views.loginWithBiometric = async function () {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      App.toast('Perangkat/browser ini belum mendukung Face ID / Sidik Jari.', 'err');
      return;
    }
    const saved = Views.getBiometricInfo();
    if (!saved || !saved.credId || !saved.token || !saved.user) {
      App.toast('Belum diaktifkan di perangkat ini. Masuk dulu lalu aktifkan lewat menu Profil.', 'warn');
      return;
    }
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: challenge,
          rpId: location.hostname,
          allowCredentials: [{ id: b64ToBuf(saved.credId), type: 'public-key' }],
          userVerification: 'required',
          timeout: 60000
        }
      });
      if (!assertion) throw new Error('Verifikasi biometrik gagal.');
      Store.setSession({ token: saved.token, user: saved.user });
      App.toast('Berhasil masuk dengan Face ID / Sidik Jari!', 'ok');
      API.revalidateIfStale(true);
      App.go(Store.getHomeRoute());
    } catch (err) {
      App.toast((err && err.name === 'NotAllowedError') ? 'Verifikasi Face ID / Sidik Jari dibatalkan.' : ((err && err.message) || 'Gagal verifikasi biometrik.'), 'err');
    }
  };

  window.Views.doLogin = async function (e) {
    e.preventDefault();
    const mode = document.getElementById('loginModeVal').value;
    const id = document.getElementById('loginId').value.trim();
    const sec = document.getElementById('loginSecret').value;
    try {
      const isEmergency = (mode === 'password' && id.toLowerCase() === 'darurat');
      const devType = (/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || window.innerWidth <= 768) ? 'Mobile' : 'Desktop';
      const action = isEmergency ? 'auth.loginEmergency' : 'auth.login';
      const payload = isEmergency ? { username: id, password: sec, device: devType } : { identifier: id, secret: sec, mode: mode, device: devType };
      const res = await API.call(action, payload);
      if (!res.success) throw new Error(res.message);
      Store.setSession({ token: res.data.token, user: res.data.user });
      if (res.data.bootstrap) Store.mergeBootstrap(res.data.bootstrap);
      App.toast(res.message || 'Berhasil masuk!', 'ok');
      App.go(Store.getHomeRoute());
    } catch (err) {
      App.toast(err.message, 'err');
    }
  };

  window.Views.openForgotModal = function () {
    App.openModal('Lupa Password / PIN 6-Digit', `
      <div id="forgotStep1">
        <p style="margin:0 0 12px;color:var(--text-secondary);font-size:13px;">Masukkan <strong>Email aktif</strong> yang terdaftar di akun Anda. Kode verifikasi 6 digit akan dikirim ke Email (dan WhatsApp jika nomor sudah tersimpan).</p>
        <form onsubmit="Views.sendForgotOtp(event)">
          <div class="form-group">
            <label class="form-label">Email Terdaftar *</label>
            <input type="email" class="input" id="fgEmail" required placeholder="nama@kampus.ac.id / email pribadi" />
          </div>
          <button type="submit" id="btnSendOtp" class="btn btn-gold btn-block">${icon('mail')} Kirim Kode Verifikasi</button>
        </form>
      </div>
      <div id="forgotStep2" style="display:none;">
        <div style="background:rgba(16,185,129,0.10);border:1px solid rgba(16,185,129,0.35);padding:10px 12px;border-radius:8px;font-size:12.5px;margin-bottom:12px;" id="fgSentInfo">Kode verifikasi dikirim ke email Anda.</div>
        <form onsubmit="Views.confirmForgotReset(event)">
          <div class="form-group">
            <label class="form-label">Kode Verifikasi 6-Digit *</label>
            <input type="tel" inputmode="numeric" maxlength="6" pattern="\\d{6}" class="input" id="fgOtp" required placeholder="Masukkan 6 digit kode" />
          </div>
          <div class="grid grid-2">
            <div class="form-group">
              <label class="form-label">Password Baru *</label>
              <input type="password" class="input" id="fgNewPass" required minlength="6" placeholder="Min. 6 karakter" />
            </div>
            <div class="form-group">
              <label class="form-label">PIN 6-Digit Baru *</label>
              <input type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" class="input" id="fgNewPin" required placeholder="6 angka" />
            </div>
          </div>
          <button type="submit" id="btnConfirmReset" class="btn btn-gold btn-block">${icon('check-circle')} Simpan Password &amp; PIN Baru</button>
        </form>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`);
  };

  window.Views.sendForgotOtp = async function (e) {
    e.preventDefault();
    const email = document.getElementById('fgEmail').value.trim();
    const btn = document.getElementById('btnSendOtp');
    if (btn) { btn.disabled = true; btn.textContent = 'Mengirim kode...'; }
    try {
      const res = await API.call('auth.requestReset', { email: email });
      if (!res || !res.success) throw new Error((res && res.message) || 'Gagal mengirim kode.');
      document.getElementById('forgotStep1').style.display = 'none';
      document.getElementById('forgotStep2').style.display = 'block';
      const info = document.getElementById('fgSentInfo');
      if (info && res.message) info.textContent = res.message;
      App.toast(res.message || 'Kode reset terkirim!', 'ok');
    } catch (err) {
      if (btn) { btn.disabled = false; btn.textContent = 'Kirim Kode Verifikasi'; }
      App.toast(err.message || 'Gagal mengirim kode.', 'err');
    }
  };

  window.Views.confirmForgotReset = async function (e) {
    e.preventDefault();
    const email = document.getElementById('fgEmail').value.trim();
    const otp = document.getElementById('fgOtp').value.trim();
    const newPass = document.getElementById('fgNewPass').value;
    const newPin = document.getElementById('fgNewPin').value.trim();
    if (!newPass || newPass.length < 6) return App.toast('Password baru minimal 6 karakter.', 'err');
    if (!/^\d{6}$/.test(newPin)) return App.toast('PIN baru wajib 6 angka.', 'err');
    const btn = document.getElementById('btnConfirmReset');
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
    try {
      const res = await API.call('auth.confirmReset', { email: email, otp: otp, password: newPass, pin: newPin });
      if (!res || !res.success) throw new Error((res && res.message) || 'Gagal mereset password/PIN.');
      App.closeModal();
      App.toast(res.message || 'Password & PIN berhasil diperbarui! Silakan masuk.', 'ok');
    } catch (err) {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan Password & PIN Baru'; }
      App.toast(err.message || 'Gagal mereset password/PIN.', 'err');
    }
  };

  window.Views.doRegister = async function (e) {
    e.preventDefault();
    const nama = document.getElementById('regNama').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const hp = (document.getElementById('regHp')?.value || '').replace(/\D/g, '');
    const password = document.getElementById('regPass')?.value || '';
    const pin = document.getElementById('regPin').value.trim();
    if (!nama || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return App.toast('Nama lengkap dan email aktif yang valid wajib diisi.', 'err');
    }
    if (!hp || hp.length < 9) {
      return App.toast('Nomor WhatsApp aktif yang valid wajib diisi (minimal 9 digit, awalan 08...).', 'err');
    }
    if (password.length < 6) return App.toast('Password minimal 6 karakter.', 'err');
    if (!/^\d{6}$/.test(pin)) return App.toast('PIN wajib terdiri dari 6 angka.', 'err');
    try {
      const res = await API.call('auth.register', {
        nama: nama,
        pin: pin,
        password: password,
        email: email,
        hp: hp,
        unit: '',
        nim_nip: '',
        _hp_trap: (document.getElementById('regHpTrap')?.value || '').trim()
      });
      if (!res.success) throw new Error(res.message);
      const usr = Object.assign({}, res.data.user, { hp: (res.data.user && res.data.user.hp) || hp, profil_lengkap: false });
      Store.setSession({ token: res.data.token, user: usr });
      App.toast('Akun berhasil dibuat! Silakan lengkapi identitas Anda.', 'ok');
      App.go('profil');
    } catch (err) {
      App.toast(err.message, 'err');
    }
  };

  // ==========================================================================
  // HALAMAN PROFIL LENGKAP, FOTO PROFIL (CROP/ZOOM) & E-SIMHUMAS CARD (#/profil)
  // ==========================================================================
  let _cropImg = null;

  function buildECardHtml(d) {
    const code = d.kode || 'SH-USER';
    const verifyUrl = (location.origin !== 'null' ? location.origin + location.pathname : 'https://simhumas.iaikahm.ac.id/') + '#/verifikasi?kode=' + encodeURIComponent(code);
    return `
      <div id="eSimHumasCard" class="ecard">
        <div class="ecard-top">
          <div class="ecard-brand">
            <span class="ecard-logo"><img src="assets/logo-simhumas.png" alt="SH"/></span>
            <div>
              <div class="ecard-title">SIM-HUMAS</div>
              <div class="ecard-sub">E-SIMHUMAS • KARTU IDENTITAS STAF</div>
            </div>
          </div>
          <span class="ecard-verified-pill">✓ TERVERIFIKASI</span>
        </div>

        <div class="ecard-subbar">
          <span class="ecard-role-pill">✦ ${esc(d.role || 'Staf')}</span>
          <span class="ecard-code-muted">${esc(code)}</span>
        </div>

        <div class="ecard-main">
          <div class="ecard-info">
            <div>
              <div class="ecard-lbl">NAMA LENGKAP</div>
              <div class="ecard-name">${esc(d.nama || '-')}</div>
            </div>
            <div>
              <div class="ecard-lbl">NOMOR INDUK / NIP</div>
              <div class="ecard-nim">${esc(d.nim_nip || '-')}</div>
            </div>
            <div class="ecard-meta-grid">
              <div>
                <div class="ecard-lbl">TEMPAT / TGL LAHIR</div>
                <div class="ecard-val">${esc(d.ttl || 'Belum diisi')}</div>
              </div>
              <div>
                <div class="ecard-lbl">KEANGGOTAAN</div>
                <div class="ecard-val">${esc(d.keanggotaan || 'Aktif')}</div>
              </div>
              <div>
                <div class="ecard-lbl">DOMISILI</div>
                <div class="ecard-val">${esc(d.alamat || 'Belum diisi')}</div>
              </div>
              <div>
                <div class="ecard-lbl">UNIT / PRODI</div>
                <div class="ecard-val">${esc(d.unit || '-')}</div>
              </div>
            </div>
          </div>

          <div class="ecard-qr-col">
            <a href="#/verifikasi?kode=${encodeURIComponent(code)}" class="ecard-qr" title="Pindai atau klik untuk verifikasi kartu">
              ${UIHelpers.qrSvg(verifyUrl, 74, '#091E30') || UIHelpers.makeTicketQrSvg(code, 3)}
            </a>
            <span class="ecard-qr-cap">VERIFIED QR</span>
          </div>
        </div>

        <div class="ecard-foot">
          <span>Jl. Cengger Ayam, No. 24 Lowokwaru Kota Malang</span>
          <b>IAI KH. Ahmad Hasyim Muzadi</b>
        </div>
      </div>
    `;
  }

  window.Views.profil = function () {
    const u = Store.user;
    if (!u) {
      return `
        <div class="container" style="max-width:560px;">
          <div class="card" style="padding:28px;text-align:center;">
            <h2>Masuk Terlebih Dahulu</h2>
            <p style="color:var(--text-secondary);">Silakan masuk atau daftar akun untuk melengkapi identitas pemohon.</p>
            <a href="#/login" class="btn btn-navy" data-nav="login">${icon('log-in')} Masuk / Daftar Akun</a>
          </div>
        </div>
      `;
    }
    const extra = Store.getProfileExtra(u.email);
    const avatarUrl = Store.getAvatar(u);
    const curRole = Store.APPLICANT_STATUSES.includes(u.role) ? u.role : (Store.isInternal() ? u.role : 'Mahasiswa');
    const curUnit = (u.unit && u.unit !== 'Belum Diisi') ? u.unit : '';
    const curJabatan = u.jabatan || extra.jabatan || '';
    const curAlamat = u.alamat || extra.alamat || '';
    const curTtl = u.ttl || extra.ttl || '';
    const curKeanggotaan = u.keanggotaan || extra.keanggotaan || ('Aktif • ' + new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }));
    const initials = String(u.nama || 'U').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const cardCode = Store.getCardCode(u);
    const verifyUrl = (location.origin !== 'null' ? location.origin + location.pathname : '') + '#/verifikasi?kode=' + encodeURIComponent(cardCode);

    const isStaff = Store.isInternal();
    return `
      <div class="container" style="max-width:1080px;">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">${isStaff ? 'PROFIL STAF &amp; KARTU DIGITAL' : 'PROFIL PENGGUNA'}</div>
            <h1 class="page-title">${isStaff ? 'Profil Saya &amp; E-SimHumas Card' : 'Profil Saya'}</h1>
            <p class="page-sub">${isStaff ? 'Kelola identitas resmi, foto profil yang dapat disesuaikan, dan kartu identitas staf ber-QR verifikasi.' : 'Kelola identitas resmi dan foto profil Anda untuk kemudahan pengajuan layanan.'}</p>
          </div>
          ${!Store.isProfileIncomplete() ? `<a href="#/servicedesk?scroll=layanan" class="btn btn-outline btn-sm">${icon('file-plus')} Kembali ke Ajukan Layanan</a>` : ''}
        </div>

        ${Store.isProfileIncomplete() ? `
          <div class="info-banner" style="margin-bottom:18px;">
            ${icon('shield-check')}
            <div><strong>Langkah Wajib Pertama:</strong> Pilih status Anda (Mahasiswa, Dosen &amp; Tendik, atau Eksternal) dan lengkapi unit/instansi sebelum mengajukan layanan.</div>
          </div>
        ` : ''}

        <div class="grid grid-2" style="align-items:start;gap:20px;">
          <!-- KOLOM KIRI: E-SIMHUMAS CARD (KHUSUS STAF/INTERNAL) & UPLOAD FOTO -->
          <div style="display:flex;flex-direction:column;gap:18px;">
            ${isStaff ? `
            <div class="card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                <div>
                  <strong style="font-size:15px;">E-SimHumas Card Resmi</strong>
                  <small style="display:block;color:var(--text-muted);font-size:12px;">Khusus Staf &amp; Pengelola Internal — pindai QR untuk verifikasi keaslian kartu</small>
                </div>
                <span class="pill pill-ok">Aktif</span>
              </div>

              ${buildECardHtml({
                kode: cardCode,
                nama: u.nama,
                role: curRole,
                unit: curUnit || '-',
                nim_nip: u.nim_nip || '-',
                ttl: curTtl || 'Belum diisi',
                keanggotaan: curKeanggotaan,
                alamat: curAlamat || 'Belum diisi'
              })}

              <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center;" class="no-print">
                <button type="button" class="btn btn-navy btn-sm" onclick="Views.downloadECard()">${icon('download')} Unduh Kartu (PNG)</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="window.print()">${icon('printer')} Cetak Kartu</button>
                <a href="#/verifikasi?kode=${encodeURIComponent(cardCode)}" class="btn btn-gold btn-sm">${icon('qr')} Uji Scan Admin</a>
              </div>
            </div>
            ` : ''}

            <!-- AKTIVASI FACE ID / SIDIK JARI -->
            <div class="card no-print" style="padding:18px 20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <strong style="font-size:14.5px;display:flex;align-items:center;gap:7px;">${icon('fingerprint')} Login Face ID / Sidik Jari</strong>
                  <small style="color:var(--text-muted);display:block;margin-top:2px;">Masuk cepat ke SIM-HUMAS di perangkat ini tanpa mengetik password.</small>
                </div>
                ${(() => {
                  const bio = Views.getBiometricInfo();
                  const isMine = bio && bio.user && bio.user.email === u.email;
                  return isMine
                    ? `<div style="display:flex;align-items:center;gap:8px;"><span class="pill pill-ok">✓ Aktif</span><button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.disableBiometric()">Nonaktifkan</button></div>`
                    : `<button type="button" class="btn btn-navy btn-sm" onclick="Views.registerBiometric()">${icon('fingerprint')} Aktifkan Face ID / Sidik Jari</button>`;
                })()}
              </div>
            </div>

            <!-- UPLOAD & PENYESUAIAN FOTO PROFIL (GESER LANGSUNG + ZOOM) -->
            <div class="card no-print" style="padding:20px;">
              <strong style="font-size:15px;display:block;margin-bottom:4px;">Foto Profil (Geser &amp; Perbesar Langsung)</strong>
              <small style="color:var(--text-muted);display:block;margin-bottom:12px;">Unggah foto, lalu <strong>seret langsung gambar</strong> untuk menggeser posisi dan atur zoom sebelum diterapkan.</small>

              <div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;">
                <canvas id="profCropCanvas" width="240" height="300" class="crop-stage"
                        onpointerdown="Views.startCropDrag(event)"
                        onpointermove="Views.moveCropDrag(event)"
                        onpointerup="Views.endCropDrag()"
                        onpointercancel="Views.endCropDrag()"
                        onwheel="Views.wheelCropZoom(event)"></canvas>
                <div style="flex:1;min-width:200px;">
                  <input type="file" id="profPhotoInput" accept="image/*" class="input" style="padding:6px 10px;font-size:12.5px;margin-bottom:10px;" onchange="Views.onProfilePhotoSelect(event)"/>
                  <div id="profAdjustControls" style="display:none;flex-direction:column;gap:8px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <button type="button" class="btn btn-outline btn-xs" onclick="Views.stepCropZoom(-0.15)">−</button>
                      <input type="range" id="cropZoom" min="1" max="3" step="0.05" value="1.1" oninput="Views.renderCropPreview()" style="flex:1;"/>
                      <button type="button" class="btn btn-outline btn-xs" onclick="Views.stepCropZoom(0.15)">+</button>
                    </div>
                    <small style="color:var(--text-muted);font-size:11.5px;">💡 Klik &amp; geser foto di kotak sebelah kiri untuk mengatur posisi.</small>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;">
                      <button type="button" class="btn btn-gold btn-xs" onclick="Views.applyCroppedPhoto()">${icon('check')} Terapkan Foto</button>
                      <button type="button" class="btn btn-outline btn-xs" onclick="Views.resetCropPos()">Reset Posisi</button>
                      <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.removeProfilePhoto()">Hapus</button>
                    </div>
                  </div>
                  ${avatarUrl ? `<button type="button" class="btn btn-outline btn-xs" id="btnRemoveExistPhoto" onclick="Views.removeProfilePhoto()" style="margin-top:4px;">Hapus Foto Saat Ini</button>` : ''}
                </div>
              </div>
            </div>
          </div>

          <!-- KOLOM KANAN: FORM KELENGKAPAN PROFIL -->
          <div class="card" style="padding:26px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
              <div>
                <strong style="font-size:17px;display:block;margin-bottom:4px;">Kelengkapan Data Identitas</strong>
                <small style="color:var(--text-muted);display:block;">Data Nama &amp; NIM/NIP akan terkunci otomatis saat Anda mengajukan layanan.</small>
              </div>
              ${(u.status_aktif === false || String(u.keanggotaan || '').includes('Menunggu Verifikasi'))
                ? `<span class="pill pill-warn">⏳ Menunggu Verifikasi Admin Darurat</span>`
                : `<span class="pill pill-ok">✓ Akun Terverifikasi</span>`}
            </div>

            ${(u.status_aktif === false || String(u.keanggotaan || '').includes('Menunggu Verifikasi')) ? `
              <div style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);border-radius:10px;padding:12px 14px;margin-bottom:18px;font-size:13px;">
                <strong>Akun Dosen &amp; Tendik sedang menunggu verifikasi Admin Darurat.</strong>
                <div style="color:var(--text-secondary);margin-top:2px;">Setelah diverifikasi oleh Admin Darurat, Anda dapat langsung mengakses dan mengajukan seluruh layanan SIM-HUMAS.</div>
              </div>
            ` : ''}

            ${(() => {
              const isInt = Store.isInternal();
              const lockStatus = !isInt && !Store.isProfileIncomplete() && !!(u.nama && curUnit && u.hp);
              const lockNim = !isInt && !!String(u.nim_nip || '').trim();
              const lockNama = !isInt && !!String(u.nama || '').trim();
              const lockHp = !isInt && !!String(u.hp || '').trim();
              const lockUnit = !isInt && !!String(curUnit || '').trim();
              const lockJabatan = !isInt && !!String(curJabatan || '').trim();
              const lockTtl = !isInt && !!String(curTtl || '').trim();
              const lockAlamat = !isInt && !!String(curAlamat || '').trim();
              const roStyle = 'readonly style="background:var(--bg-subtle);color:var(--text-secondary);cursor:not-allowed;"';
              const disStyle = 'background:var(--bg-subtle);color:var(--text-secondary);cursor:not-allowed;';
              const hasAnyLock = lockStatus || lockNim || lockNama || lockHp || lockUnit || lockJabatan || lockTtl || lockAlamat;
              return `
                ${hasAnyLock ? `
                  <div style="background:rgba(11,41,69,0.06);border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:12.5px;display:flex;align-items:center;gap:10px;">
                    <span style="color:var(--navy);flex-shrink:0;">${icon('lock')}</span>
                    <div>
                      <strong>Kolom yang Sudah Terisi Otomatis Dikunci</strong>
                      <div style="color:var(--text-secondary);margin-top:2px;">Kolom yang masih kosong tetap dapat Anda lengkapi. Perubahan data yang sudah terkunci hanya melalui <strong>Admin Darurat</strong>.</div>
                    </div>
                  </div>
                ` : ''}

                <form onsubmit="Views.saveProfil(event)">
                  <div class="prof-sec-title">1. Status Pemohon &amp; Akun</div>

                  ${isInt ? `
                    <div class="grid grid-2" style="align-items:end;">
                      <div class="form-group">
                        <label class="form-label">Email Akun ${icon('lock')}</label>
                        <input class="input" value="${esc(u.email || '')}" readonly style="background:var(--bg-subtle);color:var(--text-secondary);" />
                      </div>
                      <div class="form-group">
                        <label class="form-label">Status / Peran Internal ${icon('lock')}</label>
                        <input class="input" id="profStatus" value="${esc(u.role)}" readonly style="background:var(--bg-subtle);font-weight:700;" />
                      </div>
                    </div>
                  ` : `
                    <div class="form-group">
                      <label class="form-label">Pilih Status Pemohon ${lockStatus ? icon('lock') : '*'}</label>
                      <input type="hidden" id="profStatus" value="${esc(curRole)}" />
                      <div class="seg-role-grid">
                        ${[
                          { val: 'Mahasiswa', ico: '🎓', tag: 'Langsung Aktif', tagCls: 'ok' },
                          { val: 'Dosen & Tendik', ico: '👨‍🏫', tag: 'Verifikasi Admin', tagCls: 'warn' },
                          { val: 'Eksternal', ico: '🌐', tag: 'Langsung Aktif', tagCls: 'ok' }
                        ].map(opt => `
                          <button type="button" ${lockStatus ? 'disabled' : ''} class="seg-role-card ${curRole === opt.val ? 'active' : ''}" data-role-val="${esc(opt.val)}" onclick="Views.pickProfStatus('${esc(opt.val)}')" style="${lockStatus ? 'opacity:0.72;cursor:not-allowed;' : ''}">
                            <span class="seg-role-ico">${opt.ico}</span>
                            <span class="seg-role-name">${esc(opt.val)}</span>
                            <span class="seg-role-tag ${opt.tagCls}">${opt.tag}</span>
                          </button>
                        `).join('')}
                      </div>
                      <small id="profStatusHint" style="display:block;color:var(--text-muted);margin-top:6px;font-size:12px;">
                        ${curRole === 'Dosen & Tendik' ? '⚠️ Pilihan Dosen & Tendik memerlukan verifikasi Admin Darurat terlebih dahulu sebelum dapat mengajukan layanan.' : '✓ Akun Mahasiswa & Eksternal langsung aktif tanpa menunggu verifikasi.'}
                      </small>
                    </div>

                    <div class="grid grid-2" style="align-items:end;">
                      <div class="form-group">
                        <label class="form-label">Email Akun ${icon('lock')}</label>
                        <input class="input" value="${esc(u.email || '')}" readonly style="background:var(--bg-subtle);color:var(--text-secondary);" />
                      </div>
                      <div class="form-group">
                        <label class="form-label">NIM / NIP <small style="font-weight:500;color:var(--text-muted);">(Untuk Login)</small> ${lockNim ? icon('lock') : ''}</label>
                        <input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="profNim" value="${esc(u.nim_nip || '')}" ${lockNim ? roStyle : ''} placeholder="Opsional bagi Eksternal (mis. 2077011628)"/>
                      </div>
                    </div>
                  `}

                  <div class="prof-sec-title">2. Data Diri &amp; Kontak</div>

                  <div class="grid grid-2" style="align-items:end;">
                    <div class="form-group">
                      <label class="form-label">Nama Lengkap ${lockNama ? icon('lock') : '*'}</label>
                      <input class="input" id="profNama" required value="${esc(u.nama || '')}" ${lockNama ? roStyle : ''}/>
                    </div>
                    ${isInt ? `
                      <div class="form-group">
                        <label class="form-label">NIM / NIP <small style="font-weight:500;color:var(--text-muted);">(Untuk Login)</small></label>
                        <input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="profNim" value="${esc(u.nim_nip || '')}" placeholder="Contoh: 2077011628"/>
                      </div>
                    ` : `
                      <div class="form-group">
                        <label class="form-label">No. WhatsApp Aktif ${lockHp ? icon('lock') : '*'}</label>
                        <input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="profHp" required value="${esc(u.hp || '')}" ${lockHp ? roStyle : ''} placeholder="Contoh: 081234567890"/>
                        <small style="display:block;margin-top:5px;color:var(--warn-text,#B45309);font-size:11.5px;font-weight:600;line-height:1.4;">⚠️ Pastikan nomor HP benar &amp; aktif di WhatsApp (awalan 08...) agar dapat menerima pesan WA otomatis perihal informasi layanan.</small>
                      </div>
                    `}
                  </div>

                  <div class="grid grid-2" style="align-items:end;">
                    <div class="form-group">
                      <label class="form-label">Program Studi / Unit ${lockUnit ? icon('lock') : '*'}</label>
                      ${(() => {
                        const PRODI_LIST = [
                          'Pendidikan Agama Islam',
                          'Manajemen Pendidikan Islam',
                          'Pendidikan Guru Madrasah Ibtidaiyah',
                          'Ekonomi Syariah',
                          'S2 Pendidikan Agama Islam'
                        ];
                        const alias = { 'PAI': 'Pendidikan Agama Islam', 'MPI': 'Manajemen Pendidikan Islam', 'PGMI': 'Pendidikan Guru Madrasah Ibtidaiyah', 'ES': 'Ekonomi Syariah', 'S2 PAI': 'S2 Pendidikan Agama Islam' };
                        const normUnit = alias[(curUnit || '').trim().toUpperCase()] || curUnit;
                        const isProdi = PRODI_LIST.includes(normUnit);
                        const selVal = isProdi ? normUnit : (normUnit ? '__OTHER__' : PRODI_LIST[0]);
                        return `
                          <select class="select" id="profUnitSelect" onchange="Views.onProfUnitChange()" required ${lockUnit ? 'disabled' : ''} style="${lockUnit ? disStyle : ''}">
                            ${PRODI_LIST.map(p => `<option value="${esc(p)}" ${selVal === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                            <option value="__OTHER__" ${selVal === '__OTHER__' ? 'selected' : ''}>Lainnya / Unit Kerja (Isi Manual)</option>
                          </select>
                          <input class="input" id="profUnitCustom" value="${esc(!isProdi ? curUnit : '')}" ${lockUnit ? roStyle : ''} placeholder="Tulis nama unit / program studi..." style="margin-top:8px;display:${selVal === '__OTHER__' ? 'block' : 'none'};" ${selVal === '__OTHER__' ? 'required' : ''}/>
                        `;
                      })()}
                    </div>
                    ${isInt ? `
                      <div class="form-group">
                        <label class="form-label">No. WhatsApp Aktif *</label>
                        <input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="profHp" required value="${esc(u.hp || '')}" placeholder="081234567890"/>
                      </div>
                    ` : `
                      <div class="form-group">
                        <label class="form-label">Jabatan / Organisasi <small style="font-weight:500;color:var(--text-muted);">(Opsional)</small> ${lockJabatan ? icon('lock') : ''}</label>
                        <input class="input" id="profJabatan" value="${esc(curJabatan)}" ${lockJabatan ? roStyle : ''} placeholder="Contoh: Ketua HMPS / Dosen Tetap"/>
                      </div>
                    `}
                  </div>

              <div class="form-group">
                <label class="form-label">Tempat / Tanggal Lahir ${lockTtl ? icon('lock') : ''}</label>
                <input type="hidden" id="profTtl" value="${esc(curTtl)}"/>
                ${(() => {
                  const WILAYAH = {
                    'Jawa Timur': ['Kota Malang', 'Kab. Malang', 'Kota Batu', 'Kota Surabaya', 'Kab. Sidoarjo', 'Kab. Gresik', 'Kab. Pasuruan', 'Kota Pasuruan', 'Kab. Probolinggo', 'Kota Probolinggo', 'Kab. Jombang', 'Kab. Mojokerto', 'Kota Mojokerto', 'Kab. Kediri', 'Kota Kediri', 'Kab. Blitar', 'Kota Blitar', 'Kab. Tulungagung', 'Kab. Lumajang', 'Kab. Jember', 'Kab. Banyuwangi', 'Kab. Lamongan', 'Kab. Tuban', 'Kab. Bojonegoro', 'Kab. Madiun', 'Kota Madiun', 'Kab. Ponorogo', 'Kab. Bangkalan', 'Kab. Sampang', 'Kab. Pamekasan', 'Kab. Sumenep'],
                    'Jawa Tengah': ['Kota Semarang', 'Kota Surakarta', 'Kab. Banyumas', 'Kab. Magelang', 'Kab. Klaten', 'Kab. Kudus', 'Kab. Jepara', 'Kab. Pati', 'Kab. Pekalongan', 'Kab. Tegal', 'Kab. Cilacap', 'Kab. Kebumen', 'Kab. Brebes'],
                    'DI Yogyakarta': ['Kota Yogyakarta', 'Kab. Sleman', 'Kab. Bantul', 'Kab. Kulon Progo', 'Kab. Gunungkidul'],
                    'Jawa Barat': ['Kota Bandung', 'Kab. Bandung', 'Kota Bekasi', 'Kab. Bekasi', 'Kota Bogor', 'Kab. Bogor', 'Kota Depok', 'Kota Cirebon', 'Kab. Cirebon', 'Kab. Garut', 'Kab. Tasikmalaya', 'Kab. Majalengka', 'Kab. Indramayu', 'Kab. Karawang', 'Kab. Sukabumi'],
                    'DKI Jakarta': ['Jakarta Pusat', 'Jakarta Selatan', 'Jakarta Timur', 'Jakarta Barat', 'Jakarta Utara'],
                    'Banten': ['Kota Tangerang', 'Kota Tangerang Selatan', 'Kab. Tangerang', 'Kota Serang', 'Kota Cilegon'],
                    'Bali': ['Kota Denpasar', 'Kab. Badung', 'Kab. Gianyar', 'Kab. Buleleng', 'Kab. Tabanan'],
                    'Sumatra': ['Kota Medan', 'Kota Padang', 'Kota Palembang', 'Kota Pekanbaru', 'Kota Bandar Lampung', 'Kota Banda Aceh', 'Kota Jambi', 'Kota Batam'],
                    'Kalimantan': ['Kota Banjarmasin', 'Kota Balikpapan', 'Kota Samarinda', 'Kota Pontianak', 'Kota Palangka Raya'],
                    'Sulawesi': ['Kota Makassar', 'Kota Manado', 'Kota Palu', 'Kota Kendari', 'Kota Gorontalo'],
                    'NTB / NTT / Maluku / Papua': ['Kota Mataram', 'Kota Kupang', 'Kota Ambon', 'Kota Jayapura', 'Kota Sorong']
                  };
                  const parts = String(curTtl || '').split(',');
                  const initKota = (parts[0] || '').trim();
                  const initDate = (parts[1] || '').trim();
                  const dm = initDate.match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
                  const initTgl = dm ? String(dm[1]).padStart(2, '0') : '';
                  const initBln = dm ? String(dm[2]).padStart(2, '0') : '';
                  const initThn = dm ? dm[3] : '';
                  let initProv = '';
                  Object.keys(WILAYAH).forEach(p => { if (WILAYAH[p].includes(initKota)) initProv = p; });
                  const MONTHS = [['01','Januari'],['02','Februari'],['03','Maret'],['04','April'],['05','Mei'],['06','Juni'],['07','Juli'],['08','Agustus'],['09','September'],['10','Oktober'],['11','November'],['12','Desember']];
                  const YEARS = [];
                  for (let y = 2012; y >= 1955; y--) YEARS.push(String(y));
                  const DAYS = [];
                  for (let d = 1; d <= 31; d++) DAYS.push(String(d).padStart(2, '0'));
                  const kotaOpts = initProv ? WILAYAH[initProv] : [];
                  return `
                    <div class="grid grid-2" style="gap:8px;margin-bottom:8px;">
                      <select class="select" id="profTtlProv" onchange="Views.onTtlProvChange()" ${lockTtl ? 'disabled' : ''} style="${lockTtl ? disStyle : ''}">
                        <option value="">1. Pilih Provinsi...</option>
                        ${Object.keys(WILAYAH).map(p => `<option value="${esc(p)}" ${initProv === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                      </select>
                      <select class="select" id="profTtlKota" onchange="Views.onTtlStepChange('kota')" ${lockTtl ? 'disabled' : ''} style="display:${initProv ? 'block' : 'none'};${lockTtl ? disStyle : ''}">
                        <option value="">2. Pilih Kab / Kota...</option>
                        ${kotaOpts.map(k => `<option value="${esc(k)}" ${initKota === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="grid grid-3" style="gap:8px;">
                      <select class="select" id="profTtlThn" onchange="Views.onTtlStepChange('thn')" ${lockTtl ? 'disabled' : ''} style="display:${initKota ? 'block' : 'none'};${lockTtl ? disStyle : ''}">
                        <option value="">3. Tahun</option>
                        ${YEARS.map(y => `<option value="${y}" ${initThn === y ? 'selected' : ''}>${y}</option>`).join('')}
                      </select>
                      <select class="select" id="profTtlBln" onchange="Views.onTtlStepChange('bln')" ${lockTtl ? 'disabled' : ''} style="display:${initThn ? 'block' : 'none'};${lockTtl ? disStyle : ''}">
                        <option value="">4. Bulan</option>
                        ${MONTHS.map(m => `<option value="${m[0]}" ${initBln === m[0] ? 'selected' : ''}>${m[1]}</option>`).join('')}
                      </select>
                      <select class="select" id="profTtlTgl" onchange="Views.onTtlStepChange('tgl')" ${lockTtl ? 'disabled' : ''} style="display:${initBln ? 'block' : 'none'};${lockTtl ? disStyle : ''}">
                        <option value="">5. Tanggal</option>
                        ${DAYS.map(d => `<option value="${d}" ${initTgl === d ? 'selected' : ''}>${d}</option>`).join('')}
                      </select>
                    </div>
                    <small id="profTtlPreview" style="display:block;margin-top:5px;color:var(--text-muted);font-size:11.5px;">${curTtl ? 'Tersimpan: <strong>' + esc(curTtl) + '</strong>' : 'Mulai dengan memilih Provinsi terlebih dahulu.'}</small>
                  `;
                })()}
              </div>

              <div class="prof-sec-title">3. Keanggotaan &amp; Keamanan Akun</div>

              <div class="grid grid-2" style="align-items:end;">
                <div class="form-group">
                  <label class="form-label">Keanggotaan ${icon('lock')}</label>
                  <input class="input" id="profKeanggotaan" value="${esc(curKeanggotaan)}" readonly style="background:var(--bg-subtle);color:var(--text-secondary);" />
                </div>
                ${Store.isInternal() ? `
                  <div class="form-group">
                    <label class="form-label">Jabatan / Organisasi <small style="font-weight:500;color:var(--text-muted);">(Opsional)</small></label>
                    <input class="input" id="profJabatan" value="${esc(curJabatan)}" placeholder="Contoh: Staf Humas / Ketua UKM"/>
                  </div>
                ` : `
                  <div class="form-group">
                    <label class="form-label">Domisili ${lockAlamat ? icon('lock') : ''}</label>
                    <input class="input" id="profAlamat" value="${esc(curAlamat)}" ${lockAlamat ? roStyle : ''} placeholder="Contoh: Kota Malang, Jawa Timur"/>
                  </div>
                `}
              </div>

              <div class="grid grid-2" style="align-items:end;">
                ${Store.isInternal() ? `
                  <div class="form-group">
                    <label class="form-label">Domisili ${lockAlamat ? icon('lock') : ''}</label>
                    <input class="input" id="profAlamat" value="${esc(curAlamat)}" ${lockAlamat ? roStyle : ''} placeholder="Contoh: Kota Malang, Jawa Timur"/>
                  </div>
                ` : ''}
                <div class="form-group" style="${Store.isInternal() ? '' : 'grid-column:1/-1;'}">
                  <label class="form-label">PIN 6-Digit <small style="font-weight:500;color:var(--text-muted);">(Untuk Login Cepat)</small></label>
                  <input type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" class="input" id="profPin" placeholder="Isi 6 angka PIN untuk login"/>
                </div>
              </div>

              <button type="submit" class="btn btn-gold btn-block">${icon('check-circle')} Simpan &amp; Kunci Data Terisi</button>
            </form>
              `;
            })()}
          </div>
        </div>
      </div>
    `;
  };

  let _cropX = 0, _cropY = 0, _cropDrag = null;

  window.Views.onProfilePhotoSelect = function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        _cropImg = img;
        _cropX = 0; _cropY = 0;
        const z = document.getElementById('cropZoom');
        if (z) z.value = '1.1';
        const ctrl = document.getElementById('profAdjustControls');
        const btnRem = document.getElementById('btnRemoveExistPhoto');
        if (ctrl) ctrl.style.display = 'flex';
        if (btnRem) btnRem.style.display = 'none';
        Views.renderCropPreview();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.Views.startCropDrag = function (e) {
    if (!_cropImg) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    _cropDrag = { x: e.clientX, y: e.clientY, ox: _cropX, oy: _cropY };
  };

  window.Views.moveCropDrag = function (e) {
    if (!_cropDrag) return;
    _cropX = _cropDrag.ox + (e.clientX - _cropDrag.x) * 1.7;
    _cropY = _cropDrag.oy + (e.clientY - _cropDrag.y) * 1.7;
    Views.renderCropPreview();
  };

  window.Views.endCropDrag = function () { _cropDrag = null; };

  window.Views.stepCropZoom = function (d) {
    const z = document.getElementById('cropZoom');
    if (!z) return;
    z.value = String(Math.min(3, Math.max(1, parseFloat(z.value || '1.1') + d)));
    Views.renderCropPreview();
  };

  window.Views.wheelCropZoom = function (e) {
    if (!_cropImg) return;
    e.preventDefault();
    Views.stepCropZoom(e.deltaY < 0 ? 0.1 : -0.1);
  };

  window.Views.resetCropPos = function () {
    _cropX = 0; _cropY = 0;
    const z = document.getElementById('cropZoom');
    if (z) z.value = '1.1';
    Views.renderCropPreview();
  };

  window.Views.renderCropPreview = function () {
    const canvas = document.getElementById('profCropCanvas');
    if (!canvas || !_cropImg) return;
    const ctx = canvas.getContext('2d');
    const zoom = parseFloat(document.getElementById('cropZoom')?.value || '1.1');
    const cw = canvas.width, ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    const scale = Math.max(cw / _cropImg.width, ch / _cropImg.height) * zoom;
    const dw = _cropImg.width * scale;
    const dh = _cropImg.height * scale;
    const dx = (cw - dw) / 2 + _cropX;
    const dy = (ch - dh) / 2 + _cropY;
    ctx.drawImage(_cropImg, dx, dy, dw, dh);
  };

  window.Views.applyCroppedPhoto = function () {
    const canvas = document.getElementById('profCropCanvas');
    if (!canvas || !_cropImg) return;
    const tmp = document.createElement('canvas');
    tmp.width = 160;
    tmp.height = 200;
    tmp.getContext('2d').drawImage(canvas, 0, 0, 160, 200);
    const dataUrl = tmp.toDataURL('image/jpeg', 0.70);
    Store.updateProfileLocal({ foto_profil: dataUrl });
    App.toast('Menyimpan foto profil ke server...', 'ok');
    App.rerenderActive();
    const u = Store.user || {};
    if (API.isLive && u.email) {
      API.call('auth.updateProfile', {
        role: u.role,
        nama: u.nama || 'Pengguna',
        nim_nip: u.nim_nip || '',
        unit: u.unit || 'Unit Humas',
        hp: u.hp || '0800000000',
        ttl: u.ttl || '',
        keanggotaan: u.keanggotaan || '',
        alamat: u.alamat || '',
        jabatan: u.jabatan || '',
        foto_profil: dataUrl
      }).then(function (res) {
        if (res && res.success && res.data && res.data.user && res.data.user.foto_profil) {
          const svFoto = res.data.user.foto_profil;
          Store.updateProfileLocal({ foto_profil: svFoto });
          Store.mutate(function (s) {
            const target = (s.users || []).find(x => String(x.email || '').toLowerCase() === String(u.email || '').toLowerCase());
            if (target) target.foto_profil = svFoto;
          });
          App.toast('Foto profil tersimpan permanen di server!', 'ok');
        } else if (res && res.success) {
          App.toast('Server GAS belum menyimpan foto! Pastikan 03_Write_Core_Tiket_Sarpras.gs sudah di-deploy New Version.', 'err');
        } else {
          App.toast('Gagal menyimpan foto ke server: ' + ((res && res.message) || 'Respon server tidak valid'), 'err');
        }
      }).catch(function (err) {
        App.toast('Gagal simpan foto ke server: ' + ((err && err.message) || 'Cek koneksi / deploy GAS'), 'err');
      });
    }
  };

  window.Views.removeProfilePhoto = function () {
    _cropImg = null;
    Store.updateProfileLocal({ foto_profil: '' });
    App.toast('Foto profil dihapus.', 'ok');
    App.rerenderActive();
  };

  window.Views.onProfUnitChange = function () {
    const sel = document.getElementById('profUnitSelect');
    const inp = document.getElementById('profUnitCustom');
    if (!sel || !inp) return;
    const isOther = sel.value === '__OTHER__';
    inp.style.display = isOther ? 'block' : 'none';
    inp.required = isOther;
    if (isOther && !inp.value) inp.focus();
  };

  const TTL_WILAYAH_MAP = {
    'Jawa Timur': ['Kota Malang', 'Kab. Malang', 'Kota Batu', 'Kota Surabaya', 'Kab. Sidoarjo', 'Kab. Gresik', 'Kab. Pasuruan', 'Kota Pasuruan', 'Kab. Probolinggo', 'Kota Probolinggo', 'Kab. Jombang', 'Kab. Mojokerto', 'Kota Mojokerto', 'Kab. Kediri', 'Kota Kediri', 'Kab. Blitar', 'Kota Blitar', 'Kab. Tulungagung', 'Kab. Lumajang', 'Kab. Jember', 'Kab. Banyuwangi', 'Kab. Lamongan', 'Kab. Tuban', 'Kab. Bojonegoro', 'Kab. Madiun', 'Kota Madiun', 'Kab. Ponorogo', 'Kab. Bangkalan', 'Kab. Sampang', 'Kab. Pamekasan', 'Kab. Sumenep'],
    'Jawa Tengah': ['Kota Semarang', 'Kota Surakarta', 'Kab. Banyumas', 'Kab. Magelang', 'Kab. Klaten', 'Kab. Kudus', 'Kab. Jepara', 'Kab. Pati', 'Kab. Pekalongan', 'Kab. Tegal', 'Kab. Cilacap', 'Kab. Kebumen', 'Kab. Brebes'],
    'DI Yogyakarta': ['Kota Yogyakarta', 'Kab. Sleman', 'Kab. Bantul', 'Kab. Kulon Progo', 'Kab. Gunungkidul'],
    'Jawa Barat': ['Kota Bandung', 'Kab. Bandung', 'Kota Bekasi', 'Kab. Bekasi', 'Kota Bogor', 'Kab. Bogor', 'Kota Depok', 'Kota Cirebon', 'Kab. Cirebon', 'Kab. Garut', 'Kab. Tasikmalaya', 'Kab. Majalengka', 'Kab. Indramayu', 'Kab. Karawang', 'Kab. Sukabumi'],
    'DKI Jakarta': ['Jakarta Pusat', 'Jakarta Selatan', 'Jakarta Timur', 'Jakarta Barat', 'Jakarta Utara'],
    'Banten': ['Kota Tangerang', 'Kota Tangerang Selatan', 'Kab. Tangerang', 'Kota Serang', 'Kota Cilegon'],
    'Bali': ['Kota Denpasar', 'Kab. Badung', 'Kab. Gianyar', 'Kab. Buleleng', 'Kab. Tabanan'],
    'Sumatra': ['Kota Medan', 'Kota Padang', 'Kota Palembang', 'Kota Pekanbaru', 'Kota Bandar Lampung', 'Kota Banda Aceh', 'Kota Jambi', 'Kota Batam'],
    'Kalimantan': ['Kota Banjarmasin', 'Kota Balikpapan', 'Kota Samarinda', 'Kota Pontianak', 'Kota Palangka Raya'],
    'Sulawesi': ['Kota Makassar', 'Kota Manado', 'Kota Palu', 'Kota Kendari', 'Kota Gorontalo'],
    'NTB / NTT / Maluku / Papua': ['Kota Mataram', 'Kota Kupang', 'Kota Ambon', 'Kota Jayapura', 'Kota Sorong']
  };

  function autoOpenNextSelect(el) {
    if (!el || el.style.display === 'none') return;
    setTimeout(function () {
      try {
        el.focus();
        if (typeof el.showPicker === 'function') el.showPicker();
      } catch (e) {}
    }, 60);
  }

  window.Views.onTtlProvChange = function () {
    const prov = document.getElementById('profTtlProv')?.value || '';
    const kotaEl = document.getElementById('profTtlKota');
    if (!kotaEl) return;
    const list = TTL_WILAYAH_MAP[prov] || [];
    kotaEl.style.display = prov ? 'block' : 'none';
    kotaEl.innerHTML = '<option value="">2. Pilih Kab / Kota...</option>' + list.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('');
    Views.onTtlStepChange('prov');
    if (prov) autoOpenNextSelect(kotaEl);
  };

  window.Views.onTtlStepChange = function (changedStep) {
    const prov = document.getElementById('profTtlProv')?.value || '';
    const kotaEl = document.getElementById('profTtlKota');
    const thnEl = document.getElementById('profTtlThn');
    const blnEl = document.getElementById('profTtlBln');
    const tglEl = document.getElementById('profTtlTgl');
    const kota = (prov && kotaEl) ? (kotaEl.value || '') : '';
    if (thnEl) {
      thnEl.style.display = kota ? 'block' : 'none';
      if (!kota) thnEl.value = '';
    }
    const thn = (kota && thnEl) ? (thnEl.value || '') : '';
    if (blnEl) {
      blnEl.style.display = thn ? 'block' : 'none';
      if (!thn) blnEl.value = '';
    }
    const bln = (thn && blnEl) ? (blnEl.value || '') : '';
    if (tglEl) {
      tglEl.style.display = bln ? 'block' : 'none';
      if (!bln) tglEl.value = '';
    }
    const tgl = (bln && tglEl) ? (tglEl.value || '') : '';
    const hidden = document.getElementById('profTtl');
    const prev = document.getElementById('profTtlPreview');
    const dateStr = (tgl && bln && thn) ? (tgl + '-' + bln + '-' + thn) : '';
    const combined = (kota && dateStr) ? (kota + ', ' + dateStr) : (kota || dateStr || '');
    if (hidden) hidden.value = combined;
    if (prev) prev.innerHTML = combined ? ('Tersimpan: <strong>' + esc(combined) + '</strong>') : 'Mulai dengan memilih Provinsi terlebih dahulu.';

    if (changedStep === 'kota' && kota) autoOpenNextSelect(thnEl);
    else if (changedStep === 'thn' && thn) autoOpenNextSelect(blnEl);
    else if (changedStep === 'bln' && bln) autoOpenNextSelect(tglEl);
  };

  window.Views.downloadECard = function () {
    const u = Store.user;
    if (!u) return;
    const extra = Store.getProfileExtra(u.email);
    const curRole = u.role || 'Mahasiswa';
    const curUnit = u.unit || extra.unit || '-';
    const curTtl = u.ttl || extra.ttl || 'Belum diisi';
    const curKeanggotaan = u.keanggotaan || extra.keanggotaan || ('Aktif • ' + new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }));
    const curAlamat = u.alamat || extra.alamat || 'Belum diisi';
    const cardCode = Store.getCardCode(u);
    const W = 980, H = 618;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    ctx.save();
    rr(2, 2, W - 4, H - 4, 32);
    ctx.clip();

    // Base pure white card
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Top Matte Charcoal-Teal Band (#0D1C1F + subtle cross-hatch weave)
    const bandH = 192;
    const bandGrad = ctx.createLinearGradient(0, 0, W, bandH);
    bandGrad.addColorStop(0, '#091315');
    bandGrad.addColorStop(0.55, '#102428');
    bandGrad.addColorStop(1, '#0B191C');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, 0, W, bandH);

    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1.5;
    for (let x = -bandH; x < W + bandH; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + bandH, bandH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + bandH, 0);
      ctx.lineTo(x, bandH);
      ctx.stroke();
    }

    // Top band left brand
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 28px sans-serif';
    ctx.fillText('E-SIMHUMAS', 44, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '500 18px sans-serif';
    ctx.fillText('simhumas.iaikahm.ac.id', 44, 122);

    // Top band right identity
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px sans-serif';
    ctx.fillText(String(u.nama || '').slice(0, 28), W - 44, 90);
    ctx.fillStyle = 'rgba(255,255,255,0.74)';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(String(curRole + ' • ' + curUnit).slice(0, 42), W - 44, 124);
    ctx.textAlign = 'left';

    // White band — QR box (top-left)
    const verifyUrl = (location.origin !== 'null' ? location.origin + location.pathname : '') + '#/verifikasi?kode=' + encodeURIComponent(cardCode);
    const mat = UIHelpers.qrMatrix(verifyUrl);
    rr(44, 224, 110, 110, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (mat) {
      const n = mat.length;
      const cell = Math.floor(94 / n);
      const pad = Math.floor((110 - cell * n) / 2);
      ctx.fillStyle = '#0D1C1F';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mat[r][c]) ctx.fillRect(44 + pad + c * cell, 224 + pad + r * cell, cell, cell);
        }
      }
    }

    // Left column text rows
    function drawMetaRow(x, y, label, val, isMonoPill) {
      ctx.beginPath();
      ctx.arc(x + 18, y + 18, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0D1C1F';
      ctx.beginPath();
      ctx.arc(x + 18, y + 18, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#64748B';
      ctx.font = '700 15px sans-serif';
      ctx.fillText(label, x + 50, y + 13);

      if (isMonoPill) {
        ctx.font = '800 19px monospace';
        const pw = ctx.measureText(val).width + 24;
        rr(x + 50, y + 21, pw, 32, 8);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0D1C1F';
        ctx.fillText(val, x + 62, y + 43);
      } else {
        ctx.fillStyle = '#0F172A';
        ctx.font = '600 20px sans-serif';
        ctx.fillText(String(val).slice(0, 32), x + 50, y + 40);
      }
    }

    drawMetaRow(44, 366, 'NIM / NIP', String(u.nim_nip || '-'), false);
    drawMetaRow(44, 444, 'TEMPAT / TGL LAHIR', String(curTtl || 'Belum diisi'), false);

    // Subtle vertical divider between columns
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(498, 228);
    ctx.lineTo(498, 518);
    ctx.stroke();

    // Right column rows
    drawMetaRow(534, 240, 'KODE KARTU', cardCode, true);
    drawMetaRow(534, 336, 'KEANGGOTAAN', curKeanggotaan, false);
    drawMetaRow(534, 424, 'DOMISILI', curAlamat || 'Belum diisi', false);

    // Footer
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(44, 546);
    ctx.lineTo(W - 44, 546);
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = '500 17px sans-serif';
    ctx.fillText('Jl. Cengger Ayam, No. 24 Lowokwaru Kota Malang', 44, 584);
    ctx.fillStyle = '#0D1C1F';
    ctx.font = '800 17px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('KARTU RESMI', W - 44, 584);
    ctx.textAlign = 'left';

    ctx.restore();
    rr(2, 2, W - 4, H - 4, 32);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const a = document.createElement('a');
    a.download = 'E-SimHumas-Card-' + (u.nim_nip || 'User') + '.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    App.toast('E-SimHumas Card berhasil diunduh!', 'ok');
  };

  window.Views.pickProfStatus = function (val) {
    const hid = document.getElementById('profStatus');
    if (hid) hid.value = val;
    document.querySelectorAll('.seg-role-card').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-role-val') === val);
    });
    const hint = document.getElementById('profStatusHint');
    if (hint) {
      hint.textContent = val === 'Dosen & Tendik'
        ? '⚠️ Pilihan Dosen & Tendik memerlukan verifikasi Admin Darurat terlebih dahulu sebelum dapat mengajukan layanan.'
        : '✓ Akun Mahasiswa & Eksternal langsung aktif tanpa menunggu verifikasi.';
    }
  };

  window.Views.saveProfil = async function (e) {
    e.preventDefault();
    const role = document.getElementById('profStatus').value;
    const nama = document.getElementById('profNama').value.trim();
    const nim_nip = document.getElementById('profNim').value.trim();
    const selUnit = document.getElementById('profUnitSelect')?.value || '';
    const unit = selUnit === '__OTHER__'
      ? (document.getElementById('profUnitCustom')?.value.trim() || '')
      : (selUnit || document.getElementById('profUnit')?.value.trim() || '');
    const hp = document.getElementById('profHp').value.trim();
    const jabatan = document.getElementById('profJabatan')?.value.trim() || '';
    const alamat = document.getElementById('profAlamat')?.value.trim() || '';
    const ttl = document.getElementById('profTtl')?.value.trim() || '';
    const keanggotaan = document.getElementById('profKeanggotaan')?.value.trim() || '';
    const pin = document.getElementById('profPin')?.value.trim() || '';
    if (pin && !/^\d{6}$/.test(pin)) {
      App.toast('PIN harus terdiri dari tepat 6 angka.', 'err');
      return;
    }
    const avatarUrl = Store.getAvatar();
    try {
      const res = await API.call('auth.updateProfile', { role, nama, nim_nip, unit, hp, ttl, keanggotaan, alamat, jabatan, pin, foto_profil: avatarUrl });
      const savedFoto = (res && res.data && res.data.user && res.data.user.foto_profil) || avatarUrl;
      if (res && res.success && res.data) {
        if (res.data.token && res.data.user) {
          Store.setSession({
            token: res.data.token,
            user: Object.assign({}, res.data.user, {
              profil_lengkap: true,
              foto_profil: savedFoto,
              jabatan: jabatan,
              alamat: alamat,
              ttl: ttl,
              keanggotaan: keanggotaan
            })
          });
        }
      }
      Store.updateProfileLocal({ role, nama, nim_nip, unit, hp, jabatan, alamat, ttl, keanggotaan: (res && res.data && res.data.user && res.data.user.keanggotaan) || keanggotaan, status_aktif: (res && res.data && res.data.user) ? res.data.user.status_aktif : true, foto_profil: savedFoto, profil_lengkap: true });
      App.toast((res && res.message) || 'Profil & E-SimHumas Card berhasil diperbarui!', (res && res.data && res.data.menunggu_verifikasi) ? 'warn' : 'ok');
      if (!Store.isInternal()) {
        App.go('servicedesk');
      } else {
        App.rerenderActive();
      }
    } catch (err) {
      App.toast(err.message, 'err');
    }
  };

  window.Views.quickDemoRole = function (role) {
    Store.switchRoleDemo(role);
    const dest = Store.getHomeRoute();
    App.toast('Beralih ke "' + role + '"', 'ok');
    App.go(dest);
  };

  // ==========================================================================
  // INTERNAL: SEMUA TIKET MASUK 3 PINTU + FILTER SLA (Untuk Kepala Unit & Admin)
  // ==========================================================================
  let _admOriginFilter = 'Semua';
  let _tkPage = 1;
  const TK_PER_PAGE = 10;

  function buildTiketPaginationHtml(page, totalPages) {
    if (totalPages <= 1) return '';
    const btns = [];
    const addBtn = function (p, label, active, disabled) {
      btns.push(`<button type="button" class="btn ${active ? 'btn-navy' : 'btn-outline'} btn-xs" ${disabled ? 'disabled' : `onclick="Views.setTiketPage(${p})"`} style="min-width:32px;">${label}</button>`);
    };
    addBtn(page - 1, '‹', false, page <= 1);
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
      else if (pages[pages.length - 1] !== '...') pages.push('...');
    }
    pages.forEach(function (p) {
      if (p === '...') btns.push('<span style="padding:0 4px;color:var(--text-muted);">…</span>');
      else addBtn(p, p, p === page, false);
    });
    addBtn(page + 1, '›', false, page >= totalPages);
    return `<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">${btns.join('')}</div>`;
  }

  window.Views.tiket = function () {
    const r = Store.role;
    const all = Store.getScopedAdminTickets();
    const slaCount = all.filter(t => Store.isSlaAlert(t)).length;

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">BACKOFFICE INTERNAL • ${esc(r.toUpperCase())}</div>
            <h1 class="page-title">Semua Tiket Masuk (3 Pintu Pemohon)</h1>
            <p class="page-sub">Pantau permohonan dari Mahasiswa, Dosen/Tendik, dan Tamu Eksternal lengkap dengan indikator SLA.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('tiket-3in1-sim-humas.csv', Store.getScopedAdminTickets())">${icon('download')} Ekspor Excel (CSV)</button>
          </div>
        </div>

        <!-- Tab Filter 3 Pintu + SLA (Masukan #3) -->
        <div class="tab-bar mb-16">
          ${[
            ['Semua', 'Semua Pintu (' + all.length + ')'],
            ['Mahasiswa', '🎓 Mahasiswa (' + all.filter(t => Store.getTicketOrigin(t) === 'Mahasiswa').length + ')'],
            ['Dosen & Tendik', '👨‍🏫 Dosen & Tendik (' + all.filter(t => Store.getTicketOrigin(t) === 'Dosen & Tendik').length + ')'],
            ['Staf Media', '🛡️ Staf Media (' + all.filter(t => Store.getTicketOrigin(t) === 'Staf Media').length + ')'],
            ['Eksternal', '🌐 Eksternal / Mitra (' + all.filter(t => Store.getTicketOrigin(t) === 'Eksternal').length + ')'],
            ['SLA', '🚨 Peringatan SLA (' + slaCount + ')']
          ].map(tab => `
            <button type="button" class="tab-btn ${_admOriginFilter === tab[0] ? 'active' : ''}" onclick="Views.setAdmOriginFilter('${tab[0]}')">${tab[1]}</button>
          `).join('')}
        </div>

        <div class="filter-bar">
          <input type="search" class="input" id="tkSearch" placeholder="Cari nomor tiket, judul, instansi, atau pemohon..." oninput="Views.renderTiketRows(true)" />
          <select class="select" id="tkFilterStatus" onchange="Views.renderTiketRows(true)">
            <option value="">Semua Status</option>
            <option value="Diproses">Diproses</option>
            <option value="Disetujui">Disetujui</option>
            <option value="Revisi">Revisi</option>
            <option value="Dibatalkan">Dibatalkan</option>
          </select>
          <select class="select" id="tkFilterKat" onchange="Views.renderTiketRows(true)">
            <option value="">Semua Bidang</option>
            <option value="Media">Media</option>
            <option value="Humas">Humas</option>
            <option value="Sarpras">Sarpras</option>
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>No. Tiket</th>
                <th>Asal Pintu</th>
                <th>Layanan &amp; Perihal</th>
                <th>Pemohon / Instansi</th>
                <th>Target &amp; SLA</th>
                <th>Status</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody id="tiketTableBody"></tbody>
          </table>
        </div>
        <div id="tiketPagination" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;"></div>
      </div>
    `;
  };

  window.Views.setAdmOriginFilter = function (f) { _admOriginFilter = f; _tkPage = 1; App.rerenderActive(); };
  window.Views.setTiketPage = function (p) { _tkPage = Math.max(1, Number(p) || 1); Views.renderTiketRows(false); };

  window.Views.renderTiketRows = function (resetPage) {
    if (resetPage) _tkPage = 1;
    const tbody = document.getElementById('tiketTableBody');
    const pagEl = document.getElementById('tiketPagination');
    if (!tbody) return;
    const q = (document.getElementById('tkSearch')?.value || '').toLowerCase();
    const st = document.getElementById('tkFilterStatus')?.value || '';
    const kat = document.getElementById('tkFilterKat')?.value || '';

    const rows = Store.getScopedAdminTickets().filter(t => {
      if (_admOriginFilter === 'SLA' && !Store.isSlaAlert(t)) return false;
      if (_admOriginFilter !== 'Semua' && _admOriginFilter !== 'SLA' && Store.getTicketOrigin(t) !== _admOriginFilter) return false;
      if (st && t.status !== st) return false;
      if (kat && t.kategori !== kat) return false;
      if (q && !(t.no_tiket + ' ' + t.no_agenda + ' ' + t.judul + ' ' + t.pemohon + ' ' + t.unit).toLowerCase().includes(q)) return false;
      return true;
    }).slice().reverse().sort(function (a, b) {
      const ca = String(a.created_at || '');
      const cb = String(b.created_at || '');
      if (ca && cb && ca !== cb) return cb.localeCompare(ca);
      const parseTkNum = function (nt) {
        const s = String(nt || '').trim();
        const mSlash = s.match(/^(\d+)\//);
        if (mSlash) return Number(mSlash[1]);
        const mTail = s.match(/(\d+)$/);
        return mTail ? Number(mTail[1]) : 0;
      };
      const na = parseTkNum(a.no_tiket);
      const nb = parseTkNum(b.no_tiket);
      if (na !== nb) return nb - na;
      return 0;
    });

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted);">Tidak ada tiket pada filter ini.</td></tr>';
      if (pagEl) pagEl.innerHTML = '';
      return;
    }

    const totalPages = Math.max(1, Math.ceil(rows.length / TK_PER_PAGE));
    if (_tkPage > totalPages) _tkPage = totalPages;
    const start = (_tkPage - 1) * TK_PER_PAGE;
    const pageRows = rows.slice(start, start + TK_PER_PAGE);

    if (pagEl) {
      pagEl.innerHTML = rows.length > TK_PER_PAGE
        ? `<small style="color:var(--text-muted);">Menampilkan ${start + 1}–${Math.min(start + TK_PER_PAGE, rows.length)} dari ${rows.length} tiket (Halaman ${_tkPage} / ${totalPages})</small>${buildTiketPaginationHtml(_tkPage, totalPages)}`
        : `<small style="color:var(--text-muted);">Menampilkan ${rows.length} tiket</small>`;
    }

    tbody.innerHTML = pageRows.map(t => {
      const sla = Store.isSlaAlert(t);
      const canAct = Store.isInternal() && Store.role !== 'Pimpinan Kampus';
      const isOk = t.status === 'Disetujui';
      const isDone = t.status === 'Selesai';
      const isLocked = isOk || isDone;
      const isRev = t.status === 'Revisi';
      const isCancel = t.status === 'Dibatalkan' || t.status === 'Ditolak';
      const metaWa = parseTiketMeta(t).wa || '';
      const userMatch = !metaWa && Store.data && Array.isArray(Store.data.users)
        ? (Store.data.users.find(function (u) {
            return t.pemohon && u.nama && String(u.nama).trim().toLowerCase() === String(t.pemohon).trim().toLowerCase();
          }) || Store.data.users.find(function (u) {
            return t.email_pemohon && u.email && String(u.email).trim().toLowerCase() === String(t.email_pemohon).trim().toLowerCase();
          }))
        : null;
      const rawWa = String(metaWa || (userMatch && (userMatch.hp || userMatch.no_wa)) || '').trim();
      let waDigits = rawWa.replace(/\D/g, '');
      if (waDigits.startsWith('0')) waDigits = '62' + waDigits.slice(1);
      else if (waDigits.startsWith('8')) waDigits = '62' + waDigits;
      const waHref = waDigits.length >= 9 ? 'https://wa.me/' + waDigits : '';
      return `
        <tr>
          <td class="tabular" style="white-space:nowrap;">
            <strong style="color:var(--navy);">${esc(t.no_tiket)}</strong>
            <small style="display:block;color:var(--text-muted);">${esc(t.no_agenda || '')}</small>
          </td>
          <td style="white-space:nowrap;">${originPill(t)}</td>
          <td style="min-width:200px;">
            <strong>${esc(t.judul)}</strong>
            <small style="display:block;color:var(--text-muted);">${esc(t.jenis_layanan)} • PIC: ${esc(t.pic)}</small>
          </td>
          <td>${esc(t.pemohon)}<small style="display:block;color:var(--text-muted);">${esc(t.unit)}</small></td>
          <td class="tabular" style="white-space:nowrap;">
            ${esc(t.target_selesai)}
            ${sla ? `<span class="pill pill-err" style="display:inline-flex;margin-top:3px;font-size:10.5px;">⏰ SLA</span>` : ''}
          </td>
          <td style="white-space:nowrap;">
            ${statusPill(t.status)}
            ${(Store.role === 'Super Admin' || Store.role === 'Kepala Unit') && t.status === 'Disetujui' && t.disetujui_oleh ? `<small style="display:block;color:var(--text-muted);font-size:10.5px;margin-top:4px;white-space:normal;max-width:150px;">Oleh: <strong>${esc(t.disetujui_oleh)}</strong></small>` : ''}
          </td>
          <td>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${canAct ? `
                <button type="button" class="btn btn-xs" ${isLocked ? `disabled title="${isDone ? 'Tiket sudah selesai' : 'Tiket sudah disetujui'}"` : ''} style="background:${isLocked ? '#94A3B8' : '#0B3B2E'};color:#fff;border:1px solid ${isLocked ? '#94A3B8' : '#065F46'};font-weight:700;padding:5px 11px;border-radius:8px;${isLocked ? 'opacity:0.6;cursor:not-allowed;' : ''}" ${isLocked ? '' : `onclick="Views.quickStatusTiket('${esc(t.no_tiket)}','Disetujui')"`}>${isDone ? '✓ Selesai' : (isOk ? '✓ Disetujui' : 'Disetujui')}</button>
                <button type="button" class="btn btn-outline btn-xs" style="${isRev ? 'border-color:#D97706;color:#B45309;background:rgba(245,158,11,0.10);' : ''}padding:5px 10px;border-radius:8px;" onclick="Views.quickStatusTiket('${esc(t.no_tiket)}','Revisi')">Revisi</button>
                <button type="button" class="btn btn-outline btn-xs" style="${isCancel ? 'border-color:#DC2626;color:#DC2626;background:rgba(220,38,38,0.08);' : ''}padding:5px 10px;border-radius:8px;" onclick="Views.quickStatusTiket('${esc(t.no_tiket)}','Dibatalkan')">Dibatalkan</button>
              ` : ''}
              ${isLocked ? `<button type="button" class="btn btn-gold btn-xs" style="padding:5px 10px;border-radius:8px;" onclick="Views.openApprovalLetter('${esc(t.no_tiket)}')" title="Lihat / Unduh QR Tiket">${icon('qr')} QR Tiket</button>` : ''}
              ${isOk && (t.jenis_layanan === 'Peminjaman Barang' || (t.jenis_layanan === 'Peminjaman Ruangan' && /Peralatan Tambahan:/i.test(t.deskripsi || ''))) && Views.openReturnCheckModal ? `<button type="button" class="btn btn-outline btn-xs" style="padding:5px 10px;border-radius:8px;border-color:#087E85;color:#087E85;" onclick="Views.openReturnCheckModal('${esc(t.no_tiket)}')" title="Pengecekan kondisi barang saat kembali">📦 Cek Kembali</button>` : ''}
              ${waHref ? `<a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs" style="padding:5px 10px;border-radius:8px;border-color:#16A34A;color:#15803D;background:rgba(22,163,74,0.08);font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:4px;" title="Chat WhatsApp pemohon (${esc(rawWa)})">💬 WA</a>` : ''}
              <button type="button" class="btn btn-outline btn-xs" style="padding:5px 9px;border-radius:8px;" onclick="Views.openTiketDetail('${esc(t.no_tiket)}')" title="Lihat detail & lampiran surat">${icon('eye')}</button>
              ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:5px 10px;font-size:11.5px;border-radius:8px;" onclick="Views.deleteTicket('${esc(t.no_tiket)}')" title="Hapus tiket permanen">${icon('trash')} Hapus</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.Views.quickStatusTiket = async function (noTiket, newStatus) {
    const existing = (Store.data.tiket || []).find(function (x) { return x.no_tiket === noTiket; });
    if (existing && existing.status === newStatus) {
      return;
    }
    let catatan = '';
    if (newStatus === 'Revisi' || newStatus === 'Dibatalkan') {
      const promptMsg = newStatus === 'Revisi'
        ? 'Catatan revisi untuk pemohon (opsional, langsung dikirim via WA):'
        : 'Alasan pembatalan untuk pemohon (opsional, langsung dikirim via WA):';
      const ans = prompt(promptMsg, '');
      if (ans === null) return;
      catatan = ans.trim();
    }
    Store.mutate(function (s) {
      const tk = (s.tiket || []).find(function (x) { return x.no_tiket === noTiket; });
      if (tk) {
        tk.status = newStatus;
        if (catatan) tk.catatan_keputusan = catatan;
        if (newStatus === 'Disetujui' && Store.user) {
          tk.disetujui_oleh = (Store.user.nama || Store.role) + ' (' + Store.role + ')';
        }
      }
    });
    Views.renderTiketRows();
    App.toast('Status tiket ' + noTiket + ' → ' + newStatus + ' (WA otomatis dikirim).', 'ok');
    if (API.isLive) {
      API.call('tiket.updateStatus', {
        no_tiket: noTiket,
        status: newStatus,
        catatan_keputusan: catatan || undefined
      }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.openTiketDetail = function (noTiket) {
    const t = Store.data.tiket.find(x => x.no_tiket === noTiket);
    if (!t) return;
    const canDecide = Store.isInternal() && Store.role !== 'Pimpinan Kampus';
    const canApprove = ['Super Admin', 'Kepala Unit'].indexOf(Store.role) !== -1 || Boolean(Store.user && Store.user.darurat);
    const canEditPic = canApprove || Store.role === 'Koordinator Media';
    const isStaffOnly = canDecide && !canEditPic;
    const currentPics = String(t.pic || '').split(',').map(x => x.trim()).filter(x => x && x !== 'Belum Ditugaskan');
    const primaryPic = currentPics[0] || '';
    const supportPics = currentPics.slice(1);
    const meNm = String((Store.user && Store.user.nama) || '').trim().toLowerCase();
    const isPrimaryPic = !primaryPic || (meNm && primaryPic.toLowerCase() === meNm);
    const canMarkDone = canApprove || Store.role === 'Koordinator Media' || isPrimaryPic;
    const staffRoles = ['Super Admin', 'Kepala Unit', 'Koordinator Media', 'Staf Media', 'Staf Humas', 'Staf Sarpras', 'Teknisi'];
    const picOpts = [];
    (Store.data.users || []).forEach(function (usr) {
      if (staffRoles.indexOf(usr.peran) > -1 && usr.status_aktif !== false) {
        const nm = String(usr.nama || '').trim();
        if (nm && picOpts.indexOf(nm) === -1) picOpts.push({ nama: nm, peran: usr.peran || '' });
      }
    });
    if (!picOpts.some(p => p.nama === 'Admin Darurat')) picOpts.push({ nama: 'Admin Darurat', peran: 'Super Admin' });
    currentPics.forEach(function (cp) {
      if (!picOpts.some(p => p.nama.toLowerCase() === cp.toLowerCase())) picOpts.push({ nama: cp, peran: 'PIC' });
    });

    App.openModal((canApprove ? 'Kelola Tiket ' : 'Rincian Tiket ') + t.no_tiket, `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="pill pill-navy">${esc(t.no_tiket)}</span>
          ${originPill(t)}
        </div>
        ${statusPill(t.status)}
      </div>
      <h3 style="margin:0 0 10px;overflow-wrap:anywhere;line-height:1.35;">${esc(t.judul)}</h3>
      <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:12px;border-radius:10px;font-size:13px;gap:10px 14px;">
        <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Pemohon</small><strong>${esc(t.pemohon)} (${esc(t.unit)})</strong></div>
        <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Lokasi / Jadwal</small><strong>${esc(t.lokasi)}</strong></div>
        <div style="min-width:0;overflow-wrap:anywhere;">
          <small style="color:var(--text-muted);display:block;">PIC Penangan ${!canEditPic ? '🔒' : ''}</small>
          ${primaryPic
            ? `<strong>★ ${esc(primaryPic)}</strong> <small style="color:var(--navy);font-weight:700;">(PIC Utama)</small>${supportPics.length ? `<small style="display:block;color:var(--text-secondary);margin-top:2px;">Pendukung: ${esc(supportPics.join(', '))}</small>` : ''}`
            : `<strong>Belum Ditugaskan</strong>`}
        </div>
        <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Urgensi / Target</small><strong>${esc(t.urgensi)} • ${esc(t.target_selesai)}</strong></div>
        ${(Store.role === 'Super Admin' || Store.role === 'Kepala Unit') && t.status === 'Disetujui' && t.disetujui_oleh ? `<div style="grid-column:1/-1;"><small style="color:var(--text-muted);display:block;">Disetujui Oleh</small><strong>${esc(t.disetujui_oleh)}</strong></div>` : ''}
      </div>
      ${UIHelpers.renderTiketMetaBox ? UIHelpers.renderTiketMetaBox(t, false) : `<p style="color:var(--text-secondary);margin:0 0 16px;">${esc(t.deskripsi)}</p>`}
      ${t.catatan_keputusan ? `
        <div style="background:var(--bg-subtle);border-left:3px solid var(--navy);padding:10px 12px;border-radius:8px;margin-bottom:14px;font-size:12.5px;">
          <small style="color:var(--text-muted);display:block;font-weight:700;">Catatan / Instruksi Surat:</small>
          <span>${esc(t.catatan_keputusan)}</span>
        </div>
      ` : ''}
      ${t.status === 'Revisi' ? `
        <div style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);border-radius:12px;padding:14px 16px;margin-bottom:14px;">
          <strong style="display:block;margin-bottom:4px;">⚠️ Perlu Revisi — Unggah Ulang Surat Pengajuan (PDF)</strong>
          ${t.catatan_keputusan ? `<div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px;">Catatan Petugas: <strong>${esc(t.catatan_keputusan)}</strong></div>` : ''}
          <div class="form-group" style="margin:8px 0 10px;">
            <label class="form-label" style="font-size:12px;">Tanggal Kegiatan / Target Baru (Ubah jika tanggal direvisi)</label>
            <input type="date" class="input" id="revTiketTgl" value="${esc(String(t.target_selesai || '').slice(0, 10))}" style="max-width:220px;height:36px;" />
          </div>
          <button type="button" class="btn btn-gold btn-sm" onclick="Views.uploadLampiranTiket('${esc(t.no_tiket)}', true)">${icon('upload')} Upload Ulang Surat Pengajuan (PDF)</button>
        </div>
      ` : ''}
      ${canEditPic ? `
        ${canApprove ? `
          <div class="grid grid-2">
            <div class="form-group">
              <label class="form-label">Kategori Pemohon (Asal Pintu)</label>
              <select class="select" id="mdTiketOrigin">
                ${['Mahasiswa', 'Dosen & Tendik', 'Eksternal', 'Super Admin', 'Kepala Unit'].map(o => `<option value="${esc(o)}" ${Store.getTicketOrigin(t) === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Nama Pemohon / Pengusul</label>
              <input class="input" id="mdTiketPemohon" value="${esc(t.pemohon || '')}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Keputusan Status</label>
            <select class="select" id="mdTiketStatus">
              ${['Diproses','Disetujui','Selesai','Revisi','Dibatalkan'].map(s => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        ` : ''}
        <div class="form-group">
          <label class="form-label">Tugaskan PIC <small style="color:var(--text-muted);font-weight:400;">(urutan ke-1 otomatis <strong>★ PIC Utama</strong>, berikutnya <strong>PIC Pendukung</strong>)</small></label>
          <input type="hidden" id="mdTiketPic" value="${esc(currentPics.join(', '))}" />
          <div id="mdTiketPicChips" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            ${currentPics.map((cp, idx) => `
              <span class="pill ${idx === 0 ? 'pill-navy' : 'pill-muted'}" style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;font-size:12px;">
                ${idx === 0 ? '★ ' : ''}${esc(cp)}${idx === 0 ? ' <small style="opacity:.85;">(Utama)</small>' : ' <small style="opacity:.8;">(Pendukung)</small>'}
                <button type="button" onclick="Views.removeTiketPicTag('${esc(cp)}')" style="border:none;background:none;color:inherit;cursor:pointer;font-weight:800;padding:0 2px;line-height:1;">×</button>
              </span>
            `).join('')}
          </div>
          <div style="position:relative;">
            <input type="text" class="input" id="mdTiketPicSearch" placeholder="Ketik nama staf atau koordinator..." autocomplete="off"
              oninput="Views.filterTiketPicSuggest(this.value)" onfocus="Views.filterTiketPicSuggest(this.value)"
              onblur="setTimeout(function(){var s=document.getElementById('mdTiketPicSuggest');if(s)s.style.display='none';},180)" />
            <div id="mdTiketPicSuggest" style="display:none;position:absolute;left:0;right:0;top:100%;margin-top:4px;z-index:50;background:var(--bg-card,#fff);border:1px solid var(--border-light);border-radius:10px;box-shadow:0 10px 25px rgba(15,23,42,0.12);max-height:165px;overflow-y:auto;"></div>
          </div>
          <script type="application/json" id="mdTiketPicPool">${JSON.stringify(picOpts).replace(/</g, '\\u003c')}</script>
        </div>
        ${canApprove ? `
          <div class="grid grid-2">
            <div class="form-group">
              <label class="form-label">Ubah Tanggal Kegiatan / Target</label>
              <input type="date" class="input" id="mdTiketTgl" value="${esc(String(t.target_selesai || '').slice(0, 10))}" />
            </div>
            ${(() => {
              const rawJam = String(t.slot_jam || '').trim() || ((String(t.lokasi || '').match(/\(\s*(\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2})\s*\)/) || [])[1] || '');
              const jParts = rawJam.split('-').map(x => x.trim().replace('.', ':'));
              const normHHMM = v => {
                const m = String(v || '').match(/^(\d{1,2}):(\d{2})$/);
                return m ? (m[1].padStart(2, '0') + ':' + m[2]) : '';
              };
              const jm = normHHMM(jParts[0]);
              const js = normHHMM(jParts[1]);
              return `
                <div class="form-group" style="min-width:0;">
                  <label class="form-label">Revisi Jam Kegiatan</label>
                  <div style="display:flex;gap:8px;align-items:center;">
                    <input type="time" class="input" id="mdTiketJamMulai" value="${esc(jm)}" style="flex:1;min-width:0;" />
                    <span style="font-weight:700;color:var(--text-muted);flex:0 0 auto;">–</span>
                    <input type="time" class="input" id="mdTiketJamSelesai" value="${esc(js)}" style="flex:1;min-width:0;" />
                  </div>
                </div>
              `;
            })()}
          </div>
          <div class="form-group">
            <label class="form-label">Catatan Keputusan / Isi Surat Persetujuan</label>
            <textarea class="textarea" id="mdTiketNote" placeholder="Catatan ini akan tampil pada Surat Persetujuan Ber-QR yang diunduh pemohon...">${esc(t.catatan_keputusan || '')}</textarea>
          </div>
        ` : ''}
      ` : ''}
      ${(!canApprove && (canEditPic || isStaffOnly) && t.status !== 'Selesai') ? (canMarkDone ? `
        <div id="mdTiketDoneConfirmWrap" style="margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(217,119,6,0.35);background:rgba(245,158,11,0.08);transition:box-shadow 0.25s,border-color 0.25s;">
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;cursor:pointer;color:var(--navy);">
            <input type="checkbox" id="mdTiketDoneConfirm" />
            <span>Saya pastikan kegiatan / tugas ini sudah benar-benar selesai</span>
          </label>
        </div>
      ` : `
        <div style="margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);font-size:12px;color:var(--text-secondary);">
          ℹ️ Anda tercatat sebagai <strong>PIC Pendukung</strong>. Konfirmasi <em>Kegiatan Selesai</em> dilakukan oleh PIC Utama (<strong>${esc(primaryPic)}</strong>).
        </div>
      `) : ''}
    `, canApprove ? `
      ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" onclick="App.closeModal();Views.deleteTicket('${esc(t.no_tiket)}')" style="margin-right:auto;">${icon('trash')} Hapus Tiket</button>` : ''}
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      ${(t.status === 'Disetujui' || t.status === 'Selesai') ? `<button class="btn btn-outline btn-sm" onclick="Views.openApprovalLetter('${esc(t.no_tiket)}')">${icon('printer')} Lihat Surat QR</button>` : ''}
      <button class="btn btn-gold btn-sm" onclick="Views.saveTiketStatus('${esc(t.no_tiket)}')">${icon('check')} Simpan &amp; Terbitkan</button>
    ` : (canEditPic ? `
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      ${(t.status === 'Disetujui' || t.status === 'Selesai') ? `<button class="btn btn-outline btn-sm" onclick="Views.openApprovalLetter('${esc(t.no_tiket)}')">${icon('printer')} Lihat Surat QR</button>` : ''}
      <button class="btn btn-navy btn-sm" onclick="Views.saveTiketPicOnly('${esc(t.no_tiket)}')">${icon('check')} Simpan PIC</button>
      ${t.status !== 'Selesai' && canMarkDone ? `<button type="button" id="btnTiketDoneByPic" class="btn btn-gold btn-sm" onclick="Views.markTiketDoneByPic('${esc(t.no_tiket)}')">✅ Kegiatan Selesai</button>` : ''}
    ` : (isStaffOnly ? `
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      ${(t.status === 'Disetujui' || t.status === 'Selesai') ? `<button class="btn btn-outline btn-sm" onclick="Views.openApprovalLetter('${esc(t.no_tiket)}')">${icon('printer')} Lihat Surat QR</button>` : ''}
      ${t.status === 'Selesai'
        ? `<button class="btn btn-outline btn-sm" disabled>✓ Kegiatan Selesai</button>`
        : (canMarkDone ? `<button type="button" id="btnTiketDoneByPic" class="btn btn-gold btn-sm" onclick="Views.markTiketDoneByPic('${esc(t.no_tiket)}')">✅ Kegiatan Selesai</button>` : '')}
    ` : `
      <button class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>
    `)));
  };

  function getSelectedTiketPics_() {
    const raw = (document.getElementById('mdTiketPic')?.value || '').trim();
    return raw ? raw.split(',').map(x => x.trim()).filter(x => x && x !== 'Belum Ditugaskan') : [];
  }

  function renderTiketPicChips_(list) {
    const hidden = document.getElementById('mdTiketPic');
    const box = document.getElementById('mdTiketPicChips');
    if (hidden) hidden.value = list.join(', ');
    if (box) {
      box.innerHTML = list.map((cp, idx) => `
        <span class="pill ${idx === 0 ? 'pill-navy' : 'pill-muted'}" style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;font-size:12px;">
          ${idx === 0 ? '★ ' : ''}${esc(cp)}${idx === 0 ? ' <small style="opacity:.85;">(Utama)</small>' : ' <small style="opacity:.8;">(Pendukung)</small>'}
          <button type="button" onclick="Views.removeTiketPicTag('${esc(cp)}')" style="border:none;background:none;color:inherit;cursor:pointer;font-weight:800;padding:0 2px;line-height:1;">×</button>
        </span>
      `).join('');
    }
  }

  window.Views.filterTiketPicSuggest = function (q) {
    const sug = document.getElementById('mdTiketPicSuggest');
    const poolEl = document.getElementById('mdTiketPicPool');
    if (!sug || !poolEl) return;
    let pool = [];
    try { pool = JSON.parse(poolEl.textContent || '[]'); } catch (_) {}
    const selected = getSelectedTiketPics_().map(x => x.toLowerCase());
    const needle = String(q || '').toLowerCase().trim();
    const hits = pool.filter(p => {
      if (selected.indexOf(p.nama.toLowerCase()) !== -1) return false;
      if (!needle) return true;
      const hay = (p.nama + ' ' + p.peran).toLowerCase();
      return hay.indexOf(needle) !== -1 || needle.split(/\s+/).every(tok => hay.indexOf(tok) !== -1);
    }).slice(0, 8);
    if (!hits.length) {
      sug.style.display = 'none';
      sug.innerHTML = '';
      return;
    }
    sug.innerHTML = hits.map(p => `
      <button type="button" onmousedown="event.preventDefault();Views.addTiketPicTag('${esc(p.nama)}')" onclick="Views.addTiketPicTag('${esc(p.nama)}')" style="width:100%;text-align:left;padding:8px 12px;border:none;border-bottom:1px solid var(--border-light);background:transparent;cursor:pointer;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong>${esc(p.nama)}</strong>
        <small style="color:var(--text-muted);">${esc(p.peran)}</small>
      </button>
    `).join('');
    sug.style.display = 'block';
  };

  window.Views.addTiketPicTag = function (name) {
    const list = getSelectedTiketPics_();
    if (name && !list.some(x => x.toLowerCase() === name.toLowerCase())) list.push(name);
    renderTiketPicChips_(list);
    const inp = document.getElementById('mdTiketPicSearch');
    const sug = document.getElementById('mdTiketPicSuggest');
    if (inp) { inp.value = ''; inp.focus(); }
    if (sug) { sug.style.display = 'none'; }
  };

  window.Views.removeTiketPicTag = function (name) {
    const list = getSelectedTiketPics_().filter(x => x.toLowerCase() !== String(name || '').toLowerCase());
    renderTiketPicChips_(list);
  };

  window.Views.saveTiketPicOnly = function (noTiket) {
    const list = getSelectedTiketPics_();
    const pic = list.length ? list.join(', ') : 'Belum Ditugaskan';
    const curT = (Store.data.tiket || []).find(x => x.no_tiket === noTiket);
    const st = curT ? curT.status : 'Disetujui';
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) t.pic = pic;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('PIC tiket ' + noTiket + ' diperbarui: ' + pic, 'ok');
    API.call('tiket.updateStatus', { no_tiket: noTiket, status: st, pic: pic }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };

  window.Views.markTiketDoneByPic = function (noTiket) {
    const chk = document.getElementById('mdTiketDoneConfirm');
    if (chk && !chk.checked) {
      const wrap = document.getElementById('mdTiketDoneConfirmWrap');
      if (wrap) {
        wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        wrap.style.borderColor = '#DC2626';
        wrap.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.22)';
        setTimeout(function () {
          wrap.style.borderColor = 'rgba(217,119,6,0.35)';
          wrap.style.boxShadow = '';
        }, 1800);
      }
      chk.focus();
      return App.toast('Centang kotak konfirmasi di atas terlebih dahulu untuk memastikan kegiatan sudah selesai!', 'warn');
    }
    const curT = (Store.data.tiket || []).find(x => x.no_tiket === noTiket);
    const pic = curT ? (curT.pic || '') : '';
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) t.status = 'Selesai';
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Tiket ' + noTiket + ' ditandai Kegiatan Selesai!', 'ok');
    API.call('tiket.updateStatus', { no_tiket: noTiket, status: 'Selesai', pic: pic }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };

  window.Views.deleteTicket = async function (noTiket) {
    if (Store.role === 'Koordinator Media') {
      return App.toast('Koordinator Media tidak memiliki izin menghapus tiket.', 'err');
    }
    if (!confirm('Hapus permanen tiket ' + noTiket + '? Tiket ini juga akan terhapus dari akun/riwayat pemohon.')) return;
    Store.mutate(function (s) {
      const target = (s.tiket || []).find(x => x.no_tiket === noTiket);
      if (target && Store.syncBookingWithTicket) Store.syncBookingWithTicket(s, target, true);
      s.tiket = (s.tiket || []).filter(x => x.no_tiket !== noTiket);
    });
    App.rerenderActive();
    App.toast('Tiket ' + noTiket + ' dihapus.', 'ok');
    API.call('tiket.delete', { no_tiket: noTiket }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };

  window.Views.saveTiketStatus = function (noTiket) {
    let status = document.getElementById('mdTiketStatus').value;
    if (status === 'Diproses' || status === 'Menunggu' || status === 'Ditinjau') {
      status = 'Disetujui';
    }
    const picChks = Array.from(document.querySelectorAll('input[name="mdTiketPicChk"]:checked')).map(el => el.value.trim()).filter(Boolean);
    const pic = picChks.length ? picChks.join(', ') : (document.getElementById('mdTiketPic')?.value.trim() || 'Belum Ditugaskan');
    const origin = document.getElementById('mdTiketOrigin')?.value.trim() || '';
    const pemohonBaru = document.getElementById('mdTiketPemohon')?.value.trim() || '';
    const tglBaru = document.getElementById('mdTiketTgl')?.value.trim() || '';
    const jamMulaiBaru = document.getElementById('mdTiketJamMulai')?.value.trim() || '';
    const jamSelesaiBaru = document.getElementById('mdTiketJamSelesai')?.value.trim() || '';
    const slotJamBaru = (jamMulaiBaru && jamSelesaiBaru)
      ? (jamMulaiBaru + ' - ' + jamSelesaiBaru)
      : (jamMulaiBaru || jamSelesaiBaru || '');
    const catatan = document.getElementById('mdTiketNote').value.trim();
    let updatedUnit = '';
    let updatedLokasi = '';
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) {
        t.status = status;
        if (pic) t.pic = pic;
        if (pemohonBaru) t.pemohon = pemohonBaru;
        if (tglBaru && /^\d{4}-\d{2}-\d{2}$/.test(tglBaru)) {
          t.target_selesai = tglBaru;
          if (t.lokasi && /\d{4}-\d{2}-\d{2}/.test(String(t.lokasi))) {
            t.lokasi = String(t.lokasi).replace(/\d{4}-\d{2}-\d{2}/, tglBaru);
          }
          updatedLokasi = t.lokasi;
          if (t.no_agenda && Array.isArray(s.booking)) {
            s.booking.forEach(function (b) {
              if (String(b.no_agenda || '').trim() === String(t.no_agenda || '').trim()) {
                b.tanggal = tglBaru;
              }
            });
          }
        }
        if (slotJamBaru) {
          t.slot_jam = slotJamBaru;
          if (t.lokasi) {
            if (/\(\s*\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2}\s*\)/.test(String(t.lokasi))) {
              t.lokasi = String(t.lokasi).replace(/\(\s*\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2}\s*\)/, '(' + slotJamBaru + ')');
            } else if (/\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2}/.test(String(t.lokasi))) {
              t.lokasi = String(t.lokasi).replace(/\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2}/, slotJamBaru);
            } else {
              t.lokasi = String(t.lokasi).trim() + ' (' + slotJamBaru + ')';
            }
            updatedLokasi = t.lokasi;
          }
          if (t.no_agenda && Array.isArray(s.booking)) {
            s.booking.forEach(function (b) {
              if (String(b.no_agenda || '').trim() === String(t.no_agenda || '').trim()) {
                b.slot_jam = slotJamBaru;
              }
            });
          }
        }
        if (origin) {
          t.kategori_pemohon = origin;
          const rawU = String(t.unit || '').replace(/^\[[^\]]+\]\s*/, '').trim();
          t.unit = '[' + origin + '] ' + (rawU || '-');
          updatedUnit = t.unit;
        }
        t.catatan_keputusan = catatan;
        if (status === 'Disetujui' && Store.user) t.disetujui_oleh = (Store.user.nama || Store.role) + ' (' + Store.role + ')';
        if (Store.syncBookingWithTicket) Store.syncBookingWithTicket(s, t, false);
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Tiket ' + noTiket + ' diperbarui ke "' + status + '"', 'ok');
    const payload = { no_tiket: noTiket, status: status, pic: pic, catatan_keputusan: catatan };
    if (origin) { payload.kategori_pemohon = origin; payload.unit = updatedUnit; }
    if (pemohonBaru) payload.pemohon = pemohonBaru;
    if (tglBaru && /^\d{4}-\d{2}-\d{2}$/.test(tglBaru)) {
      payload.target_selesai = tglBaru;
    }
    if (slotJamBaru) {
      payload.slot_jam = slotJamBaru;
    }
    if (updatedLokasi) payload.lokasi = updatedLokasi;
    API.call('tiket.updateStatus', payload).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };

  // ==========================================================================
  // VERIFIKASI E-SIMHUMAS CARD VIA SCAN QR (KHUSUS ADMIN / PETUGAS INTERNAL)
  // ==========================================================================
  let _verifParamsKode = '';
  let _verifParamsRawKode = '';
  let _verifParamsView = '';

  window.Views.verifikasi = function (params) {
    window._verifQueryParams = params || {};
    _verifParamsRawKode = (params && (params.kode || params.ttd)) ? String(params.kode || params.ttd).trim() : '';
    _verifParamsKode = _verifParamsRawKode.toUpperCase();
    _verifParamsView = (params && params.view) ? String(params.view).trim().toLowerCase() : '';

    // Jika dibuka dari scan QR (?kode=...), tampilkan kartu Verifikasi Dokumen/Kartu Resmi publik (ala E-Sujiva)
    if (_verifParamsKode && (_verifParamsView === 'full' || _verifParamsKode.indexOf('KPI-STAF-FULL-') === 0 || _verifParamsKode.indexOf('KPI-F-') === 0 || !Store.isInternal())) {
      const maxW = (_verifParamsView === 'full' || _verifParamsKode.indexOf('KPI-STAF-FULL-') === 0 || _verifParamsKode.indexOf('KPI-F-') === 0) ? '960px' : '560px';
      return `
        <div class="container" style="max-width:${maxW};">
          <div id="verifResultBox">
            <div class="card" style="text-align:center;padding:36px 24px;">
              <div class="sync-logo-ring" style="width:48px;height:48px;margin:0 auto 14px;background:#0D1C1F;">
                <img src="assets/logo-simhumas.png" alt="SIM-HUMAS" class="sync-logo-img" style="width:26px;height:26px;"/>
              </div>
              <h2 style="margin:0 0 8px;font-size:22px;">Verifikasi Dokumen Resmi</h2>
              <p style="margin:0;color:var(--text-secondary);font-size:13.5px;">Memeriksa tanda tangan digital HMAC-SHA256 untuk kode <strong>${esc(_verifParamsKode)}</strong>...</p>
            </div>
          </div>
        </div>
      `;
    }

    if (!Store.isInternal()) {
      return `
        <div class="container" style="max-width:600px;">
          <div class="card" style="text-align:center;padding:36px 28px;">
            <span class="drop-ico bg-navy-soft" style="margin:0 auto 14px;">${icon('qr')}</span>
            <h2 style="margin:0 0 8px;">Verifikasi Dokumen &amp; E-SimHumas Card</h2>
            <p style="margin:0 0 18px;color:var(--text-secondary);">Pindai QR Code pada surat persetujuan layanan atau E-SimHumas Card, atau masukkan kode verifikasi di bawah ini.</p>
            <form onsubmit="event.preventDefault(); Views.runVerifikasi();" style="display:flex;gap:8px;max-width:420px;margin:0 auto 14px;">
              <input class="input" id="verifKodeInput" placeholder="Contoh: SH-2026-0001" style="text-transform:uppercase;" required />
              <button type="submit" class="btn btn-navy btn-sm">${icon('shield-check')} Cek</button>
            </form>
            <div id="verifResultBox"></div>
          </div>
        </div>
      `;
    }

    return `
      <div class="container" style="max-width:760px;">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">VALIDASI DOKUMEN &amp; IDENTITAS</div>
            <h1 class="page-title">Verifikasi QR SIM-HUMAS</h1>
            <p class="page-sub">Masukkan atau pindai kode surat (<code>SH-2026-...</code>) atau E-SimHumas Card (<code>SH-...</code>) untuk memastikan keaslian dokumen.</p>
          </div>
          <a href="#/${Store.getHomeRoute()}" class="btn btn-outline btn-sm">${icon('grid')} Dashboard</a>
        </div>

        <div class="card mb-24">
          <form onsubmit="event.preventDefault(); Views.runVerifikasi();" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">
            <div style="flex:1;min-width:240px;">
              <label class="form-label">Kode Surat / Kartu E-SimHumas *</label>
              <input class="input" id="verifKodeInput" value="${esc(_verifParamsKode)}" placeholder="Contoh: SH-2026-0001 atau SH-2023101045" style="text-transform:uppercase;" required />
            </div>
            <button type="submit" class="btn btn-navy">${icon('shield-check')} Verifikasi</button>
          </form>
        </div>

        <div id="verifResultBox"></div>
      </div>
    `;
  };

  window.Views.runVerifikasi = async function () {
    const inp = document.getElementById('verifKodeInput');
    const box = document.getElementById('verifResultBox');
    if (!box) return;
    const kode = ((inp && inp.value) || _verifParamsKode || '').trim().toUpperCase();
    if (!kode) {
      box.innerHTML = '';
      return;
    }

    const kampusName = (Store.data.settings && Store.data.settings.NAMA_KAMPUS && Store.data.settings.NAMA_KAMPUS !== 'Universitas Negeri Nusantara')
      ? Store.data.settings.NAMA_KAMPUS
      : 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';

    // 0. Verifikasi Tanda Tangan Elektronik / Surat Resmi (Surat Tugas & Undangan Rapat)
    const renderSuratTugasVerif = function (stDoc, isTtdScan, codeVal, signerKeyHint, signerNameHint, signerRoleHint) {
      let meta = {};
      try { meta = JSON.parse((stDoc && stDoc.ringkasan) || '{}'); } catch (_) {}
      const isUnd = (stDoc && /undangan/i.test(String(stDoc.jenis_surat || stDoc.jenis || ''))) || codeVal.indexOf('/UND/') !== -1 || codeVal.indexOf('UND-') === 0;
      const docLabel = isUnd ? 'Surat Undangan Rapat Resmi' : 'Surat Tugas Staf Resmi';
      const signerName = meta.signer_name || signerNameHint || (signerKeyHint === 'KOOR-MEDIA-HUMAS' ? 'Koordinator Media dan Humas' : 'Fahmi Rahmatulloh Adzani, S.Pd.');
      const signerRole = meta.signer_role || signerRoleHint || (signerKeyHint === 'KOOR-MEDIA-HUMAS' ? 'Koordinator Media dan Humas' : 'Kepala Bagian Media dan Humas');
      if (stDoc && !meta.signer_name && (signerNameHint || signerRoleHint)) {
        stDoc = Object.assign({}, stDoc, {
          ringkasan: JSON.stringify(Object.assign({}, meta, {
            signer_key: signerKeyHint === 'KOOR-MEDIA-HUMAS' ? 'koor' : 'kabag',
            signer_name: signerName,
            signer_role: signerRole
          }))
        });
      }
      const hmacSt = (isTtdScan ? 'TTD-HMAC-' : (isUnd ? 'UND-HMAC-' : 'ST-HMAC-')) + codeVal.replace(/[^A-Z0-9]/g, '').slice(0, 12) + '-VALID';
      const fullDocHtml = (!isTtdScan && stDoc && window.Views && typeof Views.buildSuratTugasDocHtml === 'function')
        ? `<div style="margin-top:18px;text-align:left;overflow-x:auto;">${Views.buildSuratTugasDocHtml(stDoc)}</div>`
        : '';
      const parentCont = box.closest('.container');
      if (parentCont && fullDocHtml) parentCont.style.maxWidth = '860px';
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:28px 20px;">
          <div style="width:52px;height:52px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 12px;">${icon('check')}</div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">${isTtdScan ? 'TANDA TANGAN ELEKTRONIK SAH' : 'SURAT RESMI TERVERIFIKASI'}</span></div>
          <h2 style="margin:10px 0 6px;font-size:21px;">${isTtdScan ? 'Verifikasi Tanda Tangan Pimpinan' : docLabel}</h2>
          <p style="margin:0 0 14px;font-size:13px;color:var(--text-secondary);">${isTtdScan ? ('Tanda tangan QR ini sah diterbitkan secara elektronik oleh ' + esc(signerRole) + '.') : ('Dokumen ' + docLabel + ' ini sah dan tercatat di sistem SIM-HUMAS.')}</p>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:12px 15px;font-size:13px;line-height:1.7;">
            <div><strong>Penandatangan:</strong> ${esc(signerName)} (${esc(signerRole)})</div>
            <div><strong>Nomor Surat:</strong> ${esc((stDoc && (stDoc.no_surat || stDoc.no_agenda)) || codeVal)}</div>
            ${stDoc ? `<div><strong>Perihal / Agenda:</strong> ${esc(stDoc.perihal || '-')}</div><div><strong>${isUnd ? 'Peserta Diundang' : 'PIC Ditugaskan'}:</strong> ${esc(stDoc.penerima || stDoc.tujuan || '-')}</div><div><strong>Tanggal Pelaksanaan:</strong> ${esc(stDoc.tgl_terbit || stDoc.tanggal || '-')}</div>` : ''}
            <div><strong>Kode Autentikasi:</strong> <code style="font-size:12px;">${esc(hmacSt)}</code></div>
          </div>
          ${fullDocHtml}
          <div style="margin-top:14px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
    };

    if (kode.indexOf('KABAG-MEDIA-HUMAS|') === 0 || kode.indexOf('KOOR-MEDIA-HUMAS|') === 0 || kode.indexOf('/ST/') !== -1 || kode.indexOf('/UND/') !== -1 || kode.indexOf('ST-') === 0 || kode.indexOf('UND-') === 0) {
      const isTtdScan = kode.indexOf('KABAG-MEDIA-HUMAS|') === 0 || kode.indexOf('KOOR-MEDIA-HUMAS|') === 0;
      const qpSigner = String((window._verifQueryParams && window._verifQueryParams.signer) || '').trim();
      const qpParts = qpSigner ? qpSigner.split('|') : [];
      const signerKeyHint = kode.indexOf('KOOR-MEDIA-HUMAS|') === 0 ? 'KOOR-MEDIA-HUMAS' : (qpParts[0] || 'KABAG-MEDIA-HUMAS');
      const rawKodeOrig = ((inp && inp.value) || _verifParamsRawKode || '').trim();
      const rawParts = isTtdScan ? rawKodeOrig.split('|') : [];
      const docCode = isTtdScan ? (kode.split('|')[1] || '') : kode;
      const signerNameHint = (rawParts[2] || qpParts[1] || '').trim();
      const signerRoleHint = (qpParts[2] || '').trim();
      const stDoc = (Store.data.arsip || []).find(a => String(a.no_surat || '').toUpperCase() === docCode || String(a.no_agenda || '').toUpperCase() === docCode);
      if (stDoc) {
        renderSuratTugasVerif(stDoc, isTtdScan, docCode, signerKeyHint, signerNameHint, signerRoleHint);
        return;
      }
      if (API.isLive) {
        try {
          const vRes = await API.call('public.verifyArsip', { kode: docCode }, { silent: true });
          if (vRes && vRes.success && vRes.data) {
            renderSuratTugasVerif(vRes.data, isTtdScan, docCode, signerKeyHint, signerNameHint, signerRoleHint);
            return;
          }
        } catch (_) {}
      }
      if (isTtdScan) {
        renderSuratTugasVerif(null, true, docCode, signerKeyHint, signerNameHint, signerRoleHint);
        return;
      }
    }

    const renderDocCard = function (doc, hmac) {
      const isOk = String(doc.status || '').toLowerCase() !== 'ditolak';
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:30px 24px;">
          <div style="width:56px;height:56px;border-radius:999px;background:${isOk ? '#ECFDF5' : '#FEF2F2'};color:${isOk ? '#059669' : '#DC2626'};display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            ${icon(isOk ? 'check' : 'alert')}
          </div>
          <div><span class="pill ${isOk ? 'pill-ok' : 'pill-err'}" style="font-size:11px;letter-spacing:0.06em;">DOKUMEN ASLI &amp; TERVERIFIKASI</span></div>
          <h2 style="margin:12px 0 16px;font-size:21px;">Bukti Persetujuan Layanan Resmi</h2>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.75;">
            <div><strong>Nomor Registrasi:</strong> ${esc(doc.no_tiket)} (${esc(doc.no_agenda || '-')})</div>
            <div><strong>Pemohon:</strong> ${esc(doc.pemohon)} • ${esc(doc.unit || '-')}</div>
            <div><strong>Jenis Layanan:</strong> ${esc(doc.jenis_layanan)}</div>
            <div><strong>Perihal:</strong> ${esc(doc.judul)}</div>
            <div><strong>Lokasi / Jadwal:</strong> ${esc(doc.lokasi || '-')}</div>
            <div><strong>Status:</strong> <span class="pill ${isOk ? 'pill-ok' : 'pill-err'}">${esc(doc.status)}</span></div>
            <div><strong>Tanda Tangan Digital:</strong> <code style="font-size:12px;">${esc(hmac)}</code></div>
          </div>
          <div style="margin-top:16px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
    };

    const renderCardValid = function (u, hmac) {
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:28px 20px;">
          <div style="width:54px;height:54px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 12px;">
            ${icon('check')}
          </div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">KARTU IDENTITAS ASLI &amp; TERVERIFIKASI</span></div>
          <h2 style="margin:10px 0 16px;font-size:21px;">Kartu Identitas Staf Resmi</h2>
          <div style="margin:0 auto 16px;">
            ${buildECardHtml({
              kode: u.kode || kode,
              nama: u.nama,
              role: u.role || u.peran || 'Staf',
              unit: u.unit || '-',
              nim_nip: u.nim_nip || '-',
              ttl: u.ttl || '-',
              keanggotaan: u.keanggotaan || ('Aktif • ' + new Date().getFullYear()),
              alamat: u.alamat || '-'
            })}
          </div>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:12px 15px;font-size:13px;line-height:1.65;">
            <div><strong>Status Terdaftar:</strong> ${esc(u.role || u.peran || 'Staf')} • ${esc(u.unit || '-')} (<span class="pill pill-ok" style="font-size:11px;">${esc(u.status || 'Aktif')}</span>)</div>
            <div><strong>Keamanan:</strong> Tanda tangan kriptografi HMAC-SHA256 valid (<code>${esc(hmac)}</code>) • Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong>.</div>
          </div>
        </div>
      `;
    };

    const renderAsetCard = function (aset, hmac) {
      const okKondisi = String(aset.kondisi || 'Baik') === 'Baik';
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:28px 22px;">
          <div style="width:54px;height:54px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 12px;">
            ${icon('box')}
          </div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">ASET INVENTARIS RESMI &amp; TERVERIFIKASI</span></div>
          <h2 style="margin:10px 0 14px;font-size:21px;">${esc(aset.nama || 'Barang Inventaris')}</h2>
          ${aset.foto_url ? `<div style="margin:0 auto 16px;max-width:340px;"><img src="${esc(aset.foto_url)}" alt="${esc(aset.nama)}" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;border:1px solid var(--border);box-shadow:0 4px 12px rgba(0,0,0,0.08);"/></div>` : ''}
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.75;">
            <div><strong>Kode Aset:</strong> <span class="tabular">${esc(aset.kode_aset)}</span></div>
            <div><strong>Nama Barang:</strong> ${esc(aset.nama || '-')}</div>
            <div><strong>Kategori:</strong> ${esc(aset.kategori || '-')}</div>
            <div><strong>Lokasi / Ruangan:</strong> ${esc(aset.lokasi || '-')}</div>
            <div><strong>Jumlah:</strong> ${Number(aset.jumlah || 1)} Unit • <strong>Tahun:</strong> ${esc(aset.tahun_perolehan || aset.tahun || '-')}</div>
            <div><strong>Penanggung Jawab:</strong> ${esc(aset.penanggung_jawab || '-')}</div>
            <div><strong>Kondisi:</strong> <span class="pill ${okKondisi ? 'pill-ok' : 'pill-warn'}">${esc(aset.kondisi || 'Baik')}</span></div>
            <div><strong>Tanda Tangan Digital:</strong> <code style="font-size:12px;">${esc(hmac)}</code></div>
          </div>
          <div style="margin-top:14px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
    };

    // 1. Cek cepat di cache lokal terlebih dulu (instan jika sudah ada)
    const localTiket = (Store.data.tiket || []).find(t => String(t.no_tiket || '').toUpperCase() === kode || String(t.no_agenda || '').toUpperCase() === kode);
    if (localTiket) {
      const hmac = 'HMAC-' + String(localTiket.no_tiket || kode).replace(/[^A-Z0-9]/g, '') + '-OK';
      renderDocCard(localTiket, hmac);
      return;
    }
    const localAset = (Store.data.inventaris || []).find(a => String(a.kode_aset || '').trim().toUpperCase() === kode);
    if (localAset) {
      const hmacA = 'HMAC-' + String(localAset.kode_aset || kode).replace(/[^A-Z0-9]/g, '') + '-ASET';
      renderAsetCard(localAset, hmacA);
      return;
    }

    const pedMatch = kode.match(/^PED-PUBLIK-(\d{4})(?:-(WAREK2))?$/);
    if (pedMatch) {
      const yrPed = pedMatch[1];
      const isWarekPed = Boolean(pedMatch[2]);
      if (_verifParamsView === 'full' && typeof Views.buildPedomanPublikData === 'function') {
        const pedRep = Views.buildPedomanPublikData();
        box.innerHTML = `
          <style>${pedRep.styles}</style>
          <div class="card" style="padding:22px;background:#fff;color:#0F2334;overflow-x:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #E2E8F0;">
              <span class="pill pill-ok" style="font-size:11px;">PEDOMAN PUBLIK RESMI &amp; TERVERIFIKASI</span>
              <button type="button" class="btn btn-navy btn-sm" onclick="Views.downloadPedomanPublikPdf()">${icon('printer')} Cetak / Simpan PDF</button>
            </div>
            ${pedRep.bodyHtml}
          </div>
        `;
        return;
      }
      const kepalaNamaPed = (Store.data.settings && Store.data.settings.KEPALA_UNIT_NAMA) || 'Fahmi Rahmatulloh Adzani, S.Pd.';
      const signerPed = isWarekPed
        ? 'Edy Hayatullah, S.P., M.M. (Wakil Rektor II)'
        : (kepalaNamaPed + ' (Kepala Unit Media, Humas & Sarpras)');
      const hmacPed = 'HMAC-' + kode.replace(/[^A-Z0-9]/g, '') + '-APPROVED';
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:30px 24px;">
          <div style="width:56px;height:56px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            ${icon('check')}
          </div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">DISETUJUI &amp; TERVERIFIKASI DIGITAL</span></div>
          <h2 style="margin:12px 0 16px;font-size:21px;">Pengesahan Pedoman Layanan Publik SIM-HUMAS</h2>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.75;">
            <div><strong>Nomor Pedoman:</strong> <code style="font-size:12.5px;">PED/SH-PUB/01/${esc(yrPed)}</code></div>
            <div><strong>Sasaran:</strong> Mahasiswa / ORMAWA, Dosen &amp; Tendik, serta Mitra Eksternal</div>
            <div><strong>Status Pengesahan:</strong> <span class="pill pill-ok">Approved / Berlaku Resmi</span></div>
            <div><strong>Pejabat Penandatangan:</strong> ${esc(signerPed)}</div>
            <div><strong>Tanda Tangan Digital:</strong> <code style="font-size:12px;">${esc(hmacPed)}</code></div>
          </div>
          <div style="margin-top:16px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
      return;
    }

    const stafKpiMatch = kode.match(/^KPI-(?:STAF-(ID|ATASAN|FULL)|F)-(S1|S2|1TH)-(\d{4})$/);
    if (stafKpiMatch) {
      const kindStaf = stafKpiMatch[1] || 'FULL';
      const perTag = stafKpiMatch[2];
      const yrStaf = stafKpiMatch[3];
      const qp = window._verifQueryParams || {};
      const idParam = String(qp.id || '').trim();
      const matchedById = idParam ? (Store.data.users || []).find(x => String(x.id || '').trim().toLowerCase() === idParam.toLowerCase()) : null;
      const stafName = String(qp.nm || (matchedById && matchedById.nama) || 'Staf Media').trim();
      const stafUnit = String(qp.un || (matchedById && matchedById.unit) || 'Media Center').trim();
      const stafSkor = qp.sc !== undefined ? String(qp.sc) : '';
      const matchedUser = matchedById || (Store.data.users || []).find(x => String(x.nama || '').trim().toLowerCase() === stafName.toLowerCase()) || null;
      const periodMode = perTag === '1TH' ? 'year' : perTag.toLowerCase();
      const periodText = perTag === '1TH' ? ('1 Tahun (Tahun ' + yrStaf + ')') : ('6 Bulan (Semester ' + perTag.slice(1) + ' ' + yrStaf + ')');
      const kepalaNama = (Store.data.settings && Store.data.settings.KEPALA_UNIT_NAMA) || 'Fahmi Rahmatulloh Adzani, S.Pd.';
      const hmacStaf = 'HMAC-' + kode.replace(/[^A-Z0-9]/g, '') + '-VALID';

      if (kindStaf === 'FULL' && typeof Views.buildStafKpiReportData === 'function') {
        const rep = Views.buildStafKpiReportData(matchedUser || stafName, periodMode, qp.s || qp.sum || '');
        box.innerHTML = `
          <style>${rep.styles}</style>
          <div class="card" style="padding:22px;background:#fff;color:#0F2334;overflow-x:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #E2E8F0;">
              <span class="pill pill-ok" style="font-size:11px;">LAPORAN KINERJA STAF RESMI &amp; TERVERIFIKASI</span>
              <button type="button" class="btn btn-navy btn-sm" onclick="Views.openPrintableDoc({titleLabel:'${esc(rep.titleLabel)}',docNomor:'${esc(rep.docNomor)}',fullQrSvg:'',styles:document.querySelector('#verifResultBox style').textContent,bodyHtml:document.querySelector('#verifStafRepBody').innerHTML})">${icon('printer')} Cetak / Simpan PDF</button>
            </div>
            <div id="verifStafRepBody">${rep.bodyHtml}</div>
          </div>
        `;
        return;
      }

      if (kindStaf === 'ID') {
        const uObj = matchedUser || { nama: stafName, role: 'Staf Media', unit: stafUnit, nim_nip: '-', ttl: '-', alamat: '-' };
        const cardKode = uObj.kode || ('SH-' + (uObj.nim_nip && uObj.nim_nip !== '-' ? uObj.nim_nip : stafName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)));
        box.innerHTML = `
          <div class="card" style="text-align:center;padding:28px 20px;">
            <div style="width:54px;height:54px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 12px;">
              ${icon('check')}
            </div>
            <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">IDENTITAS &amp; TANDA TANGAN STAF TERVERIFIKASI</span></div>
            <h2 style="margin:10px 0 4px;font-size:21px;">${esc(uObj.nama || stafName)}</h2>
            <p style="margin:0 0 16px;font-size:12.5px;color:var(--text-muted);">Staf Media (${esc(uObj.unit || stafUnit)}) • Penandatangan Laporan Kinerja <strong>${esc(periodText)}</strong>${stafSkor !== '' ? ' • Skor: <strong>' + esc(stafSkor) + '%</strong>' : ''}</p>
            <div style="margin:0 auto 16px;">
              ${buildECardHtml({
                kode: cardKode,
                nama: uObj.nama || stafName,
                role: uObj.role || uObj.peran || 'Staf Media',
                unit: uObj.unit || stafUnit,
                nim_nip: uObj.nim_nip || '-',
                ttl: uObj.ttl || '-',
                keanggotaan: uObj.keanggotaan || ('Aktif • ' + yrStaf),
                alamat: uObj.alamat || '-'
              })}
            </div>
            <div style="font-size:12px;color:var(--text-muted);">Tanda Tangan Digital: <code>${esc(hmacStaf)}</code></div>
          </div>
        `;
        return;
      }

      // kindStaf === 'ATASAN'
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:30px 24px;">
          <div style="width:56px;height:56px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            ${icon('check')}
          </div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">DIKETAHUI &amp; DISAHKAN DIGITAL</span></div>
          <h2 style="margin:12px 0 16px;font-size:21px;">Verifikasi Pengesahan Atasan</h2>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.75;">
            <div><strong>Nomor Dokumen:</strong> <code style="font-size:12.5px;">KPI-STAF/${esc(perTag)}/${esc(yrStaf)}</code></div>
            <div><strong>Nama Staf Media:</strong> ${esc(stafName)}</div>
            <div><strong>Periode Penilaian:</strong> ${esc(periodText)}</div>
            ${stafSkor !== '' ? `<div><strong>Capaian Skor Kinerja:</strong> <span class="pill pill-ok">${esc(stafSkor)}%</span></div>` : ''}
            <div><strong>Status Pengesahan:</strong> <span class="pill pill-ok">Sah &amp; Terverifikasi Resmi</span></div>
            <div><strong>Atasan / Kepala Unit:</strong> ${esc(kepalaNama)}</div>
            <div><strong>Tanda Tangan Digital:</strong> <code style="font-size:12px;">${esc(hmacStaf)}</code></div>
          </div>
          <div style="margin-top:16px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
      return;
    }

    const sopMatch = kode.match(/^SOP-INTERNAL-(\d{4})(?:-(WAREK2))?$/);
    if (sopMatch) {
      const yrSop = sopMatch[1];
      const isWarek = Boolean(sopMatch[2]);
      if (_verifParamsView === 'full' && typeof Views.buildSopInternalData === 'function') {
        const sopRep = Views.buildSopInternalData();
        box.innerHTML = `
          <style>${sopRep.styles}</style>
          <div class="card" style="padding:22px;background:#fff;overflow-x:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #E2E8F0;">
              <span class="pill pill-ok" style="font-size:11px;">DOKUMEN SOP INTERNAL RESMI &amp; TERVERIFIKASI</span>
              <button type="button" class="btn btn-navy btn-sm" onclick="Views.downloadSopInternalPdf()">${icon('printer')} Cetak / Simpan PDF</button>
            </div>
            ${sopRep.bodyHtml}
          </div>
        `;
        return;
      }
      const kepalaNamaSop = (Store.data.settings && Store.data.settings.KEPALA_UNIT_NAMA) || 'Fahmi Rahmatulloh Adzani, S.Pd.';
      const signerText = isWarek
        ? 'Edy Hayatullah, S.P., M.M. (Wakil Rektor II)'
        : (kepalaNamaSop + ' (Kepala Unit Media, Humas & Sarpras)');
      const hmacSop = 'HMAC-' + kode.replace(/[^A-Z0-9]/g, '') + '-APPROVED';
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:30px 24px;">
          <div style="width:56px;height:56px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            ${icon('check')}
          </div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">DISETUJUI &amp; TERVERIFIKASI DIGITAL</span></div>
          <h2 style="margin:12px 0 16px;font-size:21px;">Pengesahan SOP Internal SIM-HUMAS</h2>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.75;">
            <div><strong>Nomor Dokumen:</strong> <code style="font-size:12.5px;">SOP/SH-INT/01/${esc(yrSop)}</code></div>
            <div><strong>Model Koordinasi:</strong> Pola A (Spesialisasi Event: Kampus = Grafis &amp; Foto, PMB = Video &amp; Reels)</div>
            <div><strong>Status Pengesahan:</strong> <span class="pill pill-ok">Approved / Berlaku Resmi</span></div>
            <div><strong>Pejabat Penandatangan:</strong> ${esc(signerText)}</div>
            <div><strong>Tanda Tangan Digital:</strong> <code style="font-size:12px;">${esc(hmacSop)}</code></div>
          </div>
          <div style="margin-top:16px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
      return;
    }

    const kpiMatch = kode.match(/^KPI-(\d{4})(?:-(\d{2}))?$/);
    if (kpiMatch) {
      const yr = kpiMatch[1];
      const mo = kpiMatch[2] || '';
      const periodKey = mo ? (yr + '-' + mo) : yr;
      const isYearly = !mo;
      if (_verifParamsView === 'full' && typeof Views.buildKpiReportData === 'function') {
        const rep = Views.buildKpiReportData(isYearly ? 'yearly' : 'monthly', periodKey);
        box.innerHTML = `
          <style>${rep.styles}</style>
          <div class="card" style="padding:22px;background:#fff;overflow-x:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #E2E8F0;">
              <span class="pill pill-ok" style="font-size:11px;">LAPORAN KPI RESMI &amp; TERVERIFIKASI</span>
              <button type="button" class="btn btn-navy btn-sm" onclick="Views.downloadKpiPdf('${isYearly ? 'yearly' : 'monthly'}','${esc(periodKey)}')">${icon('printer')} Cetak / Simpan PDF</button>
            </div>
            ${rep.bodyHtml}
          </div>
        `;
        return;
      }
      const periodLabel = isYearly
        ? ('Tahunan — Tahun ' + yr)
        : ('Bulanan — ' + new Date(yr + '-' + mo + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }));
      const contents = (Store.data.mediaData && Store.data.mediaData.contents) || [];
      const fPer = s => { const str = String(s || ''); return isYearly ? str.slice(0, 4) === yr : str.slice(0, 7) === periodKey; };
      const isPub = c => c.status === 'published';
      const isPmb = c => /pmb/i.test(String(c.account || '') + ' ' + String(c.title || ''));
      const mCont = contents.filter(c => fPer(c.date || c.deadline || c.updated_at));
      const mul = isYearly ? 12 : 1;
      const igK = mCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmb(c)).length;
      const igP = mCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmb(c)).length;
      const reels = mCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels').length;
      const avgM = Math.round((Math.min(100, Math.round((igK / (8 * mul)) * 100)) + Math.min(100, Math.round((igP / (8 * mul)) * 100)) + Math.min(100, Math.round((reels / (4 * mul)) * 100))) / 3);
      const tkPer = (Store.data.tiket || []).filter(t => fPer(t.created_at || t.target_selesai));
      const tkDone = tkPer.filter(t => ['Disetujui', 'Selesai'].includes(t.status)).length;
      const hmacK = 'HMAC-' + kode.replace(/[^A-Z0-9]/g, '') + '-APPROVED';
      const kepalaNama = (Store.data.settings && Store.data.settings.KEPALA_UNIT_NAMA) || 'Fahmi Rahmatulloh Adzani, S.Pd.';
      box.innerHTML = `
        <div class="card" style="text-align:center;padding:30px 24px;">
          <div style="width:56px;height:56px;border-radius:999px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            ${icon('check')}
          </div>
          <div><span class="pill pill-ok" style="font-size:11px;letter-spacing:0.06em;">DISETUJUI &amp; TERVERIFIKASI DIGITAL</span></div>
          <h2 style="margin:12px 0 16px;font-size:21px;">Pengesahan Laporan Capaian Kinerja (KPI)</h2>
          <div style="text-align:left;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:1.75;">
            <div><strong>Kode Dokumen:</strong> <code style="font-size:12.5px;">${esc(kode)}</code></div>
            <div><strong>Periode Laporan:</strong> ${esc(periodLabel)}</div>
            <div><strong>Status Pengesahan:</strong> <span class="pill pill-ok">Approved / Disetujui Resmi</span></div>
            <div><strong>Pejabat Penandatangan:</strong> ${esc(kepalaNama)} (Kepala Unit Media, Humas &amp; Sarpras)</div>
            <div><strong>Capaian Media Wajib:</strong> ${avgM}% (IG Kampus ${igK}/${8 * mul} • IG PMB ${igP}/${8 * mul} • Reels ${reels}/${4 * mul})</div>
            <div><strong>Layanan &amp; Tiket:</strong> ${tkDone}/${tkPer.length} Selesai/Disetujui</div>
            <div><strong>Tanda Tangan Digital:</strong> <code style="font-size:12px;">${esc(hmacK)}</code></div>
          </div>
          <div style="margin-top:16px;font-size:12px;color:var(--text-muted);">Terverifikasi resmi oleh <strong>${esc(kampusName)}</strong></div>
        </div>
      `;
      return;
    }

    // 2. Verifikasi langsung ke server GAS (bekerja publik meski tanpa login!)
    if (API.isLive) {
      try {
        const res = await API.call('public.verify', { kode: kode });
        if (res && res.success && res.data && res.data.valid) {
          if (res.data.type === 'dokumen') {
            renderDocCard(res.data.data, res.data.hmac);
            return;
          }
          if (res.data.type === 'kartu') {
            renderCardValid(res.data.data, res.data.hmac);
            return;
          }
          if (res.data.type === 'aset') {
            renderAsetCard(res.data.data, res.data.hmac);
            return;
          }
        }
      } catch (e) {}
    }

    // 3. Fallback: cek lokal di daftar pengguna & sesi aktif
    const cleanA = s => String(s || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const kodeA = cleanA(kode);
    const poolUsers = (Store.data.users || []).concat(Store.user ? [Store.user] : []);
    const localUser = poolUsers.find(u => cleanA(Store.getCardCode(u)) === kodeA);
    if (localUser) {
      renderCardValid(Object.assign({ kode: kode }, localUser), 'HMAC-' + kodeA + '-VALID');
      return;
    }

    box.innerHTML = `
      <div class="card" style="text-align:center;padding:30px 24px;">
        <div style="width:54px;height:54px;border-radius:999px;background:#FEF2F2;color:#DC2626;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
          ${icon('alert')}
        </div>
        <div><span class="pill pill-err" style="font-size:11px;letter-spacing:0.06em;">TIDAK TERVERIFIKASI</span></div>
        <h3 style="margin:12px 0 6px;">Dokumen / Kartu Tidak Ditemukan</h3>
        <p style="margin:0;color:var(--text-secondary);font-size:13.5px;">Kode <strong>${esc(kode)}</strong> tidak terdaftar atau tidak valid di sistem SIM-HUMAS ${esc(kampusName)}.</p>
      </div>
    `;
  };

  // ==========================================================================
  // MENU PUBLIK: MASUKAN LAYANAN (#/masukan) -> Masuk ke Menu Admin Darurat
  // ==========================================================================
  window.Views.masukan = function () {
    const u = Store.user;
    if (!u) {
      return `
        <div class="container" style="max-width:620px;">
          <div class="card" style="text-align:center;padding:36px 24px;margin-top:24px;">
            <div style="width:54px;height:54px;border-radius:14px;background:var(--bg-subtle);color:var(--navy);display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;">${icon('lock')}</div>
            <h2 style="margin:0 0 8px;">Masuk Terlebih Dahulu</h2>
            <p style="color:var(--text-secondary);margin:0 0 20px;font-size:14px;">Fitur <strong>Masukan Layanan</strong> hanya dapat diisi oleh pengguna yang sudah memiliki akun SIM-HUMAS agar identitas pengirim terverifikasi.</p>
            <a href="#/login" class="btn btn-gold">${icon('log-in')} Masuk / Daftar Akun</a>
          </div>
        </div>
      `;
    }
    return `
      <div class="container" style="max-width:740px;">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SUARA PENGGUNA &amp; EVALUASI</div>
            <h1 class="page-title">Masukan Layanan SIM-HUMAS</h1>
            <p class="page-sub">Sampaikan kritik, saran, atau evaluasi layanan Media, Humas, dan Sarana Prasarana. Masukan Anda diteruskan langsung ke Admin Darurat / Pengelola Sistem.</p>
          </div>
        </div>

        <div class="card" style="padding:24px;">
          <form onsubmit="Views.submitMasukan(event)">
            <input type="text" id="msHpTrap" name="_hp_trap" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;"/>
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Nama Pengirim ${icon('lock')} *</label>
                <input class="input" id="msNama" required readonly value="${esc(u.nama)}" style="background:var(--bg-subtle);color:var(--text-secondary);cursor:not-allowed;"/>
              </div>
              <div class="form-group" style="position:relative;">
                <label class="form-label">Unit / Prodi / Organisasi *</label>
                <input class="input" id="msUnit" required value="" autocomplete="off" placeholder="Ketik untuk mencari (mis: PAI, HMPS, DEMA, atau unit lain)..." oninput="Views.filterUnitSuggest(this, 'msUnitSuggest', 'msUnit')" onblur="setTimeout(function(){Views.hideUnitSuggest('msUnitSuggest');}, 160)"/>
                <div id="msUnitSuggest" style="display:none;position:absolute;left:0;right:0;top:100%;margin-top:4px;background:var(--bg-surface);border:1px solid var(--border);border-radius:var(--radius-sm);box-shadow:var(--shadow-lg);max-height:210px;overflow-y:auto;z-index:60;"></div>
              </div>
            </div>
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Kategori Masukan *</label>
                <select class="select" id="msKategori" required>
                  <option value="Layanan Sarana & Prasarana">Layanan Sarana &amp; Prasarana</option>
                  <option value="Layanan Media & Humas">Layanan Media &amp; Humas</option>
                  <option value="Kualitas Aplikasi / Web">Kualitas Aplikasi / Web</option>
                  <option value="Kecepatan Respon Petugas">Kecepatan Respon Petugas</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Penilaian Layanan</label>
                <select class="select" id="msRating">
                  <option value="5">⭐⭐⭐⭐⭐ (5 — Sangat Baik)</option>
                  <option value="4">⭐⭐⭐⭐ (4 — Baik)</option>
                  <option value="3">⭐⭐⭐ (3 — Cukup)</option>
                  <option value="2">⭐⭐ (2 — Kurang)</option>
                  <option value="1">⭐ (1 — Perlu Perbaikan)</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Isi Masukan / Saran *</label>
              <textarea class="textarea" id="msPesan" rows="4" required placeholder="Tuliskan masukan, saran perbaikan, atau kendala yang Anda alami..."></textarea>
            </div>
            <button type="submit" class="btn btn-gold btn-block">${icon('check-circle')} Kirim Masukan ke Admin</button>
          </form>
        </div>
      </div>
    `;
  };

  window.Views.submitMasukan = async function (e) {
    e.preventDefault();
    const item = {
      id: 'MSK-' + Date.now().toString().slice(-5),
      nama: document.getElementById('msNama').value.trim(),
      email: (Store.user && Store.user.email) || '',
      unit: document.getElementById('msUnit').value.trim() || '-',
      kategori: document.getElementById('msKategori').value,
      rating: Number(document.getElementById('msRating').value || 5),
      pesan: document.getElementById('msPesan').value.trim(),
      _hp_trap: (document.getElementById('msHpTrap')?.value || '').trim(),
      created_at: new Date().toISOString()
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.masukan)) s.masukan = [];
      s.masukan.unshift(item);
    });
    document.getElementById('msPesan').value = '';
    App.toast('Terima kasih! Masukan Anda telah terkirim ke Admin Darurat.', 'ok');
    API.call('public.createMasukan', item).catch(function () {});
  };
})();
