/**
 * ============================================================================
 * SIM-HUMAS — Views: Dasbor Kepala Unit (Ruang Kerja Keputusan),
 *             Manajemen Tugas/Anggaran/KPI, E-Arsip, Laporan, & Super Admin
 * ============================================================================
 */
window.Views = window.Views || {};

(function () {
  const esc = function (s) { return window.UIHelpers.esc(s); };
  const pill = function (s) { return window.UIHelpers.statusPill(s); };
  function rpJt(n) { return 'Rp ' + (Number(n || 0) / 1e6).toFixed(1).replace('.0', '') + ' jt'; }

  // --------------------------------------------------------------------------
  // 1. DASBOR KEPALA UNIT & RUANG KERJA KEPUTUSAN (Sesuai Stitch #6)
  // --------------------------------------------------------------------------
  let _decFilter = 'Semua';
  let _selectedDecId = null;

  window.Views.dasbor = function () {
    const pendingAll = Store.data.tiket.filter(t => t.status === 'Menunggu' || t.status === 'Ditinjau');
    const filtered = pendingAll.filter(t => {
      if (_decFilter === 'Konflik') return !!t.konflik_info;
      if (_decFilter === 'Mendesak') return t.urgensi === 'Urgent' || t.urgensi === 'Tinggi';
      return true;
    });
    const active = filtered.find(t => t.no_tiket === _selectedDecId) || filtered[0] || pendingAll[0];
    if (active) _selectedDecId = active.no_tiket;

    return `
      <div class="container">
        <div class="sec-head">
          <div style="display:flex;align-items:center;gap:10px;">
            <h1 class="sec-title" style="font-size:16px;">PERLU KEPUTUSAN ANDA</h1>
            <span class="pill pill-warn">${pendingAll.length} Menunggu</span>
          </div>
          <small style="color:var(--text-muted);">Diperbarui: Hari ini • Klik baris untuk membuka ruang kerja</small>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head" style="margin-bottom:14px;">
              <div class="tab-bar">
                <button type="button" class="tab-btn ${_decFilter === 'Semua' ? 'active' : ''}" onclick="Views.setDecFilter('Semua')">Semua (${pendingAll.length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'Konflik' ? 'active' : ''}" onclick="Views.setDecFilter('Konflik')">Konflik Sarpras (${pendingAll.filter(x => x.konflik_info).length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'Mendesak' ? 'active' : ''}" onclick="Views.setDecFilter('Mendesak')">Mendesak (${pendingAll.filter(x => x.urgensi === 'Urgent' || x.urgensi === 'Tinggi').length})</button>
              </div>
              <small style="color:var(--text-muted);">Pilih baris untuk memeriksa</small>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${filtered.map(t => `
                <div class="decision-row ${active && active.no_tiket === t.no_tiket ? 'active' : ''}" onclick="Views.selectDec('${esc(t.no_tiket)}')">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="pill pill-navy">${esc(t.no_agenda || t.no_tiket)}</span>
                      <strong style="font-size:15px;">${esc(t.judul)}</strong>
                    </div>
                    ${t.konflik_info ? `<span class="pill pill-err">⚠ Konflik Terdeteksi</span>` : pill(t.status)}
                  </div>
                  <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:6px;">
                    Organisasi: <strong>${esc(t.unit)}</strong> &nbsp;•&nbsp; Penangan: <strong>${esc(t.pic)}</strong>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                    <span style="color:var(--err-text);font-weight:600;">Batas balasan: ${esc(t.target_selesai)}</span>
                    <strong style="color:var(--navy);">Buka Ruang Kerja →</strong>
                  </div>
                </div>
              `).join('') || '<div style="text-align:center;padding:36px;color:var(--text-muted);">🎉 Semua pengajuan sudah diputuskan!</div>'}
            </div>
          </div>

          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Pemesanan Mendatang</h2>${icon('calendar')}</div>
            <div class="card-navy mb-16" style="padding:16px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <small style="color:rgba(255,255,255,0.72);display:block;">Okupansi Ruang Minggu Ini</small>
                <div style="font-size:22px;font-weight:800;margin:2px 0;">82% Terisi</div>
                <small style="color:var(--gold);">14 jadwal terkonfirmasi</small>
              </div>
              <svg width="56" height="56" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6"/>
                <circle cx="32" cy="32" r="24" fill="none" stroke="#F5C443" stroke-width="6" stroke-dasharray="124 151" stroke-linecap="round" transform="rotate(-90 32 32)"/>
                <text x="32" y="36" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">82%</text>
              </svg>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${Store.data.kegiatan.map(k => `
                <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <small style="color:var(--text-muted);display:block;">${esc(k.tanggal)}</small>
                    <strong style="font-size:13.5px;display:block;">${esc(k.lokasi)}</strong>
                    <small style="color:var(--text-secondary);">${esc(k.nama)}</small>
                  </div>
                  ${pill(k.status)}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        ${active ? `
          <div class="card">
            <div class="sec-head">
              <div style="display:flex;align-items:center;gap:10px;">
                <h2 class="sec-title">Ruang Kerja Keputusan</h2>
                <span class="pill pill-navy">${esc(active.no_agenda || active.no_tiket)}</span>
              </div>
              <span class="pill pill-err">Batas Balasan: ${esc(active.target_selesai)}</span>
            </div>

            <div class="grid grid-3-2">
              <div>
                <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:16px;border-radius:12px;">
                  <div><small style="color:var(--text-muted);display:block;">Perihal Pengajuan</small><strong style="font-size:16px;">${esc(active.judul)}</strong></div>
                  <div><small style="color:var(--text-muted);display:block;">Organisasi Pemohon</small><strong>${esc(active.unit)}</strong></div>
                  <div><small style="color:var(--text-muted);display:block;">Lokasi &amp; Jadwal</small><strong>${esc(active.lokasi)}</strong></div>
                  <div><small style="color:var(--text-muted);display:block;">Penangan Saat Ini</small><strong>${esc(active.pic)}</strong></div>
                </div>

                ${active.konflik_info ? `
                  <div style="background:var(--err-bg);color:var(--err-text);padding:14px;border-radius:10px;margin-bottom:14px;">
                    <strong>⚠ Konflik Terdeteksi</strong>
                    <p style="margin:4px 0 0;font-size:13px;">${esc(active.konflik_info)}</p>
                  </div>
                  <div class="grid grid-2" style="gap:10px;">
                    <label style="background:var(--bg-subtle);padding:12px;border-radius:10px;border:1px solid var(--border);cursor:pointer;">
                      <input type="radio" name="solusiKonflik" value="Gunakan unit cadangan Gudang B" checked />
                      <strong style="font-size:13px;"> Gunakan Unit Cadangan Lab</strong>
                      <small style="display:block;color:var(--text-muted);margin-top:4px;">Staf Sarpras mengambil unit cadangan dari Gudang B.</small>
                    </label>
                    <label style="background:var(--bg-subtle);padding:12px;border-radius:10px;border:1px solid var(--border);cursor:pointer;">
                      <input type="radio" name="solusiKonflik" value="Setujui sebagian sesuai stok" />
                      <strong style="font-size:13px;"> Setujui Sebagian</strong>
                      <small style="display:block;color:var(--text-muted);margin-top:4px;">Pemohon diberitahu jumlah perangkat yang tersedia.</small>
                    </label>
                  </div>
                ` : `<p style="color:var(--text-secondary);margin:0;">${esc(active.deskripsi)}</p>`}
              </div>

              <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;background:var(--bg-subtle);padding:16px;border-radius:12px;">
                <div>
                  <label class="form-label">Catatan Keputusan Kepala Unit</label>
                  <textarea class="textarea" id="decCatatan" placeholder="Tambahkan arahan untuk penangan atau catatan bagi pemohon..."></textarea>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-gold" style="flex:1;" onclick="Views.executeDecision('${esc(active.no_tiket)}','Disetujui')">${icon('check-circle')} Setujui &amp; Teruskan</button>
                  <button type="button" class="btn btn-navy" onclick="Views.executeDecision('${esc(active.no_tiket)}','Ditinjau')">Minta Revisi</button>
                  <button type="button" class="btn btn-danger" onclick="Views.executeDecision('${esc(active.no_tiket)}','Ditolak')">Tolak</button>
                </div>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  };

  window.Views.setDecFilter = function (f) { _decFilter = f; App.rerenderActive(); };
  window.Views.selectDec = function (id) { _selectedDecId = id; App.rerenderActive(); };
  window.Views.executeDecision = function (noTiket, status) {
    const note = document.getElementById('decCatatan')?.value.trim() || '';
    const sol = document.querySelector('input[name="solusiKonflik"]:checked')?.value || '';
    const finalNote = [sol, note].filter(Boolean).join(' — ');
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) { t.status = status; t.catatan_keputusan = finalNote; if (status === 'Disetujui') t.konflik_info = ''; }
      s.logs.unshift({
        timestamp: new Date().toLocaleTimeString('id-ID'),
        email: (Store.user && Store.user.email) || 'kepala.unit@kampus.ac.id',
        peran: (Store.user && Store.user.role) || 'Kepala Unit',
        aksi: 'KEPUTUSAN_' + status.toUpperCase(),
        modul: 'DASBOR',
        target_id: noTiket,
        detail: finalNote || 'Diputuskan via Ruang Kerja'
      });
    });
    _selectedDecId = null;
    App.rerenderActive();
    App.toast('Pengajuan ' + noTiket + ' -> ' + status + '!', status === 'Ditolak' ? 'err' : 'ok');
    API.call('tiket.updateStatus', { no_tiket: noTiket, status: status, catatan_keputusan: finalNote }).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 2. MANAJEMEN TUGAS, ANGGARAN & KPI (Sesuai Stitch #15)
  // --------------------------------------------------------------------------
  let _taskUrgentOnly = false;

  window.Views.manajemen = function () {
    const d = Store.data;
    const tasks = _taskUrgentOnly ? d.tugas.filter(t => t.prioritas === 'Urgent' || t.prioritas === 'Hari ini') : d.tugas;
    const avgKpi = (d.kpi.reduce((a, b) => a + b.capaian, 0) / (d.kpi.length || 1)).toFixed(1);

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">MONITORING KINERJA KEPALA UNIT</div>
            <h1 class="page-title">Dasbor Manajerial: Tugas, Anggaran &amp; KPI</h1>
            <p class="page-sub">Pantau distribusi tugas staf, capaian program kerja per bidang, dan serapan RKA secara terpusat.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddTugasModal()">${icon('plus')} Tambah Tugas Staf</button>
            <button type="button" class="btn btn-navy btn-sm" onclick="window.print()">${icon('download')} Unduh Ringkasan</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Total Pekerjaan</span><div class="stat-bot"><span class="stat-val tabular">${119 + d.tugas.length}</span><span class="pill pill-info">100% Terdaftar</span></div></div>
          <div class="card stat-card"><span class="stat-label">Pekerjaan Selesai</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--ok-text);">${97 + d.tugas.filter(t => t.status === 'Selesai').length}</span><span class="pill pill-ok">79,0% Tuntas</span></div></div>
          <div class="card stat-card"><span class="stat-label">Dalam Proses</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--warn-text);">19</span><span class="pill pill-warn">15,3% Berjalan</span></div></div>
          <div class="card stat-card"><span class="stat-label">Belum Dikerjakan</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--err-text);">7</span><span class="pill pill-err">5,7% Antrean</span></div></div>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Capaian Program Kerja &amp; KPI Per Bidang</h2><span class="pill pill-info">Target KPI: 80%</span></div>
            <div style="display:flex;flex-direction:column;gap:18px;">
              ${d.kpi.map(k => `
                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                    <div><strong>${esc(k.bidang)}</strong> <small style="color:var(--text-muted);">• ${esc(k.deskripsi)}</small></div>
                    <strong class="tabular">${k.capaian}%</strong>
                  </div>
                  <div class="prog-track" style="height:11px;"><div class="prog-fill" style="width:${k.capaian}%;background:${k.warna};"></div></div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;">
            <svg width="110" height="110" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="none" stroke="var(--bg-muted)" stroke-width="10"/>
              <circle cx="50" cy="50" r="40" fill="none" stroke="#0B2945" stroke-width="10" stroke-dasharray="196 251" stroke-linecap="round" transform="rotate(-90 50 50)"/>
              <text x="50" y="50" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${avgKpi}%</text>
              <text x="50" y="64" text-anchor="middle" font-size="9" fill="var(--text-muted)">Rata-rata KPI</text>
            </svg>
            <strong style="margin-top:8px;">Performa Unit Baik</strong>
            <small style="color:var(--text-secondary);margin-top:4px;">Media melampaui target bulanan; Sarpras fokus penyelesaian tiket AC.</small>
          </div>
        </div>

        <div class="grid grid-3-2">
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Pekerjaan Mendesak &amp; Tugas Staf</h2>
              <div class="tab-bar">
                <button type="button" class="tab-btn ${!_taskUrgentOnly ? 'active' : ''}" onclick="Views.setTaskFilter(false)">Semua (${d.tugas.length})</button>
                <button type="button" class="tab-btn ${_taskUrgentOnly ? 'active' : ''}" onclick="Views.setTaskFilter(true)">Urgent</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${tasks.map(t => `
                <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
                  <div>
                    <strong style="display:block;font-size:14px;${t.status === 'Selesai' ? 'text-decoration:line-through;opacity:0.65;' : ''}">${esc(t.judul)}</strong>
                    <small style="color:var(--text-secondary);">Bidang: ${esc(t.bidang)} • PIC: ${esc(t.pic)} • Tenggat: ${esc(t.deadline)}</small>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    ${pill(t.status === 'Selesai' ? 'Selesai' : t.prioritas)}
                    ${t.status !== 'Selesai' ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.completeTask('${esc(t.id)}')">✓</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Ringkasan Anggaran Bidang</h2><small style="color:var(--text-muted);">TA 2026</small></div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${d.anggaran.map(a => {
                const pct = Math.round((a.realisasi / a.rka) * 100);
                const sisa = a.rka - a.realisasi;
                return `
                  <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                      <strong>${esc(a.bidang)}</strong>
                      <span class="pill ${pct > 85 ? 'pill-warn' : 'pill-ok'}">Serapan ${pct}%</span>
                    </div>
                    <div class="grid grid-3" style="font-size:12px;">
                      <div><small style="color:var(--text-muted);display:block;">RKA</small><strong class="tabular">${rpJt(a.rka)}</strong></div>
                      <div><small style="color:var(--text-muted);display:block;">Realisasi</small><strong class="tabular">${rpJt(a.realisasi)}</strong></div>
                      <div><small style="color:var(--text-muted);display:block;">Sisa</small><strong class="tabular" style="color:var(--ok-text);">${rpJt(sisa)}</strong></div>
                    </div>
                  </div>
                `;
              }).join('')}
              <a href="#/procurement" class="btn btn-gold btn-sm btn-block">${icon('wallet')} Ajukan Kebutuhan Anggaran</a>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.setTaskFilter = function (u) { _taskUrgentOnly = u; App.rerenderActive(); };
  window.Views.completeTask = function (id) {
    Store.mutate(function (s) {
      const t = s.tugas.find(x => x.id === id);
      if (t) { t.status = 'Selesai'; t.progres = 100; }
    });
    App.rerenderActive();
    App.toast('Tugas ditandai selesai!', 'ok');
    API.call('tugas.update', { id: id, status: 'Selesai', progres: 100 }).catch(function () {});
  };
  window.Views.openAddTugasModal = function () {
    App.openModal('Tambah Tugas Staf Baru', `
      <form id="frmTugas" onsubmit="Views.saveNewTugas(event)">
        <div class="form-group"><label class="form-label">Judul Tugas *</label><input class="input" id="tgJudul" required placeholder="Contoh: Rilis Laporan Bulanan Media"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Bidang</label><select class="select" id="tgBid"><option>Media</option><option>Humas</option><option>Sarana &amp; Prasarana</option></select></div>
          <div class="form-group"><label class="form-label">Prioritas</label><select class="select" id="tgPrio"><option>Normal</option><option>Hari ini</option><option>Urgent</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">PIC Staf</label><input class="input" id="tgPic" value="Rina Setiawati"/></div>
          <div class="form-group"><label class="form-label">Tenggat</label><input class="input" id="tgDl" value="Besok, 16:00"/></div>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmTugas').requestSubmit()">Simpan Tugas</button>`);
  };
  window.Views.saveNewTugas = function (e) {
    e.preventDefault();
    const item = {
      id: 'TGS-' + String(Store.data.tugas.length + 1).padStart(2, '0'),
      judul: document.getElementById('tgJudul').value.trim(),
      bidang: document.getElementById('tgBid').value,
      prioritas: document.getElementById('tgPrio').value,
      pic: document.getElementById('tgPic').value.trim(),
      deadline: document.getElementById('tgDl').value.trim(),
      progres: 0,
      status: 'Dalam Proses'
    };
    Store.mutate(function (s) { s.tugas.unshift(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Tugas staf berhasil ditambahkan!', 'ok');
    API.call('tugas.create', item).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 3. E-ARSIP & SURAT KELUAR (Sesuai Stitch #8)
  // --------------------------------------------------------------------------
  window.Views.arsip = function () {
    const list = Store.data.arsip;
    const diterima = list.filter(a => a.status === 'Diterima').length;
    return `
      <div class="container">
        <div class="grid grid-4 mb-24">
          <div class="card card-navy" style="grid-column:span 1;">
            <small style="color:var(--gold);font-weight:700;">ARSIP &amp; DISTRIBUSI</small>
            <h2 style="margin:6px 0;font-size:20px;">Surat Keluar &amp; Arsip Resmi</h2>
            <small>Terintegrasi Tanda Tangan &amp; Bukti Terima Digital.</small>
          </div>
          <div class="card stat-card"><span class="stat-label">Total Arsip Keluar</span><div class="stat-bot"><span class="stat-val tabular">${144 + list.length}</span><span class="pill pill-ok">+12 bulan ini</span></div></div>
          <div class="card stat-card"><span class="stat-label">Diterima (Terkonfirmasi)</span><div class="stat-bot"><span class="stat-val tabular">${129 + diterima}</span><small style="color:var(--text-muted);">89,2% tersertifikasi</small></div></div>
          <div class="card stat-card"><span class="stat-label">Terkirim (Menunggu)</span><div class="stat-bot"><span class="stat-val tabular">16</span><span class="pill pill-info">Dalam antrean</span></div></div>
        </div>

        <div class="filter-bar">
          <input type="search" class="input" id="arsSearch" placeholder="Cari no. agenda, no. surat resmi, organisasi, atau perihal..." oninput="Views.renderArsipRows()" />
          <select class="select" id="arsStatus" onchange="Views.renderArsipRows()">
            <option value="">Semua Status</option><option>Diterima</option><option>Terkirim</option>
          </select>
        </div>

        <div class="grid grid-2-1">
          <div id="arsipListContainer" style="display:flex;flex-direction:column;gap:12px;"></div>
          <div class="card" style="height:fit-content;">
            <h2 class="sec-title mb-16">Kanal Pengiriman</h2>
            <div style="text-align:center;margin-bottom:14px;">
              <svg width="120" height="120" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#0B2945" stroke-width="15" stroke-dasharray="156 289" transform="rotate(-90 60 60)"/>
                <circle cx="60" cy="60" r="46" fill="none" stroke="#F5C443" stroke-width="15" stroke-dasharray="87 289" stroke-dashoffset="-156" transform="rotate(-90 60 60)"/>
                <circle cx="60" cy="60" r="46" fill="none" stroke="#166534" stroke-width="15" stroke-dasharray="46 289" stroke-dashoffset="-243" transform="rotate(-90 60 60)"/>
                <text x="60" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">148</text>
                <text x="60" y="72" text-anchor="middle" font-size="10" fill="var(--text-muted)">Surat</text>
              </svg>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
              <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:8px 12px;border-radius:8px;"><span>● Portal Kampus</span><strong>54%</strong></div>
              <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:8px 12px;border-radius:8px;"><span>● Email Resmi</span><strong>30%</strong></div>
              <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:8px 12px;border-radius:8px;"><span>● WhatsApp</span><strong>16%</strong></div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.renderArsipRows = function () {
    const el = document.getElementById('arsipListContainer');
    if (!el) return;
    const q = (document.getElementById('arsSearch')?.value || '').toLowerCase();
    const st = document.getElementById('arsStatus')?.value || '';
    const rows = Store.data.arsip.filter(a => {
      if (st && a.status !== st) return false;
      if (q && !(a.no_agenda + ' ' + a.no_surat + ' ' + a.perihal + ' ' + a.organisasi).toLowerCase().includes(q)) return false;
      return true;
    });
    el.innerHTML = rows.map(a => `
      <div class="card card-hover">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="pill pill-navy">${esc(a.no_agenda)}</span>
            <small class="tabular" style="font-weight:700;color:var(--text-muted);">${esc(a.no_surat)}</small>
            <span class="pill pill-warn">${esc(a.jenis_surat)}</span>
          </div>
          ${pill(a.status)}
        </div>
        <h3 style="margin:0 0 6px;font-size:15.5px;">${esc(a.perihal)}</h3>
        <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
          ${esc(a.organisasi)} &nbsp;•&nbsp; Penerima: <strong>${esc(a.penerima)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border-light);">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;">
            <span class="pill pill-muted">Kanal: ${esc(a.kanal)}</span>
            <span style="color:var(--text-muted);">${esc(a.tgl_terbit)}</span>
            ${a.konfirmasi_hash ? `<span class="pill pill-ok">✓ Dikonfirmasi • Hash ${esc(a.konfirmasi_hash)}</span>` : ''}
          </div>
          <button type="button" class="btn btn-navy btn-xs" onclick="Views.previewSuratPDF('${esc(a.no_agenda)}')">${icon('printer')} PDF Akhir</button>
        </div>
      </div>
    `).join('') || '<div class="card" style="text-align:center;color:var(--text-muted);">Arsip surat tidak ditemukan.</div>';
  };

  window.Views.previewSuratPDF = function (noAgenda) {
    const a = Store.data.arsip.find(x => x.no_agenda === noAgenda);
    if (!a) return;
    App.openModal('Pratinjau Dokumen Resmi — ' + a.no_surat, `
      <div style="border:1px solid var(--border);padding:20px;border-radius:10px;background:#fff;color:#0F2334;">
        <div style="border-bottom:2px solid #0B2945;padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
          <div><strong>${esc(Store.data.settings.NAMA_KAMPUS)}</strong><small style="display:block;">${esc(Store.data.settings.NAMA_UNIT)}</small></div>
          <span class="pill pill-navy">${esc(a.no_agenda)}</span>
        </div>
        <p style="margin:0 0 6px;font-size:13px;"><strong>Nomor:</strong> ${esc(a.no_surat)}</p>
        <p style="margin:0 0 6px;font-size:13px;"><strong>Perihal:</strong> ${esc(a.perihal)}</p>
        <p style="margin:0 0 14px;font-size:13px;"><strong>Kepada Yth:</strong> ${esc(a.penerima)} (${esc(a.organisasi)})</p>
        <p style="font-size:13px;line-height:1.6;">Dokumen ini diterbitkan secara elektronik melalui portal terpadu SIM-HUMAS dan sah tanpa tanda tangan basah.</p>
        <div style="margin-top:16px;padding:10px;background:#F3F6F8;border-radius:8px;font-size:12px;">
          <strong>Verifikasi Digital HMAC:</strong> ${esc(a.konfirmasi_hash || '#SH2026-VERIFIED')} • ${esc(a.tgl_terbit)}
        </div>
      </div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button><button class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Cetak / Simpan PDF</button>`);
  };

  // --------------------------------------------------------------------------
  // 4. LAPORAN & REPORTING CENTER (Sesuai Stitch #10)
  // --------------------------------------------------------------------------
  window.Views.laporan = function () {
    const d = Store.data;
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">LAPORAN OPERASIONAL &amp; ARSIP</div>
            <h1 class="page-title">Ringkasan Layanan &amp; Fasilitas</h1>
            <p class="page-sub">Kombinasi grafik statistik dan tabel data berfilter dengan ekspor Excel (CSV) dan cetak PDF resmi.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('laporan-sim-humas.csv', Store.data.tiket)">${icon('download')} Ekspor Excel</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Ekspor PDF</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Surat Masuk (Unik)</span><div class="stat-val tabular">${d.tiket.length + 2}</div><small style="color:var(--text-muted);">Mencakup 15 kebutuhan</small></div>
          <div class="card stat-card"><span class="stat-label">Surat Keluar</span><div class="stat-val tabular">${d.arsip.length}</div><span class="pill pill-ok">↗ Terarsip</span></div>
          <div class="card stat-card"><span class="stat-label">Tindak Lanjut Tertunda</span><div class="stat-val tabular">${d.tiket.filter(t => t.status === 'Menunggu').length}</div><span class="pill pill-warn">Perlu Aksi</span></div>
          <div class="card stat-card"><span class="stat-label">Reservasi Fasilitas</span><div class="stat-val tabular">${d.booking.length}</div><small style="color:var(--text-muted);">${d.booking.filter(b => b.status === 'Disetujui').length} disetujui</small></div>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Tren Bulanan Surat Masuk &amp; Keluar</h2><small style="color:var(--text-muted);">■ Masuk &nbsp; <span style="color:var(--gold);">■</span> Keluar</small></div>
            <div style="display:flex;align-items:flex-end;justify-content:space-around;height:160px;padding-top:20px;">
              ${[['Oktober',95,42],['November',72,38],['Desember',88,52]].map(m => `
                <div style="text-align:center;">
                  <div style="display:flex;align-items:flex-end;gap:8px;justify-content:center;margin-bottom:8px;">
                    <div style="width:32px;height:${m[1]}px;background:#0B2945;border-radius:6px 6px 2px 2px;"></div>
                    <div style="width:32px;height:${m[2]}px;background:#F5C443;border-radius:6px 6px 2px 2px;"></div>
                  </div>
                  <small style="color:var(--text-muted);font-weight:600;">${m[0]}</small>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <h2 class="sec-title mb-16">Penggunaan Fasilitas</h2>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
              ${[['Aula Utama', 3, '#0B2945'], ['Ruang Sidang B-101', 2, '#F5C443'], ['Lab Komputer Terpadu', 2, '#47607F'], ['Ruang Rapat Senat', 1, '#775A00']].map(f => `
                <div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg-subtle);padding:9px 12px;border-radius:8px;">
                  <span><span style="color:${f[2]};">●</span> ${f[0]}</span>
                  <strong class="tabular">${f[1]} reservasi</strong>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="sec-head">
            <h2 class="sec-title">Rincian Data Laporan</h2>
            <input type="search" class="input" id="lapSearch" placeholder="Filter laporan..." style="height:36px;width:240px;" oninput="Views.renderLaporanRows()" />
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>No. Agenda</th><th>Layanan</th><th>Organisasi / Unit</th><th>Perihal / Kebutuhan</th><th>Target</th><th>Status</th></tr></thead>
              <tbody id="laporanTableBody"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.renderLaporanRows = function () {
    const tbody = document.getElementById('laporanTableBody');
    if (!tbody) return;
    const q = (document.getElementById('lapSearch')?.value || '').toLowerCase();
    const rows = Store.data.tiket.filter(t => !q || (t.no_agenda + ' ' + t.judul + ' ' + t.unit + ' ' + t.jenis_layanan).toLowerCase().includes(q));
    tbody.innerHTML = rows.map(t => `
      <tr>
        <td class="tabular"><strong>${esc(t.no_agenda || t.no_tiket)}</strong></td>
        <td>${esc(t.jenis_layanan)}</td>
        <td>${esc(t.unit)}</td>
        <td><strong>${esc(t.judul)}</strong></td>
        <td>${esc(t.target_selesai)}</td>
        <td>${pill(t.status)}</td>
      </tr>
    `).join('');
  };

  // --------------------------------------------------------------------------
  // 5. SUPER ADMIN: USERS/RBAC, SCRIPT PROPERTIES (R5/R6), MIGRASI & LOG
  // --------------------------------------------------------------------------
  let _adminTab = 'users';
  let _migReport = null;

  window.Views.admin = function () {
    const d = Store.data;
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SUPER ADMIN • KEAMANAN &amp; ARSITEKTUR GAS</div>
            <h1 class="page-title">Pengaturan Sistem, Rahasia &amp; Migrasi</h1>
            <p class="page-sub">Kelola 9 peran RBAC, rahasia Script Properties tersamar (R1–R13), migrasi database antar-spreadsheet, dan audit log.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.resetDemo()">${icon('refresh')} Reset Data Simulasi</button>
          </div>
        </div>

        <div class="tab-bar mb-24">
          <button type="button" class="tab-btn ${_adminTab === 'users' ? 'active' : ''}" onclick="Views.setAdminTab('users')">${icon('users')} Pengguna &amp; RBAC (9 Peran)</button>
          <button type="button" class="tab-btn ${_adminTab === 'secrets' ? 'active' : ''}" onclick="Views.setAdminTab('secrets')">${icon('lock')} Rahasia Script Properties</button>
          <button type="button" class="tab-btn ${_adminTab === 'migrasi' ? 'active' : ''}" onclick="Views.setAdminTab('migrasi')">${icon('database')} Migrasi Database</button>
          <button type="button" class="tab-btn ${_adminTab === 'logs' ? 'active' : ''}" onclick="Views.setAdminTab('logs')">${icon('shield-check')} Log Aktivitas &amp; Performa</button>
        </div>

        ${_adminTab === 'users' ? `
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Daftar Pengguna Aktif (${d.users.length})</h2>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddUserModal()">${icon('plus')} Tambah Pengguna</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Nama &amp; Email</th><th>NIM / NIP</th><th>Peran (RBAC)</th><th>Unit Kerja</th><th>Status</th><th>UAT</th></tr></thead>
                <tbody>
                  ${d.users.map(u => `
                    <tr>
                      <td><strong>${esc(u.nama)}</strong><small style="display:block;color:var(--text-muted);">${esc(u.email)}</small></td>
                      <td class="tabular">${esc(u.nim_nip || '-')}</td>
                      <td><span class="pill pill-navy">${esc(u.peran)}</span></td>
                      <td>${esc(u.unit)}</td>
                      <td>${pill(u.status_aktif !== false ? 'Disetujui' : 'Ditolak')}</td>
                      <td><button type="button" class="btn btn-outline btn-xs" onclick="Views.quickDemoRole('${esc(u.peran)}')">Simulasi Peran</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : _adminTab === 'secrets' ? `
          <div class="card">
            <h2 class="sec-title mb-16">Brankas Rahasia — Wajib Script Properties (Aturan R1–R13)</h2>
            <p class="page-sub mb-16">Nilai rahasia Kelas A tidak pernah disimpan di Git, Google Sheets, atau dikirim mentah ke browser. Kosongkan input untuk mempertahankan nilai lama, atau ketik <code>__HAPUS__</code> untuk menghapus.</p>
            <form onsubmit="Views.saveSecrets(event)">
              <div class="grid grid-2">
                ${(d.secretsMeta || []).map(s => `
                  <div class="form-group">
                    <label class="form-label">${esc(s.key)} ${s.ada ? `<span class="pill pill-ok" style="margin-left:6px;">Tersimpan: ${esc(s.tersamar)}</span>` : '<span class="pill pill-muted" style="margin-left:6px;">Belum diisi</span>'}</label>
                    <input type="password" class="input" data-secret-key="${esc(s.key)}" placeholder="Masukkan nilai baru atau biarkan kosong..." autocomplete="new-password" />
                  </div>
                `).join('')}
              </div>
              <button type="submit" class="btn btn-gold btn-sm">${icon('lock')} Simpan ke Script Properties</button>
            </form>
          </div>
        ` : _adminTab === 'migrasi' ? `
          <div class="card">
            <h2 class="sec-title mb-16">Migrasi &amp; Delta-Sync Antar-Spreadsheet (8 Prinsip Aman)</h2>
            <p class="page-sub mb-16">Spreadsheet lama <strong>tidak pernah disentuh atau diubah</strong>. Pencocokan dilakukan berdasarkan nama header dengan upsert idempoten. Selalu jalankan <strong>Pindai (Dry-Run)</strong> terlebih dahulu.</p>
            <div class="form-group" style="max-width:640px;">
              <label class="form-label">ID atau URL Spreadsheet Sumber (Versi Lama)</label>
              <input class="input" id="migSourceId" placeholder="https://docs.google.com/spreadsheets/d/1ABC.../edit atau ID langsung" />
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
              <button type="button" class="btn btn-navy btn-sm" onclick="Views.runMigrasi(true)">${icon('search')} 1. Pindai (Dry-Run)</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.runMigrasi(false)">${icon('database')} 2. Eksekusi Migrasi / Delta-Sync</button>
            </div>
            ${_migReport ? `
              <div style="background:var(--bg-subtle);padding:16px;border-radius:10px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
                  <strong>Hasil: ${esc(_migReport.sourceName)}</strong>
                  <span class="pill ${_migReport.mode === 'DRY_RUN' ? 'pill-info' : 'pill-ok'}">${esc(_migReport.mode)}</span>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Sheet Target</th><th>Baris Sumber</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead>
                    <tbody>
                      ${_migReport.sheets.map(r => `<tr><td><strong>${esc(r.sheet)}</strong></td><td class="tabular">${r.sourceCount}</td><td class="tabular" style="color:var(--ok-text);">+${r.inserted}</td><td class="tabular" style="color:var(--info-text);">${r.updated}</td><td class="tabular">${r.skipped}</td></tr>`).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}
          </div>
        ` : `
          <div class="grid grid-3 mb-16">
            <div class="card stat-card"><span class="stat-label">Mode Koneksi</span><div style="font-weight:800;font-size:18px;">${API.isLive ? 'GAS REST API Live' : 'Mode Simulasi Lokal'}</div><small style="color:var(--text-muted);">Ubah GAS_URL di js/config.js</small></div>
            <div class="card stat-card"><span class="stat-label">Latensi Terakhir</span><div class="stat-val tabular" style="font-size:24px;">${API.Perf.lastTotalMs} ms</div><small style="color:var(--text-muted);">Server GAS: ${API.Perf.lastServerMs} ms</small></div>
            <div class="card stat-card"><span class="stat-label">Cache SWR &amp; Deduplikasi</span><div style="font-weight:800;font-size:18px;color:var(--ok-text);">Aktif (Scale Turbo)</div><small style="color:var(--text-muted);">CacheX Chunking + Anti-CORS</small></div>
          </div>
          <div class="card">
            <h2 class="sec-title mb-16">Riwayat Audit Aktivitas (Teredaksi)</h2>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Waktu</th><th>Pengguna</th><th>Peran</th><th>Aksi</th><th>Modul</th><th>Detail</th></tr></thead>
                <tbody>
                  ${d.logs.map(l => `<tr><td class="tabular">${esc(l.timestamp)}</td><td>${esc(l.email)}</td><td>${esc(l.peran)}</td><td><span class="pill pill-info">${esc(l.aksi)}</span></td><td>${esc(l.modul)}</td><td>${esc(l.detail)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `}
      </div>
    `;
  };

  window.Views.setAdminTab = function (t) { _adminTab = t; App.rerenderActive(); };
  window.Views.resetDemo = function () {
    Store.resetDemoData();
    App.rerenderActive();
    App.toast('Data simulasi dikembalikan ke awal!', 'ok');
  };
  window.Views.saveSecrets = async function (e) {
    e.preventDefault();
    const payload = {};
    document.querySelectorAll('[data-secret-key]').forEach(inp => {
      const val = inp.value.trim();
      if (val) payload[inp.getAttribute('data-secret-key')] = val;
      inp.value = '';
    });
    if (!Object.keys(payload).length) {
      App.toast('Tidak ada perubahan rahasia yang diisi.', 'ok');
      return;
    }
    Store.mutate(function (s) {
      Object.keys(payload).forEach(k => {
        const meta = (s.secretsMeta || []).find(x => x.key === k);
        if (meta) {
          if (payload[k] === '__HAPUS__') { meta.ada = false; meta.tersamar = ''; }
          else { meta.ada = true; meta.tersamar = payload[k].slice(0, 4) + '••••••' + payload[k].slice(-3); }
        }
      });
    });
    App.rerenderActive();
    App.toast('Rahasia aman disimpan di Script Properties!', 'ok');
    API.call('admin.saveSecrets', payload).catch(function (err) { App.toast(err.message, 'err'); });
  };
  window.Views.runMigrasi = async function (dryRun) {
    const src = document.getElementById('migSourceId')?.value.trim() || 'SIMULASI-SPREADSHEET-LAMA';
    try {
      const res = await API.call(dryRun ? 'migrasi.scan' : 'migrasi.execute', { sourceId: src });
      if (!res.success) throw new Error(res.message);
      _migReport = res.data;
      App.rerenderActive();
      App.toast(res.message || 'Selesai!', 'ok');
    } catch (err) {
      App.toast(err.message, 'err');
    }
  };
  window.Views.openAddUserModal = function () {
    App.openModal('Tambah Pengguna SIM-HUMAS', `
      <form id="frmUser" onsubmit="Views.saveNewUser(event)">
        <div class="form-group"><label class="form-label">Nama Lengkap *</label><input class="input" id="usNama" required/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Email Kampus *</label><input type="email" class="input" id="usEmail" required/></div>
          <div class="form-group"><label class="form-label">NIM / NIP</label><input class="input" id="usNim"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Peran (RBAC)</label><select class="select" id="usRole">${Store.ROLES_LIST.map(r => `<option>${r}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Unit Kerja</label><input class="input" id="usUnit" value="Unit Humas"/></div>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmUser').requestSubmit()">Simpan Pengguna</button>`);
  };
  window.Views.saveNewUser = function (e) {
    e.preventDefault();
    const u = {
      id: 'USR-' + Date.now().toString().slice(-4),
      nama: document.getElementById('usNama').value.trim(),
      email: document.getElementById('usEmail').value.trim().toLowerCase(),
      nim_nip: document.getElementById('usNim').value.trim(),
      peran: document.getElementById('usRole').value,
      unit: document.getElementById('usUnit').value.trim(),
      status_aktif: true,
      last_login: 'Baru ditambahkan'
    };
    Store.mutate(function (s) { s.users.push(u); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Pengguna ' + u.nama + ' berhasil ditambahkan!', 'ok');
    API.call('admin.saveUser', u).catch(function () {});
  };
})();
