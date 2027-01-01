/**
 * ============================================================================
 * SIM-HUMAS — Views: Inventaris & QR Aset, Papan Pemeliharaan (Kanban),
 *             Jadwal & Booking Fasilitas, & Procurement Management
 * ============================================================================
 */
window.Views = window.Views || {};

(function () {
  const esc = function (s) { return window.UIHelpers.esc(s); };
  const pill = function (s) { return window.UIHelpers.statusPill(s); };

  function rp(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); }

  // Generator SVG QR Code Asli (qrcode-generator, js/vendor/qrcode.min.js) — bisa dipindai kamera HP
  function makeQrSvg(code) {
    try {
      if (typeof qrcode === 'function') {
        const qr = qrcode(0, 'M');
        qr.addData(String(code));
        qr.make();
        const n = qr.getModuleCount();
        const q = 2;
        let d = '';
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (qr.isDark(r, c)) d += `M${c + q},${r + q}h1v1h-1z`;
          }
        }
        const vb = n + q * 2;
        return `<svg width="168" height="168" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges" style="background:#fff;padding:6px;border:1px solid var(--border);border-radius:10px;"><path d="${d}" fill="#0B2945"/></svg>`;
      }
    } catch (e) {}
    let hash = 2166136261;
    for (let i = 0; i < code.length; i++) {
      hash ^= code.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const size = 21, cell = 7;
    let rects = '';
    function finder(ox, oy) {
      let s = `<rect x="${ox * cell}" y="${oy * cell}" width="${7 * cell}" height="${7 * cell}" fill="#0B2945"/>`;
      s += `<rect x="${(ox + 1) * cell}" y="${(oy + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#FFFFFF"/>`;
      s += `<rect x="${(ox + 2) * cell}" y="${(oy + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#0B2945"/>`;
      return s;
    }
    rects += finder(0, 0) + finder(size - 7, 0) + finder(0, size - 7);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if ((x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8)) continue;
        hash = Math.imul(hash ^ (x * 31 + y * 17), 16777619);
        if ((hash >>> 0) % 2 === 0) {
          rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="#0B2945"/>`;
        }
      }
    }
    return `<svg width="${size * cell}" height="${size * cell}" viewBox="0 0 ${size * cell} ${size * cell}" style="background:#fff;padding:10px;border:1px solid var(--border);border-radius:10px;">${rects}</svg>`;
  }

  // --------------------------------------------------------------------------
  // 1. INVENTARIS & MANAJEMEN ASET (Sesuai Stitch #13)
  // --------------------------------------------------------------------------
  let _recapPage = 1;
  let _asetPage = 1;
  const RECAP_PER_PAGE = 8;
  const ASET_PER_PAGE = 10;

  function buildPaginationHtml(page, totalPages, onClickFn) {
    if (totalPages <= 1) return '';
    const btns = [];
    const pushBtn = function (p, label, active, disabled) {
      if (disabled) {
        btns.push(`<button type="button" class="btn btn-outline btn-xs" disabled style="opacity:.45;cursor:not-allowed;">${label}</button>`);
      } else if (active) {
        btns.push(`<button type="button" class="btn btn-gold btn-xs" style="min-width:30px;font-weight:700;">${label}</button>`);
      } else {
        btns.push(`<button type="button" class="btn btn-outline btn-xs" style="min-width:30px;" onclick="${onClickFn}(${p})">${label}</button>`);
      }
    };
    pushBtn(page - 1, '‹', false, page <= 1);
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
      if (page < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    pages.forEach(function (p) {
      if (p === '...') btns.push(`<span style="padding:0 4px;color:var(--text-muted);font-size:12px;">...</span>`);
      else pushBtn(p, String(p), p === page, false);
    });
    pushBtn(page + 1, '›', false, page >= totalPages);
    return `<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">${btns.join('')}</div>`;
  }

  window.Views.setRecapPage = function (p) {
    _recapPage = Math.max(1, Number(p) || 1);
    Views.renderRecapCards();
  };

  window.Views.setAsetPage = function (p) {
    _asetPage = Math.max(1, Number(p) || 1);
    Views.renderAsetRows(false);
  };

  function normKey(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function buildAcUnitMap() {
    const map = {};
    (Store.data.fasilitas || []).forEach(function (r) {
      if (String(r.jenis || '').toLowerCase() !== 'ruangan') return;
      getAcUnits(r).forEach(function (u) {
        if (!u.kode_aset) return;
        if (!map[u.kode_aset] || (!map[u.kode_aset].merk && u.merk)) map[u.kode_aset] = u;
      });
    });
    return map;
  }

  // Kelompokkan aset berdasarkan Nama + Merek (spasi/huruf besar/kecil/tanda baca diabaikan: "Midea 1 PK" = "MIDEA 1PK")
  function buildAssetGroups() {
    const unitMap = buildAcUnitMap();
    const groups = {};
    (Store.data.inventaris || []).forEach(function (a) {
      const u = unitMap[a.kode_aset];
      const merek = String(a.merek || (u && u.merk) || '').trim();
      const label = String(a.label || (u && u.label) || '').trim();
      const rawNama = String(a.nama || 'Aset').trim();
      const acNormM = rawNama.match(/^AC\s+\d+[A-Za-z]?\s*-\s*(.+)$/i);
      const dispNama = acNormM ? (/^ac\b/i.test(acNormM[1]) ? acNormM[1].trim() : ('AC ' + acNormM[1].trim())) : rawNama;
      const key = normKey(dispNama || 'Aset') + '|' + normKey(merek);
      let g = groups[key];
      if (!g) g = groups[key] = { key: key, nama: dispNama || 'Aset', kategori: a.kategori, spell: {}, total: 0, baik: 0, rusak: 0, nilai: 0, rooms: {}, items: [], foto: '' };
      if (merek) g.spell[merek] = (g.spell[merek] || 0) + 1;
      const q = Math.max(1, Number(a.jumlah || 1));
      g.total += q;
      if (a.kondisi === 'Baik') g.baik += q; else g.rusak += q;
      g.nilai += Number(a.harga || 0) * q;
      const rm = String(a.lokasi || '-').trim();
      if (!g.rooms[rm]) g.rooms[rm] = { unit: 0, baik: 0, rusak: 0, nilai: 0, kodes: [], labels: [] };
      const R = g.rooms[rm];
      R.unit += q;
      if (a.kondisi === 'Baik') R.baik += q; else R.rusak += q;
      R.nilai += Number(a.harga || 0) * q;
      R.kodes.push(a.kode_aset);
      if (label) R.labels.push(label);
      g.items.push(a);
      if (!g.foto) g.foto = a.foto_url || (u && u.foto_url) || '';
    });
    Object.keys(groups).forEach(function (k) {
      const g = groups[k];
      const sp = Object.keys(g.spell).sort(function (x, y) { return g.spell[y] - g.spell[x]; });
      g.merek = sp[0] || '';
      g.keluar = penOutQty(k);
    });
    return groups;
  }

  // Daftar merek yang sudah ada (untuk saran ketik) + penyeragaman ejaan otomatis
  window.Views.getMerekOptions = function () {
    const groups = buildAssetGroups();
    const out = [];
    Object.keys(groups).forEach(function (k) { if (groups[k].merek) out.push(groups[k].merek); });
    return out.sort(function (a, b) { return a.localeCompare(b); });
  };
  window.Views.canonMerek = function (raw) {
    const v = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!v) return '';
    const nk = normKey(v);
    const found = Views.getMerekOptions().find(function (m) { return normKey(m) === nk; });
    return found || v;
  };

  window.Views.renderRecapCards = function () {
    const gridEl = document.getElementById('recapCardsGrid');
    const pagEl = document.getElementById('recapPagination');
    if (!gridEl) return;
    const groups = buildAssetGroups();
    const q = (document.getElementById('recapSearch')?.value || '').trim().toLowerCase();
    const allRecap = Object.keys(groups).map(k => groups[k]).sort((a, b) => b.total - a.total);
    const filtered = q ? allRecap.filter(rc => (rc.nama + ' ' + rc.merek).toLowerCase().includes(q) || Object.keys(rc.rooms).some(r => r.toLowerCase().includes(q))) : allRecap;
    const totalPages = Math.max(1, Math.ceil(filtered.length / RECAP_PER_PAGE));
    if (_recapPage > totalPages) _recapPage = totalPages;
    const start = (_recapPage - 1) * RECAP_PER_PAGE;
    const slice = filtered.slice(start, start + RECAP_PER_PAGE);

    gridEl.innerHTML = slice.length ? slice.map(rc => {
      const rKeys = Object.keys(rc.rooms);
      const shownRooms = rKeys.slice(0, 3).map(r => esc(r) + ' (' + rc.rooms[r].unit + ')').join(', ');
      const extraRooms = rKeys.length > 3 ? ` <strong style="color:var(--navy);">+${rKeys.length - 3} ruang</strong>` : '';
      const allRoomsTitle = rKeys.map(r => r + ' (' + rc.rooms[r].unit + ')').join(', ');
      const thumb = rc.foto
        ? `<img src="${esc(rc.foto)}" alt="${esc(rc.nama)}" style="width:44px;height:44px;object-fit:cover;border-radius:8px;border:1px solid var(--border);flex-shrink:0;"/>`
        : `<div title="Belum ada foto" style="width:44px;height:44px;border-radius:8px;background:var(--bg-surface);border:1px dashed var(--border);display:flex;align-items:center;justify-content:center;color:var(--text-muted);flex-shrink:0;">${icon('camera')}</div>`;
      return `
        <div onclick="Views.openRecapDetailModal('${esc(rc.key)}')" title="Klik untuk melihat rincian semua ruangan" style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;padding:10px 12px;cursor:pointer;transition:border-color .15s;display:flex;gap:10px;align-items:flex-start;">
          ${thumb}
          <div style="min-width:0;flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div style="min-width:0;">
                <strong style="font-size:13.5px;line-height:1.3;display:block;">${esc(rc.nama)}</strong>
                ${rc.merek ? `<small style="display:block;color:var(--navy);font-weight:700;">${esc(rc.merek)}</small>` : ''}
              </div>
              <span class="pill pill-info tabular" style="font-size:11px;flex-shrink:0;">${rc.total} Unit</span>
            </div>
            ${rc.keluar ? `<small style="display:block;color:var(--warn-text);font-weight:700;margin-top:2px;">🚚 ${rc.keluar} unit sedang di luar ruangan</small>` : ''}
            <small style="display:block;color:var(--text-muted);margin-top:2px;">Baik: ${rc.baik} • Rusak: ${rc.rusak}</small>
            <small title="${esc(allRoomsTitle)}" style="display:block;color:var(--text-secondary);margin-top:4px;font-size:11px;line-height:1.35;">Lokasi: ${shownRooms}${extraRooms} <span style="color:var(--warn-text);font-weight:700;">(Klik detail)</span></small>
          </div>
        </div>
      `;
    }).join('') : '<div style="grid-column:1/-1;padding:12px;color:var(--text-muted);font-size:13px;">Tidak ada jenis barang yang cocok.</div>';

    if (pagEl) {
      pagEl.innerHTML = filtered.length > RECAP_PER_PAGE
        ? `<small style="color:var(--text-muted);">Halaman ${_recapPage} dari ${totalPages} (${filtered.length} jenis barang)</small>${buildPaginationHtml(_recapPage, totalPages, 'Views.setRecapPage')}`
        : `<small style="color:var(--text-muted);">Menampilkan ${filtered.length} jenis barang</small>`;
      const swipeBox = pagEl.closest('.card') || pagEl.parentElement;
      if (swipeBox) {
        if (_recapPage > 1) swipeBox.setAttribute('data-swipe-prev', 'Views.setRecapPage(' + (_recapPage - 1) + ')');
        else swipeBox.removeAttribute('data-swipe-prev');
        if (_recapPage < totalPages) swipeBox.setAttribute('data-swipe-next', 'Views.setRecapPage(' + (_recapPage + 1) + ')');
        else swipeBox.removeAttribute('data-swipe-next');
      }
    }
  };

  window.Views.openRecapDetailModal = function (groupKey) {
    const groups = buildAssetGroups();
    let g = groups[groupKey];
    if (!g) {
      const nk = normKey(groupKey);
      g = Object.keys(groups).map(k => groups[k]).find(x => x.key.split('|')[0] === nk);
    }
    if (!g) return;
    const roomRows = Object.keys(g.rooms).map(k => Object.assign({ ruang: k }, g.rooms[k])).sort((a, b) => b.unit - a.unit);
    const displayNama = g.nama + (g.merek ? ' — ' + g.merek : '');
    const sharedPhoto = g.foto;
    const gk = esc(g.key);
    App.openModal('Rincian Sebaran Ruangan — ' + displayNama, `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;background:var(--bg-subtle);margin-bottom:12px;flex-wrap:wrap;">
        <div><strong>Total: ${g.total} Unit</strong> (${roomRows.length} ruangan)</div>
        <div style="color:var(--warn-text);font-weight:700;">Total Nilai: ${rp(g.nilai)}</div>
      </div>
      <div style="display:block;width:100%;padding:12px 14px;border:1px solid var(--border);border-radius:10px;margin-bottom:12px;background:var(--bg-surface);">
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:10px;">
          ${sharedPhoto ? `<img id="recapSharedImg" src="${esc(sharedPhoto)}" alt="${esc(displayNama)}" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--border);flex-shrink:0;"/>` : `<div id="recapSharedPlaceholder" style="width:72px;height:72px;border-radius:8px;background:var(--bg-subtle);display:flex;align-items:center;justify-content:center;color:var(--text-muted);flex-shrink:0;">${icon('box')}</div>`}
          <div style="min-width:0;flex:1;">
            <strong style="font-size:13.5px;display:block;line-height:1.35;">Foto Resmi Barang (Sinkron ${roomRows.length} Ruangan)</strong>
            <small style="color:var(--text-muted);display:block;margin-top:3px;line-height:1.45;">Sekali foto, seluruh <b>${esc(displayNama)}</b> (${g.total} unit di ${roomRows.length} ruangan) memakai foto ini &amp; tampil saat QR discan.</small>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;width:100%;">
          <input type="file" id="recapPhotoFile" accept="image/*" style="display:none;" onchange="Views.onSharedAsetPhotoFile(this, '${gk}')"/>
          <input type="file" id="recapPhotoCam" accept="image/*" capture="environment" style="display:none;" onchange="Views.onSharedAsetPhotoFile(this, '${gk}')"/>
          <button type="button" class="btn btn-outline btn-xs" style="flex:1;min-width:120px;justify-content:center;" onclick="document.getElementById('recapPhotoFile').click()">${icon('upload')} Upload Gambar</button>
          <button type="button" class="btn btn-navy btn-xs" style="flex:1;min-width:120px;justify-content:center;" onclick="document.getElementById('recapPhotoCam').click()">${icon('camera')} Input Kamera</button>
        </div>
      </div>
      ${penPanelHtml(g)}
      <div class="table-wrap" style="border:1px solid var(--border);border-radius:10px;">
        <table class="data-table" style="font-size:12.5px;">
          <thead><tr><th>Ruangan / Lokasi</th><th>Jumlah</th><th>Baik / Rusak</th><th>Nilai Aset</th><th>Kode Aset</th></tr></thead>
          <tbody>
            ${roomRows.map(r => `
              <tr>
                <td><strong>${esc(r.ruang)}</strong>${r.labels.length ? `<small style="display:block;color:var(--text-muted);">${esc(r.labels.slice(0, 4).join(', '))}${r.labels.length > 4 ? ' +' + (r.labels.length - 4) : ''}</small>` : ''}</td>
                <td class="tabular"><span class="pill pill-info">${r.unit} Unit</span></td>
                <td><span style="color:var(--ok-text,#15803D);">${r.baik} Baik</span>${r.rusak ? ` • <span style="color:var(--err-text,#B42318);">${r.rusak} Rusak</span>` : ''}</td>
                <td class="tabular">${rp(r.nilai)}</td>
                <td><small style="color:var(--text-muted);">${esc(r.kodes.slice(0, 3).join(', '))}${r.kodes.length > 3 ? ' +' + (r.kodes.length - 3) : ''}</small></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="App.closeModal();var s=document.getElementById('asetSearch');if(s){s.value='${esc(g.nama)}';Views.renderAsetRows(true);s.scrollIntoView({behavior:'smooth'});}">Filter di Daftar Aset</button>
    `);
  };

  window.Views.onSharedAsetPhotoFile = function (inp, groupKey) {
    const file = inp && inp.files && inp.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return App.toast('Ukuran gambar maksimal 5 MB.', 'err');
    const g0 = buildAssetGroups()[groupKey];
    if (!g0) return;
    const kodes = g0.items.map(a => a.kode_aset).filter(Boolean);
    const kodeSet = {};
    kodes.forEach(k => { kodeSet[k] = true; });
    const applyPhoto = function (url) {
      Store.mutate(function (s) {
        (s.inventaris || []).forEach(function (a) { if (kodeSet[a.kode_aset]) a.foto_url = url; });
        (s.fasilitas || []).forEach(function (r) {
          if (String(r.jenis || '').toLowerCase() !== 'ruangan') return;
          let changed = false;
          const units = getAcUnits(r);
          units.forEach(function (u) { if (u.kode_aset && kodeSet[u.kode_aset]) { u.foto_url = url; changed = true; } });
          if (changed) r.ac_units = units;
        });
      });
    };
    const reader = new FileReader();
    reader.onload = async function () {
      const dataUrl = String(reader.result || '');
      applyPhoto(dataUrl);
      App.toast('Foto untuk ' + kodes.length + ' entri aset disimpan! Mengunggah ke Drive...', 'ok');
      Views.openRecapDetailModal(groupKey);
      App.rerenderActive();
      try {
        const res = await API.call('aset.setPhotoByName', {
          nama: g0.nama,
          kodes: kodes,
          fileBase64: dataUrl,
          fileName: 'aset-' + groupKey.replace(/[^a-z0-9]/g, '_') + '.jpg',
          fileMime: file.type || 'image/jpeg'
        }, { silent: true });
        if (res && res.success && res.data && res.data.foto_url) applyPhoto(res.data.foto_url);
      } catch (e) {}
    };
    reader.readAsDataURL(file);
  };

  // ==========================================================================
  // PENEMPATAN SEMENTARA (Aset Bergerak: kursi acara, dll) + VALIDASI RUANGAN
  // ==========================================================================
  function penActive() { return (Store.data.penempatan || []).filter(p => String(p.status) === 'Keluar'); }
  function penOutQty(key) { return penActive().filter(p => String(p.group_key) === key).reduce((s, p) => s + Number(p.jumlah || 0), 0); }
  function todayIsoStr() { return new Date().toISOString().slice(0, 10); }
  function canManagePen() { return ['Super Admin', 'Kepala Unit', 'Staf Sarpras'].indexOf(Store.role) > -1 || !!(Store.user && Store.user.darurat); }

  function penRowHtml(p, groupKey) {
    const today = todayIsoStr();
    const late = p.tgl_kembali_est && String(p.tgl_kembali_est) < today;
    return `
      <div style="padding:8px 10px;border-radius:9px;border:1px solid ${late ? '#fca5a5' : 'var(--border-light)'};background:${late ? 'var(--err-bg,#fee2e2)' : 'var(--bg-surface)'};font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div style="min-width:0;flex:1 1 200px;">
          <strong>${esc(p.acara)}</strong> <span class="pill pill-info" style="font-size:10.5px;">${Number(p.jumlah || 0)} unit</span>
          ${late ? '<span class="pill pill-err" style="font-size:10.5px;">Lewat tanggal kembali</span>' : ''}
          <small style="display:block;color:var(--text-muted);margin-top:2px;">📍 ${esc(p.tujuan)} • 📅 ${esc(p.tgl_keluar)}${p.tgl_kembali_est ? ' → ' + esc(p.tgl_kembali_est) : ''} • 👤 ${esc(p.pj || '-')}</small>
        </div>
        ${canManagePen() ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.openReturnPenempatanModal('${esc(p.id)}','${esc(groupKey || '')}')">✔ Cek Kembali</button>` : ''}
      </div>`;
  }

  function penPanelHtml(g) {
    const act = penActive().filter(p => String(p.group_key) === g.key);
    const hist = (Store.data.penempatan || []).filter(p => String(p.group_key) === g.key && String(p.status) !== 'Keluar').slice().reverse().slice(0, 4);
    const out = g.keluar || 0;
    return `
      <div style="padding:12px 14px;border:1px solid var(--border);border-radius:10px;margin-bottom:12px;background:var(--bg-surface);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:${act.length || hist.length ? '8px' : '0'};">
          <div>
            <strong style="font-size:13.5px;">🚚 Penempatan Sementara (Acara / Dipindah)</strong>
            <small style="display:block;color:var(--text-muted);">Di luar ruangan: <b>${out}</b> • Tersedia di ruangan: <b>${Math.max(0, g.total - out)}</b> dari ${g.total} unit</small>
          </div>
          ${canManagePen() ? `<button type="button" class="btn btn-navy btn-xs" onclick="Views.openPenempatanModal('${esc(g.key)}')">+ Keluarkan untuk Acara</button>` : ''}
        </div>
        ${act.length ? `<div style="display:flex;flex-direction:column;gap:6px;">${act.map(p => penRowHtml(p, g.key)).join('')}</div>` : ''}
        ${hist.length ? `<div style="margin-top:8px;font-size:11.5px;color:var(--text-muted);display:flex;flex-direction:column;gap:4px;"><strong>Riwayat terakhir:</strong>${hist.map(p => {
          const kurang = Math.max(0, Number(p.jumlah || 0) - Number(p.jumlah_kembali || 0));
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:4px 8px;border-radius:6px;background:var(--bg-subtle);">
            <span>✅ ${esc(p.acara)} (${Number(p.jumlah || 0)} unit) — kembali ${esc(p.tgl_kembali || '-')}: ${Number(p.jumlah_kembali || 0)} kembali${Number(p.jumlah_rusak || 0) ? ', ' + Number(p.jumlah_rusak) + ' rusak' : ''}${kurang ? ', <b style="color:var(--err-text);">' + kurang + ' hilang/kurang</b>' : ''}</span>
            ${canManagePen() ? `<span style="display:inline-flex;gap:4px;flex-shrink:0;"><button type="button" class="btn btn-outline btn-xs" style="padding:2px 7px;font-size:10.5px;" onclick="Views.openReturnPenempatanModal('${esc(p.id)}','${esc(g.key)}')">✏️ ${kurang ? 'Ubah / Susulan' : 'Edit'}</button><button type="button" class="btn btn-danger-outline btn-xs" style="padding:2px 6px;font-size:10.5px;" title="Hapus riwayat" onclick="Views.deletePenempatan('${esc(p.id)}','${esc(g.key)}')">×</button></span>` : ''}
          </div>`;
        }).join('')}</div>` : ''}
      </div>`;
  }

  window.Views.openPenempatanModal = function (groupKey) {
    const g = buildAssetGroups()[groupKey];
    if (!g) return;
    const avail = Math.max(0, g.total - g.keluar);
    if (avail <= 0) return App.toast('Semua unit sedang dipakai di luar ruangan.', 'warn');
    const label = g.nama + (g.merek ? ' — ' + g.merek : '');
    App.openModal('Keluarkan untuk Acara — ' + label, `
      <form id="frmPenempatan" onsubmit="Views.savePenempatan(event,'${esc(groupKey)}')">
        <div style="padding:9px 12px;border-radius:9px;background:var(--bg-subtle);margin-bottom:10px;font-size:12.5px;">Tersedia: <strong>${avail} unit</strong> dari ${g.total}. Barang diambil dari ruang-ruang yang memakainya; total di rekap tetap, hanya ditandai sedang di luar.</div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jumlah Dikeluarkan *</label><input type="number" class="input" id="pnJml" min="1" max="${avail}" required placeholder="Contoh: 60"/></div>
          <div class="form-group"><label class="form-label">Penanggung Jawab *</label><input class="input" id="pnPj" required value="${esc((Store.user && Store.user.nama) || '')}"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Acara *</label><input class="input" id="pnAcara" required placeholder="Contoh: Wisuda / Seminar Nasional"/></div>
          <div class="form-group"><label class="form-label">Lokasi Tujuan *</label><input class="input" id="pnTujuan" required placeholder="Contoh: Depan Perpustakaan"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Tanggal Keluar *</label><input type="date" class="input" id="pnKeluar" required value="${todayIsoStr()}"/></div>
          <div class="form-group"><label class="form-label">Perkiraan Kembali</label><input type="date" class="input" id="pnKembali"/></div>
        </div>
        <div class="form-group"><label class="form-label">Catatan (Opsional)</label><input class="input" id="pnCatatan" placeholder="Contoh: diambil dari kelas 301-310"/></div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openRecapDetailModal('${esc(groupKey)}')">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmPenempatan').requestSubmit()">Simpan</button>`);
  };

  window.Views.savePenempatan = function (e, groupKey) {
    e.preventDefault();
    const g = buildAssetGroups()[groupKey];
    if (!g) return;
    const jml = Math.max(1, Number(document.getElementById('pnJml').value || 0));
    const avail = Math.max(0, g.total - g.keluar);
    if (jml > avail) return App.toast('Jumlah melebihi stok tersedia (' + avail + ' unit).', 'err');
    const item = {
      id: 'PNS-' + Date.now().toString().slice(-8),
      group_key: groupKey,
      nama: g.nama,
      merek: g.merek,
      jumlah: jml,
      tujuan: document.getElementById('pnTujuan').value.trim(),
      acara: document.getElementById('pnAcara').value.trim(),
      tgl_keluar: document.getElementById('pnKeluar').value,
      tgl_kembali_est: document.getElementById('pnKembali').value,
      status: 'Keluar',
      pj: document.getElementById('pnPj').value.trim(),
      catatan: document.getElementById('pnCatatan').value.trim(),
      dibuat_oleh: (Store.user && Store.user.nama) || ''
    };
    Store.mutate(function (s) { if (!Array.isArray(s.penempatan)) s.penempatan = []; s.penempatan.push(item); });
    App.rerenderActive();
    App.toast(jml + ' unit ' + g.nama + ' dicatat keluar untuk ' + item.acara + '.', 'ok');
    Views.openRecapDetailModal(groupKey);
    if (API.isLive && Store.token) {
      API.call('penempatan.create', Object.assign({}, item, { total_group: g.total })).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
    }
  };

  window.Views.openReturnPenempatanModal = function (id, groupKey) {
    const p = (Store.data.penempatan || []).find(x => String(x.id) === String(id));
    if (!p) return;
    const isEdit = String(p.status) === 'Selesai';
    const defJml = isEdit ? Number(p.jumlah_kembali ?? p.jumlah ?? 0) : Number(p.jumlah || 0);
    const defRusak = isEdit ? Number(p.jumlah_rusak || 0) : '';
    const defTgl = (isEdit && p.tgl_kembali) ? String(p.tgl_kembali).slice(0, 10) : todayIsoStr();
    const defCat = isEdit ? String(p.catatan_kembali || '') : '';
    App.openModal((isEdit ? 'Ubah Cek Kembali — ' : 'Cek Kembali — ') + p.nama + (p.merek ? ' ' + p.merek : ''), `
      <form id="frmReturnPen" onsubmit="Views.saveReturnPenempatan(event,'${esc(id)}','${esc(groupKey || '')}')">
        <div style="padding:9px 12px;border-radius:9px;background:var(--bg-subtle);margin-bottom:10px;font-size:12.5px;">
          <strong>${esc(p.acara)}</strong> • ${esc(p.tujuan)}<br/>Dikeluarkan: <strong>${Number(p.jumlah || 0)} unit</strong> pada ${esc(p.tgl_keluar)}
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jumlah Kembali *</label><input type="number" class="input" id="rtJml" min="0" max="${Number(p.jumlah || 0)}" required value="${defJml}"/></div>
          <div class="form-group"><label class="form-label">Dari yang Kembali, Berapa Rusak?</label><input type="number" class="input" id="rtRusak" min="0" value="${defRusak}" placeholder="0"/></div>
        </div>
        <div class="form-group"><label class="form-label">Tanggal Kembali</label><input type="date" class="input" id="rtTgl" value="${esc(defTgl)}"/></div>
        <div class="form-group"><label class="form-label">Catatan Pengecekan</label><input class="input" id="rtCatatan" value="${esc(defCat)}" placeholder="Contoh: 2 kursi patah kaki"/></div>
        <small style="color:var(--text-muted);">Jumlah kembali yang kurang dari jumlah keluar otomatis tercatat sebagai hilang/kurang.</small>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="${groupKey ? `Views.openRecapDetailModal('${esc(groupKey)}')` : 'App.closeModal()'}">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmReturnPen').requestSubmit()">${isEdit ? 'Simpan Perubahan' : 'Selesai Dicek'}</button>`);
  };

  window.Views.deletePenempatan = function (id, groupKey) {
    if (!confirm('Hapus catatan riwayat penempatan ini?')) return;
    Store.mutate(function (s) {
      s.penempatan = (s.penempatan || []).filter(x => String(x.id) !== String(id));
    });
    App.rerenderActive();
    App.toast('Catatan penempatan dihapus.', 'ok');
    if (groupKey) Views.openRecapDetailModal(groupKey);
    if (API.isLive && Store.token) {
      API.call('penempatan.delete', { id: id }).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
    }
  };

  window.Views.saveReturnPenempatan = function (e, id, groupKey) {
    e.preventDefault();
    const p = (Store.data.penempatan || []).find(x => String(x.id) === String(id));
    if (!p) return;
    const jmlKembali = Math.max(0, Math.min(Number(p.jumlah || 0), Number(document.getElementById('rtJml').value || 0)));
    const rusak = Math.max(0, Math.min(jmlKembali, Number(document.getElementById('rtRusak').value || 0)));
    const upd = {
      status: 'Selesai',
      jumlah_kembali: jmlKembali,
      jumlah_rusak: rusak,
      catatan_kembali: document.getElementById('rtCatatan').value.trim(),
      tgl_kembali: document.getElementById('rtTgl').value || todayIsoStr(),
      dicek_oleh: (Store.user && Store.user.nama) || ''
    };
    Store.mutate(function (s) {
      const t = (s.penempatan || []).find(x => String(x.id) === String(id));
      if (t) Object.assign(t, upd);
    });
    App.rerenderActive();
    const kurang = Math.max(0, Number(p.jumlah || 0) - jmlKembali);
    App.toast('Cek kembali selesai.' + (kurang ? ' ' + kurang + ' unit hilang/kurang tercatat.' : '') + (rusak ? ' ' + rusak + ' unit rusak.' : ''), kurang || rusak ? 'warn' : 'ok');
    if (groupKey) Views.openRecapDetailModal(groupKey); else App.closeModal();
    if (API.isLive && Store.token) {
      API.call('penempatan.return', Object.assign({ id: id }, upd)).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
    }
  };

  window.Views.renderMovingAssetCard = function () {
    const act = penActive();
    if (!act.length || !canManagePen()) return '';
    const today = todayIsoStr();
    const late = act.filter(p => p.tgl_kembali_est && String(p.tgl_kembali_est) < today).length;
    return `
      <div class="card mb-24" style="border-left:4px solid ${late ? '#DC2626' : '#F59E0B'};">
        <div class="sec-head" style="margin-bottom:8px;">
          <div>
            <h2 class="sec-title">🚚 Aset Sedang Dipakai di Luar Ruangan (${act.length})</h2>
            <small style="color:var(--text-muted);">${late ? '<b style="color:var(--err-text);">' + late + ' belum dikembalikan lewat tanggal.</b> ' : ''}Klik "Cek Kembali" saat barang sudah dikembalikan.</small>
          </div>
        </div>
        <div data-lenis-prevent style="max-height:230px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
          ${act.map(p => `<div><small style="color:var(--navy);font-weight:700;">${esc(p.nama)}${p.merek ? ' — ' + esc(p.merek) : ''}</small>${penRowHtml(p, '')}</div>`).join('')}
        </div>
      </div>`;
  };

  // ---- Validasi Ruangan (staf keliling) ----
  function roomLastValidated(items) {
    let max = '';
    items.forEach(function (a) { const v = String(a.last_opname || '').slice(0, 10); if (v > max) max = v; });
    return max;
  }
  window.Views.roomLastValidated = function (roomName) {
    const low = String(roomName || '').trim().toLowerCase();
    return roomLastValidated((Store.data.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === low));
  };

  window.Views.openRoomValidateModal = function (roomName) {
    const low = String(roomName || '').trim().toLowerCase();
    const items = (Store.data.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === low);
    const unitMap = buildAcUnitMap();
    const last = roomLastValidated(items);
    App.openModal('Validasi Ruangan — ' + roomName, `
      <div style="padding:9px 12px;border-radius:9px;background:var(--bg-subtle);margin-bottom:10px;font-size:12.5px;">
        ${items.length} jenis barang • Terakhir divalidasi: <strong>${last ? esc(last) : 'Belum pernah'}</strong><br/>
        <small style="color:var(--text-muted);">Koreksi jumlah, kondisi, merek, atau label bila perlu, lalu simpan. Perubahan langsung sinkron ke rekap total aset.</small>
      </div>
      <datalist id="vrMerekList">${Views.getMerekOptions().map(m => `<option value="${esc(m)}"></option>`).join('')}</datalist>
      <div id="vrRows" data-lenis-prevent style="max-height:52vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
        ${items.map(a => {
          const u = unitMap[a.kode_aset];
          const merek = String(a.merek || (u && u.merk) || '');
          const label = String(a.label || (u && u.label) || '');
          const kond = a.kondisi === 'Rusak Sedang' ? 'Rusak Ringan' : (a.kondisi || 'Baik');
          return `
          <div class="vr-row" data-kode="${esc(a.kode_aset)}" style="padding:9px 10px;border:1px solid var(--border-light);border-radius:9px;background:var(--bg-surface);">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <strong style="font-size:13px;">${esc(a.nama)}</strong>
              <small style="color:var(--text-muted);">${esc(a.kode_aset)}</small>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;">
              <input class="input vr-merek" list="vrMerekList" autocomplete="off" placeholder="Merek / tipe" value="${esc(merek)}" style="height:34px;font-size:12.5px;"/>
              <input class="input vr-label" placeholder="Label (mis: AC 1)" value="${esc(label)}" style="height:34px;font-size:12.5px;"/>
              <input type="number" class="input vr-qty" min="1" value="${Math.max(1, Number(a.jumlah || 1))}" title="Jumlah unit" style="height:34px;font-size:12.5px;"/>
              <select class="select vr-kond" style="height:34px;font-size:12.5px;">${['Baik', 'Rusak Ringan', 'Rusak Berat'].map(k => `<option ${kond === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
            </div>
          </div>`;
        }).join('') || '<div style="text-align:center;padding:16px;color:var(--text-muted);">Belum ada aset di ruangan ini.</div>'}
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openRoomItemsModal('${esc(roomName)}')">Kembali</button><button type="button" class="btn btn-gold btn-sm" onclick="Views.saveRoomValidation('${esc(roomName)}')">✔ Simpan &amp; Tandai Sudah Dicek</button>`, 'modal-lg');
  };

  window.Views.saveRoomValidation = function (roomName) {
    const rows = Array.prototype.slice.call(document.querySelectorAll('#vrRows .vr-row'));
    if (!rows.length) return App.closeModal();
    const today = todayIsoStr();
    const batch = rows.map(function (el) {
      return {
        kode_aset: el.getAttribute('data-kode'),
        merek: Views.canonMerek(el.querySelector('.vr-merek').value),
        label: el.querySelector('.vr-label').value.trim(),
        jumlah: Math.max(1, Number(el.querySelector('.vr-qty').value || 1)),
        kondisi: el.querySelector('.vr-kond').value,
        last_opname: today
      };
    });
    const acChanged = [];
    Store.mutate(function (s) {
      batch.forEach(function (b) {
        const a = (s.inventaris || []).find(x => x.kode_aset === b.kode_aset);
        if (a) Object.assign(a, { merek: b.merek, label: b.label, jumlah: b.jumlah, kondisi: b.kondisi, last_opname: b.last_opname });
      });
      (s.fasilitas || []).forEach(function (r) {
        if (String(r.jenis || '').toLowerCase() !== 'ruangan') return;
        const units = getAcUnits(r);
        let ch = false;
        units.forEach(function (u) {
          const b = batch.find(x => x.kode_aset === u.kode_aset);
          if (!b) return;
          if (b.label) u.label = b.label;
          if (b.merek) u.merk = b.merek;
          ch = true;
        });
        if (ch) { r.ac_units = units; acChanged.push({ id: r.id, ac_units: units }); }
      });
    });
    App.rerenderActive();
    App.toast('Ruangan ' + roomName + ' divalidasi (' + batch.length + ' jenis barang).', 'ok');
    Views.openRoomItemsModal(roomName);
    if (API.isLive && Store.token) {
      API.call('aset.batchUpdate', { ruang: roomName, items: batch }).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
      acChanged.forEach(function (c) { API.call('ac.saveUnits', c).catch(function () {}); });
    }
  };

  function isEmergencyAdminUser() {
    const u = Store.user;
    return !!(u && (u.darurat || u.id === 'DARURAT' || String(u.email || '').toLowerCase() === 'darurat@simhumas.local' || Store.role === 'Super Admin'));
  }

  window.Views.inventaris = function () {
    const list = Store.data.inventaris || [];
    const qtyOf = function (a) { return Math.max(1, Number(a.jumlah || 1)); };
    const total = list.reduce(function (s, a) { return s + qtyOf(a); }, 0);
    const totalNilai = list.reduce(function (sum, a) { return sum + (Number(a.harga || 0) * qtyOf(a)); }, 0);
    const baik = list.filter(a => a.kondisi === 'Baik').reduce((s, a) => s + qtyOf(a), 0);
    const ringan = list.filter(a => a.kondisi === 'Rusak Ringan' || a.kondisi === 'Rusak Sedang').reduce((s, a) => s + qtyOf(a), 0);
    const berat = list.filter(a => a.kondisi === 'Rusak Berat').reduce((s, a) => s + qtyOf(a), 0);
    const nilaiBaik = list.filter(a => a.kondisi === 'Baik').reduce((s, a) => s + (Number(a.harga || 0) * qtyOf(a)), 0);
    const nilaiRingan = list.filter(a => a.kondisi === 'Rusak Ringan' || a.kondisi === 'Rusak Sedang').reduce((s, a) => s + (Number(a.harga || 0) * qtyOf(a)), 0);
    const nilaiBerat = list.filter(a => a.kondisi === 'Rusak Berat').reduce((s, a) => s + (Number(a.harga || 0) * qtyOf(a)), 0);

    // Hitung waktu pembaruan terakhir dari updated_at aset
    let latestMs = 0;
    list.forEach(function (a) {
      if (a.updated_at) {
        const ms = new Date(a.updated_at).getTime();
        if (!isNaN(ms) && ms > latestMs) latestMs = ms;
      }
    });
    const lastUpdLabel = latestMs
      ? new Date(latestMs).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' +
        new Date(latestMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.') + ' WIB'
      : 'Belum ada pembaruan';

    // Agregasi Lokasi Aset & Tahun Perolehan untuk grafik profesional
    const lokMap = {};
    const yrMap = {};
    list.forEach(function (a) {
      const q = qtyOf(a);
      const v = Number(a.harga || 0) * q;
      const rm = String(a.lokasi || '-').trim() || '-';
      if (!lokMap[rm]) lokMap[rm] = { lokasi: rm, entri: 0, unit: 0, nilai: 0 };
      lokMap[rm].entri += 1;
      lokMap[rm].unit += q;
      lokMap[rm].nilai += v;

      const yrNum = Number(a.tahun || 0);
      if (yrNum >= 2000 && yrNum <= 2035) {
        if (!yrMap[yrNum]) yrMap[yrNum] = { tahun: yrNum, entri: 0, unit: 0, nilai: 0 };
        yrMap[yrNum].entri += 1;
        yrMap[yrNum].unit += q;
        yrMap[yrNum].nilai += v;
      }
    });
    const lokRanked = Object.keys(lokMap).map(k => lokMap[k]).sort((a, b) => b.unit - a.unit);
    const lokTop = window._asetLokShowAll ? lokRanked : lokRanked.slice(0, 10);
    const maxLokUnit = lokTop.length ? Math.max.apply(null, lokTop.map(x => x.unit)) : 1;
    const yrSeries = Object.keys(yrMap).map(k => yrMap[k]).sort((a, b) => a.tahun - b.tahun);

    const recapMap = {};
    list.forEach(function (a) {
      const k = String(a.nama || 'Aset').trim().toLowerCase();
      if (!recapMap[k]) recapMap[k] = true;
    });
    const recapCount = Object.keys(recapMap).length;
    const pct = function (n) { return total ? Math.round((n / total) * 100) : 0; };
    const pBaik = pct(baik), pRingan = pct(ringan), pBerat = pct(berat);
    const circ = 289;
    const dBaik = total ? (baik / total) * circ : 0;
    const dRingan = total ? (ringan / total) * circ : 0;
    const dBerat = total ? (berat / total) * circ : 0;

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SIM-HUMAS • SARANA &amp; PRASARANA</div>
            <h1 class="page-title">Inventaris &amp; Manajemen Aset Kampus</h1>
            <p class="page-sub">Pendataan aset terpusat, kode inventaris otomatis, label QR Code, kondisi barang, dan stock opname. <span style="color:var(--warn-text);font-weight:700;">• Terakhir diperbarui: ${esc(lastUpdLabel)}</span></p>
          </div>
          <div class="page-actions">
            ${isEmergencyAdminUser() ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.resetAllAset()" title="Khusus Admin Darurat: Hapus semua data inventaris &amp; ruangan untuk impor ulang">${icon('trash')} Reset Aset</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openImportAsetModal()">${icon('upload')} Impor Excel / CSV</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.exportAsetExcelWithQr()">${icon('download')} Ekspor Excel + QR</button>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.exportInventarisPdf()">${icon('printer')} Ekspor Laporan PDF</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.downloadSopInternalPdf()">${icon('file-text')} SOP Internal</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="if(window.SimTour)SimTour.start('sarpras')">${icon('sparkles')} Tur Panduan</button>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.openStockOpnameModal()">${icon('check-square')} Mulai Stock Opname</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openCameraAddAsetModal()">${icon('camera')} Input via Kamera</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddAsetModal()">${icon('plus')} Tambah Aset Baru</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card card-navy stat-card">
            <span class="stat-label" style="color:rgba(255,255,255,0.75);">Total Aset (${list.length} Baris)</span>
            <div class="stat-val tabular">${list.length} <small style="font-size:14px;">Entri</small></div>
            <small style="color:rgba(255,255,255,0.8);display:block;">Total Fisik: <strong>${total} Unit</strong></small>
            <small style="color:var(--gold);">Total Nilai: ${rp(totalNilai)}</small>
          </div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Baik</span><span class="pill pill-ok">${pBaik}%</span></div><div class="stat-val tabular">${baik} <small style="font-size:12px;font-weight:500;">Unit</small></div><small style="display:block;color:var(--text-muted);font-size:11.5px;margin-bottom:6px;">Nilai: <strong style="color:var(--ok-text,#15803D);">${rp(nilaiBaik)}</strong></small><div class="prog-track"><div class="prog-fill" style="width:${pBaik}%;background:#15803D;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Ringan</span><span class="pill pill-warn">${pRingan}%</span></div><div class="stat-val tabular">${ringan} <small style="font-size:12px;font-weight:500;">Unit</small></div><small style="display:block;color:var(--text-muted);font-size:11.5px;margin-bottom:6px;">Nilai: <strong style="color:var(--warn-text,#B45309);">${rp(nilaiRingan)}</strong></small><div class="prog-track"><div class="prog-fill" style="width:${pRingan}%;background:#D97706;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Berat</span><span class="pill pill-err">${pBerat}%</span></div><div class="stat-val tabular">${berat} <small style="font-size:12px;font-weight:500;">Unit</small></div><small style="display:block;color:var(--text-muted);font-size:11.5px;margin-bottom:6px;">Nilai: <strong style="color:var(--err-text,#B42318);">${rp(nilaiBerat)}</strong></small><div class="prog-track"><div class="prog-fill" style="width:${pBerat}%;background:#B42318;"></div></div></div>
        </div>

        <div class="grid grid-3-2 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Distribusi Kondisi Aset</h2><small style="color:var(--text-muted);">Diperbarui: <strong>${esc(lastUpdLabel)}</strong></small></div>
            <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">
              <svg width="140" height="140" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="46" fill="none" stroke="var(--border)" stroke-width="16"/>
                ${total ? `
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#166534" stroke-width="16" stroke-dasharray="${dBaik} ${circ}" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#CA8A04" stroke-width="16" stroke-dasharray="${dRingan} ${circ}" stroke-dashoffset="${-dBaik}" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#B42318" stroke-width="16" stroke-dasharray="${dBerat} ${circ}" stroke-dashoffset="${-(dBaik + dRingan)}" transform="rotate(-90 60 60)"/>
                ` : ''}
                <text x="60" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${total}</text>
                <text x="60" y="73" text-anchor="middle" font-size="10" fill="var(--text-muted)">Total Unit</text>
              </svg>
              <div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:210px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Baik</span><span style="text-align:right;"><strong>${baik} Unit (${pBaik}%)</strong><small style="display:block;font-size:11px;color:var(--text-muted);">${rp(nilaiBaik)}</small></span></div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Ringan</span><span style="text-align:right;"><strong>${ringan} Unit (${pRingan}%)</strong><small style="display:block;font-size:11px;color:var(--text-muted);">${rp(nilaiRingan)}</small></span></div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Berat</span><span style="text-align:right;"><strong>${berat} Unit (${pBerat}%)</strong><small style="display:block;font-size:11px;color:var(--text-muted);">${rp(nilaiBerat)}</small></span></div>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                <div style="flex:1 1 220px;min-width:0;">
                  <h3 style="margin:0 0 4px;">Pindai &amp; Cetak Label QR Aset</h3>
                  <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Verifikasi kondisi fisik dan lokasi penempatan aset secara instan.</p>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;flex:0 1 auto;max-width:100%;">
                  <button type="button" class="btn btn-gold btn-sm" onclick="Views.openQrScannerModal()">${icon('camera')} Pindai QR</button>
                  <button type="button" class="btn btn-navy btn-sm" onclick="Store.data.inventaris[0] ? Views.openAsetQR(Store.data.inventaris[0].kode_aset) : App.toast('Belum ada aset untuk dicetak QR-nya.','warn')">${icon('qr')} Lihat QR</button>
                </div>
              </div>
              ${(() => {
                const qrLocked = Views.isAsetQrLocked();
                const legacyCnt = list.filter(a => /^IAIHM\/INV\/\d{2}\/\d{2}\//i.test(String(a.kode_aset || ''))).length;
                const isSuper = isEmergencyAdminUser();
                return `
                  <div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid ${qrLocked ? 'var(--border-light)' : 'rgba(245,158,11,0.4)'};display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <div style="min-width:0;flex:1 1 210px;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span class="pill ${qrLocked ? 'pill-ok' : 'pill-warn'}" style="font-size:11px;">${qrLocked ? '🔒 Mode QR Terkunci (Sudah Ditempel)' : '🔓 Mode Validasi Awal (Sebelum Tempel QR)'}</span>
                        ${(!qrLocked && legacyCnt > 0) ? `<span class="pill pill-err" style="font-size:10.5px;">${legacyCnt} kode format lama</span>` : ''}
                      </div>
                      <small style="display:block;color:var(--text-muted);margin-top:3px;font-size:11.5px;line-height:1.35;">${qrLocked ? 'Kode &amp; QR bersifat permanen. Pindah ruang otomatis dicatat ke Histori Perpindahan.' : 'Ubah ruang/kategori otomatis menyesuaikan kode &amp; hapus aset otomatis merapatkan nomor urut (Opsi A per ruang).'}</small>
                    </div>
                    ${isSuper ? `
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${!qrLocked ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.bulkRegenerateAssetCodes()" title="Ganti semua kode lama & rapikan urutan 001..N per ruangan">${icon('refresh')} ${legacyCnt > 0 ? 'Ganti Semua Kode Lama' : 'Rapikan Nomor Urut'}</button>` : ''}
                        <button type="button" class="btn ${qrLocked ? 'btn-outline' : 'btn-navy'} btn-xs" onclick="Views.toggleAsetQrLock(${!qrLocked})">${qrLocked ? '🔓 Buka Kunci' : '🔒 Kunci QR'}</button>
                      </div>
                    ` : ''}
                  </div>
                `;
              })()}
            </div>
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div>
                  <h3 style="margin:0 0 4px;">Usulan Penghapusan Barang</h3>
                  <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Ajukan berita acara penghapusan untuk aset rusak berat melewati masa manfaat.</p>
                </div>
                <button type="button" class="btn btn-danger btn-sm" onclick="Views.openPenghapusanModal()">Buat Usulan</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Matriks Lokasi Aset & Tren Tahun Perolehan (Grafik Profesional) -->
        <div class="grid grid-2 mb-24">
          <div class="card">
            <div class="sec-head" style="margin-bottom:10px;">
              <div>
                <h2 class="sec-title">Matriks Sebaran Lokasi Aset (${lokRanked.length} Ruang)</h2>
                <small style="color:var(--text-muted);">Klik baris ruangan untuk memfilter daftar aset di bawah.</small>
              </div>
              ${lokRanked.length > 10 ? `<button type="button" class="btn btn-outline btn-xs" onclick="window._asetLokShowAll=!window._asetLokShowAll;App.rerenderActive();">${window._asetLokShowAll ? 'Top 10' : 'Lihat Semua (' + lokRanked.length + ')'}</button>` : ''}
            </div>
            ${lokTop.length ? `
              <div style="display:flex;flex-direction:column;gap:8px;${window._asetLokShowAll ? 'max-height:320px;overflow-y:auto;padding-right:4px;' : ''}">
                ${lokTop.map((lk, idx) => {
                  const pctBar = Math.max(4, Math.round((lk.unit / maxLokUnit) * 100));
                  const barColors = ['#087E85', '#0B2945', '#D97706', '#15803D', '#2563EB'];
                  const col = barColors[idx % barColors.length];
                  return `
                    <div onclick="var s=document.getElementById('asetSearch');if(s){s.value='${esc(lk.lokasi)}';Views.renderAsetRows(true);s.scrollIntoView({behavior:'smooth'});}" title="${esc(lk.lokasi)}: ${lk.entri} entri • ${lk.unit} unit • ${rp(lk.nilai)}" style="cursor:pointer;padding:6px 8px;border-radius:8px;background:var(--bg-subtle);border:1px solid transparent;" onmouseover="this.style.borderColor='var(--gold)'" onmouseout="this.style.borderColor='transparent'">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;margin-bottom:4px;">
                        <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%;">${idx + 1}. ${esc(lk.lokasi)}</strong>
                        <span class="tabular" style="color:var(--text-secondary);font-size:11.5px;"><strong>${lk.unit} unit</strong> (${lk.entri} entri) • <span style="color:var(--warn-text);font-weight:700;">${rp(lk.nilai)}</span></span>
                      </div>
                      <div style="height:7px;background:var(--border-light);border-radius:999px;overflow:hidden;">
                        <div style="width:${pctBar}%;height:100%;background:${col};border-radius:999px;transition:width .35s ease;"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada data lokasi aset.</div>'}
          </div>

          <div class="card">
            <div class="sec-head" style="margin-bottom:10px;">
              <div>
                <h2 class="sec-title">Grafik Tahun Perolehan Aset</h2>
                <small style="color:var(--text-muted);">Tren jumlah aset (${yrSeries.length} tahun tercatat) berdasarkan tahun perolehan.</small>
              </div>
            </div>
            ${(() => {
              if (!yrSeries.length) return '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada data tahun perolehan.</div>';
              const W = 520, H = 220, padL = 38, padR = 20, padT = 24, padB = 34;
              const plotW = W - padL - padR;
              const plotH = H - padT - padB;
              const maxV = Math.max.apply(null, yrSeries.map(y => y.entri)) || 1;
              const yMax = Math.ceil(maxV * 1.15);
              const pts = yrSeries.map((y, i) => {
                const x = yrSeries.length === 1 ? (padL + plotW / 2) : (padL + (i / (yrSeries.length - 1)) * plotW);
                const cy = padT + plotH - ((y.entri / yMax) * plotH);
                return { x: Math.round(x * 10) / 10, y: Math.round(cy * 10) / 10, d: y };
              });
              const linePath = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x + ' ' + p.y).join(' ');
              const areaPath = linePath + ' L' + pts[pts.length - 1].x + ' ' + (padT + plotH) + ' L' + pts[0].x + ' ' + (padT + plotH) + ' Z';
              const peakYr = yrSeries.slice().sort((a, b) => b.entri - a.entri)[0];
              return `
                <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;overflow:visible;">
                  <defs>
                    <linearGradient id="asetYrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#D97706" stop-opacity="0.35"/>
                      <stop offset="100%" stop-color="#D97706" stop-opacity="0.02"/>
                    </linearGradient>
                  </defs>
                  ${[0, 0.25, 0.5, 0.75, 1].map(t => {
                    const gy = Math.round(padT + plotH * (1 - t));
                    const val = Math.round(yMax * t);
                    return `
                      <line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--border)" stroke-dasharray="3 3" stroke-width="1"/>
                      <text x="${padL - 6}" y="${gy + 3}" text-anchor="end" font-size="10" fill="var(--text-muted)">${val}</text>
                    `;
                  }).join('')}
                  ${pts.length > 1 ? `<path d="${areaPath}" fill="url(#asetYrGrad)"/>` : ''}
                  ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#D97706" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
                  ${pts.map(p => `
                    <g>
                      <title>Tahun ${p.d.tahun}: ${p.d.entri} entri (${p.d.unit} unit) • ${rp(p.d.nilai)}</title>
                      <circle cx="${p.x}" cy="${p.y}" r="5" fill="#D97706" stroke="#FFFFFF" stroke-width="2"/>
                      <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${p.d.entri}</text>
                      <text x="${p.x}" y="${padT + plotH + 16}" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)">${p.d.tahun}</text>
                    </g>
                  `).join('')}
                </svg>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid var(--border-light);font-size:12px;">
                  <span style="color:var(--text-muted);">Puncak Pengadaan: <strong style="color:var(--text-primary);">${peakYr.tahun} (${peakYr.entri} entri • ${peakYr.unit} unit)</strong></span>
                  <span style="color:var(--warn-text);font-weight:700;">Nilai ${peakYr.tahun}: ${rp(peakYr.nilai)}</span>
                </div>
              `;
            })()}
          </div>
        </div>

        <div class="card mb-24" id="sarprasUpcomingSlotWrap" style="padding:0;border:none;background:transparent;box-shadow:none;">
          ${Views.renderUpcomingUsageCard({ subtitle: 'Pantau agenda pemakaian ruangan & kendaraan terdekat.' })}
          ${Views.renderVehicleMaintenanceAlertCard()}
          ${Views.renderMovingAssetCard()}
          ${Views.renderAcAlertCard()}
        </div>

        <div class="card mb-24" id="procTrackerCard">
          <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
            <div>
              <h2 class="sec-title">Rekap Total Aset Se-Lembaga (${recapCount} Jenis Barang • ${total} Unit)</h2>
              <small style="color:var(--text-muted);">Otomatis menjumlahkan seluruh barang di semua ruangan/kelas untuk memudahkan audit lembaga.</small>
            </div>
            <input type="search" class="input" id="recapSearch" placeholder="Cari jenis barang / ruang..." oninput="Views.setRecapPage(1)" style="width:230px;max-width:100%;height:34px;font-size:12.5px;" />
          </div>
          <div id="recapCardsGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;"></div>
          <div id="recapPagination" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--border-light);"></div>
        </div>

        <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h2 class="sec-title">Daftar Aset Terinventarisasi</h2>
            ${!navigator.onLine ? `<span class="pill pill-warn" style="font-size:11px;">📡 Mode Offline — Data Lokal Aktif</span>` : ''}
          </div>
          <small id="asetListCountInfo" style="color:var(--text-muted);">Total ${list.length} entri (${total} unit fisik)</small>
        </div>
        ${(() => {
          const activeRoomSet = {};
          (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan').forEach(r => { activeRoomSet[String(r.nama || '').trim().toLowerCase()] = true; });
          const orphans = (list || []).filter(a => { const lk = String(a.lokasi || '').trim().toLowerCase(); return lk && !activeRoomSet[lk]; });
          if (!orphans.length || !Store.canDelete()) return '';
          const orphanRooms = Array.from(new Set(orphans.map(a => String(a.lokasi || '').trim())));
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:10px;border:1px solid #fca5a5;background:var(--err-bg,#fee2e2);color:var(--err-text,#991b1b);margin-bottom:12px;font-size:12.5px;">
              <span>⚠️ Ditemukan <strong>${orphans.length} aset</strong> di ruangan yang sudah dihapus (<strong>${esc(orphanRooms.join(', '))}</strong>).</span>
              <button type="button" class="btn btn-danger btn-xs" onclick="Views.cleanupOrphanAssets()">🧹 Hapus ${orphans.length} Aset Ruang Terhapus</button>
            </div>
          `;
        })()}

        <div class="filter-bar">
          <input type="search" class="input" id="asetSearch" placeholder="Cari kode, nama barang, atau lokasi..." oninput="Views.renderAsetRows(true)" />
          <select class="select" id="asetLokasiFilter" onchange="Views.renderAsetRows(true)">
            <option value="">Semua Ruang / Lokasi</option>
            ${(() => {
              const lokSet = {};
              (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan').forEach(r => { const n = String(r.nama || '').trim(); if (n) lokSet[n.toLowerCase()] = n; });
              (list || []).forEach(a => { const n = String(a.lokasi || '').trim(); if (n && !lokSet[n.toLowerCase()]) lokSet[n.toLowerCase()] = n; });
              const vals = Store.sortRoomList ? Store.sortRoomList(Object.keys(lokSet).map(k => lokSet[k])) : Object.keys(lokSet).map(k => lokSet[k]);
              return vals.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
            })()}
          </select>
          <select class="select" id="asetKondisiFilter" onchange="Views.renderAsetRows(true)">
            <option value="">Semua Kondisi</option>
            <option>Baik</option><option>Rusak Ringan</option><option>Rusak Berat</option>
          </select>
          <select class="select" id="asetHargaFilter" onchange="Views.renderAsetRows(true)">
            <option value="">Semua Harga</option>
            <option value="sort_desc">Harga: Termahal → Termurah</option>
            <option value="sort_asc">Harga: Termurah → Termahal</option>
            <option value="0">Belum Ada Harga (Rp 0)</option>
            <option value="lt500k">&lt; Rp 500 rb</option>
            <option value="500k_2m">Rp 500 rb – 2 Jt</option>
            <option value="2m_5m">Rp 2 Jt – 5 Jt</option>
            <option value="gt5m">&gt; Rp 5 Jt</option>
          </select>
          <select class="select" id="asetJumlahFilter" onchange="Views.renderAsetRows(true)">
            <option value="">Semua Jumlah</option>
            <option value="sort_desc">Jumlah: Terbanyak → Tersedikit</option>
            <option value="sort_asc">Jumlah: Tersedikit → Terbanyak</option>
            <option value="1">1 Unit</option>
            <option value="2_10">2 – 10 Unit</option>
            <option value="gt10">&gt; 10 Unit</option>
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Kode &amp; Foto</th><th>Nama Barang</th><th>Jumlah</th><th>Lokasi Penempatan</th><th>Tahun &amp; Harga</th><th>Kondisi</th><th>Penanggung Jawab</th><th>Aksi</th></tr>
            </thead>
            <tbody id="asetTableBody"></tbody>
          </table>
        </div>
        <div id="asetPagination" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;"></div>

      </div>
    `;
  };

  window.Views.exportInventarisPdf = function () {
    const list = Store.data.inventaris || [];
    if (!list.length) return App.toast('Belum ada data aset untuk diekspor ke PDF.', 'warn');
    const qtyOf = function (a) { return Math.max(1, Number(a.jumlah || 1)); };
    const totalUnit = list.reduce((s, a) => s + qtyOf(a), 0);
    const totalNilai = list.reduce((s, a) => s + (Number(a.harga || 0) * qtyOf(a)), 0);
    const baikList = list.filter(a => a.kondisi === 'Baik');
    const ringanList = list.filter(a => a.kondisi === 'Rusak Ringan' || a.kondisi === 'Rusak Sedang');
    const beratList = list.filter(a => a.kondisi === 'Rusak Berat');
    const sumUnit = arr => arr.reduce((s, a) => s + qtyOf(a), 0);
    const sumNilai = arr => arr.reduce((s, a) => s + (Number(a.harga || 0) * qtyOf(a)), 0);
    const uBaik = sumUnit(baikList), uRingan = sumUnit(ringanList), uBerat = sumUnit(beratList);
    const nBaik = sumNilai(baikList), nRingan = sumNilai(ringanList), nBerat = sumNilai(beratList);
    const pct = n => totalUnit ? ((n / totalUnit) * 100).toFixed(1) : '0.0';

    const roomMap = {};
    const yrMap = {};
    list.forEach(function (a) {
      const q = qtyOf(a);
      const val = Number(a.harga || 0) * q;
      const rm = String(a.lokasi || '-').trim() || '-';
      if (!roomMap[rm]) roomMap[rm] = { ruang: rm, jenis: 0, unit: 0, baik: 0, rusak: 0, nilai: 0 };
      roomMap[rm].jenis += 1;
      roomMap[rm].unit += q;
      if (a.kondisi === 'Baik') roomMap[rm].baik += q;
      else roomMap[rm].rusak += q;
      roomMap[rm].nilai += val;

      const yr = Number(a.tahun || 0);
      if (yr >= 2000 && yr <= 2035) {
        if (!yrMap[yr]) yrMap[yr] = { tahun: yr, jenis: 0, unit: 0, nilai: 0 };
        yrMap[yr].jenis += 1;
        yrMap[yr].unit += q;
        yrMap[yr].nilai += val;
      }
    });
    const roomRows = Object.keys(roomMap).map(k => roomMap[k]).sort((a, b) => b.nilai - a.nilai);
    const yrRows = Object.keys(yrMap).map(k => yrMap[k]).sort((a, b) => a.tahun - b.tahun);
    const rusakRows = ringanList.concat(beratList);
    const kampus = (Store.data.settings && Store.data.settings.NAMA_KAMPUS) || 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const unitName = (Store.data.settings && Store.data.settings.NAMA_UNIT) || 'Unit Media, Humas & Sarana Prasarana';
    const tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

    const win = window.open('', '_blank', 'width=980,height=780');
    if (!win) return App.toast('Pop-up diblokir browser. Izinkan pop-up untuk mencetak Laporan PDF.', 'warn');
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Laporan Eksekutif Aset — ${esc(kampus)}</title>
    <style>
      @page { size: A4 portrait; margin: 14mm 14mm; }
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; margin: 0; padding: 18px; font-size: 11px; line-height: 1.45; }
      .kop { border-bottom: 3px solid #0B2945; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
      .kop h1 { margin: 2px 0; font-size: 17px; color: #0B2945; }
      .kop .eyebrow { font-size: 10px; font-weight: 700; color: #854D0E; text-transform: uppercase; letter-spacing: .06em; }
      .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
      .kpi { border: 1px solid #CBD5E1; border-radius: 8px; padding: 8px 10px; background: #F8FAFC; }
      .kpi.dark { background: #0B2945; color: #FFFFFF; border-color: #0B2945; }
      .kpi small { display: block; font-size: 9.5px; opacity: .8; text-transform: uppercase; }
      .kpi strong { display: block; font-size: 15px; margin-top: 2px; }
      h2 { font-size: 12.5px; color: #0B2945; border-left: 3px solid #D97706; padding-left: 8px; margin: 14px 0 6px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
      th, td { border: 1px solid #CBD5E1; padding: 5px 7px; text-align: left; font-size: 10.5px; }
      th { background: #F1F5F9; font-weight: 700; color: #0B2945; }
      .num { text-align: right; font-variant-numeric: tabular-nums; }
      .sign { margin-top: 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; page-break-inside: avoid; }
      .sign-box { text-align: center; font-size: 11px; }
      .sign-space { height: 54px; }
      @media print { body { padding: 0; } }
    </style></head><body>
      <div class="kop">
        <div>
          <div class="eyebrow">Laporan Eksekutif Inventaris &amp; Kondisi Aset</div>
          <h1>${esc(kampus)}</h1>
          <div>${esc(unitName)} • Dicetak pada ${esc(tglCetak)}</div>
        </div>
        <div style="text-align:right;font-size:10px;color:#475569;">Dokumen Resmi SIM-HUMAS<br/>Untuk Pimpinan Lembaga</div>
      </div>

      <div class="kpis">
        <div class="kpi dark"><small>Total Aset Terdaftar</small><strong>${list.length} Entri / ${totalUnit} Unit</strong></div>
        <div class="kpi"><small>Total Nilai Perolehan</small><strong style="color:#0B2945;">${rp(totalNilai)}</strong></div>
        <div class="kpi"><small>Layak Pakai (Baik)</small><strong style="color:#15803D;">${uBaik} Unit (${pct(uBaik)}%)</strong></div>
        <div class="kpi"><small>Perlu Perhatian (Rusak)</small><strong style="color:#B42318;">${uRingan + uBerat} Unit (${pct(uRingan + uBerat)}%)</strong></div>
      </div>

      <h2>1. Rekapitulasi Kondisi &amp; Nilai Aset</h2>
      <table>
        <thead><tr><th>Kondisi Fisik</th><th class="num">Jumlah Entri</th><th class="num">Total Unit</th><th class="num">Persentase</th><th class="num">Total Nominal Aset</th></tr></thead>
        <tbody>
          <tr><td><strong>Baik (Layak Pakai)</strong></td><td class="num">${baikList.length}</td><td class="num">${uBaik} Unit</td><td class="num">${pct(uBaik)}%</td><td class="num">${rp(nBaik)}</td></tr>
          <tr><td><strong>Rusak Ringan / Rekondisi</strong></td><td class="num">${ringanList.length}</td><td class="num">${uRingan} Unit</td><td class="num">${pct(uRingan)}%</td><td class="num">${rp(nRingan)}</td></tr>
          <tr><td><strong>Rusak Berat</strong></td><td class="num">${beratList.length}</td><td class="num">${uBerat} Unit</td><td class="num">${pct(uBerat)}%</td><td class="num">${rp(nBerat)}</td></tr>
          <tr style="background:#F8FAFC;font-weight:700;"><td>TOTAL KESELURUHAN</td><td class="num">${list.length}</td><td class="num">${totalUnit} Unit</td><td class="num">100.0%</td><td class="num">${rp(totalNilai)}</td></tr>
        </tbody>
      </table>

      <h2>2. Sebaran Aset &amp; Nilai per Ruangan / Lokasi (${roomRows.length} Lokasi)</h2>
      <table>
        <thead><tr><th>No</th><th>Ruangan / Lokasi</th><th class="num">Jenis</th><th class="num">Total Unit</th><th class="num">Baik</th><th class="num">Rusak</th><th class="num">Nilai Aset</th></tr></thead>
        <tbody>
          ${roomRows.map((r, i) => `<tr><td>${i + 1}</td><td><strong>${esc(r.ruang)}</strong></td><td class="num">${r.jenis}</td><td class="num">${r.unit}</td><td class="num">${r.baik}</td><td class="num">${r.rusak}</td><td class="num">${rp(r.nilai)}</td></tr>`).join('')}
        </tbody>
      </table>

      <h2>3. Daftar Aset Rusak / Perlu Tindak Lanjut (${rusakRows.length} Entri)</h2>
      <table>
        <thead><tr><th>No</th><th>Kode Aset</th><th>Nama Barang</th><th>Lokasi</th><th class="num">Qty</th><th>Kondisi</th><th class="num">Nilai</th></tr></thead>
        <tbody>
          ${rusakRows.length ? rusakRows.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.kode_aset)}</td><td><strong>${esc(a.nama)}</strong></td><td>${esc(a.lokasi)}</td><td class="num">${qtyOf(a)}</td><td>${esc(a.kondisi === 'Rusak Sedang' ? 'Rusak Ringan' : a.kondisi)}</td><td class="num">${rp(Number(a.harga || 0) * qtyOf(a))}</td></tr>`).join('') : '<tr><td colspan="7" style="text-align:center;">Seluruh aset dalam kondisi Baik.</td></tr>'}
        </tbody>
      </table>

      <h2>4. Rekapitulasi Pengadaan per Tahun</h2>
      <table>
        <thead><tr><th>Tahun Perolehan</th><th class="num">Jumlah Entri</th><th class="num">Total Unit</th><th class="num">Total Nilai Pengadaan</th></tr></thead>
        <tbody>
          ${yrRows.map(y => `<tr><td><strong>${y.tahun}</strong></td><td class="num">${y.jenis}</td><td class="num">${y.unit} Unit</td><td class="num">${rp(y.nilai)}</td></tr>`).join('')}
        </tbody>
      </table>

      <div class="sign">
        <div class="sign-box">Mengetahui,<br/><strong>Pimpinan / Wakil Rektor II</strong><div class="sign-space"></div>( ___________________________ )</div>
        <div class="sign-box">${esc(tglCetak)}<br/><strong>Kepala Unit Sarana &amp; Prasarana</strong><div class="sign-space"></div>( ___________________________ )</div>
      </div>
      <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };<\/script>
    </body></html>`);
    win.document.close();
  };

  window.Views.renderAsetRows = function (resetPage) {
    if (resetPage === true) _asetPage = 1;
    if (Views.renderRecapCards) Views.renderRecapCards();
    const tbody = document.getElementById('asetTableBody');
    const pagEl = document.getElementById('asetPagination');
    const infoEl = document.getElementById('asetListCountInfo');
    if (!tbody) return;
    const q = (document.getElementById('asetSearch')?.value || '').toLowerCase();
    const lokF = (document.getElementById('asetLokasiFilter')?.value || '').trim().toLowerCase();
    const knd = document.getElementById('asetKondisiFilter')?.value || '';
    const hrgF = document.getElementById('asetHargaFilter')?.value || '';
    const jmlF = document.getElementById('asetJumlahFilter')?.value || '';
    let rows = Store.data.inventaris.filter(a => {
      if (lokF && String(a.lokasi || '').trim().toLowerCase() !== lokF) return false;
      if (knd && (knd === 'Rusak Ringan' ? (a.kondisi !== 'Rusak Ringan' && a.kondisi !== 'Rusak Sedang') : a.kondisi !== knd)) return false;
      const h = Number(a.harga || 0);
      if (hrgF === '0' && h !== 0) return false;
      if (hrgF === 'lt500k' && !(h > 0 && h < 500000)) return false;
      if (hrgF === '500k_2m' && !(h >= 500000 && h <= 2000000)) return false;
      if (hrgF === '2m_5m' && !(h > 2000000 && h <= 5000000)) return false;
      if (hrgF === 'gt5m' && !(h > 5000000)) return false;
      const qty = Math.max(1, Number(a.jumlah || 1));
      if (jmlF === '1' && qty !== 1) return false;
      if (jmlF === '2_10' && !(qty >= 2 && qty <= 10)) return false;
      if (jmlF === 'gt10' && !(qty > 10)) return false;
      if (q && !(a.kode_aset + ' ' + a.nama + ' ' + a.lokasi + ' ' + a.penanggung_jawab).toLowerCase().includes(q)) return false;
      return true;
    });
    if (hrgF === 'sort_desc' || hrgF === 'sort_asc' || jmlF === 'sort_desc' || jmlF === 'sort_asc') {
      rows = rows.slice().sort(function (a, b) {
        if (hrgF === 'sort_desc') return Number(b.harga || 0) - Number(a.harga || 0);
        if (hrgF === 'sort_asc') return Number(a.harga || 0) - Number(b.harga || 0);
        const qa = Math.max(1, Number(a.jumlah || 1));
        const qb = Math.max(1, Number(b.jumlah || 1));
        return jmlF === 'sort_desc' ? (qb - qa) : (qa - qb);
      });
    }
    const totalPages = Math.max(1, Math.ceil(rows.length / ASET_PER_PAGE));
    if (_asetPage > totalPages) _asetPage = totalPages;
    const start = (_asetPage - 1) * ASET_PER_PAGE;
    const pageRows = rows.slice(start, start + ASET_PER_PAGE);

    if (infoEl) {
      const shownFrom = rows.length ? start + 1 : 0;
      const shownTo = Math.min(start + ASET_PER_PAGE, rows.length);
      infoEl.textContent = `Menampilkan ${shownFrom}–${shownTo} dari ${rows.length} entri`;
    }

    tbody.innerHTML = pageRows.map(a => {
      const qty = Math.max(1, Number(a.jumlah || 1));
      return `
      <tr>
        <td class="tabular">
          <div style="display:flex;align-items:center;gap:8px;">
            ${a.foto_url ? `<img src="${esc(a.foto_url)}" alt="${esc(a.nama)}" onclick="App.openModal('${esc(a.nama)}','<img src=\\'${esc(a.foto_url)}\\' style=\\'max-width:100%;max-height:70vh;border-radius:8px;display:block;margin:0 auto;\\'/>')" style="width:36px;height:36px;object-fit:cover;border-radius:6px;border:1px solid var(--border);cursor:zoom-in;"/>` : ''}
            <strong style="background:var(--bg-subtle);padding:4px 8px;border-radius:6px;">${esc(a.kode_aset)}</strong>
          </div>
        </td>
        <td><strong>${esc(a.nama)}</strong><small style="display:block;color:var(--text-muted);">${esc(a.kategori)}${a.last_opname ? ' • Audit: ' + esc(a.last_opname) : ''}</small></td>
        <td class="tabular"><span class="pill pill-info">${qty} Unit</span></td>
        <td>${esc(a.lokasi)}</td>
        <td class="tabular"><strong>${rp(a.harga)}</strong><small style="display:block;color:var(--text-muted);">Tahun ${esc(a.tahun)}</small></td>
        <td>${pill(a.kondisi)}</td>
        <td>${esc(a.penanggung_jawab)}</td>
        <td>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAsetQR('${esc(a.kode_aset)}')">${icon('qr')} QR</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.openEditAsetModal('${esc(a.kode_aset)}')" title="Edit aset">${icon('edit')} Edit</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.openDuplicateAsetModal('${esc(a.kode_aset)}')" title="Salin ke ruangan lain">+ Ruang</button>
            ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:4px 9px;font-size:11.5px;border-radius:7px;" onclick="Views.deleteAset('${esc(a.kode_aset)}')" title="Hapus aset permanen">${icon('trash')} Hapus</button>` : ''}
          </div>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Tidak ada data aset.</td></tr>';
    if (pagEl) {
      pagEl.innerHTML = rows.length > ASET_PER_PAGE
        ? `<small style="color:var(--text-muted);">Halaman ${_asetPage} dari ${totalPages}</small>${buildPaginationHtml(_asetPage, totalPages, 'Views.setAsetPage')}`
        : '';
      const swipeBox = pagEl.closest('.card') || pagEl.parentElement;
      if (swipeBox) {
        if (_asetPage > 1) swipeBox.setAttribute('data-swipe-prev', 'Views.setAsetPage(' + (_asetPage - 1) + ')');
        else swipeBox.removeAttribute('data-swipe-prev');
        if (_asetPage < totalPages) swipeBox.setAttribute('data-swipe-next', 'Views.setAsetPage(' + (_asetPage + 1) + ')');
        else swipeBox.removeAttribute('data-swipe-next');
      }
    }
  };

  window.Views.deleteAset = async function (kode) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus aset.', 'err');
    if (!confirm('Hapus permanen aset ' + kode + ' dari inventaris?')) return;
    let reseqMappings = [];
    Store.mutate(function (s) {
      const target = (s.inventaris || []).find(function (x) { return x.kode_aset === kode; });
      const delLok = target ? String(target.lokasi || '').trim() : '';
      s.inventaris = (s.inventaris || []).filter(function (x) { return x.kode_aset !== kode; });
      if (!Views.isAsetQrLocked() && delLok) {
        reseqMappings = Views.resequenceRoomAssetsInState(s, delLok);
      }
    });
    App.rerenderActive();
    App.toast('Aset ' + kode + ' dihapus' + (reseqMappings.length ? ' & ' + reseqMappings.length + ' nomor urut dirapatkan.' : '.'), 'ok');
    if (API.isLive) {
      API.call('aset.delete', { kode_aset: kode, resequence_mappings: reseqMappings }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  function getSavedPjNames() {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem('simhumas:sarpras_pj_names') || '[]'); } catch (e) { saved = []; }
    const set = new Set(Array.isArray(saved) ? saved : []);
    (Store.data.inventaris || []).forEach(a => { const n = String(a.penanggung_jawab || '').trim(); if (n && n !== '-') set.add(n); });
    (Store.data.users || []).forEach(u => { const n = String(u.nama || '').trim(); if (n) set.add(n); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }));
  }

  function rememberPjName(nm) {
    const v = String(nm || '').trim();
    if (!v || v === '-') return;
    try {
      const saved = JSON.parse(localStorage.getItem('simhumas:sarpras_pj_names') || '[]');
      const arr = Array.isArray(saved) ? saved : [];
      if (!arr.some(x => String(x).toLowerCase() === v.toLowerCase())) {
        arr.push(v);
        localStorage.setItem('simhumas:sarpras_pj_names', JSON.stringify(arr));
      }
    } catch (e) {}
  }

  window.Views.exportAsetExcelWithQr = function () {
    const list = Store.data.inventaris || [];
    if (!list.length) return App.toast('Belum ada data aset untuk diekspor.', 'warn');
    const baseHref = (location.origin && location.origin !== 'null') ? (location.origin + location.pathname) : 'https://simhumas.iaikahm.ac.id/';
    const rowsHtml = list.map(function (a) {
      const verifyUrl = baseHref + '#/verifikasi?kode=' + encodeURIComponent(a.kode_aset);
      const qrImgUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=' + encodeURIComponent(verifyUrl);
      return `
        <tr>
          <td>${esc(a.kode_aset || '')}</td>
          <td>${esc(a.nama || '')}</td>
          <td>${esc(a.kategori || '')}</td>
          <td style="text-align:center;">${Math.max(1, Number(a.jumlah || 1))}</td>
          <td>${esc(a.lokasi || '')}</td>
          <td style="text-align:center;">${esc(a.tahun || a.tahun_perolehan || '')}</td>
          <td style="text-align:right;">${Number(a.harga || 0)}</td>
          <td>${esc(a.kondisi || 'Baik')}</td>
          <td>${esc(a.penanggung_jawab || '')}</td>
          <td>${esc(verifyUrl)}</td>
          <td style="text-align:center;vertical-align:middle;height:96px;width:96px;"><img src="${esc(qrImgUrl)}" width="84" height="84" alt="QR"/></td>
        </tr>
      `;
    }).join('');
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt;}th,td{border:1px solid #94A3B8;padding:6px 8px;vertical-align:middle;}th{background:#0B2945;color:#FFFFFF;font-weight:bold;}</style></head>
      <body><table>
        <thead><tr>
          <th>Kode Aset</th><th>Nama Barang</th><th>Kategori</th><th>Jumlah</th><th>Lokasi / Ruangan</th><th>Tahun</th><th>Harga Satuan (Rp)</th><th>Kondisi</th><th>Penanggung Jawab</th><th>Link Verifikasi QR</th><th>QR Code (Siap Tempel)</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table></body></html>`;
    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'inventaris-aset-qr-' + new Date().toISOString().slice(0, 10) + '.xls';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    App.toast('File Excel + QR seluruh aset (' + list.length + ' baris) diunduh!', 'ok');
  };

  window.Views.openEditAsetModal = function (kode, returnRoomName) {
    const a = (Store.data.inventaris || []).find(x => x.kode_aset === kode);
    if (!a) return;
    const katOpts = Views.getAssetCategories().map(c => c.nama);
    if (a.kategori && katOpts.indexOf(a.kategori) === -1) katOpts.push(a.kategori);
    const ruangOpts = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan'));
    const pjList = getSavedPjNames();
    const retRoomEsc = returnRoomName ? esc(returnRoomName) : '';
    let historiPindah = [];
    const acUnitForEdit = buildAcUnitMap()[a.kode_aset];
    const effLabel = String(a.label || (acUnitForEdit && acUnitForEdit.label) || '');
    const effMerek = String(a.merek || (acUnitForEdit && acUnitForEdit.merk) || '');
    try { historiPindah = typeof a.histori_pindah === 'string' ? JSON.parse(a.histori_pindah || '[]') : (Array.isArray(a.histori_pindah) ? a.histori_pindah : []); } catch (_) { historiPindah = []; }
    if (!Array.isArray(historiPindah)) historiPindah = [];
    App.openModal((returnRoomName ? 'Pindah / Edit Aset — ' : 'Edit Aset — ') + a.kode_aset, `
      <form id="frmEditAset" onsubmit="Views.saveEditAset(event, '${esc(a.kode_aset)}', '${retRoomEsc}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Barang * <small style="color:var(--text-muted);font-weight:400;">(Otomatis HURUF BESAR)</small></label><input class="input" id="edAsNama" required value="${esc(String(a.nama || '').toUpperCase())}" style="text-transform:uppercase;" /></div>
          <div class="form-group"><label class="form-label">Kategori *</label><select class="select" id="edAsKat">${katOpts.map(k => `<option ${a.kategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Label / Penamaan Unit <small style="color:var(--text-muted);font-weight:400;">(mis: AC 1)</small></label><input class="input" id="edAsLabel" value="${esc(effLabel)}" placeholder="Contoh: AC 1" /></div>
          <div class="form-group"><label class="form-label">Merek / Tipe <small style="color:var(--text-muted);font-weight:400;">(otomatis dikelompokkan)</small></label><input class="input" id="edAsMerek" list="sarprasMerekList" autocomplete="off" value="${esc(effMerek)}" placeholder="Contoh: Midea 1 PK" /><datalist id="sarprasMerekList">${Views.getMerekOptions().map(m => `<option value="${esc(m)}"></option>`).join('')}</datalist></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Lokasi Penempatan (Pindah Ruang) *</label>
            ${ruangOpts.length ? `
              <select class="select" id="edAsLok" required>
                ${ruangOpts.map(r => `<option value="${esc(r.nama)}" ${String(a.lokasi || '').toLowerCase() === String(r.nama || '').toLowerCase() ? 'selected' : ''}>${esc(r.nama)}</option>`).join('')}
                ${!ruangOpts.some(r => String(r.nama || '').toLowerCase() === String(a.lokasi || '').toLowerCase()) ? `<option value="${esc(a.lokasi)}" selected>${esc(a.lokasi)}</option>` : ''}
              </select>
            ` : `<input class="input" id="edAsLok" required value="${esc(a.lokasi)}" />`}
          </div>
          <div class="form-group"><label class="form-label">Kondisi Fisik *</label><select class="select" id="edAsKond">${['Baik', 'Rusak Ringan', 'Rusak Berat'].map(k => `<option ${(a.kondisi === 'Rusak Sedang' ? 'Rusak Ringan' : a.kondisi) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jumlah Unit (Qty) *</label><input type="number" class="input" id="edAsQty" required min="1" value="${Math.max(1, Number(a.jumlah || 1))}" /></div>
          <div class="form-group"><label class="form-label">Tahun Perolehan</label><input type="number" class="input" id="edAsTahun" min="1990" max="2099" placeholder="Contoh: 2024" value="${esc(a.tahun || a.tahun_perolehan || '')}" /></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Harga Satuan (Rp)</label><input type="number" class="input" id="edAsHarga" min="0" value="${Number(a.harga || 0)}" /></div>
          <div class="form-group">
            <label class="form-label">Penanggung Jawab <small style="color:var(--text-muted);font-weight:400;">(Otomatis tersimpan)</small></label>
            <input class="input" id="edAsPj" list="sarprasPjList" autocomplete="off" placeholder="Ketik atau pilih nama..." value="${esc(a.penanggung_jawab || '')}" />
            <datalist id="sarprasPjList">${pjList.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
          </div>
        </div>
        ${historiPindah.length ? `
          <div style="border-top:1px solid var(--border-light);margin-top:10px;padding-top:10px;">
            <strong style="font-size:12.5px;display:block;margin-bottom:6px;">📜 Histori Perpindahan Ruang (${historiPindah.length}) <small style="color:var(--text-muted);font-weight:400;">(Kode QR tetap sama)</small></strong>
            <div style="max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;">
              ${historiPindah.map(hp => `<div style="font-size:11.5px;padding:6px 8px;border-radius:7px;background:var(--bg-subtle);border:1px solid var(--border-light);">📅 <strong>${esc(hp.tanggal)}</strong>: ${esc(hp.dari)} → <strong>${esc(hp.ke)}</strong> <small style="color:var(--text-muted);">(${esc(hp.oleh || '-')})</small></div>`).join('')}
            </div>
          </div>
        ` : ''}
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditAset').requestSubmit()">Simpan Perubahan</button>`);
  };

  window.Views.saveEditAset = function (e, kode, returnRoomName) {
    e.preventDefault();
    const tahunVal = document.getElementById('edAsTahun')?.value.trim() || '';
    const pjVal = document.getElementById('edAsPj').value.trim();
    rememberPjName(pjVal);
    const newLok = document.getElementById('edAsLok').value.trim();
    const newKat = document.getElementById('edAsKat').value;
    const qrLocked = Views.isAsetQrLocked();
    const curItem = (Store.data.inventaris || []).find(x => x.kode_aset === kode);
    const oldLok = curItem ? String(curItem.lokasi || '').trim() : '';
    const roomMoved = Boolean(oldLok && newLok && oldLok.toLowerCase() !== newLok.toLowerCase());
    let histPindah = [];
    if (curItem) {
      try { histPindah = typeof curItem.histori_pindah === 'string' ? JSON.parse(curItem.histori_pindah || '[]') : (Array.isArray(curItem.histori_pindah) ? curItem.histori_pindah : []); } catch (_) { histPindah = []; }
      if (!Array.isArray(histPindah)) histPindah = [];
      if (qrLocked && roomMoved) {
        histPindah.unshift({
          tanggal: new Date().toISOString().slice(0, 10),
          dari: oldLok,
          ke: newLok,
          oleh: (Store.user && Store.user.nama) || 'Petugas'
        });
      }
    }
    const patch = {
      kode_aset: kode,
      nama: document.getElementById('edAsNama').value.trim().toUpperCase(),
      kategori: newKat,
      lokasi: newLok,
      kondisi: document.getElementById('edAsKond').value,
      jumlah: Math.max(1, Number(document.getElementById('edAsQty').value || 1)),
      harga: Number(document.getElementById('edAsHarga').value || 0),
      penanggung_jawab: pjVal,
      histori_pindah: histPindah,
      label: (document.getElementById('edAsLabel')?.value || '').trim(),
      merek: Views.canonMerek(document.getElementById('edAsMerek')?.value || '')
    };
    if (tahunVal) patch.tahun = Number(tahunVal);
    let finalKode = kode;
    let extraMappings = [];
    Store.mutate(function (s) {
      const t = (s.inventaris || []).find(x => x.kode_aset === kode);
      if (t) {
        Object.assign(t, patch);
        if (!qrLocked) {
          const tempTag = '__MOVING__:' + kode;
          if (roomMoved) {
            t.kode_aset = tempTag;
            extraMappings = extraMappings.concat(Views.resequenceRoomAssetsInState(s, oldLok));
          }
          const destMaps = Views.resequenceRoomAssetsInState(s, newLok);
          finalKode = t.kode_aset;
          destMaps.forEach(function (m) {
            if (m.old_kode === tempTag || m.old_kode === kode) return;
            extraMappings.push(m);
          });
        }
      }
    });
    patch.kode_aset = finalKode;
    if (finalKode !== kode) patch.old_kode = kode;
    if (extraMappings.length) patch.resequence_mappings = extraMappings;
    App.closeModal();
    App.rerenderActive();
    App.toast(finalKode !== kode ? ('Aset diperbarui & kode menyesuaikan ke ' + finalKode) : ('Aset ' + finalKode + ' diperbarui.'), 'ok');
    // Sinkron label & merek ke unit AC yang tertaut kode aset ini
    const acChanged = [];
    Store.mutate(function (s) {
      (s.fasilitas || []).forEach(function (r) {
        if (String(r.jenis || '').toLowerCase() !== 'ruangan') return;
        const units = getAcUnits(r);
        let ch = false;
        units.forEach(function (u) {
          if (String(u.kode_aset || '') !== String(kode) && String(u.kode_aset || '') !== String(finalKode)) return;
          u.kode_aset = finalKode;
          if (patch.label) u.label = patch.label;
          if (patch.merek) u.merk = patch.merek;
          ch = true;
        });
        if (ch) { r.ac_units = units; acChanged.push({ id: r.id, ac_units: units }); }
      });
    });
    if (API.isLive && Store.token) {
      acChanged.forEach(function (c) { API.call('ac.saveUnits', c).catch(function () {}); });
    }
    if (returnRoomName) {
      setTimeout(function () { Views.openRoomItemsModal(returnRoomName); }, 60);
    }
    if (API.isLive) API.call('aset.update', patch).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
  };

  window.Views.openDuplicateAsetModal = function (kode) {
    const a = (Store.data.inventaris || []).find(x => x.kode_aset === kode);
    if (!a) return;
    Views.openAddAsetModal(a.foto_url || '', {
      nama: a.nama,
      kategori: a.kategori,
      harga: a.harga,
      merk_seri: ''
    });
  };

  window.Views.openAsetQR = function (kode) {
    const a = Store.data.inventaris.find(x => x.kode_aset === kode);
    if (!a) return;
    const baseHref = (location.origin && location.origin !== 'null') ? (location.origin + location.pathname) : 'https://simhumas.iaikahm.ac.id/';
    const verifyUrl = baseHref + '#/verifikasi?kode=' + encodeURIComponent(a.kode_aset);
    App.openModal('Label QR Inventaris — ' + a.kode_aset, `
      <div style="text-align:center;">
        ${makeQrSvg(verifyUrl)}
        <h3 style="margin:12px 0 4px;">${esc(a.nama)}</h3>
        <div class="tabular" style="font-weight:800;color:var(--navy);margin-bottom:6px;">${esc(a.kode_aset)}</div>
        <small style="color:var(--text-secondary);display:block;margin-bottom:10px;">${esc(a.lokasi)} • ${Number(a.jumlah || 1)} Unit</small>
        ${a.foto_url ? `<div style="margin:8px auto 10px;max-width:220px;"><img src="${esc(a.foto_url)}" alt="${esc(a.nama)}" style="width:100%;max-height:130px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"/></div>` : ''}
        ${pill(a.kondisi)}
      </div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button><a class="btn btn-outline btn-sm" href="#/verifikasi?kode=${encodeURIComponent(a.kode_aset)}" onclick="App.closeModal()">Uji Halaman Verifikasi</a><button class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Cetak Label QR</button>`);
  };

  let _camStream = null;
  let _capturedAsetPhoto = '';

  function stopSarprasCamera() {
    if (_camStream) {
      try { _camStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      _camStream = null;
    }
  }

  window.Views.openQrScannerModal = function () {
    stopSarprasCamera();
    App.openModal('Pindai QR Code Aset (Kamera)', `
      <div style="text-align:center;">
        <div style="position:relative;border-radius:12px;overflow:hidden;background:#091E32;margin-bottom:12px;aspect-ratio:4/3;max-height:280px;display:flex;align-items:center;justify-content:center;">
          <video id="qrScanVideo" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;"></video>
          <div style="position:absolute;inset:18%;border:2px dashed rgba(245,196,67,0.85);border-radius:12px;pointer-events:none;"></div>
        </div>
        <div id="qrScanStatus" style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">Mengaktifkan kamera belakang...</div>
        <div style="display:flex;gap:8px;align-items:center;">
          <input class="input" id="qrManualCode" placeholder="Atau ketik kode aset (mis. INV-2026-001)" style="flex:1;" />
          <button type="button" class="btn btn-gold btn-sm" onclick="Views.handleScannedAsetCode(document.getElementById('qrManualCode').value)">Cek Kode</button>
        </div>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="Views.closeSarprasCamModal()">Tutup</button>`);

    (async function () {
      const vid = document.getElementById('qrScanVideo');
      const stEl = document.getElementById('qrScanStatus');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (stEl) stEl.textContent = 'Kamera tidak tersedia di perangkat/browser ini. Masukkan kode aset di bawah.';
        return;
      }
      try {
        _camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!document.getElementById('qrScanVideo')) { stopSarprasCamera(); return; }
        vid.srcObject = _camStream;
        if ('BarcodeDetector' in window) {
          if (stEl) stEl.textContent = 'Arahkan kamera ke label QR Code aset...';
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const tick = async function () {
            if (!_camStream || !document.getElementById('qrScanVideo')) return;
            try {
              const codes = await detector.detect(vid);
              if (codes && codes.length && codes[0].rawValue) {
                Views.handleScannedAsetCode(codes[0].rawValue);
                return;
              }
            } catch (e) {}
            setTimeout(tick, 320);
          };
          setTimeout(tick, 400);
        } else if (stEl) {
          stEl.textContent = 'Kamera aktif. Browser ini belum mendukung deteksi QR otomatis — ketik kode aset yang terlihat di bawah.';
        }
      } catch (err) {
        if (stEl) stEl.textContent = 'Izin kamera ditolak atau kamera sedang dipakai aplikasi lain. Gunakan input kode manual.';
      }
    })();
  };

  window.Views.closeSarprasCamModal = function () {
    stopSarprasCamera();
    App.closeModal();
  };

  window.Views.handleScannedAsetCode = function (raw) {
    const rawStr = String(raw || '').trim();
    if (!rawStr) return App.toast('Masukkan atau pindai kode aset terlebih dahulu.', 'warn');
    const kirMatch = rawStr.match(/#\/kir\/(.+)$/i) || rawStr.match(/^KIR:(.+)$/i);
    if (kirMatch) {
      Views.closeSarprasCamModal();
      return Views.openRoomQrModal(decodeURIComponent(kirMatch[1].trim()));
    }
    const code = rawStr.toUpperCase();
    const found = (Store.data.inventaris || []).find(function (a) {
      return String(a.kode_aset || '').toUpperCase() === code;
    });
    stopSarprasCamera();
    if (!found) {
      return App.toast('Aset dengan kode "' + code + '" tidak ditemukan.', 'err');
    }
    App.toast('Aset ditemukan: ' + found.nama, 'ok');
    Views.openAsetQR(found.kode_aset);
  };

  window.Views.openCameraAddAsetModal = function () {
    stopSarprasCamera();
    _capturedAsetPhoto = '';
    App.openModal('Tahap 1/2 — Foto Barang via Kamera', `
      <div style="text-align:center;">
        <div style="position:relative;border-radius:12px;overflow:hidden;background:#091E32;margin-bottom:12px;aspect-ratio:4/3;max-height:280px;display:flex;align-items:center;justify-content:center;">
          <video id="asetCamVideo" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;"></video>
          <img id="asetCamPreview" style="display:none;width:100%;height:100%;object-fit:cover;" alt="Hasil Foto"/>
        </div>
        <div id="asetCamMsg" style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">Klik Ambil Foto Barang — AI otomatis menganalisis nama, kategori &amp; estimasi harga.</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-gold btn-sm" id="btnSnapAset" onclick="Views.snapAsetPhoto()">${icon('camera')} Ambil Foto Barang</button>
          <label class="btn btn-outline btn-sm" style="cursor:pointer;margin:0;">
            ${icon('upload')} Pilih / Kamera HP
            <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="Views.onFallbackAsetPhoto(this)" />
          </label>
        </div>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="Views.closeSarprasCamModal()">Batal</button>
    `);

    (async function () {
      const vid = document.getElementById('asetCamVideo');
      const msg = document.getElementById('asetCamMsg');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (msg) msg.textContent = 'Kamera langsung tidak tersedia. Gunakan tombol "Pilih / Kamera HP" di bawah.';
        return;
      }
      try {
        _camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!document.getElementById('asetCamVideo')) { stopSarprasCamera(); return; }
        vid.srcObject = _camStream;
      } catch (err) {
        if (msg) msg.textContent = 'Izin kamera tidak tersedia. Gunakan tombol "Pilih / Kamera HP" di bawah.';
      }
    })();
  };

  window.Views.snapAsetPhoto = function () {
    const vid = document.getElementById('asetCamVideo');
    const prev = document.getElementById('asetCamPreview');
    const msg = document.getElementById('asetCamMsg');
    const btnSnap = document.getElementById('btnSnapAset');
    if (!vid || !vid.videoWidth) return App.toast('Kamera belum siap. Gunakan Pilih / Kamera HP.', 'warn');
    const c = document.createElement('canvas');
    const w = Math.min(1024, vid.videoWidth);
    const h = Math.round((vid.videoHeight / vid.videoWidth) * w);
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(vid, 0, 0, w, h);
    _capturedAsetPhoto = c.toDataURL('image/jpeg', 0.85);
    stopSarprasCamera();
    vid.style.display = 'none';
    if (prev) { prev.src = _capturedAsetPhoto; prev.style.display = 'block'; }
    if (btnSnap) btnSnap.disabled = true;
    if (msg) msg.innerHTML = '<strong>✨ Menganalisis foto dengan AI...</strong> (otomatis mengisi nama &amp; harga)';
    Views.proceedToAsetForm();
  };

  window.Views.onFallbackAsetPhoto = function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const msg = document.getElementById('asetCamMsg');
    const r = new FileReader();
    r.onload = function () {
      const img = new Image();
      img.onload = function () {
        const c = document.createElement('canvas');
        const w = Math.min(1024, img.width || 1024);
        const h = Math.round(((img.height || 768) / (img.width || 1024)) * w);
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        _capturedAsetPhoto = c.toDataURL('image/jpeg', 0.85);
        stopSarprasCamera();
        const vid = document.getElementById('asetCamVideo');
        const prev = document.getElementById('asetCamPreview');
        if (vid) vid.style.display = 'none';
        if (prev) { prev.src = _capturedAsetPhoto; prev.style.display = 'block'; }
        if (msg) msg.innerHTML = '<strong>✨ Menganalisis foto dengan AI...</strong> (otomatis mengisi nama &amp; harga)';
        Views.proceedToAsetForm();
      };
      img.onerror = function () {
        _capturedAsetPhoto = String(r.result || '');
        stopSarprasCamera();
        Views.proceedToAsetForm();
      };
      img.src = String(r.result || '');
    };
    r.readAsDataURL(f);
  };

  window.Views.proceedToAsetForm = async function () {
    stopSarprasCamera();
    let aiDraft = null;
    if (_capturedAsetPhoto && API.isLive) {
      try {
        const b64 = String(_capturedAsetPhoto).replace(/^data:[^;]+;base64,/, '');
        const mimeMatch = String(_capturedAsetPhoto).match(/^data:([^;]+);base64,/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        const res = await API.call('media.aiGenerate', {
          useSearch: true,
          system: 'Kamu adalah auditor & penilai aset sarana prasarana kampus Indonesia yang sangat akurat. Identifikasi merek, tipe/seri, dan cek harga pasar resmi Indonesia (Rupiah/IDR) terbaru. Balas HANYA JSON valid tanpa markdown.',
          prompt: 'Analisis foto barang ini dengan teliti (baca tulisan merek, tipe, atau stiker spesifikasi jika terlihat). Gunakan pencarian harga pasar Indonesia (Tokopedia/Blibli/official store IDR) agar harga akurat minimal 95%. Balas HANYA JSON: {"nama":"nama barang lengkap dengan merek/tipe","merk_seri":"merek, tipe/model, dan no seri jika terlihat","kategori":"pilih tepat satu: Elektronik & IT | Audio Visual | Pendingin Ruangan | Furnitur Kantor | Kendaraan & Operasional","harga":angka_harga_rupiah_indonesia_bulat_tanpa_titik}',
          images: [{ mimeType: mime, data: b64 }]
        });
        if (!res || !res.success) {
          App.toast((res && res.message) || 'AI belum merespons, silakan isi manual.', 'warn');
        } else if (res.data && res.data.text) {
          const cleaned = String(res.data.text).replace(/```json|```/gi, '').trim();
          const m = cleaned.match(/\{[\s\S]*\}/);
          if (m) {
            aiDraft = JSON.parse(m[0]);
            if (aiDraft) {
              aiDraft.harga = Number(String(aiDraft.harga || '0').replace(/[^\d]/g, '')) || 0;
              const kRaw = String(aiDraft.kategori || '').toLowerCase();
              if (/audio|visual|kamera|lensa|mic|speaker|proyektor|video|foto/.test(kRaw)) aiDraft.kategori = 'Audio Visual';
              else if (/ac|pendingin|kipas|kulkas/.test(kRaw)) aiDraft.kategori = 'Pendingin Ruangan';
              else if (/meja|kursi|lemari|rak|furnitur|sofa|papan/.test(kRaw)) aiDraft.kategori = 'Furnitur Kantor';
              else if (/mobil|motor|kendaraan|sepeda|operasional/.test(kRaw)) aiDraft.kategori = 'Kendaraan & Operasional';
              else if (/elektronik|it|laptop|komputer|pc|monitor|printer|router|hp|tablet/.test(kRaw)) aiDraft.kategori = 'Elektronik & IT';
              else if (!['Elektronik & IT', 'Audio Visual', 'Pendingin Ruangan', 'Furnitur Kantor', 'Kendaraan & Operasional'].includes(aiDraft.kategori)) aiDraft.kategori = 'Peralatan Lainnya';
            }
          }
        }
      } catch (err) {
        App.toast('Analisis AI gagal: ' + (err && err.message ? err.message : 'isi manual'), 'warn');
      }
    }
    Views.openAddAsetModal(_capturedAsetPhoto, aiDraft);
    if (aiDraft && aiDraft.nama) {
      App.toast('AI berhasil mengenali: ' + aiDraft.nama + ' (cek & lengkapi sisanya).', 'ok');
    }
  };

  window.Views.openStockOpnameModal = function (roomFilter) {
    const allList = Store.data.inventaris || [];
    if (!allList.length) return App.toast('Belum ada data aset untuk dilakukan Stock Opname.', 'warn');
    const rooms = Array.from(new Set(allList.map(a => String(a.lokasi || '-').trim()).filter(Boolean))).sort();
    const selRoom = roomFilter || '';
    const list = selRoom ? allList.filter(a => String(a.lokasi || '-').trim() === selRoom) : allList;
    App.openModal('Stock Opname & Audit Fisik Aset (' + list.length + ' Entri)', `
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:12px;flex-wrap:wrap;">
        <select class="select" style="flex:1;min-width:200px;" onchange="Views.openStockOpnameModal(this.value)">
          <option value="">Semua Ruangan (${allList.length})</option>
          ${rooms.map(r => `<option value="${esc(r)}" ${r === selRoom ? 'selected' : ''}>${esc(r)} (${allList.filter(x => String(x.lokasi || '-').trim() === r).length})</option>`).join('')}
        </select>
        <small style="color:var(--text-muted);">Cocokkan jumlah fisik &amp; kondisi real tiap barang di ruangan.</small>
      </div>
      <div style="max-height:52vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
        ${list.map(a => {
          const qty = Math.max(1, Number(a.jumlah || 1));
          return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:10px;min-width:190px;flex:1;">
              ${a.foto_url ? `<img src="${esc(a.foto_url)}" style="width:40px;height:40px;object-fit:cover;border-radius:6px;border:1px solid var(--border);"/>` : ''}
              <div>
                <strong style="font-size:13.5px;">${esc(a.kode_aset)} — ${esc(a.nama)}</strong>
                <small style="display:block;color:var(--text-muted);">${esc(a.lokasi)} • Sistem: ${qty} Unit</small>
              </div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <input type="number" min="0" class="input so-qty-inp" data-kode="${esc(a.kode_aset)}" value="${qty}" title="Jumlah Fisik Real" style="width:76px;height:34px;font-size:12.5px;text-align:center;" />
              <select class="select so-kondisi-sel" data-kode="${esc(a.kode_aset)}" style="width:150px;height:34px;font-size:12.5px;">
                ${['Baik', 'Rusak Ringan', 'Rusak Berat'].map(k => `<option ${k === (a.kondisi === 'Rusak Sedang' ? 'Rusak Ringan' : a.kondisi) ? 'selected' : ''}>${k}</option>`).join('')}
              </select>
            </div>
          </div>`;
        }).join('')}
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="Views.saveStockOpname()">${icon('check')} Simpan Hasil Audit &amp; Opname</button>
    `);
  };

  window.Views.saveStockOpname = function () {
    const sels = document.querySelectorAll('.so-kondisi-sel');
    const stamp = new Date().toISOString().slice(0, 10) + ' • ' + ((Store.user && Store.user.nama) || 'Auditor');
    let checked = 0;
    sels.forEach(function (sel) {
      const kode = sel.getAttribute('data-kode');
      const newK = sel.value;
      const qtyInp = document.querySelector('.so-qty-inp[data-kode="' + kode + '"]');
      const newQ = Math.max(0, Number(qtyInp ? qtyInp.value : 1));
      const item = (Store.data.inventaris || []).find(function (x) { return x.kode_aset === kode; });
      if (item) {
        checked++;
        Store.mutate(function (s) {
          const t = (s.inventaris || []).find(function (x) { return x.kode_aset === kode; });
          if (t) {
            t.kondisi = newK;
            t.jumlah = Math.max(1, newQ);
            t.last_opname = stamp;
          }
        });
        if (API.isLive) {
          API.call('aset.update', { kode_aset: kode, kondisi: newK, jumlah: Math.max(1, newQ), last_opname: stamp, lokasi: item.lokasi, penanggung_jawab: item.penanggung_jawab }).catch(function () {});
        }
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Audit Stock Opname selesai! ' + checked + ' aset diverifikasi (' + stamp + ').', 'ok');
  };

  window.Views.openPenghapusanModal = function () {
    const list = Store.data.inventaris || [];
    if (!list.length) return App.toast('Belum ada data aset yang dapat diusulkan penghapusannya.', 'warn');
    const sorted = list.slice().sort(function (a, b) {
      const w = function (k) { return k === 'Rusak Berat' ? 0 : ((k === 'Rusak Ringan' || k === 'Rusak Sedang') ? 1 : 2); };
      return w(a.kondisi) - w(b.kondisi);
    });
    App.openModal('Usulan Penghapusan Barang (Berita Acara)', `
      <form id="frmHapusAset" onsubmit="Views.generateBeritaAcaraHapus(event)">
        <div class="form-group">
          <label class="form-label">Pilih Aset yang Diusulkan Dihapus *</label>
          <select class="select" id="hpKode" required>
            ${sorted.map(a => `<option value="${esc(a.kode_aset)}">${esc(a.kode_aset)} — ${esc(a.nama)} (${esc(a.kondisi)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Alasan Penghapusan *</label>
          <select class="select" id="hpAlasan" required>
            <option value="Rusak Berat &amp; Tidak Ekonomis Diperbaiki">Rusak Berat &amp; Tidak Ekonomis Diperbaiki</option>
            <option value="Melewati Masa Manfaat / Usang">Melewati Masa Manfaat / Usang</option>
            <option value="Hilang / Terkena Bencana">Hilang / Terkena Bencana</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Kronologi / Catatan Pemeriksaan *</label>
          <textarea class="textarea" id="hpCatatan" required placeholder="Jelaskan hasil pengecekan fisik atau alasan penghapusan aset..."></textarea>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-danger btn-sm" onclick="document.getElementById('frmHapusAset').requestSubmit()">${icon('printer')} Terbitkan Berita Acara</button>
    `);
  };

  window.Views.generateBeritaAcaraHapus = function (e) {
    e.preventDefault();
    const kode = document.getElementById('hpKode').value;
    const alasan = document.getElementById('hpAlasan').value;
    const cat = document.getElementById('hpCatatan').value.trim();
    const a = (Store.data.inventaris || []).find(function (x) { return x.kode_aset === kode; });
    if (!a) return;
    const tgl = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const pj = (Store.user && Store.user.nama) || 'Staf Sarpras';
    App.openModal('Berita Acara Usulan Penghapusan Barang', `
      <div style="background:#fff;color:#0F2334;padding:20px;border:1px solid #CBD5E1;border-radius:10px;font-size:13px;line-height:1.6;">
        <div style="text-align:center;border-bottom:2px solid #0B2945;padding-bottom:10px;margin-bottom:14px;">
          <strong style="font-size:14px;display:block;">INSTITUT AGAMA ISLAM KH. AHMAD HASYIM MUZADI</strong>
          <small style="color:#475569;">UNIT SARANA &amp; PRASARANA • BERITA ACARA USULAN PENGHAPUSAN ASET</small>
        </div>
        <p style="margin:0 0 10px;">Pada tanggal <strong>${esc(tgl)}</strong>, telah dilakukan pemeriksaan fisik terhadap aset inventaris berikut:</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:12px;">
          <tr><td style="padding:4px 0;width:150px;">Kode Inventaris</td><td>: <strong>${esc(a.kode_aset)}</strong></td></tr>
          <tr><td style="padding:4px 0;">Nama Barang</td><td>: <strong>${esc(a.nama)}</strong></td></tr>
          <tr><td style="padding:4px 0;">Lokasi / Tahun</td><td>: ${esc(a.lokasi)} (${esc(a.tahun)})</td></tr>
          <tr><td style="padding:4px 0;">Kondisi Terakhir</td><td>: <strong>${esc(a.kondisi)}</strong></td></tr>
          <tr><td style="padding:4px 0;">Alasan Penghapusan</td><td>: ${esc(alasan)}</td></tr>
          <tr><td style="padding:4px 0;">Catatan Pemeriksaan</td><td>: ${esc(cat)}</td></tr>
        </table>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px;text-align:center;">
          <div><small>Pengusul (Staf Sarpras)</small><div style="height:46px;"></div><strong>${esc(pj)}</strong></div>
          <div><small>Mengetahui, Kepala Unit</small><div style="height:46px;"></div><strong>______________________</strong></div>
        </div>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Cetak / Simpan PDF</button>
    `);
  };

  window.Views.openAddAsetModal = function (photoDataUrl, aiDraft) {
    const imgData = photoDataUrl || '';
    const ai = aiDraft || {};
    const katOpts = Views.getAssetCategories().map(c => c.nama);
    App.openModal(imgData ? 'Tahap 2/2 — Profil Barang Inventaris' : 'Tambah Aset Inventaris Baru', `
      <form id="frmAset" onsubmit="Views.saveNewAset(event)">
        <input type="hidden" id="asFotoData" value="${esc(imgData)}" />
        ${imgData ? `
          <div style="display:flex;align-items:center;gap:12px;padding:10px;background:var(--bg-subtle);border-radius:10px;margin-bottom:12px;">
            <img src="${esc(imgData)}" alt="Foto Barang" style="width:68px;height:68px;object-fit:cover;border-radius:8px;border:1px solid var(--border);" />
            <div><strong style="font-size:13px;display:block;">Foto Barang Terlampir ${ai.nama ? '<span class="pill pill-ok" style="margin-left:4px;font-size:10px;">✨ Dianalisis AI</span>' : ''}</strong><small style="color:var(--text-muted);">${ai.nama ? 'Nama &amp; estimasi harga diisi AI. Silakan cek &amp; lengkapi data lainnya.' : 'Foto otomatis tersimpan bersama data aset.'}</small></div>
          </div>
        ` : ''}
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Barang *</label><input class="input" id="asNama" required value="${esc(ai.nama || '')}" placeholder="Contoh: Kursi Kuliah / Kamera Sony" oninput="Views.autoDetectAsetCategory(this.value)"/></div>
          <div class="form-group"><label class="form-label">Merek / Tipe (Opsional)</label><input class="input" id="asSeri" list="asMerekList" autocomplete="off" value="${esc(ai.merk_seri || '')}" placeholder="Contoh: Midea 1 PK / Sony ILCE-6000"/><datalist id="asMerekList">${Views.getMerekOptions().map(m => `<option value="${esc(m)}"></option>`).join('')}</datalist></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori *</label><select class="select" id="asKat">${katOpts.map(k => `<option ${ai.kategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Kondisi Fisik *</label><select class="select" id="asKond"><option>Baik</option><option>Rusak Ringan</option><option>Rusak Berat</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Lokasi Penempatan (Ruangan) *</label>
            ${(() => {
              const ruangOpts = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan'));
              if (!ruangOpts.length) {
                return `<input class="input" id="asLok" required placeholder="Belum ada ruangan — ketik lokasi atau buat di Kelola Fasilitas"/>`;
              }
              return `
                <select class="select" id="asLok" required onchange="var c=document.getElementById('asLokCustom');if(c){c.style.display=this.value==='__LAIN__'?'block':'none';c.required=this.value==='__LAIN__';}">
                  <option value="">-- Pilih Ruangan --</option>
                  ${ruangOpts.map(r => `<option value="${esc(r.nama)}">${esc(r.nama)}${r.lokasi ? ' (' + esc(r.lokasi) + ')' : ''}</option>`).join('')}
                  <option value="__LAIN__">Lokasi Lain (Isi Manual)...</option>
                </select>
                <input class="input" id="asLokCustom" placeholder="Tuliskan lokasi penempatan lainnya..." style="display:none;margin-top:8px;" />
              `;
            })()}
          </div>
          <div class="form-group"><label class="form-label">Tahun Perolehan *</label><input type="number" class="input" id="asTahun" required value="${new Date().getFullYear()}" min="2000" max="2035"/></div>
        </div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Jumlah Unit (Qty) *</label><input type="number" class="input" id="asQty" required value="1" min="1"/></div>
          <div class="form-group"><label class="form-label">Harga Satuan (Rp)</label><input type="number" class="input" id="asHarga" value="${Number(ai.harga || 0)}" min="0"/></div>
          <div class="form-group"><label class="form-label">Sumber Perolehan</label><select class="select" id="asSumber"><option>Anggaran Kampus</option><option>Yayasan</option><option>Hibah / Bantuan</option><option>Swadaya Unit</option></select></div>
        </div>
        <div class="form-group">
          <label class="form-label">Penanggung Jawab * <small style="color:var(--text-muted);font-weight:400;">(Otomatis tersimpan)</small></label>
          <input class="input" id="asPj" list="sarprasPjListAdd" autocomplete="off" required value="${esc((Store.user && Store.user.nama) || 'Staf Sarpras')}"/>
          <datalist id="sarprasPjListAdd">${getSavedPjNames().map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmAset').requestSubmit()">Simpan &amp; Buat QR</button>`);
  };

  window.Views.autoDetectAsetCategory = function (nama) {
    const sel = document.getElementById('asKat');
    if (!sel) return;
    const t = String(nama || '').toLowerCase();
    if (!t) return;
    let pick = '';
    if (/\b(kursi|meja|lemari|rak|papan|whiteboard|bangku|sofa|kabinet|loker|mimbar|podium)\b/.test(t)) pick = 'Furnitur Kantor';
    else if (/\b(ac|kipas|pendingin|exhaust|fan)\b/.test(t)) pick = 'Pendingin Ruangan';
    else if (/\b(kamera|mic|mikrofon|speaker|audio|tripod|lensa|proyektor|lcd|sound|mixer|tv|videotron)\b/.test(t)) pick = 'Audio Visual';
    else if (/\b(mobil|motor|kendaraan|sepeda|avanza|innova)\b/.test(t)) pick = 'Kendaraan & Operasional';
    else if (/\b(laptop|pc|komputer|printer|scanner|router|switch|wifi|lampu|kabel|monitor|ups|server)\b/.test(t)) pick = 'Elektronik & IT';
    if (pick && Array.from(sel.options).some(o => o.value === pick || o.text === pick)) {
      sel.value = pick;
    }
  };

  const DEFAULT_ASET_CATEGORIES = [
    { nama: 'Elektronik & IT', kode: 'EL' },
    { nama: 'Audio Visual', kode: 'AV' },
    { nama: 'Pendingin Ruangan', kode: 'AC' },
    { nama: 'Furnitur Kantor', kode: 'FR' },
    { nama: 'Kendaraan & Operasional', kode: 'KD' },
    { nama: 'Alat Kebersihan & Pertukangan', kode: 'KB' },
    { nama: 'Perlengkapan Ibadah', kode: 'IB' },
    { nama: 'Buku & Pustaka', kode: 'BK' },
    { nama: 'Alat Kesehatan & P3K', kode: 'KS' },
    { nama: 'Olahraga & Kesenian', kode: 'OR' },
    { nama: 'Perlengkapan Kantor / ATK', kode: 'ATK' },
    { nama: 'Peralatan Lainnya', kode: 'LN' }
  ];
  window.Views.DEFAULT_ASET_CATEGORIES = DEFAULT_ASET_CATEGORIES;

  window.Views.getAssetCategories = function () {
    const raw = Store.data && Store.data.settings && Store.data.settings.ASET_CATEGORIES_JSON;
    if (raw) {
      try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed) && parsed.length) return parsed;
      } catch (_) {}
    }
    return DEFAULT_ASET_CATEGORIES.slice();
  };

  window.Views.autoGenerateCatCode = function (nama, existingCodes) {
    const used = {};
    (existingCodes || Views.getAssetCategories().map(c => c.kode)).forEach(c => { used[String(c || '').toUpperCase()] = true; });
    const words = String(nama || '').toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(w => w && !['DAN', 'ATAU', 'DI', 'KE'].includes(w));
    let base = '';
    if (words.length >= 2) base = words.map(w => w[0]).join('').slice(0, 3);
    else if (words.length === 1) base = words[0].slice(0, 2);
    if (!base) base = 'KT';
    let cand = base;
    let n = 2;
    while (used[cand]) { cand = base.slice(0, 2) + n; n++; }
    return cand;
  };

  window.Views.autoGenerateRoomCode = function (nama, existingCodes) {
    const raw = String(nama || '').trim().toUpperCase();
    const mKelas = raw.match(/^KELAS\s*(\d+[A-Z]?)$/i);
    let cand = '';
    if (mKelas) {
      cand = 'K' + mKelas[1];
    } else {
      const alias = {
        'AKADEMIK': 'AKD', 'AREA IAIHM': 'AREA', 'AUDITORIUM LT 2': 'AUD2', 'AUDITORIUM': 'AUD',
        'DISTRIBUTION CENTER': 'DC', 'DOSEN': 'DSN', 'HUMAS': 'HMS', 'LP2M': 'LP2M',
        'MEDIA': 'MED', 'MICROTEACHING': 'MCR', 'PERPUSTAKAAN': 'PERPUS', 'PUSKOM': 'PUSKOM',
        'REKTOR': 'REK', 'RESEPSIONIS': 'RSP', 'TATA USAHA': 'TU', 'WAKIL REKTOR': 'WREK'
      };
      if (alias[raw]) cand = alias[raw];
      else {
        const words = raw.replace(/[^A-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
          cand = words.map(w => (/^\d+$/.test(w) ? w : w[0])).join('').slice(0, 6);
        } else if (words.length === 1) {
          cand = words[0].slice(0, 5);
        } else cand = 'UMUM';
      }
    }
    if (!existingCodes) return cand;
    const used = {};
    existingCodes.forEach(c => { used[String(c || '').toUpperCase()] = true; });
    let out = cand, idx = 2;
    while (used[out]) { out = cand.slice(0, 4) + idx; idx++; }
    return out;
  };

  window.Views.getRoomShortCode = function (roomName) {
    const rmLow = String(roomName || '').trim().toLowerCase();
    const r = (Store.data.fasilitas || []).find(f => String(f.jenis || '').toLowerCase() === 'ruangan' && String(f.nama || '').trim().toLowerCase() === rmLow);
    if (r && r.kode_ruang) return String(r.kode_ruang).trim().toUpperCase();
    return Views.autoGenerateRoomCode(roomName || 'UMUM');
  };

  window.Views.isAsetQrLocked = function () {
    return String((Store.data.settings && Store.data.settings.ASET_QR_LOCKED) || 'false') === 'true';
  };

  window.Views.toggleAsetQrLock = function (locked) {
    if (!isEmergencyAdminUser()) return App.toast('Hanya Admin Darurat yang dapat mengubah kunci mode QR.', 'err');
    const msg = locked
      ? 'Kunci semua kode aset & QR (Mode Sudah Ditempel)?\n\n• Kode aset & QR menjadi permanen.\n• Pindah ruang otomatis dicatat ke Histori Perpindahan Ruang.\n• Nomor aset yang dihapus tidak dipakai ulang.'
      : 'Buka kembali Mode Validasi Awal (Sebelum Tempel QR)?\n\n• Edit lokasi/kategori otomatis menyesuaikan kode aset.\n• Hapus aset otomatis merapatkan nomor urut 001..N di ruangan tersebut.';
    if (!confirm(msg)) return;
    const val = locked ? 'true' : 'false';
    Store.mutate(function (s) {
      if (!s.settings) s.settings = {};
      s.settings.ASET_QR_LOCKED = val;
    });
    App.rerenderActive();
    App.toast(locked ? '🔒 Mode QR Terkunci diaktifkan!' : '🔓 Mode Validasi Awal diaktifkan!', 'ok');
    if (API.isLive && Store.token) {
      API.call('admin.savePublicSettings', { ASET_QR_LOCKED: val }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  function getCatShortCode(kategori, namaFallback) {
    const cats = Views.getAssetCategories();
    const kLow = String(kategori || '').trim().toLowerCase();
    const hit = cats.find(c => String(c.nama || '').trim().toLowerCase() === kLow);
    if (hit && hit.kode) return String(hit.kode).toUpperCase();
    if (namaFallback || kategori) {
      const detected = detectKatFromName(namaFallback || '', kategori);
      const hitDet = cats.find(c => String(c.nama || '').trim().toLowerCase() === detected.toLowerCase());
      if (hitDet && hitDet.kode) return String(hitDet.kode).toUpperCase();
    }
    return Views.autoGenerateCatCode(kategori, []);
  }

  function buildIaihmAsetCode(kategori, kondisi, lokasi, list, namaFallback) {
    const rmCode = Views.getRoomShortCode(lokasi);
    const catCode = getCatShortCode(kategori, namaFallback);
    const prefix = 'IAIHM/INV/' + rmCode + '/';
    let maxSeq = 0;
    const usedSet = {};
    const usedSeqs = {};
    (list || []).forEach(function (x) {
      const k = String(x.kode_aset || '');
      usedSet[k] = true;
      if (k.indexOf(prefix) === 0) {
        const m = k.match(/\/(\d{3,4})$/);
        if (m) {
          const n = Number(m[1]);
          usedSeqs[n] = true;
          maxSeq = Math.max(maxSeq, n);
        }
      }
    });
    let seq;
    if (!Views.isAsetQrLocked()) {
      seq = 1;
      while (usedSeqs[seq]) seq++;
    } else {
      seq = maxSeq + 1;
    }
    let cand = prefix + catCode + '/' + String(seq).padStart(3, '0');
    while (usedSet[cand]) {
      seq++;
      cand = prefix + catCode + '/' + String(seq).padStart(3, '0');
    }
    return cand;
  }
  window.Views.buildIaihmAsetCode = buildIaihmAsetCode;

  window.Views.resequenceRoomAssetsInState = function (s, roomName) {
    const roomLow = String(roomName || '-').trim().toLowerCase();
    const rmCode = Views.getRoomShortCode(roomName);
    const prefix = 'IAIHM/INV/' + rmCode + '/';
    const cats = Views.getAssetCategories();
    const roomItems = (s.inventaris || []).filter(a => String(a.lokasi || '-').trim().toLowerCase() === roomLow);
    if (!roomItems.length) return [];
    const decorated = roomItems.map(function (a, idx) {
      const k = String(a.kode_aset || '');
      let curSeq = 0;
      let legacySeq = 0;
      if (k.indexOf(prefix) === 0) {
        const m = k.match(/\/(\d{3,4})$/);
        if (m) curSeq = Number(m[1]);
      } else if (/^IAIHM\/INV\/\d{2}\/\d{2}\//i.test(k)) {
        const ml = k.match(/\/(\d{3,4})$/);
        if (ml) legacySeq = Number(ml[1]);
      }
      return { a: a, idx: idx, curSeq: curSeq, legacySeq: legacySeq };
    });
    decorated.sort(function (x, y) {
      if (x.curSeq && y.curSeq) return x.curSeq - y.curSeq;
      if (x.curSeq && !y.curSeq) return -1;
      if (!x.curSeq && y.curSeq) return 1;
      if (x.legacySeq && y.legacySeq) return x.legacySeq - y.legacySeq;
      return x.idx - y.idx;
    });
    const mappings = [];
    const mapObj = {};
    decorated.forEach(function (d, i) {
      const a = d.a;
      const oldK = String(a.kode_aset || '');
      const hasValidCat = cats.some(c => String(c.nama || '').trim().toLowerCase() === String(a.kategori || '').trim().toLowerCase());
      if (!hasValidCat) {
        a.kategori = detectKatFromName(a.nama, a.kategori);
      }
      const catCode = getCatShortCode(a.kategori, a.nama);
      const newK = prefix + catCode + '/' + String(i + 1).padStart(3, '0');
      if (oldK !== newK) {
        a.kode_aset = newK;
        if (oldK && oldK.indexOf('__MOVING__:') !== 0) {
          mappings.push({ old_kode: oldK, new_kode: newK, kategori: a.kategori });
          mapObj[oldK] = newK;
        }
      }
    });
    if (Object.keys(mapObj).length) {
      (s.fasilitas || []).forEach(function (r) {
        if (String(r.jenis || '').toLowerCase() !== 'ruangan') return;
        const units = getAcUnits(r);
        let acCh = false;
        units.forEach(function (u) {
          if (u.kode_aset && mapObj[u.kode_aset]) {
            u.kode_aset = mapObj[u.kode_aset];
            acCh = true;
          }
        });
        if (acCh) r.ac_units = units;
      });
    }
    return mappings;
  };

  window.Views.bulkRegenerateAssetCodes = function () {
    if (Views.isAsetQrLocked()) {
      return App.toast('Mode QR Terkunci sedang aktif. Klik "Buka Kunci" terlebih dahulu jika ingin generate ulang kode.', 'warn');
    }
    const inv = Store.data.inventaris || [];
    if (!inv.length) return App.toast('Belum ada aset untuk digenerate ulang.', 'warn');
    if (!confirm('Ganti & rapikan SEMUA (' + inv.length + ') kode aset menjadi format baru Opsi A:\nIAIHM/INV/[KODE_RUANG]/[KAT]/[001..N] per ruangan?\n\nNomor urut tiap ruangan akan dirapatkan mulai dari 001 tanpa lompat.')) return;
    const usedRmCodes = [];
    const roomCodesPayload = [];
    Store.mutate(function (s) {
      (s.fasilitas || []).forEach(function (r) {
        if (String(r.jenis || '').toLowerCase() !== 'ruangan') return;
        const rc = r.kode_ruang ? String(r.kode_ruang).toUpperCase() : Views.autoGenerateRoomCode(r.nama, usedRmCodes);
        usedRmCodes.push(rc);
        r.kode_ruang = rc;
        roomCodesPayload.push({ id: r.id, kode_ruang: rc });
      });
      const seenLok = {};
      const allMappings = [];
      (s.inventaris || []).forEach(function (a) {
        const lk = String(a.lokasi || '-').trim();
        const low = lk.toLowerCase();
        if (seenLok[low]) return;
        seenLok[low] = true;
        const mps = Views.resequenceRoomAssetsInState(s, lk);
        mps.forEach(m => allMappings.push(m));
      });
      window._lastBulkMappings = allMappings;
    });
    const mappings = window._lastBulkMappings || [];
    App.rerenderActive();
    App.toast(mappings.length ? (mappings.length + ' kode aset berhasil diperbarui & dirapatkan (001..N per ruangan)!') : 'Semua kode aset sudah sesuai & rapat!', 'ok');
    if (API.isLive && Store.token && (mappings.length || roomCodesPayload.length)) {
      API.call('aset.bulkRegenerateCodes', { mappings: mappings, room_codes: roomCodesPayload }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  function detectKatFromName(nama, fallbackKat) {
    const t = String(nama || '').toLowerCase();
    if (/\b(kursi|meja|lemari|almari|rak|papan|whiteboard|bangku|sofa|kabinet|loker|mimbar|podium|gorden|karpet|keset|tempat sampah)\b/.test(t)) return 'Furnitur Kantor';
    if (/\b(ac|kipas|pendingin|exhaust|fan|dispenser)\b/.test(t)) return 'Pendingin Ruangan';
    if (/\b(kamera|mic|mikrofon|speaker|audio|tripod|lensa|proyektor|lcd|sound|mixer|tv|videotron|amplifier|switcher|ptz)\b/.test(t)) return 'Audio Visual';
    if (/\b(mobil|motor|kendaraan|sepeda)\b/.test(t)) return 'Kendaraan & Operasional';
    if (/\b(laptop|pc|komputer|desktop|printer|scanner|router|switch|wifi|unifi|mikrotik|kabel|monitor|mouse|keyboard|cpu|ups|server)\b/.test(t)) return 'Elektronik & IT';
    if (/elektronik/i.test(String(fallbackKat || '')) && !/non/i.test(String(fallbackKat || ''))) return 'Elektronik & IT';
    return 'Peralatan Lainnya';
  }

  let _importAsetParsed = [];

  function parseRupiahNum(val) {
    if (typeof val === 'number') return isFinite(val) ? Math.round(val) : 0;
    const s = String(val || '').replace(/[^\d]/g, '');
    return s ? Number(s) : 0;
  }

  function parseExcelYear(val) {
    if (!val) return new Date().getFullYear();
    if (typeof val === 'number' && val > 30000 && val < 60000) {
      const dt = new Date(Math.round((val - 25569) * 86400 * 1000));
      return isNaN(dt.getFullYear()) ? new Date().getFullYear() : dt.getFullYear();
    }
    const m = String(val).match(/(20\d{2}|19\d{2})/);
    return m ? Number(m[1]) : new Date().getFullYear();
  }

  function loadSheetJsLib() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (resolve, reject) {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      sc.onload = function () { resolve(window.XLSX); };
      sc.onerror = function () { reject(new Error('Gagal memuat pembaca Excel (XLSX).')); };
      document.head.appendChild(sc);
    });
  }

  window.Views.openImportAsetModal = function () {
    _importAsetParsed = [];
    App.openModal('Impor Data Aset dari Excel / CSV', `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="padding:12px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);font-size:13px;">
          <strong>Format yang Didukung:</strong> File <code>.xlsx</code>, <code>.xls</code>, atau <code>.csv</code> dari web inventaris lama.<br/>
          <small style="color:var(--text-muted);">Kolom otomatis dikenali: <em>Kode, Nama, Kategori, Kualitas/Kondisi, Lokasi, Penanggung Jawab, Qty, Harga Satuan, Total, Toko, Tgl Perolehan</em>.</small>
        </div>
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
          <label class="btn btn-gold btn-sm" style="cursor:pointer;">
            ${icon('upload')} Pilih File Excel (.xlsx / .csv)
            <input type="file" id="impAsetFile" accept=".xlsx,.xls,.csv" style="display:none;" onchange="Views.onImportAsetFile(this)"/>
          </label>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="impConvertIaihm" checked onchange="if(document.getElementById('impAsetFile').files[0])Views.onImportAsetFile(document.getElementById('impAsetFile'))" />
            <span>Konversi otomatis kode <code>STAI/INV/</code> → <strong><code>IAIHM/INV/</code></strong></span>
          </label>
        </div>
        <div id="impAsetPreview" style="font-size:13px;color:var(--text-muted);">Belum ada file dipilih.</div>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-navy btn-sm" id="btnRunImportAset" disabled onclick="Views.executeImportAset()">${icon('check-circle')} Sinkronkan ke Server</button>
    `);
  };

  window.Views.onImportAsetFile = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    const prevEl = document.getElementById('impAsetPreview');
    const btnRun = document.getElementById('btnRunImportAset');
    if (!f || !prevEl) return;
    prevEl.innerHTML = '⏳ Membaca dan memetakan isi file Excel...';
    if (btnRun) btnRun.disabled = true;
    try {
      const convertPrefix = !!document.getElementById('impConvertIaihm')?.checked;
      let rows = [];
      if (/\.csv$/i.test(f.name)) {
        const txt = await f.text();
        const lines = txt.split(/\r?\n/).filter(Boolean);
        const sep = (lines[0] || '').includes(';') ? ';' : ',';
        const hdr = (lines[0] || '').split(sep).map(h => h.replace(/^"|"$/g, '').trim());
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(sep).map(c => c.replace(/^"|"$/g, '').trim());
          const obj = {};
          hdr.forEach((h, idx) => { obj[h] = cols[idx] || ''; });
          rows.push(obj);
        }
      } else {
        const XLSX = await loadSheetJsLib();
        const buf = await f.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
      }

      const seenCodes = {};
      (Store.data.inventaris || []).forEach(a => { if (a.kode_aset) seenCodes[String(a.kode_aset).trim()] = true; });
      const parsed = [];
      rows.forEach(function (r) {
        const keys = Object.keys(r);
        const pick = function (re) {
          const k = keys.find(x => re.test(String(x || '').trim()));
          return k ? r[k] : '';
        };
        const nama = String(pick(/^(nama|nama barang|aset)$/i) || '').trim();
        if (!nama) return;
        let kode = String(pick(/^(kode|kode_aset|kode aset)$/i) || '').trim();
        const katRaw = String(pick(/^kategori$/i) || '').trim();
        const kualRaw = String(pick(/^(kualitas|kondisi)$/i) || '').trim();
        const lokRaw = String(pick(/^(lokasi|ruang|ruangan)$/i) || '-').trim() || '-';
        const pjRaw = String(pick(/^(penanggung jawab|pj|penanggung_jawab)$/i) || 'Staf Sarpras').trim() || 'Staf Sarpras';
        const qtyRaw = Number(String(pick(/^(qty|jumlah|jml)$/i) || '1').replace(/[^\d]/g, ''));
        const qty = qtyRaw > 0 ? qtyRaw : 1;
        let harga = parseRupiahNum(pick(/^(harga satuan|harga)$/i));
        const totalVal = parseRupiahNum(pick(/^total$/i));
        if (!harga && totalVal > 0) harga = Math.round(totalVal / qty);
        const toko = String(pick(/^toko$/i) || '').trim();
        const tglPer = pick(/^(tgl perolehan|tanggal|tahun)$/i);
        const tahun = parseExcelYear(tglPer);

        let kondisi = 'Baik';
        if (/rusak\s*berat|rusak$/i.test(kualRaw)) kondisi = 'Rusak Berat';
        else if (/rusak\s*(ringan|sedang)|rekondisi/i.test(kualRaw)) kondisi = 'Rusak Ringan';

        const kategori = detectKatFromName(nama, katRaw);
        if (kode && convertPrefix) {
          kode = kode.replace(/^STAI\/INV\//i, 'IAIHM/INV/');
        }
        if (!kode) {
          kode = buildIaihmAsetCode(kategori, kondisi, lokRaw, parsed.concat(Store.data.inventaris || []));
        }
        if (seenCodes[kode]) {
          let sfx = 2;
          while (seenCodes[kode + '-' + sfx]) sfx++;
          kode = kode + '-' + sfx;
        }
        seenCodes[kode] = true;

        const notes = [kualRaw ? 'Kualitas: ' + kualRaw : '', toko && toko !== '-' ? 'Toko: ' + toko : ''].filter(Boolean).join(' | ');
        parsed.push({
          kode_aset: kode,
          nama: nama,
          kategori: kategori,
          lokasi: lokRaw,
          tahun: tahun,
          harga: harga,
          jumlah: qty,
          kondisi: kondisi,
          penanggung_jawab: pjRaw,
          foto_url: '',
          qr_aktif: true,
          catatan: notes
        });
      });

      _importAsetParsed = parsed;
      if (!parsed.length) {
        prevEl.innerHTML = '<div style="color:var(--err-text);">Tidak ada baris aset yang valid ditemukan di file ini.</div>';
        return;
      }
      const totalUnit = parsed.reduce((s, a) => s + a.jumlah, 0);
      const totalValAll = parsed.reduce((s, a) => s + (a.harga * a.jumlah), 0);
      prevEl.innerHTML = `
        <div style="padding:10px 12px;border-radius:10px;background:var(--ok-bg,#dcfce7);color:var(--ok-text,#166534);margin-bottom:10px;">
          ✅ Siap diimpor: <strong>${parsed.length} baris aset</strong> (${totalUnit} unit • Total Nilai: <strong>${rp(totalValAll)}</strong>)
        </div>
        <div style="max-height:240px;overflow:auto;border:1px solid var(--border);border-radius:8px;">
          <table class="table" style="font-size:12px;">
            <thead><tr><th>Kode Baru</th><th>Nama Barang</th><th>Ruang</th><th>Qty</th><th>Kondisi</th><th>Harga</th></tr></thead>
            <tbody>
              ${parsed.slice(0, 12).map(a => `<tr><td><code>${esc(a.kode_aset)}</code></td><td>${esc(a.nama)}</td><td>${esc(a.lokasi)}</td><td>${a.jumlah}</td><td>${esc(a.kondisi)}</td><td>${rp(a.harga)}</td></tr>`).join('')}
              ${parsed.length > 12 ? `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">... dan ${parsed.length - 12} baris lainnya ...</td></tr>` : ''}
            </tbody>
          </table>
        </div>
      `;
      if (btnRun) btnRun.disabled = false;
    } catch (err) {
      prevEl.innerHTML = '<div style="color:var(--err-text);">Gagal membaca file: ' + esc(err && err.message ? err.message : 'Format tidak valid') + '</div>';
    }
  };

  window.Views.executeImportAset = async function () {
    if (!_importAsetParsed.length) return;
    const btn = document.getElementById('btnRunImportAset');
    const prevEl = document.getElementById('impAsetPreview');
    if (btn) { btn.disabled = true; btn.innerHTML = 'Menyinkronkan...'; }
    const total = _importAsetParsed.length;
    let totalIns = 0, totalSkip = 0;
    try {
      if (API.isLive) {
        const CHUNK = 120;
        for (let i = 0; i < total; i += CHUNK) {
          const part = _importAsetParsed.slice(i, i + CHUNK);
          if (prevEl) prevEl.innerHTML = `⏳ Menyinkronkan batch ${Math.min(i + CHUNK, total)} dari ${total} aset ke Google Sheets...`;
          const res = await API.call('aset.importBatch', { items: part });
          if (res && res.success && res.data) {
            totalIns += Number(res.data.inserted || 0);
            totalSkip += Number(res.data.skipped || 0);
          } else {
            throw new Error((res && res.message) || 'Gagal impor batch.');
          }
        }
      } else {
        totalIns = total;
      }
      Store.mutate(function (s) {
        const existMap = {};
        (s.inventaris || []).forEach(a => { existMap[a.kode_aset] = true; });
        _importAsetParsed.forEach(a => {
          if (!existMap[a.kode_aset]) {
            s.inventaris.unshift(a);
            existMap[a.kode_aset] = true;
          }
        });
      });
      await Views.syncRoomsFromInventaris(true);
      _importAsetParsed = [];
      App.closeModal();
      App.rerenderActive();
      App.toast('Berhasil mengimpor ' + totalIns + ' aset & menyinkronkan ruangan!' + (totalSkip ? ' (' + totalSkip + ' duplikat dilewati)' : ''), 'ok');
    } catch (err) {
      if (btn) { btn.disabled = false; btn.innerHTML = 'Coba Sinkronkan Lagi'; }
      App.toast('Impor terhenti: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
    }
  };

  window.Views.resetAllAset = async function () {
    if (!isEmergencyAdminUser()) return App.toast('Hanya Admin Darurat yang dapat mereset seluruh data aset & ruangan.', 'err');
    const invCount = (Store.data.inventaris || []).length;
    const roomCount = (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan').length;
    if (!confirm('Reset SEMUA data aset inventaris (' + invCount + ' entri) beserta seluruh ruangan (' + roomCount + ' ruangan) di Kelola Fasilitas?\n\nData Inventaris & Master Ruangan akan dikosongkan agar Anda bisa mengulang impor Excel dari awal.')) return;
    if (!confirm('Konfirmasi sekali lagi: Yakin hapus permanen seluruh data inventaris & ruangan saat ini?')) return;
    try {
      if (API.isLive) {
        await API.call('aset.resetAll', {});
      }
      Store.mutate(function (s) {
        s.inventaris = [];
        s.fasilitas = (s.fasilitas || []).filter(function (f) { return f.jenis !== 'Ruangan'; });
      });
      _asetPage = 1;
      _recapPage = 1;
      window._kfRoomPage = 1;
      App.rerenderActive();
      App.toast('Seluruh data inventaris & ruangan berhasil direset! Silakan impor ulang Excel.', 'ok');
    } catch (err) {
      App.toast('Gagal mereset inventaris: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
    }
  };

  window.Views.syncRoomsFromInventaris = async function (silentMode) {
    const inv = Store.data.inventaris || [];
    if (!inv.length) {
      if (!silentMode) App.toast('Belum ada data aset inventaris untuk disinkronkan.', 'warn');
      return;
    }
    try {
      let added = 0;
      if (API.isLive) {
        const res = await API.call('fasilitas.syncFromInventaris', {}, { silent: !!silentMode });
        if (res && res.success && res.data) {
          added = Number(res.data.added || 0);
          if (Array.isArray(res.data.items) && res.data.items.length) {
            Store.mutate(function (s) {
              const exist = {};
              (s.fasilitas || []).forEach(f => { exist[String(f.nama || '').trim().toLowerCase()] = true; });
              res.data.items.forEach(it => {
                if (!exist[String(it.nama || '').trim().toLowerCase()]) {
                  s.fasilitas.push(it);
                  exist[String(it.nama || '').trim().toLowerCase()] = true;
                }
              });
            });
          }
        }
      } else {
        Store.mutate(function (s) {
          const exist = {};
          (s.fasilitas || []).forEach(f => { exist[String(f.nama || '').trim().toLowerCase()] = true; });
          inv.forEach(a => {
            const lok = String(a.lokasi || '').trim();
            if (!lok || lok === '-' || exist[lok.toLowerCase()]) return;
            exist[lok.toLowerCase()] = true;
            added++;
            const mKls = lok.match(/(?:kelas|kls|ruang)\s*(\d)/i);
            s.fasilitas.push({
              id: 'FAS-' + (s.fasilitas.length + 1),
              nama: lok,
              jenis: 'Ruangan',
              kapasitas: 30,
              jumlah_unit: 1,
              lokasi: mKls ? ('Gedung Kampus Lt. ' + mKls[1]) : 'Gedung Kampus',
              status: 'Aktif',
              jeda_menit: 30
            });
          });
        });
      }
      if (!silentMode) {
        App.rerenderActive();
        App.toast(added > 0 ? (added + ' ruangan baru berhasil disinkronkan dari Inventaris!') : 'Semua ruangan dari Inventaris sudah terdaftar di Kelola Fasilitas.', 'ok');
      }
    } catch (err) {
      if (!silentMode) App.toast('Gagal sinkron ruangan: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
    }
  };

  window.Views.saveNewAset = function (e) {
    e.preventDefault();
    const yr = Number(document.getElementById('asTahun')?.value || new Date().getFullYear());
    const katVal = document.getElementById('asKat').value;
    const kondVal = document.getElementById('asKond').value;
    const seri = document.getElementById('asSeri')?.value.trim() || '';
    const sumber = document.getElementById('asSumber')?.value || '';
    const fotoData = document.getElementById('asFotoData')?.value || '';
    const rawLok = document.getElementById('asLok').value.trim();
    const finalLok = rawLok === '__LAIN__' ? (document.getElementById('asLokCustom')?.value.trim() || '-') : rawLok;
    const kode = buildIaihmAsetCode(katVal, kondVal, finalLok, Store.data.inventaris);
    const item = {
      kode_aset: kode,
      nama: document.getElementById('asNama').value.trim().toUpperCase(),
      kategori: katVal,
      kondisi: kondVal,
      lokasi: finalLok,
      tahun: yr,
      jumlah: Math.max(1, Number(document.getElementById('asQty')?.value || 1)),
      harga: Number(document.getElementById('asHarga').value || 0),
      penanggung_jawab: (function () { const v = document.getElementById('asPj').value.trim(); rememberPjName(v); return v; })(),
      merek: Views.canonMerek(seri),
      label: '',
      foto_url: fotoData,
      catatan: [seri ? 'Seri: ' + seri : '', sumber ? 'Sumber: ' + sumber : ''].filter(Boolean).join(' | '),
      qr_aktif: true
    };
    Store.mutate(function (s) { s.inventaris.unshift(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Aset ' + kode + ' berhasil dicatat!', 'ok');
    if (API.isLive) {
      API.call('aset.create', Object.assign({}, item, {
        fileBase64: fotoData && fotoData.indexOf('data:image') === 0 ? fotoData : '',
        fileName: fotoData ? (kode + '.jpg') : '',
        fileMime: 'image/jpeg'
      })).catch(function () {});
    }
  };

  // --------------------------------------------------------------------------
  // 2. PAPAN PEMELIHARAAN / MAINTENANCE BOARD (Sesuai Stitch #14)
  // --------------------------------------------------------------------------
  window.Views.maintenance = function () {
    const list = Store.data.perbaikan;
    const masuk = list.filter(x => x.status === 'Laporan Masuk');
    const kerja = list.filter(x => x.status === 'Dalam Pengerjaan');
    const selesai = list.filter(x => x.status === 'Selesai');

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">MANAJEMEN SARANA &amp; PRASARANA</div>
            <h1 class="page-title">Papan Pemeliharaan &amp; Perbaikan Fasilitas</h1>
            <p class="page-sub">Pantau laporan kerusakan, tugaskan teknisi, estimasi biaya, dan verifikasi penyelesaian secara instan.</p>
          </div>
          <div class="page-actions">
            <a href="#/ajukan?jenis=Laporan%20Kerusakan" class="btn btn-gold btn-sm">${icon('plus')} Laporkan Kerusakan</a>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Total Laporan Aktif</span><div class="stat-val tabular">${list.length} Tiket</div></div>
          <div class="card stat-card"><span class="stat-label">Menunggu Penugasan</span><div class="stat-val tabular" style="color:var(--warn-text);">${masuk.length} Tiket</div></div>
          <div class="card stat-card"><span class="stat-label">Dalam Pengerjaan</span><div class="stat-val tabular" style="color:var(--info-text);">${kerja.length} Tiket</div></div>
          <div class="card stat-card"><span class="stat-label">Selesai &amp; Terverifikasi</span><div class="stat-val tabular" style="color:var(--ok-text);">${selesai.length} Tiket</div></div>
        </div>

        <div class="grid grid-3">
          <div class="kanban-col">
            <div class="kanban-head"><span>🟡 Laporan Masuk (${masuk.length})</span></div>
            ${masuk.map(m => `
              <div class="kanban-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  ${pill(m.urgensi)}
                  <small class="tabular" style="color:var(--text-muted);">${esc(m.kategori)} • #${esc(m.id)}</small>
                </div>
                <strong>${esc(m.judul)}</strong>
                <small style="color:var(--text-secondary);">${icon('map-pin')} ${esc(m.lokasi)}</small>
                <div style="background:var(--bg-subtle);padding:7px 10px;border-radius:7px;display:flex;justify-content:space-between;font-size:12.5px;">
                  <span>Estimasi Biaya</span><strong>${rp(m.estimasi_biaya)}</strong>
                </div>
                <button type="button" class="btn btn-navy btn-sm btn-block" onclick="Views.assignTeknisi('${esc(m.id)}')">${icon('users')} Tugaskan Teknisi</button>
              </div>
            `).join('') || '<small style="color:var(--text-muted);">Tidak ada antrean.</small>'}
          </div>

          <div class="kanban-col">
            <div class="kanban-head"><span>🔵 Dalam Pengerjaan (${kerja.length})</span></div>
            ${kerja.map(m => `
              <div class="kanban-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="pill pill-info">Dikerjakan</span>
                  <small class="tabular" style="color:var(--text-muted);">${esc(m.kategori)} • #${esc(m.id)}</small>
                </div>
                <strong>${esc(m.judul)}</strong>
                <small style="color:var(--text-secondary);">${icon('map-pin')} ${esc(m.lokasi)}</small>
                <div style="background:var(--bg-subtle);padding:7px 10px;border-radius:7px;font-size:12.5px;">
                  <div style="display:flex;justify-content:space-between;"><span>Teknisi</span><strong>${esc(m.teknisi || 'Andi')}</strong></div>
                  <div style="display:flex;justify-content:space-between;"><span>Target</span><strong style="color:var(--info-text);">${esc(m.estimasi_selesai || 'Hari ini')}</strong></div>
                </div>
                <button type="button" class="btn btn-gold btn-sm btn-block" onclick="Views.finishMaintenance('${esc(m.id)}')">${icon('check-circle')} Tandai Selesai</button>
              </div>
            `).join('') || '<small style="color:var(--text-muted);">Tidak ada pekerjaan berlangsung.</small>'}
          </div>

          <div class="kanban-col">
            <div class="kanban-head"><span>🟢 Selesai (${selesai.length})</span></div>
            ${selesai.map(m => `
              <div class="kanban-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="pill pill-ok">✓ Selesai &amp; Terverifikasi</span>
                  <small class="tabular" style="color:var(--text-muted);">#${esc(m.id)}</small>
                </div>
                <strong>${esc(m.judul)}</strong>
                <small style="color:var(--text-secondary);">${icon('map-pin')} ${esc(m.lokasi)}</small>
                <div style="background:var(--bg-subtle);padding:7px 10px;border-radius:7px;display:flex;justify-content:space-between;font-size:12.5px;">
                  <span>Verifikasi</span><strong style="color:var(--ok-text);">${esc(m.verifikasi_oleh || 'Kepala Unit Sarpras')}</strong>
                </div>
                ${(Store.canDelete() || Store.role === 'Staf Sarpras') ? `<button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:4px;align-self:flex-end;" onclick="Views.deleteMaintenance('${esc(m.id)}')">${icon('trash')} Hapus</button>` : ''}
              </div>
            `).join('')}
          </div>
          </div>
        </div>

      </div>
    `;
  };

  window.Views.assignTeknisi = function (id) {
    App.openModal('Tugaskan Teknisi — #' + id, `
      <div class="form-group">
        <label class="form-label">Pilih Teknisi</label>
        <select class="select" id="mntTeknisi"><option>Andi Saputra</option><option>Budi Santoso</option><option>Dedi Pratama</option></select>
      </div>
      <div class="form-group">
        <label class="form-label">Estimasi Biaya (Rp)</label>
        <input type="number" class="input" id="mntBiaya" value="350000"/>
      </div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="Views.confirmAssign('${esc(id)}')">Tugaskan Sekarang</button>`);
  };

  window.Views.confirmAssign = function (id) {
    const tek = document.getElementById('mntTeknisi').value;
    const biaya = Number(document.getElementById('mntBiaya').value || 0);
    Store.mutate(function (s) {
      const m = s.perbaikan.find(x => x.id === id);
      if (m) { m.status = 'Dalam Pengerjaan'; m.teknisi = tek; m.estimasi_biaya = biaya; }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Tiket #' + id + ' ditugaskan ke ' + tek, 'ok');
    API.call('maintenance.update', { id: id, status: 'Dalam Pengerjaan', teknisi: tek, estimasi_biaya: biaya }).catch(function () {});
  };

  window.Views.finishMaintenance = function (id) {
    const verifier = (Store.user && Store.user.nama) || 'Kepala Unit Sarpras';
    Store.mutate(function (s) {
      const m = s.perbaikan.find(x => x.id === id);
      if (m) { m.status = 'Selesai'; m.verifikasi_oleh = verifier; }
    });
    App.rerenderActive();
    App.toast('Perbaikan #' + id + ' selesai & terverifikasi!', 'ok');
    API.call('maintenance.update', { id: id, status: 'Selesai' }).catch(function () {});
  };

  window.Views.deleteMaintenance = function (id) {
    if (!Store.canDelete() && Store.role !== 'Staf Sarpras') {
      return App.toast('Anda tidak memiliki izin menghapus data pemeliharaan.', 'err');
    }
    if (!confirm('Hapus permanen kartu pemeliharaan #' + id + '?')) return;
    Store.mutate(function (s) {
      s.perbaikan = (s.perbaikan || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Kartu pemeliharaan dihapus.', 'ok');
    if (API.isLive) {
      API.call('maintenance.delete', { id: id }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  // --------------------------------------------------------------------------
  // 3. JADWAL & BOOKING FASILITAS (Sesuai Stitch #2)
  // --------------------------------------------------------------------------
  let _selectedRuang = 'Semua Ruangan';
  let _bookingMonth = new Date().toISOString().slice(0, 7);
  let _bookingViewMode = 'calendar';

  function getMonthlyRoomEvents(ruangFilter) {
    const out = [];
    const seen = {};
    const tiketByAgenda = {};
    (Store.data.tiket || []).forEach(function (t) {
      if (t.no_agenda) tiketByAgenda[String(t.no_agenda).trim()] = t;
    });
    const kendaraanSet = {};
    (Store.data.fasilitas || []).filter(f => f.jenis === 'Kendaraan').forEach(k => {
      kendaraanSet[String(k.nama || '').trim().toLowerCase()] = true;
    });
    const isKendaraanBooking = function (b) {
      return String(b.jenis_booking || '') === 'Kendaraan' || Boolean(kendaraanSet[String(b.fasilitas || '').trim().toLowerCase()]);
    };
    const isInternalOrDriver = Store.isInternal() || Store.role === 'Driver';
    (Store.data.booking || []).forEach(function (b) {
      const linkedTk = b.no_agenda ? tiketByAgenda[String(b.no_agenda).trim()] : null;
      const effStatus = linkedTk ? String(linkedTk.status || b.status || 'Menunggu') : String(b.status || 'Menunggu');
      if (['Dibatalkan', 'Ditolak'].includes(effStatus)) return;
      if (linkedTk && effStatus === 'Selesai') return;
      const isKend = isKendaraanBooking(b);
      const isVehMaint = String(b.jenis_booking || '') === 'Perawatan Kendaraan' || (isKend && effStatus === 'Pemeliharaan');
      if (isVehMaint && !isInternalOrDriver) return;
      if (ruangFilter === 'Khusus Ruangan' && isKend) return;
      if (ruangFilter === 'Khusus Kendaraan' && !isKend) return;
      if (ruangFilter !== 'Semua Ruangan' && ruangFilter !== 'Khusus Ruangan' && ruangFilter !== 'Khusus Kendaraan' && String(b.fasilitas || '').trim().toLowerCase() !== ruangFilter.toLowerCase()) return;
      const tgl = String(b.tanggal || '').slice(0, 10);
      if (!tgl) return;
      seen[String(b.fasilitas || '').toLowerCase() + '|' + tgl + '|' + String(b.slot_jam || '')] = true;
      if (String(b.jenis_booking || '') === 'Barang' && b.id) {
        seen['barang|' + String(b.id) + '|' + tgl] = true;
      }
      out.push({
        id: b.id || '',
        no_agenda: b.no_agenda || '',
        no_tiket: linkedTk ? (linkedTk.no_tiket || '') : '',
        lampiran_url: linkedTk ? (linkedTk.lampiran_url || '') : '',
        hasTiket: Boolean(linkedTk),
        source: 'booking',
        isKendaraan: isKend,
        tgl: tgl,
        ruang: b.fasilitas || '-',
        slot: b.slot_jam || '-',
        judul: b.keperluan || effStatus || 'Booking',
        pemohon: b.pemohon || '-',
        unit: b.unit || '',
        status: effStatus
      });
    });
    (Store.data.tiket || []).forEach(function (t) {
      if (t.jenis_layanan !== 'Peminjaman Ruangan' && t.jenis_layanan !== 'Peminjaman Barang') return;
      if (['Dibatalkan', 'Ditolak', 'Selesai'].includes(String(t.status || ''))) return;
      const rawLok = String(t.lokasi || '');
      const tRooms = rawLok.split('•')[0].split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      const tglM = rawLok.match(/(\d{4}-\d{2}-\d{2})/);
      const tgl = tglM ? tglM[1] : String(t.target_selesai || '').slice(0, 10);
      if (!tgl) return;
      if (t.jenis_layanan === 'Peminjaman Barang') {
        const lokName = tRooms[0] || rawLok || 'Peminjaman Barang';
        if (ruangFilter !== 'Semua Ruangan' && lokName.toLowerCase() !== ruangFilter.toLowerCase()) return;
        const keyB = 'barang|' + (t.no_tiket || '') + '|' + tgl;
        if (seen[keyB]) return;
        seen[keyB] = true;
        out.push({
          id: t.no_tiket || '',
          no_tiket: t.no_tiket || '',
          lampiran_url: t.lampiran_url || '',
          source: 'tiket',
          isBarang: true,
          tgl: tgl,
          ruang: '📦 Barang (' + lokName + ')',
          slot: 'Pinjam Barang',
          judul: t.judul || 'Peminjaman Barang',
          pemohon: t.pemohon || '-',
          unit: t.unit || '',
          status: t.status || 'Diproses'
        });
        return;
      }
      if (!tRooms.length) return;
      const slotM = rawLok.match(/(\d{1,2}[:.]\d{2}\s*[-–]\s*\d{1,2}[:.]\d{2})/);
      const slot = slotM ? slotM[1] : '-';
      tRooms.forEach(function (tRuang) {
        if (ruangFilter !== 'Semua Ruangan' && ruangFilter !== 'Khusus Ruangan' && ruangFilter !== 'Khusus Kendaraan' && tRuang.toLowerCase() !== ruangFilter.toLowerCase()) return;
        if (ruangFilter === 'Khusus Kendaraan') return;
        const key = tRuang.toLowerCase() + '|' + tgl + '|' + slot;
        if (seen[key]) return;
        seen[key] = true;
        out.push({
          id: t.no_tiket || '',
          no_tiket: t.no_tiket || '',
          lampiran_url: t.lampiran_url || '',
          source: 'tiket',
          tgl: tgl,
          ruang: tRuang,
          slot: slot,
          judul: t.judul || 'Peminjaman Ruangan',
          pemohon: t.pemohon || '-',
          unit: t.unit || '',
          status: t.status || 'Diproses'
        });
      });
    });
    return out;
  }

  function getVehicleStatusMeta(k) {
    let hist = [];
    try { hist = typeof k.histori_servis === 'string' ? JSON.parse(k.histori_servis || '[]') : (Array.isArray(k.histori_servis) ? k.histori_servis : []); } catch (_) { hist = []; }
    if (!Array.isArray(hist)) hist = [];
    const kmNow = Number(k.km_sekarang || 0);
    const kmLast = Number(k.km_servis_terakhir || 0);
    const interval = Math.max(500, Number(k.interval_servis_km || 5000));
    const nextServisKm = kmLast + interval;
    const sisaKm = nextServisKm - kmNow;
    const kmLevel = kmNow > 0 ? (sisaKm <= 0 ? 'due' : (sisaKm <= 500 ? 'warn' : 'ok')) : 'ok';

    const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();
    function daysLeft(iso) {
      const s = String(iso || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
      return Math.round((new Date(s + 'T00:00:00').getTime() - todayMs) / 86400000);
    }
    const p1 = String(k.pajak_tahunan_jt || '').slice(0, 10);
    const p5 = String(k.pajak_5th_jt || '').slice(0, 10);
    const d1 = daysLeft(p1);
    const d5 = daysLeft(p5);
    const minTaxDays = [d1, d5].filter(x => x !== null).sort((a, b) => a - b)[0];
    const taxLevel = minTaxDays !== undefined ? (minTaxDays <= 0 ? 'due' : (minTaxDays <= 30 ? 'warn' : 'ok')) : 'ok';
    const totalBiaya = hist.reduce((s, h) => s + Number(h.biaya || 0), 0);
    const needsAction = kmLevel !== 'ok' || taxLevel !== 'ok' || String(k.status || '') === 'Pemeliharaan';
    return { hist, kmNow, kmLast, interval, nextServisKm, sisaKm, kmLevel, p1, p5, d1, d5, taxLevel, totalBiaya, needsAction };
  }

  function isAcExcluded(room) {
    let raw = [];
    try { raw = typeof room.ac_units === 'string' ? JSON.parse(room.ac_units || '[]') : (Array.isArray(room.ac_units) ? room.ac_units : []); } catch (_) { raw = []; }
    return Array.isArray(raw) && raw.some(u => u && u.__no_ac);
  }

  function getAcUnits(room) {
    let units = [];
    try { units = typeof room.ac_units === 'string' ? JSON.parse(room.ac_units || '[]') : (Array.isArray(room.ac_units) ? room.ac_units : []); } catch (_) { units = []; }
    return Array.isArray(units) ? units.filter(u => u && !u.__no_ac) : [];
  }

  function getAcRoomStatusMeta(room) {
    const units = getAcUnits(room);
    const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();
    let normalCount = 0, warnCount = 0, brokenCount = 0, dueWashCount = 0, openIssuesCount = 0, totalBiaya = 0, unpaidBiaya = 0, unpaidCount = 0;
    units.forEach(function (u) {
      const k = String(u.kondisi || 'Normal');
      if (k === 'Rusak') brokenCount++;
      else if (k === 'Kurang Dingin') warnCount++;
      else normalCount++;
      const hist = Array.isArray(u.histori) ? u.histori : [];
      hist.forEach(function (h) {
        const b = Number(h.biaya || 0);
        totalBiaya += b;
        if (b > 0 && !h.lunas) { unpaidBiaya += b; unpaidCount++; }
        if (h.status === 'Dilaporkan' || h.status === 'Diproses') openIssuesCount++;
      });
      const interval = Math.max(15, Number(u.interval_hari || 75));
      const lc = String(u.last_cuci || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(lc)) {
        const diff = Math.round((todayMs - new Date(lc + 'T00:00:00').getTime()) / 86400000);
        if (diff >= interval) dueWashCount++;
      }
    });
    const statusLevel = (openIssuesCount > 0 || brokenCount > 0 || warnCount > 0) ? 'issue' : (dueWashCount > 0 ? 'wash' : 'ok');
    return { units, normalCount, warnCount, brokenCount, dueWashCount, openIssuesCount, totalBiaya, unpaidBiaya, unpaidCount, statusLevel };
  }

  window.Views.renderAcAlertCard = function () {
    const allRooms = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan'));
    const ruangList = allRooms.filter(r => !isAcExcluded(r));
    if (!ruangList.length) return '';
    const metas = ruangList.map(r => ({ r, m: getAcRoomStatusMeta(r) }));
    const issueRooms = metas.filter(x => x.m.statusLevel === 'issue');
    const washRooms = metas.filter(x => x.m.statusLevel === 'wash');
    const totalUnits = metas.reduce((s, x) => s + x.m.units.length, 0);
    const alertList = issueRooms.concat(washRooms);
    return `
      <div class="card mb-24" id="acAlertCard" style="border-left:4px solid ${issueRooms.length ? '#EF4444' : (washRooms.length ? '#F59E0B' : '#0EA5E9')};">
        <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
          <div>
            <h2 class="sec-title">❄️ Pantauan AC Ruangan (${ruangList.length} Ruang • ${totalUnits} Unit Terdata)</h2>
            <small style="color:var(--text-muted);">Ruangan tanpa laporan kendala otomatis dianggap aman; fokus eksekusi pada laporan masuk &amp; cuci rutin 2,5 bulan (75 hari).</small>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.exportAcReportPdf()">${icon('printer')} Laporan PDF AC</button>
            ${Store.canAccess('kelola-fasilitas') ? `<a href="#/kelola-fasilitas" class="btn btn-navy btn-xs">Kelola AC</a>` : ''}
          </div>
        </div>
        ${alertList.length ? `
          <div class="grid grid-2" style="gap:10px;">
            ${alertList.slice(0, 8).map(({ r, m }) => `
              <div onclick="Views.openRoomAcModal('${esc(r.id)}')" style="padding:10px 12px;border-radius:10px;border:1px solid ${m.statusLevel === 'issue' ? '#fca5a5' : '#fcd34d'};background:${m.statusLevel === 'issue' ? 'rgba(239,68,68,0.06)' : 'rgba(245,158,11,0.06)'};cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <strong style="font-size:13.5px;">❄️ ${esc(r.nama)}</strong>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
                    ${m.openIssuesCount > 0 ? `<span class="pill pill-err" style="font-size:10.5px;">🚨 ${m.openIssuesCount} Laporan Kendala</span>` : ''}
                    ${m.brokenCount > 0 ? `<span class="pill pill-err" style="font-size:10.5px;">${m.brokenCount} Rusak</span>` : ''}
                    ${m.warnCount > 0 ? `<span class="pill pill-warn" style="font-size:10.5px;">${m.warnCount} Kurang Dingin</span>` : ''}
                    ${m.dueWashCount > 0 ? `<span class="pill pill-warn" style="font-size:10.5px;">🧼 ${m.dueWashCount} Waktunya Cuci (75 hr)</span>` : ''}
                  </div>
                </div>
                <span class="btn btn-outline btn-xs" style="flex-shrink:0;">Tindak Lanjuti</span>
              </div>
            `).join('')}
          </div>
        ` : '<div style="font-size:12.5px;color:var(--ok-text);font-weight:600;">✅ Seluruh AC ruangan dalam kondisi aman (tidak ada laporan kendala masuk atau jadwal cuci yang terlewat).</div>'}
      </div>
    `;
  };

  window.Views.renderVehicleMaintenanceAlertCard = function () {
    const kendList = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Kendaraan'));
    if (!kendList.length) return '';
    const alerts = kendList.map(k => ({ k, meta: getVehicleStatusMeta(k) })).filter(x => x.meta.needsAction);
    const canManage = Store.role === 'Super Admin' || Store.role === 'Kepala Unit' || Store.role === 'Staf Sarpras' || Store.role === 'Driver';
    return `
      <div class="card mb-24" id="vehMaintAlertCard" style="border-left:4px solid ${alerts.length ? '#F59E0B' : '#10B981'};">
        <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
          <div>
            <h2 class="sec-title">🔧 Pantauan Servis KM &amp; Pajak Kendaraan (${alerts.length ? (alerts.length + ' Perlu Perhatian') : 'Semua Armada Aman'})</h2>
            <small style="color:var(--text-muted);">Pengingat otomatis servis berkala kilometer, jatuh tempo pajak STNK/5-tahunan, dan status bengkel.</small>
          </div>
          ${Store.canAccess('kelola-fasilitas') ? `<a href="#/kelola-fasilitas" class="btn btn-outline btn-xs">${icon('settings')} Kelola Armada</a>` : ''}
        </div>
        ${alerts.length ? `
          <div class="grid grid-2" style="gap:10px;">
            ${alerts.map(({ k, meta }) => {
              const badges = [];
              if (String(k.status || '') === 'Pemeliharaan') badges.push('<span class="pill pill-err" style="font-size:10.5px;">🔧 Pemeliharaan / Bengkel</span>');
              if (meta.kmLevel === 'due') badges.push(`<span class="pill pill-err" style="font-size:10.5px;">⚠️ Lewat Servis KM (${meta.kmNow.toLocaleString('id-ID')}/${meta.nextServisKm.toLocaleString('id-ID')} km)</span>`);
              else if (meta.kmLevel === 'warn') badges.push(`<span class="pill pill-warn" style="font-size:10.5px;">📏 Sisa ${meta.sisaKm.toLocaleString('id-ID')} km lagi servis</span>`);
              if (meta.d1 !== null && meta.d1 <= 30) badges.push(`<span class="pill ${meta.d1 <= 0 ? 'pill-err' : 'pill-warn'}" style="font-size:10.5px;">📄 Pajak Tahunan ${meta.d1 <= 0 ? 'Jatuh Tempo' : ('H-' + meta.d1)} (${esc(meta.p1)})</span>`);
              if (meta.d5 !== null && meta.d5 <= 30) badges.push(`<span class="pill ${meta.d5 <= 0 ? 'pill-err' : 'pill-warn'}" style="font-size:10.5px;">🪪 Pajak 5 Thn ${meta.d5 <= 0 ? 'Jatuh Tempo' : ('H-' + meta.d5)} (${esc(meta.p5)})</span>`);
              return `
                <div ${canManage ? `onclick="Views.openVehicleServiceModal('${esc(k.id)}')"` : ''} style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);${canManage ? 'cursor:pointer;' : ''}display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <strong style="font-size:13.5px;">🚗 ${esc(k.nama)}</strong> <small style="color:var(--text-muted);">(${esc(k.lokasi || '-')})</small>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">${badges.join('')}</div>
                  </div>
                  ${canManage ? `<span class="btn btn-outline btn-xs" style="flex-shrink:0;">Detail</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : '<div style="font-size:12.5px;color:var(--ok-text);font-weight:600;">✅ Seluruh kendaraan dalam kondisi siap pakai, belum ada servis KM atau pajak mendekati jatuh tempo.</div>'}
      </div>
    `;
  };

  window.Views.renderUpcomingUsageCard = function (opts) {
    const o = opts || {};
    const nowL = new Date();
    const todayL = nowL.getFullYear() + '-' + String(nowL.getMonth() + 1).padStart(2, '0') + '-' + String(nowL.getDate()).padStart(2, '0');
    const tomD = new Date(nowL.getFullYear(), nowL.getMonth(), nowL.getDate() + 1);
    const tomL = tomD.getFullYear() + '-' + String(tomD.getMonth() + 1).padStart(2, '0') + '-' + String(tomD.getDate()).padStart(2, '0');
    const isBarangEv = function (ev) { return !!(ev.isBarang || String(ev.ruang || '').startsWith('📦')); };
    const upcomingAll = getMonthlyRoomEvents('Semua Ruangan')
      .filter(ev => ev.tgl >= todayL)
      .sort((a, b) => a.tgl.localeCompare(b.tgl) || String(a.slot || '').localeCompare(String(b.slot || '')));
    const ruangList = upcomingAll.filter(ev => !ev.isKendaraan && !isBarangEv(ev));
    const kendList = upcomingAll.filter(ev => ev.isKendaraan);
    const barangList = upcomingAll.filter(ev => isBarangEv(ev));
    const fmtDayBadge = function (iso) {
      if (iso === todayL) return '<span class="pill pill-ok" style="font-size:10.5px;padding:1px 7px;">Hari Ini</span>';
      if (iso === tomL) return '<span class="pill pill-info" style="font-size:10.5px;padding:1px 7px;">Besok</span>';
      const dt = new Date(iso + 'T00:00:00');
      return '<span class="pill pill-muted" style="font-size:10.5px;padding:1px 7px;">' + esc(dt.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })) + '</span>';
    };
    const renderCol = function (title, iconTxt, list, emptyMsg) {
      return `
        <div style="border:1px solid var(--border-light);border-radius:12px;padding:12px;background:var(--bg-surface);display:flex;flex-direction:column;gap:8px;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid var(--border-light);">
            <strong style="font-size:13.5px;color:var(--text-primary);">${iconTxt} ${title} (${list.length})</strong>
            ${list.length > 4 ? '<small style="color:var(--text-muted);font-size:11px;">Scroll untuk lainnya ↕</small>' : ''}
          </div>
          <div data-lenis-prevent style="display:flex;flex-direction:column;gap:8px;max-height:368px;overflow-y:auto;padding-right:2px;">
            ${list.length ? list.map(ev => {
              const pillCls = ev.status === 'Disetujui' ? 'pill-ok' : (ev.status === 'Kegiatan Internal' ? 'pill-info' : (ev.status === 'Pemeliharaan' ? 'pill-err' : 'pill-warn'));
              const ruangLbl = String(ev.ruang || '').startsWith(iconTxt) ? String(ev.ruang || '') : (iconTxt + ' ' + String(ev.ruang || ''));
              return `
                <div onclick="Views.openDayBookingModal('${esc(ev.tgl)}')" style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);cursor:pointer;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-shrink:0;" onmouseover="this.style.borderColor='var(--navy)'" onmouseout="this.style.borderColor='var(--border-light)'">
                  <div style="min-width:0;flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                      ${fmtDayBadge(ev.tgl)}
                      <strong style="font-size:13px;color:var(--text-primary);">${esc(ruangLbl)}</strong>
                    </div>
                    <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ev.judul)}</div>
                    <small style="display:block;color:var(--text-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🕒 ${esc(ev.slot)}${ev.unit ? ' • ' + esc(ev.unit) : ''}${ev.pemohon ? ' • ' + esc(ev.pemohon) : ''}</small>
                  </div>
                  <span class="pill ${pillCls}" style="font-size:10.5px;flex-shrink:0;">${esc(ev.status)}</span>
                </div>
              `;
            }).join('') : `<div style="text-align:center;padding:18px;color:var(--text-muted);font-size:12.5px;">${emptyMsg}</div>`}
          </div>
        </div>
      `;
    };
    return `
      <div class="card mb-24" id="upcomingUsageCard">
        <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
          <div>
            <h2 class="sec-title">📅 Agenda Penggunaan Terdekat — Ruangan, Kendaraan &amp; Barang (${upcomingAll.length})</h2>
            <small style="color:var(--text-muted);">${esc(o.subtitle || 'Daftar pemakaian ruangan, kendaraan, dan peminjaman barang terdekat mulai hari ini ke depan.')}</small>
          </div>
          <a href="#/booking" class="btn btn-outline btn-xs">${icon('calendar-check')} Buka Kalender Lengkap</a>
        </div>
        <div class="grid grid-3" style="gap:14px;align-items:start;">
          ${renderCol('Jadwal Ruangan', '🏢', ruangList, 'Belum ada agenda ruangan terdekat.')}
          ${renderCol('Jadwal Kendaraan', '🚗', kendList, 'Belum ada agenda kendaraan terdekat.')}
          ${renderCol('Peminjaman Barang', '📦', barangList, 'Belum ada jadwal peminjaman barang terdekat.')}
        </div>
      </div>
    `;
  };

  window.Views.setBookingViewMode = function (mode) {
    _bookingViewMode = mode === 'list' ? 'list' : 'calendar';
    App.rerenderActive();
  };
  window.Views.shiftBookingMonth = function (delta) {
    const pts = _bookingMonth.split('-').map(Number);
    const d = new Date(pts[0], (pts[1] || 1) - 1 + delta, 1);
    _bookingMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    App.rerenderActive();
  };

  window.Views.booking = function () {
    const ruangList = Store.sortRoomList(Store.data.fasilitas.filter(f => f.jenis === 'Ruangan'));
    const kendaraanList = Store.sortRoomList(Store.data.fasilitas.filter(f => f.jenis === 'Kendaraan'));
    const isDriver = Store.role === 'Driver';
    const canScheduleVehicle = isDriver || Store.role === 'Staf Sarpras' || Store.role === 'Kepala Unit' || Store.role === 'Super Admin';
    const pts = _bookingMonth.split('-').map(Number);
    const yr = pts[0], mo = (pts[1] || 1) - 1;
    const monthLabel = new Date(yr, mo, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const firstDayIdx = (new Date(yr, mo, 1).getDay() + 6) % 7; // 0 = Senin
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    const todayStr = new Date().toISOString().slice(0, 10);
    const events = getMonthlyRoomEvents(_selectedRuang);

    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">${isDriver ? 'KALENDER PENJADWALAN KENDARAAN &amp; RUANGAN • MODE DRIVER' : (Store.isInternal() ? 'KALENDER SUMBER DAYA BULANAN • MODE STAF &amp; ADMIN' : 'KALENDER KETERSEDIAAN RUANGAN KAMPUS • MODE PENGGUNA')}</div>
            <h1 class="page-title">Kalender Jadwal Ruangan &amp; Kendaraan</h1>
            <p class="page-sub">${isDriver ? 'Pantau jadwal ruangan kampus sekaligus kelola penjadwalan kendaraan operasional secara real-time tanpa bentrok.' : 'Pantau jadwal pemakaian ruangan &amp; kendaraan selama 1 bulan penuh agar tidak terjadi bentrok jadwal.'}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${canScheduleVehicle ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openVehicleScheduleModal()">${icon('plus')} Jadwalkan Kendaraan</button>` : ''}
            ${isDriver ? `<button type="button" class="btn btn-navy btn-sm" onclick="Views.openVehicleKmModal()">📏 Update KM</button><button type="button" class="btn btn-outline btn-sm" onclick="Views.openVehicleServiceModal('', 'Perbaikan')">🔧 Lapor Kendala / Servis</button>` : ''}
            ${Store.canAccess('kelola-fasilitas') ? `<a href="#/kelola-fasilitas" class="btn btn-navy btn-sm">${icon('settings')} Kelola Fasilitas &amp; Stok</a>` : ''}
            <span class="pill pill-ok">● Disetujui</span>
            <span class="pill pill-info">● Kegiatan Internal</span>
            <span class="pill pill-warn">● Menunggu / Diproses</span>
            <span class="pill pill-err">● Pemeliharaan</span>
          </div>
        </div>

        <div class="grid grid-3 mb-24">
          <div class="card">
            <label class="form-label">Filter Ruangan / Kendaraan</label>
            <select class="select" onchange="Views.setBookingRuang(this.value)">
              <option value="Semua Ruangan" ${_selectedRuang === 'Semua Ruangan' ? 'selected' : ''}>Semua Ruangan &amp; Kendaraan (${ruangList.length + kendaraanList.length})</option>
              <option value="Khusus Ruangan" ${_selectedRuang === 'Khusus Ruangan' ? 'selected' : ''}>🏢 Semua Ruangan (${ruangList.length})</option>
              <option value="Khusus Kendaraan" ${_selectedRuang === 'Khusus Kendaraan' ? 'selected' : ''}>🚗 Semua Kendaraan (${kendaraanList.length})</option>
              ${ruangList.length ? `<optgroup label="Ruangan">${ruangList.map(r => `<option value="${esc(r.nama)}" ${r.nama === _selectedRuang ? 'selected' : ''}>🏢 ${esc(r.nama)} (Kap. ${r.kapasitas})</option>`).join('')}</optgroup>` : ''}
              ${kendaraanList.length ? `<optgroup label="Kendaraan Operasional">${kendaraanList.map(k => `<option value="${esc(k.nama)}" ${k.nama === _selectedRuang ? 'selected' : ''}>🚗 ${esc(k.nama)}${k.lokasi && k.lokasi !== '-' ? ' • ' + esc(k.lokasi) : ''}</option>`).join('')}</optgroup>` : ''}
            </select>
          </div>
          <div class="card" style="display:flex;align-items:center;justify-content:space-between;">
            <div><small style="color:var(--text-muted);display:block;">Total Agenda Bulan Ini</small><strong style="font-size:20px;">${events.filter(e => e.tgl.startsWith(_bookingMonth)).length} Kegiatan</strong><small style="display:block;color:var(--text-secondary);">${esc(_selectedRuang)}</small></div>
            ${icon('calendar-check')}
          </div>
          <div class="card card-navy" style="display:flex;align-items:center;justify-content:space-between;">
            <div><small style="color:var(--gold);display:block;">ANTI-BENTROK OTOMATIS</small><strong>Validasi Jadwal Aktif</strong><small style="display:block;">Slot terisi otomatis diblokir</small></div>
            ${icon('clock')}
          </div>
        </div>

        ${isDriver ? (() => {
          const nowL = new Date();
          const todayL = nowL.getFullYear() + '-' + String(nowL.getMonth() + 1).padStart(2, '0') + '-' + String(nowL.getDate()).padStart(2, '0');
          const tomD = new Date(nowL.getFullYear(), nowL.getMonth(), nowL.getDate() + 1);
          const tomL = tomD.getFullYear() + '-' + String(tomD.getMonth() + 1).padStart(2, '0') + '-' + String(tomD.getDate()).padStart(2, '0');
          const upcomingVeh = getMonthlyRoomEvents('Khusus Kendaraan')
            .filter(ev => ev.tgl >= todayL)
            .sort((a, b) => a.tgl.localeCompare(b.tgl) || String(a.slot || '').localeCompare(String(b.slot || '')))
            .slice(0, 6);
          const fmtDayBadge = function (iso) {
            if (iso === todayL) return '<span class="pill pill-ok" style="font-size:10.5px;padding:1px 7px;">Hari Ini</span>';
            if (iso === tomL) return '<span class="pill pill-info" style="font-size:10.5px;padding:1px 7px;">Besok</span>';
            const dt = new Date(iso + 'T00:00:00');
            return '<span class="pill pill-muted" style="font-size:10.5px;padding:1px 7px;">' + esc(dt.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })) + '</span>';
          };
          return `
            <div class="card mb-24" id="driverUpcomingCard">
              <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
                <div>
                  <h2 class="sec-title">🚗 Agenda Kendaraan Terdekat (${upcomingVeh.length})</h2>
                  <small style="color:var(--text-muted);">Daftar jadwal perjalanan kendaraan mulai hari ini ke depan. Klik item untuk melihat detail atau mengelola jadwal.</small>
                </div>
                <button type="button" class="btn btn-gold btn-xs" onclick="Views.openVehicleScheduleModal()">${icon('plus')} Tambah Jadwal</button>
              </div>
              ${upcomingVeh.length ? `
                <div class="grid grid-2" style="gap:10px;">
                  ${upcomingVeh.map(ev => `
                    <div onclick="Views.openDayBookingModal('${esc(ev.tgl)}')" style="padding:11px 14px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);cursor:pointer;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;" onmouseover="this.style.borderColor='var(--navy)'" onmouseout="this.style.borderColor='var(--border-light)'">
                      <div style="min-width:0;flex:1;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                          ${fmtDayBadge(ev.tgl)}
                          <strong style="font-size:13.5px;color:var(--text-primary);">🚗 ${esc(ev.ruang)}</strong>
                        </div>
                        <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ev.judul)}</div>
                        <small style="display:block;color:var(--text-muted);margin-top:2px;">🕒 ${esc(ev.slot)}${ev.unit ? ' • Pemakai: ' + esc(ev.unit) : ''}${ev.pemohon ? ' • Driver: ' + esc(ev.pemohon) : ''}</small>
                      </div>
                      <span class="pill ${ev.status === 'Disetujui' ? 'pill-ok' : 'pill-warn'}" style="font-size:10.5px;flex-shrink:0;">${esc(ev.status)}</span>
                    </div>
                  `).join('')}
                </div>
              ` : '<div style="text-align:center;padding:18px;color:var(--text-muted);font-size:13px;">Belum ada agenda kendaraan terdekat. Klik <strong>+ Tambah Jadwal</strong> untuk membuat jadwal baru.</div>'}
            </div>
          `;
        })() : ''}

        <div class="card mb-24" id="procTrackerCard" data-swipe-prev="Views.shiftBookingMonth(-1)" data-swipe-next="Views.shiftBookingMonth(1)">
          <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
            <div>
              <h2 class="sec-title">Kalender Bulanan — ${esc(monthLabel)} (${esc(_selectedRuang)})</h2>
              <small style="color:var(--text-muted);">Klik tanggal mana saja untuk melihat atau menambahkan jadwal ruangan.</small>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <div class="tab-bar" style="margin:0;">
                <button type="button" class="tab-btn ${_bookingViewMode === 'calendar' ? 'active' : ''}" onclick="Views.setBookingViewMode('calendar')">📅 Kalender</button>
                <button type="button" class="tab-btn ${_bookingViewMode === 'list' ? 'active' : ''}" onclick="Views.setBookingViewMode('list')">📋 List</button>
              </div>
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.shiftBookingMonth(-1)">‹ Bulan Sebelumnya</button>
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.shiftBookingMonth(1)">Bulan Berikutnya ›</button>
            </div>
          </div>
          ${_bookingViewMode === 'list' ? (() => {
            const monthEvs = events.filter(e => String(e.tgl || '').slice(0, 7) === _bookingMonth);
            const byDay = {};
            monthEvs.forEach(ev => {
              if (!byDay[ev.tgl]) byDay[ev.tgl] = [];
              byDay[ev.tgl].push(ev);
            });
            const allDayKeys = Object.keys(byDay);
            if (!allDayKeys.length) {
              return `<div style="text-align:center;padding:28px 16px;color:var(--text-muted);font-size:13px;">Belum ada jadwal pada bulan ${esc(monthLabel)}.</div>`;
            }
            const nowDt = new Date();
            const nowHHMM = String(nowDt.getHours()).padStart(2, '0') + ':' + String(nowDt.getMinutes()).padStart(2, '0');
            const isEventDone = function (ev) {
              const stLow = String(ev.status || '').toLowerCase();
              if (stLow === 'selesai' || stLow === 'dibatalkan') return true;
              const tgl = String(ev.tgl || '').slice(0, 10);
              if (tgl < todayStr) return true;
              if (tgl === todayStr) {
                const mEnd = String(ev.slot || '').match(/\d{1,2}[:.]\d{2}\s*-\s*(\d{1,2})[:.](\d{2})/);
                if (mEnd) {
                  const endHHMM = mEnd[1].padStart(2, '0') + ':' + mEnd[2];
                  if (nowHHMM > endHHMM) return true;
                }
              }
              return false;
            };
            const activeKeys = allDayKeys.filter(d => !byDay[d].every(isEventDone)).sort((a, b) => a.localeCompare(b));
            const doneKeys = allDayKeys.filter(d => byDay[d].every(isEventDone)).sort((a, b) => b.localeCompare(a));
            const renderDayBlock = function (dStr, isDayDone) {
              const listD = byDay[dStr].slice().sort((a, b) => {
                const da = isEventDone(a) ? 1 : 0;
                const db = isEventDone(b) ? 1 : 0;
                if (da !== db) return da - db;
                return String(a.slot || '').localeCompare(String(b.slot || ''));
              });
              const isToday = dStr === todayStr;
              const dtLbl = new Date(dStr + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
              const baseBorder = isDayDone ? 'var(--border-light)' : (isToday ? 'var(--gold)' : 'var(--border-light)');
              const baseBg = isDayDone ? 'var(--bg-subtle)' : (isToday ? 'rgba(245,158,11,0.05)' : 'var(--bg-subtle)');
              return `
                <div onclick="Views.openDayBookingModal('${esc(dStr)}')" style="border:1px solid ${baseBorder};border-radius:12px;padding:12px 14px;background:${baseBg};cursor:pointer;${isDayDone ? 'opacity:0.74;' : ''}" onmouseover="this.style.borderColor='var(--navy)'" onmouseout="this.style.borderColor='${baseBorder}'">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:14px;color:${isDayDone ? 'var(--text-secondary)' : 'var(--navy)'};">${esc(dtLbl)}</strong>
                      ${isToday && !isDayDone ? '<span class="pill pill-gold" style="font-size:10.5px;">Hari Ini • Berlangsung</span>' : ''}
                      ${isDayDone ? '<span class="pill" style="background:rgba(100,116,139,0.16);color:#475569;font-size:10.5px;">✓ Sudah Selesai</span>' : ''}
                    </div>
                    <span class="pill ${isDayDone ? 'pill-muted' : (listD.length > 1 ? 'pill-warn' : 'pill-info')}" style="font-size:11px;">${listD.length} jadwal</span>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:6px;">
                    ${listD.map(ev => {
                      const evDone = isEventDone(ev);
                      const stCls = evDone ? 'pill-muted' : (ev.status === 'Disetujui' ? 'pill-ok' : (ev.status === 'Kegiatan Internal' ? 'pill-info' : (ev.status === 'Pemeliharaan' ? 'pill-err' : 'pill-warn')));
                      return `
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;background:var(--bg-surface);border:1px solid var(--border-light);${evDone && !isDayDone ? 'opacity:0.68;' : ''}">
                          <div style="min-width:0;flex:1 1 240px;">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px;">
                              <strong style="color:${evDone ? 'var(--text-secondary)' : 'var(--navy)'};">${ev.isKendaraan ? '🚗 ' : '🏢 '}${esc(ev.ruang)}</strong>
                              <span style="color:var(--text-muted);">• 🕒 ${esc(ev.slot)}</span>
                            </div>
                            <div style="font-size:13px;font-weight:600;margin-top:2px;">${esc(ev.judul)}</div>
                            ${(ev.pemohon || ev.unit) ? `<small style="color:var(--text-muted);display:block;margin-top:1px;">${ev.pemohon ? '👤 ' + esc(ev.pemohon) : ''}${ev.pemohon && ev.unit ? ' • ' : ''}${ev.unit ? esc(ev.unit) : ''}</small>` : ''}
                          </div>
                          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                            ${evDone ? '<span class="pill" style="background:rgba(100,116,139,0.16);color:#475569;font-size:10.5px;">✓ Selesai</span>' : ''}
                            <span class="pill ${stCls}" style="font-size:10.5px;flex-shrink:0;">${esc(ev.status)}</span>
                          </div>
                        </div>`;
                    }).join('')}
                  </div>
                </div>`;
            };
            return `<div style="display:flex;flex-direction:column;gap:10px;">
              ${activeKeys.map(dStr => renderDayBlock(dStr, false)).join('')}
              ${doneKeys.length ? `
                <div style="display:flex;align-items:center;gap:10px;margin:${activeKeys.length ? '8px' : '0'} 0 2px;">
                  <div style="flex:1;height:1px;background:var(--border-light);"></div>
                  <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.4px;">✓ Sudah Selesai (${doneKeys.length} hari)</span>
                  <div style="flex:1;height:1px;background:var(--border-light);"></div>
                </div>
                ${doneKeys.map(dStr => renderDayBlock(dStr, true)).join('')}
              ` : ''}
            </div>`;
          })() : `
          <div class="table-wrap" style="overflow-x:auto;">
            <div style="display:grid;grid-template-columns:repeat(7,minmax(130px,1fr));gap:6px;min-width:910px;">
              ${['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map(h => `<div style="padding:8px;text-align:center;font-weight:700;font-size:12px;background:var(--bg-subtle);border-radius:8px;">${h}</div>`).join('')}
              ${cells.map(dayNum => {
                if (!dayNum) return `<div style="height:112px;background:var(--bg-subtle);opacity:.35;border-radius:10px;"></div>`;
                const dStr = _bookingMonth + '-' + String(dayNum).padStart(2, '0');
                const dayEvs = events.filter(e => e.tgl === dStr);
                const isToday = dStr === todayStr;
                const defaultRuang = _selectedRuang !== 'Semua Ruangan' ? _selectedRuang : ((ruangList[0] && ruangList[0].nama) || 'Aula Utama');
                const first = dayEvs[0];
                const firstBg = first ? (first.status === 'Disetujui' ? 'var(--ok-bg,#dcfce7);color:var(--ok-text,#166534)' : first.status === 'Kegiatan Internal' ? 'var(--info-bg,#dbeafe);color:var(--info-text,#1d4ed8)' : first.status === 'Pemeliharaan' ? 'var(--err-bg,#fee2e2);color:var(--err-text,#991b1b)' : 'var(--warn-bg,#fef3c7);color:var(--warn-text,#92400e)') : '';
                const clickAttr = `Views.openDayBookingModal('${dStr}')`;
                return `
                  <div onclick="${clickAttr}" style="height:112px;padding:8px;border-radius:10px;border:1px solid ${isToday ? 'var(--gold)' : 'var(--border-light)'};background:${isToday ? 'rgba(245,158,11,0.06)' : 'var(--bg-surface)'};cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong class="tabular" style="font-size:13px;${isToday ? 'color:var(--warn-text);' : ''}">${dayNum}</strong>
                      ${dayEvs.length ? `<span class="pill pill-info" style="font-size:10px;padding:1px 6px;">${dayEvs.length} jadwal</span>` : ''}
                    </div>
                    ${first ? `
                      <div style="font-size:10.5px;line-height:1.25;padding:4px 6px;border-radius:6px;background:${firstBg};overflow:hidden;">
                        <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;">${first.isKendaraan ? '🚗 ' : ''}${esc(first.slot)} • ${esc(first.ruang)}</div>
                        <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(first.judul)}</div>
                      </div>
                    ` : '<div style="font-size:10.5px;color:var(--text-muted);opacity:.7;">Tersedia</div>'}
                    ${dayEvs.length > 1 ? `<div style="font-size:10.5px;font-weight:700;color:var(--warn-text);">+${dayEvs.length - 1} jadwal lainnya (klik lihat)</div>` : '<div></div>'}
                  </div>
                `;
              }).join('')}
            </div>
          </div>`}
        </div>

      </div>
    `;
  };

  window.Views.setBookingRuang = function (r) { _selectedRuang = r; App.rerenderActive(); };
  window.Views.openDayBookingModal = function (dStr) {
    const ruangList = Store.data.fasilitas.filter(f => f.jenis === 'Ruangan');
    const defaultRuang = _selectedRuang !== 'Semua Ruangan' && _selectedRuang !== 'Khusus Ruangan' && _selectedRuang !== 'Khusus Kendaraan' ? _selectedRuang : ((ruangList[0] && ruangList[0].nama) || 'Aula Utama');
    const dayEvs = getMonthlyRoomEvents(_selectedRuang).filter(e => e.tgl === dStr);
    const isDriver = Store.role === 'Driver';
    const canScheduleVehicle = isDriver || Store.role === 'Staf Sarpras' || Store.role === 'Kepala Unit' || Store.role === 'Super Admin';
    const canDel = Store.canAccess('kelola-fasilitas') || Store.canDelete();
    const labelTgl = new Date(dStr + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    App.openModal('Jadwal Ruangan & Kendaraan — ' + labelTgl, `
      <div style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto;">
        ${dayEvs.length ? dayEvs.map(ev => {
          const pillCls = ev.status === 'Disetujui' ? 'pill-ok' : ev.status === 'Kegiatan Internal' ? 'pill-info' : ev.status === 'Pemeliharaan' ? 'pill-err' : 'pill-warn';
          const needsTiketSync = ev.source === 'booking' && !ev.isKendaraan && !ev.hasTiket && (ev.status === 'Diproses' || ev.status === 'Menunggu') && Store.isInternal();
          const canOpenTiket = Boolean(ev.no_tiket && Store.isInternal());
          const evIcon = ev.isKendaraan ? '🚗 ' : ((ev.isBarang || String(ev.ruang || '').startsWith('📦')) ? '' : '🏢 ');
          return `
            <div class="mobile-stack-item" ${canOpenTiket ? `onclick="Views.openTiketDetail('${esc(ev.no_tiket)}')" onmouseover="this.style.borderColor='var(--navy)'" onmouseout="this.style.borderColor='var(--border-light)'"` : ''} style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);display:flex;justify-content:space-between;align-items:center;gap:10px;${canOpenTiket ? 'cursor:pointer;' : ''}">
              <div style="min-width:0;flex:1;overflow-wrap:anywhere;">
                <div style="font-size:13px;font-weight:700;">${evIcon}${esc(ev.slot)} • ${esc(ev.ruang)} <span class="pill ${pillCls}" style="margin-left:4px;font-size:10.5px;">${esc(ev.status)}</span></div>
                <div style="font-size:13px;margin-top:2px;">${esc(ev.judul)}</div>
                <small style="color:var(--text-muted);">${ev.isKendaraan ? 'Driver / Pemohon' : 'Pemohon'}: ${esc(ev.pemohon)}${ev.unit ? ' (' + esc(ev.unit) + ')' : ''}${canOpenTiket ? ' • <span style="color:var(--navy);font-weight:600;">Klik untuk detail tiket</span>' : ''}</small>
              </div>
              <div class="mobile-stack-actions" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0;" onclick="event.stopPropagation()">
                ${ev.lampiran_url && Store.isInternal() ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.openSuratPreview('${esc(ev.lampiran_url)}','${esc('Surat ' + (ev.judul || ev.no_tiket || 'Pengajuan'))}')">${icon('eye')} Preview Surat</button>` : ''}
                ${canOpenTiket ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.openTiketDetail('${esc(ev.no_tiket)}')">🎫 Detail Tiket</button>` : ''}
                ${needsTiketSync && ev.id ? `<button type="button" class="btn btn-outline btn-xs" style="border-color:#D97706;color:#B45309;background:rgba(245,158,11,0.10);" onclick="Views.syncOrphanBookingToTiket('${esc(ev.id)}','${dStr}')">+ Sinkronkan ke Tiket</button>` : ''}
                ${(canDel || (isDriver && ev.isKendaraan)) && ev.source === 'booking' && ev.id ? `<button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteBookingItem('${esc(ev.id)}','${dStr}')">${icon('trash')} Hapus</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div style="padding:14px;text-align:center;color:var(--text-muted);">Belum ada jadwal pada tanggal ini.</div>'}
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      ${canScheduleVehicle ? `<button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal();Views.openVehicleScheduleModal('${dStr}')">+ Jadwalkan Kendaraan</button>` : ''}
      ${!isDriver ? `<button type="button" class="btn btn-outline btn-sm" style="border-color:var(--navy);color:var(--navy);font-weight:700;" onclick="Views.goToAjukanFromCalendar('${dStr}','Peminjaman Barang')">🚐 Pinjam Kendaraan / Barang</button>` : ''}
      ${!isDriver ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.goToAjukanFromCalendar('${dStr}','Peminjaman Ruangan')">🏢 Ajukan Peminjaman Ruangan</button>` : ''}
    `);
  };
  window.Views.goToAjukanFromCalendar = function (dStr, jenisOverride) {
    Views._prefillAjukanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dStr || '')) ? dStr : '';
    const isKendaraanFilter = jenisOverride
      ? (jenisOverride === 'Peminjaman Barang')
      : (_selectedRuang === 'Khusus Kendaraan' ||
        (Store.data.fasilitas || []).some(function (f) {
          return f.jenis === 'Kendaraan' && String(f.nama || '').trim().toLowerCase() === String(_selectedRuang || '').trim().toLowerCase();
        }));
    const isSpecificRoom = !isKendaraanFilter && _selectedRuang && _selectedRuang !== 'Semua Ruangan' && _selectedRuang !== 'Khusus Ruangan';
    Views._prefillAjukanRuang = isSpecificRoom ? _selectedRuang : '';
    const targetJenis = jenisOverride || (isKendaraanFilter ? 'Peminjaman Barang' : 'Peminjaman Ruangan');
    App.closeModal();
    App.go('ajukan', 'jenis=' + encodeURIComponent(targetJenis));
  };
  window.Views.syncOrphanBookingToTiket = async function (bookingId, dStr) {
    const b = (Store.data.booking || []).find(function (x) { return String(x.id) === String(bookingId); });
    if (!b) return App.toast('Data booking tidak ditemukan.', 'err');
    const backupB = Object.assign({}, b);
    const tgl = String(b.tanggal || dStr || '').slice(0, 10);
    const ruang = b.fasilitas || 'Ruangan';
    const slot = b.slot_jam || '-';
    const kep = b.keperluan || 'Peminjaman Ruangan';
    const lokasiFormatted = ruang + ' • ' + tgl + ' (' + slot + ')';
    const seq = String((Store.data.tiket || []).length + 150).padStart(4, '0');
    const pemohonName = String(b.pemohon || '-').trim();
    const matchedUser = (Store.data.users || []).find(function (u) {
      return u.nama && String(u.nama).trim().toLowerCase() === pemohonName.toLowerCase();
    });
    const foundHp = String(b.hp_pemohon || b.hp || b.no_wa || (matchedUser && (matchedUser.hp || matchedUser.no_wa)) || '').trim();
    const foundEmail = String((matchedUser && matchedUser.email) || '').trim();
    const newTiket = {
      no_tiket: 'SH-2026-' + seq,
      no_agenda: b.no_agenda || ('AG-PR-' + seq),
      jenis_layanan: 'Peminjaman Ruangan',
      kategori: 'Sarpras',
      kategori_pemohon: (matchedUser && matchedUser.peran) || 'Mahasiswa',
      pemohon: pemohonName,
      email_pemohon: foundEmail,
      hp_pemohon: foundHp,
      unit: b.unit || '-',
      judul: 'Booking ' + ruang + ' — ' + kep,
      deskripsi: 'Sinkronisasi booking kalender ' + ruang + ' (' + tgl + ', ' + slot + '). Alat: ' + (b.peralatan || '-') + (foundHp ? ' (WA: ' + foundHp + ')' : ''),
      lokasi: lokasiFormatted,
      urgensi: 'Sedang',
      target_selesai: tgl,
      pic: 'Belum Ditugaskan',
      status: 'Diproses',
      created_at: new Date().toISOString()
    };
    try {
      if (API.isLive) {
        // Hapus sementara baris booking lama agar cekKonflikRuang_ tidak bentrok dengan dirinya sendiri
        await API.call('booking.delete', { id: bookingId }).catch(function () {});
        const res = await API.call('tiket.create', {
          kategori_pemohon: newTiket.kategori_pemohon,
          jenis_layanan: 'Peminjaman Ruangan',
          kategori: 'Sarpras',
          urgensi: 'Sedang',
          pemohon: newTiket.pemohon,
          kontak: foundEmail || foundHp,
          hp: foundHp,
          unit: newTiket.unit,
          judul: newTiket.judul,
          lokasi: lokasiFormatted,
          target_selesai: tgl,
          deskripsi: newTiket.deskripsi
        });
        if (!res || !res.success) {
          await API.call('booking.create', backupB).catch(function () {});
          return App.toast((res && res.message) || 'Gagal menyinkronkan ke server.', 'err');
        }
        if (res.data && res.data.no_tiket) {
          newTiket.no_tiket = res.data.no_tiket;
          newTiket.no_agenda = res.data.no_agenda || newTiket.no_agenda;
        }
        const reB = Object.assign({}, backupB, { no_agenda: newTiket.no_agenda, status: 'Diproses' });
        const bRes = await API.call('booking.create', reB).catch(function () { return null; });
        if (bRes && bRes.success && bRes.data && bRes.data.id) {
          reB.id = bRes.data.id;
          reB.no_agenda = bRes.data.no_agenda || newTiket.no_agenda;
        }
        Store.mutate(function (s) {
          s.booking = (s.booking || []).filter(function (x) { return String(x.id) !== String(bookingId); });
          s.booking.push(reB);
          s.tiket.unshift(newTiket);
        });
      } else {
        Store.mutate(function (s) {
          const targetB = (s.booking || []).find(function (x) { return String(x.id) === String(bookingId); });
          if (targetB) targetB.no_agenda = newTiket.no_agenda;
          s.tiket.unshift(newTiket);
        });
      }
    } catch (err) {
      await API.call('booking.create', backupB).catch(function () {});
      return App.toast('Gagal terhubung ke server: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
    }
    App.toast('Booking berhasil disinkronkan ke Tiket ' + newTiket.no_tiket + '!', 'ok');
    App.rerenderActive();
    if (dStr) Views.openDayBookingModal(dStr);
  };
  window.Views.vehAdvanceTo = function (nextId) {
    setTimeout(function () {
      const el = document.getElementById(nextId);
      if (!el) return;
      el.focus();
      if (typeof el.showPicker === 'function') {
        try { el.showPicker(); } catch (_) {}
      }
    }, 40);
  };
  window.Views.onVehPickQuick = function (nama) {
    const sel = document.getElementById('vhNama');
    if (sel) sel.value = nama;
    document.querySelectorAll('[data-veh-pill]').forEach(function (btn) {
      const active = btn.getAttribute('data-veh-pill') === nama;
      btn.className = active ? 'btn btn-navy btn-xs' : 'btn btn-outline btn-xs';
    });
    Views.vehAdvanceTo('vhTglMulai');
  };
  window.Views.onVehStartDateChange = function () {
    const mEl = document.getElementById('vhTglMulai');
    const sEl = document.getElementById('vhTglSelesai');
    if (!mEl || !sEl) return;
    const v = mEl.value;
    if (v) {
      sEl.min = v;
      if (!sEl.value || sEl.value < v || sEl.getAttribute('data-user-edited') !== '1') {
        sEl.value = v;
      }
    }
    Views.vehAdvanceTo('vhTglSelesai');
  };
  window.Views.onVehEndDateChange = function () {
    const sEl = document.getElementById('vhTglSelesai');
    if (sEl) sEl.setAttribute('data-user-edited', '1');
    Views.vehAdvanceTo('vhJamMulai');
  };
  window.Views.onVehStartHourChange = function () {
    const jmEl = document.getElementById('vhJamMulai');
    const jsEl = document.getElementById('vhJamSelesai');
    if (jmEl && jsEl && jsEl.value <= jmEl.value) {
      const idx = jmEl.selectedIndex;
      if (idx >= 0 && idx + 2 < jsEl.options.length) jsEl.selectedIndex = idx + 2;
      else if (idx >= 0 && idx + 1 < jsEl.options.length) jsEl.selectedIndex = idx + 1;
    }
    Views.vehAdvanceTo('vhJamSelesai');
  };
  window.Views.openVehicleScheduleModal = function (defaultTgl) {
    const u = Store.user || {};
    const kendList = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Kendaraan'));
    const tglVal = /^\d{4}-\d{2}-\d{2}$/.test(String(defaultTgl || '')) ? defaultTgl : new Date().toISOString().slice(0, 10);
    const hours = [];
    for (let h = 5; h <= 22; h++) hours.push(String(h).padStart(2, '0') + ':00');
    const firstKend = kendList[0] ? kendList[0].nama : '';
    App.openModal('Jadwalkan Kendaraan Operasional', `
      <form id="frmVehBook" onsubmit="Views.saveVehicleSchedule(event)">
        <div class="form-group">
          <label class="form-label">Pilih Kendaraan * <small style="color:var(--text-muted);font-weight:400;">(Sekali klik otomatis lanjut ke tanggal)</small></label>
          ${kendList.length ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
              ${kendList.map((k, idx) => `<button type="button" data-veh-pill="${esc(k.nama)}" class="btn ${idx === 0 ? 'btn-navy' : 'btn-outline'} btn-xs" onclick="Views.onVehPickQuick('${esc(k.nama)}')">🚗 ${esc(k.nama)}${k.lokasi && k.lokasi !== '-' ? ' (' + esc(k.lokasi) + ')' : ''}</button>`).join('')}
            </div>
            <select class="select" id="vhNama" required onchange="Views.onVehPickQuick(this.value)">${kendList.map(k => `<option value="${esc(k.nama)}" ${k.nama === firstKend ? 'selected' : ''}>${esc(k.nama)}${k.lokasi && k.lokasi !== '-' ? ' (' + esc(k.lokasi) + ')' : ''}</option>`).join('')}</select>
          ` : `<div style="padding:10px 12px;border-radius:8px;background:var(--warn-bg,#fef3c7);color:var(--warn-text,#92400e);font-size:12.5px;">Belum ada data kendaraan di Kelola Fasilitas. Staf Sarpras dapat menambahkan kendaraan baru melalui menu <strong>Kelola Fasilitas &amp; Stok → Tambah Kendaraan</strong>.</div>`}
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Tanggal Awal Digunakan *</label><input type="date" class="input" id="vhTglMulai" value="${esc(tglVal)}" required onchange="Views.onVehStartDateChange()" /></div>
          <div class="form-group"><label class="form-label">Tanggal Selesai Digunakan *</label><input type="date" class="input" id="vhTglSelesai" value="${esc(tglVal)}" min="${esc(tglVal)}" required onchange="Views.onVehEndDateChange()" /></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jam Mulai *</label><select class="select" id="vhJamMulai" onchange="Views.onVehStartHourChange()">${hours.map(h => `<option value="${h}" ${h === '08:00' ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Jam Selesai *</label><select class="select" id="vhJamSelesai" onchange="Views.vehAdvanceTo(document.getElementById('vhDriver').value.trim() ? 'vhUnit' : 'vhDriver')">${hours.map(h => `<option value="${h}" ${h === '12:00' ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Driver / Penanggung Jawab *</label><input class="input" id="vhDriver" value="${esc(u.nama || '')}" required placeholder="Nama driver" onkeydown="if(event.key==='Enter'){event.preventDefault();Views.vehAdvanceTo('vhUnit');}"/></div>
          <div class="form-group"><label class="form-label">Pemakai / Unit / Tamu *</label><input class="input" id="vhUnit" required placeholder="Contoh: Rektorat / Tamu / Prodi PAI" onkeydown="if(event.key==='Enter'){event.preventDefault();Views.vehAdvanceTo('vhKep');}"/></div>
        </div>
        <div class="form-group"><label class="form-label">Tujuan &amp; Keperluan *</label><input class="input" id="vhKep" required placeholder="Contoh: Antar jemput narasumber ke Bandara Juanda"/></div>
        <div style="font-size:12px;color:var(--text-muted);background:var(--bg-subtle);padding:8px 10px;border-radius:8px;">✓ Jadwal langsung aktif (<strong>Disetujui</strong>), sinkron ke Kalender Jadwal Ruangan &amp; Kendaraan, dan mengirim notifikasi WA otomatis ${(Store.role === 'Super Admin' || (Store.user && Store.user.darurat)) ? 'ke Driver (08883131097)' : 'ke Admin'}.</div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>${kendList.length ? `<button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmVehBook').requestSubmit()">Simpan Jadwal Kendaraan</button>` : ''}`);
  };
  window.Views.saveVehicleSchedule = function (e) {
    e.preventDefault();
    const kendEl = document.getElementById('vhNama');
    if (!kendEl) return;
    const kendaraan = kendEl.value;
    const tglMulai = (document.getElementById('vhTglMulai') || {}).value;
    const tglSelesai = (document.getElementById('vhTglSelesai') || {}).value || tglMulai;
    const jm = document.getElementById('vhJamMulai').value;
    const js = document.getElementById('vhJamSelesai').value;
    if (!tglMulai || !tglSelesai) return App.toast('Tanggal awal dan tanggal selesai wajib diisi.', 'err');
    if (tglSelesai < tglMulai) return App.toast('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.', 'err');
    if (jm >= js) return App.toast('Jam selesai harus lebih besar dari jam mulai.', 'err');

    const dateList = [];
    const cur = new Date(tglMulai + 'T00:00:00');
    const end = new Date(tglSelesai + 'T00:00:00');
    while (cur <= end && dateList.length < 60) {
      dateList.push(cur.getFullYear() + '-' + String(cur.getMonth() + 1).padStart(2, '0') + '-' + String(cur.getDate()).padStart(2, '0'));
      cur.setDate(cur.getDate() + 1);
    }
    if (Views.findRoomConflict) {
      for (let i = 0; i < dateList.length; i++) {
        const conflict = Views.findRoomConflict(kendaraan, dateList[i], jm, js);
        if (conflict) {
          return App.toast('Bentrok! ' + kendaraan + ' pada ' + dateList[i] + ' (' + conflict.slot + ') sudah terjadwal untuk ' + conflict.pemohon + '.', 'err');
        }
        if (Views.getEquipmentUsageForDate) {
          const eqInfo = Views.getEquipmentUsageForDate(kendaraan, dateList[i], dateList[i]);
          if (eqInfo && eqInfo.remaining <= 0) {
            return App.toast('Bentrok! ' + kendaraan + ' pada ' + dateList[i] + ' sedang dipinjam/tidak tersedia' + (eqInfo.holders.length ? ' (' + eqInfo.holders.join(', ') + ')' : '') + '.', 'err');
          }
        }
      }
    }
    const driverNama = document.getElementById('vhDriver').value.trim();
    const unit = document.getElementById('vhUnit').value.trim();
    const kep = document.getElementById('vhKep').value.trim();
    const isMulti = dateList.length > 1;
    const baseSeed = Date.now().toString().slice(-5);
    const createdItems = dateList.map(function (dStr, idx) {
      const hari = new Date(dStr + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long' });
      return {
        id: 'BKG-K-' + baseSeed + (isMulti ? ('-' + (idx + 1)) : ''),
        no_agenda: 'AG-K' + baseSeed.slice(-4) + (isMulti ? ('-' + (idx + 1)) : ''),
        fasilitas: kendaraan,
        jenis_booking: 'Kendaraan',
        hari: hari,
        tanggal: dStr,
        tgl_mulai: tglMulai,
        tgl_selesai: tglSelesai,
        slot_jam: jm + ' - ' + js,
        pemohon: driverNama,
        unit: unit,
        keperluan: isMulti ? (kep + ' (' + tglMulai + ' s.d. ' + tglSelesai + ')') : kep,
        peralatan: '-',
        status: 'Disetujui',
        silent_wa: idx > 0
      };
    });
    Store.mutate(function (s) {
      createdItems.forEach(function (it) { s.booking.push(it); });
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Jadwal kendaraan ' + kendaraan + (isMulti ? (' (' + dateList.length + ' hari)') : '') + ' berhasil disimpan & langsung aktif!', 'ok');
    if (Store.token) {
      createdItems.forEach(function (it) {
        API.call('booking.create', it).catch(function (err) {
          if (err && err.message) App.toast(err.message, 'err');
        });
      });
    }
  };
  window.Views.deleteBookingItem = function (id, dStr) {
    if (!confirm('Hapus jadwal booking ini?')) return;
    Store.mutate(function (s) { s.booking = (s.booking || []).filter(b => b.id !== id); });
    App.rerenderActive();
    App.toast('Jadwal booking dihapus.', 'ok');
    if (dStr) Views.openDayBookingModal(dStr);
    API.call('booking.delete', { id: id }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };
  window.Views.openBookSlotModal = function (ruang, tgl, slot) {
    const u = Store.user;
    const ruangList = Store.sortRoomList(Store.data.fasilitas.filter(f => f.jenis === 'Ruangan'));
    const tglVal = /^\d{4}-\d{2}-\d{2}$/.test(String(tgl || '')) ? tgl : new Date().toISOString().slice(0, 10);
    App.openModal('Ajukan Booking — ' + ruang, `
      <form id="frmBook" onsubmit="Views.confirmBooking(event)">
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Ruangan *</label><select class="select" id="bkRuang">${ruangList.map(r => `<option value="${esc(r.nama)}" ${r.nama === ruang ? 'selected' : ''}>${esc(r.nama)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Tanggal *</label><input type="date" class="input" id="bkTgl" value="${esc(tglVal)}" required /></div>
          <div class="form-group"><label class="form-label">Jam *</label><input class="input" id="bkSlot" value="${esc(slot || '08:00 - 10:00')}" required placeholder="08:00 - 10:00"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Pemohon *</label><input class="input" id="bkNama" value="${esc(u ? u.nama : '')}" required placeholder="Nama penanggung jawab"/></div>
          <div class="form-group"><label class="form-label">Kategori Pemohon</label><select class="select" id="bkKatPemohon"><option ${Store.role==='Mahasiswa'?'selected':''}>Mahasiswa</option><option ${Store.role==='Dosen & Tendik'?'selected':''}>Dosen &amp; Tendik</option><option ${!u?'selected':''}>Eksternal</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Organisasi / Unit / Instansi *</label><input class="input" id="bkUnit" value="${esc(u ? String(u.unit || '').replace(/^\[[^\]]+\]\s*/, '') : '')}" required placeholder="Contoh: DEMA / HMPS / SMA Negeri 1"/></div>
          <div class="form-group"><label class="form-label">No. WhatsApp Pemohon *</label><input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="bkHp" value="${esc(u ? (u.hp || u.no_wa || '') : '')}" required placeholder="081234567890"/></div>
        </div>
        <div class="form-group"><label class="form-label">Keperluan Kegiatan *</label><input class="input" id="bkKep" required placeholder="Contoh: Seminar / Rapat Kerja"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Peralatan Tambahan</label><input class="input" id="bkAlat" placeholder="Proyektor, Mikrofon Nirkabel"/></div>
          <div class="form-group">
            <label class="form-label">Nomor Surat (Otomatis dari PDF)</label>
            <input class="input" id="bkNoSurat" placeholder="Otomatis terisi saat upload PDF" />
            <small id="bkNoSuratHint" style="display:block;margin-top:3px;color:var(--text-muted);font-size:11px;">Opsional — terisi otomatis dari file PDF.</small>
          </div>
        </div>
        <div class="form-group" style="margin-bottom:4px;">
          <label class="form-label">Upload Surat Permohonan (PDF) *</label>
          <input type="file" class="input" id="bkSuratFile" accept=".pdf,application/pdf" required onchange="Views.validateSuratPdf(this)" style="padding:7px 10px;" />
          <small style="display:block;margin-top:4px;color:var(--text-muted);font-size:11.5px;">Wajib file <strong>PDF (.pdf)</strong> maks. 10 MB yang sudah ditandatangani.</small>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmBook').requestSubmit()">Kirim Booking &amp; Buat Tiket</button>`);
  };

  window.Views.confirmBooking = async function (e) {
    e.preventDefault();
    const ruang = document.getElementById('bkRuang').value;
    const tgl = document.getElementById('bkTgl').value;
    const slot = document.getElementById('bkSlot').value.trim();
    const ptsSlot = slot.split(/[-–]/);
    if (Views.findRoomConflict) {
      const conflict = Views.findRoomConflict(ruang, tgl, (ptsSlot[0] || '').trim(), (ptsSlot[1] || '').trim());
      if (conflict) {
        return App.toast('Tidak bisa diajukan! ' + ruang + ' pada ' + tgl + ' (' + conflict.slot + ') sudah dipakai/diajukan oleh ' + conflict.pemohon + '.', 'err');
      }
    }
    const suratInp = document.getElementById('bkSuratFile');
    const suratFile = suratInp && suratInp.files && suratInp.files[0];
    if (!suratFile) {
      return App.toast('Harap unggah Surat Permohonan dalam format PDF (.pdf).', 'err');
    }
    if (!(/\.pdf$/i.test(suratFile.name || '') || suratFile.type === 'application/pdf')) {
      return App.toast('Format dokumen wajib PDF (.pdf).', 'err');
    }
    if (suratFile.size > 10 * 1024 * 1024) {
      return App.toast('Ukuran file PDF maksimal 10 MB.', 'err');
    }
    const hari = new Date(tgl + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long' });
    const nama = document.getElementById('bkNama').value.trim();
    const katP = document.getElementById('bkKatPemohon').value;
    const rawUnit = document.getElementById('bkUnit').value.trim();
    const hp = document.getElementById('bkHp').value.trim();
    const kep = document.getElementById('bkKep').value.trim();
    const alat = document.getElementById('bkAlat').value.trim() || '-';
    const noSurat = (document.getElementById('bkNoSurat') && document.getElementById('bkNoSurat').value.trim()) || '';
    const autoSum = (suratInp && suratInp.dataset && suratInp.dataset.autoSummary) || '';
    const seq = String(Store.data.tiket.length + 150).padStart(4, '0');
    const noTiket = 'SH-2026-' + seq;
    const noAgenda = 'AG-PR-' + seq;
    const lokasiFormatted = ruang + ' • ' + tgl + ' (' + slot + ')';
    const unitFormatted = '[' + katP + '] ' + rawUnit;

    const btnSubmit = document.querySelector('#modalBackdrop .modal-foot .btn-gold');
    const origBtnHtml = btnSubmit ? btnSubmit.innerHTML : '';
    if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.innerHTML = 'Membaca PDF & Mengirim...'; }

    let fileBase64 = '';
    const fileName = suratFile.name || '';
    const fileMime = suratFile.type || 'application/pdf';
    try {
      fileBase64 = await new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || '')); };
        reader.onerror = function () { reject(new Error('Gagal membaca file PDF')); };
        reader.readAsDataURL(suratFile);
      });
    } catch (err) {
      if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
      return App.toast('Gagal membaca file PDF. Coba pilih ulang.', 'err');
    }

    const metaParts = [];
    if (noSurat) metaParts.push('No. Surat: ' + noSurat);
    if (fileName) metaParts.push('Lampiran Surat: ' + fileName);
    if (autoSum) metaParts.push('Ringkasan Surat: ' + autoSum);
    const metaPrefix = metaParts.length ? ('[' + metaParts.join(' | ') + '] ') : '';

    const item = {
      id: 'BKG-' + seq,
      no_agenda: noAgenda,
      fasilitas: ruang,
      hari: hari,
      tanggal: tgl,
      slot_jam: slot,
      pemohon: nama,
      unit: rawUnit,
      keperluan: kep,
      peralatan: alat,
      status: 'Diproses'
    };
    const newTiket = {
      no_tiket: noTiket,
      no_agenda: noAgenda,
      jenis_layanan: 'Peminjaman Ruangan',
      kategori: 'Sarpras',
      kategori_pemohon: katP,
      pemohon: nama,
      email_pemohon: (Store.user && Store.user.email) || hp,
      hp_pemohon: hp,
      unit: unitFormatted,
      judul: 'Booking ' + ruang + ' — ' + kep,
      deskripsi: metaPrefix + 'Reservasi ' + ruang + ' (' + hari + ', ' + tgl + ', ' + slot + '). Alat: ' + alat + ' (WA: ' + hp + ')',
      lokasi: lokasiFormatted,
      urgensi: 'Sedang',
      target_selesai: tgl,
      pic: 'Belum Ditugaskan',
      status: 'Diproses',
      created_at: new Date().toISOString()
    };

    const apiAction = Store.token ? 'tiket.create' : 'public.createTiket';
    try {
      if (API.isLive) {
        const res = await API.call(apiAction, {
          kategori_pemohon: katP,
          jenis_layanan: 'Peminjaman Ruangan',
          kategori: 'Sarpras',
          urgensi: 'Sedang',
          pemohon: nama,
          kontak: (Store.user && Store.user.email) || hp,
          hp: hp,
          unit: Store.token ? unitFormatted : rawUnit,
          judul: newTiket.judul,
          lokasi: lokasiFormatted,
          target_selesai: tgl,
          deskripsi: newTiket.deskripsi,
          fileBase64: fileBase64,
          fileName: fileName,
          fileMime: fileMime
        });
        if (!res || !res.success) {
          if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
          return App.toast((res && res.message) || 'Gagal menyimpan pengajuan ke server. Silakan coba lagi.', 'err');
        }
        if (res.data && res.data.no_tiket) {
          newTiket.no_tiket = res.data.no_tiket;
          newTiket.no_agenda = res.data.no_agenda || newTiket.no_agenda;
          item.no_agenda = newTiket.no_agenda;
          if (res.data.lampiran_url) newTiket.lampiran_url = res.data.lampiran_url;
          if (res.data.deskripsi) newTiket.deskripsi = res.data.deskripsi;
        }
        if (Store.token) {
          await API.call('booking.create', item).catch(function () {});
        }
      }
    } catch (err) {
      if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = origBtnHtml; }
      return App.toast('Gagal terhubung ke server GAS: ' + (err && err.message ? err.message : 'Coba lagi'), 'err');
    }

    Store.mutate(function (s) {
      s.booking.push(item);
      s.tiket.unshift(newTiket);
    });
    try { localStorage.setItem('simhumas:last_submitted', JSON.stringify(newTiket)); } catch (err) {}
    App.closeModal();
    App.rerenderActive();
    setTimeout(function () { Views.openReceiptModal(newTiket); }, 80);
  };

  // --------------------------------------------------------------------------
  // 3B. KELOLA FASILITAS & STOK UNIT (Khusus Staf Sarpras & Admin — Stitch #9)
  // --------------------------------------------------------------------------
  let _staffBlockMode = 'Pemeliharaan';

  window.Views['kelola-fasilitas'] = function () {
    const d = Store.data;
    const ruangList = Store.sortRoomList(d.fasilitas.filter(f => f.jenis === 'Ruangan'));
    const alatList = d.fasilitas.filter(f => f.jenis === 'Peralatan');
    const kendaraanList = Store.sortRoomList(d.fasilitas.filter(f => f.jenis === 'Kendaraan'));
    const blokirCount = d.booking.filter(b => b.status === 'Pemeliharaan').length;
    const internalCount = d.booking.filter(b => b.status === 'Kegiatan Internal').length;
    const totalLayak = alatList.reduce((acc, x) => acc + Number(x.layak_pakai ?? x.jumlah_unit ?? 0), 0);
    const totalKapasitasAlat = alatList.reduce((acc, x) => acc + Number(x.jumlah_unit || 0), 0);

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">OTORITAS SARANA &amp; PRASARANA</div>
            <h1 class="page-title">Kelola Fasilitas, Blokir &amp; Stok Unit</h1>
            <p class="page-sub">Atur blokir jadwal pemeliharaan ruangan, reservasi kegiatan internal pimpinan, dan stok unit peralatan layak pakai.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal()">${icon('plus')} Tambah Ruangan / Fasilitas</button>
            <a href="#/booking" class="btn btn-navy btn-sm">${icon('calendar-check')} Kalender Jadwal Ruangan</a>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Total Ruangan</span><div class="stat-bot"><span class="stat-val tabular">${ruangList.length}</span><span class="pill pill-ok">Aktif</span></div></div>
          <div class="card stat-card"><span class="stat-label">Unit Alat Layak Pakai</span><div class="stat-bot"><span class="stat-val tabular">${totalLayak}</span><small style="color:var(--text-muted);">/ ${totalKapasitasAlat} unit</small></div></div>
          <div class="card stat-card"><span class="stat-label">Blokir Pemeliharaan</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--err-text);">${blokirCount}</span><span class="pill pill-err">Bulan Ini</span></div></div>
          <div class="card stat-card"><span class="stat-label">Pemesanan Internal</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--info-text);">${internalCount}</span><span class="pill pill-info">Terjadwal</span></div></div>
        </div>

        <div class="grid grid-3-2">
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Stok Unit Layak Pakai</h2>
              <small style="color:var(--text-muted);">Klik tombol +/- untuk menyesuaikan stok siap pinjam</small>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${alatList.map(a => {
                const max = Math.max(1, Number(a.jumlah_unit || a.kapasitas || 1));
                const maintUnits = Math.min(max, Math.max(0, Number(a.unit_pemeliharaan ?? (String(a.status || '') === 'Pemeliharaan' ? max : Math.max(0, max - Number(a.layak_pakai ?? max))))));
                const cur = Math.max(0, max - maintUnits);
                const pct = Math.min(100, Math.round((cur / max) * 100));
                const isAllMaint = cur <= 0 || String(a.status || '') === 'Pemeliharaan';
                return `
                  <div style="background:var(--bg-subtle);padding:14px 16px;border-radius:12px;border:1px solid ${maintUnits > 0 ? '#fca5a5' : 'var(--border-light)'};display:flex;flex-direction:column;gap:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                      <div style="flex:1;min-width:190px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                          <strong style="font-size:14.5px;">${esc(a.nama)}</strong>
                          <span class="pill ${isAllMaint ? 'pill-err' : (maintUnits > 0 ? 'pill-warn' : 'pill-ok')}" style="font-size:10.5px;padding:2px 8px;">${isAllMaint ? '🔧 Semua Pemeliharaan' : (maintUnits > 0 ? ('🔧 ' + maintUnits + ' Pemeliharaan') : '● Siap Pinjam')}</span>
                        </div>
                        <small style="color:var(--text-secondary);display:block;margin-bottom:8px;">${esc(a.lokasi)} • Total: ${max} unit (Layak: ${cur} • Pemeliharaan: ${maintUnits})</small>
                        <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:${isAllMaint ? '#dc2626' : 'var(--navy)'};"></div></div>
                      </div>
                      <div style="display:flex;align-items:center;gap:6px;">
                        ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:5px 8px;font-size:11px;border-radius:7px;" onclick="Views.deleteFasilitas('${esc(a.id)}')" title="Hapus fasilitas">${icon('trash')}</button>` : ''}
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border-light);">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <small style="font-weight:700;color:var(--text-secondary);">Siap Pinjam:</small>
                        <button type="button" class="icon-btn" style="width:28px;height:28px;" onclick="Views.adjustAlatStok('${esc(a.id)}', -1)">−</button>
                        <strong class="tabular" style="min-width:24px;text-align:center;font-size:15px;">${cur}</strong>
                        <button type="button" class="icon-btn" style="width:28px;height:28px;" onclick="Views.adjustAlatStok('${esc(a.id)}', 1)">+</button>
                      </div>
                      <div style="display:flex;align-items:center;gap:8px;">
                        <small style="font-weight:700;color:${maintUnits > 0 ? 'var(--err-text)' : 'var(--text-secondary)'};">🔧 Pemeliharaan:</small>
                        <button type="button" class="icon-btn" style="width:28px;height:28px;" onclick="Views.adjustAlatMaint('${esc(a.id)}', -1)">−</button>
                        <strong class="tabular" style="min-width:24px;text-align:center;font-size:15px;color:${maintUnits > 0 ? 'var(--err-text)' : 'inherit'};">${maintUnits}</strong>
                        <button type="button" class="icon-btn" style="width:28px;height:28px;" onclick="Views.adjustAlatMaint('${esc(a.id)}', 1)">+</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('') || '<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:13px;">Belum ada stok peralatan. Klik <strong>Tambah Ruangan / Fasilitas</strong> untuk menambahkan.</div>'}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <h2 class="sec-title mb-16">Panel Tindakan Staf</h2>
              <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:4px;border-radius:10px;gap:4px;">
                <button type="button" class="btn ${_staffBlockMode === 'Pemeliharaan' ? 'btn-navy' : 'btn-outline'} btn-sm" style="${_staffBlockMode !== 'Pemeliharaan' ? 'border:none;background:transparent;' : ''}" onclick="Views.setStaffBlockMode('Pemeliharaan')">${icon('wrench')} Blokir Pemeliharaan</button>
                <button type="button" class="btn ${_staffBlockMode === 'Kegiatan Internal' ? 'btn-navy' : 'btn-outline'} btn-sm" style="${_staffBlockMode !== 'Kegiatan Internal' ? 'border:none;background:transparent;' : ''}" onclick="Views.setStaffBlockMode('Kegiatan Internal')">${icon('calendar')} Pemesanan Internal</button>
              </div>
              <form id="frmStaffBlock" onsubmit="Views.saveStaffBlock(event)">
                <div class="form-group">
                  <label class="form-label">Fasilitas / Ruangan</label>
                  <select class="select" id="sbRuang">
                    ${ruangList.map(r => `<option value="${esc(r.nama)}">${esc(r.nama)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Tanggal *</label>
                  <input type="date" class="input" id="sbTanggal" required value="${new Date().toISOString().slice(0, 10)}" />
                </div>
                <div class="grid grid-2">
                  <div class="form-group">
                    <label class="form-label">Jam Mulai (WIB) *</label>
                    <select class="select" id="sbJamMulai" required>
                      ${Array.from({ length: 16 }, (_, i) => {
                        const v = String(6 + i).padStart(2, '0') + ':00';
                        return `<option value="${v}" ${v === '08:00' ? 'selected' : ''}>${v} WIB</option>`;
                      }).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Jam Selesai (WIB) *</label>
                    <select class="select" id="sbJamSelesai" required>
                      ${Array.from({ length: 16 }, (_, i) => {
                        const v = String(7 + i).padStart(2, '0') + ':00';
                        return `<option value="${v}" ${v === '10:00' ? 'selected' : ''}>${v} WIB</option>`;
                      }).join('')}
                    </select>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Alasan / Keperluan *</label>
                  <input class="input" id="sbAlasan" required value="${_staffBlockMode === 'Pemeliharaan' ? 'Perawatan sistem tata suara & kalibrasi proyektor' : 'Rapat Koordinasi Pimpinan Rektorat'}" />
                </div>
                <div class="card-navy" style="padding:14px;border-radius:10px;margin-bottom:12px;">
                  <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                    <small style="color:var(--gold);font-weight:700;">PRATINJAU DAMPAK SEBELUM SIMPAN</small>
                    <span class="pill pill-ok" style="font-size:10.5px;">Langsung Aktif</span>
                  </div>
                  <small style="display:block;">Slot yang diblokir otomatis tertutup bagi pengajuan peminjaman mahasiswa &amp; dosen pada kalender ketersediaan.</small>
                </div>
                <button type="submit" class="btn btn-gold btn-block">${icon('check-circle')} Konfirmasi &amp; Simpan Perubahan</button>
              </form>
            </div>
          </div>
        </div>

        <!-- Pengecekan Pengembalian Barang / Alat -->
        ${(() => {
          const activeLoans = (d.tiket || []).filter(t =>
            t.status === 'Disetujui' && (
              t.jenis_layanan === 'Peminjaman Barang' ||
              (t.jenis_layanan === 'Peminjaman Ruangan' && /Peralatan Tambahan:/i.test(t.deskripsi || ''))
            )
          );
          return `
            <div class="card mt-24" style="margin-top:24px;">
              <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
                <div>
                  <h2 class="sec-title">Pengecekan Pengembalian Barang &amp; Alat (${activeLoans.length})</h2>
                  <small style="color:var(--text-muted);">Periksa kelengkapan &amp; kondisi barang saat peminjam mengembalikan alat agar stok kembali tersedia atau ditandai pemeliharaan.</small>
                </div>
                ${activeLoans.length > 4 ? '<small style="color:var(--text-muted);font-size:11.5px;">Scroll untuk lainnya ↕</small>' : ''}
              </div>
              ${activeLoans.length ? `
                <div data-lenis-prevent style="display:flex;flex-direction:column;gap:10px;max-height:330px;overflow-y:auto;padding-right:4px;">
                  ${activeLoans.map(t => `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);">
                      <div style="min-width:220px;flex:1;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <strong style="font-size:13.5px;">${esc(t.judul)}</strong>
                          <span class="pill pill-info" style="font-size:10.5px;">${esc(t.no_tiket)}</span>
                        </div>
                        <small style="color:var(--text-secondary);display:block;margin-top:3px;">Pemohon: <strong>${esc(t.pemohon)}</strong> • Lokasi: ${esc(t.lokasi || '-')} • Tgl: ${esc(t.target_selesai || '-')}</small>
                      </div>
                      <button type="button" class="btn btn-gold btn-sm" onclick="Views.openReturnCheckModal('${esc(t.no_tiket)}')">📦 Cek Pengembalian</button>
                    </div>
                  `).join('')}
                </div>
              ` : '<div style="text-align:center;padding:18px;color:var(--text-muted);font-size:13px;">Tidak ada peminjaman barang/alat aktif yang menunggu pengecekan pengembalian.</div>'}
            </div>
          `;
        })()}

        <!-- Pantauan & Perawatan AC Ruangan (Interval 75 Hari / 2,5 Bulan) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
            <div>
              <h2 class="sec-title">❄️ Pantauan &amp; Perawatan AC Ruangan (${ruangList.filter(r => !isAcExcluded(r)).length} Ruangan • Interval 75 Hari)</h2>
              <small style="color:var(--text-muted);">Validasi unit AC per ruangan sambil berjalan. Admin Darurat dapat menekan tombol <strong>×</strong> pada ruangan yang tidak memiliki AC.</small>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input type="search" id="kfAcSearch" class="input" placeholder="Cari ruangan / merk AC..." value="${esc(window._kfAcSearch || '')}" oninput="Views.onKfAcSearch(this.value)" style="width:195px;max-width:100%;height:34px;font-size:12.5px;" />
              ${(Store.role === 'Super Admin' || (Store.user && Store.user.darurat)) ? `<button type="button" id="kfAcDelToggleBtn" class="btn ${window._kfAcDeleteMode ? 'btn-danger-outline' : 'btn-outline'} btn-sm" onclick="Views.toggleKfAcDeleteMode()">${window._kfAcDeleteMode ? '✓ Mode Hapus (×): ON' : '🗑️ Mode Hapus (×): OFF'}</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" onclick="Views.syncAcFromInventaris()" title="Tarik unit AC &amp; foto dari Daftar Inventaris Aset">${icon('refresh')} Sinkron AC dari Aset</button>
              <button type="button" class="btn btn-navy btn-sm" onclick="Views.openAcNotaManagerModal()">🧾 Nota Tagihan AC</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="Views.exportAcReportPdf()">${icon('printer')} Laporan PDF AC</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddAcRoomModal()">${icon('plus')} Tambah Ruang Ber-AC</button>
            </div>
          </div>
          <div id="kfAcBodyContainer">${renderKfAcBodyHtml(ruangList)}</div>
        </div>

        <!-- Daftar Kendaraan Operasional (Sewaktu-waktu bisa ditambah) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
            <div>
              <h2 class="sec-title">Daftar Kendaraan Operasional (${kendaraanList.length} Unit)</h2>
              <small style="color:var(--text-muted);">Kendaraan di sini otomatis muncul pada pilihan penjadwalan akun <strong>Driver</strong> &amp; Kalender Jadwal.</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Kendaraan')">${icon('plus')} Tambah Kendaraan</button>
          </div>
          ${kendaraanList.length ? `
            <div class="grid grid-2" style="gap:12px;">
              ${kendaraanList.map(k => {
                const vm = getVehicleStatusMeta(k);
                const kmPillCls = vm.kmLevel === 'due' ? 'pill-err' : (vm.kmLevel === 'warn' ? 'pill-warn' : 'pill-ok');
                const taxPillCls = vm.taxLevel === 'due' ? 'pill-err' : (vm.taxLevel === 'warn' ? 'pill-warn' : 'pill-muted');
                return `
                <div style="background:var(--bg-subtle);border:1px solid ${vm.needsAction ? '#fcd34d' : 'var(--border-light)'};border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                    <div>
                      <strong style="font-size:14.5px;">🚗 ${esc(k.nama)}</strong>
                      <small style="display:block;color:var(--text-muted);margin-top:2px;">${esc(k.lokasi || 'Pool Kampus')}${k.kapasitas ? ' • Kap. ' + esc(k.kapasitas) + ' org' : ''}</small>
                      <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">
                        ${pill(k.status || 'Tersedia')}
                        <span class="pill ${kmPillCls}" style="font-size:10.5px;">📏 ${vm.kmNow.toLocaleString('id-ID')} / ${vm.nextServisKm.toLocaleString('id-ID')} km</span>
                        ${vm.p1 ? `<span class="pill ${taxPillCls}" style="font-size:10.5px;">📄 Pajak: ${esc(vm.p1)}</span>` : ''}
                      </div>
                    </div>
                    <div style="display:flex;gap:5px;flex-shrink:0;">
                      <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;" onclick="Views.openEditFasilitasModal('${esc(k.id)}')" title="Edit kendaraan">${icon('edit')}</button>
                      ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;" onclick="Views.deleteFasilitas('${esc(k.id)}')" title="Hapus kendaraan">${icon('trash')}</button>` : ''}
                    </div>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border-light);font-size:12px;">
                    <span style="color:var(--text-secondary);">Histori: <strong>${vm.hist.length} catatan</strong> • Total Biaya: <strong>${rp(vm.totalBiaya)}</strong></span>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-outline btn-xs" onclick="Views.openVehicleKmModal('${esc(k.id)}')">📏 Update KM</button>
                      <button type="button" class="btn btn-navy btn-xs" onclick="Views.openVehicleServiceModal('${esc(k.id)}')">🔧 Servis &amp; Histori</button>
                    </div>
                  </div>
                </div>
              `;
              }).join('')}
            </div>
          ` : '<div style="text-align:center;padding:20px;color:var(--text-muted);font-size:13px;">Belum ada kendaraan terdaftar. Klik <strong>Tambah Kendaraan</strong> kapan saja jika ada penambahan armada/mobil baru.</div>'}
        </div>

        <!-- Daftar Ruangan & Barang yang Ditempatkan (Acuan Lokasi Inventaris) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
            <div>
              <h2 class="sec-title">Daftar Ruangan &amp; Inventaris Terpasang (${ruangList.length} Ruangan)</h2>
              <small style="color:var(--text-muted);">Ruangan ini menjadi acuan pilihan lokasi saat menambah aset inventaris, lengkap dengan kondisi barang di dalamnya.</small>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input type="search" id="kfRoomSearch" class="input" placeholder="Cari nama ruangan atau barang..." value="${esc(window._kfRoomSearch || '')}" oninput="Views.onKfRoomSearch(this.value)" style="width:220px;max-width:100%;height:34px;font-size:12.5px;" />
              ${isEmergencyAdminUser() && ruangList.length ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.resetAllAset()" title="Khusus Admin Darurat: Reset semua aset &amp; ruangan">${icon('trash')} Reset Ruangan</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" onclick="Views.syncRoomsFromInventaris(false)">${icon('refresh')} Sinkron Ruang dari Aset</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Ruangan')">${icon('plus')} Tambah Ruangan</button>
            </div>
          </div>
          <div id="kfRoomsBodyContainer">${renderKfRoomsBodyHtml(ruangList)}</div>
        </div>
      </div>
    `;
  };

  function buildKirDocumentHtml(roomName, kirUrl) {
    const roomObj = (Store.data.fasilitas || []).find(f => String(f.nama || '').trim().toLowerCase() === String(roomName || '').trim().toLowerCase());
    const items = (Store.data.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(roomName || '').trim().toLowerCase());
    const totalUnit = items.reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
    const kampus = (Store.data.settings && Store.data.settings.NAMA_KAMPUS) || 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const lastAudit = items.map(a => a.last_opname).filter(Boolean).sort().pop() || 'Belum diaudit';
    return `
      <div id="kirPrintArea" style="padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;border-bottom:2px solid #0B2945;padding-bottom:12px;margin-bottom:14px;flex-wrap:wrap;">
          <div style="min-width:220px;flex:1 1 220px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--warn-text);text-transform:uppercase;">KARTU INVENTARIS RUANGAN (KIR) RESMI</div>
            <h2 style="margin:2px 0 4px;font-size:18px;">Ruangan: ${esc(roomName)}</h2>
            <small style="color:var(--text-secondary);display:block;">${esc(kampus)} • ${esc((roomObj && roomObj.lokasi) || 'Gedung Kampus')} • Kapasitas: ${esc((roomObj && roomObj.kapasitas) || '-')} org</small>
            <small style="color:var(--text-muted);display:block;">Audit Terakhir: ${esc(lastAudit)}</small>
          </div>
          <div style="text-align:center;flex-shrink:0;">
            ${makeQrSvg(kirUrl)}
            <div style="font-size:10px;font-weight:700;margin-top:4px;">Scan QR untuk Dokumen KIR</div>
          </div>
        </div>
        <strong style="font-size:13.5px;display:block;margin-bottom:8px;">Daftar Inventaris Terpasang (${items.length} Jenis • ${totalUnit} Unit)</strong>
        ${items.length ? `
          <div class="table-wrap">
            <table class="data-table" style="font-size:12.5px;">
              <thead><tr><th>No</th><th>Kode Aset</th><th>Nama Barang</th><th>Jumlah</th><th>Kondisi</th></tr></thead>
              <tbody>
                ${items.map((a, idx) => `<tr><td class="tabular">${idx + 1}</td><td class="tabular">${esc(a.kode_aset)}</td><td><strong>${esc(a.nama)}</strong></td><td class="tabular"><strong>${Math.max(1, Number(a.jumlah || 1))} Unit</strong></td><td>${pill(a.kondisi)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : '<p style="color:var(--text-muted);font-size:13px;">Belum ada barang inventaris ditempatkan di ruangan ini.</p>'}
      </div>
    `;
  }

  window.Views.printKirDocument = function (roomName) {
    const kirUrl = location.origin + location.pathname + '#/kir/' + encodeURIComponent(roomName);
    const roomObj = (Store.data.fasilitas || []).find(f => String(f.nama || '').trim().toLowerCase() === String(roomName || '').trim().toLowerCase());
    const items = (Store.data.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(roomName || '').trim().toLowerCase());
    const totalUnit = items.reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
    const kampus = (Store.data.settings && Store.data.settings.NAMA_KAMPUS) || 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const lastAudit = items.map(a => a.last_opname).filter(Boolean).sort().pop() || 'Belum diaudit';
    const qrHtml = makeQrSvg(kirUrl).replace('width="168" height="168"', 'width="96" height="96"');
    const win = window.open('', '_blank', 'width=820,height=1000');
    if (!win) return window.print();
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>KIR - ${esc(roomName)}</title><style>
      @page { size: A4 portrait; margin: 10mm; }
      body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
      .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0B2945; padding-bottom: 8px; margin-bottom: 10px; }
      .eyebrow { font-size: 9px; font-weight: 800; color: #B45309; letter-spacing: .06em; text-transform: uppercase; }
      h1 { margin: 2px 0; font-size: 16px; }
      table { width: 100%; border-collapse: collapse; margin-top: 6px; }
      th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; font-size: 10.5px; }
      th { background: #f1f5f9; font-weight: 700; }
      .foot { margin-top: 14px; display: flex; justify-content: space-between; font-size: 10px; color: #475569; }
    </style></head><body>
      <div class="hdr">
        <div>
          <div class="eyebrow">Kartu Inventaris Ruangan (KIR) Resmi</div>
          <h1>Ruangan: ${esc(roomName)}</h1>
          <div>${esc(kampus)} • ${esc((roomObj && roomObj.lokasi) || 'Gedung Kampus')} • Kapasitas: ${esc((roomObj && roomObj.kapasitas) || '-')} org</div>
          <div>Audit Terakhir: ${esc(lastAudit)}</div>
        </div>
        <div style="text-align:center;">${qrHtml}<div style="font-size:8.5px;margin-top:2px;">Scan QR Dokumen KIR</div></div>
      </div>
      <strong>Daftar Inventaris Terpasang (${items.length} Jenis • ${totalUnit} Unit)</strong>
      <table>
        <thead><tr><th style="width:28px;">No</th><th style="width:105px;">Kode Aset</th><th>Nama Barang</th><th style="width:70px;">Jumlah</th><th style="width:90px;">Kondisi</th></tr></thead>
        <tbody>
          ${items.length ? items.map((a, idx) => `<tr><td>${idx + 1}</td><td>${esc(a.kode_aset)}</td><td><strong>${esc(a.nama)}</strong></td><td>${Math.max(1, Number(a.jumlah || 1))} Unit</td><td>${esc(a.kondisi)}</td></tr>`).join('') : '<tr><td colspan="5" style="text-align:center;">Belum ada barang inventaris.</td></tr>'}
        </tbody>
      </table>
      <div class="foot"><span>Dicetak dari SIM-HUMAS pada ${new Date().toLocaleDateString('id-ID')}</span><span>Unit Sarana &amp; Prasarana</span></div>
      <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 200); };<\/script>
    </body></html>`);
    win.document.close();
  };

  window.Views.kir = function (params) {
    const raw = (params && params.sub) || (location.hash.split('/')[2] || '').split('?')[0];
    const roomName = decodeURIComponent(raw || '').trim() || 'Ruangan';
    const kirUrl = location.origin + location.pathname + '#/kir/' + encodeURIComponent(roomName);
    return `
      <div class="container" style="padding-top:20px;padding-bottom:32px;">
        <div class="card">
          <div style="background:var(--ok-bg,#dcfce7);color:var(--ok-text,#166534);border:1px solid #86efac;padding:10px 14px;border-radius:10px;margin-bottom:14px;font-size:13px;font-weight:700;">
            ✅ Dokumen Resmi Kartu Inventaris Ruangan (KIR) Terverifikasi — ${esc(roomName)}
          </div>
          ${buildKirDocumentHtml(roomName, kirUrl)}
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;border-top:1px solid var(--border-light);padding-top:12px;">
            <a href="#/servicedesk" class="btn btn-outline btn-sm">Portal SIM-HUMAS</a>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.printKirDocument('${esc(roomName)}')">${icon('printer')} Cetak 1 Lembar A4</button>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.openRoomItemsModal = function (roomName) {
    const items = (Store.data.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(roomName || '').trim().toLowerCase());
    const totalUnit = items.reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
    const totalNilai = items.reduce((s, a) => s + (Number(a.harga || 0) * Math.max(1, Number(a.jumlah || 1))), 0);
    App.openModal('Inventaris Ruangan — ' + roomName, `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-subtle);border-radius:10px;margin-bottom:12px;flex-wrap:wrap;">
        <span><strong>${items.length} Jenis Barang</strong> • ${totalUnit} Unit Fisik • ✔ Divalidasi: <strong>${Views.roomLastValidated(roomName) || 'Belum pernah'}</strong></span>
        <strong style="color:var(--warn-text);">Total Nilai Aset: ${rp(totalNilai)}</strong>
      </div>
      <div style="max-height:55vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
        ${items.map(a => {
          const q = Math.max(1, Number(a.jumlah || 1));
          return `
            <div onclick="Views.openEditAsetModal('${esc(a.kode_aset)}','${esc(roomName)}')" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border-light);border-radius:8px;cursor:pointer;" onmouseover="this.style.borderColor='var(--navy)'" onmouseout="this.style.borderColor='var(--border-light)'" title="Klik untuk memindahkan atau mengedit aset ini">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${a.foto_url ? `<img src="${esc(a.foto_url)}" style="width:36px;height:36px;object-fit:cover;border-radius:6px;border:1px solid var(--border);flex-shrink:0;"/>` : ''}
                <div style="min-width:0;">
                  <strong style="font-size:13px;">${esc(a.nama)}</strong> <span class="pill pill-info" style="font-size:10.5px;">${q} Unit</span>
                  <small style="display:block;color:var(--text-muted);">${esc(a.kode_aset)} • Nilai: ${rp(Number(a.harga || 0) * q)}</small>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                ${pill(a.kondisi)}
                <span class="btn btn-outline btn-xs" style="pointer-events:none;">Pindah / Edit</span>
              </div>
            </div>
          `;
        }).join('') || '<div style="text-align:center;padding:18px;color:var(--text-muted);font-size:13px;">Belum ada barang inventaris di ruangan ini.</div>'}
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>${canManagePen() ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openRoomValidateModal('${esc(roomName)}')">✔ Validasi Ruangan</button>` : ''}`, 'modal-lg');
  };

  window.Views.openRoomQrModal = function (roomName) {
    const kirUrl = location.origin + location.pathname + '#/kir/' + encodeURIComponent(roomName);
    App.openModal('Kartu Inventaris Ruangan (KIR) — ' + roomName, buildKirDocumentHtml(roomName, kirUrl), `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <a href="#/kir/${encodeURIComponent(roomName)}" onclick="App.closeModal()" class="btn btn-outline btn-sm">Buka Halaman Resmi</a>
      <button type="button" class="btn btn-gold btn-sm" onclick="Views.printKirDocument('${esc(roomName)}')">${icon('printer')} Cetak 1 Lembar A4</button>
    `, 'modal-lg');
  };

  function renderKfRoomsBodyHtml(ruangListArg) {
    const d = Store.data;
    const ruangList = ruangListArg || (d.fasilitas || []).filter(f => String(f.jenis || '').toLowerCase() === 'ruangan');
    const detectFloor = function (r) {
      const txt = String(r.lokasi || '') + ' ' + String(r.nama || '');
      const mLt = txt.match(/(?:lantai|lt\.?)[\s\.]*([123])\b/i);
      if (mLt) return mLt[1];
      const mKls = String(r.nama || '').match(/\b([123])\d{2}\b/);
      if (mKls) return mKls[1];
      return 'lain';
    };
    const fl = window._kfFloorFilter || '';
    const rq = String(window._kfRoomSearch || '').trim().toLowerCase();
    const qFilteredRooms = rq ? ruangList.filter(r => {
      const matchRoom = (String(r.nama || '') + ' ' + String(r.lokasi || '')).toLowerCase().includes(rq);
      if (matchRoom) return true;
      return (d.inventaris || []).some(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase() && String(a.nama || '').toLowerCase().includes(rq));
    }) : ruangList;
    const cAll = qFilteredRooms.length;
    const c1 = qFilteredRooms.filter(r => detectFloor(r) === '1').length;
    const c2 = qFilteredRooms.filter(r => detectFloor(r) === '2').length;
    const c3 = qFilteredRooms.filter(r => detectFloor(r) === '3').length;
    const cLain = qFilteredRooms.filter(r => detectFloor(r) === 'lain').length;
    const shownRooms = fl
      ? qFilteredRooms.filter(r => detectFloor(r) === fl)
      : qFilteredRooms;
    const KF_PER_PAGE = 6;
    const kfTotalPages = Math.max(1, Math.ceil(shownRooms.length / KF_PER_PAGE));
    const kfPage = Math.min(kfTotalPages, Math.max(1, Number(window._kfRoomPage || 1)));
    const kfStart = (kfPage - 1) * KF_PER_PAGE;
    const pagedRooms = shownRooms.slice(kfStart, kfStart + KF_PER_PAGE);
    return `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
        <button type="button" class="btn ${!fl ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setFloorFilter('')">Semua Lantai (${cAll})</button>
        <button type="button" class="btn ${fl === '1' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setFloorFilter('1')">Lantai 1 (${c1})</button>
        <button type="button" class="btn ${fl === '2' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setFloorFilter('2')">Lantai 2 (${c2})</button>
        <button type="button" class="btn ${fl === '3' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setFloorFilter('3')">Lantai 3 (${c3})</button>
        <button type="button" class="btn ${fl === 'lain' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setFloorFilter('lain')">Umum / Non-Lantai (${cLain})</button>
      </div>
      ` + (pagedRooms.length ? `
      <div class="grid grid-2" style="gap:14px;">
        ${pagedRooms.map(r => {
          const itemsInRoom = (d.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase());
          const totalUnitRoom = itemsInRoom.reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
          const totalNilaiRoom = itemsInRoom.reduce((s, a) => s + (Number(a.harga || 0) * Math.max(1, Number(a.jumlah || 1))), 0);
          const lastAudit = itemsInRoom.map(a => a.last_opname).filter(Boolean).sort().pop() || '';
          const previewItems = itemsInRoom.slice(0, 3);
          return `
            <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                <div>
                  <strong style="font-size:15px;">${esc(r.nama)}</strong>
                  <small style="display:block;color:var(--text-muted);">${esc(r.lokasi || '-')} • Kapasitas: ${esc(r.kapasitas || '-')} org${lastAudit ? ' • Audit: ' + esc(lastAudit) : ''}</small>
                  <small style="display:block;color:var(--warn-text);font-weight:700;margin-top:2px;">Nilai Aset Ruangan: ${rp(totalNilaiRoom)}</small>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  ${pill(r.status || 'Tersedia')}
                  <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openRoomQrModal('${esc(r.nama)}')" title="Cetak QR Ruangan (KIR)">${icon('qr')} QR KIR</button>
                  <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openEditFasilitasModal('${esc(r.id)}')" title="Edit ruangan">${icon('edit')} Edit</button>
                  ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteFasilitas('${esc(r.id)}')" title="Hapus ruangan">${icon('trash')}</button>` : ''}
                </div>
              </div>
              <div style="border-top:1px solid var(--border-light);padding-top:8px;margin-top:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                  <small style="font-weight:700;color:var(--text-secondary);">Barang di Ruangan Ini (${itemsInRoom.length} Jenis • ${totalUnitRoom} Unit):</small>
                  ${itemsInRoom.length > 3 ? `<button type="button" class="btn btn-outline btn-xs" style="padding:2px 8px;font-size:11px;" onclick="Views.openRoomItemsModal('${esc(r.nama)}')">Lihat Semua (${itemsInRoom.length})</button>` : ''}
                </div>
                ${previewItems.length ? previewItems.map(a => {
                  const q = Math.max(1, Number(a.jumlah || 1));
                  return `
                  <div onclick="Views.openEditAsetModal('${esc(a.kode_aset)}')" style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:5px 6px;border-radius:6px;cursor:pointer;" onmouseover="this.style.background='var(--bg-subtle)'" onmouseout="this.style.background='transparent'" title="Klik untuk edit atau pindahkan ruangan aset ini">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                      ${a.foto_url ? `<img src="${esc(a.foto_url)}" alt="${esc(a.nama)}" onclick="event.stopPropagation();App.openModal('${esc(a.nama)}','<img src=\\'${esc(a.foto_url)}\\' style=\\'max-width:100%;max-height:70vh;border-radius:8px;display:block;margin:0 auto;\\'/>')" style="width:28px;height:28px;object-fit:cover;border-radius:5px;border:1px solid var(--border);cursor:zoom-in;flex-shrink:0;"/>` : ''}
                      <span><strong>${esc(a.nama)}</strong> <span class="pill pill-info" style="font-size:10px;padding:1px 6px;">${q} Unit</span> <small style="color:var(--text-muted);">(${esc(a.kode_aset)})</small></span>
                    </div>
                    ${pill(a.kondisi)}
                  </div>`;
                }).join('') : '<small style="color:var(--text-muted);">Belum ada barang inventaris ditempatkan di ruangan ini.</small>'}
                ${itemsInRoom.length > 3 ? `<small style="display:block;color:var(--text-muted);margin-top:4px;">+ ${itemsInRoom.length - 3} barang lainnya...</small>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${shownRooms.length > KF_PER_PAGE ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid var(--border-light);">
          <small style="color:var(--text-muted);">Halaman ${kfPage} dari ${kfTotalPages} (${shownRooms.length} ruangan)</small>
          ${buildPaginationHtml(kfPage, kfTotalPages, 'Views.setKfRoomPage')}
        </div>
      ` : ''}
      ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">Belum ada ruangan pada filter lantai ini.</div>');
  }

  function updateKfRoomsPartial() {
    const el = document.getElementById('kfRoomsBodyContainer');
    if (!el) return false;
    el.innerHTML = renderKfRoomsBodyHtml();
    return true;
  }

  window.Views.setFloorFilter = function (f) { window._kfFloorFilter = f || ''; window._kfRoomPage = 1; if (!updateKfRoomsPartial()) App.rerenderActive(); };
  window.Views.setKfRoomPage = function (p) { window._kfRoomPage = Math.max(1, Number(p) || 1); if (!updateKfRoomsPartial()) App.rerenderActive(); };
  window.Views.onKfRoomSearch = function (val) {
    window._kfRoomSearch = val || '';
    window._kfRoomPage = 1;
    if (!updateKfRoomsPartial()) App.rerenderActive();
  };

  function getAvailableLokasiOptions(currentVal) {
    const set = {};
    const out = [];
    function pushLoc(v) {
      const s = String(v || '').trim();
      if (!s) return;
      const k = s.toLowerCase();
      if (!set[k]) { set[k] = true; out.push(s); }
    }
    (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan').forEach(r => pushLoc(r.nama));
    (Store.data.inventaris || []).forEach(a => pushLoc(a.lokasi));
    pushLoc('Kantor Sarpras');
    if (currentVal) pushLoc(currentVal);
    return Store.sortRoomList ? Store.sortRoomList(out) : out;
  }

  function renderKfAcBodyHtml(ruangListArg) {
    const d = Store.data;
    const allRooms = ruangListArg || Store.sortRoomList((d.fasilitas || []).filter(f => String(f.jenis || '').toLowerCase() === 'ruangan'));
    const ruangList = allRooms.filter(r => !isAcExcluded(r));
    const isEmergAdmin = (Store.role === 'Super Admin' || !!(Store.user && Store.user.darurat)) && Boolean(window._kfAcDeleteMode);
    const fl = window._kfAcFilter || '';
    const q = String(window._kfAcSearch || '').trim().toLowerCase();
    const metas = ruangList.map(r => ({ r, m: getAcRoomStatusMeta(r) }));
    const filtered = metas.filter(({ r, m }) => {
      if (q) {
        const hay = (String(r.nama || '') + ' ' + String(r.lokasi || '') + ' ' + m.units.map(u => (u.label || '') + ' ' + (u.merk || '')).join(' ')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (fl === 'issue') return m.statusLevel === 'issue';
      if (fl === 'wash') return m.statusLevel === 'wash';
      if (fl === 'unpaid') return m.unpaidBiaya > 0;
      if (fl === 'ok') return m.statusLevel === 'ok';
      return true;
    }).sort((a, b) => {
      const rank = { issue: 0, wash: 1, ok: 2 };
      const rDiff = rank[a.m.statusLevel] - rank[b.m.statusLevel];
      if (rDiff !== 0) return rDiff;
      const na = String(a.r.nama || '').trim();
      const nb = String(b.r.nama || '').trim();
      const ka = /^kelas\b/i.test(na) ? 1 : 0;
      const kb = /^kelas\b/i.test(nb) ? 1 : 0;
      if (ka !== kb) return ka - kb;
      return na.localeCompare(nb, 'id', { numeric: true, sensitivity: 'base' });
    });
    const cntIssue = metas.filter(x => x.m.statusLevel === 'issue').length;
    const cntWash = metas.filter(x => x.m.statusLevel === 'wash').length;
    const cntUnpaid = metas.filter(x => x.m.unpaidBiaya > 0).length;
    const totalUnpaidAll = metas.reduce((s, x) => s + Number(x.m.unpaidBiaya || 0), 0);
    const cntOk = metas.filter(x => x.m.statusLevel === 'ok').length;
    return `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        <button type="button" class="btn ${!fl ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setKfAcFilter('')">Semua Ruang (${metas.length})</button>
        <button type="button" class="btn ${fl === 'issue' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setKfAcFilter('issue')">🔴 Ada Kendala (${cntIssue})</button>
        <button type="button" class="btn ${fl === 'wash' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setKfAcFilter('wash')">🟡 Waktunya Cuci ≥75 Hari (${cntWash})</button>
        <button type="button" class="btn ${fl === 'unpaid' ? 'btn-gold' : 'btn-outline'} btn-xs" style="${cntUnpaid && fl !== 'unpaid' ? 'border-color:#fca5a5;color:#b91c1c;background:rgba(239,68,68,0.06);' : ''}" onclick="Views.setKfAcFilter('unpaid')">⏳ Tanggungan (${cntUnpaid} • ${rp(totalUnpaidAll)})</button>
        <button type="button" class="btn ${fl === 'ok' ? 'btn-gold' : 'btn-outline'} btn-xs" onclick="Views.setKfAcFilter('ok')">🟢 Aman (${cntOk})</button>
      </div>
      <div data-lenis-prevent style="max-height:420px;overflow-y:auto;padding-right:4px;">
        <div class="grid grid-3" style="gap:10px;">
          ${filtered.map(({ r, m }) => {
            const borderCol = m.statusLevel === 'issue' ? '#fca5a5' : (m.statusLevel === 'wash' ? '#fcd34d' : 'var(--border-light)');
            return `
              <div onclick="Views.openRoomAcModal('${esc(r.id)}')" style="background:var(--bg-subtle);border:1px solid ${borderCol};border-radius:10px;padding:11px 13px;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:8px;" onmouseover="this.style.borderColor='var(--navy)'" onmouseout="this.style.borderColor='${borderCol}'">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                    <strong style="font-size:13.5px;">${esc(r.nama)}</strong>
                    <div style="display:flex;gap:4px;align-items:center;flex-shrink:0;">
                      <span class="pill ${m.statusLevel === 'issue' ? 'pill-err' : (m.statusLevel === 'wash' ? 'pill-warn' : 'pill-ok')}" style="font-size:10px;">${m.statusLevel === 'issue' ? '🔴 Kendala' : (m.statusLevel === 'wash' ? '🟡 Cuci AC' : '🟢 Aman')}</span>
                      ${isEmergAdmin ? `<button type="button" class="adm-btn-danger" style="padding:2px 6px;font-size:10px;border-radius:6px;" onclick="event.stopPropagation();Views.removeRoomFromAc('${esc(r.id)}')" title="Khusus Admin Darurat: Hapus ruangan yang tidak memiliki AC">×</button>` : ''}
                    </div>
                  </div>
                  <small style="display:block;color:var(--text-muted);margin-top:2px;">${m.units.length ? (m.units.length + ' unit AC terdata') : 'Belum ada unit AC (klik untuk validasi)'}</small>
                  ${m.units.length ? `<div style="margin-top:6px;display:flex;flex-direction:column;gap:3px;font-size:11.5px;">${m.units.slice(0, 2).map(u => `<span>• <strong>${esc(u.label)}</strong>${u.merk ? ' (' + esc(u.merk) + ')' : ''} — <span style="color:${u.kondisi === 'Rusak' ? 'var(--err-text)' : (u.kondisi === 'Kurang Dingin' ? 'var(--warn-text)' : 'var(--ok-text)')};font-weight:700;">${esc(u.kondisi || 'Normal')}</span></span>`).join('')}${m.units.length > 2 ? `<small style="color:var(--text-muted);">+ ${m.units.length - 2} unit lainnya...</small>` : ''}</div>` : ''}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;border-top:1px solid var(--border-light);padding-top:6px;font-size:11.5px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span style="color:var(--text-muted);">Biaya: <strong>${rp(m.totalBiaya)}</strong></span>
                    ${m.unpaidBiaya > 0 ? `<span class="pill pill-err" style="font-size:10px;padding:1px 6px;">⏳ Tanggungan: ${rp(m.unpaidBiaya)}</span>` : ''}
                  </div>
                  <span style="color:var(--navy);font-weight:700;">Kelola / Servis →</span>
                </div>
              </div>
            `;
          }).join('') || '<div style="grid-column:1/-1;text-align:center;padding:20px;color:var(--text-muted);">Tidak ada ruangan yang cocok.</div>'}
        </div>
      </div>
    `;
  }

  window.Views.toggleKfAcDeleteMode = function () {
    window._kfAcDeleteMode = !window._kfAcDeleteMode;
    const btn = document.getElementById('kfAcDelToggleBtn');
    if (btn) {
      btn.className = 'btn ' + (window._kfAcDeleteMode ? 'btn-danger-outline' : 'btn-outline') + ' btn-sm';
      btn.textContent = window._kfAcDeleteMode ? '✓ Mode Hapus (×): ON' : '🗑️ Mode Hapus (×): OFF';
    }
    const el = document.getElementById('kfAcBodyContainer');
    if (el) el.innerHTML = renderKfAcBodyHtml();
  };

  window.Views.openAddAcRoomModal = function () {
    const allRooms = Store.sortRoomList((Store.data.fasilitas || []).filter(f => String(f.jenis || '').toLowerCase() === 'ruangan'));
    const listToShow = allRooms.filter(r => isAcExcluded(r));
    if (!listToShow.length) {
      return App.toast('Semua ruangan sudah ada di Pantauan AC. Klik "Kelola / Servis" pada kartu ruangan untuk menambah unit AC.', 'info');
    }
    App.openModal('Tambah / Pulihkan Ruang Ber-AC', `
      <form id="frmAddAcRoom" onsubmit="Views.saveAddAcRoom(event)">
        <div class="form-group">
          <label class="form-label">Pilih Ruangan *</label>
          <select class="select" id="acAddRoomId" required>
            ${listToShow.map(r => `<option value="${esc(r.id)}">${esc(r.nama)}${isAcExcluded(r) ? ' (Sebelumnya dihapus)' : ''}${r.lokasi ? ' • ' + esc(r.lokasi) : ''}</option>`).join('')}
          </select>
        </div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Label Unit *</label><input class="input" id="acAddLabel" value="AC 1" required placeholder="AC 1"/></div>
          <div class="form-group"><label class="form-label">Merk / PK</label><input class="input" id="acAddMerk" placeholder="Contoh: Daikin 1 PK"/></div>
          <div class="form-group"><label class="form-label">Kondisi Awal</label><select class="select" id="acAddKondisi"><option value="Normal">Normal</option><option value="Kurang Dingin">Kurang Dingin</option><option value="Rusak">Rusak</option></select></div>
        </div>
        <div class="form-group">
          <label class="form-label">Tanggal Cuci Terakhir <small style="color:var(--text-muted);font-weight:400;">(Opsional, interval otomatis 75 hari)</small></label>
          <input type="date" class="input" id="acAddLastCuci"/>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmAddAcRoom').requestSubmit()">Tambahkan ke Pantauan AC</button>`);
  };

  window.Views.saveAddAcRoom = function (e) {
    e.preventDefault();
    const roomId = document.getElementById('acAddRoomId').value;
    const label = document.getElementById('acAddLabel').value.trim() || 'AC 1';
    const merk = document.getElementById('acAddMerk').value.trim();
    const kondisi = document.getElementById('acAddKondisi').value;
    const lastCuci = document.getElementById('acAddLastCuci').value || '';
    let updatedUnits = [];
    let roomName = '';
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      roomName = r.nama;
      const units = getAcUnits(r);
      units.push({
        id: 'AC-' + Date.now().toString().slice(-5),
        label: label,
        merk: merk,
        kondisi: kondisi,
        last_cuci: lastCuci,
        interval_hari: 75,
        histori: []
      });
      r.ac_units = units;
      updatedUnits = units;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast(roomName + ' (' + label + ') ditambahkan ke Pantauan AC.', 'ok');
    if (API.isLive && Store.token) {
      API.call('ac.saveUnits', { id: roomId, ac_units: updatedUnits }).catch(function () {});
    }
  };

  window.Views.removeRoomFromAc = function (roomId) {
    const r = (Store.data.fasilitas || []).find(f => f.id === roomId);
    if (!r) return;
    if (!confirm('Hapus "' + r.nama + '" dari Pantauan AC karena ruangan ini tidak memiliki AC?')) return;
    const marker = [{ __no_ac: true }];
    Store.mutate(function (s) {
      const x = (s.fasilitas || []).find(f => f.id === roomId);
      if (x) x.ac_units = marker;
    });
    App.rerenderActive();
    App.toast(r.nama + ' dihapus dari Pantauan AC.', 'ok');
    if (API.isLive && Store.token) {
      API.call('ac.saveUnits', { id: roomId, ac_units: marker }).catch(function () {});
    }
  };

  window.Views.setKfAcFilter = function (f) {
    window._kfAcFilter = f || '';
    const el = document.getElementById('kfAcBodyContainer');
    if (el) el.innerHTML = renderKfAcBodyHtml();
  };
  window.Views.onKfAcSearch = function (v) {
    window._kfAcSearch = v || '';
    const el = document.getElementById('kfAcBodyContainer');
    if (el) el.innerHTML = renderKfAcBodyHtml();
  };

  window.Views.openRoomAcModal = function (roomId) {
    const r = (Store.data.fasilitas || []).find(f => f.id === roomId);
    if (!r) return;
    const m = getAcRoomStatusMeta(r);
    const todayIso = new Date().toISOString().slice(0, 10);
    const allHist = [];
    m.units.forEach(u => {
      (Array.isArray(u.histori) ? u.histori : []).forEach(h => {
        allHist.push(Object.assign({}, h, { unitLabel: u.label }));
      });
    });
    allHist.sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));

    App.openModal('Pantauan & Perawatan AC — ' + r.nama, `
      <div style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <strong style="font-size:13.5px;">❄️ Daftar Unit AC (${m.units.length} Unit)</strong>
          <small style="color:var(--text-muted);">Interval Cuci Rutin Default: 75 Hari (2,5 Bulan)</small>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
          ${m.units.length ? m.units.map(u => {
            const k = String(u.kondisi || 'Normal');
            const pCls = k === 'Rusak' ? 'pill-err' : (k === 'Kurang Dingin' ? 'pill-warn' : 'pill-ok');
            const linkedAsset = u.kode_aset ? (Store.data.inventaris || []).find(a => String(a.kode_aset || '') === String(u.kode_aset)) : null;
            const fotoUrl = (linkedAsset && linkedAsset.foto_url) || u.foto_url || '';
            return `
              <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  ${fotoUrl ? `<img src="${esc(fotoUrl)}" alt="${esc(u.label)}" onclick="App.openModal('${esc(u.label)}','<img src=\\'${esc(fotoUrl)}\\' style=\\'max-width:100%;max-height:70vh;border-radius:8px;display:block;margin:0 auto;\\'/>')" style="width:42px;height:42px;object-fit:cover;border-radius:8px;border:1px solid var(--border);cursor:zoom-in;flex-shrink:0;"/>` : ''}
                  <div>
                    <strong>${esc(u.label)}</strong> <small style="color:var(--text-muted);">${esc(u.merk || '-')}</small>
                    <span class="pill ${pCls}" style="font-size:10.5px;margin-left:6px;">${esc(k)}</span>
                    ${u.kode_aset
                      ? `<small style="display:block;color:var(--navy);font-weight:600;margin-top:2px;">🏷️ ${esc(u.kode_aset)}</small>`
                      : `<small style="display:block;color:#B45309;margin-top:2px;">⚠ Belum ada kode inventaris • <button type="button" class="btn btn-outline btn-xs" style="padding:1px 7px;font-size:10.5px;" onclick="Views.assignKodeToAcUnit('${esc(r.id)}','${esc(u.id)}')">🏷️ Buat Kode &amp; Sinkron Aset</button></small>`}
                    <small style="display:block;color:var(--text-muted);margin-top:2px;">Cuci Terakhir: <strong>${esc(u.last_cuci || 'Belum dicatat')}</strong> • Interval: ${Number(u.interval_hari || 75)} hari</small>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.quickWashAcUnit('${esc(r.id)}','${esc(u.id)}')">✓ Sudah Dicuci</button>
                  <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteAcUnit('${esc(r.id)}','${esc(u.id)}')">Hapus</button>
                </div>
              </div>
            `;
          }).join('') : '<div style="padding:10px 12px;border-radius:8px;background:var(--bg-subtle);color:var(--text-muted);font-size:12.5px;">Belum ada unit AC di ruangan ini. Tambahkan unit AC di bawah untuk mulai memantau.</div>'}
        </div>
        <form onsubmit="Views.addAcUnitToRoom(event, '${esc(r.id)}')" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 10px;border:1px dashed var(--border);border-radius:10px;">
          <input class="input" id="acNewLabel" required placeholder="Label (mis: AC 1)" style="flex:1;min-width:110px;height:34px;font-size:12.5px;"/>
          <input class="input" id="acNewMerk" placeholder="Merk/PK (mis: Daikin 1 PK)" style="flex:1.4;min-width:140px;height:34px;font-size:12.5px;"/>
          <select class="select" id="acNewKondisi" style="width:140px;height:34px;font-size:12.5px;"><option value="Normal">Normal</option><option value="Kurang Dingin">Kurang Dingin</option><option value="Rusak">Rusak</option></select>
          <button type="submit" class="btn btn-navy btn-xs">+ Tambah Unit AC</button>
        </form>
      </div>

      ${m.units.length ? `
      <form onsubmit="Views.saveAcMaintenance(event, '${esc(r.id)}')" style="border-top:1px solid var(--border-light);padding-top:12px;">
        <strong style="font-size:13.5px;display:block;margin-bottom:8px;">🔧 Catat Cuci Rutin / Perbaikan / Selesaikan Kendala</strong>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Unit AC *</label><select class="select" id="acSvcUnitId">${m.units.map(u => `<option value="${esc(u.id)}">${esc(u.label)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Tindakan *</label><select class="select" id="acSvcJenis"><option value="Cuci Rutin">🧼 Cuci Rutin (Reset 75 Hari)</option><option value="Perbaikan">🔧 Perbaikan / Selesaikan Kendala</option><option value="Isi Freon">❄️ Isi Freon</option></select></div>
          <div class="form-group"><label class="form-label">Tanggal *</label><input type="date" class="input" id="acSvcTgl" value="${todayIso}" required/></div>
        </div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Teknisi / Vendor</label><input class="input" id="acSvcTeknisi" placeholder="Nama teknisi/vendor"/></div>
          <div class="form-group"><label class="form-label">Biaya (Rp)</label><input type="number" min="0" class="input" id="acSvcBiaya" placeholder="0"/>
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;margin-top:6px;cursor:pointer;"><input type="checkbox" id="acSvcLunas"/> <span>💳 Sudah dibayar lunas</span></label></div>
          <div class="form-group"><label class="form-label">Kondisi Sesudah *</label><select class="select" id="acSvcKondisi"><option value="Normal">Normal / Dingin</option><option value="Kurang Dingin">Kurang Dingin</option><option value="Rusak">Rusak</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Rincian Tindakan *</label><input class="input" id="acSvcTindakan" required placeholder="Contoh: Cuci evaporator &amp; bersihkan saluran pembuangan"/></div>
        <div class="form-group"><label class="form-label">Upload Nota / Bukti Perawatan (Opsional — Foto/PDF)</label><input type="file" class="input" id="acSvcNota" accept="image/*,.pdf" style="padding:7px 10px;"/><small style="color:var(--text-muted);display:block;margin-top:3px;">Lampirkan foto nota/kwitansi cuci atau perbaikan AC sebagai arsip bukti.</small></div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-gold btn-sm">Simpan Perawatan AC</button>
        </div>
      </form>` : ''}

      <div style="border-top:1px solid var(--border-light);margin-top:12px;padding-top:10px;">
        <strong style="font-size:13px;display:block;margin-bottom:6px;">📜 Histori Laporan &amp; Perawatan AC (${allHist.length})</strong>
        ${Views.unpaidSummaryHtml(allHist) ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:12px;">${Views.unpaidSummaryHtml(allHist)}</div>` : ''}
        <div data-lenis-prevent style="max-height:190px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
          ${allHist.length ? allHist.map(h => `
            <div style="padding:8px 10px;border-radius:8px;border:1px solid var(--border-light);background:var(--bg-subtle);font-size:12px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;">
                <strong style="flex:1 1 180px;min-width:0;">[${esc(h.unitLabel)}] ${esc(h.jenis)} — ${esc(h.tindakan || h.keluhan || '-')}</strong>
                <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
                  <span class="pill ${h.status === 'Selesai' ? 'pill-ok' : 'pill-warn'}" style="font-size:10px;">${esc(h.status || 'Selesai')}</span>
                  <button type="button" class="adm-btn-danger" style="padding:1px 6px;font-size:11px;line-height:1.2;border-radius:6px;" onclick="Views.deleteAcHistory('${esc(r.id)}','${esc(h.unitId || '')}','${esc(h.id)}')" title="Hapus catatan histori ini (anti-dobel)">×</button>
                </div>
              </div>
              <small style="color:var(--text-muted);display:block;margin-top:2px;">📅 ${esc(h.tanggal)}${h.teknisi && h.teknisi !== '-' ? ' • 🔧 ' + esc(h.teknisi) : ''} • 👤 ${esc(h.pelapor || '-')}</small>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <div style="flex:1 1 auto;">${Views.payRowHtml('ac', r.id, h.unitId || '', h)}</div>
                ${h.nota_url ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.previewAcNota('${esc(r.id)}','${esc(h.id)}')" title="Lihat bukti nota perawatan">🧾 Lihat Nota</button>` : ''}
              </div>
            </div>
          `).join('') : '<div style="text-align:center;padding:10px;color:var(--text-muted);font-size:12px;">Belum ada histori perawatan atau laporan kendala.</div>'}
        </div>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`, 'modal-lg');
  };

  window.Views.addAcUnitToRoom = function (e, roomId) {
    e.preventDefault();
    const label = document.getElementById('acNewLabel').value.trim();
    const merk = document.getElementById('acNewMerk').value.trim();
    const kondisi = document.getElementById('acNewKondisi').value;
    let updatedUnits = [];
    let createdInv = null;
    const todayStr = new Date().toISOString().slice(0, 10);
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      if (!Array.isArray(s.inventaris)) s.inventaris = [];
      const invKond = mapAcKondisiToInv(kondisi);
      const kodeAset = buildIaihmAsetCode('Pendingin Ruangan', invKond, r.nama, s.inventaris, 'AC ' + label);
      const units = getAcUnits(r);
      units.push({
        id: 'AC-' + Date.now().toString().slice(-5),
        label: label,
        merk: merk,
        kondisi: kondisi,
        kode_aset: kodeAset,
        last_cuci: '',
        interval_hari: 75,
        histori: []
      });
      r.ac_units = units;
      updatedUnits = units;
      const invNama = (merk ? (/^ac\b/i.test(merk) ? merk : ('AC ' + merk)) : (/^ac\b/i.test(label) ? label : ('AC ' + label))).trim().toUpperCase();
      createdInv = {
        kode_aset: kodeAset,
        nama: invNama,
        kategori: 'Pendingin Ruangan',
        lokasi: r.nama,
        jumlah: 1,
        kondisi: invKond,
        tahun: String(new Date().getFullYear()),
        nilai: 0,
        penanggung_jawab: 'Sarpras / Teknisi',
        last_opname: todayStr
      };
      s.inventaris.push(createdInv);
    });
    App.rerenderActive();
    App.toast('Unit ' + label + (createdInv ? ' (' + createdInv.kode_aset + ')' : '') + ' ditambahkan & disinkronkan ke Inventaris.', 'ok');
    Views.openRoomAcModal(roomId);
    if (API.isLive && Store.token) {
      API.call('ac.saveUnits', { id: roomId, ac_units: updatedUnits }).catch(function () {});
      if (createdInv) API.call('aset.create', createdInv).catch(function () {});
    }
  };

  window.Views.assignKodeToAcUnit = function (roomId, acId) {
    let updatedUnits = [];
    let createdInv = null;
    const todayStr = new Date().toISOString().slice(0, 10);
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      if (!Array.isArray(s.inventaris)) s.inventaris = [];
      const units = getAcUnits(r);
      const u = units.find(x => String(x.id) === String(acId));
      if (!u || u.kode_aset) return;
      const invKond = mapAcKondisiToInv(u.kondisi || 'Normal');
      const kodeAset = buildIaihmAsetCode('Pendingin Ruangan', invKond, r.nama, s.inventaris, 'AC ' + (u.label || ''));
      u.kode_aset = kodeAset;
      r.ac_units = units;
      updatedUnits = units;
      const invNama = (u.merk ? (/^ac\b/i.test(u.merk) ? u.merk : ('AC ' + u.merk)) : (/^ac\b/i.test(u.label || '') ? u.label : ('AC ' + (u.label || '1')))).trim().toUpperCase();
      createdInv = {
        kode_aset: kodeAset,
        nama: invNama,
        kategori: 'Pendingin Ruangan',
        lokasi: r.nama,
        jumlah: 1,
        kondisi: invKond,
        tahun: String(new Date().getFullYear()),
        nilai: 0,
        penanggung_jawab: 'Sarpras / Teknisi',
        last_opname: todayStr
      };
      s.inventaris.push(createdInv);
    });
    App.rerenderActive();
    if (createdInv) App.toast('Kode inventaris ' + createdInv.kode_aset + ' dibuat & disinkronkan!', 'ok');
    Views.openRoomAcModal(roomId);
    if (API.isLive && Store.token) {
      if (updatedUnits.length) API.call('ac.saveUnits', { id: roomId, ac_units: updatedUnits }).catch(function () {});
      if (createdInv) API.call('aset.create', createdInv).catch(function () {});
    }
  };

  window.Views.deleteAcUnit = function (roomId, acId) {
    if (!confirm('Hapus unit AC ini dari ruangan (beserta kode inventarisnya jika ada)?')) return;
    let updatedUnits = [];
    let deletedKode = '';
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      const allU = getAcUnits(r);
      const target = allU.find(u => String(u.id) === String(acId));
      deletedKode = target && target.kode_aset ? String(target.kode_aset).trim() : '';
      const units = allU.filter(u => String(u.id) !== String(acId));
      r.ac_units = units;
      updatedUnits = units;
      if (deletedKode && Array.isArray(s.inventaris)) {
        s.inventaris = s.inventaris.filter(a => String(a.kode_aset || '').trim() !== deletedKode);
      }
    });
    App.rerenderActive();
    Views.openRoomAcModal(roomId);
    if (API.isLive && Store.token) {
      API.call('ac.saveUnits', { id: roomId, ac_units: updatedUnits }).catch(function () {});
      if (deletedKode) API.call('aset.delete', { kode_aset: deletedKode }).catch(function () {});
    }
  };

  window.Views.deleteAcHistory = function (roomId, unitId, histId) {
    if (!confirm('Hapus catatan histori perawatan AC ini?')) return;
    let updatedUnits = [];
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      const units = getAcUnits(r);
      units.forEach(function (u) {
        if (unitId && String(u.id) !== String(unitId)) return;
        const before = Array.isArray(u.histori) ? u.histori : [];
        const after = before.filter(h => String(h.id) !== String(histId));
        if (after.length !== before.length) {
          u.histori = after;
          const lastCuciEntry = after.filter(h => h.jenis === 'Cuci Rutin' && h.tanggal).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))[0];
          if (lastCuciEntry) u.last_cuci = lastCuciEntry.tanggal;
          else if (!after.some(h => h.jenis === 'Cuci Rutin')) u.last_cuci = '';
        }
      });
      r.ac_units = units;
      updatedUnits = units;
    });
    App.rerenderActive();
    Views.openRoomAcModal(roomId);
    App.toast('Catatan histori perawatan AC dihapus.', 'ok');
    if (API.isLive && Store.token) {
      API.call('ac.saveUnits', { id: roomId, ac_units: updatedUnits }).catch(function () {});
    }
  };

  // ============================================================================
  // SISTEM NOTA TAGIHAN AC KAMPUS (BATCH) + QR VERIFIKASI PUBLIK VENDOR
  // ============================================================================
  function getAcNotas() {
    try {
      const raw = Store.data && Store.data.settings && Store.data.settings.AC_NOTAS_JSON;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }
  async function saveAcNotas(list, uploadExtra) {
    Store.mutate(function (s) {
      if (!s.settings) s.settings = {};
      s.settings.AC_NOTAS_JSON = JSON.stringify(list);
    });
    if (API.isLive && Store.token) {
      const payload = Object.assign({ notas: list }, uploadExtra || {});
      const res = await API.call('ac.saveNotas', payload);
      if (res && res.success && res.data && Array.isArray(res.data.notas)) {
        Store.mutate(function (s) {
          if (!s.settings) s.settings = {};
          s.settings.AC_NOTAS_JSON = JSON.stringify(res.data.notas);
        });
      }
      return res;
    }
    return { success: true };
  }
  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      const fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error('Gagal membaca file.')); };
      fr.readAsDataURL(file);
    });
  }
  function collectUnpaidAcItems() {
    const out = [];
    const rooms = Store.sortRoomList((Store.data.fasilitas || []).filter(f => String(f.jenis || '').toLowerCase() === 'ruangan' && !isAcExcluded(f)));
    rooms.forEach(function (r) {
      getAcUnits(r).forEach(function (u) {
        (Array.isArray(u.histori) ? u.histori : []).forEach(function (h) {
          const biaya = Number(h.biaya || 0);
          if (biaya > 0 && !h.lunas) {
            out.push({
              key: r.id + '|' + u.id + '|' + h.id,
              roomId: r.id,
              roomName: r.nama,
              unitId: u.id,
              unitLabel: u.label || 'AC',
              merk: u.merk || '',
              histId: h.id,
              tanggal: h.tanggal || '',
              jenis: h.jenis || 'Cuci Rutin',
              tindakan: h.tindakan || h.keluhan || '-',
              teknisi: h.teknisi && h.teknisi !== '-' ? h.teknisi : '',
              biaya: biaya
            });
          }
        });
      });
    });
    out.sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
    return out;
  }

  window.Views.openAcNotaManagerModal = function () {
    const unpaid = collectUnpaidAcItems();
    const notas = getAcNotas().slice().sort((a, b) => String(b.created_at || b.tanggal || '').localeCompare(String(a.created_at || a.tanggal || '')));
    const totalUnpaid = unpaid.reduce((s, x) => s + x.biaya, 0);
    const defaultVendor = (unpaid.find(x => x.teknisi) || {}).teknisi || '';
    App.openModal('🧾 Nota Tagihan Perawatan AC Kampus', `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="border:1px solid var(--border-light);border-radius:12px;padding:12px;background:var(--bg-subtle);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <div>
              <strong style="font-size:14px;color:var(--navy);">1. Terbitkan Nota Baru dari Tagihan Belum Dibayar</strong>
              <small style="display:block;color:var(--text-muted);">Centang beberapa unit AC sekaligus (misal 6 unit yang dicuci hari ini) untuk digabung ke 1 Nota resmi Kampus ber-QR.</small>
            </div>
            <span class="pill ${unpaid.length ? 'pill-err' : 'pill-ok'}" style="font-size:11px;">${unpaid.length} item (${rp(totalUnpaid)})</span>
          </div>
          ${unpaid.length ? `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;">
                <input type="checkbox" checked onchange="document.querySelectorAll('.ac-nota-chk').forEach(c=>{c.checked=this.checked;});Views.recalcAcNotaBatchTotal();"/> Pilih Semua (${unpaid.length})
              </label>
              <strong id="acNotaBatchTotal" style="color:var(--navy);">Total Terpilih: ${rp(totalUnpaid)}</strong>
            </div>
            <div data-lenis-prevent style="max-height:175px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;margin-bottom:10px;">
              ${unpaid.map(it => `
                <label style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;background:var(--bg-surface);border:1px solid var(--border-light);cursor:pointer;font-size:12px;">
                  <span style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
                    <input type="checkbox" class="ac-nota-chk" value="${esc(it.key)}" data-biaya="${it.biaya}" checked onchange="Views.recalcAcNotaBatchTotal()"/>
                    <span style="min-width:0;">
                      <strong>${esc(it.roomName)} • ${esc(it.unitLabel)}</strong> <small style="color:var(--text-muted);">(${esc(it.tanggal)})</small>
                      <small style="display:block;color:var(--text-secondary);">${esc(it.jenis)} — ${esc(it.tindakan)}${it.teknisi ? ' • ' + esc(it.teknisi) : ''}</small>
                    </span>
                  </span>
                  <strong class="tabular" style="flex-shrink:0;color:var(--navy);">${rp(it.biaya)}</strong>
                </label>
              `).join('')}
            </div>
            <div class="grid grid-3" style="gap:8px;">
              <div class="form-group" style="margin:0;"><label class="form-label">Nama Vendor / Teknisi *</label><input class="input" id="acNotaVendor" value="${esc(defaultVendor)}" placeholder="Contoh: CV Sejuk Teknik"/></div>
              <div class="form-group" style="margin:0;"><label class="form-label">Status Awal Nota</label><select class="select" id="acNotaStatus"><option value="Proses Pengajuan">⏳ Proses Pengajuan</option><option value="Lunas">✅ Lunas</option></select></div>
              <div class="form-group" style="margin:0;"><label class="form-label">Catatan (Opsional)</label><input class="input" id="acNotaNote" placeholder="Mis: Cuci rutin Desember"/></div>
            </div>
            <div class="form-group" style="margin:8px 0 0;">
              <label class="form-label">Upload Nota Asli Vendor (Opsional — Foto/PDF)</label>
              <input type="file" class="input" id="acNotaVendorFile" accept="image/*,.pdf" style="padding:6px 10px;height:auto;" />
              <small style="color:var(--text-muted);display:block;margin-top:2px;">Jika diunggah, bagian bawah PDF Nota &amp; halaman scan QR akan menampilkan hyperlink ke nota asli vendor ini.</small>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:10px;">
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.issueAcNotaBatch()">🧾 Terbitkan Nota Resmi Ber-QR</button>
            </div>
          ` : '<div style="padding:12px;text-align:center;color:var(--ok-text);font-size:12.5px;">✅ Semua tagihan perawatan AC sudah lunas atau belum ada tagihan baru.</div>'}
        </div>

        <div>
          <strong style="font-size:14px;display:block;margin-bottom:8px;">2. Daftar Nota AC Terbit (${notas.length})</strong>
          <div data-lenis-prevent style="max-height:210px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
            ${notas.length ? notas.map(n => {
              const isLunas = n.status === 'Lunas';
              return `
                <div class="mobile-stack-item" style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div style="min-width:0;flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <strong style="font-size:13px;color:var(--navy);">${esc(n.nomor)}</strong>
                      <span class="pill ${isLunas ? 'pill-ok' : 'pill-warn'}" style="font-size:10.5px;">${isLunas ? '✅ Lunas' : '⏳ Proses Pengajuan'}</span>
                    </div>
                    <small style="display:block;color:var(--text-muted);margin-top:2px;">📅 ${esc(n.tanggal)} • 🔧 ${esc(n.vendor || '-')} • ${(n.items || []).length} unit • <strong>${rp(n.total || 0)}</strong></small>
                  </div>
                  <div class="mobile-stack-actions" style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0;">
                    <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAcNotaPrintModal('${esc(n.id)}')">🖨️ Cetak / QR</button>
                    <button type="button" class="btn btn-outline btn-xs" onclick="Views.triggerUploadVendorNota('${esc(n.id)}')" title="Upload / Ganti Nota Asli Vendor">${n.vendor_nota_url ? '📎 Ganti Nota Vendor' : '📎 Upload Nota Vendor'}</button>
                    ${!isLunas ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.markAcNotaLunas('${esc(n.id)}')">✓ Tandai Lunas</button>` : ''}
                    <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteAcNota('${esc(n.id)}')">Hapus</button>
                  </div>
                </div>
              `;
            }).join('') : '<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:12.5px;">Belum ada nota AC yang diterbitkan.</div>'}
          </div>
        </div>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`, 'modal-lg');
  };

  window.Views.recalcAcNotaBatchTotal = function () {
    let sum = 0;
    document.querySelectorAll('.ac-nota-chk:checked').forEach(function (c) {
      sum += Number(c.getAttribute('data-biaya') || 0);
    });
    const el = document.getElementById('acNotaBatchTotal');
    if (el) el.textContent = 'Total Terpilih: ' + rp(sum);
  };

  window.Views.issueAcNotaBatch = async function () {
    const selectedKeys = Array.prototype.slice.call(document.querySelectorAll('.ac-nota-chk:checked')).map(c => c.value);
    if (!selectedKeys.length) return App.toast('Pilih minimal 1 item tagihan AC.', 'warn');
    const vendor = ((document.getElementById('acNotaVendor') || {}).value || '').trim() || 'Vendor AC Kampus';
    const status = ((document.getElementById('acNotaStatus') || {}).value || 'Proses Pengajuan');
    const catatan = ((document.getElementById('acNotaNote') || {}).value || '').trim();
    const allUnpaid = collectUnpaidAcItems();
    const items = allUnpaid.filter(x => selectedKeys.indexOf(x.key) > -1);
    if (!items.length) return App.toast('Item tagihan tidak ditemukan.', 'err');

    const vendorFileEl = document.getElementById('acNotaVendorFile');
    const vendorFile = vendorFileEl && vendorFileEl.files && vendorFileEl.files[0];
    let uploadExtra = null;
    if (vendorFile) {
      const b64 = await readFileAsDataUrl(vendorFile);
      uploadExtra = {
        upload_nota_id: '',
        vendor_nota_base64: b64,
        vendor_nota_name: vendorFile.name,
        vendor_nota_mime: vendorFile.type || 'application/pdf'
      };
    }

    const now = new Date();
    const ym = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0');
    const existing = getAcNotas();
    const seq = String(existing.length + 1).padStart(3, '0');
    const nota = {
      id: 'NAC-' + Date.now().toString(36).toUpperCase(),
      nomor: 'NOTA-AC/' + ym + '/' + seq,
      tanggal: now.toISOString().slice(0, 10),
      vendor: vendor,
      status: status,
      catatan: catatan,
      vendor_nota_url: (!API.isLive && uploadExtra) ? uploadExtra.vendor_nota_base64 : '',
      total: items.reduce((s, x) => s + Number(x.biaya || 0), 0),
      items: items,
      created_by: (Store.user && Store.user.nama) || 'Admin Sarpras',
      created_at: now.toISOString(),
      paid_at: status === 'Lunas' ? now.toISOString() : ''
    };
    if (uploadExtra) uploadExtra.upload_nota_id = nota.id;
    const nextList = [nota].concat(existing);
    if (status === 'Lunas') {
      await syncAcItemsPaidForNota(nota);
    }
    await saveAcNotas(nextList, uploadExtra);
    App.rerenderActive();
    App.toast('Nota ' + nota.nomor + ' diterbitkan!', 'ok');
    Views.openAcNotaPrintModal(nota.id);
  };

  window.Views.triggerUploadVendorNota = function (notaId) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*,.pdf';
    inp.onchange = async function () {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const b64 = await readFileAsDataUrl(f);
      const list = getAcNotas().map(n => Object.assign({}, n));
      const target = list.find(n => String(n.id) === String(notaId));
      if (!target) return;
      if (!API.isLive) target.vendor_nota_url = b64;
      await saveAcNotas(list, {
        upload_nota_id: notaId,
        vendor_nota_base64: b64,
        vendor_nota_name: f.name,
        vendor_nota_mime: f.type || 'application/pdf'
      });
      App.toast('Nota asli vendor berhasil diunggah!', 'ok');
      Views.openAcNotaManagerModal();
    };
    inp.click();
  };

  async function syncAcItemsPaidForNota(nota) {
    const keySet = {};
    (nota.items || []).forEach(it => { keySet[it.key] = true; });
    const touchedRooms = [];
    Store.mutate(function (s) {
      (s.fasilitas || []).forEach(function (r) {
        let changed = false;
        const units = getAcUnits(r);
        units.forEach(function (u) {
          (Array.isArray(u.histori) ? u.histori : []).forEach(function (h) {
            const k = r.id + '|' + u.id + '|' + h.id;
            if (keySet[k] && !h.lunas) {
              h.lunas = true;
              h.paid_at = new Date().toISOString().slice(0, 10);
              changed = true;
            }
          });
        });
        if (changed) {
          r.ac_units = units;
          touchedRooms.push({ id: r.id, ac_units: units });
        }
      });
    });
    if (API.isLive && Store.token) {
      for (let i = 0; i < touchedRooms.length; i++) {
        await API.call('ac.saveUnits', touchedRooms[i]).catch(function () {});
      }
    }
  }

  window.Views.markAcNotaLunas = async function (notaId) {
    if (!confirm('Tandai nota ini SUDAH LUNAS? Semua histori unit AC di dalam nota ini otomatis ikut ditandai lunas.')) return;
    const list = getAcNotas().map(n => Object.assign({}, n));
    const target = list.find(n => String(n.id) === String(notaId));
    if (!target) return;
    target.status = 'Lunas';
    target.paid_at = new Date().toISOString();
    await syncAcItemsPaidForNota(target);
    await saveAcNotas(list);
    App.rerenderActive();
    App.toast('Nota ' + target.nomor + ' & seluruh unit terkait ditandai LUNAS!', 'ok');
    Views.openAcNotaManagerModal();
  };

  window.Views.deleteAcNota = async function (notaId) {
    if (!confirm('Hapus nota ini dari daftar? (Catatan histori AC tetap aman)')) return;
    const nextList = getAcNotas().filter(n => String(n.id) !== String(notaId));
    await saveAcNotas(nextList);
    App.toast('Nota AC dihapus.', 'ok');
    Views.openAcNotaManagerModal();
  };

  window.Views.openAcNotaPrintModal = function (notaId) {
    const nota = getAcNotas().find(n => String(n.id) === String(notaId));
    if (!nota) return App.toast('Nota AC tidak ditemukan.', 'err');
    const kampus = (Store.data.settings && Store.data.settings.NAMA_KAMPUS) || 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const baseUrl = (location.origin && location.origin !== 'null' && location.protocol.startsWith('http')) ? (location.origin + location.pathname) : 'https://simhumas.iaikahm.ac.id/';
    const qrUrl = baseUrl.replace(/\/+$/, '') + '/#/nota-ac?id=' + encodeURIComponent(nota.id);
    const logoSrc = (location.protocol && location.protocol.startsWith('http')) ? new URL('assets/logo-iaihm.jpg', location.href).href : 'assets/logo-iaihm.jpg';
    const isLunas = nota.status === 'Lunas';
    App.openModal('Nota Tagihan Perawatan AC — ' + nota.nomor, `
      <div id="acNotaPrintArea" style="padding:14px 12px;">
        <div class="ac-nota-head" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #0B2945;padding-bottom:14px;margin-bottom:16px;flex-wrap:wrap;">
          <div class="ac-nota-brand" style="display:flex;align-items:flex-start;gap:12px;min-width:220px;flex:1 1 220px;">
            <img src="${esc(logoSrc)}" alt="Logo IAIHM" onerror="this.style.display='none'" style="width:58px;height:58px;object-fit:contain;border-radius:8px;flex-shrink:0;background:#fff;" />
            <div style="min-width:0;flex:1;">
              <div style="font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--navy);text-transform:uppercase;">${esc(kampus)}</div>
              <h2 style="margin:3px 0 6px;font-size:17px;line-height:1.25;">NOTA TAGIHAN PERAWATAN AC</h2>
              <div style="font-size:12.5px;color:var(--text-secondary);">No. Nota: <strong>${esc(nota.nomor)}</strong> • Tanggal: <strong>${esc(nota.tanggal)}</strong></div>
              <div style="font-size:12.5px;color:var(--text-secondary);margin-top:2px;">Vendor / Teknisi: <strong>${esc(nota.vendor || '-')}</strong></div>
              <div style="margin-top:8px;">
                <span class="pill ${isLunas ? 'pill-ok' : 'pill-warn'}" style="font-size:12px;font-weight:800;">${isLunas ? '✅ STATUS: SUDAH LUNAS' : '⏳ STATUS: PROSES PENGAJUAN'}</span>
              </div>
            </div>
          </div>
          <div class="ac-nota-qr" style="text-align:center;flex-shrink:0;padding:2px 0;">
            ${makeQrSvg(qrUrl)}
            <div style="font-size:10px;font-weight:700;margin-top:6px;max-width:128px;line-height:1.3;color:#334155;">Scan QR untuk cek status pembayaran</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="font-size:12.5px;">
            <thead><tr><th>No</th><th>Ruangan &amp; Unit AC</th><th>Tanggal</th><th>Tindakan</th><th style="text-align:right;">Biaya</th></tr></thead>
            <tbody>
              ${(nota.items || []).map((it, i) => `
                <tr>
                  <td class="tabular">${i + 1}</td>
                  <td><strong>${esc(it.roomName)}</strong><small style="display:block;color:var(--text-muted);">${esc(it.unitLabel)}${it.merk ? ' (' + esc(it.merk) + ')' : ''}</small></td>
                  <td class="tabular" style="white-space:nowrap;">${esc(it.tanggal)}</td>
                  <td>${esc(it.jenis)} — ${esc(it.tindakan)}</td>
                  <td class="tabular" style="text-align:right;white-space:nowrap;"><strong>${rp(it.biaya)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr><td colspan="4" style="text-align:right;font-weight:800;">TOTAL TAGIHAN</td><td class="tabular" style="text-align:right;font-weight:800;font-size:14px;color:var(--navy);white-space:nowrap;">${rp(nota.total || 0)}</td></tr>
            </tfoot>
          </table>
        </div>
        ${nota.catatan ? `<div style="margin-top:10px;font-size:12px;color:var(--text-secondary);">Catatan: ${esc(nota.catatan)}</div>` : ''}
        ${nota.vendor_nota_url ? `
          <div style="margin-top:12px;padding:10px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;">
            📎 <strong>Lampiran Nota Asli Vendor:</strong>
            <a href="${esc(nota.vendor_nota_url)}" target="_blank" rel="noopener noreferrer" style="color:#0B2945;font-weight:700;text-decoration:underline;margin-left:4px;">Klik di sini untuk melihat Nota Asli Tagihan Pekerjaan ↗</a>
          </div>
        ` : ''}
        <div style="margin-top:14px;font-size:11px;color:var(--text-muted);">Diterbitkan melalui SIM-HUMAS (${esc(nota.created_by || 'Admin Sarpras')}). Vendor dapat memindai QR di atas kapan saja untuk memantau status pengajuan hingga lunas.</div>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="Views.openAcNotaManagerModal()">← Daftar Nota</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="Views.printAcNotaArea('${esc(nota.nomor)}')">🖨️ Cetak / Simpan PDF</button>
    `, 'modal-lg');
  };

  window.Views.printAcNotaArea = function (nomor) {
    const area = document.getElementById('acNotaPrintArea');
    if (!area) return window.print();
    const w = window.open('', '_blank', 'width=860,height=900');
    if (!w) return window.print();
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Nota AC - ' + esc(nomor || '') + '</title><style>@page{size:A4;margin:14mm;}body{font-family:Inter,Arial,sans-serif;color:#0f172a;margin:0;padding:0;}table{width:100%;border-collapse:collapse;}th,td{border-bottom:1px solid #e2e8f0;padding:8px 10px;text-align:left;font-size:12.5px;}th{background:#f8fafc;font-size:11px;text-transform:uppercase;color:#475569;}.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;border:1px solid #cbd5e1;}svg{width:104px;height:104px;display:block;}</style></head><body>' + area.outerHTML + '<script>window.onload=function(){setTimeout(function(){window.print();},180);};<\/script></body></html>');
    w.document.close();
  };

  window.Views['nota-ac'] = function () {
    const hashQ = (location.hash.split('?')[1] || '');
    const id = new URLSearchParams(hashQ).get('id') || '';
    const kampus = (Store.data.settings && Store.data.settings.NAMA_KAMPUS) || 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    if (!id) {
      return `<div class="container" style="max-width:680px;padding:32px 16px;"><div class="card" style="text-align:center;"><h2>ID Nota AC Tidak Ditemukan</h2><p style="color:var(--text-muted);">Pastikan Anda memindai QR Code resmi dari Nota Perawatan AC SIM-HUMAS.</p></div></div>`;
    }
    const localNota = getAcNotas().find(n => String(n.id) === String(id)) || null;
    if (!localNota && API.isLive && !window._acNotaFetchState) {
      window._acNotaFetchState = 'loading:' + id;
      API.call('public.getAcNota', { id: id }, { silent: true }).then(function (res) {
        if (res && res.success && res.data && res.data.nota) {
          window._acNotaLoaded = res.data.nota;
          window._acNotaFetchState = 'done:' + id;
        } else {
          window._acNotaFetchState = 'err:' + id;
        }
        App.rerenderActive();
      }).catch(function () {
        window._acNotaFetchState = 'err:' + id;
        App.rerenderActive();
      });
    }
    const nota = localNota || (window._acNotaLoaded && String(window._acNotaLoaded.id) === String(id) ? window._acNotaLoaded : null);
    if (!nota) {
      const isErr = window._acNotaFetchState === 'err:' + id;
      return `<div class="container" style="max-width:680px;padding:32px 16px;"><div class="card" style="text-align:center;">${isErr ? '<h2>Nota Tidak Ditemukan</h2><p style="color:var(--text-muted);">Nota AC tidak terdaftar atau telah dihapus.</p>' : '<h2>Memuat Status Nota AC...</h2><p style="color:var(--text-muted);">Mohon tunggu sebentar.</p>'}</div></div>`;
    }
    const isLunas = nota.status === 'Lunas';
    const logoSrc = (location.protocol && location.protocol.startsWith('http')) ? new URL('assets/logo-iaihm.jpg', location.href).href : 'assets/logo-iaihm.jpg';
    return `
      <div class="container" style="max-width:740px;padding:24px 16px;">
        <div class="card" style="border-top:4px solid ${isLunas ? '#15803D' : '#D97706'};">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:8px;background:rgba(11,41,69,0.06);border:1px solid rgba(11,41,69,0.14);margin-bottom:14px;">
            <span style="font-size:12px;font-weight:800;color:var(--navy);">🛡️ TERVERIFIKASI RESMI • DOKUMEN NOTA KAMPUS</span>
            <span style="font-size:11px;color:var(--text-muted);">ID: ${esc(nota.id)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:220px;flex:1 1 220px;">
              <img src="${esc(logoSrc)}" alt="Logo IAIHM" onerror="this.style.display='none'" style="width:52px;height:52px;object-fit:contain;border-radius:8px;flex-shrink:0;background:#fff;" />
              <div style="min-width:0;flex:1;">
                <small style="font-weight:800;letter-spacing:.05em;color:var(--navy);text-transform:uppercase;">${esc(kampus)} • VERIFIKASI NOTA AC</small>
                <h1 style="margin:4px 0;font-size:20px;word-break:break-word;">${esc(nota.nomor)}</h1>
                <div style="font-size:13px;color:var(--text-secondary);">Tanggal: <strong>${esc(nota.tanggal)}</strong> • Vendor: <strong>${esc(nota.vendor || '-')}</strong></div>
              </div>
            </div>
            <span class="pill ${isLunas ? 'pill-ok' : 'pill-warn'}" style="font-size:13px;padding:6px 12px;font-weight:800;">${isLunas ? '✅ SUDAH LUNAS' : '⏳ PROSES PENGAJUAN'}</span>
          </div>
          <div style="padding:12px 14px;border-radius:10px;background:${isLunas ? 'rgba(21,128,61,0.08)' : 'rgba(245,158,11,0.10)'};border:1px solid ${isLunas ? '#86efac' : '#fcd34d'};margin-bottom:14px;font-size:13px;">
            ${isLunas
              ? '<strong>Pembayaran Telah Selesai.</strong> Seluruh tagihan perawatan AC pada nota ini telah berstatus <strong>Lunas</strong>.'
              : '<strong>Dalam Proses Pengajuan / Verifikasi Pembayaran.</strong> Status akan otomatis berubah menjadi <strong>Lunas</strong> setelah pembayaran diselesaikan oleh pihak kampus.'}
          </div>
          <div class="table-wrap">
            <table class="data-table" style="font-size:12.5px;">
              <thead><tr><th>No</th><th>Ruangan &amp; Unit</th><th>Tanggal</th><th>Tindakan</th><th style="text-align:right;">Biaya</th></tr></thead>
              <tbody>
                ${(nota.items || []).map((it, i) => `<tr><td class="tabular">${i + 1}</td><td><strong>${esc(it.roomName)}</strong> (${esc(it.unitLabel)})</td><td class="tabular">${esc(it.tanggal)}</td><td>${esc(it.jenis)} — ${esc(it.tindakan)}</td><td class="tabular" style="text-align:right;"><strong>${rp(it.biaya)}</strong></td></tr>`).join('')}
              </tbody>
              <tfoot>
                <tr><td colspan="4" style="text-align:right;font-weight:800;">TOTAL TAGIHAN</td><td class="tabular" style="text-align:right;font-weight:800;font-size:14px;">${rp(nota.total || 0)}</td></tr>
              </tfoot>
            </table>
          </div>
          ${nota.catatan ? `<div style="margin-top:10px;font-size:12px;color:var(--text-secondary);">Catatan: ${esc(nota.catatan)}</div>` : ''}
          ${nota.vendor_nota_url ? `
            <div style="margin-top:12px;padding:10px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span>📎 <strong>Lampiran Nota Asli Tagihan Vendor</strong></span>
              <a href="${esc(nota.vendor_nota_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs" style="border-color:var(--navy);color:var(--navy);text-decoration:none;">Buka Nota Asli Vendor ↗</a>
            </div>
          ` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid var(--border-light);">
            <small style="color:var(--text-muted);">Diterbitkan oleh: ${esc(nota.created_by || 'Admin Sarpras')}</small>
            <button type="button" class="btn btn-gold btn-xs" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
          </div>
        </div>
      </div>
    `;
  };

  function isAcAssetItem(a) {
    return String(a.kategori || '').toLowerCase() === 'pendingin ruangan' || /\bac\b/i.test(String(a.nama || ''));
  }
  function mapInvKondisiToAc(k) {
    const s = String(k || '');
    if (s === 'Rusak Berat') return 'Rusak';
    if (s === 'Rusak Ringan' || s === 'Rusak Sedang') return 'Kurang Dingin';
    return 'Normal';
  }
  function mapAcKondisiToInv(k) {
    const s = String(k || '');
    if (s === 'Rusak') return 'Rusak Berat';
    if (s === 'Kurang Dingin') return 'Rusak Ringan';
    return 'Baik';
  }

  window.Views.syncAcConditionToInventaris = function (roomIdOrName, unitObj) {
    const keyLow = String(roomIdOrName || '').trim().toLowerCase();
    const r = (Store.data.fasilitas || []).find(f => f.id === roomIdOrName || String(f.nama || '').trim().toLowerCase() === keyLow);
    if (!r) return;
    const roomLow = String(r.nama || '').trim().toLowerCase();
    const units = getAcUnits(r);
    const invUpdates = [];
    Store.mutate(function (s) {
      const inv = s.inventaris || [];
      let targets = [];
      if (unitObj && unitObj.kode_aset) {
        targets = inv.filter(a => String(a.kode_aset || '') === String(unitObj.kode_aset));
      }
      if (!targets.length) {
        targets = inv.filter(a => String(a.lokasi || '').trim().toLowerCase() === roomLow && isAcAssetItem(a));
      }
      targets.forEach(function (a) {
        const linkedUnits = units.filter(u => u.kode_aset ? String(u.kode_aset) === String(a.kode_aset) : true);
        const pool = linkedUnits.length ? linkedUnits : (unitObj ? [unitObj] : []);
        if (!pool.length) return;
        const hasRusak = pool.some(u => u.kondisi === 'Rusak');
        const hasWarn = pool.some(u => u.kondisi === 'Kurang Dingin');
        const newInvKondisi = mapAcKondisiToInv(hasRusak ? 'Rusak' : (hasWarn ? 'Kurang Dingin' : 'Normal'));
        if (a.kondisi !== newInvKondisi) {
          a.kondisi = newInvKondisi;
          invUpdates.push({ kode_aset: a.kode_aset, kondisi: newInvKondisi, lokasi: a.lokasi, penanggung_jawab: a.penanggung_jawab });
        }
      });
    });
    if (API.isLive && Store.token && Store.canAccess('inventaris') && invUpdates.length) {
      invUpdates.forEach(function (upd) {
        API.call('aset.update', upd).catch(function () {});
      });
    }
  };

  window.Views.syncAcFromInventaris = function () {
    const inv = Store.data.inventaris || [];
    const byRoom = {};
    inv.forEach(function (a) {
      if (!isAcAssetItem(a)) return;
      const lok = String(a.lokasi || '').trim().toLowerCase();
      if (!lok) return;
      if (!byRoom[lok]) byRoom[lok] = [];
      byRoom[lok].push(a);
    });
    let addedCount = 0;
    let linkedCount = 0;
    const changedRooms = [];
    Store.mutate(function (s) {
      (s.fasilitas || []).forEach(function (r) {
        if (String(r.jenis || '').toLowerCase() !== 'ruangan' || isAcExcluded(r)) return;
        const assets = byRoom[String(r.nama || '').trim().toLowerCase()] || [];
        if (!assets.length) return;
        const units = getAcUnits(r);
        let changed = false;
        const neededSlots = [];
        assets.forEach(function (a) {
          const q = Math.max(1, Number(a.jumlah || 1));
          for (let i = 0; i < q; i++) neededSlots.push(a);
        });
        neededSlots.forEach(function (a, idx) {
          const byCode = units.find(u => u.kode_aset === a.kode_aset && !u.__matched);
          const unlinked = !byCode ? units.find(u => !u.kode_aset && !u.__matched) : null;
          const target = byCode || unlinked;
          if (target) {
            target.__matched = true;
            if (!target.kode_aset || target.kode_aset !== a.kode_aset || (a.foto_url && target.foto_url !== a.foto_url)) {
              target.kode_aset = a.kode_aset;
              if (a.foto_url) target.foto_url = a.foto_url;
              if (!target.merk && a.nama && a.nama !== 'AC') target.merk = a.nama;
              changed = true;
              linkedCount++;
            }
          } else {
            units.push({
              id: 'AC-' + Date.now().toString().slice(-4) + '-' + (idx + 1),
              label: 'AC ' + (units.length + 1),
              merk: (a.nama && a.nama.toUpperCase() !== 'AC') ? a.nama : '',
              kode_aset: a.kode_aset || '',
              foto_url: a.foto_url || '',
              kondisi: mapInvKondisiToAc(a.kondisi),
              last_cuci: '',
              interval_hari: 75,
              histori: [],
              __matched: true
            });
            changed = true;
            addedCount++;
          }
        });
        units.forEach(u => { delete u.__matched; });
        if (changed) {
          r.ac_units = units;
          changedRooms.push({ id: r.id, ac_units: units });
        }
      });
    });
    App.rerenderActive();
    if (!addedCount && !linkedCount) {
      App.toast('Semua AC dari Inventaris Aset sudah sinkron dengan Pantauan AC.', 'ok');
    } else {
      App.toast('Sinkronisasi selesai: ' + addedCount + ' unit AC baru ditambahkan, ' + linkedCount + ' unit ditautkan dengan foto & kode aset.', 'ok');
    }
    if (API.isLive && Store.token && changedRooms.length) {
      changedRooms.forEach(function (cr) {
        API.call('ac.saveUnits', cr).catch(function () {});
      });
    }
  };

  window.Views.quickWashAcUnit = function (roomId, acId) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const pic = (Store.user && Store.user.nama) || 'Petugas';
    let washedUnit = null;
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      const units = getAcUnits(r);
      const u = units.find(x => String(x.id) === String(acId));
      if (!u) return;
      if (!Array.isArray(u.histori)) u.histori = [];
      u.last_cuci = todayIso;
      u.kondisi = 'Normal';
      u.histori.forEach(h => { if (h.status === 'Dilaporkan' || h.status === 'Diproses') h.status = 'Selesai'; });
      u.histori.unshift({ id: 'ACH-' + Date.now().toString().slice(-6), tanggal: todayIso, jenis: 'Cuci Rutin', tindakan: 'Cuci rutin berkala (75 hari)', teknisi: pic, biaya: 0, pelapor: pic, status: 'Selesai' });
      r.ac_units = units;
      washedUnit = u;
    });
    if (washedUnit) Views.syncAcConditionToInventaris(roomId, washedUnit);
    App.rerenderActive();
    App.toast('Cuci rutin AC dicatat (reset 75 hari berikutnya).', 'ok');
    Views.openRoomAcModal(roomId);
    if (API.isLive && Store.token) {
      API.call('ac.logMaintenance', { id: roomId, ac_id: acId, tanggal: todayIso, jenis: 'Cuci Rutin', tindakan: 'Cuci rutin berkala (75 hari)', teknisi: pic, biaya: 0, kondisi: 'Normal', status: 'Selesai' }).catch(function () {});
    }
  };

  function readAcNotaFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve({ url: '', name: '', mime: '' });
      const isPdf = /\.pdf$/i.test(file.name || '') || file.type === 'application/pdf';
      if (isPdf) {
        if (file.size > 2 * 1024 * 1024) return reject(new Error('File PDF nota maksimal 2 MB.'));
        const rd = new FileReader();
        rd.onload = function () { resolve({ url: String(rd.result || ''), name: file.name || 'nota.pdf', mime: 'application/pdf' }); };
        rd.onerror = function () { reject(new Error('Gagal membaca file PDF nota.')); };
        rd.readAsDataURL(file);
        return;
      }
      const rd = new FileReader();
      rd.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          try {
            const maxDim = 1100;
            const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * scale));
            c.height = Math.max(1, Math.round(img.height * scale));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const out = c.toDataURL('image/jpeg', 0.80);
            resolve({ url: out, name: file.name || 'nota.jpg', mime: 'image/jpeg' });
          } catch (ce) { reject(ce); }
        };
        img.onerror = function () { reject(new Error('File gambar nota tidak dapat dibaca.')); };
        img.src = ev.target.result;
      };
      rd.onerror = function () { reject(new Error('Gagal membaca file nota.')); };
      rd.readAsDataURL(file);
    });
  }

  window.Views.previewAcNota = function (roomId, histId) {
    const r = (Store.data.fasilitas || []).find(f => f.id === roomId);
    if (!r) return;
    let found = null;
    getAcUnits(r).forEach(u => {
      (u.histori || []).forEach(h => { if (String(h.id) === String(histId)) found = Object.assign({ unitLabel: u.label }, h); });
    });
    if (!found || !found.nota_url) return App.toast('Nota tidak ditemukan.', 'warn');
    const urlStr = String(found.nota_url);
    const isPdf = /^data:application\/pdf/i.test(urlStr) || /\.pdf$/i.test(found.nota_name || '');
    const driveMatch = urlStr.match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/);
    const imgSrc = (!isPdf && driveMatch) ? ('https://drive.google.com/thumbnail?id=' + driveMatch[1] + '&sz=w1200') : urlStr;
    const pdfSrc = (isPdf && driveMatch) ? ('https://drive.google.com/file/d/' + driveMatch[1] + '/preview') : urlStr;
    App.openModal('🧾 Bukti Nota Perawatan AC — ' + esc(r.nama), `
      <div style="margin-bottom:10px;font-size:13px;color:var(--text-secondary);">
        <strong>${esc(found.unitLabel || '')}</strong> • ${esc(found.jenis)} (${esc(found.tanggal)}) — ${esc(found.tindakan || '')}
      </div>
      ${isPdf
        ? `<iframe src="${esc(pdfSrc)}" style="width:100%;height:460px;border:1px solid var(--border);border-radius:10px;"></iframe>`
        : `<div style="text-align:center;background:#0F172A;padding:10px;border-radius:10px;"><img src="${esc(imgSrc)}" alt="Nota Perawatan AC" style="max-width:100%;max-height:480px;border-radius:6px;display:inline-block;"/></div>`}
    `, `<a href="${esc(urlStr)}" ${/^data:/i.test(urlStr) ? `download="${esc(found.nota_name || 'nota-ac')}"` : 'target="_blank" rel="noopener"'} class="btn btn-gold btn-sm">⬇️ ${/^data:/i.test(urlStr) ? 'Unduh Nota' : 'Buka di Google Drive'}</a><button type="button" class="btn btn-outline btn-sm" onclick="Views.openRoomAcModal('${esc(roomId)}')">← Kembali</button>`, 'modal-lg');
  };

  window.Views.saveAcMaintenance = async function (e, roomId) {
    e.preventDefault();
    const acId = document.getElementById('acSvcUnitId').value;
    const jenis = document.getElementById('acSvcJenis').value;
    const tgl = document.getElementById('acSvcTgl').value;
    const teknisi = document.getElementById('acSvcTeknisi').value.trim() || ((Store.user && Store.user.nama) || 'Petugas');
    const biaya = Math.max(0, Number(document.getElementById('acSvcBiaya').value || 0));
    const kondisi = document.getElementById('acSvcKondisi').value;
    const tindakan = document.getElementById('acSvcTindakan').value.trim();
    const notaFile = document.getElementById('acSvcNota')?.files?.[0] || null;
    const pic = (Store.user && Store.user.nama) || 'Petugas';

    let notaInfo = { url: '', name: '', mime: '' };
    if (notaFile) {
      try {
        notaInfo = await readAcNotaFile(notaFile);
      } catch (err) {
        return App.toast((err && err.message) || 'Gagal membaca file nota.', 'err');
      }
    }

    const entryId = 'ACH-' + Date.now().toString().slice(-6);
    let savedUnit = null;
    const lunasFlag = biaya > 0 && Boolean(document.getElementById('acSvcLunas')?.checked);
    Store.mutate(function (s) {
      const r = (s.fasilitas || []).find(f => f.id === roomId);
      if (!r) return;
      const units = getAcUnits(r);
      const u = units.find(x => String(x.id) === String(acId));
      if (!u) return;
      if (!Array.isArray(u.histori)) u.histori = [];
      if (jenis === 'Cuci Rutin') u.last_cuci = tgl;
      u.kondisi = kondisi;
      u.histori.forEach(h => { if (h.status === 'Dilaporkan' || h.status === 'Diproses') h.status = 'Selesai'; });
      u.histori.unshift({
        id: entryId,
        tanggal: tgl,
        jenis: jenis,
        tindakan: tindakan,
        teknisi: teknisi,
        biaya: biaya,
        lunas: lunasFlag,
        pelapor: pic,
        status: 'Selesai',
        nota_url: notaInfo.url,
        nota_name: notaInfo.name
      });
      r.ac_units = units;
      savedUnit = u;
    });
    if (savedUnit) Views.syncAcConditionToInventaris(roomId, savedUnit);
    App.rerenderActive();
    App.toast('Perawatan AC berhasil disimpan!', 'ok');
    Views.openRoomAcModal(roomId);
    if (API.isLive && Store.token) {
      API.call('ac.logMaintenance', {
        id: roomId, ac_id: acId, entry_id: entryId, tanggal: tgl, jenis: jenis,
        tindakan: tindakan, teknisi: teknisi, biaya: biaya, lunas: lunasFlag,
        kondisi: kondisi, status: 'Selesai',
        nota_base64: notaInfo.url, nota_name: notaInfo.name, nota_mime: notaInfo.mime
      }).then(function (res) {
        if (res && res.success && res.data && res.data.entry && res.data.entry.nota_url && /^https?:\/\//i.test(res.data.entry.nota_url)) {
          Store.mutate(function (s) {
            const r = (s.fasilitas || []).find(f => f.id === roomId);
            if (!r) return;
            const u = getAcUnits(r).find(x => String(x.id) === String(acId));
            const h = u && (u.histori || []).find(x => String(x.id) === entryId);
            if (h) h.nota_url = res.data.entry.nota_url;
          });
        }
      }).catch(function () {});
    }
  };

  // ---- Status pembayaran biaya (kendaraan & AC) ----
  window.Views.unpaidSummaryHtml = function (hist) {
    const list = (hist || []).filter(h => Number(h.biaya || 0) > 0);
    const unpaid = list.filter(h => !h.lunas);
    if (!list.length) return '';
    const sum = unpaid.reduce((a, h) => a + Number(h.biaya || 0), 0);
    return unpaid.length
      ? `<span style="color:var(--err-text);">• ⏳ Belum dibayar: <strong>${rp(sum)}</strong> (${unpaid.length} tagihan)</span>`
      : `<span style="color:var(--ok-text);">• ✅ Semua biaya sudah lunas</span>`;
  };
  window.Views.payRowHtml = function (kind, fasId, acId, h) {
    const biaya = Number(h.biaya || 0);
    if (biaya <= 0) return '';
    const lunas = Boolean(h.lunas);
    const canToggle = Store.role !== 'Driver' && Store.role !== 'Mahasiswa' && Store.role !== 'Dosen' && Store.role !== 'Tendik';
    const chip = `<span class="pill ${lunas ? 'pill-ok' : 'pill-err'}" style="font-size:10.5px;">${lunas ? '✅ Lunas' : '⏳ Belum dibayar'}</span>`;
    const btn = canToggle
      ? `<button type="button" class="btn ${lunas ? 'btn-outline' : 'btn-gold'} btn-xs" onclick="Views.toggleBiayaLunas('${kind}','${esc(fasId)}','${esc(acId)}','${esc(h.id)}')">${lunas ? 'Batalkan' : '✔ Tandai Lunas'}</button>`
      : '';
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;padding-top:6px;border-top:1px dashed var(--border-light);"><span>💰 <strong>${rp(biaya)}</strong> ${chip}</span>${btn}</div>`;
  };
  window.Views.toggleBiayaLunas = function (kind, fasId, acId, entryId) {
    let newVal = false;
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(x => x.id === fasId);
      if (!f) return;
      if (kind === 'kendaraan') {
        let hist = [];
        try { hist = typeof f.histori_servis === 'string' ? JSON.parse(f.histori_servis || '[]') : (Array.isArray(f.histori_servis) ? f.histori_servis : []); } catch (_) { hist = []; }
        const h = hist.find(x => String(x.id) === String(entryId));
        if (h) { h.lunas = !h.lunas; newVal = h.lunas; }
        f.histori_servis = hist;
      } else {
        const units = getAcUnits(f);
        units.forEach(function (u) {
          (u.histori || []).forEach(function (h) {
            if (String(h.id) === String(entryId)) { h.lunas = !h.lunas; newVal = h.lunas; }
          });
        });
        f.ac_units = units;
      }
    });
    App.rerenderActive();
    App.toast(newVal ? 'Biaya ditandai sudah dibayar.' : 'Status dibayar dibatalkan.', 'ok');
    if (kind === 'kendaraan') Views.openVehicleServiceModal(fasId); else Views.openRoomAcModal(fasId);
    if (API.isLive && Store.token) {
      API.call('biaya.setLunas', { kind: kind, id: fasId, entry_id: entryId, lunas: newVal }).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
    }
  };

  window.Views.exportAcReportPdf = function () {
    const ruangList = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan' && !isAcExcluded(f)));
    if (!ruangList.length) return App.toast('Belum ada ruangan ber-AC.', 'warn');
    const rowsHtml = ruangList.map((r, idx) => {
      const m = getAcRoomStatusMeta(r);
      const unitTxt = m.units.length ? m.units.map(u => `${esc(u.label)}${u.merk ? ' (' + esc(u.merk) + ')' : ''}: <b>${esc(u.kondisi || 'Normal')}</b> [Cuci: ${esc(u.last_cuci || '-')}]`).join('<br/>') : '<i style="color:#64748b;">Belum divalidasi</i>';
      const stLabel = m.statusLevel === 'issue' ? 'Ada Kendala' : (m.statusLevel === 'wash' ? 'Waktunya Cuci' : 'Aman / Normal');
      return `<tr><td style="text-align:center;">${idx + 1}</td><td><b>${esc(r.nama)}</b><br/><small>${esc(r.lokasi || '-')}</small></td><td>${unitTxt}</td><td style="text-align:center;">${stLabel}</td><td style="text-align:right;">${rp(m.totalBiaya)}</td></tr>`;
    }).join('');
    const docCode = 'AC-' + new Date().toISOString().slice(0, 10);
    const verifyBase = location.origin !== 'null' ? (location.origin + location.pathname) : '';
    const qrUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(docCode) + '&view=full';
    const qrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(qrUrl, 48, '#0B2945') : '';
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return App.toast('Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan PDF.', 'warn');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Laporan Kondisi &amp; Perawatan AC — SIM-HUMAS</title><style>@page{size:A4 portrait;margin:0;}html,body{margin:0;padding:0;background:#fff;font-family:Segoe UI,Arial,sans-serif;color:#0f172a;font-size:12px;}.print-shell{width:100%;border-collapse:collapse;}.print-shell thead td{height:10mm;padding:0;border:none;}.print-shell tfoot td{height:${qrSvg ? '20mm' : '10mm'};padding:0;border:none;}.print-shell tbody td.print-body{padding:0 13mm;border:none;vertical-align:top;}.print-fixed-qr{position:fixed;bottom:5mm;left:13mm;z-index:99;display:none;align-items:center;gap:6px;background:#fff;}.print-fixed-qr span{font-size:8.5px;color:#475569;line-height:1.25;}@media print{.print-fixed-qr{display:${qrSvg ? 'flex' : 'none'};}th{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}h2{margin:0 0 4px;}table.data{width:100%;border-collapse:collapse;margin-top:14px;}table.data th,table.data td{border:1px solid #cbd5e1;padding:6px 8px;vertical-align:top;}table.data th{background:#0B2945;color:#fff;text-align:left;}</style></head><body>${qrSvg ? `<div class="print-fixed-qr">${qrSvg}<span><strong style="color:#0B2945;display:block;">${esc(docCode)}</strong>Scan QR untuk salinan digital</span></div>` : ''}<table class="print-shell"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td class="print-body"><h2>LAPORAN KONDISI &amp; PERAWATAN AC RUANGAN</h2><div>SIM-HUMAS • Dicetak pada ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} • Interval Cuci Rutin: 75 Hari (2,5 Bulan)</div><table class="data"><thead><tr><th style="width:36px;">No</th><th>Ruangan</th><th>Unit AC, Kondisi &amp; Cuci Terakhir</th><th style="width:105px;">Status</th><th style="width:110px;text-align:right;">Total Biaya</th></tr></thead><tbody>${rowsHtml}</tbody></table></td></tr></tbody></table><script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script></body></html>`);
    win.document.close();
  };

  window.Views.syncFasilitasModalFields = function (prefix, currentLokasi) {
    const jEl = document.getElementById(prefix + 'Jenis');
    const lntWrap = document.getElementById(prefix + 'LantaiWrap');
    const lntEl = document.getElementById(prefix + 'Lantai');
    const gdgSlot = document.getElementById(prefix + 'GedungSlot');
    const gdgLbl = document.getElementById(prefix + 'GedungLbl');
    const vehExtra = document.getElementById(prefix + 'VehExtra');
    if (!jEl || !gdgSlot) return;
    const isKendaraan = jEl.value === 'Kendaraan';
    const isPeralatan = jEl.value === 'Peralatan';
    if (vehExtra) vehExtra.style.display = isKendaraan ? '' : 'none';
    if (lntWrap) lntWrap.style.display = (isPeralatan || isKendaraan) ? 'none' : '';
    if (lntEl) lntEl.required = !(isPeralatan || isKendaraan);
    if (gdgLbl) gdgLbl.textContent = isKendaraan ? 'Plat Nomor / Pool *' : (isPeralatan ? 'Lokasi / Ruangan Penempatan *' : 'Gedung *');
    const curEl = document.getElementById(prefix + 'Gedung');
    const curVal = currentLokasi !== undefined ? currentLokasi : (curEl ? curEl.value : '');
    if (isPeralatan) {
      const opts = getAvailableLokasiOptions(curVal);
      gdgSlot.innerHTML = `<select class="select" id="${prefix}Gedung" required>${opts.map(o => `<option value="${esc(o)}" ${o === curVal ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    } else if (isKendaraan) {
      const val = curVal || 'Pool Kampus';
      gdgSlot.innerHTML = `<input class="input" id="${prefix}Gedung" required value="${esc(val)}" placeholder="Contoh: N 1234 AB / Pool Kampus"/>`;
    } else {
      const val = curVal || 'Gedung Utama';
      gdgSlot.innerHTML = `<input class="input" id="${prefix}Gedung" list="fasGedungList" required value="${esc(val)}" placeholder="Gedung Utama"/><datalist id="fasGedungList"><option value="Gedung Utama"/><option value="Gedung Rektorat"/><option value="Gedung Kuliah A"/><option value="Gedung Kuliah B"/><option value="Pusat Mahasiswa"/></datalist>`;
    }
  };

  window.Views.openAddFasilitasModal = function (defaultJenis) {
    const j = defaultJenis || 'Ruangan';
    App.openModal('Tambah Ruangan / Fasilitas Baru', `
      <form id="frmFas" onsubmit="Views.saveNewFasilitas(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="fasJenis" required onchange="Views.syncFasilitasModalFields('fas')"><option value="Ruangan" ${j === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${j === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option><option value="Kendaraan" ${j === 'Kendaraan' ? 'selected' : ''}>Kendaraan Operasional</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="fasStatus"><option value="Tersedia">Tersedia</option><option value="Pemeliharaan">Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas / Kendaraan * <small style="color:var(--text-muted);font-weight:400;">(Otomatis HURUF BESAR)</small></label><input class="input" id="fasNama" required placeholder="Contoh: RUANG KELAS 102 / MOBIL AVANZA KAMPUS" style="text-transform:uppercase;"/></div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label" id="fasGedungLbl">Gedung *</label><div id="fasGedungSlot"></div></div>
          <div class="form-group" id="fasLantaiWrap"><label class="form-label">Lantai *</label><select class="select" id="fasLantai" required><option value="Lantai 1">Lantai 1</option><option value="Lantai 2">Lantai 2</option><option value="Lantai 3">Lantai 3</option><option value="Halaman / Luar Gedung">Halaman / Luar Gedung</option></select></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit <small style="color:var(--text-muted);font-weight:400;">(Opsional)</small></label><input type="number" class="input" id="fasKap" placeholder="Opsional (mis: 30)" min="0"/></div>
        </div>
        <div id="fasVehExtra" style="display:none;border-top:1px solid var(--border-light);padding-top:12px;margin-top:8px;">
          <div style="font-size:12px;font-weight:700;color:var(--navy);margin-bottom:8px;">🔧 Pantauan Kilometer &amp; Pajak Kendaraan (Opsional)</div>
          <div class="grid grid-3">
            <div class="form-group"><label class="form-label">KM Terkini</label><input type="number" min="0" class="input" id="fasKmNow" placeholder="0"/></div>
            <div class="form-group"><label class="form-label">KM Servis Terakhir</label><input type="number" min="0" class="input" id="fasKmLast" placeholder="0"/></div>
            <div class="form-group"><label class="form-label">Interval Servis (KM)</label><input type="number" min="500" class="input" id="fasKmInt" value="5000"/></div>
          </div>
          <div class="grid grid-2">
            <div class="form-group"><label class="form-label">Jatuh Tempo Pajak Tahunan (STNK)</label><input type="date" class="input" id="fasPajak1"/></div>
            <div class="form-group"><label class="form-label">Jatuh Tempo Pajak 5 Tahunan</label><input type="date" class="input" id="fasPajak5"/></div>
          </div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmFas').requestSubmit()">Simpan</button>`);
    Views.syncFasilitasModalFields('fas', j === 'Ruangan' ? 'Gedung Utama' : (j === 'Kendaraan' ? 'Pool Kampus' : ''));
  };

  window.Views.saveNewFasilitas = function (e) {
    e.preventDefault();
    const jenis = document.getElementById('fasJenis').value;
    const gdg = document.getElementById('fasGedung').value.trim();
    const lnt = jenis === 'Ruangan' ? document.getElementById('fasLantai').value : '';
    const rawKap = String(document.getElementById('fasKap').value || '').trim();
    const kapVal = rawKap === '' ? 0 : Math.max(0, Number(rawKap) || 0);
    const item = {
      id: 'FAS-' + Date.now().toString().slice(-5),
      nama: document.getElementById('fasNama').value.trim().toUpperCase(),
      jenis: jenis,
      lokasi: [gdg, lnt].filter(Boolean).join(' • '),
      kode_ruang: jenis === 'Ruangan' ? Views.autoGenerateRoomCode(document.getElementById('fasNama').value.trim()) : '',
      kapasitas: kapVal,
      jumlah_unit: kapVal,
      layak_pakai: kapVal,
      status: document.getElementById('fasStatus').value,
      jeda_menit: 30,
      km_sekarang: jenis === 'Kendaraan' ? Number(document.getElementById('fasKmNow')?.value || 0) : 0,
      km_servis_terakhir: jenis === 'Kendaraan' ? Number(document.getElementById('fasKmLast')?.value || document.getElementById('fasKmNow')?.value || 0) : 0,
      interval_servis_km: jenis === 'Kendaraan' ? Math.max(500, Number(document.getElementById('fasKmInt')?.value || 5000)) : 5000,
      pajak_tahunan_jt: jenis === 'Kendaraan' ? (document.getElementById('fasPajak1')?.value || '') : '',
      pajak_5th_jt: jenis === 'Kendaraan' ? (document.getElementById('fasPajak5')?.value || '') : '',
      histori_servis: []
    };
    Store.mutate(function (s) { s.fasilitas.push(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Berhasil menambahkan "' + item.nama + '".', 'ok');
    if (API.isLive) {
      API.call('fasilitas.create', item).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.openEditFasilitasModal = function (id) {
    const f = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    if (!f) return;
    const rawLok = String(f.lokasi || '');
    const lntMatch = rawLok.match(/(?:lantai|lt\.?)\s*([123])/i);
    const curLnt = lntMatch ? ('Lantai ' + lntMatch[1]) : (/halaman|luar/i.test(rawLok) ? 'Halaman / Luar Gedung' : 'Lantai 1');
    const curGdg = f.jenis === 'Ruangan'
      ? (rawLok.replace(/\s*[•\-]?\s*(?:lantai|lt\.?)\s*[123]/i, '').replace(/\s*[•\-]?\s*Halaman \/ Luar Gedung/i, '').trim() || 'Gedung Utama')
      : rawLok.trim();
    App.openModal('Edit Ruangan / Fasilitas — ' + f.nama, `
      <form id="frmEditFas" onsubmit="Views.saveEditedFasilitas(event, '${esc(f.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="edFasJenis" required onchange="Views.syncFasilitasModalFields('edFas')"><option value="Ruangan" ${f.jenis === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${f.jenis === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option><option value="Kendaraan" ${f.jenis === 'Kendaraan' ? 'selected' : ''}>Kendaraan Operasional</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="edFasStatus"><option value="Tersedia" ${f.status === 'Tersedia' || f.status === 'Aktif' ? 'selected' : ''}>Tersedia</option><option value="Pemeliharaan" ${f.status === 'Pemeliharaan' ? 'selected' : ''}>Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas * <small style="color:var(--text-muted);font-weight:400;">(Otomatis HURUF BESAR)</small></label><input class="input" id="edFasNama" required value="${esc(String(f.nama || '').toUpperCase())}" style="text-transform:uppercase;"/></div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label" id="edFasGedungLbl">Gedung *</label><div id="edFasGedungSlot"></div></div>
          <div class="form-group" id="edFasLantaiWrap"><label class="form-label">Lantai *</label><select class="select" id="edFasLantai" required>${['Lantai 1', 'Lantai 2', 'Lantai 3', 'Halaman / Luar Gedung'].map(l => `<option value="${l}" ${curLnt === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit <small style="color:var(--text-muted);font-weight:400;">(Opsional)</small></label><input type="number" class="input" id="edFasKap" placeholder="Opsional" value="${(f.kapasitas || f.jumlah_unit) ? Number(f.kapasitas || f.jumlah_unit) : ''}" min="0"/></div>
        </div>
        <div id="edFasVehExtra" style="display:none;border-top:1px solid var(--border-light);padding-top:12px;margin-top:8px;">
          <div style="font-size:12px;font-weight:700;color:var(--navy);margin-bottom:8px;">🔧 Pantauan Kilometer &amp; Pajak Kendaraan</div>
          <div class="grid grid-3">
            <div class="form-group"><label class="form-label">KM Terkini</label><input type="number" min="0" class="input" id="edFasKmNow" value="${Number(f.km_sekarang || 0) || ''}" placeholder="0"/></div>
            <div class="form-group"><label class="form-label">KM Servis Terakhir</label><input type="number" min="0" class="input" id="edFasKmLast" value="${Number(f.km_servis_terakhir || 0) || ''}" placeholder="0"/></div>
            <div class="form-group"><label class="form-label">Interval Servis (KM)</label><input type="number" min="500" class="input" id="edFasKmInt" value="${Number(f.interval_servis_km || 5000)}"/></div>
          </div>
          <div class="grid grid-2">
            <div class="form-group"><label class="form-label">Jatuh Tempo Pajak Tahunan (STNK)</label><input type="date" class="input" id="edFasPajak1" value="${esc(String(f.pajak_tahunan_jt || '').slice(0, 10))}"/></div>
            <div class="form-group"><label class="form-label">Jatuh Tempo Pajak 5 Tahunan</label><input type="date" class="input" id="edFasPajak5" value="${esc(String(f.pajak_5th_jt || '').slice(0, 10))}"/></div>
          </div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditFas').requestSubmit()">Simpan Perubahan</button>`);
    Views.syncFasilitasModalFields('edFas', curGdg);
  };

  window.Views.saveEditedFasilitas = function (e, id) {
    e.preventDefault();
    const oldItem = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const oldNama = oldItem ? oldItem.nama : '';
    const jenis = document.getElementById('edFasJenis').value;
    const rawEdKap = String(document.getElementById('edFasKap').value || '').trim();
    const kap = rawEdKap === '' ? 0 : Math.max(0, Number(rawEdKap) || 0);
    const gdg = document.getElementById('edFasGedung').value.trim();
    const lnt = jenis === 'Ruangan' ? document.getElementById('edFasLantai').value : '';
    const patch = {
      id: id,
      nama: document.getElementById('edFasNama').value.trim().toUpperCase(),
      jenis: jenis,
      lokasi: [gdg, lnt].filter(Boolean).join(' • '),
      kode_ruang: jenis === 'Ruangan' ? Views.autoGenerateRoomCode(document.getElementById('fasNama').value.trim()) : '',
      kapasitas: kap,
      jumlah_unit: kap,
      status: document.getElementById('edFasStatus').value,
      km_sekarang: jenis === 'Kendaraan' ? Number(document.getElementById('edFasKmNow')?.value || 0) : (oldItem ? oldItem.km_sekarang : 0),
      km_servis_terakhir: jenis === 'Kendaraan' ? Number(document.getElementById('edFasKmLast')?.value || 0) : (oldItem ? oldItem.km_servis_terakhir : 0),
      interval_servis_km: jenis === 'Kendaraan' ? Math.max(500, Number(document.getElementById('edFasKmInt')?.value || 5000)) : 5000,
      pajak_tahunan_jt: jenis === 'Kendaraan' ? (document.getElementById('edFasPajak1')?.value || '') : '',
      pajak_5th_jt: jenis === 'Kendaraan' ? (document.getElementById('edFasPajak5')?.value || '') : ''
    };
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(function (x) { return x.id === id; });
      if (f) Object.assign(f, patch);
      if (oldNama && patch.nama && oldNama.toLowerCase() !== patch.nama.toLowerCase()) {
        (s.inventaris || []).forEach(function (a) {
          if (String(a.lokasi || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            a.lokasi = patch.nama;
          }
        });
        (s.booking || []).forEach(function (b) {
          if (String(b.fasilitas || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            b.fasilitas = patch.nama;
          }
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Perubahan "' + patch.nama + '" disimpan & disinkronkan ke daftar aset.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.update', Object.assign({}, patch, { old_nama: oldNama })).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.openVehicleKmModal = function (fasId) {
    const kendList = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Kendaraan'));
    if (!kendList.length) return App.toast('Belum ada kendaraan terdaftar.', 'warn');
    const cur = (fasId && kendList.find(k => k.id === fasId)) || kendList[0];
    const vm = getVehicleStatusMeta(cur);
    App.openModal('Update Kilometer Kendaraan', `
      <form id="frmVehKm" onsubmit="Views.saveVehicleKm(event)">
        <div class="form-group">
          <label class="form-label">Kendaraan *</label>
          <select class="select" id="vkId" onchange="var opt=this.options[this.selectedIndex];document.getElementById('vkKm').value=opt.getAttribute('data-km')||'';document.getElementById('vkTargetHint').textContent='Target servis berikutnya: '+(opt.getAttribute('data-next')||'5.000')+' km';">
            ${kendList.map(k => {
              const m = getVehicleStatusMeta(k);
              return `<option value="${esc(k.id)}" data-km="${m.kmNow || ''}" data-next="${m.nextServisKm.toLocaleString('id-ID')}" ${k.id === cur.id ? 'selected' : ''}>🚗 ${esc(k.nama)} (${m.kmNow.toLocaleString('id-ID')} km)</option>`;
            }).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Odometer / KM Terkini *</label>
          <input type="number" min="0" class="input" id="vkKm" value="${vm.kmNow || ''}" required placeholder="Contoh: 14500"/>
          <small id="vkTargetHint" style="display:block;color:var(--text-muted);margin-top:4px;">Target servis berikutnya: ${vm.nextServisKm.toLocaleString('id-ID')} km</small>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmVehKm').requestSubmit()">Simpan KM</button>`);
  };

  window.Views.saveVehicleKm = function (e) {
    e.preventDefault();
    const id = document.getElementById('vkId').value;
    const km = Math.max(0, Number(document.getElementById('vkKm').value || 0));
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(x => x.id === id);
      if (f) f.km_sekarang = km;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Odometer kendaraan diperbarui ke ' + km.toLocaleString('id-ID') + ' km.', 'ok');
    if (Store.token) {
      API.call('kendaraan.updateKm', { id: id, km_sekarang: km }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.openVehicleServiceModal = function (fasId, defaultJenis) {
    const kendList = Store.sortRoomList((Store.data.fasilitas || []).filter(f => f.jenis === 'Kendaraan'));
    if (!kendList.length) return App.toast('Belum ada kendaraan terdaftar.', 'warn');
    const cur = (fasId && kendList.find(k => k.id === fasId)) || kendList[0];
    const vm = getVehicleStatusMeta(cur);
    const isDriver = Store.role === 'Driver';
    const defJ = defaultJenis || (isDriver ? 'Perbaikan' : 'Servis Rutin');
    const todayIso = new Date().toISOString().slice(0, 10);
    App.openModal('Servis, Pajak & Histori — ' + cur.nama, `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);font-size:12.5px;">
        <span>📏 KM: <strong>${vm.kmNow.toLocaleString('id-ID')}</strong> / ${vm.nextServisKm.toLocaleString('id-ID')} km</span>
        <span>• 📄 Pajak Tahunan: <strong>${esc(vm.p1 || 'Belum diisi')}</strong></span>
        <span>• 🪪 Pajak 5 Thn: <strong>${esc(vm.p5 || 'Belum diisi')}</strong></span>
        <span>• 💰 Total Biaya: <strong>${rp(vm.totalBiaya)}</strong></span>
        ${Views.unpaidSummaryHtml(vm.hist)}
      </div>
      <form id="frmVehSvc" onsubmit="Views.saveVehicleService(event)">
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Kendaraan *</label>
            <select class="select" id="vsId" onchange="Views.openVehicleServiceModal(this.value, document.getElementById('vsJenis').value)">
              ${kendList.map(k => `<option value="${esc(k.id)}" ${k.id === cur.id ? 'selected' : ''}>🚗 ${esc(k.nama)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Kategori *</label>
            <select class="select" id="vsJenis" onchange="var t=document.getElementById('vsTaxNextWrap');if(t)t.style.display=/Pajak/.test(this.value)?'':'none';">
              <option value="Perbaikan" ${defJ === 'Perbaikan' ? 'selected' : ''}>🔧 Perbaikan / Lapor Kendala</option>
              <option value="Servis Rutin" ${defJ === 'Servis Rutin' ? 'selected' : ''}>🛢️ Servis Rutin KM</option>
              ${!isDriver ? `<option value="Pajak Tahunan" ${defJ === 'Pajak Tahunan' ? 'selected' : ''}>📄 Pembaruan Pajak Tahunan</option>` : ''}
              ${!isDriver ? `<option value="Pajak 5 Tahunan" ${defJ === 'Pajak 5 Tahunan' ? 'selected' : ''}>🪪 Pembaruan Pajak 5 Tahunan</option>` : ''}
            </select>
          </div>
        </div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Tanggal *</label><input type="date" class="input" id="vsTgl" value="${todayIso}" required/></div>
          <div class="form-group"><label class="form-label">Odometer (KM)</label><input type="number" min="0" class="input" id="vsKm" value="${vm.kmNow || ''}" placeholder="0"/></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="vsStatus">${isDriver ? '<option value="Dilaporkan">Dilaporkan (Lapor Kendala)</option><option value="Dijadwalkan">Dijadwalkan ke Bengkel</option>' : '<option value="Selesai">Selesai Dieksekusi</option><option value="Dijadwalkan">Dijadwalkan (Masuk Bengkel)</option><option value="Dilaporkan">Dilaporkan</option>'}</select></div>
        </div>
        <div class="form-group"><label class="form-label">Rincian Pekerjaan / Keluhan *</label><input class="input" id="vsJudul" required placeholder="Contoh: Ganti oli mesin &amp; filter / Rem bunyi / Perpanjang STNK"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Bengkel / Tempat <small style="color:var(--text-muted);font-weight:400;">(Opsional)</small></label><input class="input" id="vsBengkel" placeholder="Contoh: Auto2000 / Samsat"/></div>
          <div class="form-group"><label class="form-label">Biaya (Rp) <small style="color:var(--text-muted);font-weight:400;">(Opsional)</small></label><input type="number" min="0" class="input" id="vsBiaya" placeholder="0"/>
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;margin-top:6px;cursor:pointer;"><input type="checkbox" id="vsLunas"/> <span>💳 Sudah dibayar lunas</span></label></div>
        </div>
        <div class="form-group" id="vsTaxNextWrap" style="display:${/Pajak/.test(defJ) ? '' : 'none'};">
          <label class="form-label">Tanggal Jatuh Tempo Pajak Berikutnya</label>
          <input type="date" class="input" id="vsTaxNext"/>
        </div>
        <div class="form-group">
          <label class="form-label">Foto Nota / Kwitansi <small style="color:var(--text-muted);font-weight:400;">(Opsional — Kamera)</small></label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <input type="file" id="vsNotaCam" accept="image/*" capture="environment" style="display:none;" onchange="Views.onVehNotaCamSelect(this)"/>
            <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('vsNotaCam').click()">📷 Foto Nota (Kamera)</button>
            <span id="vsNotaCamPreview" style="font-size:12px;color:var(--text-muted);">Belum ada foto nota</span>
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:10px;cursor:pointer;">
          <input type="checkbox" id="vsBlokir" checked/>
          <span>Masukkan ke Kalender Internal (Admin, Staf, Driver) pada tanggal di atas (tidak tampil di web publik)</span>
        </label>
        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-gold btn-sm">Simpan ke Histori Perawatan</button>
        </div>
      </form>
      <div style="border-top:1px solid var(--border-light);margin-top:14px;padding-top:12px;">
        <strong style="font-size:13px;display:block;margin-bottom:8px;">📜 Histori Perawatan &amp; Perbaikan (${vm.hist.length})</strong>
        <div data-lenis-prevent style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
          ${vm.hist.length ? vm.hist.map(h => `
            <div style="padding:9px 11px;border-radius:9px;border:1px solid var(--border-light);background:var(--bg-subtle);font-size:12.5px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;">
                <strong style="flex:1 1 200px;min-width:0;">${esc(h.jenis)} — ${esc(h.judul)}</strong>
                <span class="pill ${h.status === 'Selesai' ? 'pill-ok' : 'pill-warn'}" style="font-size:10.5px;">${esc(h.status)}</span>
              </div>
              <small style="display:block;color:var(--text-muted);margin-top:2px;">📅 ${esc(h.tanggal)} • 📏 ${Number(h.km || 0).toLocaleString('id-ID')} km${h.bengkel && h.bengkel !== '-' ? ' • 🏪 ' + esc(h.bengkel) : ''} • 👤 ${esc(h.pelapor || '-')}</small>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;">
                <input type="file" id="vsNotaItem-${esc(h.id)}" accept="image/*" capture="environment" style="display:none;" onchange="Views.attachVehHistNota(this, '${esc(cur.id)}', '${esc(h.id)}')"/>
                ${h.nota_url ? `
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.previewVehNota('${esc(h.nota_url)}', '${esc(h.judul)}')">🧾 Lihat Nota</button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('vsNotaItem-${esc(h.id)}').click()">📷 Ganti Nota</button>
                ` : `
                  <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('vsNotaItem-${esc(h.id)}').click()">📷 Upload Nota (Kamera)</button>
                `}
              </div>
              ${Views.payRowHtml('kendaraan', cur.id, '', h)}
            </div>
          `).join('') : '<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:12.5px;">Belum ada histori servis atau perbaikan.</div>'}
        </div>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`, 'modal-lg');
  };

  let _pendingVehNota = null;
  function compressVehNotaFile(file) {
    return new Promise(function (resolve) {
      const reader = new FileReader();
      reader.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          const maxW = 1200;
          const scale = img.width > maxW ? (maxW / img.width) : 1;
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const dataUrl = c.toDataURL('image/jpeg', 0.78);
          resolve({ name: (file.name || 'nota.jpg').replace(/\.[^.]+$/, '') + '.jpg', mimeType: 'image/jpeg', base64: dataUrl.split(',')[1] || '', previewUrl: dataUrl });
        };
        img.onerror = function () {
          const dataUrl = String(ev.target.result || '');
          resolve({ name: file.name || 'nota.jpg', mimeType: file.type || 'image/jpeg', base64: dataUrl.split(',')[1] || '', previewUrl: dataUrl });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.Views.onVehNotaCamSelect = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    _pendingVehNota = await compressVehNotaFile(f);
    const lbl = document.getElementById('vsNotaCamPreview');
    if (lbl && _pendingVehNota) {
      lbl.innerHTML = `<img src="${esc(_pendingVehNota.previewUrl)}" alt="Nota" style="width:42px;height:42px;object-fit:cover;border-radius:6px;vertical-align:middle;border:1px solid var(--border-light);"/> <strong style="color:var(--ok-text,#15803D);">Siap diunggah</strong>`;
    }
  };

  window.Views.previewVehNota = function (url, title) {
    App.openModal('Foto Nota — ' + (title || 'Servis Kendaraan'), `
      <div style="text-align:center;background:#0f172a;border-radius:10px;padding:10px;">
        <img src="${esc(url)}" alt="Nota" style="max-width:100%;max-height:70vh;border-radius:8px;object-fit:contain;display:block;margin:0 auto;"/>
      </div>
    `, `<a href="${esc(url)}" target="_blank" rel="noopener" class="btn btn-gold btn-sm" style="text-decoration:none;">Buka Penuh ↗</a><button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`, 'modal-lg');
  };

  window.Views.attachVehHistNota = async function (inp, fasId, entryId) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const comp = await compressVehNotaFile(f);
    let updatedHist = null;
    Store.mutate(function (s) {
      const fac = (s.fasilitas || []).find(x => x.id === fasId);
      if (!fac) return;
      let hist = [];
      try { hist = typeof fac.histori_servis === 'string' ? JSON.parse(fac.histori_servis || '[]') : (Array.isArray(fac.histori_servis) ? fac.histori_servis : []); } catch (_) { hist = []; }
      const hit = hist.find(h => String(h.id) === String(entryId));
      if (hit) hit.nota_url = comp.previewUrl;
      fac.histori_servis = hist;
      updatedHist = hist;
    });
    App.toast('Mengunggah foto nota ke Drive...', 'ok');
    Views.openVehicleServiceModal(fasId);
    if (Store.token && updatedHist) {
      API.call('kendaraan.attachNota', {
        id: fasId,
        entry_id: entryId,
        fileBase64: comp.base64,
        fileName: 'nota-' + fasId + '-' + entryId + '.jpg',
        fileMime: comp.mimeType
      }).then(function (res) {
        if (res && res.success && res.data && res.data.nota_url) {
          Store.mutate(function (s) {
            const fac = (s.fasilitas || []).find(x => x.id === fasId);
            if (!fac) return;
            const hist = Array.isArray(fac.histori_servis) ? fac.histori_servis : [];
            const hit = hist.find(h => String(h.id) === String(entryId));
            if (hit) hit.nota_url = res.data.nota_url;
          });
          Views.openVehicleServiceModal(fasId);
          App.toast('Foto nota tersimpan di Drive!', 'ok');
        }
      }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.saveVehicleService = function (e) {
    e.preventDefault();
    const id = document.getElementById('vsId').value;
    const jenis = document.getElementById('vsJenis').value;
    const tgl = document.getElementById('vsTgl').value;
    const km = Math.max(0, Number(document.getElementById('vsKm').value || 0));
    const status = document.getElementById('vsStatus').value;
    const judul = document.getElementById('vsJudul').value.trim();
    const bengkel = document.getElementById('vsBengkel').value.trim() || '-';
    const biaya = Math.max(0, Number(document.getElementById('vsBiaya').value || 0));
    const taxNext = document.getElementById('vsTaxNext')?.value || '';
    const blokir = Boolean(document.getElementById('vsBlokir')?.checked);
    const pelapor = (Store.user && Store.user.nama) || 'Petugas';
    const pendingNota = _pendingVehNota;
    _pendingVehNota = null;
    const entry = {
      id: 'SRV-' + Date.now().toString().slice(-6),
      tanggal: tgl,
      jenis: jenis,
      km: km,
      judul: judul,
      bengkel: bengkel,
      biaya: biaya,
      lunas: biaya > 0 && Boolean(document.getElementById('vsLunas')?.checked),
      pelapor: pelapor,
      status: status,
      nota_url: pendingNota ? pendingNota.previewUrl : ''
    };
    let fasNama = '';
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(x => x.id === id);
      if (f) {
        fasNama = f.nama;
        let hist = [];
        try { hist = typeof f.histori_servis === 'string' ? JSON.parse(f.histori_servis || '[]') : (Array.isArray(f.histori_servis) ? f.histori_servis : []); } catch (_) { hist = []; }
        hist.unshift(entry);
        f.histori_servis = hist;
        if (km > Number(f.km_sekarang || 0)) f.km_sekarang = km;
        if (jenis === 'Servis Rutin' && status === 'Selesai' && km > 0) f.km_servis_terakhir = km;
        if (jenis === 'Pajak Tahunan' && taxNext) f.pajak_tahunan_jt = taxNext;
        if (jenis === 'Pajak 5 Tahunan' && taxNext) f.pajak_5th_jt = taxNext;
      }
      if (blokir && tgl && fasNama) {
        s.booking.push({
          id: 'BKG-M-' + Date.now().toString().slice(-5),
          no_agenda: 'AG-M' + Date.now().toString().slice(-4),
          fasilitas: fasNama,
          jenis_booking: 'Perawatan Kendaraan',
          tanggal: tgl,
          slot_jam: '07:00 - 17:00',
          pemohon: pelapor,
          unit: 'Perawatan Kendaraan',
          keperluan: '[' + jenis + '] ' + judul,
          status: 'Pemeliharaan'
        });
      }
    });
    App.rerenderActive();
    App.toast('Riwayat perawatan ' + fasNama + ' berhasil disimpan!', 'ok');
    Views.openVehicleServiceModal(id, jenis);
    if (Store.token) {
      API.call('kendaraan.logService', {
        id: id,
        entry_id: entry.id,
        tanggal: tgl,
        jenis: jenis,
        km: km,
        judul: judul,
        bengkel: bengkel,
        biaya: biaya,
        lunas: entry.lunas,
        pelapor: pelapor,
        status: status,
        pajak_berikutnya: taxNext,
        blokir_kalender: blokir,
        fileBase64: pendingNota ? pendingNota.base64 : '',
        fileName: pendingNota ? ('nota-' + id + '-' + entry.id + '.jpg') : '',
        fileMime: pendingNota ? pendingNota.mimeType : ''
      }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.cleanupOrphanAssets = function () {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus aset.', 'err');
    const activeRoomSet = {};
    (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan').forEach(r => { activeRoomSet[String(r.nama || '').trim().toLowerCase()] = true; });
    const orphans = (Store.data.inventaris || []).filter(a => { const lk = String(a.lokasi || '').trim().toLowerCase(); return lk && !activeRoomSet[lk]; });
    if (!orphans.length) return App.toast('Semua aset sudah sinkron dengan daftar ruangan aktif.', 'ok');
    if (!confirm('Hapus permanen ' + orphans.length + ' aset yang berada di ruangan yang sudah dihapus?')) return;
    Store.mutate(function (s) {
      s.inventaris = (s.inventaris || []).filter(a => { const lk = String(a.lokasi || '').trim().toLowerCase(); return !lk || activeRoomSet[lk]; });
    });
    App.rerenderActive();
    App.toast(orphans.length + ' aset dari ruangan terhapus telah disinkronkan & dihapus.', 'ok');
    if (API.isLive) {
      API.call('aset.cleanupOrphans', {}).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.deleteFasilitas = function (id) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus fasilitas.', 'err');
    const target = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const isRuang = target && target.jenis === 'Ruangan' && target.nama;
    const roomLow = isRuang ? String(target.nama).trim().toLowerCase() : '';
    const asetCount = isRuang ? (Store.data.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === roomLow).length : 0;
    const msg = isRuang && asetCount
      ? 'Hapus permanen ruangan "' + target.nama + '" beserta seluruh ' + asetCount + ' aset di dalamnya?'
      : 'Hapus ruangan / fasilitas ini secara permanen?';
    if (!confirm(msg)) return;
    Store.mutate(function (s) {
      s.fasilitas = (s.fasilitas || []).filter(function (x) { return x.id !== id; });
      if (isRuang) {
        s.inventaris = (s.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() !== roomLow);
        s.booking = (s.booking || []).filter(b => String(b.fasilitas || '').trim().toLowerCase() !== roomLow);
      }
    });
    App.rerenderActive();
    App.toast('Ruangan / fasilitas dihapus' + (asetCount ? ' beserta ' + asetCount + ' aset terkait.' : '.'), 'ok');
    if (API.isLive) {
      API.call('fasilitas.delete', { id: id }).catch(function () {});
    }
  };

  window.Views.setStaffBlockMode = function (m) { _staffBlockMode = m; App.rerenderActive(); };
  function persistFasilitasFull(f) {
    if (!f || !API.isLive) return;
    API.call('fasilitas.update', {
      id: f.id,
      nama: f.nama,
      jenis: f.jenis,
      kapasitas: f.kapasitas,
      jumlah_unit: f.jumlah_unit,
      layak_pakai: f.layak_pakai,
      unit_pemeliharaan: f.unit_pemeliharaan || 0,
      lokasi: f.lokasi,
      status: f.status
    }).catch(function () {});
  }

  window.Views.toggleAlatStatus = function (id) {
    let updated = null;
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(x => x.id === id);
      if (!f) return;
      const max = Math.max(1, Number(f.jumlah_unit || f.kapasitas || 1));
      const toMaint = String(f.status || '') !== 'Pemeliharaan';
      f.status = toMaint ? 'Pemeliharaan' : 'Tersedia';
      f.unit_pemeliharaan = toMaint ? max : 0;
      f.layak_pakai = toMaint ? 0 : max;
      updated = Object.assign({}, f);
    });
    App.rerenderActive();
    if (updated) {
      App.toast(updated.nama + ' diubah ke status "' + updated.status + '".', updated.status === 'Pemeliharaan' ? 'warn' : 'ok');
      persistFasilitasFull(updated);
    }
  };

  window.Views.adjustAlatMaint = function (id, delta) {
    let updated = null;
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(x => x.id === id);
      if (!f) return;
      const max = Math.max(1, Number(f.jumlah_unit || f.kapasitas || 1));
      const curMaint = Math.min(max, Math.max(0, Number(f.unit_pemeliharaan ?? (String(f.status || '') === 'Pemeliharaan' ? max : Math.max(0, max - Number(f.layak_pakai ?? max))))));
      const nextMaint = Math.max(0, Math.min(max, curMaint + delta));
      f.unit_pemeliharaan = nextMaint;
      f.layak_pakai = max - nextMaint;
      f.status = nextMaint >= max ? 'Pemeliharaan' : 'Tersedia';
      updated = Object.assign({}, f);
    });
    App.rerenderActive();
    if (updated) {
      App.toast(updated.nama + ': ' + updated.unit_pemeliharaan + ' unit pemeliharaan, ' + updated.layak_pakai + ' siap pinjam.', 'ok');
      persistFasilitasFull(updated);
    }
  };

  window.Views.openReturnCheckModal = function (noTiket) {
    const t = (Store.data.tiket || []).find(x => x.no_tiket === noTiket);
    if (!t) return;
    const desk = String(t.deskripsi || '');
    const bm = desk.match(/Barang Dipinjam:\s*([^|\]]+)/i);
    const qm = desk.match(/Jumlah Unit:\s*(\d+)/i);
    const pm = desk.match(/Peralatan Tambahan:\s*([^|\]]+)/i);
    const itemLabel = bm ? bm[1].trim() : (pm ? pm[1].trim() : t.judul);
    App.openModal('Pengecekan Pengembalian — ' + t.no_tiket, `
      <form id="frmReturnCheck" onsubmit="Views.saveReturnCheck(event, '${esc(t.no_tiket)}')">
        <div style="background:var(--bg-subtle);padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);margin-bottom:14px;font-size:12.5px;">
          <div><strong>Pemohon:</strong> ${esc(t.pemohon)} (${esc(t.unit || '-')})</div>
          <div style="margin-top:3px;"><strong>Barang / Alat:</strong> ${esc(itemLabel)}</div>
          <div style="margin-top:3px;"><strong>Keperluan:</strong> ${esc(t.judul)}</div>
        </div>
        <div class="form-group">
          <label class="form-label">Kondisi Barang Saat Kembali *</label>
          <select class="select" id="rcKondisi" required>
            <option value="Baik & Lengkap">Baik &amp; Lengkap (Siap Dipinjam Kembali)</option>
            <option value="Rusak Ringan (Pemeliharaan)">Rusak Ringan — Tandai Pemeliharaan</option>
            <option value="Rusak Berat / Hilang">Rusak Berat / Ada Komponen Hilang</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan Pemeriksaan Petugas</label>
          <textarea class="textarea" id="rcCatatan" placeholder="Contoh: Kondisi lengkap, baterai & kabel aman, fungsi normal."></textarea>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmReturnCheck').requestSubmit()">${icon('check-circle')} Selesaikan &amp; Simpan Cek</button>`);
  };

  window.Views.saveReturnCheck = function (e, noTiket) {
    e.preventDefault();
    const kondisi = document.getElementById('rcKondisi').value;
    const catatan = document.getElementById('rcCatatan').value.trim();
    const tglCek = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    const checker = (Store.user && Store.user.nama) || 'Staf Sarpras';
    const summaryNote = '[Cek Pengembalian ' + tglCek + ' oleh ' + checker + ': ' + kondisi + (catatan ? ' — ' + catatan : '') + ']';

    let finalNote = summaryNote;
    const updatedTools = [];
    Store.mutate(function (s) {
      const t = (s.tiket || []).find(x => x.no_tiket === noTiket);
      if (t) {
        t.status = 'Selesai';
        finalNote = [t.catatan_keputusan, summaryNote].filter(Boolean).join('\n');
        t.catatan_keputusan = finalNote;
        if (Store.syncBookingWithTicket) Store.syncBookingWithTicket(s, t, false);
        if (/Pemeliharaan/i.test(kondisi)) {
          const desk = String(t.deskripsi || '');
          const bm = desk.match(/Barang Dipinjam:\s*([^|\]]+)/i);
          const pm = desk.match(/Peralatan Tambahan:\s*([^|\]]+)/i);
          const names = [];
          if (bm) names.push(bm[1].trim().toLowerCase());
          if (pm) pm[1].split(',').forEach(p => { const nm = p.trim().replace(/\s*x\s*\d+$/i, '').trim().toLowerCase(); if (nm) names.push(nm); });
          (s.fasilitas || []).forEach(f => {
            if (f.jenis !== 'Ruangan' && names.indexOf(String(f.nama || '').trim().toLowerCase()) > -1) {
              f.status = 'Pemeliharaan';
              updatedTools.push({ id: f.id, status: 'Pemeliharaan' });
            }
          });
        }
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Pengecekan pengembalian ' + noTiket + ' tersimpan (Status: Selesai).' + (updatedTools.length ? ' Alat ditandai Pemeliharaan.' : ''), 'ok');
    if (API.isLive) {
      API.call('tiket.updateStatus', { no_tiket: noTiket, status: 'Selesai', catatan_keputusan: finalNote }).catch(function () {});
      updatedTools.forEach(u => API.call('fasilitas.update', u).catch(function () {}));
    }
  };

  window.Views.adjustAlatStok = function (id, delta) {
    let updated = null;
    Store.mutate(function (s) {
      const f = s.fasilitas.find(x => x.id === id);
      if (!f) return;
      const max = Math.max(1, Number(f.jumlah_unit || f.kapasitas || 1));
      const cur = Number(f.layak_pakai ?? max);
      const nextCur = Math.max(0, Math.min(max, cur + delta));
      f.layak_pakai = nextCur;
      f.unit_pemeliharaan = max - nextCur;
      f.status = nextCur <= 0 ? 'Pemeliharaan' : 'Tersedia';
      updated = Object.assign({}, f);
    });
    App.rerenderActive();
    App.toast('Stok unit layak pakai diperbarui!', 'ok');
    persistFasilitasFull(updated);
  };
  window.Views.saveStaffBlock = function (e) {
    e.preventDefault();
    const ruang = document.getElementById('sbRuang').value;
    const tgl = (document.getElementById('sbTanggal') && document.getElementById('sbTanggal').value) || new Date().toISOString().slice(0, 10);
    const hari = new Date(tgl + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long' });
    const jmMulai = document.getElementById('sbJamMulai')?.value || '08:00';
    const jmSelesai = document.getElementById('sbJamSelesai')?.value || '10:00';
    if (jmSelesai <= jmMulai) {
      return App.toast('Jam Selesai harus lebih besar dari Jam Mulai.', 'err');
    }
    const slot = jmMulai + ' - ' + jmSelesai;
    const alasan = document.getElementById('sbAlasan').value.trim();
    const entry = {
      id: 'BLK-' + Date.now().toString().slice(-4),
      no_agenda: 'INT-' + Date.now().toString().slice(-3),
      fasilitas: ruang,
      hari: hari,
      tanggal: tgl,
      slot_jam: slot,
      pemohon: (Store.user && Store.user.nama) || 'Staf Sarpras',
      unit: 'Sarpras',
      keperluan: alasan,
      status: _staffBlockMode
    };
    Store.mutate(function (s) {
      const idx = s.booking.findIndex(b => b.fasilitas === ruang && String(b.tanggal || '').slice(0, 10) === tgl && b.slot_jam === slot);
      if (idx > -1) s.booking[idx] = entry;
      else s.booking.push(entry);
    });
    _selectedRuang = ruang;
    _bookingMonth = tgl.slice(0, 7);
    if (Store.token) {
      API.call('booking.create', entry).then(function (res) {
        if (res && res.success && res.data && res.data.id) {
          Store.mutate(function (s) {
            const b = (s.booking || []).find(x => x.id === entry.id);
            if (b) {
              b.id = res.data.id;
              if (res.data.no_agenda) b.no_agenda = res.data.no_agenda;
              if (res.data.status) b.status = res.data.status;
            }
          });
        }
      }).catch(function () {});
    }
    App.toast(_staffBlockMode + ' disimpan untuk ' + ruang + ' (' + hari + ', ' + tgl + ' ' + slot + ')', 'ok');
    App.go('booking');
  };

  // --------------------------------------------------------------------------
  // 4. PROCUREMENT MANAGEMENT (Sesuai Stitch #22)
  // --------------------------------------------------------------------------
  let _selectedProcId = '';

  function fmtProcDt(iso) {
    if (!iso) return '';
    try {
      const dt = new Date(iso);
      if (isNaN(dt.getTime())) return String(iso);
      return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' + dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    } catch (e) { return String(iso); }
  }

  function getProcStageLogs(p) {
    if (!p) return {};
    if (p.stage_logs && typeof p.stage_logs === 'object') return p.stage_logs;
    try {
      if (typeof p.perbandingan_json === 'string' && p.perbandingan_json.trim().startsWith('{')) {
        const parsed = JSON.parse(p.perbandingan_json);
        if (parsed && parsed.stage_logs) return parsed.stage_logs;
      }
    } catch (e) {}
    return {};
  }

  window.Views.selectProc = function (id) {
    _selectedProcId = (!id || _selectedProcId === id) ? '' : id;
    App.rerenderActive();
  };

  if (!window.__procResetBound) {
    window.__procResetBound = true;
    window.addEventListener('hashchange', function () {
      if (_selectedProcId && location.hash.indexOf('#/procurement') !== 0) {
        _selectedProcId = '';
      }
    });
    document.addEventListener('click', function (ev) {
      if (!_selectedProcId) return;
      if (location.hash.indexOf('#/procurement') !== 0) return;
      if (ev.target && ev.target.closest && (ev.target.closest('#procTableWrap') || ev.target.closest('#procTrackerCard') || ev.target.closest('.modal-backdrop'))) return;
      _selectedProcId = '';
      App.rerenderActive();
    });
  }

  window.Views.openProcDocTab = function (id, docType) {
    const item = (Store.data.pengadaan || []).find(x => x.id === id);
    const url = item ? (docType === 'nota' ? (item.nota_url || item.faktur_url) : item.surat_url) : '';
    if (!url) return App.toast('Dokumen belum diunggah.', 'warn');
    if (/^data:/i.test(url)) {
      try {
        const parts = url.split(',');
        const mimeMatch = parts[0].match(/data:([^;]+)/i);
        const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
        const bin = atob(parts[1] || '');
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
        window.open(blobUrl, '_blank', 'noopener');
        return;
      } catch (e) {}
    }
    window.open(url, '_blank', 'noopener');
  };

  window.Views.previewProcDoc = function (id, docType) {
    const item = (Store.data.pengadaan || []).find(x => x.id === id);
    const url = item ? (docType === 'nota' ? (item.nota_url || item.faktur_url) : item.surat_url) : '';
    if (!url) return App.toast('Dokumen belum diunggah.', 'warn');
    const title = (docType === 'nota' ? 'Pratinjau Nota / Faktur — ' : 'Pratinjau Surat Pengajuan — ') + id;
    let bodyHtml = '';
    if (/^data:image\//i.test(url) || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url) || /drive\.google\.com\/thumbnail/i.test(url)) {
      bodyHtml = `<div style="text-align:center;"><img src="${esc(url)}" alt="${esc(title)}" style="max-width:100%;max-height:70vh;border-radius:10px;border:1px solid var(--border-light);object-fit:contain;"/></div>`;
    } else {
      let frameUrl = url;
      const m = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i) || url.match(/[?&]id=([^&]+)/i);
      if (m) frameUrl = 'https://drive.google.com/file/d/' + m[1] + '/preview';
      bodyHtml = `<iframe src="${esc(frameUrl)}" style="width:100%;height:70vh;border:1px solid var(--border-light);border-radius:10px;background:#fff;"></iframe>`;
    }
    App.openModal(title, bodyHtml, `
      ${Store.role === 'Staf Sarpras' ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.uploadProcDoc('${esc(id)}','${docType}')">${icon('upload')} Ganti Dokumen</button>` : ''}
      <button type="button" class="btn btn-navy btn-sm" onclick="Views.openProcDocTab('${esc(id)}','${docType}')">Buka di Tab Baru</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="App.closeModal()">Tutup</button>
    `);
  };

  window.Views.uploadProcDoc = function (id, docType) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*,.pdf';
    inp.onchange = function () {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = function () {
        const dataUrl = String(reader.result || '');
        const b64 = dataUrl.split(',')[1] || '';
        const field = docType === 'nota' ? 'nota_url' : 'surat_url';
        Store.mutate(function (s) {
          const item = (s.pengadaan || []).find(x => x.id === id);
          if (item) item[field] = dataUrl;
        });
        App.rerenderActive();
        App.toast((docType === 'nota' ? 'Nota/Faktur' : 'Surat Pengajuan') + ' diunggah!', 'ok');
        if (API.isLive && b64) {
          API.call('procurement.advance', {
            id: id,
            docType: docType,
            fileBase64: b64,
            fileName: (docType === 'nota' ? 'nota-' : 'surat-') + id + '-' + f.name,
            fileMime: f.type || 'application/octet-stream'
          }).then(function (res) {
            if (res && res.success && res.data && res.data[field]) {
              Store.mutate(function (s) {
                const item = (s.pengadaan || []).find(x => x.id === id);
                if (item) item[field] = res.data[field];
              });
            }
          }).catch(function () {});
        }
      };
      reader.readAsDataURL(f);
    };
    inp.click();
  };

  window.Views.procurement = function () {
    const d = Store.data;
    const list = d.pengadaan || [];
    const steps = ['01 Pengajuan', '02 Verifikasi', '03 Persetujuan', '04 Pembelian', '05 Penerimaan', '06 Arsip Faktur'];
    function stepIndexOf(p) {
      const t = String((p && p.tahap) || '').toLowerCase();
      const s = String((p && p.status) || '').toLowerCase();
      if (t.indexOf('06') === 0 || t.indexOf('arsip') > -1 || s === 'selesai') return 5;
      if (t.indexOf('05') === 0 || t.indexOf('penerimaan') > -1) return 4;
      if (t.indexOf('04') === 0 || t.indexOf('pembelian') > -1 || s === 'disetujui') return 3;
      if (t.indexOf('03') === 0 || t.indexOf('persetujuan') > -1) return 2;
      if (t.indexOf('02') === 0 || t.indexOf('verifikasi') > -1) return 1;
      return 0;
    }
    const stepCounts = [0, 0, 0, 0, 0, 0];
    list.forEach(p => { stepCounts[stepIndexOf(p)]++; });
    const activeProc = _selectedProcId ? (list.find(x => x.id === _selectedProcId) || null) : null;
    if (!activeProc) _selectedProcId = '';
    const activeStepIdx = activeProc ? stepIndexOf(activeProc) : -1;

    const totalAnggaran = list.reduce((a, p) => a + (Number(p.estimasi_harga) || 0), 0);
    const waitVerifCnt = stepCounts[0] + stepCounts[1] + stepCounts[2];
    const buyCnt = stepCounts[3] + stepCounts[4];
    const doneCnt = stepCounts[5];
    const isApprover = (Store.role === 'Super Admin' || Store.role === 'Kepala Unit');

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">PROCUREMENT MANAGEMENT • KHUSUS SARPRAS &amp; KEPALA UNIT</div>
            <h1 class="page-title">Pengadaan Barang &amp; Komparasi Vendor</h1>
            <p class="page-sub">Klik baris pengadaan untuk melacak posisinya pada 6 tahap, unggah surat pengajuan &amp; nota faktur.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.exportProcPdf()">${icon('printer')} Laporan PDF</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddProcModal()">${icon('plus')} Ajukan Kebutuhan Barang</button>
          </div>
        </div>

        <div class="card mb-24" id="procTrackerCard">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <strong>Alur Pengadaan Barang (6 Tahap Real-Time)</strong>
            ${activeProc ? `<small style="color:var(--text-secondary);">Melacak: <strong>${esc(activeProc.id)} · ${esc(activeProc.kebutuhan)}</strong> (${esc(steps[activeStepIdx])}) • <a href="javascript:void(0)" onclick="Views.selectProc('')" style="color:var(--navy);font-weight:700;">Reset</a></small>` : `<small style="color:var(--text-muted);">Klik salah satu baris pengadaan di bawah untuk melacak posisinya pada 6 tahap</small>`}
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;">
            ${steps.map((st, idx) => {
              const isAllDone = activeProc && (activeStepIdx === 5 || String(activeProc.status || '').toLowerCase() === 'selesai');
              const isDone = activeProc && (idx < activeStepIdx || (isAllDone && idx === 5));
              const isCurrent = activeProc && !isDone && idx === activeStepIdx;
              const borderCol = isDone ? '#15803D' : (isCurrent ? 'var(--gold)' : 'var(--border-light)');
              const bgCol = isCurrent ? 'var(--gold-soft, rgba(245,196,67,0.14))' : (isDone ? 'rgba(21,128,61,0.08)' : 'var(--bg-surface)');
              return `
                <div style="background:${bgCol};padding:12px;border-radius:10px;border:1px solid ${isCurrent ? 'var(--gold)' : 'var(--border-light)'};${activeProc ? 'border-left:4px solid ' + borderCol + ';' : ''}">
                  <strong style="font-size:13px;display:block;">${isDone ? '✓ ' : (isCurrent ? '● ' : '')}${st}</strong>
                  <small style="color:var(--text-muted);display:block;">${activeProc ? (isCurrent ? 'Tahap saat ini' : (isDone ? (idx === 5 ? 'Selesai' : 'Sudah lewat') : 'Belum dilalui')) : (idx === 5 ? stepCounts[5] + ' selesai' : stepCounts[idx] + ' paket')}</small>
                  ${(() => {
                    if (!activeProc) return '';
                    const logs = getProcStageLogs(activeProc);
                    const ts = logs['0' + (idx + 1)] || (idx === 0 && activeProc ? activeProc.created_at : '');
                    return ts ? `<small class="tabular" style="display:block;margin-top:4px;font-size:11px;color:var(--text-secondary);">🕒 ${esc(fmtProcDt(ts))}</small>` : '';
                  })()}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card card-navy stat-card"><span class="stat-label" style="color:rgba(255,255,255,0.75);">TOTAL ESTIMASI ANGGARAN</span><div class="stat-val tabular" style="font-size:22px;">${rp(totalAnggaran)}</div><small style="color:var(--gold);">${list.length} paket pengajuan</small></div>
          <div class="card stat-card"><span class="stat-label">MENUNGGU VERIFIKASI / ACC</span><div class="stat-val tabular">${waitVerifCnt} Paket</div><small style="color:var(--text-muted);">Tahap 01–03</small></div>
          <div class="card stat-card"><span class="stat-label">PROSES PEMBELIAN</span><div class="stat-val tabular">${buyCnt} Paket</div><small style="color:var(--text-muted);">Tahap 04–05</small></div>
          <div class="card stat-card"><span class="stat-label">SELESAI &amp; ARSIP</span><div class="stat-val tabular" style="color:var(--ok-text);">${doneCnt} Paket</div><small style="color:var(--text-muted);">Tahap 06 • Nota terarsip</small></div>
        </div>

        <div class="table-wrap mb-24" id="procTableWrap">
          <table class="data-table">
            <thead><tr><th>ID &amp; Kebutuhan Barang</th><th>Penggunaan Barang/Alat</th><th>Tahap &amp; Status</th><th>Biaya Lain-lain</th><th>Total Estimasi</th><th>Dokumen (Surat &amp; Nota)</th><th>Vendor Terpilih</th><th>Aksi</th></tr></thead>
            <tbody>
              ${list.length ? list.map(p => {
                const idx = stepIndexOf(p);
                const isSel = activeProc && activeProc.id === p.id;
                const isRejected = /ditolak/i.test(String(p.status || ''));
                const qtyNum = Math.max(1, Number(p.qty || (String(p.jumlah || '').match(/\d+/) || [1])[0] || 1));
                const hargaSat = Number(p.harga_satuan || 0);
                const biayaLain = Number(p.biaya_lain || 0);
                const procItems = parseProcItems_(p);
                const isMultiItem = procItems.length > 1;
                const procItemsHtml = isMultiItem ? `
                  <div style="margin-top:5px;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:8px;padding:6px 8px;max-height:130px;overflow-y:auto;">
                    ${procItems.map((it, itemIdx) => `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding:2px 0;${itemIdx < procItems.length - 1 ? 'border-bottom:1px dashed var(--border-light);' : ''}">
                        <span style="color:var(--text-primary);">${itemIdx + 1}. ${esc(it.nama)}</span>
                        <span class="tabular" style="white-space:nowrap;color:var(--navy);font-weight:700;">${it.qty} unit${it.harga_satuan ? ' · ' + rp(it.harga_satuan) : ''}</span>
                      </div>
                    `).join('')}
                  </div>
                ` : '';
                let actionHtml = '';
                if (isRejected) {
                  actionHtml = `<span class="pill pill-err">Ditolak</span>`;
                } else if (idx === 0) {
                  actionHtml = `<button type="button" class="btn btn-outline btn-xs" onclick="Views.advanceProc('${esc(p.id)}','02 Verifikasi','Verifikasi')">Verifikasi Sarpras</button>`;
                } else if (idx === 1) {
                  actionHtml = `<button type="button" class="btn btn-outline btn-xs" onclick="Views.advanceProc('${esc(p.id)}','03 Persetujuan','Menunggu Persetujuan')">Ajukan ke Kepala Unit</button>`;
                } else if (idx === 2) {
                  actionHtml = isApprover
                    ? `<div style="display:flex;gap:4px;flex-wrap:wrap;"><button type="button" class="btn btn-gold btn-xs" onclick="Views.advanceProc('${esc(p.id)}','04 Pembelian','Disetujui')">Setujui</button><button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.advanceProc('${esc(p.id)}','03 Persetujuan','Ditolak')">Tolak</button></div>`
                    : `<span class="pill pill-warn">Menunggu Kepala Unit</span>`;
                } else if (idx === 3) {
                  actionHtml = `<button type="button" class="btn btn-navy btn-xs" onclick="Views.advanceProc('${esc(p.id)}','05 Penerimaan','Barang Diterima')">Barang Diterima</button>`;
                } else if (idx === 4) {
                  actionHtml = `<button type="button" class="btn btn-gold btn-xs" onclick="Views.advanceProc('${esc(p.id)}','06 Arsip Faktur','Selesai')">Arsipkan Faktur</button>`;
                } else {
                  actionHtml = `<span class="pill pill-ok">✓ Selesai</span>`;
                }
                return `
                <tr onclick="Views.selectProc('${esc(p.id)}')" style="cursor:pointer;${isSel ? 'background:var(--bg-subtle);outline:1px solid var(--gold);' : ''}">
                  <td>
                    <strong>${esc(p.id)}${isMultiItem ? ` · Pengajuan ${procItems.length} Item` : ` · ${esc(p.kebutuhan)}`}</strong>
                    ${procItemsHtml}
                    <small style="display:block;color:var(--text-muted);margin-top:3px;">${esc(p.unit)} • ${esc(p.jumlah)}</small>
                    <small style="display:block;color:var(--text-secondary);font-size:11px;">Penanggung Jawab: <strong>${esc(p.penanggung_jawab || '-')}</strong></small>
                    ${p.created_at ? `<small class="tabular" style="display:block;font-size:11px;color:var(--text-muted);margin-top:2px;">🕒 ${esc(fmtProcDt(p.created_at))}</small>` : ''}
                  </td>
                  <td style="max-width:190px;"><span style="font-size:12.5px;">${esc(p.penggunaan || '-')}</span></td>
                  <td><small style="display:block;">${esc(p.tahap)}</small>${pill(p.status)}</td>
                  <td class="tabular"><span style="font-size:12.5px;">${biayaLain ? rp(biayaLain) : '-'}</span></td>
                  <td class="tabular">
                    <strong>${rp(p.estimasi_harga)}</strong>
                    ${isMultiItem ? `<small style="display:block;color:var(--text-muted);font-size:11px;">${procItems.length} jenis • ${qtyNum} unit</small>` : (hargaSat ? `<small style="display:block;color:var(--text-muted);font-size:11px;">${qtyNum} × ${rp(hargaSat)}</small>` : '')}
                  </td>
                  <td onclick="event.stopPropagation()">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${p.surat_url
                        ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.previewProcDoc('${esc(p.id)}','surat')">📄 Lihat Surat</button>`
                        : (Store.role === 'Staf Sarpras'
                          ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.uploadProcDoc('${esc(p.id)}','surat')">${icon('upload')} Surat</button>`
                          : `<span class="pill pill-muted">Surat: Belum diupload</span>`)}
                      ${(p.nota_url || p.faktur_url)
                        ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.previewProcDoc('${esc(p.id)}','nota')">🧾 Lihat Nota</button>`
                        : (Store.role === 'Staf Sarpras'
                          ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.uploadProcDoc('${esc(p.id)}','nota')">${icon('upload')} Nota</button>`
                          : `<span class="pill pill-muted">Nota: Belum diupload</span>`)}
                    </div>
                  </td>
                  <td><strong>${esc(p.vendor_terpilih)}</strong><small style="display:block;color:var(--text-muted);">${esc(p.rating || '')}</small></td>
                  <td onclick="event.stopPropagation()">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                      ${actionHtml}
                      <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAddProcModal('${esc(p.id)}')" title="Edit pengajuan">${icon('edit')} Edit</button>
                      ${(Store.canDelete() || Store.role === 'Staf Sarpras') ? `<button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteProc('${esc(p.id)}')" title="Hapus Pengadaan">${icon('trash')}</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
              }).join('') : `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada pengajuan pengadaan barang.</td></tr>`}
            </tbody>
          </table>
        </div>

        <div class="grid grid-3">
          ${d.vendor.map(v => `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong>${esc(v.nama)}</strong>
                <span class="pill pill-ok">${v.rating} ★</span>
              </div>
              <p style="margin:0 0 10px;font-size:12.5px;color:var(--text-secondary);">${esc(v.bidang)}</p>
              <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);">
                <span>Kontrak: ${esc(v.status_kontrak)}</span>
                <strong style="color:var(--navy);">${v.po_selesai} PO Selesai</strong>
              </div>
            </div>
          `).join('')}
        </div>

      </div>
    `;
  };

  let _procAdvanceQueue = Promise.resolve();

  window.Views.advanceProc = function (id, nextTahap, nextStatus) {
    const tahap = nextTahap || '04 Pembelian';
    const status = nextStatus || 'Disetujui';
    const curItem = (Store.data.pengadaan || []).find(x => x.id === id);
    if ((String(tahap).indexOf('03') === 0 || String(tahap).indexOf('04') === 0) && status !== 'Ditolak' && curItem && !curItem.surat_url) {
      return App.toast('Wajib upload Surat Pengajuan terlebih dahulu sebelum masuk Tahap 03 Persetujuan!', 'warn');
    }
    if ((String(tahap).indexOf('06') === 0 || status === 'Selesai') && curItem && !curItem.nota_url) {
      return App.toast('Wajib upload Nota / Faktur Pembelian terlebih dahulu sebelum menyelesaikan Tahap 06!', 'warn');
    }
    if (status === 'Disetujui' || status === 'Ditolak') {
      if (Store.role !== 'Super Admin' && Store.role !== 'Kepala Unit') {
        return App.toast('Hanya Kepala Unit atau Admin Darurat yang dapat menyetujui/menolak anggaran.', 'err');
      }
    }
    const prevSnap = curItem ? {
      tahap: curItem.tahap,
      status: curItem.status,
      updated_at: curItem.updated_at,
      stage_logs: curItem.stage_logs,
      perbandingan_json: curItem.perbandingan_json
    } : null;
    const nowIso = new Date().toISOString();
    const nextCode = (String(tahap).match(/^0([1-6])/) || ['', ''])[1];
    const prevIdx = curItem ? ((function (p) {
      const t = String((p && p.tahap) || '').toLowerCase();
      const s = String((p && p.status) || '').toLowerCase();
      if (t.indexOf('06') === 0 || t.indexOf('arsip') > -1 || s === 'selesai') return 6;
      if (t.indexOf('05') === 0 || t.indexOf('penerimaan') > -1) return 5;
      if (t.indexOf('04') === 0 || t.indexOf('pembelian') > -1 || s === 'disetujui') return 4;
      if (t.indexOf('03') === 0 || t.indexOf('persetujuan') > -1) return 3;
      if (t.indexOf('02') === 0 || t.indexOf('verifikasi') > -1) return 2;
      return 1;
    })(curItem)) : 1;
    let updatedLogs = null;
    let mergedMetaJson = '';
    Store.mutate(function (s) {
      const p = s.pengadaan.find(x => x.id === id);
      if (p) {
        p.tahap = tahap;
        p.status = status;
        p.updated_at = nowIso;
        const logs = Object.assign({}, getProcStageLogs(p));
        logs['0' + prevIdx] = nowIso;
        if (nextCode === '6' || status === 'Selesai') logs['06'] = nowIso;
        p.stage_logs = logs;
        updatedLogs = logs;
        const baseMeta = parseProcMeta_(p);
        baseMeta.stage_logs = logs;
        mergedMetaJson = JSON.stringify(baseMeta);
        p.perbandingan_json = mergedMetaJson;
      }
    });
    _selectedProcId = id;
    App.rerenderActive();
    App.toast('Menyimpan ' + id + ': ' + tahap + ' (' + status + ')...', 'info');
    const rollbackProc = function (errMsg) {
      if (prevSnap) {
        Store.mutate(function (s) {
          const p = (s.pengadaan || []).find(x => x.id === id);
          if (p) Object.assign(p, prevSnap);
        });
        App.rerenderActive();
      }
      App.toast('Gagal menyimpan status ' + id + ' ke server: ' + (errMsg || 'Koneksi sibuk, silakan klik ulang.'), 'err');
    };
    _procAdvanceQueue = _procAdvanceQueue.then(function () {
      return API.call('procurement.advance', {
        id: id,
        tahap: tahap,
        status: status,
        updated_at: nowIso,
        perbandingan_json: mergedMetaJson || JSON.stringify({ stage_logs: updatedLogs || {} })
      }).then(function (res) {
        if (!res || !res.success) {
          rollbackProc((res && res.message) || 'Respon server tidak valid');
          return;
        }
        App.toast('Pengadaan ' + id + ' tersimpan permanen: ' + tahap + ' (' + status + ').', 'ok');
      }).catch(function (err) {
        rollbackProc(err && err.message ? err.message : 'Koneksi terputus');
      });
    });
  };

  window.Views.deleteProc = function (id) {
    if (!Store.canDelete() && Store.role !== 'Staf Sarpras') {
      return App.toast('Anda tidak memiliki izin menghapus data pengadaan.', 'err');
    }
    if (!confirm('Hapus permanen data pengadaan ' + id + '?')) return;
    Store.mutate(function (s) {
      s.pengadaan = (s.pengadaan || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Data pengadaan ' + id + ' dihapus.', 'ok');
    if (API.isLive) {
      API.call('procurement.delete', { id: id }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };
  function parseProcMeta_(p) {
    if (!p) return {};
    if (p.perbandingan_json && typeof p.perbandingan_json === 'object' && !Array.isArray(p.perbandingan_json)) {
      return Object.assign({}, p.perbandingan_json);
    }
    if (typeof p.perbandingan_json === 'string' && p.perbandingan_json.trim().startsWith('{')) {
      try { return JSON.parse(p.perbandingan_json); } catch (e) {}
    }
    return {};
  }

  function parseProcItems_(p) {
    if (!p) return [{ nama: '', qty: 1, harga_satuan: 0 }];
    const meta = parseProcMeta_(p);
    if (Array.isArray(meta.items) && meta.items.length) {
      return meta.items.map(function (it) {
        return {
          nama: String(it.nama || it.name || '').trim(),
          qty: Math.max(1, Number(it.qty || it.jumlah || 1)),
          harga_satuan: Math.max(0, Number(it.harga_satuan || it.harga || 0))
        };
      }).filter(function (it) { return it.nama; });
    }
    const rawKeb = String(p.kebutuhan || '').trim();
    if (rawKeb) {
      const parts = rawKeb.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      const hasQtyPattern = parts.length > 1 && parts.some(function (part) { return /\(\s*\d+\s*\)$/.test(part); });
      if (hasQtyPattern || parts.length > 1 && parts.every(function (part) { return /\(\s*\d+\s*\)$/.test(part); })) {
        const parsed = parts.map(function (part) {
          const m = part.match(/^(.+?)\s*\(\s*(\d+)\s*\)$/);
          if (m) return { nama: m[1].trim(), qty: Math.max(1, Number(m[2] || 1)), harga_satuan: 0 };
          return { nama: part, qty: 1, harga_satuan: 0 };
        }).filter(function (it) { return it.nama; });
        if (parsed.length) return parsed;
      }
    }
    const defQty = Math.max(1, Number(p.qty || (String(p.jumlah || '').match(/\d+/) || [1])[0] || 1));
    const defHSat = Number(p.harga_satuan || 0) || (defQty > 0 ? Math.round(Math.max(0, Number(p.estimasi_harga || 0) - Number(p.biaya_lain || 0)) / defQty) : 0);
    return [{ nama: rawKeb, qty: defQty, harga_satuan: Math.max(0, defHSat) }];
  }

  function renderProcItemRowHtml_(idx, item) {
    const nama = item ? String(item.nama || '') : '';
    const qty = item ? Math.max(1, Number(item.qty || 1)) : 1;
    const hSat = item ? Math.max(0, Number(item.harga_satuan || 0)) : 0;
    const sub = qty * hSat;
    return `
      <tr class="pr-item-row" style="border-bottom:1px solid var(--border-light);">
        <td class="pr-row-no" style="padding:6px 4px;text-align:center;font-size:12px;color:var(--text-muted);font-weight:700;width:28px;">${idx + 1}</td>
        <td style="padding:6px 4px;">
          <input type="text" class="input pr-item-nama" required value="${esc(nama)}" placeholder="Nama barang / alat..." style="padding:7px 10px;font-size:13px;" />
        </td>
        <td style="padding:6px 4px;width:78px;">
          <input type="number" min="1" class="input pr-item-qty tabular" required value="${qty}" oninput="Views.recalcProcTotal()" style="padding:7px 8px;font-size:13px;text-align:center;" />
        </td>
        <td style="padding:6px 4px;width:130px;">
          <input type="number" min="0" class="input pr-item-harga tabular" value="${hSat ? hSat : ''}" placeholder="0" oninput="Views.recalcProcTotal()" style="padding:7px 8px;font-size:13px;" />
        </td>
        <td class="pr-item-sub tabular" style="padding:6px 6px;font-size:12.5px;font-weight:700;color:var(--navy);text-align:right;white-space:nowrap;width:105px;">${rp(sub)}</td>
        <td style="padding:6px 2px;text-align:center;width:30px;">
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.removeProcItemRow(this)" title="Hapus baris" style="padding:4px 7px;color:#b91c1c;border-color:#fecaca;">✕</button>
        </td>
      </tr>
    `;
  }

  window.Views.addProcItemRow = function () {
    const tbody = document.getElementById('prItemsBody');
    if (!tbody) return;
    const idx = tbody.querySelectorAll('.pr-item-row').length;
    tbody.insertAdjacentHTML('beforeend', renderProcItemRowHtml_(idx, { nama: '', qty: 1, harga_satuan: 0 }));
    Views.recalcProcTotal();
    const rows = tbody.querySelectorAll('.pr-item-nama');
    if (rows.length) rows[rows.length - 1].focus();
  };

  window.Views.removeProcItemRow = function (btn) {
    const tbody = document.getElementById('prItemsBody');
    if (!tbody) return;
    const rows = tbody.querySelectorAll('.pr-item-row');
    if (rows.length <= 1) return App.toast('Minimal harus ada 1 baris barang.', 'warn');
    const tr = btn && btn.closest ? btn.closest('.pr-item-row') : null;
    if (tr) tr.remove();
    tbody.querySelectorAll('.pr-item-row').forEach(function (r, i) {
      const noEl = r.querySelector('.pr-row-no');
      if (noEl) noEl.textContent = String(i + 1);
    });
    Views.recalcProcTotal();
  };

  window.Views.recalcProcTotal = function () {
    const rows = document.querySelectorAll('#prItemsBody .pr-item-row');
    let itemsSum = 0;
    let totalQty = 0;
    rows.forEach(function (row) {
      const q = Math.max(1, Number(row.querySelector('.pr-item-qty')?.value || 1));
      const h = Math.max(0, Number(row.querySelector('.pr-item-harga')?.value || 0));
      const sub = q * h;
      itemsSum += sub;
      totalQty += q;
      const subEl = row.querySelector('.pr-item-sub');
      if (subEl) subEl.textContent = rp(sub);
    });
    const bLain = Math.max(0, Number(document.getElementById('prBiayaLain')?.value || 0));
    const tot = itemsSum + bLain;
    const qtyBadge = document.getElementById('prTotalQtyBadge');
    if (qtyBadge) qtyBadge.textContent = totalQty + ' unit (' + rows.length + ' item)';
    const prevEl = document.getElementById('prTotalPreview');
    if (prevEl) prevEl.textContent = rp(tot);
  };

  window.Views.openAddProcModal = function (editId) {
    const existing = editId ? (Store.data.pengadaan || []).find(x => x.id === editId) : null;
    const items = existing ? parseProcItems_(existing) : [{ nama: '', qty: 1, harga_satuan: 0 }];
    const defBiayaLain = existing ? Number(existing.biaya_lain || 0) : 0;
    const defTotalQty = items.reduce((s, it) => s + Math.max(1, Number(it.qty || 1)), 0);
    const defItemsSum = items.reduce((s, it) => s + (Math.max(1, Number(it.qty || 1)) * Math.max(0, Number(it.harga_satuan || 0))), 0);
    const defPj = existing ? ((existing.penanggung_jawab && existing.penanggung_jawab !== '-') ? existing.penanggung_jawab : ((Store.user && Store.user.nama) || '')) : ((Store.user && Store.user.nama) || 'Pengusul');
    const canEditPj = Store.role === 'Staf Sarpras' || Store.role === 'Super Admin' || Store.role === 'Kepala Unit' || Boolean(Store.user && Store.user.darurat);
    const pjSuggestions = Array.from(new Set(
      getSavedPjNames().concat((Store.data.users || []).map(u => String(u.nama || '').trim()).filter(Boolean))
    )).sort((a, b) => a.localeCompare(b, 'id'));

    App.openModal(existing ? ('Edit Pengajuan Pengadaan — ' + existing.id) : 'Ajukan Kebutuhan Pengadaan Barang', `
      <form id="frmProc" onsubmit="Views.saveNewProc(event, '${esc(existing ? existing.id : '')}')">
        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">
            <label class="form-label" style="margin:0;">Rincian Barang / Kebutuhan *</label>
            <span id="prTotalQtyBadge" class="pill pill-muted tabular" style="font-size:11px;">${defTotalQty} unit (${items.length} item)</span>
          </div>
          <div style="border:1px solid var(--border-light);border-radius:10px;overflow-x:auto;background:var(--bg-card,#fff);">
            <table style="width:100%;border-collapse:collapse;min-width:440px;">
              <thead>
                <tr style="background:var(--bg-subtle);border-bottom:1px solid var(--border-light);font-size:11px;color:var(--text-secondary);text-align:left;">
                  <th style="padding:7px 4px;text-align:center;width:28px;">No</th>
                  <th style="padding:7px 4px;">Nama Barang / Alat</th>
                  <th style="padding:7px 4px;text-align:center;width:78px;">Qty</th>
                  <th style="padding:7px 4px;width:130px;">Harga Satuan (Rp)</th>
                  <th style="padding:7px 6px;text-align:right;width:105px;">Subtotal</th>
                  <th style="padding:7px 2px;width:30px;"></th>
                </tr>
              </thead>
              <tbody id="prItemsBody">
                ${items.map((it, idx) => renderProcItemRowHtml_(idx, it)).join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.addProcItemRow()">+ Tambah Baris Barang</button>
            <small style="color:var(--text-muted);font-size:11px;">Isi harga per item agar subtotal &amp; total anggaran otomatis dihitung.</small>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Penggunaan Barang / Alat *</label>
          <input class="input" id="prPenggunaan" required value="${esc(existing ? (existing.penggunaan || '') : '')}" placeholder="Contoh: Untuk Kegiatan Wisuda &amp; Ruang Lab Media"/>
        </div>
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Biaya Lain-lain (Rp) <small style="color:var(--text-muted);font-weight:400;">(Ongkir/Pajak/Jasa)</small></label>
            <input type="number" min="0" class="input" id="prBiayaLain" value="${defBiayaLain ? defBiayaLain : ''}" placeholder="0" oninput="Views.recalcProcTotal()" />
          </div>
          <div class="form-group">
            <label class="form-label">Vendor Rekomendasi</label>
            <input class="input" id="prVendor" value="${esc(existing ? (existing.vendor_terpilih || '') : 'PT Visi Kampus')}" />
          </div>
        </div>
        <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;padding:10px 14px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12.5px;font-weight:700;color:var(--text-secondary);">Total Anggaran (Subtotal Barang + Biaya Lain):</span>
          <strong id="prTotalPreview" class="tabular" style="font-size:16px;color:var(--navy);">${rp(defItemsSum + defBiayaLain)}</strong>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Penanggung Jawab Barang ${canEditPj ? '<small style="color:var(--text-muted);font-weight:400;">(Pilih / ketik nama penanggung jawab)</small>' : icon('lock')}</label>
          ${canEditPj ? `
            <input class="input" id="prPj" list="procPjList" required value="${esc(defPj)}" placeholder="Pilih atau ketik nama penanggung jawab..." autocomplete="off" />
            <datalist id="procPjList">${pjSuggestions.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
          ` : `
            <input class="input" id="prPj" value="${esc(defPj)}" readonly style="background:var(--bg-subtle);color:var(--text-secondary);cursor:not-allowed;" title="Terkunci sesuai identitas pengusul" />
          `}
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmProc').requestSubmit()">${existing ? 'Simpan Perubahan' : 'Kirim Usulan'}</button>`);
  };

  window.Views.saveNewProc = function (e, editId) {
    e.preventDefault();
    const itemRows = Array.from(document.querySelectorAll('#prItemsBody .pr-item-row'));
    const parsedItems = itemRows.map(function (row) {
      return {
        nama: String(row.querySelector('.pr-item-nama')?.value || '').trim(),
        qty: Math.max(1, Number(row.querySelector('.pr-item-qty')?.value || 1)),
        harga_satuan: Math.max(0, Number(row.querySelector('.pr-item-harga')?.value || 0))
      };
    }).filter(function (it) { return it.nama; });
    if (!parsedItems.length) return App.toast('Minimal isi 1 nama barang / kebutuhan.', 'warn');

    const qty = parsedItems.reduce((s, it) => s + it.qty, 0);
    const itemsSubtotal = parsedItems.reduce((s, it) => s + (it.qty * it.harga_satuan), 0);
    const hargaSatuan = parsedItems.length === 1 ? parsedItems[0].harga_satuan : 0;
    const biayaLain = Math.max(0, Number(document.getElementById('prBiayaLain')?.value || 0));
    const totalEstimasi = itemsSubtotal + biayaLain;
    const kebutuhan = parsedItems.length === 1
      ? parsedItems[0].nama
      : parsedItems.map(it => it.nama + ' (' + it.qty + ')').join(', ');
    const penggunaan = document.getElementById('prPenggunaan').value.trim();
    const vendor = document.getElementById('prVendor').value.trim() || '-';
    const pj = document.getElementById('prPj')?.value.trim() || ((Store.user && Store.user.nama) || '-');
    rememberPjName(pj);

    if (editId) {
      const existing = (Store.data.pengadaan || []).find(x => x.id === editId);
      const prevMeta = parseProcMeta_(existing);
      const nextMeta = Object.assign({}, prevMeta, { items: parsedItems });
      const upd = {
        id: editId,
        kebutuhan: kebutuhan,
        penggunaan: penggunaan,
        qty: qty,
        satuan: 'Unit',
        jumlah: qty + ' Unit',
        harga_satuan: hargaSatuan,
        biaya_lain: biayaLain,
        estimasi_harga: totalEstimasi,
        harga_terendah: totalEstimasi,
        vendor_terpilih: vendor,
        penanggung_jawab: pj,
        perbandingan_json: JSON.stringify(nextMeta),
        updated_at: new Date().toISOString()
      };
      Store.mutate(function (s) {
        const p = (s.pengadaan || []).find(x => x.id === editId);
        if (p) Object.assign(p, upd);
      });
      App.closeModal();
      App.rerenderActive();
      App.toast('Pengajuan ' + editId + ' diperbarui.', 'ok');
      API.call('procurement.update', upd).catch(function () {});
      return;
    }

    const item = {
      id: 'PR-2026-' + String(Store.data.pengadaan.length + 85).padStart(3, '0'),
      kebutuhan: kebutuhan,
      penggunaan: penggunaan,
      unit: (Store.user && Store.user.unit) || 'Unit Kerja',
      qty: qty,
      satuan: 'Unit',
      jumlah: qty + ' Unit',
      harga_satuan: hargaSatuan,
      biaya_lain: biayaLain,
      estimasi_harga: totalEstimasi,
      harga_terendah: totalEstimasi,
      penanggung_jawab: pj,
      tahap: 'Verifikasi Kebutuhan',
      status: 'Menunggu',
      vendor_terpilih: vendor,
      rating: 'Menunggu komparasi',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      stage_logs: { '01': new Date().toISOString() },
      perbandingan_json: JSON.stringify({ stage_logs: { '01': new Date().toISOString() }, items: parsedItems })
    };
    Store.mutate(function (s) { s.pengadaan.unshift(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Usulan pengadaan ' + item.id + ' berhasil dibuat!', 'ok');
    API.call('procurement.create', item).catch(function () {});
  };

  window.Views.exportProcPdf = function () {
    const list = Store.data.pengadaan || [];
    if (!list.length) return App.toast('Belum ada data pengadaan untuk diekspor ke PDF.', 'warn');
    const kampus = (Store.data.settings && Store.data.settings.NAMA_KAMPUS) || 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const totalNilai = list.reduce((a, p) => a + (Number(p.estimasi_harga) || 0), 0);
    const totalLain = list.reduce((a, p) => a + (Number(p.biaya_lain) || 0), 0);
    const selesaiCnt = list.filter(p => String(p.tahap || '').indexOf('06') === 0 || String(p.status || '').toLowerCase() === 'selesai').length;
    const tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const procDocCode = 'PR-' + new Date().toISOString().slice(0, 10);
    const procVerifyBase = location.origin !== 'null' ? (location.origin + location.pathname) : '';
    const procQrUrl = procVerifyBase + '#/verifikasi?kode=' + encodeURIComponent(procDocCode) + '&view=full';
    const procQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(procQrUrl, 48, '#0B2945') : '';
    const win = window.open('', '_blank', 'width=1050,height=780');
    if (!win) return window.print();
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Laporan Pengadaan Barang - SIM-HUMAS</title><style>
      @page { size: A4 landscape; margin: 0; }
      html, body { margin: 0; padding: 0; background: #fff; font-family: Arial, Helvetica, sans-serif; color: #0f172a; font-size: 11px; }
      .print-shell { width: 100%; border-collapse: collapse; }
      .print-shell thead td { height: 10mm; padding: 0; border: none; }
      .print-shell tfoot td { height: ${procQrSvg ? '20mm' : '10mm'}; padding: 0; border: none; }
      .print-shell tbody td.print-body { padding: 0 12mm; border: none; vertical-align: top; }
      .print-fixed-qr { position: fixed; bottom: 5mm; left: 12mm; z-index: 99; display: none; align-items: center; gap: 6px; background: #fff; }
      .print-fixed-qr span { font-size: 8.5px; color: #475569; line-height: 1.25; }
      @media print { .print-fixed-qr { display: ${procQrSvg ? 'flex' : 'none'}; } th, .kpi { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      .kop { display: flex; align-items: center; gap: 14px; border-bottom: 3px double #0B2945; padding-bottom: 10px; margin-bottom: 14px; }
      .kop img { height: 54px; width: auto; }
      .kop h1 { margin: 0; font-size: 14.5px; line-height: 1.25; color: #0B2945; letter-spacing: .02em; text-transform: uppercase; }
      .kop p { margin: 2px 0 0; font-size: 10px; color: #475569; white-space: nowrap; }
      .title-bar { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 12px; }
      .title-bar h2 { margin: 0; font-size: 14px; color: #0B2945; text-transform: uppercase; }
      .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
      .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; background: #f8fafc; }
      .kpi small { display: block; font-size: 9.5px; color: #64748b; font-weight: 700; text-transform: uppercase; }
      .kpi strong { font-size: 14px; color: #0B2945; }
      table { width: 100%; border-collapse: collapse; margin-top: 4px; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 7px; text-align: left; vertical-align: top; font-size: 10.5px; }
      th { background: #0B2945; color: #fff; font-weight: 700; font-size: 10px; text-transform: uppercase; }
      tr:nth-child(even) td { background: #f8fafc; }
      .num { text-align: right; white-space: nowrap; }
      .foot { margin-top: 18px; display: flex; justify-content: space-between; align-items: flex-end; page-break-inside: avoid; }
      .sign { text-align: center; min-width: 220px; }
    </style></head><body>
      ${procQrSvg ? `<div class="print-fixed-qr">${procQrSvg}<span><strong style="color:#0B2945;display:block;">${esc(procDocCode)}</strong>Scan QR untuk salinan digital</span></div>` : ''}
      <table class="print-shell"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td class="print-body">
      <div class="kop">
        <img src="assets/logo-simhumas.png" alt="Logo" onerror="this.style.display='none'"/>
        <div>
          <h1>${esc(kampus).replace(/\s+(KH\.\s*)/i, '<br/>$1')}</h1>
          <p><strong>Unit Media, Humas &amp; Sarana Prasarana</strong> • Jl. Cengger Ayam No. 24 Tulusrejo, Lowokwaru, Kota Malang</p>
        </div>
      </div>
      <div class="title-bar">
        <div>
          <h2>Laporan Rekapitulasi Pengadaan Barang &amp; Anggaran</h2>
          <small style="color:#64748b;">Dicetak otomatis dari SIM-HUMAS pada ${esc(tglCetak)}</small>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><small>Total Paket Pengajuan</small><strong>${list.length} Paket</strong></div>
        <div class="kpi"><small>Total Biaya Lain-lain</small><strong>${rp(totalLain)}</strong></div>
        <div class="kpi"><small>Total Estimasi Anggaran</small><strong>${rp(totalNilai)}</strong></div>
        <div class="kpi"><small>Selesai &amp; Terarsip</small><strong>${selesaiCnt} Paket</strong></div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:24px;">No</th>
            <th>ID &amp; Kebutuhan Barang</th>
            <th>Penggunaan Barang/Alat</th>
            <th>Qty</th>
            <th class="num">Harga Satuan</th>
            <th class="num">Biaya Lain</th>
            <th class="num">Total</th>
            <th>Penanggung Jawab</th>
            <th>Vendor</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((p, idx) => {
            const qn = Math.max(1, Number(p.qty || (String(p.jumlah || '').match(/\d+/) || [1])[0] || 1));
            const hs = Number(p.harga_satuan || 0);
            const bl = Number(p.biaya_lain || 0);
            return `<tr>
              <td>${idx + 1}</td>
              <td><strong>${esc(p.id)}</strong><br/>${esc(p.kebutuhan)}</td>
              <td>${esc(p.penggunaan || '-')}</td>
              <td>${esc(p.jumlah || (qn + ' Unit'))}</td>
              <td class="num">${hs ? rp(hs) : '-'}</td>
              <td class="num">${bl ? rp(bl) : '-'}</td>
              <td class="num"><strong>${rp(p.estimasi_harga)}</strong></td>
              <td><strong>${esc(p.penanggung_jawab || '-')}</strong></td>
              <td>${esc(p.vendor_terpilih || '-')}</td>
              <td>${esc(p.tahap || '')}<br/><strong>${esc(p.status || '-')}</strong></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
      <div class="foot">
        <div style="font-size:10px;color:#64748b;">Dokumen resmi laporan pengadaan sarana prasarana SIM-HUMAS.</div>
        <div class="sign">
          <div>Malang, ${esc(tglCetak)}</div>
          <div style="font-weight:700;margin-top:2px;">Kepala Unit Media, Humas &amp; Sarpras</div>
          <div style="height:48px;"></div>
          <div style="font-weight:700;text-decoration:underline;">Fahmi Rahmatulloh Adzani, S.Pd.</div>
        </div>
      </div>
      </td></tr></tbody></table>
      <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };<\/script>
    </body></html>`);
    win.document.close();
  };
})();
