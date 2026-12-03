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
    const list = Store.data.inventaris;
    const total = 244 + list.length;
    const baik = 197 + list.filter(a => a.kondisi === 'Baik').length;
    const ringan = 24 + list.filter(a => a.kondisi === 'Rusak Ringan').length;
    const sedang = 14 + list.filter(a => a.kondisi === 'Rusak Sedang').length;
    const berat = 9 + list.filter(a => a.kondisi === 'Rusak Berat').length;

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
            <button type="button" class="btn btn-navy btn-sm" onclick="App.toast('Mode Stock Opname aktif! Gunakan tombol QR pada tiap baris.','ok')">${icon('check-square')} Mulai Stock Opname</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddAsetModal()">${icon('plus')} Tambah Aset Baru</button>
          </div>
        </div>

        <div class="grid grid-5 mb-24">
          <div class="card card-navy stat-card">
            <span class="stat-label" style="color:rgba(255,255,255,0.75);">Total Aset</span>
            <div class="stat-val tabular">${total} <small style="font-size:14px;">Unit</small></div>
            <small style="color:var(--gold);">Total Nilai: Rp 3.450.000.000</small>
          </div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Baik</span><span class="pill pill-ok">80%</span></div><div class="stat-val tabular">${baik}</div><div class="prog-track"><div class="prog-fill" style="width:80%;background:#15803D;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Ringan</span><span class="pill pill-warn">10%</span></div><div class="stat-val tabular">${ringan}</div><div class="prog-track"><div class="prog-fill" style="width:10%;background:#D97706;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Sedang</span><span class="pill pill-warn">6%</span></div><div class="stat-val tabular">${sedang}</div><div class="prog-track"><div class="prog-fill" style="width:6%;background:#EA580C;"></div></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Rusak Berat</span><span class="pill pill-err">4%</span></div><div class="stat-val tabular">${berat}</div><div class="prog-track"><div class="prog-fill" style="width:4%;background:#B42318;"></div></div></div>
        </div>

        <div class="grid grid-3-2 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Distribusi Kondisi Aset</h2><small style="color:var(--text-muted);">Pembaruan terakhir: Hari ini</small></div>
            <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">
              <svg width="140" height="140" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#166534" stroke-width="16" stroke-dasharray="231 289" transform="rotate(-90 60 60)"/>
                <circle cx="60" cy="60" r="46" fill="none" stroke="#CA8A04" stroke-width="16" stroke-dasharray="29 289" stroke-dashoffset="-231" transform="rotate(-90 60 60)"/>
                <circle cx="60" cy="60" r="46" fill="none" stroke="#C2410C" stroke-width="16" stroke-dasharray="17 289" stroke-dashoffset="-260" transform="rotate(-90 60 60)"/>
                <circle cx="60" cy="60" r="46" fill="none" stroke="#B42318" stroke-width="16" stroke-dasharray="12 289" stroke-dashoffset="-277" transform="rotate(-90 60 60)"/>
                <text x="60" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${total}</text>
                <text x="60" y="73" text-anchor="middle" font-size="10" fill="var(--text-muted)">Total Unit</text>
              </svg>
              <div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:210px;">
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Baik</span><strong>${baik} Unit (80%)</strong></div>
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Ringan</span><strong>${ringan} Unit (10%)</strong></div>
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Sedang</span><strong>${sedang} Unit (6%)</strong></div>
                <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:7px 12px;border-radius:8px;"><span>● Rusak Berat</span><strong>${berat} Unit (4%)</strong></div>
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
                <button type="button" class="btn btn-navy btn-sm" onclick="Views.openAsetQR(Store.data.inventaris[0].kode_aset)">${icon('qr')} Lihat QR</button>
              </div>
            </div>
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div>
                  <h3 style="margin:0 0 4px;">Usulan Penghapusan Barang</h3>
                  <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Ajukan berita acara penghapusan untuk aset rusak berat melewati masa manfaat.</p>
                </div>
                <button type="button" class="btn btn-danger btn-sm" onclick="App.toast('Draft Berita Acara Penghapusan disiapkan','ok')">Buat Usulan</button>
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
      </div>
    `;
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
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAsetQR('${esc(a.kode_aset)}')">${icon('qr')} QR</button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Tidak ada data aset.</td></tr>';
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

  window.Views.openAddAsetModal = function () {
    App.openModal('Tambah Aset Inventaris Baru', `
      <form id="frmAset" onsubmit="Views.saveNewAset(event)">
        <div class="form-group"><label class="form-label">Nama Barang *</label><input class="input" id="asNama" required placeholder="Contoh: Monitor LG 27 Inch 4K"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori</label><select class="select" id="asKat"><option>Elektronik &amp; IT</option><option>Audio Visual</option><option>Pendingin Ruangan</option><option>Furnitur Kantor</option></select></div>
          <div class="form-group"><label class="form-label">Kondisi</label><select class="select" id="asKond"><option>Baik</option><option>Rusak Ringan</option><option>Rusak Sedang</option><option>Rusak Berat</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Lokasi Penempatan *</label><input class="input" id="asLok" required placeholder="Gedung Rektorat Lt. 2"/></div>
          <div class="form-group"><label class="form-label">Harga Perolehan (Rp)</label><input type="number" class="input" id="asHarga" value="5000000"/></div>
        </div>
        <div class="form-group"><label class="form-label">Penanggung Jawab</label><input class="input" id="asPj" value="${esc((Store.user && Store.user.nama) || 'Staf Sarpras')}"/></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmAset').requestSubmit()">Simpan &amp; Buat QR</button>`);
  };

  window.Views.saveNewAset = function (e) {
    e.preventDefault();
    const kode = 'INV-2026-' + String(Store.data.inventaris.length + 1).padStart(3, '0');
    const item = {
      kode_aset: kode,
      nama: document.getElementById('asNama').value.trim(),
      kategori: document.getElementById('asKat').value,
      kondisi: document.getElementById('asKond').value,
      lokasi: document.getElementById('asLok').value.trim(),
      tahun: 2026,
      harga: Number(document.getElementById('asHarga').value || 0),
      penanggung_jawab: document.getElementById('asPj').value.trim(),
      qr_aktif: true
    };
    Store.mutate(function (s) { s.inventaris.unshift(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Aset ' + kode + ' berhasil ditambahkan!', 'ok');
    API.call('aset.create', item).catch(function () {});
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
            <div class="page-eyebrow">KALENDER SUMBER DAYA MINGGUAN</div>
            <h1 class="page-title">Jadwal &amp; Ketersediaan Fasilitas</h1>
            <p class="page-sub">Pantau ketersediaan ruangan dan peralatan kampus secara waktu nyata beserta jeda persiapan 30 menit.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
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

        <div class="card mb-24" style="overflow-x:auto;">
          <div class="sec-head">
            <h2 class="sec-title">Jadwal Mingguan — ${esc(_selectedRuang)}</h2>
            <small style="color:var(--text-muted);">Klik slot <strong>Tersedia</strong> untuk langsung mengajukan booking</small>
          </div>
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
    `;
  };

  window.Views.setBookingRuang = function (r) { _selectedRuang = r; App.rerenderActive(); };
  window.Views.openBookSlotModal = function (ruang, hari, slot) {
    App.openModal('Ajukan Booking — ' + ruang, `
      <div style="background:var(--bg-subtle);padding:10px 12px;border-radius:8px;margin-bottom:14px;font-size:13px;">
        <strong>${esc(ruang)}</strong> • ${esc(hari)} • Slot <strong>${esc(slot)}</strong>
      </div>
      <form id="frmBook" onsubmit="Views.confirmBooking(event,'${esc(ruang)}','${esc(hari)}','${esc(slot)}')">
        <div class="form-group"><label class="form-label">Unit / Organisasi *</label><input class="input" id="bkUnit" value="${esc((Store.user && Store.user.unit) || '')}" required placeholder="Contoh: BEM Fakultas Teknik"/></div>
        <div class="form-group"><label class="form-label">Keperluan Kegiatan *</label><input class="input" id="bkKep" required placeholder="Contoh: Rapat Kerja Pengurus"/></div>
        <div class="form-group"><label class="form-label">Peralatan Tambahan</label><input class="input" id="bkAlat" placeholder="Proyektor, 2 Mikrofon Nirkabel"/></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmBook').requestSubmit()">Konfirmasi Booking</button>`);
  };

  window.Views.confirmBooking = function (e, ruang, hari, slot) {
    e.preventDefault();
    const item = {
      id: 'BKG-' + String(Store.data.booking.length + 1).padStart(3, '0'),
      no_agenda: 'AG-' + String(Store.data.booking.length + 140).padStart(4, '0'),
      fasilitas: ruang,
      hari: hari,
      tanggal: new Date().toISOString().slice(0, 10),
      slot_jam: slot,
      pemohon: (Store.user && Store.user.nama) || 'Pemohon',
      unit: document.getElementById('bkUnit').value.trim(),
      keperluan: document.getElementById('bkKep').value.trim(),
      peralatan: document.getElementById('bkAlat').value.trim() || '-',
      status: 'Menunggu'
    };
    Store.mutate(function (s) { s.booking.push(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Booking ' + ruang + ' (' + hari + ' ' + slot + ') berhasil diajukan!', 'ok');
    API.call('booking.create', item).catch(function () {});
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
      </div>
    `;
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
