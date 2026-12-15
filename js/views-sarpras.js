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

  // Generator SVG QR Code Deterministik Ringan (zero external CDN)
  function makeQrSvg(code) {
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
  window.Views.inventaris = function () {
    const list = Store.data.inventaris || [];
    const total = list.length;
    const totalNilai = list.reduce(function (sum, a) { return sum + Number(a.harga || 0); }, 0);
    const baik = list.filter(a => a.kondisi === 'Baik').length;
    const ringan = list.filter(a => a.kondisi === 'Rusak Ringan').length;
    const sedang = list.filter(a => a.kondisi === 'Rusak Sedang').length;
    const berat = list.filter(a => a.kondisi === 'Rusak Berat').length;
    const pct = function (n) { return total ? Math.round((n / total) * 100) : 0; };
    const pBaik = pct(baik), pRingan = pct(ringan), pSedang = pct(sedang), pBerat = pct(berat);
    const circ = 289;
    const dBaik = total ? (baik / total) * circ : 0;
    const dRingan = total ? (ringan / total) * circ : 0;
    const dSedang = total ? (sedang / total) * circ : 0;
    const dBerat = total ? (berat / total) * circ : 0;

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SIM-HUMAS • SARANA &amp; PRASARANA</div>
            <h1 class="page-title">Inventaris &amp; Manajemen Aset Kampus</h1>
            <p class="page-sub">Pendataan aset terpusat, kode inventaris otomatis, label QR Code, kondisi barang, dan stock opname.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('inventaris-aset.csv', Store.data.inventaris)">${icon('download')} Ekspor Excel / CSV</button>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.openStockOpnameModal()">${icon('check-square')} Mulai Stock Opname</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openCameraAddAsetModal()">${icon('camera')} Input via Kamera</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddAsetModal()">${icon('plus')} Tambah Aset Baru</button>
          </div>
        </div>

        <div class="grid grid-5 mb-24">
          <div class="card card-navy stat-card">
            <span class="stat-label" style="color:rgba(255,255,255,0.75);">Total Aset</span>
            <div class="stat-val tabular">${total} <small style="font-size:14px;">Unit</small></div>
            <small style="color:var(--gold);">Total Nilai: ${rp(totalNilai)}</small>
          </div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Baik</span><span class="pill pill-ok">${pBaik}%</span></div><div class="stat-val tabular">${baik}</div><div class="prog-track"><div class="prog-fill" style="width:${pBaik}%;background:#15803D;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Ringan</span><span class="pill pill-warn">${pRingan}%</span></div><div class="stat-val tabular">${ringan}</div><div class="prog-track"><div class="prog-fill" style="width:${pRingan}%;background:#D97706;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Sedang</span><span class="pill pill-warn">${pSedang}%</span></div><div class="stat-val tabular">${sedang}</div><div class="prog-track"><div class="prog-fill" style="width:${pSedang}%;background:#EA580C;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Berat</span><span class="pill pill-err">${pBerat}%</span></div><div class="stat-val tabular">${berat}</div><div class="prog-track"><div class="prog-fill" style="width:${pBerat}%;background:#B42318;"></div></div></div>
        </div>

        <div class="grid grid-3-2 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Distribusi Kondisi Aset</h2><small style="color:var(--text-muted);">Pembaruan terakhir: Hari ini</small></div>
            <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">
              <svg width="140" height="140" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="46" fill="none" stroke="var(--border)" stroke-width="16"/>
                ${total ? `
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#166534" stroke-width="16" stroke-dasharray="${dBaik} ${circ}" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#CA8A04" stroke-width="16" stroke-dasharray="${dRingan} ${circ}" stroke-dashoffset="${-dBaik}" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#C2410C" stroke-width="16" stroke-dasharray="${dSedang} ${circ}" stroke-dashoffset="${-(dBaik + dRingan)}" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#B42318" stroke-width="16" stroke-dasharray="${dBerat} ${circ}" stroke-dashoffset="${-(dBaik + dRingan + dSedang)}" transform="rotate(-90 60 60)"/>
                ` : ''}
                <text x="60" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${total}</text>
                <text x="60" y="73" text-anchor="middle" font-size="10" fill="var(--text-muted)">Total Unit</text>
              </svg>
              <div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:210px;">
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Baik</span><strong>${baik} Unit (${pBaik}%)</strong></div>
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Ringan</span><strong>${ringan} Unit (${pRingan}%)</strong></div>
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Sedang</span><strong>${sedang} Unit (${pSedang}%)</strong></div>
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Berat</span><strong>${berat} Unit (${pBerat}%)</strong></div>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div>
                  <h3 style="margin:0 0 4px;">Pindai &amp; Cetak Label QR Aset</h3>
                  <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Verifikasi kondisi fisik dan lokasi penempatan aset secara instan.</p>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;">
                  <button type="button" class="btn btn-gold btn-sm" onclick="Views.openQrScannerModal()">${icon('camera')} Pindai QR</button>
                  <button type="button" class="btn btn-navy btn-sm" onclick="Store.data.inventaris[0] ? Views.openAsetQR(Store.data.inventaris[0].kode_aset) : App.toast('Belum ada aset untuk dicetak QR-nya.','warn')">${icon('qr')} Lihat QR</button>
                </div>
              </div>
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

        <div class="sec-head">
          <h2 class="sec-title">Daftar Aset Terinventarisasi</h2>
          <small style="color:var(--text-muted);">Menampilkan ${list.length} sampel aktif</small>
        </div>

        <div class="filter-bar">
          <input type="search" class="input" id="asetSearch" placeholder="Cari kode, nama barang, atau lokasi..." oninput="Views.renderAsetRows()" />
          <select class="select" id="asetKondisiFilter" onchange="Views.renderAsetRows()">
            <option value="">Semua Kondisi</option>
            <option>Baik</option><option>Rusak Ringan</option><option>Rusak Sedang</option><option>Rusak Berat</option>
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Kode Inventaris</th><th>Nama Barang</th><th>Lokasi Penempatan</th><th>Tahun &amp; Harga</th><th>Kondisi</th><th>Penanggung Jawab</th><th>Aksi</th></tr>
            </thead>
            <tbody id="asetTableBody"></tbody>
          </table>
        </div>

        <!-- Daftar Ruangan & Barang yang Ditempatkan (Acuan Lokasi Inventaris) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head">
            <div>
              <h2 class="sec-title">Daftar Ruangan &amp; Inventaris Terpasang (${ruangList.length} Ruangan)</h2>
              <small style="color:var(--text-muted);">Ruangan ini menjadi acuan pilihan lokasi saat menambah aset inventaris, lengkap dengan kondisi barang di dalamnya.</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Ruangan')">${icon('plus')} Tambah Ruangan</button>
          </div>
          ${ruangList.length ? `
            <div class="grid grid-2" style="gap:14px;">
              ${ruangList.map(r => {
                const itemsInRoom = (d.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase());
                return `
                  <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                      <div>
                        <strong style="font-size:15px;">${esc(r.nama)}</strong>
                        <small style="display:block;color:var(--text-muted);">${esc(r.lokasi || '-')} • Kapasitas: ${esc(r.kapasitas || '-')} org</small>
                      </div>
                      <div style="display:flex;gap:6px;align-items:center;">
                        ${pill(r.status || 'Tersedia')}
                        <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openEditFasilitasModal('${esc(r.id)}')" title="Edit ruangan">${icon('edit')} Edit</button>
                        ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteFasilitas('${esc(r.id)}')" title="Hapus ruangan">${icon('trash')}</button>` : ''}
                      </div>
                    </div>
                    <div style="border-top:1px solid var(--border-light);padding-top:8px;margin-top:8px;">
                      <small style="font-weight:700;color:var(--text-secondary);display:block;margin-bottom:6px;">Barang di Ruangan Ini (${itemsInRoom.length}):</small>
                      ${itemsInRoom.length ? itemsInRoom.map(a => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:4px 0;">
                          <span>• <strong>${esc(a.nama)}</strong> <small style="color:var(--text-muted);">(${esc(a.kode_aset)})</small></span>
                          ${pill(a.kondisi)}
                        </div>
                      `).join('') : '<small style="color:var(--text-muted);">Belum ada barang inventaris ditempatkan di ruangan ini.</small>'}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">Belum ada ruangan terdaftar. Klik <strong>Tambah Ruangan</strong> untuk mulai membuat data ruangan.</div>'}
        </div>
      </div>
    `;
  };

  window.Views.openAddFasilitasModal = function (defaultJenis) {
    const j = defaultJenis || 'Ruangan';
    App.openModal('Tambah Ruangan / Fasilitas Baru', `
      <form id="frmFas" onsubmit="Views.saveNewFasilitas(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="fasJenis" required><option value="Ruangan" ${j === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${j === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="fasStatus"><option value="Tersedia">Tersedia</option><option value="Pemeliharaan">Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="fasNama" required placeholder="Contoh: Ruang Studio Media / Aula Utama"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="fasLok" required placeholder="Contoh: Gedung Rektorat Lt. 2"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="fasKap" required value="30" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmFas').requestSubmit()">Simpan</button>`);
  };

  window.Views.saveNewFasilitas = function (e) {
    e.preventDefault();
    const item = {
      id: 'FAS-' + Date.now().toString().slice(-5),
      nama: document.getElementById('fasNama').value.trim(),
      jenis: document.getElementById('fasJenis').value,
      lokasi: document.getElementById('fasLok').value.trim(),
      kapasitas: Number(document.getElementById('fasKap').value || 1),
      jumlah_unit: Number(document.getElementById('fasKap').value || 1),
      layak_pakai: Number(document.getElementById('fasKap').value || 1),
      status: document.getElementById('fasStatus').value,
      jeda_menit: 30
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
    App.openModal('Edit Ruangan / Fasilitas — ' + f.nama, `
      <form id="frmEditFas" onsubmit="Views.saveEditedFasilitas(event, '${esc(f.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="edFasJenis" required><option value="Ruangan" ${f.jenis === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${f.jenis === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="edFasStatus"><option value="Tersedia" ${f.status === 'Tersedia' || f.status === 'Aktif' ? 'selected' : ''}>Tersedia</option><option value="Pemeliharaan" ${f.status === 'Pemeliharaan' ? 'selected' : ''}>Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="edFasNama" required value="${esc(f.nama)}"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="edFasLok" required value="${esc(f.lokasi || '')}"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="edFasKap" required value="${Number(f.kapasitas || f.jumlah_unit || 1)}" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditFas').requestSubmit()">Simpan Perubahan</button>`);
  };

  window.Views.saveEditedFasilitas = function (e, id) {
    e.preventDefault();
    const oldItem = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const oldNama = oldItem ? oldItem.nama : '';
    const kap = Number(document.getElementById('edFasKap').value || 1);
    const patch = {
      id: id,
      nama: document.getElementById('edFasNama').value.trim(),
      jenis: document.getElementById('edFasJenis').value,
      lokasi: document.getElementById('edFasLok').value.trim(),
      kapasitas: kap,
      jumlah_unit: kap,
      status: document.getElementById('edFasStatus').value
    };
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(function (x) { return x.id === id; });
      if (f) Object.assign(f, patch);
      if (oldNama && patch.nama && oldNama !== patch.nama) {
        (s.inventaris || []).forEach(function (a) {
          if (String(a.lokasi || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            a.lokasi = patch.nama;
          }
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Perubahan "' + patch.nama + '" disimpan.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.update', patch).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.deleteFasilitas = function (id) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus fasilitas.', 'err');
    if (!confirm('Hapus ruangan / fasilitas ini secara permanen?')) return;
    Store.mutate(function (s) {
      s.fasilitas = (s.fasilitas || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Ruangan / fasilitas dihapus.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.delete', { id: id }).catch(function () {});
    }
  };

  window.Views.renderAsetRows = function () {
    const tbody = document.getElementById('asetTableBody');
    if (!tbody) return;
    const q = (document.getElementById('asetSearch')?.value || '').toLowerCase();
    const knd = document.getElementById('asetKondisiFilter')?.value || '';
    const rows = Store.data.inventaris.filter(a => {
      if (knd && a.kondisi !== knd) return false;
      if (q && !(a.kode_aset + ' ' + a.nama + ' ' + a.lokasi + ' ' + a.penanggung_jawab).toLowerCase().includes(q)) return false;
      return true;
    });
    tbody.innerHTML = rows.map(a => `
      <tr>
        <td class="tabular"><strong style="background:var(--bg-subtle);padding:4px 8px;border-radius:6px;">${esc(a.kode_aset)}</strong></td>
        <td><strong>${esc(a.nama)}</strong><small style="display:block;color:var(--text-muted);">${esc(a.kategori)}</small></td>
        <td>${esc(a.lokasi)}</td>
        <td class="tabular"><strong>${rp(a.harga)}</strong><small style="display:block;color:var(--text-muted);">Tahun ${esc(a.tahun)}</small></td>
        <td>${pill(a.kondisi)}</td>
        <td>${esc(a.penanggung_jawab)}</td>
        <td>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAsetQR('${esc(a.kode_aset)}')">${icon('qr')} QR</button>
            ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:4px 9px;font-size:11.5px;border-radius:7px;" onclick="Views.deleteAset('${esc(a.kode_aset)}')" title="Hapus aset permanen">${icon('trash')} Hapus</button>` : ''}
          </div>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Tidak ada data aset.</td></tr>';
  };

  window.Views.deleteAset = async function (kode) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus aset.', 'err');
    if (!confirm('Hapus permanen aset ' + kode + ' dari inventaris?')) return;
    Store.mutate(function (s) {
      s.inventaris = (s.inventaris || []).filter(function (x) { return x.kode_aset !== kode; });
    });
    Views.renderAsetRows();
    App.toast('Aset ' + kode + ' dihapus.', 'ok');
    if (API.isLive) {
      API.call('aset.delete', { kode_aset: kode }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.openAsetQR = function (kode) {
    const a = Store.data.inventaris.find(x => x.kode_aset === kode);
    if (!a) return;
    App.openModal('Label QR Inventaris — ' + a.kode_aset, `
      <div style="text-align:center;">
        ${makeQrSvg(a.kode_aset)}
        <h3 style="margin:12px 0 4px;">${esc(a.nama)}</h3>
        <div class="tabular" style="font-weight:800;color:var(--navy);margin-bottom:6px;">${esc(a.kode_aset)}</div>
        <small style="color:var(--text-secondary);display:block;margin-bottom:12px;">${esc(a.lokasi)} • PJ: ${esc(a.penanggung_jawab)}</small>
        ${pill(a.kondisi)}
      </div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button><button class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Cetak Label QR</button>`);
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
    const code = String(raw || '').trim().toUpperCase();
    if (!code) return App.toast('Masukkan atau pindai kode aset terlebih dahulu.', 'warn');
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

  window.Views.openStockOpnameModal = function () {
    const list = Store.data.inventaris || [];
    if (!list.length) return App.toast('Belum ada data aset untuk dilakukan Stock Opname.', 'warn');
    App.openModal('Stock Opname & Verifikasi Fisik Aset (' + list.length + ' Unit)', `
      <p style="margin:0 0 12px;font-size:13px;color:var(--text-secondary);">Cocokkan kondisi fisik tiap barang dengan catatan sistem, lalu simpan untuk memperbarui status inventaris.</p>
      <div style="max-height:55vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
        ${list.map(a => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);flex-wrap:wrap;">
            <div style="min-width:180px;flex:1;">
              <strong style="font-size:13.5px;">${esc(a.kode_aset)} — ${esc(a.nama)}</strong>
              <small style="display:block;color:var(--text-muted);">${esc(a.lokasi)} • PJ: ${esc(a.penanggung_jawab)}</small>
            </div>
            <select class="select so-kondisi-sel" data-kode="${esc(a.kode_aset)}" style="width:165px;height:34px;font-size:12.5px;">
              ${['Baik', 'Rusak Ringan', 'Rusak Sedang', 'Rusak Berat'].map(k => `<option ${k === a.kondisi ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
        `).join('')}
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="Views.saveStockOpname()">${icon('check')} Simpan Hasil Stock Opname</button>
    `);
  };

  window.Views.saveStockOpname = function () {
    const sels = document.querySelectorAll('.so-kondisi-sel');
    let changed = 0;
    sels.forEach(function (sel) {
      const kode = sel.getAttribute('data-kode');
      const newK = sel.value;
      const item = (Store.data.inventaris || []).find(function (x) { return x.kode_aset === kode; });
      if (item && item.kondisi !== newK) {
        changed++;
        Store.mutate(function (s) {
          const t = (s.inventaris || []).find(function (x) { return x.kode_aset === kode; });
          if (t) t.kondisi = newK;
        });
        if (API.isLive) {
          API.call('aset.update', { kode_aset: kode, kondisi: newK, lokasi: item.lokasi, penanggung_jawab: item.penanggung_jawab }).catch(function () {});
        }
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Stock Opname selesai! ' + changed + ' aset diperbarui kondisinya.', 'ok');
  };

  window.Views.openPenghapusanModal = function () {
    const list = Store.data.inventaris || [];
    if (!list.length) return App.toast('Belum ada data aset yang dapat diusulkan penghapusannya.', 'warn');
    const sorted = list.slice().sort(function (a, b) {
      const w = function (k) { return k === 'Rusak Berat' ? 0 : (k === 'Rusak Sedang' ? 1 : 2); };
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
    const katOpts = ['Elektronik & IT', 'Audio Visual', 'Pendingin Ruangan', 'Furnitur Kantor', 'Kendaraan & Operasional', 'Peralatan Lainnya'];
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
          <div class="form-group"><label class="form-label">Nama Barang *</label><input class="input" id="asNama" required value="${esc(ai.nama || '')}" placeholder="Contoh: Kamera Sony A6000"/></div>
          <div class="form-group"><label class="form-label">Merk / Tipe / No. Seri *</label><input class="input" id="asSeri" required value="${esc(ai.merk_seri || '')}" placeholder="Contoh: Sony ILCE-6000 / SN-8821"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori *</label><select class="select" id="asKat">${katOpts.map(k => `<option ${ai.kategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Kondisi Fisik *</label><select class="select" id="asKond"><option>Baik</option><option>Rusak Ringan</option><option>Rusak Sedang</option><option>Rusak Berat</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Lokasi Penempatan (Ruangan) *</label>
            ${(() => {
              const ruangOpts = (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan');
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
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Harga Perolehan (Rp)</label><input type="number" class="input" id="asHarga" value="${Number(ai.harga || 0)}" min="0"/></div>
          <div class="form-group"><label class="form-label">Sumber Perolehan</label><select class="select" id="asSumber"><option>Anggaran Kampus</option><option>Yayasan</option><option>Hibah / Bantuan</option><option>Swadaya Unit</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Penanggung Jawab *</label><input class="input" id="asPj" required value="${esc((Store.user && Store.user.nama) || 'Staf Sarpras')}"/></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmAset').requestSubmit()">Simpan &amp; Buat QR</button>`);
  };

  window.Views.saveNewAset = function (e) {
    e.preventDefault();
    const yr = Number(document.getElementById('asTahun')?.value || new Date().getFullYear());
    const kode = 'INV-' + yr + '-' + String(Store.data.inventaris.length + 1).padStart(3, '0');
    const seri = document.getElementById('asSeri')?.value.trim() || '';
    const sumber = document.getElementById('asSumber')?.value || '';
    const fotoData = document.getElementById('asFotoData')?.value || '';
    const rawLok = document.getElementById('asLok').value.trim();
    const finalLok = rawLok === '__LAIN__' ? (document.getElementById('asLokCustom')?.value.trim() || '-') : rawLok;
    const item = {
      kode_aset: kode,
      nama: document.getElementById('asNama').value.trim(),
      kategori: document.getElementById('asKat').value,
      kondisi: document.getElementById('asKond').value,
      lokasi: finalLok,
      tahun: yr,
      harga: Number(document.getElementById('asHarga').value || 0),
      penanggung_jawab: document.getElementById('asPj').value.trim(),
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
              </div>
            `).join('')}
          </div>
          </div>
        </div>

        <!-- Daftar Ruangan & Barang yang Ditempatkan (Acuan Lokasi Inventaris) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head">
            <div>
              <h2 class="sec-title">Daftar Ruangan &amp; Inventaris Terpasang (${ruangList.length} Ruangan)</h2>
              <small style="color:var(--text-muted);">Ruangan ini menjadi acuan pilihan lokasi saat menambah aset inventaris, lengkap dengan kondisi barang di dalamnya.</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Ruangan')">${icon('plus')} Tambah Ruangan</button>
          </div>
          ${ruangList.length ? `
            <div class="grid grid-2" style="gap:14px;">
              ${ruangList.map(r => {
                const itemsInRoom = (d.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase());
                return `
                  <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                      <div>
                        <strong style="font-size:15px;">${esc(r.nama)}</strong>
                        <small style="display:block;color:var(--text-muted);">${esc(r.lokasi || '-')} • Kapasitas: ${esc(r.kapasitas || '-')} org</small>
                      </div>
                      <div style="display:flex;gap:6px;align-items:center;">
                        ${pill(r.status || 'Tersedia')}
                        <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openEditFasilitasModal('${esc(r.id)}')" title="Edit ruangan">${icon('edit')} Edit</button>
                        ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteFasilitas('${esc(r.id)}')" title="Hapus ruangan">${icon('trash')}</button>` : ''}
                      </div>
                    </div>
                    <div style="border-top:1px solid var(--border-light);padding-top:8px;margin-top:8px;">
                      <small style="font-weight:700;color:var(--text-secondary);display:block;margin-bottom:6px;">Barang di Ruangan Ini (${itemsInRoom.length}):</small>
                      ${itemsInRoom.length ? itemsInRoom.map(a => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:4px 0;">
                          <span>• <strong>${esc(a.nama)}</strong> <small style="color:var(--text-muted);">(${esc(a.kode_aset)})</small></span>
                          ${pill(a.kondisi)}
                        </div>
                      `).join('') : '<small style="color:var(--text-muted);">Belum ada barang inventaris ditempatkan di ruangan ini.</small>'}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">Belum ada ruangan terdaftar. Klik <strong>Tambah Ruangan</strong> untuk mulai membuat data ruangan.</div>'}
        </div>
      </div>
    `;
  };

  window.Views.openAddFasilitasModal = function (defaultJenis) {
    const j = defaultJenis || 'Ruangan';
    App.openModal('Tambah Ruangan / Fasilitas Baru', `
      <form id="frmFas" onsubmit="Views.saveNewFasilitas(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="fasJenis" required><option value="Ruangan" ${j === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${j === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="fasStatus"><option value="Tersedia">Tersedia</option><option value="Pemeliharaan">Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="fasNama" required placeholder="Contoh: Ruang Studio Media / Aula Utama"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="fasLok" required placeholder="Contoh: Gedung Rektorat Lt. 2"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="fasKap" required value="30" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmFas').requestSubmit()">Simpan</button>`);
  };

  window.Views.saveNewFasilitas = function (e) {
    e.preventDefault();
    const item = {
      id: 'FAS-' + Date.now().toString().slice(-5),
      nama: document.getElementById('fasNama').value.trim(),
      jenis: document.getElementById('fasJenis').value,
      lokasi: document.getElementById('fasLok').value.trim(),
      kapasitas: Number(document.getElementById('fasKap').value || 1),
      jumlah_unit: Number(document.getElementById('fasKap').value || 1),
      layak_pakai: Number(document.getElementById('fasKap').value || 1),
      status: document.getElementById('fasStatus').value,
      jeda_menit: 30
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
    App.openModal('Edit Ruangan / Fasilitas — ' + f.nama, `
      <form id="frmEditFas" onsubmit="Views.saveEditedFasilitas(event, '${esc(f.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="edFasJenis" required><option value="Ruangan" ${f.jenis === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${f.jenis === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="edFasStatus"><option value="Tersedia" ${f.status === 'Tersedia' || f.status === 'Aktif' ? 'selected' : ''}>Tersedia</option><option value="Pemeliharaan" ${f.status === 'Pemeliharaan' ? 'selected' : ''}>Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="edFasNama" required value="${esc(f.nama)}"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="edFasLok" required value="${esc(f.lokasi || '')}"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="edFasKap" required value="${Number(f.kapasitas || f.jumlah_unit || 1)}" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditFas').requestSubmit()">Simpan Perubahan</button>`);
  };

  window.Views.saveEditedFasilitas = function (e, id) {
    e.preventDefault();
    const oldItem = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const oldNama = oldItem ? oldItem.nama : '';
    const kap = Number(document.getElementById('edFasKap').value || 1);
    const patch = {
      id: id,
      nama: document.getElementById('edFasNama').value.trim(),
      jenis: document.getElementById('edFasJenis').value,
      lokasi: document.getElementById('edFasLok').value.trim(),
      kapasitas: kap,
      jumlah_unit: kap,
      status: document.getElementById('edFasStatus').value
    };
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(function (x) { return x.id === id; });
      if (f) Object.assign(f, patch);
      if (oldNama && patch.nama && oldNama !== patch.nama) {
        (s.inventaris || []).forEach(function (a) {
          if (String(a.lokasi || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            a.lokasi = patch.nama;
          }
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Perubahan "' + patch.nama + '" disimpan.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.update', patch).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.deleteFasilitas = function (id) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus fasilitas.', 'err');
    if (!confirm('Hapus ruangan / fasilitas ini secara permanen?')) return;
    Store.mutate(function (s) {
      s.fasilitas = (s.fasilitas || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Ruangan / fasilitas dihapus.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.delete', { id: id }).catch(function () {});
    }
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

  // --------------------------------------------------------------------------
  // 3. JADWAL & BOOKING FASILITAS (Sesuai Stitch #2)
  // --------------------------------------------------------------------------
  let _selectedRuang = 'Aula Utama';

  window.Views.booking = function () {
    const ruangList = Store.data.fasilitas.filter(f => f.jenis === 'Ruangan');
    const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const slots = ['08:00 - 10:00', '10:30 - 12:30', '13:30 - 15:30', '16:00 - 18:00'];

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">KALENDER SUMBER DAYA MINGGUAN • MODE PEMOHON</div>
            <h1 class="page-title">Jadwal &amp; Ketersediaan Fasilitas</h1>
            <p class="page-sub">Pantau ketersediaan ruangan dan peralatan kampus secara waktu nyata beserta jeda persiapan 30 menit.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${Store.canAccess('kelola-fasilitas') ? `<a href="#/kelola-fasilitas" class="btn btn-navy btn-sm">${icon('settings')} Kelola Fasilitas &amp; Stok (Staf)</a>` : ''}
            <span class="pill pill-ok">● Disetujui</span>
            <span class="pill pill-warn">● Menunggu</span>
            <span class="pill pill-info">● Internal</span>
            <span class="pill pill-err">● Pemeliharaan</span>
          </div>
        </div>

        <div class="grid grid-3 mb-24">
          <div class="card">
            <label class="form-label">Pilih Ruangan</label>
            <select class="select" onchange="Views.setBookingRuang(this.value)">
              ${ruangList.map(r => `<option value="${esc(r.nama)}" ${r.nama === _selectedRuang ? 'selected' : ''}>${esc(r.nama)} (Kapasitas ${r.kapasitas})</option>`).join('')}
            </select>
          </div>
          <div class="card" style="display:flex;align-items:center;justify-content:space-between;">
            <div><small style="color:var(--text-muted);display:block;">Ketersediaan Peralatan AV</small><strong>Mikrofon Nirkabel</strong><small style="display:block;color:var(--text-secondary);">1 dari 2 unit tersedia</small></div>
            <span class="pill pill-warn">1 / 2</span>
          </div>
          <div class="card card-navy" style="display:flex;align-items:center;justify-content:space-between;">
            <div><small style="color:var(--gold);display:block;">STANDAR JEDA OPERASIONAL</small><strong>Persiapan &amp; Pembersihan</strong><small style="display:block;">Setup 30 menit • Clearing 30 menit</small></div>
            ${icon('clock')}
          </div>
        </div>

        <div class="card mb-24">
          <div class="sec-head">
            <h2 class="sec-title">Jadwal Mingguan — ${esc(_selectedRuang)}</h2>
            <small style="color:var(--text-muted);">Klik slot <strong>Tersedia</strong> untuk langsung mengajukan booking</small>
          </div>
          <div class="table-wrap">
          <div class="cal-grid">
            <div class="cal-head">Waktu</div>
            ${days.map(d => `<div class="cal-head">${d}</div>`).join('')}
            ${slots.map(slot => `
              <div class="cal-head tabular" style="display:flex;align-items:center;justify-content:center;">${slot}</div>
              ${days.map(day => {
                const match = Store.data.booking.find(b => b.fasilitas === _selectedRuang && b.hari === day && b.slot_jam === slot);
                if (!match) {
                  return `<div class="cal-slot avail" onclick="Views.openBookSlotModal('${esc(_selectedRuang)}','${day}','${slot}')"><strong>Tersedia</strong><small style="color:var(--text-muted);">Klik untuk pesan</small></div>`;
                }
                const cls = match.status === 'Disetujui' ? 'booked' : match.status === 'Menunggu' ? 'pending' : match.status === 'Pemeliharaan' ? 'maint' : 'internal';
                return `<div class="cal-slot ${cls}"><strong>${esc(match.status)}</strong><small>${esc(match.keperluan)}</small></div>`;
              }).join('')}
            `).join('')}
          </div>
          </div>
        </div>

        <!-- Daftar Ruangan & Barang yang Ditempatkan (Acuan Lokasi Inventaris) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head">
            <div>
              <h2 class="sec-title">Daftar Ruangan &amp; Inventaris Terpasang (${ruangList.length} Ruangan)</h2>
              <small style="color:var(--text-muted);">Ruangan ini menjadi acuan pilihan lokasi saat menambah aset inventaris, lengkap dengan kondisi barang di dalamnya.</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Ruangan')">${icon('plus')} Tambah Ruangan</button>
          </div>
          ${ruangList.length ? `
            <div class="grid grid-2" style="gap:14px;">
              ${ruangList.map(r => {
                const itemsInRoom = (d.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase());
                return `
                  <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                      <div>
                        <strong style="font-size:15px;">${esc(r.nama)}</strong>
                        <small style="display:block;color:var(--text-muted);">${esc(r.lokasi || '-')} • Kapasitas: ${esc(r.kapasitas || '-')} org</small>
                      </div>
                      <div style="display:flex;gap:6px;align-items:center;">
                        ${pill(r.status || 'Tersedia')}
                        <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openEditFasilitasModal('${esc(r.id)}')" title="Edit ruangan">${icon('edit')} Edit</button>
                        ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteFasilitas('${esc(r.id)}')" title="Hapus ruangan">${icon('trash')}</button>` : ''}
                      </div>
                    </div>
                    <div style="border-top:1px solid var(--border-light);padding-top:8px;margin-top:8px;">
                      <small style="font-weight:700;color:var(--text-secondary);display:block;margin-bottom:6px;">Barang di Ruangan Ini (${itemsInRoom.length}):</small>
                      ${itemsInRoom.length ? itemsInRoom.map(a => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:4px 0;">
                          <span>• <strong>${esc(a.nama)}</strong> <small style="color:var(--text-muted);">(${esc(a.kode_aset)})</small></span>
                          ${pill(a.kondisi)}
                        </div>
                      `).join('') : '<small style="color:var(--text-muted);">Belum ada barang inventaris ditempatkan di ruangan ini.</small>'}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">Belum ada ruangan terdaftar. Klik <strong>Tambah Ruangan</strong> untuk mulai membuat data ruangan.</div>'}
        </div>
      </div>
    `;
  };

  window.Views.openAddFasilitasModal = function (defaultJenis) {
    const j = defaultJenis || 'Ruangan';
    App.openModal('Tambah Ruangan / Fasilitas Baru', `
      <form id="frmFas" onsubmit="Views.saveNewFasilitas(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="fasJenis" required><option value="Ruangan" ${j === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${j === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="fasStatus"><option value="Tersedia">Tersedia</option><option value="Pemeliharaan">Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="fasNama" required placeholder="Contoh: Ruang Studio Media / Aula Utama"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="fasLok" required placeholder="Contoh: Gedung Rektorat Lt. 2"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="fasKap" required value="30" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmFas').requestSubmit()">Simpan</button>`);
  };

  window.Views.saveNewFasilitas = function (e) {
    e.preventDefault();
    const item = {
      id: 'FAS-' + Date.now().toString().slice(-5),
      nama: document.getElementById('fasNama').value.trim(),
      jenis: document.getElementById('fasJenis').value,
      lokasi: document.getElementById('fasLok').value.trim(),
      kapasitas: Number(document.getElementById('fasKap').value || 1),
      jumlah_unit: Number(document.getElementById('fasKap').value || 1),
      layak_pakai: Number(document.getElementById('fasKap').value || 1),
      status: document.getElementById('fasStatus').value,
      jeda_menit: 30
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
    App.openModal('Edit Ruangan / Fasilitas — ' + f.nama, `
      <form id="frmEditFas" onsubmit="Views.saveEditedFasilitas(event, '${esc(f.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="edFasJenis" required><option value="Ruangan" ${f.jenis === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${f.jenis === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="edFasStatus"><option value="Tersedia" ${f.status === 'Tersedia' || f.status === 'Aktif' ? 'selected' : ''}>Tersedia</option><option value="Pemeliharaan" ${f.status === 'Pemeliharaan' ? 'selected' : ''}>Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="edFasNama" required value="${esc(f.nama)}"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="edFasLok" required value="${esc(f.lokasi || '')}"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="edFasKap" required value="${Number(f.kapasitas || f.jumlah_unit || 1)}" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditFas').requestSubmit()">Simpan Perubahan</button>`);
  };

  window.Views.saveEditedFasilitas = function (e, id) {
    e.preventDefault();
    const oldItem = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const oldNama = oldItem ? oldItem.nama : '';
    const kap = Number(document.getElementById('edFasKap').value || 1);
    const patch = {
      id: id,
      nama: document.getElementById('edFasNama').value.trim(),
      jenis: document.getElementById('edFasJenis').value,
      lokasi: document.getElementById('edFasLok').value.trim(),
      kapasitas: kap,
      jumlah_unit: kap,
      status: document.getElementById('edFasStatus').value
    };
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(function (x) { return x.id === id; });
      if (f) Object.assign(f, patch);
      if (oldNama && patch.nama && oldNama !== patch.nama) {
        (s.inventaris || []).forEach(function (a) {
          if (String(a.lokasi || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            a.lokasi = patch.nama;
          }
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Perubahan "' + patch.nama + '" disimpan.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.update', patch).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.deleteFasilitas = function (id) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus fasilitas.', 'err');
    if (!confirm('Hapus ruangan / fasilitas ini secara permanen?')) return;
    Store.mutate(function (s) {
      s.fasilitas = (s.fasilitas || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Ruangan / fasilitas dihapus.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.delete', { id: id }).catch(function () {});
    }
  };

  window.Views.setBookingRuang = function (r) { _selectedRuang = r; App.rerenderActive(); };
  window.Views.openBookSlotModal = function (ruang, hari, slot) {
    const u = Store.user;
    App.openModal('Ajukan Booking — ' + ruang, `
      <div style="background:var(--bg-subtle);padding:10px 12px;border-radius:8px;margin-bottom:14px;font-size:13px;">
        <strong>✅ Slot Tersedia: ${esc(ruang)}</strong> • ${esc(hari)} • Pukul <strong>${esc(slot)}</strong>
      </div>
      <form id="frmBook" onsubmit="Views.confirmBooking(event,'${esc(ruang)}','${esc(hari)}','${esc(slot)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Pemohon *</label><input class="input" id="bkNama" value="${esc(u ? u.nama : '')}" required placeholder="Nama penanggung jawab"/></div>
          <div class="form-group"><label class="form-label">Kategori Pemohon</label><select class="select" id="bkKatPemohon"><option ${Store.role==='Mahasiswa'?'selected':''}>Mahasiswa</option><option ${Store.role==='Dosen & Tendik'?'selected':''}>Dosen &amp; Tendik</option><option ${!u?'selected':''}>Eksternal</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Organisasi / Unit / Instansi *</label><input class="input" id="bkUnit" value="${esc(u ? String(u.unit || '').replace(/^\[[^\]]+\]\s*/, '') : '')}" required placeholder="Contoh: BEM FT / SMA Negeri 1"/></div>
          <div class="form-group"><label class="form-label">No. WhatsApp Pemohon *</label><input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="bkHp" required placeholder="081234567890"/></div>
        </div>
        <div class="form-group"><label class="form-label">Keperluan Kegiatan *</label><input class="input" id="bkKep" required placeholder="Contoh: Seminar / Rapat Kerja"/></div>
        <div class="form-group"><label class="form-label">Peralatan Tambahan</label><input class="input" id="bkAlat" placeholder="Proyektor, Mikrofon Nirkabel"/></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmBook').requestSubmit()">Kirim Booking &amp; Buat Tiket</button>`);
  };

  window.Views.confirmBooking = function (e, ruang, hari, slot) {
    e.preventDefault();
    const nama = document.getElementById('bkNama').value.trim();
    const katP = document.getElementById('bkKatPemohon').value;
    const rawUnit = document.getElementById('bkUnit').value.trim();
    const hp = document.getElementById('bkHp').value.trim();
    const kep = document.getElementById('bkKep').value.trim();
    const alat = document.getElementById('bkAlat').value.trim() || '-';
    const seq = String(Store.data.tiket.length + 150).padStart(4, '0');
    const noTiket = 'SH-2026-' + seq;
    const noAgenda = 'AG-' + seq;
    const tgl = new Date().toISOString().slice(0, 10);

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
      status: 'Menunggu'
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
      unit: '[' + katP + '] ' + rawUnit,
      judul: 'Booking ' + ruang + ' — ' + kep,
      deskripsi: 'Reservasi ' + ruang + ' (' + hari + ', ' + slot + '). Alat: ' + alat + ' (WA: ' + hp + ')',
      lokasi: ruang + ' • ' + hari + ', ' + slot,
      urgensi: 'Sedang',
      target_selesai: hari,
      pic: 'Staf Sarpras',
      status: 'Menunggu',
      created_at: new Date().toISOString()
    };

    Store.mutate(function (s) {
      s.booking.push(item);
      s.tiket.unshift(newTiket);
    });
    try { localStorage.setItem('simhumas:last_submitted', JSON.stringify(newTiket)); } catch (err) {}
    App.closeModal();
    App.rerenderActive();
    if (Store.token) API.call('booking.create', item).catch(function () {});
    else API.call('public.createTiket', { kategori_pemohon: katP, jenis_layanan: 'Peminjaman Ruangan', kategori: 'Sarpras', pemohon: nama, kontak: hp, hp: hp, unit: rawUnit, judul: newTiket.judul, lokasi: newTiket.lokasi, target_selesai: tgl, deskripsi: newTiket.deskripsi }).catch(function () {});
    setTimeout(function () { Views.openReceiptModal(newTiket); }, 80);
  };

  // --------------------------------------------------------------------------
  // 3B. KELOLA FASILITAS & STOK UNIT (Khusus Staf Sarpras & Admin — Stitch #9)
  // --------------------------------------------------------------------------
  let _staffBlockMode = 'Pemeliharaan';

  window.Views['kelola-fasilitas'] = function () {
    const d = Store.data;
    const ruangList = d.fasilitas.filter(f => f.jenis === 'Ruangan');
    const alatList = d.fasilitas.filter(f => f.jenis === 'Peralatan');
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
            <a href="#/booking" class="btn btn-outline btn-sm">${icon('eye')} Lihat Tampilan Pemohon</a>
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
                const cur = Number(a.layak_pakai ?? a.jumlah_unit ?? 0);
                const max = Number(a.jumlah_unit || 1);
                const pct = Math.min(100, Math.round((cur / max) * 100));
                return `
                  <div style="background:var(--bg-subtle);padding:14px 16px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:16px;">
                    <div style="flex:1;">
                      <strong style="font-size:14.5px;display:block;">${esc(a.nama)}</strong>
                      <small style="color:var(--text-secondary);display:block;margin-bottom:8px;">${esc(a.lokasi)} • Kapasitas Total: ${max} unit</small>
                      <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:var(--navy);"></div></div>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <button type="button" class="icon-btn" onclick="Views.adjustAlatStok('${esc(a.id)}', -1)">−</button>
                      <div style="min-width:44px;text-align:center;">
                        <strong class="tabular" style="font-size:18px;display:block;">${cur}</strong>
                        <small style="font-size:10.5px;color:var(--text-muted);">unit</small>
                      </div>
                      <button type="button" class="icon-btn" onclick="Views.adjustAlatStok('${esc(a.id)}', 1)">+</button>
                      ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:4px 8px;font-size:11px;border-radius:7px;" onclick="Views.deleteFasilitas('${esc(a.id)}')" title="Hapus fasilitas">${icon('trash')}</button>` : ''}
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
                <div class="grid grid-2">
                  <div class="form-group">
                    <label class="form-label">Hari</label>
                    <select class="select" id="sbHari"><option>Senin</option><option>Selasa</option><option>Rabu</option><option selected>Kamis</option><option>Jumat</option><option>Sabtu</option></select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Slot Waktu</label>
                    <select class="select" id="sbSlot"><option>08:00 - 10:00</option><option>10:30 - 12:30</option><option>13:30 - 15:30</option><option selected>16:00 - 18:00</option></select>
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

        <!-- Daftar Ruangan & Barang yang Ditempatkan (Acuan Lokasi Inventaris) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head">
            <div>
              <h2 class="sec-title">Daftar Ruangan &amp; Inventaris Terpasang (${ruangList.length} Ruangan)</h2>
              <small style="color:var(--text-muted);">Ruangan ini menjadi acuan pilihan lokasi saat menambah aset inventaris, lengkap dengan kondisi barang di dalamnya.</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Ruangan')">${icon('plus')} Tambah Ruangan</button>
          </div>
          ${ruangList.length ? `
            <div class="grid grid-2" style="gap:14px;">
              ${ruangList.map(r => {
                const itemsInRoom = (d.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase());
                return `
                  <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                      <div>
                        <strong style="font-size:15px;">${esc(r.nama)}</strong>
                        <small style="display:block;color:var(--text-muted);">${esc(r.lokasi || '-')} • Kapasitas: ${esc(r.kapasitas || '-')} org</small>
                      </div>
                      <div style="display:flex;gap:6px;align-items:center;">
                        ${pill(r.status || 'Tersedia')}
                        <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openEditFasilitasModal('${esc(r.id)}')" title="Edit ruangan">${icon('edit')} Edit</button>
                        ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteFasilitas('${esc(r.id)}')" title="Hapus ruangan">${icon('trash')}</button>` : ''}
                      </div>
                    </div>
                    <div style="border-top:1px solid var(--border-light);padding-top:8px;margin-top:8px;">
                      <small style="font-weight:700;color:var(--text-secondary);display:block;margin-bottom:6px;">Barang di Ruangan Ini (${itemsInRoom.length}):</small>
                      ${itemsInRoom.length ? itemsInRoom.map(a => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:4px 0;">
                          <span>• <strong>${esc(a.nama)}</strong> <small style="color:var(--text-muted);">(${esc(a.kode_aset)})</small></span>
                          ${pill(a.kondisi)}
                        </div>
                      `).join('') : '<small style="color:var(--text-muted);">Belum ada barang inventaris ditempatkan di ruangan ini.</small>'}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">Belum ada ruangan terdaftar. Klik <strong>Tambah Ruangan</strong> untuk mulai membuat data ruangan.</div>'}
        </div>
      </div>
    `;
  };

  window.Views.openAddFasilitasModal = function (defaultJenis) {
    const j = defaultJenis || 'Ruangan';
    App.openModal('Tambah Ruangan / Fasilitas Baru', `
      <form id="frmFas" onsubmit="Views.saveNewFasilitas(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="fasJenis" required><option value="Ruangan" ${j === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${j === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="fasStatus"><option value="Tersedia">Tersedia</option><option value="Pemeliharaan">Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="fasNama" required placeholder="Contoh: Ruang Studio Media / Aula Utama"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="fasLok" required placeholder="Contoh: Gedung Rektorat Lt. 2"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="fasKap" required value="30" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmFas').requestSubmit()">Simpan</button>`);
  };

  window.Views.saveNewFasilitas = function (e) {
    e.preventDefault();
    const item = {
      id: 'FAS-' + Date.now().toString().slice(-5),
      nama: document.getElementById('fasNama').value.trim(),
      jenis: document.getElementById('fasJenis').value,
      lokasi: document.getElementById('fasLok').value.trim(),
      kapasitas: Number(document.getElementById('fasKap').value || 1),
      jumlah_unit: Number(document.getElementById('fasKap').value || 1),
      layak_pakai: Number(document.getElementById('fasKap').value || 1),
      status: document.getElementById('fasStatus').value,
      jeda_menit: 30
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
    App.openModal('Edit Ruangan / Fasilitas — ' + f.nama, `
      <form id="frmEditFas" onsubmit="Views.saveEditedFasilitas(event, '${esc(f.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="edFasJenis" required><option value="Ruangan" ${f.jenis === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${f.jenis === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="edFasStatus"><option value="Tersedia" ${f.status === 'Tersedia' || f.status === 'Aktif' ? 'selected' : ''}>Tersedia</option><option value="Pemeliharaan" ${f.status === 'Pemeliharaan' ? 'selected' : ''}>Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="edFasNama" required value="${esc(f.nama)}"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="edFasLok" required value="${esc(f.lokasi || '')}"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="edFasKap" required value="${Number(f.kapasitas || f.jumlah_unit || 1)}" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditFas').requestSubmit()">Simpan Perubahan</button>`);
  };

  window.Views.saveEditedFasilitas = function (e, id) {
    e.preventDefault();
    const oldItem = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const oldNama = oldItem ? oldItem.nama : '';
    const kap = Number(document.getElementById('edFasKap').value || 1);
    const patch = {
      id: id,
      nama: document.getElementById('edFasNama').value.trim(),
      jenis: document.getElementById('edFasJenis').value,
      lokasi: document.getElementById('edFasLok').value.trim(),
      kapasitas: kap,
      jumlah_unit: kap,
      status: document.getElementById('edFasStatus').value
    };
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(function (x) { return x.id === id; });
      if (f) Object.assign(f, patch);
      if (oldNama && patch.nama && oldNama !== patch.nama) {
        (s.inventaris || []).forEach(function (a) {
          if (String(a.lokasi || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            a.lokasi = patch.nama;
          }
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Perubahan "' + patch.nama + '" disimpan.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.update', patch).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.deleteFasilitas = function (id) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus fasilitas.', 'err');
    if (!confirm('Hapus ruangan / fasilitas ini secara permanen?')) return;
    Store.mutate(function (s) {
      s.fasilitas = (s.fasilitas || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Ruangan / fasilitas dihapus.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.delete', { id: id }).catch(function () {});
    }
  };

  window.Views.setStaffBlockMode = function (m) { _staffBlockMode = m; App.rerenderActive(); };
  window.Views.adjustAlatStok = function (id, delta) {
    Store.mutate(function (s) {
      const f = s.fasilitas.find(x => x.id === id);
      if (!f) return;
      const max = Number(f.jumlah_unit || 1);
      const cur = Number(f.layak_pakai ?? max);
      f.layak_pakai = Math.max(0, Math.min(max, cur + delta));
    });
    App.rerenderActive();
    App.toast('Stok unit layak pakai diperbarui!', 'ok');
  };
  window.Views.saveStaffBlock = function (e) {
    e.preventDefault();
    const ruang = document.getElementById('sbRuang').value;
    const hari = document.getElementById('sbHari').value;
    const slot = document.getElementById('sbSlot').value;
    const alasan = document.getElementById('sbAlasan').value.trim();
    Store.mutate(function (s) {
      const idx = s.booking.findIndex(b => b.fasilitas === ruang && b.hari === hari && b.slot_jam === slot);
      const entry = {
        id: 'BLK-' + Date.now().toString().slice(-4),
        no_agenda: 'INT-' + Date.now().toString().slice(-3),
        fasilitas: ruang,
        hari: hari,
        tanggal: new Date().toISOString().slice(0, 10),
        slot_jam: slot,
        pemohon: (Store.user && Store.user.nama) || 'Staf Sarpras',
        unit: 'Sarpras',
        keperluan: alasan,
        status: _staffBlockMode
      };
      if (idx > -1) s.booking[idx] = entry;
      else s.booking.push(entry);
    });
    _selectedRuang = ruang;
    App.toast(_staffBlockMode + ' disimpan untuk ' + ruang + ' (' + hari + ' ' + slot + ')', 'ok');
    App.go('booking');
  };

  // --------------------------------------------------------------------------
  // 4. PROCUREMENT MANAGEMENT (Sesuai Stitch #22)
  // --------------------------------------------------------------------------
  window.Views.procurement = function () {
    const d = Store.data;
    const steps = ['01 Pengajuan', '02 Verifikasi', '03 Persetujuan', '04 Pembelian', '05 Penerimaan', '06 Arsip Faktur'];
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">PROCUREMENT MANAGEMENT • KHUSUS SARPRAS &amp; KEPALA UNIT</div>
            <h1 class="page-title">Pengadaan Barang &amp; Komparasi Vendor</h1>
            <p class="page-sub">Alur pengadaan 6 tahap, perbandingan penawaran harga vendor, persetujuan, hingga arsip nota &amp; faktur.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('pengadaan-sim-humas.csv', Store.data.pengadaan)">${icon('download')} Ekspor Arsip</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddProcModal()">${icon('plus')} Ajukan Kebutuhan Barang</button>
          </div>
        </div>

        <div class="card mb-24">
          <strong style="display:block;margin-bottom:12px;">Alur Pengadaan Barang (6 Tahap)</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;">
            ${steps.map((st, idx) => `
              <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;border-left:3px solid ${idx < 3 ? 'var(--gold)' : 'var(--navy)'};">
                <strong style="font-size:13px;display:block;">${st}</strong>
                <small style="color:var(--text-muted);">${idx === 5 ? '24 selesai' : (idx + 1) + ' paket aktif'}</small>
              </div>
            `).join('')}
          </div>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card card-navy stat-card"><span class="stat-label" style="color:rgba(255,255,255,0.75);">TOTAL ESTIMASI ANGGARAN</span><div class="stat-val tabular" style="font-size:24px;">Rp 482.500.000</div><small style="color:var(--gold);">↗ +12,4% kuartal ini</small></div>
          <div class="card stat-card"><span class="stat-label">MENUNGGU VERIFIKASI</span><div class="stat-val tabular">5 Paket</div><small style="color:var(--text-muted);">Perlu tinjauan Tim Sarpras</small></div>
          <div class="card stat-card"><span class="stat-label">PROSES PEMBELIAN</span><div class="stat-val tabular">4 Paket</div><small style="color:var(--text-muted);">PO diterbitkan ke vendor</small></div>
          <div class="card stat-card"><span class="stat-label">EFISIENSI HARGA</span><div class="stat-val tabular" style="color:var(--ok-text);font-size:24px;">Rp 34.200.000</div><small style="color:var(--text-muted);">Penghematan komparasi vendor</small></div>
        </div>

        <div class="table-wrap mb-24">
          <table class="data-table">
            <thead><tr><th>ID &amp; Kebutuhan Barang</th><th>Tahap &amp; Status</th><th>Estimasi Harga</th><th>Perbandingan Harga</th><th>Vendor Terpilih</th><th>Aksi</th></tr></thead>
            <tbody>
              ${d.pengadaan.map(p => `
                <tr>
                  <td><strong>${esc(p.id)} · ${esc(p.kebutuhan)}</strong><small style="display:block;color:var(--text-muted);">${esc(p.unit)} • ${esc(p.jumlah)}</small></td>
                  <td><small style="display:block;">${esc(p.tahap)}</small>${pill(p.status)}</td>
                  <td class="tabular"><strong>${rp(p.estimasi_harga)}</strong></td>
                  <td style="color:var(--ok-text);font-weight:600;">Terendah: ${rp(p.harga_terendah || p.estimasi_harga)}</td>
                  <td><strong>${esc(p.vendor_terpilih)}</strong><small style="display:block;color:var(--text-muted);">${esc(p.rating || '')}</small></td>
                  <td>
                    ${p.status !== 'Disetujui'
                      ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.advanceProc('${esc(p.id)}')">Verifikasi / Setujui</button>`
                      : `<span class="pill pill-ok">Selesai PO</span>`}
                  </td>
                </tr>
              `).join('')}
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

        <!-- Daftar Ruangan & Barang yang Ditempatkan (Acuan Lokasi Inventaris) -->
        <div class="card mt-24" style="margin-top:24px;">
          <div class="sec-head">
            <div>
              <h2 class="sec-title">Daftar Ruangan &amp; Inventaris Terpasang (${ruangList.length} Ruangan)</h2>
              <small style="color:var(--text-muted);">Ruangan ini menjadi acuan pilihan lokasi saat menambah aset inventaris, lengkap dengan kondisi barang di dalamnya.</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddFasilitasModal('Ruangan')">${icon('plus')} Tambah Ruangan</button>
          </div>
          ${ruangList.length ? `
            <div class="grid grid-2" style="gap:14px;">
              ${ruangList.map(r => {
                const itemsInRoom = (d.inventaris || []).filter(a => String(a.lokasi || '').trim().toLowerCase() === String(r.nama || '').trim().toLowerCase());
                return `
                  <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:14px 16px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                      <div>
                        <strong style="font-size:15px;">${esc(r.nama)}</strong>
                        <small style="display:block;color:var(--text-muted);">${esc(r.lokasi || '-')} • Kapasitas: ${esc(r.kapasitas || '-')} org</small>
                      </div>
                      <div style="display:flex;gap:6px;align-items:center;">
                        ${pill(r.status || 'Tersedia')}
                        <button type="button" class="btn btn-outline btn-xs" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.openEditFasilitasModal('${esc(r.id)}')" title="Edit ruangan">${icon('edit')} Edit</button>
                        ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteFasilitas('${esc(r.id)}')" title="Hapus ruangan">${icon('trash')}</button>` : ''}
                      </div>
                    </div>
                    <div style="border-top:1px solid var(--border-light);padding-top:8px;margin-top:8px;">
                      <small style="font-weight:700;color:var(--text-secondary);display:block;margin-bottom:6px;">Barang di Ruangan Ini (${itemsInRoom.length}):</small>
                      ${itemsInRoom.length ? itemsInRoom.map(a => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:4px 0;">
                          <span>• <strong>${esc(a.nama)}</strong> <small style="color:var(--text-muted);">(${esc(a.kode_aset)})</small></span>
                          ${pill(a.kondisi)}
                        </div>
                      `).join('') : '<small style="color:var(--text-muted);">Belum ada barang inventaris ditempatkan di ruangan ini.</small>'}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">Belum ada ruangan terdaftar. Klik <strong>Tambah Ruangan</strong> untuk mulai membuat data ruangan.</div>'}
        </div>
      </div>
    `;
  };

  window.Views.openAddFasilitasModal = function (defaultJenis) {
    const j = defaultJenis || 'Ruangan';
    App.openModal('Tambah Ruangan / Fasilitas Baru', `
      <form id="frmFas" onsubmit="Views.saveNewFasilitas(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="fasJenis" required><option value="Ruangan" ${j === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${j === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="fasStatus"><option value="Tersedia">Tersedia</option><option value="Pemeliharaan">Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="fasNama" required placeholder="Contoh: Ruang Studio Media / Aula Utama"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="fasLok" required placeholder="Contoh: Gedung Rektorat Lt. 2"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="fasKap" required value="30" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmFas').requestSubmit()">Simpan</button>`);
  };

  window.Views.saveNewFasilitas = function (e) {
    e.preventDefault();
    const item = {
      id: 'FAS-' + Date.now().toString().slice(-5),
      nama: document.getElementById('fasNama').value.trim(),
      jenis: document.getElementById('fasJenis').value,
      lokasi: document.getElementById('fasLok').value.trim(),
      kapasitas: Number(document.getElementById('fasKap').value || 1),
      jumlah_unit: Number(document.getElementById('fasKap').value || 1),
      layak_pakai: Number(document.getElementById('fasKap').value || 1),
      status: document.getElementById('fasStatus').value,
      jeda_menit: 30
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
    App.openModal('Edit Ruangan / Fasilitas — ' + f.nama, `
      <form id="frmEditFas" onsubmit="Views.saveEditedFasilitas(event, '${esc(f.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jenis *</label><select class="select" id="edFasJenis" required><option value="Ruangan" ${f.jenis === 'Ruangan' ? 'selected' : ''}>Ruangan</option><option value="Peralatan" ${f.jenis === 'Peralatan' ? 'selected' : ''}>Peralatan / Stok</option></select></div>
          <div class="form-group"><label class="form-label">Status *</label><select class="select" id="edFasStatus"><option value="Tersedia" ${f.status === 'Tersedia' || f.status === 'Aktif' ? 'selected' : ''}>Tersedia</option><option value="Pemeliharaan" ${f.status === 'Pemeliharaan' ? 'selected' : ''}>Pemeliharaan</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Nama Ruangan / Fasilitas *</label><input class="input" id="edFasNama" required value="${esc(f.nama)}"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi / Gedung *</label><input class="input" id="edFasLok" required value="${esc(f.lokasi || '')}"/></div>
          <div class="form-group"><label class="form-label">Kapasitas / Jumlah Unit *</label><input type="number" class="input" id="edFasKap" required value="${Number(f.kapasitas || f.jumlah_unit || 1)}" min="1"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditFas').requestSubmit()">Simpan Perubahan</button>`);
  };

  window.Views.saveEditedFasilitas = function (e, id) {
    e.preventDefault();
    const oldItem = (Store.data.fasilitas || []).find(function (x) { return x.id === id; });
    const oldNama = oldItem ? oldItem.nama : '';
    const kap = Number(document.getElementById('edFasKap').value || 1);
    const patch = {
      id: id,
      nama: document.getElementById('edFasNama').value.trim(),
      jenis: document.getElementById('edFasJenis').value,
      lokasi: document.getElementById('edFasLok').value.trim(),
      kapasitas: kap,
      jumlah_unit: kap,
      status: document.getElementById('edFasStatus').value
    };
    Store.mutate(function (s) {
      const f = (s.fasilitas || []).find(function (x) { return x.id === id; });
      if (f) Object.assign(f, patch);
      if (oldNama && patch.nama && oldNama !== patch.nama) {
        (s.inventaris || []).forEach(function (a) {
          if (String(a.lokasi || '').trim().toLowerCase() === oldNama.trim().toLowerCase()) {
            a.lokasi = patch.nama;
          }
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Perubahan "' + patch.nama + '" disimpan.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.update', patch).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.deleteFasilitas = function (id) {
    if (!Store.canDelete()) return App.toast('Anda tidak memiliki izin menghapus fasilitas.', 'err');
    if (!confirm('Hapus ruangan / fasilitas ini secara permanen?')) return;
    Store.mutate(function (s) {
      s.fasilitas = (s.fasilitas || []).filter(function (x) { return x.id !== id; });
    });
    App.rerenderActive();
    App.toast('Ruangan / fasilitas dihapus.', 'ok');
    if (API.isLive) {
      API.call('fasilitas.delete', { id: id }).catch(function () {});
    }
  };

  window.Views.advanceProc = function (id) {
    Store.mutate(function (s) {
      const p = s.pengadaan.find(x => x.id === id);
      if (p) { p.tahap = 'Status Pembelian'; p.status = 'Disetujui'; }
    });
    App.rerenderActive();
    App.toast('Pengadaan ' + id + ' disetujui & PO diterbitkan!', 'ok');
    API.call('procurement.advance', { id: id, tahap: 'Status Pembelian', status: 'Disetujui' }).catch(function () {});
  };

  window.Views.openAddProcModal = function () {
    App.openModal('Ajukan Kebutuhan Pengadaan Barang', `
      <form id="frmProc" onsubmit="Views.saveNewProc(event)">
        <div class="form-group"><label class="form-label">Nama Barang / Kebutuhan *</label><input class="input" id="prNama" required placeholder="Contoh: Standing Banner & Lighting Studio"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Jumlah</label><input class="input" id="prJml" value="5 Unit"/></div>
          <div class="form-group"><label class="form-label">Estimasi Harga Total (Rp)</label><input type="number" class="input" id="prHarga" value="15000000"/></div>
        </div>
        <div class="form-group"><label class="form-label">Vendor Rekomendasi</label><input class="input" id="prVendor" value="PT Visi Kampus"/></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmProc').requestSubmit()">Kirim Usulan</button>`);
  };

  window.Views.saveNewProc = function (e) {
    e.preventDefault();
    const item = {
      id: 'PR-2026-' + String(Store.data.pengadaan.length + 85).padStart(3, '0'),
      kebutuhan: document.getElementById('prNama').value.trim(),
      unit: (Store.user && Store.user.unit) || 'Unit Kerja',
      jumlah: document.getElementById('prJml').value.trim(),
      estimasi_harga: Number(document.getElementById('prHarga').value || 0),
      harga_terendah: Number(document.getElementById('prHarga').value || 0),
      tahap: 'Verifikasi Kebutuhan',
      status: 'Menunggu',
      vendor_terpilih: document.getElementById('prVendor').value.trim(),
      rating: 'Menunggu komparasi'
    };
    Store.mutate(function (s) { s.pengadaan.unshift(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Usulan pengadaan ' + item.id + ' berhasil dibuat!', 'ok');
    API.call('procurement.create', item).catch(function () {});
  };
})();
