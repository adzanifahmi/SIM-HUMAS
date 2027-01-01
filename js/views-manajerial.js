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
  // 0. DASHBOARD ADMIN & WORKSPACE INTERNAL TERDEDIKASI (#/admin-dashboard)
  // --------------------------------------------------------------------------
  let _admTriageOrigin = 'Semua';

  window.Views['admin-dashboard'] = function () {
    const d = Store.data;
    const u = Store.user || { nama: 'Admin', role: 'Super Admin', unit: 'Pusat Sistem' };
    const allowedMods = Store.getAllowedAdminModules().filter(m => m.route !== 'admin-dashboard');
    const scopedTickets = Store.getScopedAdminTickets();
    const pendingTickets = scopedTickets.filter(t => t.status === 'Menunggu' || t.status === 'Ditinjau');
    const slaAlerts = scopedTickets.filter(t => Store.isSlaAlert(t));
    const mhsCount = scopedTickets.filter(t => Store.getTicketOrigin(t) === 'Mahasiswa').length;
    const dsnCount = scopedTickets.filter(t => Store.getTicketOrigin(t) === 'Dosen & Tendik').length;
    const eksCount = scopedTickets.filter(t => Store.getTicketOrigin(t) === 'Eksternal').length;

    const triageRows = scopedTickets.filter(t => {
      if (_admTriageOrigin === 'SLA') return Store.isSlaAlert(t);
      if (_admTriageOrigin !== 'Semua') return Store.getTicketOrigin(t) === _admTriageOrigin;
      return true;
    });

    return `
      <div class="container">
        <div class="card card-navy mb-24" style="padding:26px 28px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <span class="hero-badge hero-badge-gold">${icon('shield-check')} BACKOFFICE INTERNAL • ${esc(u.role.toUpperCase())}</span>
              <span class="pill" style="background:rgba(255,255,255,0.14);color:#fff;">${allowedMods.length} Modul Wewenang</span>
              ${slaAlerts.length ? `<span class="pill pill-err">🚨 ${slaAlerts.length} Peringatan SLA</span>` : ''}
            </div>
            <h1 style="margin:0 0 6px;font-size:26px;font-weight:800;">Pusat Pantau 3-in-1 — ${esc(u.nama)}</h1>
            <p style="margin:0;color:rgba(255,255,255,0.82);max-width:640px;font-size:13.5px;">
              Memantau seluruh permohonan masuk dari <strong>Mahasiswa</strong>, <strong>Dosen/Tendik</strong>, dan <strong>Tamu Eksternal</strong> secara terpusat. Menu internal ini tersembunyi 100% dari web publik.
            </p>
          </div>
          <div id="admHeroActions" style="display:flex;gap:10px;flex-wrap:wrap;">
            ${Store.canAccess('dasbor') ? `<a href="#/dasbor" class="btn btn-gold btn-sm">${icon('shield-check')} Ruang Keputusan (${pendingTickets.length})</a>` : ''}
            ${Store.canAccess('admin') ? `<a href="#/admin" class="btn btn-white btn-sm">${icon('settings')} Pengaturan Sistem</a>` : ''}
            <button type="button" class="btn btn-white btn-sm" onclick="if(window.SimTour)SimTour.start()">${icon('sparkles')} Tur Panduan</button>
            <a href="#/servicedesk" class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.25);">${icon('eye')} Lihat Web Publik (4 Menu)</a>
          </div>
        </div>

        <!-- 4 Kartu Pemantauan 3 Pintu Masuk + Peringatan SLA -->
        <div id="admPintuGrid" class="grid grid-4 mb-24">
          <div class="card stat-card card-hover" onclick="Views.setAdmTriageOrigin('Mahasiswa')" style="cursor:pointer;border-left:4px solid #0B2945;">
            <div class="stat-top"><span class="stat-label">Pintu 1: Mahasiswa</span><span class="drop-ico bg-navy-soft">${icon('user')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${mhsCount}</span><span class="pill pill-muted">🎓 Kemahasiswaan</span></div>
          </div>
          <div class="card stat-card card-hover" onclick="Views.setAdmTriageOrigin('Dosen & Tendik')" style="cursor:pointer;border-left:4px solid #1D4ED8;">
            <div class="stat-top"><span class="stat-label">Pintu 2: Dosen &amp; Tendik</span><span class="drop-ico bg-blue-soft">${icon('users')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${dsnCount}</span><span class="pill pill-info">👨‍🏫 Akademik/Unit</span></div>
          </div>
          <div class="card stat-card card-hover" onclick="Views.setAdmTriageOrigin('Eksternal')" style="cursor:pointer;border-left:4px solid var(--gold);">
            <div class="stat-top"><span class="stat-label">Pintu 3: Tamu Eksternal</span><span class="drop-ico bg-gold-soft">${icon('building')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${eksCount}</span><span class="pill pill-warn">🌐 Mitra &amp; Umum</span></div>
          </div>
          <div class="card stat-card card-hover" onclick="Views.setAdmTriageOrigin('SLA')" style="cursor:pointer;border-left:4px solid #B42318;">
            <div class="stat-top"><span class="stat-label">Melewati / Dekat SLA</span><span class="drop-ico bg-rose-soft">${icon('alert')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular" style="color:var(--err-text);">${slaAlerts.length}</span><span class="pill pill-err">⏰ Prioritas Tindakan</span></div>
          </div>
        </div>

        ${(window.Views && Views.renderUpcomingUsageCard && Store.canAccess('booking')) ? Views.renderUpcomingUsageCard({ subtitle: 'Agenda pemakaian ruangan & kendaraan kampus terdekat.' }) : ''}
        ${(window.Views && Views.renderVehicleMaintenanceAlertCard && Store.canAccess('kelola-fasilitas')) ? Views.renderVehicleMaintenanceAlertCard() : ''}
        ${(window.Views && Views.renderAcAlertCard && Store.canAccess('kelola-fasilitas')) ? Views.renderAcAlertCard() : ''}

        <!-- Modul Kerja Sesuai Hak Akses Peran Ini -->
        <div class="sec-head">
          <h2 class="sec-title">Modul Kerja Wewenang ${esc(u.role)} (${allowedMods.length} Modul)</h2>
          <small style="color:var(--text-muted);">Hanya muncul di akun internal</small>
        </div>
        <div id="admModulGrid" class="grid grid-4 app-tile-grid-mobile mb-24">
          ${allowedMods.map(m => {
            const b = m.badgeFn ? m.badgeFn(d) : 0;
            return `
              <a href="#/${m.route}" class="app-tile">
                ${b ? `<span class="tile-badge">${b}</span>` : ''}
                <span class="app-tile-ico ${m.bg}">${icon(m.ico)}</span>
                <div>
                  <strong>${esc(m.title)}</strong>
                  <small style="display:block;margin-top:2px;">${esc(m.sub)}</small>
                </div>
              </a>
            `;
          }).join('')}
        </div>

        <!-- Triage Antrean Cepat 3 Pintu + Status Sistem -->
        <div class="grid grid-2-1">
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Triage Tiket Masuk 3 Pintu</h2>
              <div class="tab-bar">
                ${['Semua', 'Mahasiswa', 'Dosen & Tendik', 'Eksternal', 'SLA'].map(f => `
                  <button type="button" class="tab-btn ${_admTriageOrigin === f ? 'active' : ''}" onclick="Views.setAdmTriageOrigin('${f}')">${f === 'SLA' ? '🚨 SLA' : f}</button>
                `).join('')}
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>No. Tiket</th><th>Pintu</th><th>Perihal &amp; Pemohon</th><th>Status &amp; SLA</th><th>Aksi Cepat</th></tr></thead>
                <tbody>
                  ${triageRows.slice(0, 6).map(t => `
                    <tr>
                      <td class="tabular"><strong>${esc(t.no_tiket)}</strong></td>
                      <td>${UIHelpers.originPill(t)}</td>
                      <td><strong>${esc(t.judul)}</strong><small style="display:block;color:var(--text-muted);">${esc(t.pemohon)} • ${esc(t.unit)}</small></td>
                      <td>
                        ${pill(t.status)}
                        ${Store.isSlaAlert(t) ? `<span class="pill pill-err" style="font-size:10px;margin-left:4px;">⏰ SLA</span>` : ''}
                      </td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          ${(t.status === 'Menunggu' || t.status === 'Ditinjau') && u.role !== 'Pimpinan Kampus'
                            ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.quickApproveAdmin('${esc(t.no_tiket)}')">✓ Setujui</button>`
                            : ''}
                          <button type="button" class="btn btn-outline btn-xs" onclick="Views.openTiketDetail('${esc(t.no_tiket)}')">Kelola</button>
                        </div>
                      </td>
                    </tr>
                  `).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">Tidak ada tiket pada filter pintu ini.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h2 class="sec-title mb-16">Status Sistem &amp; Audit Terkini</h2>
            <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;margin-bottom:14px;font-size:12.5px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>Mode Backend</span><strong>${API.isLive ? 'GAS REST Live' : 'Simulasi Lokal Cepat'}</strong></div>
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>Web Publik</span><strong style="color:var(--ok-text);">4 Menu Bersih Aktif</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Total Akun Terdaftar</span><strong>${d.users.length} Pengguna</strong></div>
            </div>
            <strong style="font-size:12.5px;display:block;margin-bottom:8px;color:var(--text-secondary);">Aktivitas Sistem Terbaru:</strong>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${(() => {
                const liveLogs = (API.isLive ? d.logs.filter(l => !/^Hari ini, 09:(15|45)$/.test(String(l.timestamp || ''))) : d.logs).slice(0, 5);
                const fmtAksi = function (aksi, entitas) {
                  const map = {
                    CREATE_PUBLIC: 'Mengajukan layanan baru',
                    CREATE: 'Membuat data baru',
                    KEPUTUSAN_DISETUJUI: 'Menyetujui permohonan',
                    KEPUTUSAN_DITOLAK: 'Menolak permohonan',
                    UPDATE_STATUS: 'Memperbarui status',
                    DELETE_TIKET: 'Menghapus tiket',
                    SAVE_CONTENT: 'Menyimpan konten media',
                    SAVE_USER: 'Memperbarui data pengguna',
                    DELETE_USER: 'Menghapus akun pengguna'
                  };
                  return map[aksi] || (String(aksi || '').replace(/_/g, ' ').toLowerCase() + (entitas ? ' (' + entitas + ')' : ''));
                };
                const routeOf = function (entitas) {
                  if (/TIKET/i.test(entitas)) return 'tiket';
                  if (/MEDIA/i.test(entitas)) return 'media';
                  if (/BOOKING/i.test(entitas)) return 'booking';
                  if (/HUMAS/i.test(entitas)) return 'humas';
                  if (/ADMIN/i.test(entitas)) return 'admin';
                  return 'admin-dashboard';
                };
                return liveLogs.map(l => `
                  <a href="#/${routeOf(l.entitas)}" style="display:block;padding:8px 10px;border:1px solid var(--border-light);border-radius:8px;font-size:12px;transition:background .15s;" onmouseover="this.style.background='var(--bg-subtle)'" onmouseout="this.style.background='transparent'">
                    <div style="display:flex;justify-content:space-between;gap:8px;"><strong>${esc(l.peran)}</strong><small style="color:var(--text-muted);">${esc(l.timestamp)}</small></div>
                    <span style="color:var(--text-secondary);">${esc(fmtAksi(l.aksi, l.entitas))}${l.detail && l.detail !== '{}' ? ' — ' + esc(l.detail) : ''}</span>
                  </a>
                `).join('') || '<div style="padding:12px;text-align:center;color:var(--text-muted);font-size:12px;">Belum ada aktivitas tercatat.</div>';
              })()}
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.setAdmTriageOrigin = function (f) { _admTriageOrigin = f; App.rerenderActive(); };

  window.Views.quickApproveAdmin = function (noTiket) {
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) {
        t.status = 'Disetujui';
        t.perlu_konfirmasi_user = '';
        t.catatan_keputusan = 'Disetujui resmi oleh ' + (Store.user ? Store.user.nama : 'Kepala Unit / Admin') + '. Surat persetujuan ber-QR siap diunduh.';
        if (Store.syncBookingWithTicket) Store.syncBookingWithTicket(s, t, false);
      }
      s.logs.unshift({
        timestamp: new Date().toLocaleTimeString('id-ID'),
        email: (Store.user && Store.user.email) || 'admin@kampus.ac.id',
        peran: Store.role,
        aksi: 'APPROVE_SURAT_QR',
        modul: 'ADMIN_DASHBOARD',
        target_id: noTiket,
        detail: 'Disetujui & surat QR terbit'
      });
    });
    App.rerenderActive();
    App.toast('Tiket ' + noTiket + ' disetujui & Surat QR otomatis aktif untuk pemohon!', 'ok');
    API.call('tiket.updateStatus', { no_tiket: noTiket, status: 'Disetujui', catatan_keputusan: 'Disetujui resmi. Surat persetujuan ber-QR siap diunduh.' }).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 1. DASBOR KEPALA UNIT & RUANG KERJA KEPUTUSAN (Filter 3 Pintu + SLA)
  // --------------------------------------------------------------------------
  let _decFilter = 'Semua';
  let _selectedDecId = null;

  window.Views.dasbor = function () {
    const pendingAll = Store.data.tiket.filter(t => t.status === 'Diproses' || t.status === 'Revisi' || t.status === 'Menunggu' || t.status === 'Ditinjau');
    const filtered = pendingAll.filter(t => {
      if (_decFilter === 'Konflik') return !!t.konflik_info;
      if (_decFilter === 'SLA') return Store.isSlaAlert(t);
      if (_decFilter === 'Mahasiswa' || _decFilter === 'Dosen & Tendik' || _decFilter === 'Staf Media' || _decFilter === 'Eksternal') {
        return Store.getTicketOrigin(t) === _decFilter;
      }
      return true;
    });
    const active = filtered.find(t => t.no_tiket === _selectedDecId) || filtered[0] || pendingAll[0];
    if (active) _selectedDecId = active.no_tiket;

    return `
      <div class="container">
        <div class="sec-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h1 class="sec-title" style="font-size:16px;">DASBOR KEPUTUSAN KEPALA UNIT (3 PINTU PEMOHON)</h1>
            <span class="pill pill-warn">${pendingAll.length} Menunggu Keputusan</span>
          </div>
          <small style="color:var(--text-muted);">Klik baris untuk membuka Ruang Kerja Keputusan</small>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head" style="margin-bottom:14px;">
              <div class="tab-bar">
                <button type="button" class="tab-btn ${_decFilter === 'Semua' ? 'active' : ''}" onclick="Views.setDecFilter('Semua')">Semua (${pendingAll.length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'Mahasiswa' ? 'active' : ''}" onclick="Views.setDecFilter('Mahasiswa')">🎓 Mahasiswa (${pendingAll.filter(x => Store.getTicketOrigin(x) === 'Mahasiswa').length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'Dosen & Tendik' ? 'active' : ''}" onclick="Views.setDecFilter('Dosen & Tendik')">👨‍🏫 Dosen (${pendingAll.filter(x => Store.getTicketOrigin(x) === 'Dosen & Tendik').length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'Staf Media' ? 'active' : ''}" onclick="Views.setDecFilter('Staf Media')">🛡️ Staf Media (${pendingAll.filter(x => Store.getTicketOrigin(x) === 'Staf Media').length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'Eksternal' ? 'active' : ''}" onclick="Views.setDecFilter('Eksternal')">🌐 Eksternal (${pendingAll.filter(x => Store.getTicketOrigin(x) === 'Eksternal').length})</button>
                <button type="button" class="tab-btn ${_decFilter === 'SLA' ? 'active' : ''}" onclick="Views.setDecFilter('SLA')">🚨 SLA (${pendingAll.filter(x => Store.isSlaAlert(x)).length})</button>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${filtered.map(t => `
                <div class="decision-row ${active && active.no_tiket === t.no_tiket ? 'active' : ''}" onclick="Views.selectDec('${esc(t.no_tiket)}')">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span class="pill pill-navy">${esc(t.no_tiket)}</span>
                      ${UIHelpers.originPill(t)}
                      <strong style="font-size:15px;">${esc(t.judul)}</strong>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;">
                      ${Store.isSlaAlert(t) ? `<span class="pill pill-err">⏰ SLA</span>` : ''}
                      ${t.konflik_info ? `<span class="pill pill-err">⚠ Konflik</span>` : pill(t.status)}
                    </div>
                  </div>
                  <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:6px;">
                    Pemohon: <strong>${esc(t.pemohon)}</strong> (${esc(t.unit)}) &nbsp;•&nbsp; PIC: <strong>${esc(t.pic)}</strong>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                    <span style="color:var(--err-text);font-weight:600;">Target / Batas: ${esc(t.target_selesai)}</span>
                    <strong style="color:var(--navy);">Buka Ruang Kerja →</strong>
                  </div>
                </div>
              `).join('') || '<div style="text-align:center;padding:36px;color:var(--text-muted);">🎉 Tidak ada antrean keputusan pada kategori ini!</div>'}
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
                    <small style="color:var(--text-muted);display:block;">${esc(k.tanggal)}${k.jam ? ' • ' + esc(k.jam) : ''}</small>
                    <strong style="font-size:13.5px;display:block;">${esc(k.lokasi)}</strong>
                    <small style="color:var(--text-secondary);">${esc(k.nama)}</small>
                  </div>
                  ${pill(window.UIHelpers.resolveAgendaStatus(k))}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        ${active ? `
          <div class="card" id="decWorkspacePanel" style="scroll-margin-top:76px;">
            <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0;">
                <h2 class="sec-title">Ruang Kerja Keputusan</h2>
                <span class="pill pill-navy">${esc(active.no_agenda || active.no_tiket)}</span>
              </div>
              <span class="pill pill-err">Batas Balasan: ${esc(active.target_selesai)}</span>
            </div>

            <div class="grid grid-3-2">
              <div style="min-width:0;">
                ${(() => {
                  const meta = UIHelpers.parseTiketMeta ? UIHelpers.parseTiketMeta(active) : { noSurat: '', lampiranNama: '', lampiranUrl: active.lampiran_url || '', wa: active.hp_pemohon || '', nimNip: '', details: [], cleanDesc: active.deskripsi };
                  return `
                    <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:16px;border-radius:12px;gap:12px 16px;">
                      <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Perihal Pengajuan</small><strong style="font-size:15.5px;">${esc(active.judul)}</strong></div>
                      <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Pemohon &amp; Organisasi</small><strong>${esc(active.pemohon || '-')}</strong><small style="display:block;color:var(--text-muted);">${esc(active.unit)}${meta.nimNip ? ' • ' + esc(meta.nimNip) : ''}</small></div>
                      <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Lokasi &amp; Jadwal</small><strong>${esc(active.lokasi)}</strong></div>
                      <div style="min-width:0;overflow-wrap:anywhere;"><small style="color:var(--text-muted);display:block;">Nomor Surat</small><strong>${meta.noSurat ? esc(meta.noSurat) : '<span style="color:var(--text-muted);font-weight:500;">Tidak dicantumkan</span>'}</strong></div>
                      <div>
                        <small style="color:var(--text-muted);display:block;margin-bottom:4px;">Penangan Saat Ini (PIC)</small>
                        ${(() => {
                          const staffRoles = ['Super Admin', 'Kepala Unit', 'Koordinator Media', 'Staf Media', 'Staf Humas', 'Staf Sarpras', 'Teknisi'];
                          const opts = ['Belum Ditugaskan'];
                          (Store.data.users || []).forEach(function (usr) {
                            if (staffRoles.indexOf(usr.peran) > -1) {
                              const nm = String(usr.nama || '').trim();
                              if (nm && opts.indexOf(nm) === -1) opts.push(nm);
                            }
                          });
                          if (opts.indexOf('Admin Darurat') === -1) opts.push('Admin Darurat');
                          if (active.pic && opts.indexOf(active.pic) === -1) opts.push(active.pic);
                          return `<select class="select" id="decPicSelect" onchange="Views.assignDecPic('${esc(active.no_tiket)}', this.value)" style="height:36px;font-size:13px;font-weight:700;">
                            ${opts.map(p => `<option value="${esc(p)}" ${(active.pic || 'Belum Ditugaskan') === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                          </select>`;
                        })()}
                      </div>
                      <div>
                        <small style="color:var(--text-muted);display:block;">No. WhatsApp Pemohon</small>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px;">
                          ${(() => {
                            let waVal = String(meta.wa || '').trim();
                            if (!waVal && Store.data && Array.isArray(Store.data.users)) {
                              const pName = String(active.pemohon || '').trim().toLowerCase();
                              const pEmail = String(active.email_pemohon || '').trim().toLowerCase();
                              const uMatch = Store.data.users.find(function (u) {
                                return (pName && u.nama && String(u.nama).trim().toLowerCase() === pName);
                              }) || Store.data.users.find(function (u) {
                                return (pEmail && u.email && String(u.email).trim().toLowerCase() === pEmail);
                              });
                              if (uMatch) waVal = String(uMatch.hp || uMatch.no_wa || '').trim();
                            }
                            let d = waVal.replace(/\D/g, '');
                            if (d.startsWith('0')) d = '62' + d.slice(1);
                            else if (d.startsWith('8')) d = '62' + d;
                            return `<strong class="tabular">${esc(waVal || '-')}</strong>` + (d.length >= 9 ? `<a href="https://wa.me/${d}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs" style="padding:3px 9px;border-radius:7px;border-color:#16A34A;color:#15803D;background:rgba(22,163,74,0.08);font-weight:700;text-decoration:none;font-size:11.5px;">💬 Chat WA</a>` : '');
                          })()}
                        </div>
                      </div>
                    </div>
                    ${UIHelpers.renderTiketMetaBox ? UIHelpers.renderTiketMetaBox(active, true) : ''}
                  `;
                })()}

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
                ` : ''}
              </div>

              <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;background:var(--bg-subtle);padding:16px;border-radius:12px;">
                <div>
                  <label class="form-label">Catatan Keputusan Kepala Unit</label>
                  <textarea class="textarea" id="decCatatan" placeholder="Tambahkan arahan untuk penangan atau catatan bagi pemohon..."></textarea>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-gold" style="flex:1;" onclick="Views.executeDecision('${esc(active.no_tiket)}','Disetujui')">${icon('check-circle')} Setujui &amp; Teruskan</button>
                  <button type="button" class="btn btn-navy" onclick="Views.executeDecision('${esc(active.no_tiket)}','Revisi')">Revisi</button>
                  <button type="button" class="btn btn-danger" onclick="Views.executeDecision('${esc(active.no_tiket)}','Dibatalkan')">Batalkan</button>
                </div>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  };

  window.Views.setDecFilter = function (f) { _decFilter = f; App.rerenderActive(); };
  window.Views.selectDec = function (id) {
    _selectedDecId = id;
    App.rerenderActive();
    if (window.innerWidth <= 960) {
      setTimeout(function () {
        const panel = document.getElementById('decWorkspacePanel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };
  window.Views.assignDecPic = function (noTiket, picVal) {
    // Hanya simpan pilihan sementara di form; WA & server update baru dikirim saat tombol keputusan diklik.
    const pic = String(picVal || '').trim() || 'Belum Ditugaskan';
    const sel = document.getElementById('decPicSelect');
    if (sel) sel.dataset.pendingPic = pic;
  };
  window.Views.executeDecision = function (noTiket, status) {
    const note = document.getElementById('decCatatan')?.value.trim() || '';
    const sol = document.querySelector('input[name="solusiKonflik"]:checked')?.value || '';
    const decPic = document.getElementById('decPicSelect')?.value.trim() || '';
    const finalNote = [sol, note].filter(Boolean).join(' — ');
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) {
        t.status = status;
        if (decPic) t.pic = decPic;
        t.catatan_keputusan = finalNote;
        if (status === 'Disetujui') { t.konflik_info = ''; if (Store.user) t.disetujui_oleh = (Store.user.nama || Store.role) + ' (' + Store.role + ')'; }
        if (Store.syncBookingWithTicket) Store.syncBookingWithTicket(s, t, false);
      }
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
    App.toast('Pengajuan ' + noTiket + ' → ' + status + ' (WA otomatis dikirim)!', status === 'Dibatalkan' ? 'err' : 'ok');
    const decPayload = { no_tiket: noTiket, status: status, catatan_keputusan: finalNote };
    if (decPic) decPayload.pic = decPic;
    API.call('tiket.updateStatus', decPayload).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 2. MANAJEMEN TUGAS, ANGGARAN & KPI (Sesuai Stitch #15)
  // --------------------------------------------------------------------------
  let _taskUrgentOnly = false;

  window.Views.manajemen = function () {
    const d = Store.data;
    const tasks = _taskUrgentOnly ? (d.tugas || []).filter(t => t.prioritas === 'Urgent' || t.prioritas === 'Hari ini') : (d.tugas || []);

    // Hitung KPI & Pekerjaan 100% Real-Time dari data aktual SIM-HUMAS
    const contents = (d.mediaData && d.mediaData.contents) || [];
    const cntDone = contents.filter(c => ['content_done', 'scheduled', 'published'].includes(c.status)).length;
    const cntProg = contents.filter(c => c.status === 'in_progress' || c.status === 'revision').length;
    const cntQueue = contents.filter(c => c.status === 'draft' || c.status === 'idea').length;
    const newsPub = (d.berita || []).filter(b => b.status === 'Terbit').length;

    // Target wajib Media per bulan: IG Kampus >= 8, IG PMB >= 8, Reels >= 4 (Berita & Desain Non-Sosmed tanpa target)
    function getBeritaKpiDate(b) {
      if (!b) return '';
      const t = String(b.tgl_terbit || '').trim();
      if (t && t !== '2020-01-01') return t;
      return String(b.tanggal || b.created_at || '').trim();
    }
    function collectNonSosmedItems(mCont, tugasList, periodFn) {
      const byKey = {};
      const out = [];
      (mCont || []).filter(c => c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak').forEach(c => {
        const title = String(c.title || '-').trim();
        const k = title.toLowerCase();
        const item = {
          title: title,
          type: c.type || 'Desain & Cetak',
          pic: c.pic || '-',
          date: c.date || c.deadline || '-',
          isTugas: false,
          isUrgent: /urgent|mendesak/i.test(title + ' ' + String(c.notes || '')),
          status: c.status || 'Selesai'
        };
        if (!byKey[k]) { byKey[k] = item; out.push(item); }
      });
      (tugasList || []).filter(t => String(t.bidang || '').toLowerCase() === 'media' && periodFn(t.deadline || t.created_at)).forEach(t => {
        const title = String(t.judul || '-').trim();
        const k = title.toLowerCase();
        const isUrg = Boolean(t.urgent || String(t.prioritas || '').toLowerCase() === 'urgent');
        if (byKey[k]) {
          byKey[k].isTugas = true;
          byKey[k].isUrgent = byKey[k].isUrgent || isUrg;
          byKey[k].status = t.status || byKey[k].status;
          if (!byKey[k].pic || byKey[k].pic === '-') byKey[k].pic = t.pic || '-';
        } else {
          const item = {
            title: title,
            type: t.status ? ('Tugas Media (' + t.status + ')') : 'Tugas Media',
            pic: t.pic || '-',
            date: t.deadline || t.created_at || '-',
            isTugas: true,
            isUrgent: isUrg,
            status: t.status || 'Berjalan'
          };
          byKey[k] = item;
          out.push(item);
        }
      });
      return out;
    }

    function calcMediaMonthKpi(ym) {
      const mCont = contents.filter(c => String(c.date || c.deadline || c.updated_at || '').slice(0, 7) === ym);
      const isPub = c => c.status === 'published';
      const isPmbAcc = c => /pmb/i.test(String(c.account || c.brand || ''));
      const igKampus = mCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmbAcc(c)).length;
      const igPmb = mCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmbAcc(c)).length;
      const reels = mCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels').length;
      const desainNonSosmed = collectNonSosmedItems(mCont, d.tugas, dt => String(dt || '').slice(0, 7) === ym).length;
      const beritaBulan = (d.berita || []).filter(b => b.status === 'Terbit' && getBeritaKpiDate(b).slice(0, 7) === ym).length;
      const pIgK = Math.min(100, Math.round((igKampus / 8) * 100));
      const pIgP = Math.min(100, Math.round((igPmb / 8) * 100));
      const pReels = Math.min(100, Math.round((reels / 4) * 100));
      const mediaPct = Math.round((pIgK + pIgP + pReels) / 3);
      return { ym, igKampus, igPmb, reels, beritaBulan, desainNonSosmed, mediaPct };
    }
    const curYm = new Date().toISOString().slice(0, 7);
    const curYear = curYm.slice(0, 4);
    const monthSet = {};
    monthSet[curYm] = true;
    contents.forEach(c => { const ym = String(c.date || c.deadline || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(ym)) monthSet[ym] = true; });
    (d.berita || []).forEach(b => { const ym = getBeritaKpiDate(b).slice(0, 7); if (/^\d{4}-\d{2}$/.test(ym)) monthSet[ym] = true; });
    const sortedMonths = Object.keys(monthSet).sort(); // kronologis: bulan baru rilis di bawah bulan sebelumnya
    const curMediaKpi = calcMediaMonthKpi(curYm);

    const tkAll = d.tiket || [];
    const tkDone = tkAll.filter(t => ['Disetujui', 'Selesai'].includes(t.status)).length;
    const tkProg = tkAll.filter(t => ['Diproses', 'Revisi'].includes(t.status)).length;
    const tkQueue = tkAll.filter(t => t.status === 'Menunggu').length;

    const pbAll = d.perbaikan || [];
    const pbDone = pbAll.filter(p => p.status === 'Selesai').length;
    const pbProg = pbAll.filter(p => p.status === 'Dalam Pengerjaan').length;
    const pbQueue = pbAll.filter(p => p.status === 'Laporan Masuk').length;

    const invAll = d.inventaris || [];
    const invTotalUnit = invAll.reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
    const invBaikUnit = invAll.filter(a => a.kondisi === 'Baik').reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);

    const tgAll = d.tugas || [];
    const tgDone = tgAll.filter(t => t.status === 'Selesai').length;
    const prAll = d.pengadaan || [];
    const prDone = prAll.filter(p => p.status === 'Selesai' || String(p.tahap || '').indexOf('06') === 0).length;

    const totalJobs = tgAll.length + tkAll.length + contents.length + pbAll.length;
    const doneJobs = tgDone + tkDone + cntDone + pbDone;
    const progJobs = (tgAll.length - tgDone) + tkProg + cntProg + pbProg;
    const queueJobs = tkQueue + cntQueue + pbQueue;
    const pct = (n, tot) => tot ? Math.round((n / tot) * 100) : 0;

    const liveKpi = [
      {
        bidang: 'Bidang Media & Konten (Target Wajib Bulanan)',
        deskripsi: `IG Kampus ${curMediaKpi.igKampus}/8 • IG PMB ${curMediaKpi.igPmb}/8 • Reels ${curMediaKpi.reels}/4 • Berita ${curMediaKpi.beritaBulan} (tanpa target) • Desain Non-Sosmed ${curMediaKpi.desainNonSosmed} (tanpa target)`,
        capaian: curMediaKpi.mediaPct,
        warna: '#0B2945'
      },
      {
        bidang: 'Bidang Layanan Humas & Tiket',
        deskripsi: tkDone + '/' + tkAll.length + ' pengajuan disetujui/selesai',
        capaian: pct(tkDone, tkAll.length),
        warna: '#15803D'
      },
      {
        bidang: 'Bidang Sarpras & Kelayakan Aset',
        deskripsi: invBaikUnit + '/' + invTotalUnit + ' unit aset Baik • ' + pbDone + '/' + pbAll.length + ' perbaikan selesai',
        capaian: (invTotalUnit + pbAll.length) ? pct(invBaikUnit + pbDone, invTotalUnit + pbAll.length) : 0,
        warna: '#D97706'
      },
      {
        bidang: 'Bidang Tugas Staf & Pengadaan',
        deskripsi: tgDone + '/' + tgAll.length + ' tugas staf • ' + prDone + '/' + prAll.length + ' pengadaan tuntas',
        capaian: pct(tgDone + prDone, tgAll.length + prAll.length),
        warna: '#2563EB'
      }
    ];
    const activeKpis = liveKpi.filter(k => k.capaian > 0);
    const avgKpiNum = activeKpis.length ? (activeKpis.reduce((a, b) => a + b.capaian, 0) / activeKpis.length) : 0;
    const avgKpi = avgKpiNum.toFixed(1);
    const kpiDash = Math.round((avgKpiNum / 100) * 251);
    const kpiVerdict = avgKpiNum >= 80 ? 'Performa Sangat Baik' : avgKpiNum >= 60 ? 'Performa Unit Baik' : avgKpiNum > 0 ? 'Perlu Perhatian' : 'Belum Ada Data';

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">MONITORING KINERJA KEPALA UNIT</div>
            <h1 class="page-title">Dasbor Manajerial: Tugas, Anggaran &amp; KPI</h1>
            <p class="page-sub">Analisis KPI real-time otomatis dari seluruh progres Media, Layanan Tiket, Sarpras, Pengadaan, dan Tugas Staf.</p>
          </div>
          <div class="page-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
            ${(Store.role === 'Super Admin' || (Store.user && Store.user.darurat)) ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openSopPjModal()">${icon('users')} Atur PJ Sosmed</button>` : ''}
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.downloadSopInternalPdf()">${icon('file-text')} SOP Internal (PDF)</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.downloadPedomanPublikPdf()">${icon('file-text')} Pedoman Publik (PDF)</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.downloadKpiPdf('monthly', '${curYm}')">${icon('download')} KPI Bulanan</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.downloadKpiPdf('yearly', '${curYear}')">${icon('download')} KPI Tahunan (${curYear})</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Total Pekerjaan Aktif</span><div class="stat-bot"><span class="stat-val tabular">${totalJobs}</span><span class="pill pill-info">Real-Time</span></div></div>
          <div class="card stat-card"><span class="stat-label">Pekerjaan Selesai</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--ok-text);">${doneJobs}</span><span class="pill pill-ok">${pct(doneJobs, totalJobs)}% Tuntas</span></div></div>
          <div class="card stat-card"><span class="stat-label">Dalam Proses</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--warn-text);">${progJobs}</span><span class="pill pill-warn">${pct(progJobs, totalJobs)}% Berjalan</span></div></div>
          <div class="card stat-card"><span class="stat-label">Antrean / Draft</span><div class="stat-bot"><span class="stat-val tabular" style="color:var(--err-text);">${queueJobs}</span><span class="pill pill-err">${pct(queueJobs, totalJobs)}% Antrean</span></div></div>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Capaian Program Kerja &amp; KPI Per Bidang (Otomatis)</h2><span class="pill pill-info">Target KPI: 80%</span></div>
            <div style="display:flex;flex-direction:column;gap:18px;">
              ${liveKpi.map(k => `
                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:6px;gap:8px;">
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
              <circle cx="50" cy="50" r="40" fill="none" stroke="#0B2945" stroke-width="10" stroke-dasharray="${kpiDash} 251" stroke-linecap="round" transform="rotate(-90 50 50)"/>
              <text x="50" y="50" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${avgKpi}%</text>
              <text x="50" y="64" text-anchor="middle" font-size="9" fill="var(--text-muted)">Rata-rata KPI</text>
            </svg>
            <strong style="margin-top:8px;">${kpiVerdict}</strong>
            <small style="color:var(--text-secondary);margin-top:4px;">Dihitung otomatis dari capaian bidang aktif di SIM-HUMAS.</small>
          </div>
        </div>

        <div class="grid grid-3-2">
          <div class="card">
            <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
              <h2 class="sec-title">Pekerjaan Mendesak &amp; Tugas Staf</h2>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <div class="tab-bar">
                  <button type="button" class="tab-btn ${!_taskUrgentOnly ? 'active' : ''}" onclick="Views.setTaskFilter(false)">Semua (${(d.tugas || []).length})</button>
                  <button type="button" class="tab-btn ${_taskUrgentOnly ? 'active' : ''}" onclick="Views.setTaskFilter(true)">Urgent</button>
                </div>
                <button type="button" class="btn btn-gold btn-xs" onclick="Views.openAddTugasModal()">${icon('plus')} Tambah</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${tasks.length ? tasks.map(t => `
                <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
                  <div>
                    <strong style="display:block;font-size:14px;${t.status === 'Selesai' ? 'text-decoration:line-through;opacity:0.65;' : ''}">${esc(t.judul)}</strong>
                    <small style="color:var(--text-secondary);">Bidang: ${esc(t.bidang)} • PIC: ${esc(t.pic)} • Tenggat: ${esc(t.deadline)}</small>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    ${pill(t.status === 'Selesai' ? 'Selesai' : t.prioritas)}
                    ${t.status !== 'Selesai' ? `<button type="button" class="btn btn-outline btn-xs" title="Tandai selesai" onclick="Views.completeTask('${esc(t.id)}')">✓</button>` : ''}
                    ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" title="Hapus tugas" onclick="Views.deleteTask('${esc(t.id)}')">${icon('trash')}</button>` : ''}
                  </div>
                </div>
              `).join('') : '<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada tugas staf. Klik <strong>+ Tambah</strong> untuk menugaskan pekerjaan mendesak.</div>'}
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

        <!-- Laporan KPI Bulanan Otomatis (rilis berurutan per bulan di bawah Anggaran Bidang) -->
        <div class="card" style="margin-top:20px;">
          <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
            <div>
              <h2 class="sec-title">Laporan KPI Bulanan &amp; Tahunan (Otomatis)</h2>
              <small style="color:var(--text-muted);">Target wajib Media/bulan: <strong>IG Kampus (8)</strong>, <strong>IG PMB (8)</strong>, <strong>Reels (4)</strong>. Berita &amp; Desain Non-Sosmed tercatat tanpa target.</small>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              ${Array.from(new Set([curYear].concat(sortedMonths.map(m => String(m || '').slice(0, 4)).filter(Boolean)))).sort((a, b) => b.localeCompare(a)).map(yr => `
                <button type="button" class="btn ${yr === curYear ? 'btn-navy' : 'btn-outline'} btn-sm" onclick="Views.downloadKpiPdf('yearly', '${esc(yr)}')">${icon('printer')} Download KPI Tahunan (${esc(yr)})</button>
              `).join('')}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${sortedMonths.slice().sort((a, b) => b.localeCompare(a)).map(ym => {
              const mk = calcMediaMonthKpi(ym);
              const blnDt = new Date(ym + '-01T00:00:00');
              const blnLbl = isNaN(blnDt.getTime()) ? ym : blnDt.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
              return `
                <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border:1px solid var(--border-light);">
                  <div style="min-width:220px;flex:1;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:14px;text-transform:capitalize;">KPI Bulan ${esc(blnLbl)}</strong>
                      <span class="pill ${mk.mediaPct >= 100 ? 'pill-ok' : mk.mediaPct >= 50 ? 'pill-warn' : 'pill-err'}">Media: ${mk.mediaPct}%</span>
                    </div>
                    <small style="display:block;color:var(--text-secondary);margin-top:4px;">
                      IG Kampus: <b>${mk.igKampus}/8</b> • IG PMB: <b>${mk.igPmb}/8</b> • Reels: <b>${mk.reels}/4</b> • Berita: <b>${mk.beritaBulan}</b> (tanpa target) • Desain/Project Non-Sosmed: <b>${mk.desainNonSosmed}</b> (tanpa target)
                    </small>
                  </div>
                  <button type="button" class="btn btn-gold btn-xs" onclick="Views.downloadKpiPdf('monthly', '${esc(ym)}')">${icon('download')} Download KPI ${esc(blnLbl)}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  };

  window.Views.buildKpiReportData = function (mode, periodKey) {
    const d = Store.data;
    const contents = (d.mediaData && d.mediaData.contents) || [];
    const isPub = c => c.status === 'published';
    const isPmbAcc = c => /pmb/i.test(String(c.account || c.brand || ''));
    const getBeritaDt = b => {
      const t = String((b && b.tgl_terbit) || '').trim();
      return (t && t !== '2020-01-01') ? t : String((b && (b.tanggal || b.created_at)) || '').trim();
    };
    const filterByPeriod = function (dtStr) {
      const s = String(dtStr || '');
      return mode === 'yearly' ? s.slice(0, 4) === String(periodKey) : s.slice(0, 7) === String(periodKey);
    };
    const mCont = contents.filter(c => filterByPeriod(c.date || c.deadline || c.updated_at));
    const igKampus = mCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmbAcc(c)).length;
    const igPmb = mCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmbAcc(c)).length;
    const reels = mCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels').length;
    const nonSosmedByKey = {};
    const nonSosmedItems = [];
    mCont.filter(c => c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak').forEach(c => {
      const title = String(c.title || '-').trim();
      const k = title.toLowerCase();
      const item = {
        title: title,
        type: c.type || 'Desain & Cetak',
        pic: c.pic || '-',
        date: c.date || c.deadline || '-',
        isTugas: false,
        isUrgent: /urgent|mendesak/i.test(title + ' ' + String(c.notes || '')),
        status: c.status || 'Selesai'
      };
      if (!nonSosmedByKey[k]) { nonSosmedByKey[k] = item; nonSosmedItems.push(item); }
    });
    (d.tugas || []).filter(t => String(t.bidang || '').toLowerCase() === 'media' && filterByPeriod(t.deadline || t.created_at)).forEach(t => {
      const title = String(t.judul || '-').trim();
      const k = title.toLowerCase();
      const isUrg = Boolean(t.urgent || String(t.prioritas || '').toLowerCase() === 'urgent');
      if (nonSosmedByKey[k]) {
        nonSosmedByKey[k].isTugas = true;
        nonSosmedByKey[k].isUrgent = nonSosmedByKey[k].isUrgent || isUrg;
        nonSosmedByKey[k].status = t.status || nonSosmedByKey[k].status;
        if (!nonSosmedByKey[k].pic || nonSosmedByKey[k].pic === '-') nonSosmedByKey[k].pic = t.pic || '-';
      } else {
        const item = {
          title: title,
          type: t.status ? ('Tugas Media (' + t.status + ')') : 'Tugas Media',
          pic: t.pic || '-',
          date: t.deadline || t.created_at || '-',
          isTugas: true,
          isUrgent: isUrg,
          status: t.status || 'Berjalan'
        };
        nonSosmedByKey[k] = item;
        nonSosmedItems.push(item);
      }
    });
    const desainNonSosmed = nonSosmedItems.length;
    const beritaCount = (d.berita || []).filter(b => b.status === 'Terbit' && filterByPeriod(getBeritaDt(b))).length;
    const tkPeriod = (d.tiket || []).filter(t => filterByPeriod(t.created_at || t.target_selesai));
    const tkDone = tkPeriod.filter(t => ['Disetujui', 'Selesai'].includes(t.status)).length;
    const tkBeritaIn = tkPeriod.filter(t => t.jenis_layanan === 'Publikasi Berita').length;
    const tkDesainIn = tkPeriod.filter(t => t.jenis_layanan === 'Permintaan Desain').length;
    const pbPeriod = (d.perbaikan || []).filter(p => filterByPeriod(p.created_at));
    const pbDone = pbPeriod.filter(p => p.status === 'Selesai').length;

    const invAll = d.inventaris || [];
    const invTotalUnit = invAll.reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
    const invBaikUnit = invAll.filter(a => a.kondisi === 'Baik').reduce((s, a) => s + Math.max(1, Number(a.jumlah || 1)), 0);
    const tgPeriod = (d.tugas || []).filter(t => filterByPeriod(t.deadline || t.created_at));
    const tgDone = tgPeriod.filter(t => t.status === 'Selesai').length;
    const prPeriod = (d.pengadaan || []).filter(p => filterByPeriod(p.created_at || p.tanggal));
    const prDone = prPeriod.filter(p => p.status === 'Selesai' || String(p.tahap || '').indexOf('06') === 0).length;

    const tgtMul = mode === 'yearly' ? 12 : 1;
    const tIgK = 8 * tgtMul, tIgP = 8 * tgtMul, tReels = 4 * tgtMul;
    const pK = Math.min(100, Math.round((igKampus / tIgK) * 100));
    const pP = Math.min(100, Math.round((igPmb / tIgP) * 100));
    const pR = Math.min(100, Math.round((reels / tReels) * 100));
    const avgMedia = Math.round((pK + pP + pR) / 3);
    const pTk = tkPeriod.length ? Math.round((tkDone / tkPeriod.length) * 100) : 0;
    const pPb = pbPeriod.length ? Math.round((pbDone / pbPeriod.length) * 100) : 0;
    const pSarpras = (invTotalUnit + pbPeriod.length) ? Math.round(((invBaikUnit + pbDone) / (invTotalUnit + pbPeriod.length)) * 100) : 0;
    const pTugas = (tgPeriod.length + prPeriod.length) ? Math.round(((tgDone + prDone) / (tgPeriod.length + prPeriod.length)) * 100) : 0;

    const pdfBidang = [
      {
        bidang: `Bidang Media & Konten (Target Wajib ${mode === 'yearly' ? 'Tahunan' : 'Bulanan'})`,
        deskripsi: `IG Kampus ${igKampus}/${tIgK} • IG PMB ${igPmb}/${tIgP} • Reels ${reels}/${tReels} • Berita ${beritaCount} (${tkBeritaIn} pengajuan) • Desain Non-Sosmed ${desainNonSosmed} (${tkDesainIn} pengajuan)`,
        capaian: avgMedia,
        warna: '#0B2945'
      },
      {
        bidang: 'Bidang Layanan Humas & Tiket',
        deskripsi: `${tkDone}/${tkPeriod.length} pengajuan disetujui/selesai`,
        capaian: pTk,
        warna: '#15803D'
      },
      {
        bidang: 'Bidang Sarpras & Kelayakan Aset',
        deskripsi: `${invBaikUnit}/${invTotalUnit} unit aset Baik • ${pbDone}/${pbPeriod.length} perbaikan selesai`,
        capaian: pSarpras,
        warna: '#D97706'
      },
      {
        bidang: 'Bidang Tugas Staf & Pengadaan',
        deskripsi: `${tgDone}/${tgPeriod.length} tugas staf • ${prDone}/${prPeriod.length} pengadaan tuntas`,
        capaian: pTugas,
        warna: '#2563EB'
      }
    ];
    const activeBidang = pdfBidang.filter(b => b.capaian > 0);
    const avgAllNum = activeBidang.length ? (activeBidang.reduce((a, b) => a + b.capaian, 0) / activeBidang.length) : 0;
    const avgAllStr = avgAllNum.toFixed(1);
    const donutDash = Math.round((avgAllNum / 100) * 251);
    const donutVerdict = avgAllNum >= 80 ? 'Performa Sangat Baik' : avgAllNum >= 60 ? 'Performa Unit Baik' : avgAllNum > 0 ? 'Perlu Perhatian' : 'Belum Ada Data';

    const titleLabel = mode === 'yearly'
      ? ('LAPORAN CAPAIAN KINERJA (KPI) TAHUNAN — TAHUN ' + periodKey)
      : ('LAPORAN CAPAIAN KINERJA (KPI) BULANAN — ' + new Date(periodKey + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }).toUpperCase());

    // nonSosmedItems sudah didefinisikan & dideduplikasi di atas agar tidak terhitung dobel dengan Tugas Mendesak
    const logoUrl = (location.origin !== 'null' ? location.origin + '/' : '') + 'assets/logo-iaihm.jpg';
    const kpiDocCode = 'KPI-' + String(periodKey || new Date().getFullYear()).toUpperCase();
    const verifyBase = location.origin !== 'null' ? (location.origin + location.pathname) : '';
    const kpiApproveUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(kpiDocCode);
    const kpiFullUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(kpiDocCode) + '&view=full';
    const ttdQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(kpiApproveUrl, 78, '#0B2945') : '';
    const fullQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(kpiFullUrl, 52, '#0B2945') : '';
    const barHtml = (pctVal, col) => `<div style="width:100%;height:7px;background:#E2E8F0;border-radius:999px;overflow:hidden;margin-top:4px;"><div style="width:${pctVal}%;height:100%;background:${col};"></div></div>`;
    const pill = (txt, bg, col) => `<span style="background:${bg};color:${col};padding:3px 10px;border-radius:999px;font-size:10.5px;font-weight:700;white-space:nowrap;display:inline-block;">${txt}</span>`;
    const badgeHtml = (pctVal, noTarget, emptyZero, emptyTxt) => {
      if (emptyZero) return pill(emptyTxt || 'Aman / Nihil', '#ECFDF5', '#15803D');
      if (noTarget) return pill('Pelaporan', '#EFF6FF', '#1D4ED8');
      if (pctVal >= 100) return pill('Tercapai', '#ECFDF5', '#15803D');
      if (pctVal >= 50) return pill('Berjalan', '#FEF3C7', '#B45309');
      return pill('Perlu Perhatian', '#FEE2E2', '#B91C1C');
    };

    const styles = `
      .kpi-doc{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#0F2334;font-size:12px;line-height:1.45;background:#fff;}
      .kpi-doc *{box-sizing:border-box;}
      .kpi-doc .kop{display:flex;align-items:center;gap:14px;border-bottom:3px double #0B2945;padding-bottom:10px;margin-bottom:16px;}
      .kpi-doc .kop img{width:60px;height:60px;object-fit:contain;flex-shrink:0;}
      .kpi-doc .doc-head{text-align:center;margin-bottom:16px;}
      .kpi-doc .doc-head h1{font-size:15px;margin:0 0 4px;color:#0B2945;letter-spacing:0.03em;text-decoration:underline;}
      .kpi-doc .doc-head .sub{color:#4B5D6B;font-size:11px;}
      .kpi-doc .sum-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;}
      .kpi-doc .sum-box{border:1px solid #CBD5E1;border-top:3px solid #0B2945;border-radius:8px;padding:9px 11px;background:#F8FAFC;}
      .kpi-doc .sum-lbl{font-size:10px;color:#64748B;text-transform:uppercase;font-weight:700;letter-spacing:0.04em;}
      .kpi-doc .sum-val{font-size:18px;font-weight:800;color:#0B2945;margin-top:2px;}
      .kpi-doc table{width:100%;border-collapse:collapse;margin-bottom:16px;}
      .kpi-doc th,.kpi-doc td{border:1px solid #CBD5E1;padding:7px 9px;text-align:left;vertical-align:middle;}
      .kpi-doc th{background:#0B2945;color:#fff;font-size:11px;font-weight:700;letter-spacing:0.03em;}
      .kpi-doc tbody tr:nth-child(even){background:#F8FAFC;}
      .kpi-doc .num{text-align:center;font-weight:700;}
      .kpi-doc .diag-grid{display:grid;grid-template-columns:2fr 1fr;gap:12px;margin-bottom:16px;page-break-inside:avoid;}
      .kpi-doc .diag-card{border:1px solid #CBD5E1;border-radius:10px;padding:12px 14px;background:#fff;}
      .kpi-doc .diag-title{font-size:12px;font-weight:800;color:#0B2945;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;}
      .kpi-doc .foot-wrap{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-top:18px;page-break-inside:avoid;}
      .kpi-doc .ttd-box{text-align:center;min-width:230px;font-size:12px;}
      .kpi-doc .ttd-qr{margin:8px auto 6px;display:flex;justify-content:center;}
      @media(max-width:720px){.kpi-doc .sum-grid{grid-template-columns:repeat(2,1fr);} .kpi-doc .diag-grid{grid-template-columns:1fr;} .kpi-doc table{font-size:11px;}}
    `;

    const bodyHtml = `<div class="kpi-doc">
      <div class="kop">
        <img src="${esc(logoUrl)}" onerror="this.style.display='none'"/>
        <div>
          <strong style="font-size:15px;line-height:1.25;display:block;color:#0B2945;">${esc(d.settings.NAMA_KAMPUS).replace(/\s+(KH\.\s*)/i, '<br/>$1')}</strong>
          <div style="font-size:12px;font-weight:600;color:#1E3A5F;margin-top:2px;">${esc(d.settings.NAMA_UNIT)}</div>
          <div style="font-size:10px;color:#4B5D6B;white-space:nowrap;">Jl. Cengger Ayam No. 24 Tulusrejo, Lowokwaru, Kota Malang</div>
        </div>
      </div>
      <div class="doc-head">
        <h1>${esc(titleLabel)}</h1>
        <div class="sub">Dicetak otomatis oleh SIM-HUMAS pada ${new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })} WIB</div>
      </div>
      <div class="sum-grid">
        <div class="sum-box"><div class="sum-lbl">Capaian Media Wajib</div><div class="sum-val">${avgMedia}%</div></div>
        <div class="sum-box" style="border-top-color:#15803D;"><div class="sum-lbl">Layanan &amp; Tiket</div><div class="sum-val">${tkPeriod.length ? (tkDone + '/' + tkPeriod.length + ' (' + pTk + '%)') : '0/0 (Nihil)'}</div></div>
        <div class="sum-box" style="border-top-color:#D97706;"><div class="sum-lbl">Berita &amp; Non-Sosmed</div><div class="sum-val">${beritaCount + desainNonSosmed} Karya</div></div>
        <div class="sum-box" style="border-top-color:#2563EB;"><div class="sum-lbl">Pemeliharaan Sarpras</div><div class="sum-val">${pbPeriod.length ? (pbDone + '/' + pbPeriod.length + ' (' + pPb + '%)') : '0/0 (Aman)'}</div></div>
      </div>
      <table>
        <thead><tr><th>Indikator Kinerja (KPI)</th><th class="num" style="width:105px;">Target / Masuk</th><th class="num" style="width:105px;">Realisasi</th><th class="num" style="width:120px;">Capaian</th><th class="num" style="width:126px;">Status</th></tr></thead>
        <tbody>
          <tr><td><strong>Media — IG Kampus</strong><br/><small style="color:#64748B;">Konten resmi published ke IG Kampus</small></td><td class="num">${tIgK}</td><td class="num">${igKampus}</td><td class="num">${pK}%${barHtml(pK, '#0B2945')}</td><td class="num">${badgeHtml(pK, false)}</td></tr>
          <tr><td><strong>Media — IG PMB</strong><br/><small style="color:#64748B;">Konten resmi published ke IG PMB</small></td><td class="num">${tIgP}</td><td class="num">${igPmb}</td><td class="num">${pP}%${barHtml(pP, '#0B2945')}</td><td class="num">${badgeHtml(pP, false)}</td></tr>
          <tr><td><strong>Media — Reels (IG Kampus &amp; PMB)</strong><br/><small style="color:#64748B;">Video pendek format Reels published</small></td><td class="num">${tReels}</td><td class="num">${reels}</td><td class="num">${pR}%${barHtml(pR, '#1D4ED8')}</td><td class="num">${badgeHtml(pR, false)}</td></tr>
          <tr><td><strong>Publikasi Berita Kampus</strong><br/><small style="color:#64748B;">Rilis berita resmi portal kampus</small></td><td class="num">${tkBeritaIn} Pengajuan<br/><small style="color:#64748B;font-weight:400;">Tanpa Target Wajib</small></td><td class="num">${beritaCount} Berita</td><td class="num">—</td><td class="num">${badgeHtml(100, true)}</td></tr>
          <tr><td><strong>Desain &amp; Project Non-Sosmed</strong><br/><small style="color:#64748B;">Desain cetak, sertifikat, banner &amp; tugas internal</small></td><td class="num">${tkDesainIn} Pengajuan<br/><small style="color:#64748B;font-weight:400;">Tanpa Target Wajib</small></td><td class="num">${desainNonSosmed} Project</td><td class="num">—</td><td class="num">${badgeHtml(100, true)}</td></tr>
          <tr><td><strong>Layanan Humas &amp; Peminjaman (Tiket)</strong><br/><small style="color:#64748B;">Permohonan masuk &amp; disetujui/selesai</small></td><td class="num">${tkPeriod.length} Masuk</td><td class="num">${tkDone} Selesai</td><td class="num">${tkPeriod.length ? (pTk + '%' + barHtml(pTk, '#15803D')) : '—'}</td><td class="num">${badgeHtml(pTk, false, tkPeriod.length === 0, 'Nihil')}</td></tr>
          <tr><td><strong>Pemeliharaan &amp; Perbaikan Sarpras</strong><br/><small style="color:#64748B;">Laporan kerusakan terselesaikan</small></td><td class="num">${pbPeriod.length} Laporan</td><td class="num">${pbDone} Selesai</td><td class="num">${pbPeriod.length ? (pPb + '%' + barHtml(pPb, '#D97706')) : '—'}</td><td class="num">${badgeHtml(pPb, false, pbPeriod.length === 0, 'Aman / Nihil')}</td></tr>
        </tbody>
      </table>
      <div class="diag-grid">
        <div class="diag-card">
          <div class="diag-title"><span>CAPAIAN PROGRAM KERJA &amp; KPI PER BIDANG</span><span style="background:#EFF6FF;color:#1D4ED8;padding:2px 8px;border-radius:999px;font-size:10px;">Target KPI: 80%</span></div>
          <div style="display:flex;flex-direction:column;gap:9px;">
            ${pdfBidang.map(b => `
              <div>
                <div style="display:flex;justify-content:space-between;gap:8px;font-size:11px;margin-bottom:3px;">
                  <div><strong>${esc(b.bidang)}</strong> <span style="color:#64748B;font-size:10px;">• ${esc(b.deskripsi)}</span></div>
                  <strong>${b.capaian}%</strong>
                </div>
                <div style="width:100%;height:8px;background:#E2E8F0;border-radius:999px;overflow:hidden;"><div style="width:${b.capaian}%;height:100%;background:${b.warna};"></div></div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="diag-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
          <svg width="96" height="96" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" fill="none" stroke="#E2E8F0" stroke-width="10"/>
            <circle cx="50" cy="50" r="40" fill="none" stroke="#0B2945" stroke-width="10" stroke-dasharray="${donutDash} 251" stroke-linecap="round" transform="rotate(-90 50 50)"/>
            <text x="50" y="50" text-anchor="middle" font-size="18" font-weight="800" fill="#0B2945">${avgAllStr}%</text>
            <text x="50" y="64" text-anchor="middle" font-size="9" fill="#64748B">Rata-rata KPI</text>
          </svg>
          <strong style="margin-top:6px;font-size:12px;color:#0B2945;">${donutVerdict}</strong>
          <small style="color:#64748B;font-size:10px;margin-top:2px;">Dihitung otomatis dari capaian bidang aktif di SIM-HUMAS.</small>
        </div>
      </div>
      ${nonSosmedItems.length ? `<strong style="font-size:12px;display:block;margin-bottom:6px;color:#0B2945;">Rincian Desain &amp; Project Non-Sosmed (${nonSosmedItems.length}):</strong>
      <table><thead><tr><th>Judul Project / Pekerjaan</th><th>Kategori</th><th>Format / Status</th><th>PIC</th><th>Tanggal</th></tr></thead><tbody>
        ${nonSosmedItems.map(x => {
          const katBadge = x.isUrgent
            ? pill('🔥 Pekerjaan Mendesak', '#FEE2E2', '#B91C1C')
            : (x.isTugas ? pill('⚡ Pekerjaan Mendesak / Tugas', '#FEF3C7', '#B45309') : pill('🎨 Desain Non-Sosmed', '#EFF6FF', '#1D4ED8'));
          return `<tr><td>${esc(x.title)}</td><td>${katBadge}</td><td>${esc(x.type || '-')}</td><td>${esc(x.pic || '-')}</td><td>${esc(x.date || '-')}</td></tr>`;
        }).join('')}
      </tbody></table>` : ''}
      <div class="foot-wrap">
        <div style="min-width:1px;"></div>
        <div class="ttd-box">
          <div>Malang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div style="margin-top:2px;font-weight:700;">Kepala Unit Media, Humas &amp; Sarpras</div>
          <div class="ttd-qr">${ttdQrSvg}</div>
          <div style="font-weight:700;text-decoration:underline;">${esc(d.settings.KEPALA_UNIT_NAMA || 'Fahmi Rahmatulloh Adzani, S.Pd.')}</div>
        </div>
      </div>
    </div>`;

    return { titleLabel, styles, bodyHtml, kpiDocCode, fullQrSvg };
  };

  window.Views.downloadKpiPdf = function (mode, periodKey) {
    const rep = Views.buildKpiReportData(mode, periodKey);
    Views.openPrintableDoc({ titleLabel: rep.titleLabel, docNomor: rep.kpiDocCode, fullQrSvg: rep.fullQrSvg, styles: rep.styles, bodyHtml: rep.bodyHtml });
  };

  window.Views.buildSopInternalData = function () {
    const d = Store.data || {};
    const settings = d.settings || {};
    const kampusNama = (settings.NAMA_KAMPUS && settings.NAMA_KAMPUS !== 'Universitas Negeri Nusantara')
      ? settings.NAMA_KAMPUS
      : 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const unitNama = settings.NAMA_UNIT || 'Unit Media, Humas & Sarana Prasarana';
    const kepalaNama = settings.KEPALA_UNIT_NAMA || 'Fahmi Rahmatulloh Adzani, S.Pd.';
    const yr = String(new Date().getFullYear());
    const tglCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const sopCode = 'SOP-INTERNAL-' + yr;
    const sopNomor = 'SOP/SH-INT/01/' + yr;
    const logoUrl = (location.origin !== 'null' ? location.origin + '/' : '') + 'assets/logo-iaihm.jpg';
    const verifyBase = location.origin !== 'null' ? (location.origin + location.pathname) : '';
    const sopApproveUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(sopCode);
    const sopWarekUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(sopCode + '-WAREK2');
    const sopFullUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(sopCode) + '&view=full';
    const ttdQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(sopApproveUrl, 76, '#0B2945') : '';
    const warekQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(sopWarekUrl, 76, '#0B2945') : '';
    const fullQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(sopFullUrl, 46, '#0B2945') : '';
    const pjRows = (typeof Views.getSopPjSosmedList === 'function') ? Views.getSopPjSosmedList() : [];

    const styles = `
      .sop-doc{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#0F2334;font-size:11.5px;line-height:1.5;background:#fff;}
      .sop-doc *{box-sizing:border-box;}
      .sop-doc .kop{display:flex;align-items:center;gap:14px;border-bottom:3px double #0B2945;padding-bottom:10px;margin-bottom:14px;}
      .sop-doc .kop img{width:62px;height:62px;object-fit:contain;flex-shrink:0;}
      .sop-doc .hero-banner{background:linear-gradient(135deg,#0B2945 0%,#153E6C 100%);color:#fff;border-radius:12px;padding:18px 20px;margin-bottom:14px;border-left:6px solid #F5C443;}
      .sop-doc .hero-eyebrow{font-size:10px;font-weight:800;letter-spacing:0.12em;color:#F5C443;text-transform:uppercase;margin-bottom:4px;}
      .sop-doc .hero-banner h1{margin:0 0 4px;font-size:18px;letter-spacing:0.02em;color:#fff;}
      .sop-doc .hero-banner p{margin:0;font-size:11.5px;color:#E2E8F0;}
      .sop-doc .meta-table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:11px;}
      .sop-doc .meta-table td{border:1px solid #CBD5E1;padding:6px 10px;}
      .sop-doc .meta-table td.lbl{background:#F1F5F9;font-weight:700;color:#0B2945;width:18%;}
      .sop-doc .sec-h{display:flex;align-items:center;gap:8px;margin:16px 0 10px;padding-bottom:5px;border-bottom:2px solid #0B2945;}
      .sop-doc .sec-num{background:#0B2945;color:#F5C443;font-weight:800;font-size:11px;padding:2px 8px;border-radius:6px;}
      .sop-doc .sec-h h2{margin:0;font-size:13.5px;color:#0B2945;text-transform:uppercase;letter-spacing:0.03em;}
      .sop-doc .diagram-box{border:1px solid #CBD5E1;border-radius:10px;padding:12px;background:#F8FAFC;margin-bottom:14px;page-break-inside:avoid;}
      .sop-doc .diagram-cap{text-align:center;font-size:10.5px;color:#475569;margin-top:6px;font-weight:600;}
      .sop-doc .role-grid{display:grid;grid-template-columns:1fr;gap:10px;margin-bottom:12px;}
      .sop-doc .role-card{border:1px solid #CBD5E1;border-left:5px solid #0B2945;border-radius:9px;padding:11px 14px;background:#fff;page-break-inside:avoid;}
      .sop-doc .role-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;}
      .sop-doc .role-title{font-size:12.5px;font-weight:800;color:#0B2945;}
      .sop-doc .role-tag{font-size:10px;font-weight:700;padding:2px 9px;border-radius:999px;background:#EFF6FF;color:#1D4ED8;white-space:nowrap;}
      .sop-doc .role-list{margin:0;padding-left:18px;}
      .sop-doc .role-list li{margin-bottom:3.5px;color:#1E293B;}
      .sop-doc table.std{width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px;}
      .sop-doc table.std th,.sop-doc table.std td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;vertical-align:middle;}
      .sop-doc table.std th{background:#0B2945;color:#fff;font-size:10.5px;font-weight:700;}
      .sop-doc table.std tbody tr:nth-child(even){background:#F8FAFC;}
      .sop-doc .c{text-align:center;}
      .sop-doc .b-r{background:#0B2945;color:#fff;padding:2px 7px;border-radius:5px;font-weight:800;font-size:10px;display:inline-block;white-space:nowrap;}
      .sop-doc .b-a{background:#FEF3C7;color:#B45309;padding:2px 7px;border-radius:5px;font-weight:800;font-size:10px;display:inline-block;border:1px solid #F59E0B;white-space:nowrap;}
      .sop-doc .b-s{background:#ECFDF5;color:#15803D;padding:2px 7px;border-radius:5px;font-weight:700;font-size:10px;display:inline-block;white-space:nowrap;}
      .sop-doc .rule-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;page-break-inside:avoid;}
      .sop-doc .rule-card{border:1px solid #CBD5E1;border-top:3px solid #D97706;border-radius:8px;padding:9px 11px;background:#FFFBEB;}
      .sop-doc .rule-card strong{display:block;color:#0B2945;font-size:11.5px;margin-bottom:3px;}
      .sop-doc .rule-card p{margin:0;font-size:10.5px;color:#334155;}
      .sop-doc .kpi-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;page-break-inside:avoid;}
      .sop-doc .kpi-pill{border:1px solid #CBD5E1;border-radius:8px;padding:8px 10px;background:#F8FAFC;text-align:center;}
      .sop-doc .kpi-pill b{display:block;font-size:14px;color:#0B2945;}
      .sop-doc .kpi-pill span{font-size:10px;color:#475569;font-weight:600;}
      .sop-doc .fill-line{display:inline-block;min-width:130px;border-bottom:1px dashed #64748B;height:14px;}
      .sop-doc .pb{page-break-before:always;padding-top:4px;}
      .sop-doc .note-box{border:1px solid #BFDBFE;background:#EFF6FF;border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:11px;color:#1E3A8A;page-break-inside:avoid;}
      .sop-doc .sign-wrap{display:block;width:100%;margin-top:22px;page-break-inside:avoid;}
      .sop-doc .sign-cols{display:grid;grid-template-columns:1fr 1fr;width:100%;gap:24px;align-items:end;}
      .sop-doc .ttd-box{text-align:center;width:100%;font-size:11.5px;}
      .sop-doc .ttd-qr{margin:7px auto 5px;display:flex;justify-content:center;}
      @media(max-width:760px){.sop-doc .rule-grid,.sop-doc .kpi-strip{grid-template-columns:1fr 1fr;} .sop-doc .sign-wrap{flex-direction:column;align-items:flex-start;} .sop-doc .sign-cols{flex-wrap:wrap;gap:20px;}}
    `;

    const orgSvg = `
      <svg viewBox="0 0 820 305" width="100%" style="display:block;max-height:285px;" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0B2945"/>
          </marker>
        </defs>
        <!-- Level 1: Pimpinan (Wakil Rektor II) -->
        <rect x="285" y="8" width="250" height="44" rx="8" fill="#1E293B"/>
        <text x="410" y="27" text-anchor="middle" fill="#F5C443" font-size="11.5" font-weight="800">WAKIL REKTOR II</text>
        <text x="410" y="42" text-anchor="middle" fill="#CBD5E1" font-size="9.5">Arahan Strategis &amp; Monitoring Ekosistem</text>
        <line x1="410" y1="52" x2="410" y2="74" stroke="#0B2945" stroke-width="2" marker-end="url(#arrNavy)"/>

        <!-- Level 2: Atasan -->
        <rect x="145" y="76" width="530" height="58" rx="10" fill="#0B2945" stroke="#F5C443" stroke-width="2"/>
        <text x="410" y="96" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="800">ATASAN / KEPALA UNIT MEDIA, HUMAS &amp; SARPRAS</text>
        <text x="410" y="112" text-anchor="middle" fill="#FDE68A" font-size="9.2" font-weight="700">Penanggung Jawab Penuh Teknis Acara • Pemberitaan • Sortir/Edit Foto • Kendali Sarpras</text>
        <text x="410" y="126" text-anchor="middle" fill="#CBD5E1" font-size="8.8">Titik Keputusan Satu Pintu (Ruang Kerja Keputusan &amp; Evaluasi KPI)</text>

        <!-- Branches from Atasan -->
        <line x1="410" y1="134" x2="410" y2="154" stroke="#0B2945" stroke-width="2"/>
        <line x1="135" y1="154" x2="685" y2="154" stroke="#0B2945" stroke-width="2"/>
        <line x1="135" y1="154" x2="135" y2="174" stroke="#0B2945" stroke-width="2" marker-end="url(#arrNavy)"/>
        <line x1="410" y1="154" x2="410" y2="174" stroke="#0B2945" stroke-width="2" marker-end="url(#arrNavy)"/>
        <line x1="685" y1="154" x2="685" y2="174" stroke="#0B2945" stroke-width="2" marker-end="url(#arrNavy)"/>

        <!-- Level 3A: Koor Media Kampus -->
        <rect x="18" y="176" width="234" height="60" rx="9" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.8"/>
        <text x="135" y="194" text-anchor="middle" fill="#1E3A8A" font-size="11" font-weight="800">KOORDINATOR MEDIA KAMPUS</text>
        <text x="135" y="209" text-anchor="middle" fill="#1D4ED8" font-size="9" font-weight="700">PJ Konten Kampus • Lead Grafis &amp; Foto</text>
        <text x="135" y="224" text-anchor="middle" fill="#334155" font-size="8.8">IG Kampus (8/bln) • Publikasi Pasca-Acara H+2</text>

        <!-- Level 3B: Koor Media PMB -->
        <rect x="293" y="176" width="234" height="60" rx="9" fill="#F0FDFA" stroke="#0F766E" stroke-width="1.8"/>
        <text x="410" y="194" text-anchor="middle" fill="#115E59" font-size="11" font-weight="800">KOORDINATOR MEDIA PMB</text>
        <text x="410" y="209" text-anchor="middle" fill="#0F766E" font-size="9" font-weight="700">PJ Konten PMB • Lead Video / Reels</text>
        <text x="410" y="224" text-anchor="middle" fill="#334155" font-size="8.8">IG PMB (8/bln) • Reels (4/bln) • Branding PMB</text>

        <!-- Level 3C: Staf Sarpras -->
        <rect x="568" y="176" width="234" height="60" rx="9" fill="#ECFDF5" stroke="#15803D" stroke-width="1.8"/>
        <text x="685" y="195" text-anchor="middle" fill="#14532D" font-size="11.5" font-weight="800">STAF SARANA PRASARANA</text>
        <text x="685" y="210" text-anchor="middle" fill="#15803D" font-size="9.5" font-weight="700">Aset, Maintenance &amp; Fasilitas Acara</text>
        <text x="685" y="224" text-anchor="middle" fill="#334155" font-size="9">Kode/QR Aset • Perbaikan • Kalender Ruang</text>

        <!-- Coordination dashed line between Koor Kampus & Koor PMB -->
        <line x1="252" y1="206" x2="293" y2="206" stroke="#D97706" stroke-width="1.8" stroke-dasharray="4,3"/>
        <text x="272.5" y="199" text-anchor="middle" fill="#B45309" font-size="8" font-weight="700">Sinergi</text>

        <!-- Level 4: Staf Media under both Koordinator -->
        <line x1="135" y1="236" x2="135" y2="255" stroke="#1D4ED8" stroke-width="1.8" marker-end="url(#arrNavy)"/>
        <line x1="410" y1="236" x2="410" y2="255" stroke="#0F766E" stroke-width="1.8" marker-end="url(#arrNavy)"/>
        <rect x="18" y="257" width="510" height="42" rx="8" fill="#FFFBEB" stroke="#D97706" stroke-width="1.6"/>
        <text x="273" y="274" text-anchor="middle" fill="#92400E" font-size="9.6" font-weight="800">STAF MEDIA (Desain Grafis • Fotografi • Videografi/Reels • Berita • Admin Sosmed)</text>
        <text x="273" y="289" text-anchor="middle" fill="#78350F" font-size="8.4">Melapor teknis ke Koordinator terkait • Pendampingan rutin 2× sebulan • Update status SIM-HUMAS</text>
      </svg>
    `;

    const flowSvg = `
      <svg viewBox="0 0 820 198" width="100%" style="display:block;max-height:192px;" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrFlow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0B2945"/>
          </marker>
        </defs>
        <!-- Step 1 -->
        <rect x="6" y="14" width="146" height="142" rx="9" fill="#F8FAFC" stroke="#0B2945" stroke-width="1.6"/>
        <rect x="6" y="14" width="146" height="26" rx="8" fill="#0B2945"/>
        <text x="79" y="31" text-anchor="middle" fill="#F5C443" font-size="10" font-weight="800">1. H-7 s.d. H-3</text>
        <text x="79" y="55" text-anchor="middle" fill="#0B2945" font-size="10.5" font-weight="800">Pengajuan &amp; Disposisi</text>
        <text x="79" y="72" text-anchor="middle" fill="#334155" font-size="9">Tiket masuk SIM-HUMAS</text>
        <text x="79" y="86" text-anchor="middle" fill="#334155" font-size="9">(WA ke Pemohon &amp; Atasan).</text>
        <text x="79" y="103" text-anchor="middle" fill="#0B2945" font-size="9" font-weight="700">Atasan tetapkan PIC</text>
        <text x="79" y="117" text-anchor="middle" fill="#334155" font-size="9">di Ruang Kerja Keputusan</text>
        <text x="79" y="131" text-anchor="middle" fill="#15803D" font-size="8.8" font-weight="700">→ WA Otomatis ke PIC</text>

        <line x1="152" y1="85" x2="170" y2="85" stroke="#0B2945" stroke-width="2" marker-end="url(#arrFlow)"/>

        <!-- Step 2 -->
        <rect x="172" y="14" width="146" height="142" rx="9" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.6"/>
        <rect x="172" y="14" width="146" height="26" rx="8" fill="#1D4ED8"/>
        <text x="245" y="31" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">2. H-2 s.d. H-1</text>
        <text x="245" y="55" text-anchor="middle" fill="#1E3A8A" font-size="10.5" font-weight="800">Kesiapan Pra-Acara</text>
        <text x="245" y="72" text-anchor="middle" fill="#1E293B" font-size="9" font-weight="700">Koor Kampus:</text>
        <text x="245" y="85" text-anchor="middle" fill="#334155" font-size="9">Setor grafis final (H-2)</text>
        <text x="245" y="102" text-anchor="middle" fill="#15803D" font-size="9" font-weight="700">Staf Sarpras:</text>
        <text x="245" y="115" text-anchor="middle" fill="#334155" font-size="9">Siapkan ruang &amp; perangkat</text>
        <text x="245" y="132" text-anchor="middle" fill="#B45309" font-size="8.8" font-weight="700">WA Agenda H-1 (12.00)</text>

        <line x1="318" y1="85" x2="336" y2="85" stroke="#0B2945" stroke-width="2" marker-end="url(#arrFlow)"/>

        <!-- Step 3 -->
        <rect x="338" y="14" width="146" height="142" rx="9" fill="#FFFBEB" stroke="#D97706" stroke-width="1.6"/>
        <rect x="338" y="14" width="146" height="26" rx="8" fill="#D97706"/>
        <text x="411" y="31" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">3. HARI-H ACARA</text>
        <text x="411" y="55" text-anchor="middle" fill="#92400E" font-size="10.5" font-weight="800">Eksekusi Pola A</text>
        <text x="411" y="72" text-anchor="middle" fill="#0B2945" font-size="9" font-weight="700">Atasan: Teknis Penuh</text>
        <text x="411" y="88" text-anchor="middle" fill="#1D4ED8" font-size="9" font-weight="700">Koor Kampus: Tim Foto</text>
        <text x="411" y="104" text-anchor="middle" fill="#0F766E" font-size="9" font-weight="700">Koor PMB: Video &amp; Reels</text>
        <text x="411" y="120" text-anchor="middle" fill="#15803D" font-size="9" font-weight="700">Sarpras: Standby Alat</text>
        <text x="411" y="136" text-anchor="middle" fill="#475569" font-size="8.5">(Komando terpisah, rapi)</text>

        <line x1="484" y1="85" x2="502" y2="85" stroke="#0B2945" stroke-width="2" marker-end="url(#arrFlow)"/>

        <!-- Step 4 -->
        <rect x="504" y="14" width="146" height="142" rx="9" fill="#F0FDFA" stroke="#0F766E" stroke-width="1.6"/>
        <rect x="504" y="14" width="146" height="26" rx="8" fill="#0F766E"/>
        <text x="577" y="31" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">4. HARI-H / H+1 PAGI</text>
        <text x="577" y="55" text-anchor="middle" fill="#115E59" font-size="10.5" font-weight="800">Handover &amp; Kurasi</text>
        <text x="577" y="72" text-anchor="middle" fill="#334155" font-size="9">Koor Kampus setor folder</text>
        <text x="577" y="85" text-anchor="middle" fill="#334155" font-size="9">foto dokumentasi ke Atasan.</text>
        <text x="577" y="102" text-anchor="middle" fill="#0B2945" font-size="9" font-weight="700">Atasan menyortir &amp; edit</text>
        <text x="577" y="115" text-anchor="middle" fill="#0B2945" font-size="9" font-weight="700">foto + sunting berita</text>
        <text x="577" y="133" text-anchor="middle" fill="#B91C1C" font-size="8.5" font-weight="700">Eskalasi kendala: H+1 13.00</text>

        <line x1="650" y1="85" x2="668" y2="85" stroke="#0B2945" stroke-width="2" marker-end="url(#arrFlow)"/>

        <!-- Step 5 -->
        <rect x="670" y="14" width="144" height="142" rx="9" fill="#ECFDF5" stroke="#15803D" stroke-width="1.6"/>
        <rect x="670" y="14" width="144" height="26" rx="8" fill="#15803D"/>
        <text x="742" y="31" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">5. MAKSIMAL H+2</text>
        <text x="742" y="55" text-anchor="middle" fill="#14532D" font-size="10.5" font-weight="800">Publikasi &amp; Tutup</text>
        <text x="742" y="72" text-anchor="middle" fill="#1E293B" font-size="9" font-weight="700">Koor Kampus: Post IG</text>
        <text x="742" y="86" text-anchor="middle" fill="#0F766E" font-size="9" font-weight="700">Koor PMB: Post Reels</text>
        <text x="742" y="102" text-anchor="middle" fill="#334155" font-size="9">Centang Verifikasi Upload</text>
        <text x="742" y="116" text-anchor="middle" fill="#334155" font-size="9">&amp; Tandai Selesai di sistem.</text>
        <text x="742" y="133" text-anchor="middle" fill="#15803D" font-size="8.8" font-weight="700">→ WA &amp; Rekap KPI Otomatis</text>

        <!-- Bottom bar -->
        <rect x="6" y="166" width="808" height="24" rx="6" fill="#0B2945"/>
        <text x="410" y="182" text-anchor="middle" fill="#FDE68A" font-size="9.5" font-weight="700">PRINSIP UTAMA: Atasan pegang 3 titik kunci (H-2 ACC Grafis • H+1 Sortir Foto &amp; Berita • H+2 Cek Published) — Operasional lapangan 100% dikendalikan Koordinator.</text>
      </svg>
    `;

    const bodyHtml = `<div class="sop-doc">
      <!-- HALAMAN 1: KOP, IDENTITAS & STRUKTUR ORGANISASI -->
      <div class="kop">
        <img src="${esc(logoUrl)}" onerror="this.style.display='none'"/>
        <div>
          <strong style="font-size:15px;line-height:1.25;display:block;color:#0B2945;">${esc(kampusNama).replace(/\s+(KH\.\s*)/i, '<br/>$1')}</strong>
          <div style="font-size:12px;font-weight:700;color:#1E3A5F;margin-top:2px;">${esc(unitNama)}</div>
          <div style="font-size:10px;color:#4B5D6B;white-space:nowrap;">Jl. Cengger Ayam No. 24 Tulusrejo, Lowokwaru, Kota Malang</div>
        </div>
      </div>

      <div class="hero-banner">
        <div class="hero-eyebrow">PEDOMAN TATA KELOLA INTERNAL • EKOSISTEM SIM-HUMAS</div>
        <h1>STANDAR OPERASIONAL PROSEDUR (SOP) INTERNAL</h1>
        <p>Pembagian Tugas, Alur Koordinasi Terpadu (Pola A), Standar KPI &amp; Penetapan PJ Admin Media Sosial</p>
      </div>

      <table class="meta-table">
        <tr>
          <td class="lbl">Nomor Dokumen</td><td><strong>${esc(sopNomor)}</strong></td>
          <td class="lbl">Tanggal Ditetapkan</td><td>${esc(tglCetak)}</td>
        </tr>
        <tr>
          <td class="lbl">Status / Versi</td><td>Rev. 01 — Model Koordinasi <strong>Pola A (Spesialisasi Event)</strong></td>
          <td class="lbl">Berlaku Untuk</td><td>Atasan, Koor Media Kampus (PJ Konten Kampus), Koor Media PMB (PJ Konten PMB), Staf Media, Staf Sarpras</td>
        </tr>
        <tr>
          <td class="lbl">Tujuan SOP</td><td colspan="3">Menjamin keselarasan kerja seluruh unsur internal Unit Media, Humas &amp; Sarpras agar layanan kampus, dokumentasi acara, pemberitaan, publikasi media sosial (maks. H+2), dan tata kelola sarpras berjalan cepat, terukur, dan harmonis.</td>
        </tr>
      </table>

      <div class="sec-h"><span class="sec-num">01</span><h2>Bagan Struktur Organisasi &amp; Jalur Komando (Pola A)</h2></div>
      <div class="diagram-box">
        ${orgSvg}
        <div class="diagram-cap">Gambar 1. Struktur Ekosistem Kerja &amp; Garis Komando Resmi Unit Media, Humas &amp; Sarpras IAIHM</div>
      </div>

      <div class="note-box">
        <strong>Aturan Emas Garis Komando:</strong> Untuk urusan teknis produksi harian (desain, pengambilan foto, editing video/Reels, caption), <strong>Staf Media melapor langsung kepada Koordinator masing-masing</strong>. Atasan berfokus pada kendali strategis, teknis acara, penyuntingan berita, sortir akhir foto, dan evaluasi KPI sehingga tata kelola unit berjalan efektif.
      </div>

      <!-- HALAMAN 2: TUGAS POKOK & TANGGUNG JAWAB PER JABATAN -->
      <div class="pb"></div>
      <div class="sec-h" style="margin-top:0;"><span class="sec-num">02</span><h2>Tugas Pokok &amp; Tanggung Jawab Per Jabatan</h2></div>
      <div class="role-grid">
        <div class="role-card" style="border-left-color:#0B2945;">
          <div class="role-head">
            <span class="role-title">A. Atasan / Kepala Unit Media, Humas &amp; Sarpras</span>
            <span class="role-tag" style="background:#0B2945;color:#F5C443;">Kendali Unit • Teknis Acara • Pemberitaan</span>
          </div>
          <ol class="role-list">
            <li><strong>Memantau &amp; Bertanggung Jawab atas Perkembangan Ekosistem:</strong> Mengendalikan kinerja seluruh unit melalui <em>Dasbor Manajerial &amp; KPI</em> (bulanan dan tahunan) serta memastikan alur kerja SIM-HUMAS berjalan disiplin.</li>
            <li><strong>Penanggung Jawab Penuh Teknis Pelaksanaan Kegiatan Kampus:</strong> Mengawal persiapan pra-acara hingga hari-H (verifikasi rundown, kesiapan ruang &amp; sarpras, protokol lapangan, serta penetapan PIC di <em>Ruang Kerja Keputusan</em>).</li>
            <li><strong>Menyunting Pemberitaan &amp; Kurasi Akhir Foto:</strong> Menyunting draf rilis berita (<code>.docx</code>) dari staf/pemohon sebelum tayang, serta menyortir dan mengedit hasil foto dokumentasi apabila masih ada yang kurang layak sebelum dipublikasikan.</li>
            <li><strong>Pengendalian Kebutuhan Sarpras &amp; Anggaran:</strong> Memastikan ketersediaan sarana prasarana sesuai kebutuhan kampus, menyetujui pengadaan/perbaikan prioritas, serta melaporkan rekap aset dan kinerja kepada Pimpinan.</li>
          </ol>
        </div>

        <div class="role-card" style="border-left-color:#1D4ED8;">
          <div class="role-head">
            <span class="role-title">B. Koordinator Media Kampus (PJ Konten Kampus • Kanal IG Kampus)</span>
            <span class="role-tag">PJ Konten Kampus • Lead Grafis &amp; Foto • H+2</span>
          </div>
          <ol class="role-list">
            <li><strong>Memantau &amp; Membina Anggota Tim:</strong> Mengoordinasikan pembagian kerja harian staf media, memantau progres &amp; kehadiran di <em>Media Center</em>, serta memberikan <strong>pendampingan rutin 2× sebulan</strong>.</li>
            <li><strong>Memastikan Informasi Kampus Terupdate di Media Sosial:</strong> Menjaga konsistensi unggahan resmi <strong>IG Kampus (Target Wajib: 8 konten/bulan + porsi Reels)</strong> serta menghasilkan karya yang dapat dipertanggungjawabkan kepada lembaga.</li>
            <li><strong>Lead Grafis Acara &amp; Dokumentasi Foto (Pola A):</strong> Mengendalikan penyiapan seluruh kebutuhan grafis kegiatan kampus (banner, backdrop, flyer, sertifikat) maksimal <strong>H-2</strong>, mengendalikan pengambilan foto hari-H, dan menyetorkan folder foto terkurasi awal ke Atasan maksimal <strong>Hari-H malam / H+1 pagi</strong>.</li>
            <li><strong>Penanggung Jawab Publikasi Pasca-Kegiatan Maksimal H+2:</strong> Memastikan dokumentasi dan rekap pasca-kegiatan kampus terpublikasi di sosmed kampus maksimal <strong>H+2 pukul 21.00 WIB</strong> serta memastikan tombol verifikasi upload sosmed tercentang di SIM-HUMAS.</li>
          </ol>
        </div>

        <div class="role-card" style="border-left-color:#0F766E;">
          <div class="role-head">
            <span class="role-title">C. Koordinator Media PMB (PJ Konten PMB • Kanal IG PMB)</span>
            <span class="role-tag" style="background:#F0FDFA;color:#0F766E;">PJ Konten PMB • Lead Video / Reels</span>
          </div>
          <ol class="role-list">
            <li><strong>Memantau &amp; Membina Anggota Tim:</strong> Membagi tugas konten promosi &amp; video kepada staf, memantau kualitas produksi, serta menyelenggarakan <strong>pendampingan rutin 2× sebulan</strong> bersama Koordinator Media Kampus.</li>
            <li><strong>Memastikan Informasi PMB &amp; Branding Kampus Terupdate:</strong> Memenuhi target wajib bulanan <strong>IG PMB (8 konten/bulan)</strong> dan kontribusi target <strong>Reels (4 video/bulan gabungan Kampus &amp; PMB)</strong> dengan materi prodi, beasiswa, testimoni, dan daya tarik calon mahasiswa.</li>
            <li><strong>Lead Video / Reels &amp; Konten Promosi Acara (Pola A):</strong> Mengendalikan penuh pengambilan video, highlight acara, wawancara singkat, dan produksi Reels pada setiap kegiatan kampus agar bahan promosi PMB dan Reels kampus selalu segar tanpa bentrok dengan tim foto.</li>
            <li><strong>Sinergi Lintas Kanal:</strong> Berkoordinasi dengan Koordinator Media Kampus pada pra-acara dan hari-H untuk memastikan standar visual, jadwal tayang, dan verifikasi unggahan berjalan serasi.</li>
          </ol>
        </div>

        <div class="role-card" style="border-left-color:#D97706;">
          <div class="role-head">
            <span class="role-title">D. Staf Media (Desain, Foto, Video, Berita &amp; Admin Sosmed)</span>
            <span class="role-tag" style="background:#FEF3C7;color:#B45309;">Eksekusi Karya • Bank Ide • SLA</span>
          </div>
          <ol class="role-list">
            <li><strong>Komitmen Tugas &amp; Ketepatan Status:</strong> Menindaklanjuti penugasan baru di hari yang sama (mengubah status <em>Draft → In Progress</em> di SIM-HUMAS agar tidak memicu pengingat otomatis harian) dan menyelesaikan karya sebelum tenggat.</li>
            <li><strong>Mengikuti Pendampingan Rutin:</strong> Wajib menghadiri sesi pendampingan tim <strong>2× sebulan</strong> serta menerapkan arahan revisi Koordinator/Atasan dengan cepat dan profesional.</li>
            <li><strong>Kontribusi Karya &amp; Bank Ide:</strong> Aktif menyumbang ide di <em>Bank Ide</em>, memproduksi konten grafis/foto/video/desain non-sosmed, serta memproses permohonan berita di <em>Humas Center</em> saat ditunjuk sebagai PIC.</li>
            <li><strong>Disiplin Jalur Pelaporan:</strong> Mengunggah pratinjau/hasil karya di SIM-HUMAS, melapor kendala produksi kepada Koordinator terkait, dan mencentang verifikasi publikasi setelah tayang.</li>
          </ol>
        </div>

        <div class="role-card" style="border-left-color:#15803D;">
          <div class="role-head">
            <span class="role-title">E. Staf Sarana Prasarana (Sarpras)</span>
            <span class="role-tag" style="background:#ECFDF5;color:#15803D;">Inventaris QR • Maintenance • Fasilitas</span>
          </div>
          <ol class="role-list">
            <li><strong>Pendataan, Kodefikasi &amp; Pelabelan QR Aset:</strong> Mengelola database aset di SIM-HUMAS (kode otomatis <code>IAIHM/INV/...</code>, foto barang, tahun perolehan, penanggung jawab) serta memasang stiker <strong>QR Aset</strong> dan <strong>QR Ruangan (KIR)</strong>.</li>
            <li><strong>Penanganan Kerusakan &amp; Maintenance:</strong> Merespons laporan kerusakan fasilitas melalui papan <em>Maintenance</em>, mengeksekusi perbaikan (<em>Dalam Pengerjaan → Selesai</em>), dan mendokumentasikan bukti penyelesaian.</li>
            <li><strong>Pengelolaan Ruang &amp; Dukungan Teknis Acara:</strong> Mengatur jadwal peminjaman ruang/alat agar bebas bentrok (<em>Kalender Ruangan</em>), menyiapkan perangkat acara sesuai arahan Atasan, dan memastikan fasilitas kembali rapi pasca-acara.</li>
            <li><strong>Audit Kelayakan &amp; Usulan Pengadaan:</strong> Memutakhirkan kondisi unit (<em>Baik / Rusak Ringan / Rusak Berat</em>), mencatat mutasi pemegang barang, dan mengajukan kebutuhan pengadaan/perbaikan kepada Atasan.</li>
          </ol>
        </div>
      </div>

      <!-- HALAMAN 3: BAGAN MEKANISME, MATRIKS RACI & KPI -->
      <div class="pb"></div>
      <div class="sec-h" style="margin-top:0;"><span class="sec-num">03</span><h2>Bagan Mekanisme Alur Kegiatan Kampus &amp; Publikasi (H-7 s.d. H+2)</h2></div>
      <div class="diagram-box">
        ${flowSvg}
        <div class="diagram-cap">Gambar 2. Alur Kerja Terpadu Pra-Acara, Hari-H (Pola A), Handover Kurasi, hingga Publikasi Maksimal H+2</div>
      </div>

      <div class="sec-h"><span class="sec-num">04</span><h2>Matriks Pembagian Tugas &amp; Wewenang (RACI Pola A — 11 Aktivitas)</h2></div>
      <table class="std">
        <thead>
          <tr>
            <th style="width:28%;">Aktivitas / Tahapan Kerja</th>
            <th class="c" style="width:13%;">Atasan</th>
            <th class="c" style="width:15%;">Koor Kampus<br/><small style="font-weight:500;">(PJ Konten Kampus)</small></th>
            <th class="c" style="width:14%;">Koor PMB<br/><small style="font-weight:500;">(PJ Konten PMB)</small></th>
            <th class="c" style="width:15%;">Staf Media</th>
            <th class="c" style="width:15%;">Staf Sarpras</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>1. Persetujuan Tiket &amp; Penunjukan PIC</strong></td><td class="c"><span class="b-a">A / R</span></td><td class="c"><span class="b-s">Info</span></td><td class="c"><span class="b-s">Info</span></td><td class="c"><span class="b-s">Terima WA</span></td><td class="c"><span class="b-s">Terima WA</span></td></tr>
          <tr><td><strong>2. Teknis Pelaksanaan Acara (Hari-H)</strong></td><td class="c"><span class="b-r">R (Penuh)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Siapkan Alat</span></td></tr>
          <tr><td><strong>3. Grafis Acara (Banner, Backdrop, Sertifikat)</strong></td><td class="c"><span class="b-a">A (ACC H-2)</span></td><td class="c"><span class="b-r">R (Lead)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Eksekusi</span></td><td class="c"><span class="b-s">Pemasangan</span></td></tr>
          <tr><td><strong>4. Dokumentasi Foto Kegiatan (Hari-H)</strong></td><td class="c"><span class="b-a">A</span></td><td class="c"><span class="b-r">R (Lead)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Eksekusi</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>5. Sortir &amp; Edit Akhir Foto Kurang Pas</strong></td><td class="c"><span class="b-r">R (Penuh)</span></td><td class="c"><span class="b-s">Setor H+1</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>6. Pengambilan Video, Reels &amp; Angle PMB</strong></td><td class="c"><span class="b-a">A</span></td><td class="c"><span class="b-s">Sinergi</span></td><td class="c"><span class="b-r">R (Lead)</span></td><td class="c"><span class="b-s">Eksekusi</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>7. Penyuntingan Draf Rilis Berita (.docx)</strong></td><td class="c"><span class="b-r">R (Penuh)</span></td><td class="c"><span class="b-s">Koordinasi</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Input/Upload</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>8. Publikasi Pasca-Acara Sosmed (Maks. H+2)</strong></td><td class="c"><span class="b-a">A (Cek KPI)</span></td><td class="c"><span class="b-r">R (IG Kampus)</span></td><td class="c"><span class="b-r">R (Reels/PMB)</span></td><td class="c"><span class="b-s">Admin Upload</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>9. Konten PMB (Feed, Promosi &amp; Branding)</strong></td><td class="c"><span class="b-a">A (ACC H-2)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-r">R (Lead)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>10. Konten Kampus (Feed, Info &amp; Edukasi)</strong></td><td class="c"><span class="b-a">A (ACC H-2)</span></td><td class="c"><span class="b-r">R (Lead)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td></tr>
          <tr><td><strong>11. Inventaris, QR Aset &amp; Perbaikan Fasilitas</strong></td><td class="c"><span class="b-a">A (Anggaran)</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-s">Support</span></td><td class="c"><span class="b-r">R (Penuh)</span></td></tr>
        </tbody>
      </table>
      <div style="font-size:10px;color:#475569;margin:-8px 0 12px;">Keterangan RACI: <span class="b-r">R</span> = <em>Responsible</em> (Pelaksana Utama / Lead) &nbsp;•&nbsp; <span class="b-a">A</span> = <em>Accountable</em> (Pengesah / ACC Akhir) &nbsp;•&nbsp; <span class="b-s">Support / Koordinasi (C)</span> &nbsp;•&nbsp; <span class="b-s">Info / Terima WA (I)</span></div>

      <div class="rule-grid">
        <div class="rule-card">
          <strong>1. Aturan 3 Titik Serah Atasan</strong>
          <p>Atasan tidak mengatur teknis bawah. Cukup serah terima di 3 titik: <b>H-2</b> (Grafis Final), <b>H+1 Pagi</b> (Folder Foto &amp; Draf Berita), dan <b>H+2</b> (Cek status Published).</p>
        </div>
        <div class="rule-card">
          <strong>2. Batas Eskalasi Kendala (H+1 13.00)</strong>
          <p>Jika materi foto/video/berita terancam melewati target H+2, Koordinator wajib melapor ke Atasan maksimal <b>H+1 pukul 13.00 WIB</b> untuk solusi cepat.</p>
        </div>
        <div class="rule-card">
          <strong>3. Sistem Satu Pintu &amp; WA Otomatis</strong>
          <p>Semua tugas wajib dicatat di SIM-HUMAS. WA otomatis mengirim pengingat <b>Draft (08.00 &amp; 12.00)</b>, <b>H-7 deadline</b>, <b>Agenda H-1 (12.00)</b>, dan tembusan ke Atasan.</p>
        </div>
      </div>

      <div class="sec-h"><span class="sec-num">05</span><h2>Standar Batas Waktu (SLA) &amp; Target KPI Bulanan</h2></div>
      <div class="kpi-strip">
        <div class="kpi-pill"><b>8 Konten</b><span>Target Wajib IG Kampus / Bulan</span></div>
        <div class="kpi-pill"><b>8 Konten</b><span>Target Wajib IG PMB / Bulan</span></div>
        <div class="kpi-pill"><b>4 Reels</b><span>Target Wajib Reels / Bulan</span></div>
        <div class="kpi-pill"><b>3 Karya/Bln</b><span>KPI Pribadi Staf (Lintas Bidang)</span></div>
      </div>
      <div style="font-size:10.5px;color:#334155;margin-bottom:6px;line-height:1.5;">
        • <strong>SLA Standar Layanan:</strong> Respon Tiket <strong>Maks. 1×24 Jam</strong> • Grafis Acara <strong>Maks. H-2</strong> • Setor Foto <strong>H+1 Pagi</strong> • Eskalasi Kendala <strong>H+1 Pkl 13.00</strong> • Publikasi Sosmed <strong>Maks. H+2 Pkl 21.00</strong> • Update Metrik <strong>H+7</strong> • Perbaikan Urgent <strong>H+0</strong> (Normal 2–3 hari kerja).<br/>
        • <strong>KPI Pribadi Staf Media (Adil Lintas Keahlian):</strong> Bobot <strong>50% Karya (18/6 bln • 36/thn)</strong> + <strong>20% Tugas Tuntas</strong> + <strong>15% On-Time</strong> + <strong>15% Target Tim (8/8/4)</strong>. Evaluasi Reward Tahunan: skor <strong>≥ 85% = 100% Support Liburan</strong>, skor <strong>&lt; 85% = 35% Support</strong>. • <strong>Pendampingan Tim Media</strong> rutin minimal <strong>2× per bulan</strong>.
      </div>

      <!-- HALAMAN 4: PJ ADMIN SOSMED (KOSONG UNTUK DIISI MANUAL) & PENGESAHAN -->
      <div class="pb"></div>
      <div class="sec-h" style="margin-top:0;"><span class="sec-num">06</span><h2>Daftar Penanggung Jawab (PJ) Admin Media Sosial &amp; Portal</h2></div>
      <p style="margin:0 0 10px;color:#475569;font-size:11px;">Daftar penanggung jawab kanal resmi Unit Media, Humas &amp; Sarpras (dapat diisi langsung melalui Admin Darurat SIM-HUMAS atau ditulis manual pada kolom tersedia).</p>
      <table class="std">
        <thead>
          <tr>
            <th class="c" style="width:5%;">No</th>
            <th style="width:24%;">Platform / Kanal Resmi</th>
            <th style="width:20%;">Pembina / Koordinator</th>
            <th style="width:22%;">Nama PJ Admin Utama</th>
            <th style="width:17%;">PJ Cadangan / No. WA</th>
            <th class="c" style="width:12%;">Paraf</th>
          </tr>
        </thead>
        <tbody>
          ${pjRows.map((row, idx) => `
            <tr>
              <td class="c">${idx + 1}</td>
              <td>${row.isCustom
                ? (`<strong>Kanal Lainnya:</strong><br/>` + (row.customLabel ? `<span>${esc(row.customLabel)}</span>` : `<span style="color:#94A3B8;">________________________</span>`))
                : (`<strong>${esc(row.platform)}</strong><br/><small style="color:#64748B;">${esc(row.sub)}</small>`)}
              </td>
              <td>${esc(row.koordinator)}</td>
              <td style="height:36px;font-weight:700;color:#0B2945;">${row.pj_utama ? esc(row.pj_utama) : ''}</td>
              <td style="color:#334155;">${row.pj_cadangan ? esc(row.pj_cadangan) : ''}</td>
              <td></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="note-box" style="background:#FFFBEB;border-color:#FDE68A;color:#78350F;">
        <strong>Tata Tertib Wajib PJ Admin Media Sosial:</strong>
        <ol style="margin:4px 0 0;padding-left:18px;">
          <li>Dilarang mengubah kata sandi, email pemulihan, atau autentikasi 2 langkah (2FA) akun resmi tanpa persetujuan tertulis dari Atasan.</li>
          <li>Setiap konten yang sudah diunggah ke platform tujuan <strong>wajib langsung dicentang</strong> pada tombol <em>Verifikasi Upload Sosmed</em> di SIM-HUMAS agar Koordinator dan Atasan dapat memantau secara real-time.</li>
          <li>Admin wajib menggunakan bahasa resmi yang santun, menjaga nama baik lembaga, serta memastikan foto/caption telah melewati kurasi Koordinator/Atasan sebelum tayang.</li>
        </ol>
      </div>

      <div class="sec-h"><span class="sec-num">07</span><h2>Lembar Pengesahan Dokumen SOP</h2></div>
      <p style="margin:0 0 12px;color:#334155;font-size:11.2px;">Standar Operasional Prosedur (SOP) Internal ini berlaku sejak tanggal ditetapkan dan wajib dipatuhi oleh seluruh personel Unit Media, Humas &amp; Sarana Prasarana ${esc(kampusNama)}. Evaluasi SOP dilakukan secara berkala sesuai perkembangan ekosistem lembaga.</p>

      <div class="sign-wrap">
        <div class="sign-cols">
          <div class="ttd-box">
            <div>&nbsp;</div>
            <div>Ditetapkan oleh,</div>
            <div style="margin-top:2px;font-weight:700;">Kepala Unit Media, Humas &amp; Sarpras</div>
            <div class="ttd-qr">${ttdQrSvg}</div>
            <div style="font-weight:700;text-decoration:underline;">${esc(kepalaNama)}</div>
          </div>
          <div class="ttd-box">
            <div>Malang, ${esc(tglCetak)}</div>
            <div>Mengetahui,</div>
            <div style="margin-top:2px;font-weight:700;">Wakil Rektor II</div>
            <div class="ttd-qr">${warekQrSvg}</div>
            <div style="font-weight:700;text-decoration:underline;">Edy Hayatullah, S.P., M.M.</div>
          </div>
        </div>
      </div>
    </div>`;

    return { titleLabel: 'SOP INTERNAL UNIT MEDIA, HUMAS & SARPRAS — ' + kampusNama, styles, bodyHtml, sopCode, sopNomor, fullQrSvg };
  };

  window.Views.getSopPjSosmedList = function () {
    const defaults = [
      { id: 'ig_kampus', platform: 'Instagram Kampus', sub: 'Akun resmi institusi IAIHM', koordinator: 'Koordinator Media Kampus' },
      { id: 'ig_pmb', platform: 'Instagram PMB', sub: 'Akun resmi penerimaan maba', koordinator: 'Koordinator Media PMB' },
      { id: 'tiktok', platform: 'TikTok Resmi Kampus', sub: 'Konten video pendek & tren', koordinator: 'Koordinator Media PMB' },
      { id: 'youtube', platform: 'YouTube (IAIHM TV)', sub: 'Dokumentasi video & live', koordinator: 'Koordinator Media Kampus / PMB' },
      { id: 'facebook', platform: 'Facebook Page Resmi', sub: 'Informasi umum & wali mhs', koordinator: 'Koordinator Media Kampus' },
      { id: 'website', platform: 'Website & Portal Berita', sub: 'Rilis berita resmi kampus', koordinator: 'Atasan / Tim Humas' },
      { id: 'custom', platform: 'Kanal Lainnya', sub: '', koordinator: '', isCustom: true }
    ];
    let saved = [];
    try {
      const raw = (Store.data && Store.data.settings && Store.data.settings.SOP_PJ_SOSMED) || localStorage.getItem('simhumas:sop_pj_sosmed') || '';
      if (raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed)) saved = parsed;
      }
    } catch (e) {}
    return defaults.map(def => {
      const hit = saved.find(x => x && x.id === def.id) || {};
      return Object.assign({}, def, {
        koordinator: hit.koordinator !== undefined && def.isCustom ? hit.koordinator : def.koordinator,
        customLabel: hit.customLabel || '',
        pj_utama: hit.pj_utama || '',
        pj_cadangan: hit.pj_cadangan || ''
      });
    });
  };

  window.Views.openSopPjModal = function () {
    const rows = Views.getSopPjSosmedList();
    const staffNames = Array.from(new Set((Store.data.users || [])
      .filter(u => ['Super Admin', 'Kepala Unit', 'Koordinator Media', 'Staf Media', 'Staf Humas'].indexOf(u.peran) > -1)
      .map(u => String(u.nama || '').trim()).filter(Boolean)));
    App.openModal('Atur PJ Admin Media Sosial (SOP Internal)', `
      <form onsubmit="Views.saveSopPjSosmed(event)" style="display:flex;flex-direction:column;gap:12px;">
        <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Isi nama PJ Admin tiap kanal media sosial di bawah ini (boleh dikosongkan jika belum ditetapkan). Data yang disimpan otomatis masuk ke dokumen <strong>SOP Internal (PDF)</strong>.</p>
        <datalist id="sopStaffNamesList">
          ${staffNames.map(n => `<option value="${esc(n)}"></option>`).join('')}
        </datalist>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:56vh;overflow-y:auto;padding-right:4px;">
          ${rows.map(r => `
            <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;padding:10px 12px;">
              <div style="font-weight:700;font-size:13px;color:var(--navy);margin-bottom:6px;">
                ${esc(r.platform)} ${r.koordinator ? `<small style="font-weight:500;color:var(--text-muted);">• ${esc(r.koordinator)}</small>` : ''}
              </div>
              ${r.isCustom ? `
                <div class="grid grid-2" style="gap:8px;margin-bottom:6px;">
                  <div><label class="form-label" style="font-size:11px;">Nama Kanal Lainnya</label><input class="input" id="pj_customLabel_${r.id}" value="${esc(r.customLabel || '')}" placeholder="Misal: Threads / X / Spotify"/></div>
                  <div><label class="form-label" style="font-size:11px;">Pembina / Koordinator</label><input class="input" id="pj_koor_${r.id}" value="${esc(r.koordinator || '')}" placeholder="Koordinator Media"/></div>
                </div>
              ` : ''}
              <div class="grid grid-2" style="gap:8px;">
                <div><label class="form-label" style="font-size:11px;">Nama PJ Admin Utama</label><input class="input" list="sopStaffNamesList" id="pj_utama_${r.id}" value="${esc(r.pj_utama || '')}" placeholder="Kosongkan jika belum ada"/></div>
                <div><label class="form-label" style="font-size:11px;">PJ Cadangan / No. WA</label><input class="input" id="pj_cad_${r.id}" value="${esc(r.pj_cadangan || '')}" placeholder="Nama / No. WA"/></div>
              </div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">
          <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-gold btn-sm">${icon('check')} Simpan ke SOP</button>
        </div>
      </form>
    `);
  };

  window.Views.saveSopPjSosmed = function (e) {
    e.preventDefault();
    const rows = Views.getSopPjSosmedList();
    const payload = rows.map(r => ({
      id: r.id,
      customLabel: r.isCustom ? ((document.getElementById('pj_customLabel_' + r.id)?.value || '').trim()) : '',
      koordinator: r.isCustom ? ((document.getElementById('pj_koor_' + r.id)?.value || '').trim()) : r.koordinator,
      pj_utama: (document.getElementById('pj_utama_' + r.id)?.value || '').trim(),
      pj_cadangan: (document.getElementById('pj_cad_' + r.id)?.value || '').trim()
    }));
    const json = JSON.stringify(payload);
    try { localStorage.setItem('simhumas:sop_pj_sosmed', json); } catch (err) {}
    Store.mutate(function (s) {
      if (!s.settings) s.settings = {};
      s.settings.SOP_PJ_SOSMED = json;
    });
    App.closeModal();
    App.toast('Daftar PJ Admin Sosmed berhasil disimpan ke SOP Internal!', 'ok');
    API.call('admin.savePublicSettings', { SOP_PJ_SOSMED: json }).catch(function () {});
  };

  let _activePrintDoc = null;

  window.Views.closePrintOverlay = function () {
    const ov = document.getElementById('simPrintOverlay');
    if (ov) ov.remove();
    const st = document.getElementById('simPrintOverlayStyle');
    if (st) st.remove();
    document.body.style.overflow = '';
    _activePrintDoc = null;
  };

  window.Views.downloadOverlayPdf = async function () {
    if (!_activePrintDoc) return;
    const btn = document.getElementById('simOverlaySavePdfBtn');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = 'Menyiapkan PDF...'; }
    const doc = _activePrintDoc;
    const safeName = String(doc.docNomor || doc.titleLabel || 'SIM-HUMAS').replace(/[^a-zA-Z0-9_-]+/g, '-') + '.pdf';

    const loadHtml2Pdf = function () {
      if (window.html2pdf) return Promise.resolve(window.html2pdf);
      return new Promise(function (resolve, reject) {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        s.onload = function () { window.html2pdf ? resolve(window.html2pdf) : reject(new Error('html2pdf unavailable')); };
        s.onerror = function () { reject(new Error('Gagal memuat pustaka PDF')); };
        document.head.appendChild(s);
      });
    };

    try {
      const h2p = await loadHtml2Pdf();
      const stage = document.createElement('div');
      stage.id = 'simPdfRenderStage';
      stage.style.cssText = 'position:absolute;left:0;top:0;width:780px;background:#fff;padding:12px 18px;box-sizing:border-box;z-index:99990;pointer-events:none;';
      stage.innerHTML = `<style>${doc.styles} #simPdfRenderStage .pb{page-break-before:always;}</style>${doc.bodyHtml}`;
      document.body.appendChild(stage);
      await new Promise(r => setTimeout(r, 180));

      const worker = h2p().set({
        margin: [10, 10, 14, 10],
        filename: safeName,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: { scale: 2, useCORS: true, logging: false, windowWidth: 820, scrollX: 0, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], before: '.pb' }
      }).from(stage);

      await worker.toPdf().get('pdf').then(function (pdf) {
        const total = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= total; i++) {
          pdf.setPage(i);
          pdf.setFontSize(8);
          pdf.setTextColor(100, 116, 139);
          pdf.text((doc.docNomor ? doc.docNomor + ' • ' : '') + 'SIM-HUMAS IAIHM', 12, 290);
          pdf.text('Halaman ' + i + ' / ' + total, 198, 290, { align: 'right' });
        }
        pdf.save(safeName);
      });

      stage.remove();
      App.toast('PDF berhasil diunduh: ' + safeName, 'ok');
    } catch (err) {
      const stg = document.getElementById('simPdfRenderStage');
      if (stg) stg.remove();
      App.toast('Membuka dialog cetak perangkat...', 'info');
      try { window.print(); } catch (e) {}
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
  };

  window.Views.openPrintableDoc = function (opts) {
    const titleLabel = opts.titleLabel || 'Dokumen SIM-HUMAS';
    const docNomor = opts.docNomor || '';
    const fullQrSvg = opts.fullQrSvg || '';
    const styles = opts.styles || '';
    const bodyHtml = opts.bodyHtml || '';
    const extraPrintBg = opts.extraPrintBg || '.hero-banner,.sec-num,.pill-ok,.pill-blue,.pill-gold,.info-card,.note-box,.diagram-box,.faq-item,.step-tile,.step-badge,.install-card,.install-ico,.install-step,.role-tag,.b-r,.b-a,.b-s,.rule-card,.kpi-pill,.sum-box,.diag-card,table th,table.meta-table td.lbl';
    const isMobileOrPwa = (window.innerWidth <= 900) ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      Boolean(window.navigator && window.navigator.standalone) ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

    const showInAppReader = function () {
      Views.closePrintOverlay();
      _activePrintDoc = { titleLabel, docNomor, fullQrSvg, styles, bodyHtml };
      const styleEl = document.createElement('style');
      styleEl.id = 'simPrintOverlayStyle';
      styleEl.textContent = `
        #simPrintOverlay{position:fixed;inset:0;z-index:99999;background:#E2E8F0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;width:100vw;max-width:100%;}
        #simPrintOverlay *{box-sizing:border-box;}
        #simPrintOverlay .sim-print-toolbar{position:sticky;top:0;z-index:10;background:#0B2945;color:#fff;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 2px 10px rgba(0,0,0,0.2);width:100%;}
        #simPrintOverlay .sim-print-sheet{max-width:860px;width:100%;margin:12px auto 28px;background:#fff;border-radius:12px;padding:18px 16px;box-shadow:0 6px 24px rgba(15,23,42,0.12);overflow-x:hidden;}
        #simPrintOverlay .print-fixed-qr{display:none;}
        ${styles}
        @media screen and (max-width: 760px){
          #simPrintOverlay .sim-print-sheet{margin:0;border-radius:0;padding:12px 12px 28px;box-shadow:none;width:100%;max-width:100%;}
          #simPrintOverlay .ped-doc,#simPrintOverlay .sop-doc,#simPrintOverlay .kpi-doc{width:100%;max-width:100%;font-size:11px;line-height:1.45;}
          #simPrintOverlay .kop{gap:10px;padding-bottom:8px;margin-bottom:10px;}
          #simPrintOverlay .kop img{width:44px;height:44px;}
          #simPrintOverlay .kop strong{font-size:13.5px !important;}
          #simPrintOverlay .hero-banner{padding:12px 14px;border-radius:10px;}
          #simPrintOverlay .hero-banner h1{font-size:14.5px !important;line-height:1.3;}
          #simPrintOverlay .hero-banner p{font-size:10.8px;}
          #simPrintOverlay .sec-h h2{font-size:12px;}
          #simPrintOverlay .grid-3,#simPrintOverlay .grid-2,#simPrintOverlay .step-grid-4,#simPrintOverlay .install-steps,#simPrintOverlay .rule-grid,#simPrintOverlay .kpi-strip,#simPrintOverlay .sum-grid,#simPrintOverlay .diag-grid{grid-template-columns:1fr !important;gap:8px !important;}
          #simPrintOverlay table.std,#simPrintOverlay table.meta-table,#simPrintOverlay .kpi-doc table{display:block;width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;font-size:10.5px;}
          #simPrintOverlay .diagram-box{padding:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;}
          #simPrintOverlay .diagram-box svg{min-width:560px;height:auto;}
          #simPrintOverlay .sign-cols{grid-template-columns:1fr 1fr !important;gap:10px !important;}
          #simPrintOverlay .ttd-box{font-size:10px !important;}
          #simPrintOverlay .ttd-qr svg{width:62px !important;height:62px !important;}
        }
        @media print{
          @page{size:A4 portrait;margin:10mm 12mm 16mm 12mm;}
          body > *:not(#simPrintOverlay){display:none !important;}
          #simPrintOverlay{position:static !important;inset:auto !important;background:#fff !important;overflow:visible !important;display:block !important;width:auto !important;}
          #simPrintOverlay .sim-print-toolbar{display:none !important;}
          #simPrintOverlay .sim-print-sheet{max-width:none !important;margin:0 !important;padding:0 !important;border-radius:0 !important;box-shadow:none !important;overflow:visible !important;}
          #simPrintOverlay .print-fixed-qr{display:${fullQrSvg ? 'flex' : 'none'} !important;position:fixed;bottom:4mm;left:10mm;z-index:99;align-items:center;gap:6px;background:#fff;}
          #simPrintOverlay .print-fixed-qr span{font-size:8.5px;color:#475569;font-family:Inter,Arial,sans-serif;line-height:1.25;}
          ${extraPrintBg}{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;}
        }
      `;
      document.head.appendChild(styleEl);

      const ov = document.createElement('div');
      ov.id = 'simPrintOverlay';
      ov.innerHTML = `
        <div class="sim-print-toolbar">
          <button type="button" class="btn btn-white btn-xs" onclick="Views.closePrintOverlay()" style="background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.28);flex-shrink:0;">← Tutup</button>
          <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;text-align:center;">${esc(docNomor || titleLabel)}</div>
          <button type="button" id="simOverlaySavePdfBtn" class="btn btn-gold btn-xs" onclick="Views.downloadOverlayPdf()" style="flex-shrink:0;">${icon('download')} Simpan PDF</button>
        </div>
        ${fullQrSvg ? `<div class="print-fixed-qr">${fullQrSvg}<span><strong style="color:#0B2945;display:block;">${esc(docNomor)}</strong>Scan QR untuk salinan digital</span></div>` : ''}
        <div class="sim-print-sheet">${bodyHtml}</div>
      `;
      document.body.appendChild(ov);
      document.body.style.overflow = 'hidden';
    };

    if (isMobileOrPwa) {
      showInAppReader();
      return;
    }

    const w = window.open('', '_blank', 'width=980,height=780');
    if (!w) {
      showInAppReader();
      return;
    }
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"/><title>${esc(titleLabel)}</title>
      <style>
        @page{size:A4 portrait;margin:0;}
        html,body{margin:0;padding:0;background:#fff;}
        .print-shell{width:100%;border-collapse:collapse;}
        .print-shell thead td{height:10mm;padding:0;border:none;}
        .print-shell tfoot td{height:${fullQrSvg ? '24mm' : '10mm'};padding:0;border:none;}
        .print-shell tbody td.print-body{padding:0 13mm;border:none;vertical-align:top;}
        .print-fixed-qr{position:fixed;bottom:6mm;left:13mm;z-index:99;display:flex;align-items:center;gap:6px;background:#fff;}
        .print-fixed-qr span{font-size:8.5px;color:#475569;font-family:Inter,Arial,sans-serif;line-height:1.25;}
        ${styles}
        @media screen{body{padding:12px 0;} .print-fixed-qr{display:none;}}
        @media print{.print-fixed-qr{display:${fullQrSvg ? 'flex' : 'none'};} ${extraPrintBg}{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
      </style></head><body>
      ${fullQrSvg ? `<div class="print-fixed-qr" title="Scan QR untuk membuka dokumen lengkap">
        ${fullQrSvg}
        <span><strong style="color:#0B2945;display:block;">${esc(docNomor)}</strong>Scan QR untuk salinan digital</span>
      </div>` : ''}
      <table class="print-shell">
        <thead><tr><td></td></tr></thead>
        <tfoot><tr><td></td></tr></tfoot>
        <tbody><tr><td class="print-body">${bodyHtml}</td></tr></tbody>
      </table>
      <script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script>
      </body></html>`);
    w.document.close();
  };

  window.Views.downloadSopInternalPdf = function () {
    const rep = Views.buildSopInternalData();
    Views.openPrintableDoc({ titleLabel: rep.titleLabel, docNomor: rep.sopNomor, fullQrSvg: rep.fullQrSvg, styles: rep.styles, bodyHtml: rep.bodyHtml });
  };

  window.Views.buildPedomanPublikData = function () {
    const d = Store.data || {};
    const settings = d.settings || {};
    const kampusNama = (settings.NAMA_KAMPUS && settings.NAMA_KAMPUS !== 'Universitas Negeri Nusantara')
      ? settings.NAMA_KAMPUS
      : 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const unitNama = settings.NAMA_UNIT || 'Unit Media, Humas & Sarana Prasarana';
    const kepalaNama = settings.KEPALA_UNIT_NAMA || 'Fahmi Rahmatulloh Adzani, S.Pd.';
    const rawJam = String(settings.JAM_LAYANAN || '');
    const jamLayanan = (!rawJam || /15\.00|15:00|16:00|Jumat/i.test(rawJam)) ? 'Senin – Sabtu, 08.00 – 14.00 WIB' : rawJam;
    const yr = String(new Date().getFullYear());
    const tglCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const pedCode = 'PED-PUBLIK-' + yr;
    const pedNomor = 'PED/SH-PUB/01/' + yr;
    const logoUrl = (location.origin !== 'null' ? location.origin + '/' : '') + 'assets/logo-iaihm.jpg';
    const verifyBase = location.origin !== 'null' ? (location.origin + location.pathname) : '';
    const pedApproveUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(pedCode);
    const pedWarekUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(pedCode + '-WAREK2');
    const pedFullUrl = verifyBase + '#/verifikasi?kode=' + encodeURIComponent(pedCode) + '&view=full';
    const ttdQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(pedApproveUrl, 76, '#0B2945') : '';
    const warekQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(pedWarekUrl, 76, '#0B2945') : '';
    const fullQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(pedFullUrl, 46, '#0B2945') : '';

    const styles = `
      .ped-doc{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#0F2334;font-size:11.5px;line-height:1.5;background:#fff;}
      .ped-doc *{box-sizing:border-box;}
      .ped-doc .kop{display:flex;align-items:center;gap:14px;border-bottom:3px double #0B2945;padding-bottom:10px;margin-bottom:14px;}
      .ped-doc .kop img{width:62px;height:62px;object-fit:contain;flex-shrink:0;}
      .ped-doc .hero-banner{background:linear-gradient(135deg,#0B2945 0%,#153E6C 100%);color:#fff;border-radius:12px;padding:18px 20px;margin-bottom:14px;border-left:6px solid #F5C443;}
      .ped-doc .hero-eyebrow{font-size:10px;font-weight:800;letter-spacing:0.12em;color:#F5C443;text-transform:uppercase;margin-bottom:4px;}
      .ped-doc .hero-banner h1{margin:0 0 4px;font-size:18px;letter-spacing:0.02em;color:#fff;}
      .ped-doc .hero-banner p{margin:0;font-size:11.5px;color:#E2E8F0;}
      .ped-doc .meta-table{width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px;}
      .ped-doc .meta-table td{border:1px solid #CBD5E1;padding:6px 10px;}
      .ped-doc .meta-table td.lbl{background:#F1F5F9;font-weight:700;color:#0B2945;width:18%;}
      .ped-doc .sec-h{display:flex;align-items:center;gap:8px;margin:15px 0 9px;padding-bottom:5px;border-bottom:2px solid #0B2945;}
      .ped-doc .sec-num{background:#0B2945;color:#F5C443;font-weight:800;font-size:11px;padding:2px 8px;border-radius:6px;}
      .ped-doc .sec-h h2{margin:0;font-size:13.2px;color:#0B2945;text-transform:uppercase;letter-spacing:0.03em;}
      .ped-doc .grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px;page-break-inside:avoid;}
      .ped-doc .grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:12px;page-break-inside:avoid;}
      .ped-doc .info-card{border:1px solid #CBD5E1;border-top:4px solid #0B2945;border-radius:9px;padding:10px 12px;background:#F8FAFC;}
      .ped-doc .info-card > strong{display:block;color:#0B2945;font-size:12px;margin-bottom:5px;}
      .ped-doc .info-card p,.ped-doc .info-card ul{margin:0;font-size:10.6px;color:#334155;}
      .ped-doc .info-card ul{padding-left:16px;}
      .ped-doc .info-card li{margin-bottom:3px;}
      .ped-doc .step-grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:11px;page-break-inside:avoid;}
      .ped-doc .step-tile{border:1px solid #CBD5E1;border-radius:9px;padding:9px 10px;background:#fff;border-top:3px solid #0B2945;}
      .ped-doc .step-badge{display:inline-block;background:#0B2945;color:#F5C443 !important;font-size:9.5px;font-weight:800;padding:2px 8px;border-radius:999px;margin-bottom:4px;}
      .ped-doc .step-tile b{display:block;font-size:11px;color:#0B2945;margin-bottom:2px;}
      .ped-doc .step-tile > span:not(.step-badge){font-size:10px;color:#475569;line-height:1.35;display:block;}
      .ped-doc .install-card{border:1px solid #CBD5E1;border-radius:10px;padding:11px 12px;background:#F8FAFC;}
      .ped-doc .install-head{display:flex;align-items:center;gap:8px;margin-bottom:8px;}
      .ped-doc .install-ico{width:28px;height:28px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;color:#fff;flex-shrink:0;}
      .ped-doc .install-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}
      .ped-doc .install-step{background:#fff;border:1px solid #E2E8F0;border-radius:8px;padding:7px 8px;text-align:center;}
      .ped-doc .install-step .num{display:inline-flex;width:18px;height:18px;border-radius:999px;align-items:center;justify-content:center;font-size:9.5px;font-weight:800;color:#fff;margin-bottom:3px;}
      .ped-doc .install-step b{display:block;font-size:10px;color:#0B2945;margin-bottom:1px;}
      .ped-doc .install-step small{font-size:9.2px;color:#475569;line-height:1.25;display:block;}
      .ped-doc table.std{width:100%;border-collapse:collapse;margin-bottom:13px;font-size:10.8px;}
      .ped-doc table.std th,.ped-doc table.std td{border:1px solid #CBD5E1;padding:6.5px 8px;text-align:left;vertical-align:top;}
      .ped-doc table.std th{background:#0B2945;color:#fff;font-size:10.5px;font-weight:700;}
      .ped-doc table.std tbody tr:nth-child(even){background:#F8FAFC;}
      .ped-doc .c{text-align:center;}
      .ped-doc .pill-ok{background:#ECFDF5;color:#15803D;padding:2px 7px;border-radius:999px;font-size:9.8px;font-weight:700;display:inline-block;white-space:nowrap;}
      .ped-doc .pill-blue{background:#EFF6FF;color:#1D4ED8;padding:2px 7px;border-radius:999px;font-size:9.8px;font-weight:700;display:inline-block;white-space:nowrap;}
      .ped-doc .pill-gold{background:#FEF3C7;color:#B45309;padding:2px 7px;border-radius:999px;font-size:9.8px;font-weight:700;display:inline-block;white-space:nowrap;}
      .ped-doc .diagram-box{border:1px solid #CBD5E1;border-radius:10px;padding:12px;background:#F8FAFC;margin-bottom:13px;page-break-inside:avoid;}
      .ped-doc .diagram-cap{text-align:center;font-size:10.2px;color:#475569;margin-top:6px;font-weight:600;}
      .ped-doc .note-box{border:1px solid #BFDBFE;background:#EFF6FF;border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:10.8px;color:#1E3A8A;page-break-inside:avoid;}
      .ped-doc .faq-item{border:1px solid #CBD5E1;border-left:4px solid #D97706;border-radius:8px;padding:6.5px 10px;background:#fff;margin-bottom:6px;page-break-inside:avoid;}
      .ped-doc .faq-item > strong{display:block;color:#0B2945;font-size:11px;margin-bottom:2px;}
      .ped-doc .faq-item p{margin:0;font-size:10.4px;color:#334155;line-height:1.42;}
      .ped-doc .pb{page-break-before:always;padding-top:2px;}
      .ped-doc .sign-block{page-break-inside:avoid;margin-top:8px;}
      .ped-doc .sign-wrap{display:block;width:100%;margin-top:12px;page-break-inside:avoid;}
      .ped-doc .sign-cols{display:grid;grid-template-columns:1fr 1fr;width:100%;gap:24px;align-items:end;}
      .ped-doc .ttd-box{text-align:center;width:100%;font-size:11.2px;}
      .ped-doc .ttd-qr{margin:5px auto 4px;display:flex;justify-content:center;}
      @media(max-width:760px){.ped-doc .grid-3,.ped-doc .grid-2{grid-template-columns:1fr;}}
    `;

    const pubFlowSvg = `
      <svg viewBox="0 0 820 185" width="100%" style="display:block;max-height:180px;" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrPub" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0B2945"/>
          </marker>
        </defs>
        <!-- Step 1 -->
        <rect x="6" y="10" width="146" height="136" rx="9" fill="#F8FAFC" stroke="#0B2945" stroke-width="1.6"/>
        <rect x="6" y="10" width="146" height="26" rx="8" fill="#0B2945"/>
        <text x="79" y="27" text-anchor="middle" fill="#F5C443" font-size="10" font-weight="800">LANGKAH 1</text>
        <text x="79" y="50" text-anchor="middle" fill="#0B2945" font-size="10.2" font-weight="800">Masuk &amp; Cek Jadwal</text>
        <text x="79" y="67" text-anchor="middle" fill="#334155" font-size="8.8">Login Google / akun,</text>
        <text x="79" y="80" text-anchor="middle" fill="#334155" font-size="8.8">lengkapi profil &amp; No. WA.</text>
        <text x="79" y="96" text-anchor="middle" fill="#1D4ED8" font-size="8.8" font-weight="700">Cek Kalender Ruang</text>
        <text x="79" y="109" text-anchor="middle" fill="#334155" font-size="8.8">&amp; siapkan berkas PDF /</text>
        <text x="79" y="122" text-anchor="middle" fill="#334155" font-size="8.8">Word (.docx) &amp; foto.</text>

        <line x1="152" y1="78" x2="170" y2="78" stroke="#0B2945" stroke-width="2" marker-end="url(#arrPub)"/>

        <!-- Step 2 -->
        <rect x="172" y="10" width="146" height="136" rx="9" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.6"/>
        <rect x="172" y="10" width="146" height="26" rx="8" fill="#1D4ED8"/>
        <text x="245" y="27" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">LANGKAH 2</text>
        <text x="245" y="50" text-anchor="middle" fill="#1E3A8A" font-size="10.2" font-weight="800">Ajukan Layanan</text>
        <text x="245" y="67" text-anchor="middle" fill="#334155" font-size="8.8">Pilih jenis layanan di</text>
        <text x="245" y="80" text-anchor="middle" fill="#334155" font-size="8.8">Portal, unggah lampiran,</text>
        <text x="245" y="93" text-anchor="middle" fill="#334155" font-size="8.8">lalu klik Kirim.</text>
        <text x="245" y="110" text-anchor="middle" fill="#15803D" font-size="8.7" font-weight="700">Terbit Nomor Tiket +</text>
        <text x="245" y="123" text-anchor="middle" fill="#15803D" font-size="8.7" font-weight="700">WA Konfirmasi Masuk</text>

        <line x1="318" y1="78" x2="336" y2="78" stroke="#0B2945" stroke-width="2" marker-end="url(#arrPub)"/>

        <!-- Step 3 -->
        <rect x="338" y="10" width="146" height="136" rx="9" fill="#FFFBEB" stroke="#D97706" stroke-width="1.6"/>
        <rect x="338" y="10" width="146" height="26" rx="8" fill="#D97706"/>
        <text x="411" y="27" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">LANGKAH 3</text>
        <text x="411" y="50" text-anchor="middle" fill="#92400E" font-size="10.2" font-weight="800">Verifikasi Petugas</text>
        <text x="411" y="67" text-anchor="middle" fill="#334155" font-size="8.8">Kepala Unit &amp; tim</text>
        <text x="411" y="80" text-anchor="middle" fill="#334155" font-size="8.8">memeriksa kelengkapan</text>
        <text x="411" y="93" text-anchor="middle" fill="#334155" font-size="8.8">berkas &amp; jadwal ruang,</text>
        <text x="411" y="109" text-anchor="middle" fill="#0B2945" font-size="8.8" font-weight="700">lalu menetapkan PIC</text>
        <text x="411" y="122" text-anchor="middle" fill="#334155" font-size="8.8">&amp; keputusan layanan.</text>

        <line x1="484" y1="78" x2="502" y2="78" stroke="#0B2945" stroke-width="2" marker-end="url(#arrPub)"/>

        <!-- Step 4 -->
        <rect x="504" y="10" width="146" height="136" rx="9" fill="#F0FDFA" stroke="#0F766E" stroke-width="1.6"/>
        <rect x="504" y="10" width="146" height="26" rx="8" fill="#0F766E"/>
        <text x="577" y="27" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">LANGKAH 4</text>
        <text x="577" y="50" text-anchor="middle" fill="#115E59" font-size="10.2" font-weight="800">Update WA &amp; Revisi</text>
        <text x="577" y="67" text-anchor="middle" fill="#334155" font-size="8.8">Pemohon menerima WA</text>
        <text x="577" y="80" text-anchor="middle" fill="#334155" font-size="8.8">status (Disetujui/Revisi).</text>
        <text x="577" y="96" text-anchor="middle" fill="#B45309" font-size="8.7" font-weight="700">Jika Revisi: unggah PDF</text>
        <text x="577" y="109" text-anchor="middle" fill="#334155" font-size="8.7">perbaikan di tiket yang</text>
        <text x="577" y="122" text-anchor="middle" fill="#334155" font-size="8.7">sama via Lacak Tiket.</text>

        <line x1="650" y1="78" x2="668" y2="78" stroke="#0B2945" stroke-width="2" marker-end="url(#arrPub)"/>

        <!-- Step 5 -->
        <rect x="670" y="10" width="144" height="136" rx="9" fill="#ECFDF5" stroke="#15803D" stroke-width="1.6"/>
        <rect x="670" y="10" width="144" height="26" rx="8" fill="#15803D"/>
        <text x="742" y="27" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="800">LANGKAH 5</text>
        <text x="742" y="50" text-anchor="middle" fill="#14532D" font-size="10.2" font-weight="800">Unduh Surat &amp; Selesai</text>
        <text x="742" y="67" text-anchor="middle" fill="#334155" font-size="8.8">Unduh Surat Persetujuan</text>
        <text x="742" y="80" text-anchor="middle" fill="#334155" font-size="8.8">&amp; QR Tiket di portal.</text>
        <text x="742" y="96" text-anchor="middle" fill="#15803D" font-size="8.7" font-weight="700">Tunjukkan QR saat</text>
        <text x="742" y="109" text-anchor="middle" fill="#334155" font-size="8.8">pakai ruang/alat. Selesai</text>
        <text x="742" y="122" text-anchor="middle" fill="#15803D" font-size="8.7" font-weight="700">→ WA Notifikasi Tuntas</text>

        <!-- Bottom bar -->
        <rect x="6" y="154" width="808" height="24" rx="6" fill="#0B2945"/>
        <text x="410" y="170" text-anchor="middle" fill="#FDE68A" font-size="9.3" font-weight="700">FORMAT NOMOR TIKET RESMI: 0001/SH-KODE/ROMAWI/TAHUN — Seluruh proses 100% digital, transparan, dan dapat dipantau real-time.</text>
      </svg>
    `;

    const bodyHtml = `<div class="ped-doc">
      <!-- HALAMAN 1: KOP, IDENTITAS, 3 PINTU & AKSES AKUN / PWA -->
      <div class="kop">
        <img src="${esc(logoUrl)}" onerror="this.style.display='none'"/>
        <div>
          <strong style="font-size:15px;line-height:1.25;display:block;color:#0B2945;">${esc(kampusNama).replace(/\s+(KH\.\s*)/i, '<br/>$1')}</strong>
          <div style="font-size:12px;font-weight:700;color:#1E3A5F;margin-top:2px;">${esc(unitNama)}</div>
          <div style="font-size:10px;color:#4B5D6B;white-space:nowrap;">Jl. Cengger Ayam No. 24 Tulusrejo, Lowokwaru, Kota Malang</div>
        </div>
      </div>

      <div class="hero-banner">
        <div class="hero-eyebrow">PANDUAN RESMI LAYANAN SATU PINTU • SIM-HUMAS IAIHM</div>
        <h1>PEDOMAN PENGGUNAAN PORTAL LAYANAN PUBLIK</h1>
        <p>Panduan Lengkap Penggunaan Web SIM-HUMAS bagi Mahasiswa / ORMAWA, Dosen &amp; Tendik, dan Mitra Eksternal</p>
      </div>

      <table class="meta-table">
        <tr>
          <td class="lbl">Nomor Pedoman</td><td><strong>${esc(pedNomor)}</strong></td>
          <td class="lbl">Tanggal Terbit</td><td>${esc(tglCetak)}</td>
        </tr>
        <tr>
          <td class="lbl">Sasaran Pengguna</td><td>Mahasiswa / ORMAWA, Dosen &amp; Tendik, serta Mitra Eksternal</td>
          <td class="lbl">Jam Layanan</td><td>${esc(jamLayanan)}</td>
        </tr>
        <tr>
          <td class="lbl">Fungsi Portal</td><td colspan="3">Menyediakan akses pengajuan peminjaman ruang &amp; barang, pengajuan barang (khusus Dosen &amp; Tendik), publikasi berita kampus, dokumentasi/kerjasama kegiatan, pelaporan kerusakan fasilitas, pelacakan status tiket, serta verifikasi QR dokumen secara paperless dan real-time.</td>
        </tr>
      </table>

      <div class="sec-h"><span class="sec-num">01</span><h2>Kategori Pengguna &amp; Hak Akses Layanan (3 Pintu Pemohon)</h2></div>
      <div class="grid-3">
        <div class="info-card" style="border-top-color:#1D4ED8;">
          <strong>1. Mahasiswa / ORMAWA</strong>
          <ul>
            <li>Peminjaman Ruangan &amp; Barang</li>
            <li>Publikasi Berita Kegiatan</li>
            <li>Laporan Kerusakan Fasilitas</li>
            <li>Dokumentasi / Kerjasama Kegiatan</li>
            <li>Lacak Tiket &amp; Unduh Surat Ber-QR</li>
          </ul>
        </div>
        <div class="info-card" style="border-top-color:#0F766E;">
          <strong>2. Dosen &amp; Tendik (Prodi / Fakultas / Unit)</strong>
          <ul>
            <li>Seluruh 6 Layanan Resmi Kampus</li>
            <li><strong>Pengajuan Barang</strong> (Khusus Dosen &amp; Tendik)</li>
            <li>Peminjaman Ruang &amp; Alat Akademik</li>
            <li>Publikasi Berita &amp; Laporan Kerusakan</li>
            <li>Dokumentasi / Kerjasama Kegiatan</li>
          </ul>
        </div>
        <div class="info-card" style="border-top-color:#D97706;">
          <strong>3. Eksternal / Mitra / Tamu</strong>
          <ul>
            <li>Peminjaman Ruangan Kampus</li>
            <li>Peminjaman Barang / Perlengkapan</li>
            <li>Dokumentasi / Kerjasama Kegiatan</li>
            <li>Lacak Tiket &amp; Unduh Surat Ber-QR</li>
            <li>Verifikasi QR &amp; Kotak Masukan</li>
          </ul>
        </div>
      </div>

      <div class="sec-h"><span class="sec-num">02</span><h2>Alur Mulai &amp; Pasang Aplikasi &ldquo;HUMAS IAIHM&rdquo; di Ponsel</h2></div>
      <div class="step-grid-4">
        <div class="step-tile" style="border-top-color:#0B2945;">
          <span class="step-badge">1. MASUK</span>
          <b>Login / Akun Google</b>
          <span>Klik <em>Masuk / Daftar</em> atau login instan via Akun Google Anda.</span>
        </div>
        <div class="step-tile" style="border-top-color:#1D4ED8;">
          <span class="step-badge" style="background:#1D4ED8;color:#fff;">2. PROFIL 1×</span>
          <b>Lengkapi Identitas</b>
          <span>Isi Status, Prodi/Unit/Instansi, dan No. WhatsApp aktif (cukup 1 kali).</span>
        </div>
        <div class="step-tile" style="border-top-color:#0F766E;">
          <span class="step-badge" style="background:#0F766E;color:#fff;">3. LAYANAN</span>
          <b>Pilih Menu Layanan</b>
          <span>Otomatis masuk Portal Publik &amp; bebas ajukan layanan sesuai hak akses.</span>
        </div>
        <div class="step-tile" style="border-top-color:#D97706;">
          <span class="step-badge" style="background:#D97706;color:#fff;">4. AMAN</span>
          <b>Auto-Logout 15 Menit</b>
          <span>Sesi keluar otomatis jika tidak ada aktivitas selama 15 menit.</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="install-card" style="border-top:4px solid #15803D;">
          <div class="install-head">
            <span class="install-ico" style="background:#15803D;">AND</span>
            <div>
              <strong style="display:block;font-size:11.5px;color:#0B2945;">Pasang di Android (Chrome / Edge)</strong>
              <small style="font-size:9.8px;color:#475569;">Tampil di layar beranda seperti aplikasi native</small>
            </div>
          </div>
          <div class="install-steps">
            <div class="install-step"><span class="num" style="background:#15803D;">1</span><b>Buka Web</b><small>Akses portal via Chrome / Edge</small></div>
            <div class="install-step"><span class="num" style="background:#15803D;">2</span><b>Ketuk Menu (⋮)</b><small>Pojok kanan atas browser</small></div>
            <div class="install-step"><span class="num" style="background:#15803D;">3</span><b>Install App</b><small>Pilih <em>Tambahkan ke Layar Utama</em></small></div>
          </div>
        </div>
        <div class="install-card" style="border-top:4px solid #0B2945;">
          <div class="install-head">
            <span class="install-ico" style="background:#0B2945;">iOS</span>
            <div>
              <strong style="display:block;font-size:11.5px;color:#0B2945;">Pasang di iPhone / iPad (Safari)</strong>
              <small style="font-size:9.8px;color:#475569;">Ikon biru-putih <b>HUMAS IAIHM</b> langsung siap pakai</small>
            </div>
          </div>
          <div class="install-steps">
            <div class="install-step"><span class="num" style="background:#0B2945;">1</span><b>Buka Safari</b><small>Kunjungi web SIM-HUMAS</small></div>
            <div class="install-step"><span class="num" style="background:#0B2945;">2</span><b>Ketuk Share (↑)</b><small>Ikon bagikan di bilah bawah</small></div>
            <div class="install-step"><span class="num" style="background:#0B2945;">3</span><b>Add to Home</b><small>Pilih <em>Tambah ke Layar Utama</em></small></div>
          </div>
        </div>
      </div>

      <!-- HALAMAN 2: KATALOG LAYANAN & MATRIKS PERSYARATAN BERKAS -->
      <div class="pb"></div>
      <div class="sec-h" style="margin-top:0;"><span class="sec-num">03</span><h2>Katalog Layanan &amp; Matriks Persyaratan Berkas</h2></div>
      <p style="margin:0 0 10px;color:#475569;font-size:11px;">Siapkan kelengkapan dokumen di bawah ini sebelum mengisi formulir pada menu <strong>Ajukan Layanan</strong> agar proses verifikasi berlangsung cepat:</p>
      <table class="std">
        <thead>
          <tr>
            <th class="c" style="width:5%;">No</th>
            <th style="width:20%;">Jenis Layanan</th>
            <th style="width:16%;">Akses Pemohon</th>
            <th style="width:31%;">Persyaratan Dokumen / File</th>
            <th style="width:28%;">Ketentuan &amp; Catatan Penting</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="c">1</td>
            <td><strong>Peminjaman Ruangan</strong></td>
            <td><span class="pill-ok">Semua Pintu</span></td>
            <td><strong>Wajib:</strong> Surat Permohonan (<code>.pdf</code>)<br/><strong>Opsional:</strong> Rundown Acara (<code>.pdf</code>)</td>
            <td>Dapat memilih <strong>lebih dari 1 ruangan</strong> sekaligus. Periksa <em>Kalender Ruang</em> dulu agar jadwal bebas bentrok.</td>
          </tr>
          <tr>
            <td class="c">2</td>
            <td><strong>Peminjaman Barang</strong></td>
            <td><span class="pill-ok">Semua Pintu</span></td>
            <td><strong>Wajib:</strong> Surat Permohonan (<code>.pdf</code>) berisi rincian barang &amp; jumlah unit</td>
            <td>Cantumkan tanggal pinjam, tanggal kembali, serta penanggung jawab peralatan selama kegiatan berlangsung.</td>
          </tr>
          <tr>
            <td class="c">3</td>
            <td><strong>Laporan Kerusakan</strong></td>
            <td><span class="pill-blue">Mahasiswa &amp; Dosen/Tendik</span></td>
            <td><strong>Tanpa Surat Resmi</strong><br/>Pilih lokasi dari daftar ruangan kampus + unggah foto kondisi kerusakan</td>
            <td>Laporan langsung masuk ke antrean papan perbaikan tim Sarpras untuk ditindaklanjuti secara terukur.</td>
          </tr>
          <tr>
            <td class="c">4</td>
            <td><strong>Pengajuan Barang</strong></td>
            <td><span class="pill-gold">Khusus Dosen &amp; Tendik</span></td>
            <td><strong>Tanpa Surat Resmi</strong><br/>Isi nama barang, jumlah/satuan, tanggal butuh, lokasi unit, &amp; alasan</td>
            <td>Dosen/Tendik cukup mengajukan permohonan; sistem otomatis mengirim WA ke <strong>Staf Sarpras</strong> untuk ditindaklanjuti.</td>
          </tr>
          <tr>
            <td class="c">5</td>
            <td><strong>Publikasi Berita</strong></td>
            <td><span class="pill-blue">Mahasiswa / ORMAWA &amp; Dosen/Tendik</span></td>
            <td><strong>Tanpa Surat Resmi</strong><br/><strong>Wajib:</strong> Naskah berita (ketik langsung / Word <code>.docx</code>) + <strong>3 foto kegiatan</strong><br/><strong>Opsional:</strong> PDF Rundown/TOR</td>
            <td>Pilih kanal publikasi (<em>Website / Instagram</em>). Draf disunting Kepala Unit sebelum tayang resmi di portal kampus.</td>
          </tr>
          <tr>
            <td class="c">6</td>
            <td><strong>Dokumentasi / Kerjasama Kegiatan</strong></td>
            <td><span class="pill-ok">Semua Pintu</span></td>
            <td><strong>Wajib:</strong> Surat Permohonan (<code>.pdf</code>) &amp; jadwal/rundown kegiatan</td>
            <td>Isi waktu mulai–selesai dengan format <strong>24 jam</strong> (WIB) serta lokasi kegiatan secara tepat.</td>
          </tr>
        </tbody>
      </table>

      <div class="note-box">
        <strong>Ketentuan Unggah File &amp; Nomor Tiket:</strong>
        <ul style="margin:4px 0 0;padding-left:18px;">
          <li>Dokumen surat resmi dan rundown wajib berformat <strong>PDF (<code>.pdf</code>)</strong>, naskah berita bisa diketik langsung atau diunggah dalam format <strong>Word (<code>.docx</code>)</strong>, dan foto berita sebanyak <strong>3 file gambar</strong> (<code>.jpg / .png</code>) berkualitas jelas.</li>
          <li>Setiap pengajuan yang berhasil dikirim otomatis memperoleh nomor tiket/registrasi resmi dengan format <code>0001/SH-KODE/ROMAWI/TAHUN</code> (contoh: <code>0001/SH-RNG/XII/${esc(yr)}</code> untuk Peminjaman Ruangan atau <code>0001/SH-BRT/XII/${esc(yr)}</code> untuk Publikasi Berita).</li>
        </ul>
      </div>

      <!-- HALAMAN 3: BAGAN ALUR PENGAJUAN & FITUR PORTAL PUBLIK -->
      <div class="pb"></div>
      <div class="sec-h" style="margin-top:0;"><span class="sec-num">04</span><h2>Bagan Alur Pengajuan Layanan &amp; Notifikasi WhatsApp Otomatis</h2></div>
      <div class="diagram-box">
        ${pubFlowSvg}
        <div class="diagram-cap">Gambar 1. Alur Layanan Satu Pintu Pemohon SIM-HUMAS dari Registrasi hingga Selesai</div>
      </div>

      <div class="sec-h"><span class="sec-num">05</span><h2>Panduan Menu Utama pada Portal Publik</h2></div>
      <div class="grid-2">
        <div class="info-card" style="border-top-color:#0B2945;">
          <strong>1. Kalender Ruang &amp; Ketersediaan</strong>
          <p>Menampilkan jadwal pemakaian ruangan kampus secara langsung. Gunakan menu ini sebelum mengajukan <em>Peminjaman Ruangan</em> agar slot hari &amp; jam yang dipilih dipastikan tersedia.</p>
        </div>
        <div class="info-card" style="border-top-color:#1D4ED8;">
          <strong>2. Lacak Tiket &amp; Pengajuan Saya</strong>
          <p>Menampilkan seluruh riwayat pengajuan akun Anda, tahapan progres, catatan keputusan petugas, tombol <strong>Unggah Revisi PDF</strong> (jika diminta revisi), serta tombol <strong>Unduh Surat Persetujuan Ber-QR</strong> saat sudah disetujui.</p>
        </div>
        <div class="info-card" style="border-top-color:#0F766E;">
          <strong>3. Verifikasi QR Dokumen &amp; Inventaris</strong>
          <p>Memindai QR Code pada Surat Persetujuan Layanan, Kartu Identitas Staf, Laporan KPI/SOP, maupun QR Ruangan (KIR) / Aset untuk memastikan keaslian dokumen resmi ${esc(kampusNama)}.</p>
        </div>
        <div class="info-card" style="border-top-color:#D97706;">
          <strong>4. Kotak Masukan &amp; Notifikasi WA Otomatis</strong>
          <p>Sampaikan saran, apresiasi, atau evaluasi melalui menu <em>Kotak Masukan</em>. Seluruh pembaruan status tiket (<strong>Diterima, Disetujui, Revisi, Dibatalkan, Selesai</strong>) otomatis dikirim ke WhatsApp Anda lengkap dengan tautan langsung.</p>
        </div>
      </div>

      <!-- HALAMAN 4: KETENTUAN, FAQ & PENGESAHAN -->
      <div class="pb"></div>
      <div class="sec-h" style="margin-top:0;margin-bottom:7px;"><span class="sec-num">06</span><h2>Ketentuan Waktu Pengajuan &amp; Tata Tertib Pemohon</h2></div>
      <div class="info-card" style="border-top-color:#0B2945;margin-bottom:10px;padding:8px 11px;">
        <ol style="margin:0;padding-left:18px;font-size:10.4px;color:#1E293B;line-height:1.45;">
          <li><strong>Batas Waktu Pengajuan:</strong> Pengajuan <em>Peminjaman Ruangan, Peminjaman Barang, Dokumentasi/Kerjasama</em>, dan <em>Pengajuan Barang</em> dianjurkan dikirim minimal <strong>H-3</strong> sebelum kegiatan atau kebutuhan operasional berlangsung.</li>
          <li><strong>Keaktifan Nomor WhatsApp:</strong> Pemohon wajib memastikan nomor WhatsApp yang terdaftar di profil selalu aktif untuk menerima pemberitahuan persetujuan maupun catatan revisi.</li>
          <li><strong>Tanggung Jawab Fasilitas:</strong> Peminjam ruangan dan barang (Mahasiswa / ORMAWA, unit kampus, maupun mitra eksternal) wajib menjaga kebersihan, keamanan, dan mengembalikan sarana prasarana dalam kondisi utuh serta rapi setelah acara selesai.</li>
          <li><strong>Pengiriman Materi Berita:</strong> Untuk pengajuan <em>Publikasi Berita</em> pasca-kegiatan, naskah berita (ketikan langsung / Word <code>.docx</code>) dan 3 foto asli diharapkan dikirim maksimal <strong>H+1 pagi</strong> agar dapat segera disunting dan diterbitkan.</li>
        </ol>
      </div>

      <div class="sec-h" style="margin:10px 0 7px;"><span class="sec-num">07</span><h2>Tanya Jawab Singkat (FAQ Pemohon)</h2></div>
      <div class="faq-item">
        <strong>1. Bagaimana jika status pengajuan saya berubah menjadi "Revisi"?</strong>
        <p>Buka menu <strong>Lacak Tiket / Pengajuan Saya</strong>, baca catatan dari petugas pada tiket terkait, lalu unggah file PDF perbaikan langsung pada tiket yang sama. Anda tidak perlu membuat pengajuan baru.</p>
      </div>
      <div class="faq-item">
        <strong>2. Apakah saya perlu mencetak atau membawa surat fisik ke kantor?</strong>
        <p>Tidak perlu. Setelah status berubah menjadi <strong>Disetujui</strong>, cukup unduh dan tunjukkan <strong>Surat Persetujuan Digital / QR Tiket</strong> dari ponsel Anda saat akan menggunakan ruangan atau mengambil peralatan.</p>
      </div>
      <div class="faq-item">
        <strong>3. Bagaimana jika saya lupa nomor tiket pengajuan saya?</strong>
        <p>Masuk ke akun Anda lalu buka menu <strong>Pengajuan Saya</strong> — seluruh daftar pengajuan beserta status terbarunya tersimpan otomatis di sana, atau cek kembali pesan WhatsApp konfirmasi dari SIM-HUMAS.</p>
      </div>

      <div class="sign-block">
        <div class="sec-h" style="margin:10px 0 6px;"><span class="sec-num">08</span><h2>Lembar Pengesahan Pedoman Publik</h2></div>
        <p style="margin:0 0 8px;color:#334155;font-size:10.6px;line-height:1.42;">Pedoman Penggunaan Portal Layanan Publik SIM-HUMAS ini ditetapkan sebagai acuan resmi bagi seluruh sivitas akademika dan mitra eksternal ${esc(kampusNama)} dalam memanfaatkan layanan Unit Media, Humas &amp; Sarana Prasarana.</p>

        <div class="sign-wrap">
          <div class="sign-cols">
            <div class="ttd-box">
              <div>&nbsp;</div>
              <div>Ditetapkan oleh,</div>
              <div style="margin-top:2px;font-weight:700;">Kepala Unit Media, Humas &amp; Sarpras</div>
              <div class="ttd-qr">${ttdQrSvg}</div>
              <div style="font-weight:700;text-decoration:underline;">${esc(kepalaNama)}</div>
            </div>
            <div class="ttd-box">
              <div>Malang, ${esc(tglCetak)}</div>
              <div>Mengetahui,</div>
              <div style="margin-top:2px;font-weight:700;">Wakil Rektor II</div>
              <div class="ttd-qr">${warekQrSvg}</div>
              <div style="font-weight:700;text-decoration:underline;">Edy Hayatullah, S.P., M.M.</div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

    return { titleLabel: 'PEDOMAN PENGGUNAAN PORTAL PUBLIK SIM-HUMAS — ' + kampusNama, styles, bodyHtml, pedCode, pedNomor, fullQrSvg };
  };

  window.Views.downloadPedomanPublikPdf = function () {
    const rep = Views.buildPedomanPublikData();
    Views.openPrintableDoc({ titleLabel: rep.titleLabel, docNomor: rep.pedNomor, fullQrSvg: rep.fullQrSvg, styles: rep.styles, bodyHtml: rep.bodyHtml });
  };

  window.Views.setTaskFilter = function (u) { _taskUrgentOnly = u; App.rerenderActive(); };
  window.Views.completeTask = function (id) {
    Store.mutate(function (s) {
      const t = s.tugas.find(x => x.id === id);
      if (t) { t.status = 'Selesai'; t.progres = 100; }
      if (s.mediaData && Array.isArray(s.mediaData.contents)) {
        const mc = s.mediaData.contents.find(c => c.id === 'KTGS-' + id);
        if (mc && ['draft', 'in_progress'].includes(mc.status)) mc.status = 'content_done';
      }
    });
    App.rerenderActive();
    App.toast('Tugas ditandai selesai!', 'ok');
    API.call('tugas.update', { id: id, status: 'Selesai', progres: 100 }).catch(function () {});
  };
  window.Views.deleteTask = function (id) {
    if (!Store.canDelete()) return App.toast('Hanya Admin Darurat / Kepala Unit yang dapat menghapus tugas.', 'err');
    if (!confirm('Hapus tugas ini?')) return;
    Store.mutate(function (s) {
      s.tugas = (s.tugas || []).filter(x => x.id !== id);
      if (s.mediaData && Array.isArray(s.mediaData.contents)) {
        s.mediaData.contents = s.mediaData.contents.filter(c => c.id !== 'KTGS-' + id);
      }
    });
    App.rerenderActive();
    App.toast('Tugas staf dihapus.', 'ok');
    API.call('tugas.delete', { id: id }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };
  window.Views.openAddTugasModal = function () {
    const staffOpts = (Store.data.users || [])
      .filter(u => ['Staf Media', 'Koordinator Media', 'Staf Sarpras', 'Staf Humas', 'Kepala Unit'].includes(u.peran))
      .map(u => u.nama).filter(Boolean);
    const today = new Date().toISOString().slice(0, 10);
    App.openModal('Tambah Tugas Staf Baru', `
      <form id="frmTugas" onsubmit="Views.saveNewTugas(event)">
        <div class="form-group"><label class="form-label">Judul Tugas *</label><input class="input" id="tgJudul" required placeholder="Contoh: Rilis Laporan Bulanan Media / Cek Proyektor Auditorium"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Bidang</label><select class="select" id="tgBid"><option>Media</option><option>Humas</option><option>Sarana &amp; Prasarana</option></select></div>
          <div class="form-group"><label class="form-label">Prioritas</label><select class="select" id="tgPrio"><option>Urgent</option><option>Hari ini</option><option>Normal</option></select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">PIC Staf *</label><input class="input" id="tgPic" list="tgStaffList" required placeholder="Pilih atau ketik nama staf"/><datalist id="tgStaffList">${staffOpts.map(n => `<option value="${esc(n)}"/>`).join('')}</datalist></div>
          <div class="form-group"><label class="form-label">Tenggat</label><input type="date" class="input" id="tgDl" value="${today}"/></div>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmTugas').requestSubmit()">Simpan Tugas</button>`);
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
    Store.mutate(function (s) {
      s.tugas.unshift(item);
      if (String(item.bidang || '').toLowerCase() === 'media' && s.mediaData && Array.isArray(s.mediaData.contents)) {
        const jLow = String(item.judul || '').toLowerCase();
        const isCetak = /\b(poster|flyer|banner|spanduk|sertif|sertifikat|backdrop|desain|id card|lanyard)\b/.test(jLow);
        const fmt = /sertif/.test(jLow) ? 'Sertifikat'
          : (/banner|spanduk/.test(jLow) ? 'Banner / Spanduk'
          : (/backdrop/.test(jLow) ? 'Backdrop Panggung'
          : (/poster|flyer/.test(jLow) ? 'Poster / Flyer'
          : (/reels|video/.test(jLow) ? 'Reels'
          : (isCetak ? 'Desain Lainnya' : 'Feed')))));
        s.mediaData.contents.unshift({
          id: 'KTGS-' + item.id,
          title: item.judul.toUpperCase(),
          campaignId: '',
          account: isCetak ? 'Internal Kampus / Cetak' : '@kampus.official',
          platform: isCetak ? 'Desain & Cetak' : 'Instagram',
          type: fmt,
          pillar: 'Interaksi & Promosi',
          date: item.deadline,
          time: '18:00',
          deadline: item.deadline,
          status: 'in_progress',
          pic: item.pic,
          assign: '',
          brief: '[Tugas Mendesak • ' + item.prioritas + ' | ID: ' + item.id + '] ' + item.judul,
          hasil: '',
          caption: '',
          hashtags: '',
          publishedUrl: '',
          thumb_url: ''
        });
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Tugas staf berhasil ditambahkan!', 'ok');
    API.call('tugas.create', item).then(function (res) {
      if (res && res.success && res.data && res.data.id) {
        Store.mutate(function (s) {
          const t = (s.tugas || []).find(x => x.id === item.id);
          if (t) t.id = res.data.id;
          if (s.mediaData && Array.isArray(s.mediaData.contents)) {
            const mc = s.mediaData.contents.find(c => c.id === 'KTGS-' + item.id);
            if (mc && res.data.mediaContent) Object.assign(mc, res.data.mediaContent);
            else if (mc) mc.id = 'KTGS-' + res.data.id;
          }
        });
      }
    }).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 3. E-ARSIP & SURAT KELUAR (100% Data Real-Time)
  // --------------------------------------------------------------------------
  window.Views.arsip = function () {
    const list = Store.data.arsip || [];
    const total = list.length;
    const diterima = list.filter(a => a.status === 'Diterima').length;
    const terkirim = list.filter(a => a.status !== 'Diterima').length;
    const pctDiterima = total ? Math.round((diterima / total) * 100) : 0;

    const cPortal = list.filter(a => /portal/i.test(String(a.kanal || ''))).length;
    const cEmail = list.filter(a => /email/i.test(String(a.kanal || ''))).length;
    const cWa = list.filter(a => /wa|whatsapp/i.test(String(a.kanal || ''))).length;
    const pPortal = total ? Math.round((cPortal / total) * 100) : 0;
    const pEmail = total ? Math.round((cEmail / total) * 100) : 0;
    const pWa = total ? Math.max(0, 100 - pPortal - pEmail) : 0;
    const dPortal = total ? Math.round((cPortal / total) * 289) : 0;
    const dEmail = total ? Math.round((cEmail / total) * 289) : 0;
    const dWa = total ? Math.round((cWa / total) * 289) : 0;

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">E-ARSIP &amp; DISTRIBUSI SURAT RESMI</div>
            <h1 class="page-title">E-Arsip &amp; Surat Keluar</h1>
            <p class="page-sub">Catat surat keluar resmi unit (Undangan, Surat Tugas, Balasan, SK), simpan file PDF di Drive, dan lacak bukti terima.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddArsipModal()">${icon('plus')} Catat Surat Keluar</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card card-navy" style="grid-column:span 1;">
            <small style="color:var(--gold);font-weight:700;">ARSIP &amp; DISTRIBUSI</small>
            <h2 style="margin:6px 0;font-size:20px;">Surat Keluar &amp; Arsip Resmi</h2>
            <small>Terintegrasi file PDF Drive &amp; konfirmasi bukti terima digital.</small>
          </div>
          <div class="card stat-card"><span class="stat-label">Total Arsip Keluar</span><div class="stat-bot"><span class="stat-val tabular">${total}</span><span class="pill pill-info">Terdata</span></div></div>
          <div class="card stat-card"><span class="stat-label">Diterima (Terkonfirmasi)</span><div class="stat-bot"><span class="stat-val tabular">${diterima}</span><small style="color:var(--text-muted);">${pctDiterima}% terkonfirmasi</small></div></div>
          <div class="card stat-card"><span class="stat-label">Terkirim (Menunggu)</span><div class="stat-bot"><span class="stat-val tabular">${terkirim}</span><span class="pill ${terkirim ? 'pill-warn' : 'pill-ok'}">${terkirim ? 'Menunggu' : 'Selesai'}</span></div></div>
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
            <h2 class="sec-title mb-16">Kanal Pengiriman (Aktual)</h2>
            <div style="text-align:center;margin-bottom:14px;">
              <svg width="120" height="120" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="46" fill="none" stroke="var(--bg-muted)" stroke-width="15"/>
                ${total ? `
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#0B2945" stroke-width="15" stroke-dasharray="${dPortal} 289" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#F5C443" stroke-width="15" stroke-dasharray="${dEmail} 289" stroke-dashoffset="${-dPortal}" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#166534" stroke-width="15" stroke-dasharray="${dWa} 289" stroke-dashoffset="${-(dPortal + dEmail)}" transform="rotate(-90 60 60)"/>
                ` : ''}
                <text x="60" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${total}</text>
                <text x="60" y="72" text-anchor="middle" font-size="10" fill="var(--text-muted)">Surat</text>
              </svg>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
              <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:8px 12px;border-radius:8px;"><span>● Portal Kampus</span><strong>${pPortal}% (${cPortal})</strong></div>
              <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:8px 12px;border-radius:8px;"><span>● Email Resmi</span><strong>${pEmail}% (${cEmail})</strong></div>
              <div style="display:flex;justify-content:space-between;background:var(--bg-subtle);padding:8px 12px;border-radius:8px;"><span>● WhatsApp</span><strong>${pWa}% (${cWa})</strong></div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.Views['surat-tugas'] = function () {
    const arsipList = (Store.data.arsip || []).filter(a => /(surat tugas|undangan)/i.test(String(a.jenis_surat || a.jenis || '')));
    const tikets = (Store.data.tiket || []).filter(t => !/ditolak|dibatalkan/i.test(String(t.status || '')));
    const staffRoles = ['Super Admin', 'Kepala Unit', 'Koordinator Media', 'Staf Media', 'Staf Humas', 'Staf Sarpras', 'Teknisi'];
    const picOpts = [];
    const signerOpts = [
      { key: 'kabag', role: 'Kepala Bagian Media dan Humas', nama: 'Fahmi Rahmatulloh Adzani, S.Pd.' }
    ];
    (Store.data.users || []).forEach(function (usr) {
      if (staffRoles.indexOf(usr.peran) > -1 && usr.status_aktif !== false) {
        const nm = String(usr.nama || '').trim();
        if (nm && !picOpts.some(p => p.nama.toLowerCase() === nm.toLowerCase())) {
          picOpts.push({ nama: nm, peran: usr.peran || '' });
        }
        if ((usr.peran === 'Koordinator Media' || usr.peran === 'Kepala Unit') && nm && !signerOpts.some(s => s.nama.toLowerCase() === nm.toLowerCase())) {
          signerOpts.push({
            key: 'koor',
            role: usr.peran === 'Koordinator Media' ? 'Koordinator Media dan Humas' : 'Kepala Unit Media & Humas',
            nama: nm
          });
        }
      }
    });
    if (!signerOpts.some(s => s.key === 'koor')) {
      const curNm = (Store.user && Store.user.nama && Store.user.nama !== 'Admin Darurat') ? Store.user.nama : 'Koordinator Media dan Humas';
      signerOpts.push({ key: 'koor', role: 'Koordinator Media dan Humas', nama: curNm });
    }
    if (!picOpts.some(p => p.nama === 'Admin Darurat')) picOpts.push({ nama: 'Admin Darurat', peran: 'Super Admin' });

    const now = new Date();
    const romawi = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][now.getMonth()] || 'XII';
    const stCount = arsipList.filter(a => !/undangan/i.test(String(a.jenis_surat || a.jenis || ''))).length;
    const undCount = arsipList.filter(a => /undangan/i.test(String(a.jenis_surat || a.jenis || ''))).length;
    const nextNoSt = String(stCount + 1).padStart(3, '0') + '/ST/HUMAS-IAIKAHM/' + romawi + '/' + now.getFullYear();
    const nextNoUnd = String(undCount + 1).padStart(3, '0') + '/UND/HUMAS-IAIKAHM/' + romawi + '/' + now.getFullYear();
    const todayStr = now.toISOString().slice(0, 10);
    const defaultSignerIdx = (Store.role === 'Koordinator Media') ? Math.max(0, signerOpts.findIndex(s => s.key === 'koor')) : 0;

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">MEDIA &amp; HUMAS • TEMPLATE RESMI BER-QR</div>
            <h1 class="page-title">Layanan Surat Tugas &amp; Undangan</h1>
            <p class="page-sub">Terbitkan Surat Tugas Staf atau Surat Undangan Rapat Tim / Koordinasi resmi dengan kop kampus, pilihan TTD QR Kepala Bagian / Koordinator, serta QR verifikasi surat terbit.</p>
          </div>
        </div>

        <div class="grid grid-2-1" style="align-items:start;">
          <div class="card">
            <h2 class="sec-title mb-16">📝 Form Penerbitan Surat Resmi</h2>
            <form id="frmSuratTugas" onsubmit="Views.publishSuratTugas(event)">
              <div class="grid grid-2">
                <div class="form-group">
                  <label class="form-label">Jenis Surat *</label>
                  <select class="select" id="stJenisSurat" onchange="Views.onStJenisChange(this.value)">
                    <option value="Surat Tugas">📄 Surat Tugas Staf</option>
                    <option value="Surat Undangan Rapat">📩 Surat Undangan Rapat Tim / Koordinasi</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Penandatangan QR (TTD) *</label>
                  <select class="select" id="stPenandatangan">
                    ${signerOpts.map((s, idx) => `<option value="${esc(s.key + '|' + s.role + '|' + s.nama)}" ${idx === defaultSignerIdx ? 'selected' : ''}>${esc(s.role)} — ${esc(s.nama)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="grid grid-2">
                <div class="form-group">
                  <label class="form-label">Nomor Tiket Referensi (Opsional)</label>
                  <input class="input" id="stNoTiket" list="stTiketList" placeholder="Ketik / pilih no. tiket..." onchange="Views.onStTiketPick(this.value)" autocomplete="off" />
                  <datalist id="stTiketList">
                    ${tikets.map(t => `<option value="${esc(t.no_tiket)}">${esc(t.no_tiket)} — ${esc(t.judul || '')}</option>`).join('')}
                  </datalist>
                  <small style="color:var(--text-muted);font-size:11px;">Pilih nomor tiket agar kegiatan, lokasi, &amp; PIC terisi otomatis.</small>
                </div>
                <div class="form-group">
                  <label class="form-label" id="stNoSuratLbl">Nomor Surat Tugas *</label>
                  <input class="input" id="stNoSurat" required value="${esc(nextNoSt)}" data-next-st="${esc(nextNoSt)}" data-next-und="${esc(nextNoUnd)}" />
                </div>
              </div>

              <div class="form-group">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                  <label class="form-label" id="stPicsLbl" style="margin:0;">PIC / Staf yang Terlibat * <small style="color:var(--text-muted);font-weight:400;">(urutan ke-1 ★ PIC Utama, berikutnya PIC Pendukung)</small></label>
                  <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:var(--navy);cursor:pointer;user-select:none;">
                    <input type="checkbox" id="stSelectAllPics" onchange="Views.toggleSelectAllStPics(this.checked)" /> Pilih / Undang Semua
                  </label>
                </div>
                <input type="hidden" id="stPics" value="" />
                <div id="stPicChips" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;"></div>
                <div style="position:relative;">
                  <input type="text" class="input" id="stPicSearch" placeholder="Ketik nama staf atau koordinator..." autocomplete="off"
                    oninput="Views.filterStPicSuggest(this.value)" onfocus="Views.filterStPicSuggest(this.value)"
                    onblur="setTimeout(function(){var s=document.getElementById('stPicSuggest');if(s)s.style.display='none';},180)" />
                  <div id="stPicSuggest" style="display:none;position:absolute;left:0;right:0;top:100%;margin-top:4px;z-index:50;background:var(--bg-card,#fff);border:1px solid var(--border-light);border-radius:10px;box-shadow:0 10px 25px rgba(15,23,42,0.12);max-height:165px;overflow-y:auto;"></div>
                </div>
                <script type="application/json" id="stPicPool">${JSON.stringify(picOpts).replace(/</g, '\\u003c')}</script>
              </div>

              <div class="form-group">
                <label class="form-label" id="stKegiatanLbl">Nama / Perihal Kegiatan *</label>
                <input class="input" id="stKegiatan" required placeholder="Contoh: Dokumentasi &amp; Publikasi Wisuda Sarjana ke-XII" />
                <div id="stAgendaPresets" style="display:none;flex-wrap:wrap;gap:5px;margin-top:6px;">
                  ${[
                    'Koordinasi Tim Media Kampus',
                    'Koordinasi Tim Media PMB',
                    'Evaluasi Target Konten & KPI Bulanan',
                    'Koordinasi Peliputan & Dokumentasi Agenda Kampus',
                    'Koordinasi Sarana Prasarana & Kebersihan',
                    'Briefing & Pembagian Tugas Tim'
                  ].map(ag => `<button type="button" class="btn btn-outline btn-xs" style="font-size:11px;padding:3px 8px;" onclick="Views.pickStAgendaPreset('${esc(ag)}')">+ ${esc(ag)}</button>`).join('')}
                </div>
              </div>

              <div class="grid grid-3">
                <div class="form-group">
                  <label class="form-label">Tanggal Pelaksanaan *</label>
                  <input type="date" class="input" id="stTanggal" required value="${esc(todayStr)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Waktu / Pukul</label>
                  <select class="select" id="stWaktu">
                    ${['07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '18:30', '19:00', '19:30', '20:00'].map(jam => {
                      const lbl = jam + ' WIB - Selesai';
                      return `<option value="${lbl}" ${jam === '09:00' ? 'selected' : ''}>${lbl}</option>`;
                    }).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" id="stLokasiLbl">Lokasi / Tempat Tugas</label>
                  <input class="input" id="stLokasi" placeholder="Contoh: Auditorium Lt. 2 IAIHM" />
                </div>
              </div>

              <div class="form-group">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                  <label class="form-label" id="stUraianLbl" style="margin:0;">Uraian Tugas / Keterangan Tambahan</label>
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.formalizeStUraian()">✨ Rapikan Bahasa Institusional</button>
                </div>
                <textarea class="textarea" id="stUraian" rows="3" placeholder="Contoh: Melakukan peliputan foto/video, penataan audio visual, dan publikasi berita resmi kampus."></textarea>
              </div>

              <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button type="submit" class="btn btn-gold" id="stSubmitBtn">${icon('printer')} Terbitkan &amp; Cetak Surat (QR)</button>
              </div>
            </form>
          </div>

          <div class="card">
            <h2 class="sec-title mb-12">📜 Riwayat Surat Terbit (${arsipList.length})</h2>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:520px;overflow-y:auto;">
              ${arsipList.length ? arsipList.map(a => {
                const isUnd = /undangan/i.test(String(a.jenis_surat || a.jenis || '')) || /\/UND\//i.test(String(a.no_surat || ''));
                return `
                <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px;">
                    <strong style="font-size:12.5px;color:var(--navy);">${esc(a.no_surat || a.no_agenda)}</strong>
                    <span class="pill ${isUnd ? 'pill-navy' : 'pill-ok'}" style="font-size:10px;">${isUnd ? 'Undangan' : 'Surat Tugas'}</span>
                  </div>
                  <div style="font-size:12.5px;font-weight:600;margin-bottom:2px;">${esc(a.perihal || '-')}</div>
                  <small style="display:block;color:var(--text-muted);margin-bottom:6px;">👥 ${esc(a.penerima || a.tujuan || '-')} • 📅 ${esc(a.tgl_terbit || a.tanggal || '-')}</small>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-navy btn-xs" onclick="Views.openSuratTugasPreview('${esc(a.no_agenda || a.no_surat)}')">🖨️ Lihat / Cetak QR</button>
                    ${(Store.canDelete() || (Store.user && Store.user.darurat)) ? `<button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteSuratTugas('${esc(a.no_agenda || a.no_surat)}')">🗑️ Hapus</button>` : ''}
                  </div>
                </div>
              `; }).join('') : '<small style="color:var(--text-muted);">Belum ada Surat Tugas / Undangan yang diterbitkan.</small>'}
            </div>
          </div>
        </div>
      </div>
    `;
  };

  function getStPics_() {
    const raw = (document.getElementById('stPics')?.value || '').trim();
    return raw ? raw.split(',').map(x => x.trim()).filter(Boolean) : [];
  }

  function renderStPicChips_(list) {
    const hidden = document.getElementById('stPics');
    const box = document.getElementById('stPicChips');
    if (hidden) hidden.value = list.join(', ');
    if (box) {
      box.innerHTML = list.map((cp, idx) => `
        <span class="pill ${idx === 0 ? 'pill-navy' : 'pill-muted'}" style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;font-size:12px;">
          ${idx === 0 ? '★ ' : ''}${esc(cp)}${idx === 0 ? ' <small style="opacity:.85;">(Utama)</small>' : ' <small style="opacity:.8;">(Pendukung)</small>'}
          <button type="button" onclick="Views.removeStPicTag('${esc(cp)}')" style="border:none;background:none;color:inherit;cursor:pointer;font-weight:800;padding:0 2px;line-height:1;">×</button>
        </span>
      `).join('');
    }
  }

  window.Views.filterStPicSuggest = function (q) {
    const sug = document.getElementById('stPicSuggest');
    const poolEl = document.getElementById('stPicPool');
    if (!sug || !poolEl) return;
    let pool = [];
    try { pool = JSON.parse(poolEl.textContent || '[]'); } catch (_) {}
    const selected = getStPics_().map(x => x.toLowerCase());
    const needle = String(q || '').toLowerCase().trim();
    const hits = pool.filter(p => {
      if (selected.indexOf(p.nama.toLowerCase()) !== -1) return false;
      if (!needle) return true;
      const hay = (p.nama + ' ' + p.peran).toLowerCase();
      return hay.indexOf(needle) !== -1 || needle.split(/\s+/).every(tok => hay.indexOf(tok) !== -1);
    });
    if (!hits.length) { sug.style.display = 'none'; sug.innerHTML = ''; return; }
    sug.style.display = 'block';
    sug.style.maxHeight = '220px';
    sug.innerHTML = hits.map(p => `
      <button type="button" onmousedown="event.preventDefault();Views.addStPicTag('${esc(p.nama)}')" onclick="Views.addStPicTag('${esc(p.nama)}')" style="width:100%;text-align:left;padding:8px 12px;border:none;border-bottom:1px solid var(--border-light);background:transparent;color:var(--text-primary);cursor:pointer;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong>${esc(p.nama)}</strong>
        <small style="color:var(--text-muted);">${esc(p.peran)}</small>
      </button>
    `).join('');
    sug.style.display = 'block';
  };

  window.Views.toggleSelectAllStPics = function (checked) {
    if (!checked) {
      renderStPicChips_([]);
      return;
    }
    const poolEl = document.getElementById('stPicPool');
    let pool = [];
    try { pool = JSON.parse(poolEl ? (poolEl.textContent || '[]') : '[]'); } catch (_) {}
    const allNames = pool.map(p => p.nama).filter(nm => nm && nm !== 'Admin Darurat');
    renderStPicChips_(allNames.length ? allNames : pool.map(p => p.nama).filter(Boolean));
  };

  window.Views.addStPicTag = function (name) {
    const list = getStPics_();
    if (name && !list.some(x => x.toLowerCase() === name.toLowerCase())) list.push(name);
    renderStPicChips_(list);
    const inp = document.getElementById('stPicSearch');
    const sug = document.getElementById('stPicSuggest');
    if (inp) { inp.value = ''; inp.focus(); }
    if (sug) sug.style.display = 'none';
  };

  window.Views.removeStPicTag = function (name) {
    const cb = document.getElementById('stSelectAllPics');
    if (cb) cb.checked = false;
    renderStPicChips_(getStPics_().filter(x => x.toLowerCase() !== String(name || '').toLowerCase()));
  };

  function buildInstitutionalStDesc(rawText, kegiatan, lokasi, isUndangan) {
    let clean = String(rawText || '')
      .replace(/\[[^\]]*(Jumlah Peserta|Peralatan Tambahan|No\.?\s*Surat|Lampiran Surat|Ringkasan Surat)[^\]]*\]?/gi, ' ')
      .replace(/\s*\|\s*(Jumlah Peserta|Peralatan Tambahan|No\.?\s*Surat|Lampiran Surat|Ringkasan Surat)\s*:[^|\]]*/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (/^melaksanakan tugas kedinasan/i.test(clean) && /dengan penuh tanggung jawab/i.test(clean)) {
      return clean;
    }
    clean = clean.replace(/^melaksanakan tugas kedinasan\s+(untuk|berupa)\s+/i, '').trim();
    if (/^(dengan penuh tanggung jawab|di\s+Lingkungan Kampus)/i.test(clean)) clean = '';
    const lokClean = simplifyCampusLokasi_(lokasi);
    if (isUndangan) {
      if (!clean) return '';
      const agTitle = String(kegiatan || 'Rapat Koordinasi Tim').trim();
      if (/^dalam rangka agenda\s+"/i.test(clean)) return clean;
      const capU = clean.charAt(0).toLowerCase() + clean.slice(1).replace(/\.+$/, '');
      return 'Dalam rangka agenda "' + agTitle + '", pembahasan difokuskan pada ' + capU + ', disertai penyelarasan langkah dan tindak lanjut pelaksanaan di lingkungan unit.';
    }
    if (!clean || clean.length > 220) {
      return 'Melaksanakan tugas kedinasan berupa dukungan teknis, dokumentasi, dan koordinasi pelayanan pada kegiatan "' + (kegiatan || 'kegiatan kampus') + '"' + (lokClean ? (' di ' + lokClean) : '') + ' dengan penuh tanggung jawab serta melaporkan hasil pelaksanaan kepada Kepala Bagian Media dan Humas.';
    }
    if (/^melaksanakan tugas kedinasan/i.test(clean)) return clean;
    const cap = clean.charAt(0).toLowerCase() + clean.slice(1).replace(/\.+$/, '');
    return 'Melaksanakan tugas kedinasan untuk ' + cap + (lokClean ? (' di ' + lokClean) : '') + ' dengan penuh tanggung jawab serta melaporkan hasil pelaksanaan kepada Kepala Bagian Media dan Humas.';
  }

  window.Views.onStJenisChange = function (val) {
    const isUnd = /undangan/i.test(String(val || ''));
    const noEl = document.getElementById('stNoSurat');
    const noLbl = document.getElementById('stNoSuratLbl');
    const picsLbl = document.getElementById('stPicsLbl');
    const kegLbl = document.getElementById('stKegiatanLbl');
    const kegEl = document.getElementById('stKegiatan');
    const lokLbl = document.getElementById('stLokasiLbl');
    const lokEl = document.getElementById('stLokasi');
    const urLbl = document.getElementById('stUraianLbl');
    const urEl = document.getElementById('stUraian');
    const preEl = document.getElementById('stAgendaPresets');
    if (preEl) preEl.style.display = isUnd ? 'flex' : 'none';
    if (noEl) {
      const nextSt = noEl.getAttribute('data-next-st') || '';
      const nextUnd = noEl.getAttribute('data-next-und') || '';
      if (isUnd && nextUnd && (noEl.value === nextSt || !noEl.value)) noEl.value = nextUnd;
      else if (!isUnd && nextSt && (noEl.value === nextUnd || !noEl.value)) noEl.value = nextSt;
    }
    if (noLbl) noLbl.textContent = isUnd ? 'Nomor Surat Undangan *' : 'Nomor Surat Tugas *';
    if (picsLbl) picsLbl.innerHTML = isUnd
      ? 'Peserta / Tim yang Diundang * <small style="color:var(--text-muted);font-weight:400;">(pilih anggota tim/koordinator yang diundang)</small>'
      : 'PIC / Staf yang Terlibat * <small style="color:var(--text-muted);font-weight:400;">(urutan ke-1 ★ PIC Utama, berikutnya PIC Pendukung)</small>';
    if (kegLbl) kegLbl.textContent = isUnd ? 'Agenda / Perihal Rapat *' : 'Nama / Perihal Kegiatan *';
    if (kegEl) kegEl.placeholder = isUnd ? 'Contoh: Rapat Koordinasi Tim Media, Humas & Sarpras' : 'Contoh: Dokumentasi & Publikasi Wisuda Sarjana ke-XII';
    if (lokLbl) lokLbl.textContent = isUnd ? 'Tempat / Ruang Rapat' : 'Lokasi / Tempat Tugas';
    if (lokEl) lokEl.placeholder = isUnd ? 'Contoh: Ruang Rapat Lt. 2 IAIHM / Google Meet' : 'Contoh: Auditorium Lt. 2 IAIHM';
    if (urLbl) urLbl.textContent = isUnd ? 'Pokok Bahasan / Catatan Rapat' : 'Uraian Tugas / Keterangan Tambahan';
    if (urEl) urEl.placeholder = isUnd ? 'Contoh: Evaluasi target konten bulanan, pembagian jadwal liputan, dan persiapan agenda kampus.' : 'Contoh: Melakukan peliputan foto/video, penataan audio visual, dan publikasi berita resmi kampus.';
  };

  window.Views.pickStAgendaPreset = function (title) {
    const kegEl = document.getElementById('stKegiatan');
    if (kegEl) kegEl.value = title;
  };

  window.Views.formalizeStUraian = function () {
    const isUnd = /undangan/i.test(document.getElementById('stJenisSurat')?.value || '');
    const keg = (document.getElementById('stKegiatan')?.value || '').trim();
    const lok = (document.getElementById('stLokasi')?.value || '').trim();
    const el = document.getElementById('stUraian');
    if (!el) return;
    el.value = buildInstitutionalStDesc(el.value, keg, lok, isUnd);
    App.toast('Bahasa surat dirapikan ke format institusional.', 'ok');
  };

  window.Views.onStTiketPick = function (noTiket) {
    const t = (Store.data.tiket || []).find(x => String(x.no_tiket || '').trim() === String(noTiket || '').trim());
    if (!t) return;
    const isUnd = /undangan/i.test(document.getElementById('stJenisSurat')?.value || '');
    const kegEl = document.getElementById('stKegiatan');
    const tglEl = document.getElementById('stTanggal');
    const lokEl = document.getElementById('stLokasi');
    const urEl = document.getElementById('stUraian');
    const preEl = document.getElementById('stAgendaPresets');
    if (preEl) preEl.style.display = isUnd ? 'flex' : 'none';
    if (kegEl && t.judul) kegEl.value = t.judul;
    if (tglEl && t.target_selesai && /^\d{4}-\d{2}-\d{2}/.test(String(t.target_selesai))) tglEl.value = String(t.target_selesai).slice(0, 10);
    if (lokEl && t.lokasi) lokEl.value = String(t.lokasi).trim();
    if (urEl) {
      const baseNote = t.catatan_keputusan || t.deskripsi || '';
      urEl.value = buildInstitutionalStDesc(baseNote, t.judul, t.lokasi, isUnd);
    }
    const pics = String(t.pic || '').split(',').map(x => x.trim()).filter(x => x && x !== 'Belum Ditugaskan');
    if (pics.length) renderStPicChips_(pics);
  };

  window.Views.publishSuratTugas = function (e) {
    e.preventDefault();
    const pics = getStPics_();
    const jenisSurat = (document.getElementById('stJenisSurat')?.value || 'Surat Tugas').trim();
    const isUnd = /undangan/i.test(jenisSurat);
    if (!pics.length) return App.toast(isUnd ? 'Pilih minimal 1 peserta/tim yang diundang.' : 'Pilih minimal 1 PIC yang ditugaskan.', 'warn');
    const signerRaw = (document.getElementById('stPenandatangan')?.value || 'kabag|Kepala Bagian Media dan Humas|Fahmi Rahmatulloh Adzani, S.Pd.').split('|');
    const signerKey = signerRaw[0] || 'kabag';
    const signerRole = signerRaw[1] || 'Kepala Bagian Media dan Humas';
    const signerName = signerRaw[2] || 'Fahmi Rahmatulloh Adzani, S.Pd.';
    const noTiket = (document.getElementById('stNoTiket')?.value || '').trim();
    const noSurat = (document.getElementById('stNoSurat')?.value || '').trim();
    const kegiatan = (document.getElementById('stKegiatan')?.value || '').trim();
    const tanggal = (document.getElementById('stTanggal')?.value || '').trim();
    const waktu = (document.getElementById('stWaktu')?.value || '').trim();
    const lokasi = (document.getElementById('stLokasi')?.value || '').trim();
    const rawUraian = (document.getElementById('stUraian')?.value || '').trim();
    const uraian = buildInstitutionalStDesc(rawUraian, kegiatan, lokasi, isUnd);
    const agendaId = (isUnd ? 'UND-' : 'ST-') + Date.now().toString(36).toUpperCase();
    const metaObj = {
      no_tiket: noTiket,
      pics: pics,
      waktu: waktu,
      lokasi: lokasi,
      uraian: uraian,
      signer_key: signerKey,
      signer_role: signerRole,
      signer_name: signerName,
      penerbit: (Store.user && Store.user.nama) || 'Admin'
    };
    const item = {
      no_agenda: agendaId,
      no_surat: noSurat,
      jenis_surat: jenisSurat,
      jenis: jenisSurat,
      tiket_terkait: noTiket,
      perihal: kegiatan,
      organisasi: lokasi || 'Bagian Media dan Humas',
      penerima: pics.join(', '),
      tujuan: pics.join(', '),
      tgl_terbit: tanggal,
      tanggal: tanggal,
      kanal: 'WhatsApp',
      status: 'Diterima',
      ringkasan: JSON.stringify(metaObj),
      created_at: new Date().toISOString()
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.arsip)) s.arsip = [];
      s.arsip.unshift(item);
    });
    App.rerenderActive();
    App.toast(jenisSurat + ' ' + noSurat + ' diterbitkan & notifikasi dikirim!', 'ok');
    API.call('arsip.create', item).then(function (res) {
      if (!res || !res.success) {
        App.toast('Gagal menyimpan surat ke server: ' + ((res && res.message) || 'Coba lagi'), 'err');
      }
    }).catch(function (err) {
      App.toast('Gagal mengirim surat ke server: ' + (err && err.message ? err.message : 'Koneksi terputus'), 'err');
    });
    Views.openSuratTugasPreview(agendaId);
  };

  function simplifyCampusLokasi_(rawLok) {
    const clean = String(rawLok || '').replace(/\s*•\s*\d{4}-\d{2}-\d{2}.*$/, '').replace(/\(\s*\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2}\s*\)/, '').trim();
    if (!clean) return '';
    const parts = clean.split(',').map(x => x.trim()).filter(Boolean);
    const campusHits = parts.filter(p => /AREA IAIHM|KELAS\s*\d+|KAMAR MANDI|AUDITORIUM|MUSALA|LOBI|REKTOR|DOSEN|LT\.?\s*[123]/i.test(p)).length;
    if (/AREA IAIHM/i.test(clean) || (parts.length >= 3 && campusHits >= 2)) {
      return 'Lingkungan Kampus IAI KH. Ahmad Hasyim Muzadi';
    }
    return clean;
  }

  function buildSuratTugasDocHtml_(a) {
    let meta = {};
    try { meta = JSON.parse(a.ringkasan || '{}'); } catch (_) {}
    const isUndangan = /undangan/i.test(String(a.jenis_surat || a.jenis || '')) || /\/UND\//i.test(String(a.no_surat || ''));
    const pics = Array.isArray(meta.pics) && meta.pics.length ? meta.pics : String(a.penerima || a.tujuan || '').split(',').map(x => x.trim()).filter(Boolean);
    const refTiket = meta.no_tiket || a.tiket_terkait || '';
    const rawLok = String(meta.lokasi || (a.organisasi && a.organisasi !== 'Bagian Media dan Humas' ? a.organisasi : '') || '');
    const jamMatch = rawLok.match(/\(\s*(\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2})\s*\)/);
    const waktuStr = String(meta.waktu || (jamMatch ? (jamMatch[1].replace(/\./g, ':') + ' WIB') : '')).trim();
    const cleanLok = simplifyCampusLokasi_(rawLok);
    const tglVal = a.tgl_terbit || a.tanggal || '';
    const codeVerif = String(a.no_surat || a.no_agenda || '');
    const baseUrl = (location.origin !== 'null' ? location.origin + location.pathname : 'https://simhumas.iaikahm.ac.id/');
    const signerKey = meta.signer_key === 'koor' ? 'KOOR-MEDIA-HUMAS' : 'KABAG-MEDIA-HUMAS';
    const signerRole = meta.signer_role || 'Kepala Bagian Media dan Humas';
    const signerName = meta.signer_name || 'Fahmi Rahmatulloh Adzani, S.Pd.';
    const verifyDocUrl = baseUrl + '#/verifikasi?kode=' + encodeURIComponent(codeVerif) + '&signer=' + encodeURIComponent(signerKey + '|' + signerName + '|' + signerRole);
    const ttdQrUrl = baseUrl + '#/verifikasi?ttd=' + encodeURIComponent(signerKey + '|' + codeVerif + '|' + signerName);
    const qrFn = (window.UIHelpers && window.UIHelpers.qrSvg) || (typeof qrSvg === 'function' ? qrSvg : null);
    const makeQr = (url, sz) => qrFn ? qrFn(url, sz, '#0B2945', true) : '';
    const tglFmt = tglVal ? new Date(String(tglVal).slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : '-';
    const tglTerbitFmt = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const uraianFix = meta.uraian ? buildInstitutionalStDesc(meta.uraian, a.perihal, cleanLok, isUndangan) : buildInstitutionalStDesc('', a.perihal, cleanLok, isUndangan);

    const bodyHtml = isUndangan ? `
      <div style="text-align:center;margin-bottom:20px;">
        <div style="font-size:17px;font-weight:800;text-decoration:underline;letter-spacing:0.08em;color:#0B2945;">SURAT UNDANGAN</div>
        <div style="font-size:13.5px;margin-top:4px;">Nomor: <strong>${esc(a.no_surat || a.no_agenda)}</strong></div>
      </div>

      <div style="font-size:14px;line-height:1.75;margin-bottom:18px;font-family:Inter,system-ui,sans-serif;">
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:16px;">
          <tr><td style="width:96px;padding:3px 0;">Lampiran</td><td style="width:16px;">:</td><td>-</td></tr>
          <tr><td style="padding:3px 0;">Perihal</td><td>:</td><td><strong>Undangan ${esc(a.perihal || 'Rapat Koordinasi Tim')}</strong></td></tr>
        </table>
        <p style="margin:0 0 12px;">Kepada Yth.<br/><strong>Bapak/Ibu/Saudara/i Tim Unit Media, Humas &amp; Sarana Prasarana</strong><br/>di Tempat</p>
        <p style="margin:0 0 10px;"><em>Assalamu'alaikum Warahmatullahi Wabarakatuh</em></p>
        <p style="margin:0 0 14px;text-align:justify;">Dengan hormat, sehubungan dengan agenda koordinasi dan penguatan program kerja pada Unit Media, Humas &amp; Sarana Prasarana Institut Agama Islam KH. Ahmad Hasyim Muzadi${refTiket ? (' (Ref. Tiket <strong>' + esc(refTiket) + '</strong>)') : ''}, bersama ini kami mengharap kehadiran Bapak/Ibu/Saudara/i pada:</p>
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin:10px 0 16px 18px;">
          <tr><td style="width:136px;vertical-align:top;padding:4px 0;"><strong>Hari / Tanggal</strong></td><td style="width:16px;vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;">${esc(tglFmt)}</td></tr>
          <tr><td style="vertical-align:top;padding:4px 0;"><strong>Waktu</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;">${esc(waktuStr || '09:00 WIB - Selesai')}</td></tr>
          <tr><td style="vertical-align:top;padding:4px 0;"><strong>Tempat</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;">${esc(cleanLok || 'Lingkungan Kampus IAI KH. Ahmad Hasyim Muzadi')}</td></tr>
          <tr><td style="vertical-align:top;padding:4px 0;"><strong>Agenda Rapat</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;"><strong>${esc(a.perihal || '-')}</strong></td></tr>
          ${uraianFix ? `<tr><td style="vertical-align:top;padding:4px 0;"><strong>Pokok Bahasan</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;text-align:justify;">${esc(uraianFix)}</td></tr>` : ''}
        </table>
        <p style="margin:14px 0 8px;text-align:justify;">Demikian surat undangan ini kami sampaikan. Mengingat pentingnya agenda dimaksud, dimohon hadir tepat pada waktunya. Atas perhatian dan kehadirannya kami ucapkan terima kasih.</p>
        <p style="margin:0;"><em>Wassalamu'alaikum Warahmatullahi Wabarakatuh</em></p>
      </div>
    ` : `
      <div style="text-align:center;margin-bottom:20px;">
        <div style="font-size:17px;font-weight:800;text-decoration:underline;letter-spacing:0.08em;color:#0B2945;">SURAT TUGAS</div>
        <div style="font-size:13.5px;margin-top:4px;">Nomor: <strong>${esc(a.no_surat || a.no_agenda)}</strong></div>
      </div>

      <div style="font-size:14px;line-height:1.75;margin-bottom:18px;font-family:Inter,system-ui,sans-serif;">
        ${refTiket ? `<p style="margin:0 0 10px;">Berdasarkan permohonan layanan resmi dengan Nomor Tiket <strong>${esc(refTiket)}</strong>, ${esc(signerRole)} Institut Agama Islam KH. Ahmad Hasyim Muzadi dengan ini menugaskan kepada:</p>` : `<p style="margin:0 0 10px;">Yang bertanda tangan di bawah ini, <strong>${esc(signerRole)}</strong> Institut Agama Islam KH. Ahmad Hasyim Muzadi, dengan ini menugaskan kepada:</p>`}
        <table style="width:100%;border-collapse:collapse;margin:12px 0 16px;font-size:13.5px;">
          <thead>
            <tr style="background:#F1F5F9;border-top:1px solid #94A3B8;border-bottom:1px solid #94A3B8;">
              <th style="padding:7px 10px;text-align:center;width:40px;">No</th>
              <th style="padding:7px 10px;text-align:left;">Nama Staf / Petugas</th>
              <th style="padding:7px 10px;text-align:left;">Kedudukan / Peran</th>
            </tr>
          </thead>
          <tbody>
            ${pics.map((nm, i) => `
              <tr style="border-bottom:1px solid #E2E8F0;">
                <td style="padding:7px 10px;text-align:center;">${i + 1}</td>
                <td style="padding:7px 10px;"><strong>${esc(nm)}</strong></td>
                <td style="padding:7px 10px;">${i === 0 ? '★ PIC Utama (Penanggung Jawab)' : 'PIC Pendukung'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:14px;">
          <tr><td style="width:136px;vertical-align:top;padding:4px 0;"><strong>Nama Kegiatan</strong></td><td style="width:16px;vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;"><strong>${esc(a.perihal || '-')}</strong></td></tr>
          <tr><td style="vertical-align:top;padding:4px 0;"><strong>Hari / Tanggal</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;">${esc(tglFmt)}</td></tr>
          ${waktuStr ? `<tr><td style="vertical-align:top;padding:4px 0;"><strong>Waktu</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;">${esc(waktuStr)}</td></tr>` : ''}
          ${cleanLok ? `<tr><td style="vertical-align:top;padding:4px 0;"><strong>Tempat / Lokasi</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;">${esc(cleanLok)}</td></tr>` : ''}
          <tr><td style="vertical-align:top;padding:4px 0;"><strong>Uraian Tugas</strong></td><td style="vertical-align:top;padding:4px 0;">:</td><td style="padding:4px 0;text-align:justify;">${esc(uraianFix)}</td></tr>
        </table>
        <p style="margin:12px 0 0;">Demikian surat tugas ini diterbitkan untuk dilaksanakan dengan sebaik-baiknya dan penuh rasa tanggung jawab.</p>
      </div>
    `;

    return `
      <style>
        .st-a4-preview-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;padding:4px 0;}
        .st-a4-preview-wrap .st-a4-sheet{width:100%;max-width:794px;padding:46px 64px;min-height:760px;}
        @media (max-width:840px){.st-a4-preview-wrap .st-a4-sheet{width:794px;min-height:1123px;padding:60px 68px;zoom:0.66;}}
        @media (max-width:560px){.st-a4-preview-wrap .st-a4-sheet{width:794px;min-height:1123px;padding:60px 68px;zoom:0.42;}}
        @media print{.st-a4-preview-wrap .st-a4-sheet,.st-a4-sheet{width:794px !important;min-height:1123px !important;padding:60px 68px !important;zoom:1 !important;}}
      </style>
      <div class="st-a4-preview-wrap">
      <div class="st-a4-sheet" style="background:#FFFFFF;color:#0F2334;font-family:'Times New Roman',Georgia,serif;border:1px solid #CBD5E1;border-radius:8px;margin:0 auto;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;">
        <div>
          <div style="position:relative;border-bottom:3px double #0B2945;padding:4px 76px 12px;margin-bottom:22px;text-align:center;">
            <img src="assets/logo-iaihm.jpg" alt="Logo IAIHM" style="position:absolute;left:0;top:50%;transform:translateY(-50%);width:70px;height:70px;object-fit:contain;" onerror="this.style.display='none'"/>
            <div style="font-size:14.5px;font-weight:700;letter-spacing:0.06em;color:#0B2945;">INSTITUT AGAMA ISLAM</div>
            <div style="font-size:19px;font-weight:900;letter-spacing:0.03em;color:#0B2945;line-height:1.15;">KH. AHMAD HASYIM MUZADI</div>
            <div style="font-size:12.5px;font-weight:700;color:#1E3A5F;margin-top:2px;">Unit Media, Humas &amp; Sarana Prasarana</div>
            <div style="font-size:11px;font-style:italic;color:#334155;margin-top:2px;">Surat Keputusan (SK) Kementerian Agama RI Nomor 1156 Tahun 2026</div>
            <div style="font-size:10.5px;color:#475569;margin-top:2px;">Jl. Cengger Ayam No. 25 Malang 65141 Telp. 081259438226 • Website: www.iaikahm.ac.id, e-mail: 2003@staima-alhikam.ac.id</div>
          </div>

          ${bodyHtml}

          <div style="display:flex;justify-content:flex-end;margin-top:28px;font-family:Inter,system-ui,sans-serif;">
            <div style="text-align:center;min-width:240px;">
              <div style="font-size:12.5px;color:#334155;">Malang, ${esc(tglTerbitFmt)}</div>
              <div style="font-size:13px;font-weight:700;color:#0B2945;margin:2px 0 10px;">${esc(signerRole)}</div>
              <a href="${esc(ttdQrUrl)}" target="_blank" rel="noopener" title="Klik atau scan untuk verifikasi tanda tangan elektronik" style="display:inline-block;text-decoration:none;cursor:pointer;">${makeQr(ttdQrUrl, 90)}</a>
              <div style="font-size:12.5px;font-weight:800;color:#0B2945;margin-top:8px;">${esc(signerName)}</div>
              <div style="font-size:10px;color:#475569;">Ditandatangani Secara Elektronik</div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-start;align-items:flex-end;padding-top:16px;margin-top:24px;font-family:Inter,system-ui,sans-serif;">
          <a href="${esc(verifyDocUrl)}" target="_blank" rel="noopener" title="Klik atau scan untuk verifikasi surat lengkap" style="display:inline-flex;align-items:center;gap:10px;text-decoration:none;color:inherit;cursor:pointer;">
            <div style="flex-shrink:0;">${makeQr(verifyDocUrl, 52)}</div>
            <div style="font-size:9.5px;color:#475569;line-height:1.4;">
              <strong>QR Verifikasi Surat Terbit</strong><br/>
              No: ${esc(codeVerif)}<br/>
              <span style="color:#15803D;font-weight:700;">Sah &amp; Tercatat di SIM-HUMAS</span>
            </div>
          </a>
        </div>
      </div>
      </div>
    `;
  }

  window.Views.buildSuratTugasDocHtml = buildSuratTugasDocHtml_;

  function loadScriptOnce_(src) {
    return new Promise(function (resolve, reject) {
      if (document.querySelector('script[src="' + src + '"]')) {
        setTimeout(resolve, 50);
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Gagal memuat ' + src)); };
      document.head.appendChild(s);
    });
  }

  window.Views.downloadSuratTugasPdfDirect = async function (btnEl, fileName) {
    const sheet = document.querySelector('#stInPagePrintHost .st-a4-sheet') || document.querySelector('.modal-body .st-a4-sheet') || document.querySelector('.st-a4-sheet');
    if (!sheet) return App.toast('Pratinjau Surat Tugas tidak ditemukan.', 'warn');
    const origHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '⏳ Membuat PDF...';
    }
    let offHost = null;
    try {
      if (typeof window.html2canvas !== 'function') {
        await loadScriptOnce_('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js');
      }
      if (!window.jspdf || !window.jspdf.jsPDF) {
        await loadScriptOnce_('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
      }
      if (typeof window.html2canvas !== 'function' || !window.jspdf || !window.jspdf.jsPDF) {
        throw new Error('Library PDF belum siap.');
      }
      offHost = document.createElement('div');
      offHost.style.cssText = 'position:fixed;left:-99999px;top:0;width:794px;background:#ffffff;z-index:-1;pointer-events:none;';
      const clone = sheet.cloneNode(true);
      clone.style.zoom = '1';
      clone.style.transform = 'none';
      clone.style.webkitTextSizeAdjust = '100%';
      clone.style.textSizeAdjust = '100%';
      clone.style.width = '794px';
      clone.style.minWidth = '794px';
      clone.style.maxWidth = '794px';
      clone.style.minHeight = '1123px';
      clone.style.padding = '60px 68px';
      clone.style.border = 'none';
      clone.style.borderRadius = '0';
      clone.style.margin = '0';
      clone.style.boxSizing = 'border-box';
      offHost.appendChild(clone);
      document.body.appendChild(offHost);
      const canvas = await window.html2canvas(clone, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        width: 794,
        height: Math.max(1123, clone.scrollHeight || 1123),
        windowWidth: 1200,
        scrollX: 0,
        scrollY: 0,
        logging: false
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      const pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;
      const pageH = 297;
      let imgW = pageW;
      let imgH = (canvas.height * imgW) / canvas.width;
      if (imgH > pageH) {
        imgH = pageH;
        imgW = (canvas.width * imgH) / canvas.height;
      }
      const xOff = Math.max(0, (pageW - imgW) / 2);
      pdf.addImage(imgData, 'JPEG', xOff, 0, imgW, imgH);
      const rootRect = clone.getBoundingClientRect();
      if (rootRect.width > 0) {
        const scaleMm = imgW / rootRect.width;
        clone.querySelectorAll('a[href]').forEach(function (aEl) {
          const href = aEl.getAttribute('href') || aEl.href;
          if (!href || href.startsWith('javascript:')) return;
          const absUrl = aEl.href || href;
          const r = aEl.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            pdf.link(
              xOff + (r.left - rootRect.left) * scaleMm,
              (r.top - rootRect.top) * scaleMm,
              r.width * scaleMm,
              r.height * scaleMm,
              { url: absUrl }
            );
          }
        });
      }
      const safeName = (fileName || 'Surat_Tugas_HUMAS.pdf').replace(/[^a-zA-Z0-9._-]+/g, '_');
      pdf.save(safeName.endsWith('.pdf') ? safeName : (safeName + '.pdf'));
      App.toast('PDF Surat Tugas (A4) berhasil disimpan.', 'ok');
    } catch (err) {
      App.toast('Gagal membuat PDF langsung, membuka dialog cetak...', 'warn');
      try { window.print(); } catch (_) {}
    } finally {
      if (offHost && offHost.parentNode) offHost.parentNode.removeChild(offHost);
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origHtml || '📥 Simpan PDF';
      }
    }
  };

  window.Views.printSuratTugasA4 = function (keyId) {
    const a = (Store.data.arsip || []).find(x => x.no_agenda === keyId || x.no_surat === keyId);
    if (!a) return App.toast('Data Surat Tugas tidak ditemukan.', 'warn');
    const html = buildSuratTugasDocHtml_(a);
    const pdfName = 'Surat_Tugas_' + String(a.no_surat || a.no_agenda || 'HUMAS').replace(/[^a-zA-Z0-9._-]+/g, '_') + '.pdf';
    const isStandaloneOrMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    const win = !isStandaloneOrMobile ? window.open('', '_blank', 'width=860,height=1000') : null;
    if (!win) {
      let host = document.getElementById('stInPagePrintHost');
      if (!host) {
        host = document.createElement('div');
        host.id = 'stInPagePrintHost';
        document.body.appendChild(host);
      }
      host.setAttribute('data-lenis-prevent', '');
      host.innerHTML = `
        <style id="stInPagePrintCss">
          #stInPagePrintHost{position:fixed;inset:0;z-index:999999;pointer-events:auto;background:#f1f5f9;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-x pan-y;display:block;}
          .st-ip-bar{position:sticky;top:0;z-index:10;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;background:#0B2945;color:#fff;box-shadow:0 4px 12px rgba(0,0,0,0.2);}
          .st-ip-sheet-wrap{padding:12px;overflow-x:auto;}
          @media print{
            @page{size:A4 portrait;margin:0;}
            body>*:not(#stInPagePrintHost){display:none !important;}
            #stInPagePrintHost{position:static !important;background:#fff !important;overflow:visible !important;}
            .st-ip-bar{display:none !important;}
            .st-ip-sheet-wrap{padding:0 !important;}
            .st-a4-sheet{border:none !important;border-radius:0 !important;padding:16mm 18mm !important;width:210mm !important;min-height:297mm !important;max-width:none !important;margin:0 !important;}
          }
        </style>
        <div class="st-ip-bar">
          <button type="button" class="btn btn-outline btn-sm" style="background:#fff;color:#0B2945;border:none;" onclick="document.getElementById('stInPagePrintHost').remove()">← Kembali</button>
          <span style="font-size:12px;font-weight:700;">Surat Tugas A4</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-outline btn-sm" style="background:#fff;color:#0B2945;border:none;" onclick="window.print()">🖨️ Cetak</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.downloadSuratTugasPdfDirect(this, '${esc(pdfName)}')">📥 Simpan PDF</button>
          </div>
        </div>
        <div class="st-ip-sheet-wrap">${html}</div>
      `;
      if (!isStandaloneOrMobile) setTimeout(function () { window.print(); }, 250);
      return;
    }
    const baseHref = location.origin !== 'null' ? (location.origin + '/') : '';
    win.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">${baseHref ? `<base href="${baseHref}">` : ''}<title>&nbsp;</title><style>@page{size:A4 portrait;margin:0;}html,body{margin:0;padding:0;background:#f1f5f9;-webkit-print-color-adjust:exact;print-color-adjust:exact;}.st-print-bar{position:sticky;top:0;z-index:99;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 16px;background:#0B2945;color:#fff;font-family:Inter,system-ui,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.18);}.st-print-btn{border:none;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;}.st-btn-back{background:#fff;color:#0B2945;}.st-btn-pdf{background:#F5C443;color:#0B2945;}.st-a4-sheet{border:none !important;border-radius:0 !important;padding:16mm 18mm !important;width:210mm !important;min-height:297mm !important;max-width:100% !important;box-sizing:border-box !important;margin:0 auto !important;background:#fff !important;}@media print{.st-print-bar{display:none !important;}html,body{background:#fff !important;}}</style></head><body><div class="st-print-bar"><button type="button" class="st-print-btn st-btn-back" onclick="window.close();setTimeout(function(){if(!window.closed)history.back();},120);">← Kembali</button><span style="font-size:12.5px;font-weight:700;">Pratinjau Cetak A4</span><button type="button" class="st-print-btn st-btn-pdf" onclick="window.print()">🖨️ Cetak / Simpan PDF</button></div>${html}<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script></body></html>`);
    win.document.close();
  };

  window.Views.deleteSuratTugas = function (noAgenda) {
    if (!Store.canDelete() && !(Store.user && Store.user.darurat)) {
      return App.toast('Hanya Admin Darurat / Super Admin yang dapat menghapus Surat Tugas.', 'err');
    }
    if (!confirm('Hapus permanen Surat Tugas ' + noAgenda + '?')) return;
    Store.mutate(function (s) {
      s.arsip = (s.arsip || []).filter(x => x.no_agenda !== noAgenda && x.no_surat !== noAgenda);
    });
    App.rerenderActive();
    App.toast('Surat Tugas ' + noAgenda + ' dihapus.', 'ok');
    API.call('arsip.delete', { no_agenda: noAgenda }).catch(function () {});
  };

  window.Views.openSuratTugasPreview = function (keyId) {
    const a = (Store.data.arsip || []).find(x => x.no_agenda === keyId || x.no_surat === keyId);
    if (!a) return;
    const codeVerif = String(a.no_surat || a.no_agenda || '');
    const pdfName = 'Surat_Tugas_' + codeVerif.replace(/[^a-zA-Z0-9._-]+/g, '_') + '.pdf';
    App.openModal('Surat Tugas Resmi (A4) — ' + codeVerif, buildSuratTugasDocHtml_(a), `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button><button type="button" class="btn btn-outline btn-sm" onclick="Views.printSuratTugasA4('${esc(a.no_agenda || a.no_surat)}')">${icon('printer')} Cetak (A4)</button><button type="button" class="btn btn-gold btn-sm" onclick="Views.downloadSuratTugasPdfDirect(this, '${esc(pdfName)}')">📥 Simpan PDF</button>`, 'modal-lg');
  };

  window.Views.openAddArsipModal = function () {
    const today = new Date().toISOString().slice(0, 10);
    App.openModal('Catat Surat Keluar / Arsip Baru', `
      <form id="frmArsip" onsubmit="Views.saveNewArsip(event)">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nomor Surat Resmi *</label><input class="input" id="arNoSurat" required placeholder="Contoh: 012/HUMAS-IAIHM/XII/2026"/></div>
          <div class="form-group"><label class="form-label">Jenis Surat *</label><select class="select" id="arJenis"><option>Surat Balasan / Persetujuan</option><option>Surat Undangan</option><option>Surat Tugas</option><option>Surat Pengantar / Kerjasama</option><option>SK / Edaran</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Perihal / Judul Surat *</label><input class="input" id="arPerihal" required placeholder="Contoh: Persetujuan Peminjaman Auditorium untuk Seminar"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Tujuan / Penerima *</label><input class="input" id="arPenerima" required placeholder="Contoh: Ketua DEMA / Instansi Mitra"/></div>
          <div class="form-group"><label class="form-label">Organisasi / Unit *</label><input class="input" id="arOrg" required value="Unit Humas & Sarpras"/></div>
        </div>
        <div class="grid grid-3">
          <div class="form-group"><label class="form-label">Kanal Pengiriman</label><select class="select" id="arKanal"><option>WhatsApp</option><option>Portal Kampus</option><option>Email Resmi</option></select></div>
          <div class="form-group"><label class="form-label">Status</label><select class="select" id="arStatus"><option value="Terkirim">Terkirim</option><option value="Diterima">Diterima</option></select></div>
          <div class="form-group"><label class="form-label">Tanggal Terbit</label><input type="date" class="input" id="arTgl" value="${today}"/></div>
        </div>
        <div class="form-group"><label class="form-label">Lampiran File PDF Surat (Opsional)</label><input type="file" id="arFile" accept=".pdf,image/*" class="input" style="padding:6px;"/></div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmArsip').requestSubmit()">Simpan ke E-Arsip</button>`);
  };

  window.Views.saveNewArsip = async function (e) {
    e.preventDefault();
    const seq = String((Store.data.arsip || []).length + 1).padStart(4, '0');
    const fileInput = document.getElementById('arFile');
    const f = fileInput && fileInput.files && fileInput.files[0];
    let b64 = '';
    if (f) {
      b64 = await new Promise(res => {
        const r = new FileReader();
        r.onload = () => res(String(r.result || '').split(',')[1] || '');
        r.readAsDataURL(f);
      });
    }
    const status = document.getElementById('arStatus').value;
    const item = {
      no_agenda: 'ARS-' + seq,
      no_surat: document.getElementById('arNoSurat').value.trim(),
      jenis_surat: document.getElementById('arJenis').value,
      perihal: document.getElementById('arPerihal').value.trim(),
      penerima: document.getElementById('arPenerima').value.trim(),
      organisasi: document.getElementById('arOrg').value.trim(),
      kanal: document.getElementById('arKanal').value,
      status: status,
      tgl_terbit: document.getElementById('arTgl').value || new Date().toISOString().slice(0, 10),
      konfirmasi_hash: status === 'Diterima' ? Math.random().toString(36).slice(2, 10).toUpperCase() : '',
      file_url: ''
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.arsip)) s.arsip = [];
      s.arsip.unshift(item);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Surat keluar disimpan ke E-Arsip!', 'ok');
    API.call('arsip.create', Object.assign({}, item, f ? { fileBase64: b64, fileName: f.name, fileMime: f.type || 'application/pdf' } : {})).then(function (res) {
      if (res && res.success && res.data && res.data.file_url) {
        Store.mutate(function (s) {
          const found = (s.arsip || []).find(x => x.no_agenda === item.no_agenda);
          if (found) found.file_url = res.data.file_url;
        });
        App.rerenderActive();
      }
    }).catch(function (err) { if (err && err.message) App.toast(err.message, 'err'); });
  };

  window.Views.confirmArsip = function (noAgenda) {
    const hash = Math.random().toString(36).slice(2, 10).toUpperCase();
    Store.mutate(function (s) {
      const a = (s.arsip || []).find(x => x.no_agenda === noAgenda);
      if (a) { a.status = 'Diterima'; a.konfirmasi_hash = hash; }
    });
    App.rerenderActive();
    App.toast('Surat ditandai Diterima.', 'ok');
    API.call('arsip.confirm', { no_agenda: noAgenda }).catch(function () {});
  };

  window.Views.deleteArsip = function (noAgenda) {
    if (!Store.canDelete()) return App.toast('Hanya Admin Darurat / Kepala Unit yang dapat menghapus arsip.', 'err');
    if (!confirm('Hapus arsip surat ' + noAgenda + '?')) return;
    Store.mutate(function (s) { s.arsip = (s.arsip || []).filter(x => x.no_agenda !== noAgenda); });
    App.rerenderActive();
    App.toast('Arsip surat dihapus.', 'ok');
    API.call('arsip.delete', { no_agenda: noAgenda }).catch(function () {});
  };

  window.Views.renderArsipRows = function () {
    const el = document.getElementById('arsipListContainer');
    if (!el) return;
    const q = (document.getElementById('arsSearch')?.value || '').toLowerCase();
    const st = document.getElementById('arsStatus')?.value || '';
    const rows = (Store.data.arsip || []).filter(a => {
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
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${a.status !== 'Diterima' ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.confirmArsip('${esc(a.no_agenda)}')">✓ Tandai Diterima</button>` : ''}
            ${a.file_url ? `<a href="${esc(a.file_url)}" target="_blank" rel="noopener" class="btn btn-outline btn-xs" style="text-decoration:none;">📄 File PDF</a>` : ''}
            <button type="button" class="btn btn-navy btn-xs" onclick="Views.previewSuratPDF('${esc(a.no_agenda)}')">${icon('printer')} Pratinjau</button>
            ${Store.canDelete() ? `<button type="button" class="adm-btn-danger" style="padding:3px 8px;font-size:11px;border-radius:6px;" onclick="Views.deleteArsip('${esc(a.no_agenda)}')">${icon('trash')}</button>` : ''}
          </div>
        </div>
      </div>
    `).join('') || '<div class="card" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada arsip surat keluar. Klik <strong>+ Catat Surat Keluar</strong> untuk mulai mengarsipkan surat resmi.</div>';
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
    const tkList = d.tiket || [];
    const arList = d.arsip || [];
    const bkList = d.booking || [];
    const pendingCnt = tkList.filter(t => ['Menunggu', 'Diproses', 'Revisi'].includes(t.status)).length;
    const roomTk = tkList.filter(t => t.jenis_layanan === 'Peminjaman Ruangan' && !['Dibatalkan', 'Ditolak'].includes(t.status));
    const totalResv = bkList.length + roomTk.length;
    const approvedResv = bkList.filter(b => b.status === 'Disetujui').length + roomTk.filter(t => ['Disetujui', 'Selesai'].includes(t.status)).length;

    // Tren 3 bulan terakhir (real-time dari tiket & arsip)
    const nowDt = new Date();
    const months3 = [-2, -1, 0].map(offset => {
      const dt = new Date(nowDt.getFullYear(), nowDt.getMonth() + offset, 1);
      const ym = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
      const label = dt.toLocaleDateString('id-ID', { month: 'long' });
      const masuk = tkList.filter(t => String(t.created_at || t.target_selesai || '').slice(0, 7) === ym).length;
      const keluar = arList.filter(a => String(a.tanggal || a.created_at || '').slice(0, 7) === ym).length;
      return { label, masuk, keluar };
    });
    const maxBar = Math.max(1, ...months3.map(m => Math.max(m.masuk, m.keluar)));

    // Penggunaan fasilitas aktual
    const facMap = {};
    bkList.forEach(b => {
      const k = String(b.fasilitas || 'Lainnya').trim();
      facMap[k] = (facMap[k] || 0) + 1;
    });
    roomTk.forEach(t => {
      const k = String(t.lokasi || '').split('•')[0].trim() || 'Ruangan';
      facMap[k] = (facMap[k] || 0) + 1;
    });
    const facColors = ['#0B2945', '#F5C443', '#15803D', '#2563EB', '#775A00'];
    const facRows = Object.keys(facMap).map((k, idx) => [k, facMap[k], facColors[idx % facColors.length]]).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">LAPORAN OPERASIONAL &amp; ARSIP</div>
            <h1 class="page-title">Ringkasan Layanan &amp; Fasilitas</h1>
            <p class="page-sub">Statistik real-time dari data SIM-HUMAS dengan ekspor Excel (CSV) dan cetak PDF resmi.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('laporan-sim-humas.csv', Store.data.tiket)">${icon('download')} Ekspor Excel</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Ekspor PDF</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Surat / Tiket Masuk</span><div class="stat-val tabular">${tkList.length}</div><small style="color:var(--text-muted);">${tkList.filter(t => ['Disetujui', 'Selesai'].includes(t.status)).length} disetujui/selesai</small></div>
          <div class="card stat-card"><span class="stat-label">E-Arsip &amp; Surat Keluar</span><div class="stat-val tabular">${arList.length}</div><span class="pill pill-ok">↗ Terarsip</span></div>
          <div class="card stat-card"><span class="stat-label">Tindak Lanjut Aktif</span><div class="stat-val tabular">${pendingCnt}</div><span class="pill ${pendingCnt ? 'pill-warn' : 'pill-ok'}">${pendingCnt ? 'Perlu Aksi' : 'Tuntas'}</span></div>
          <div class="card stat-card"><span class="stat-label">Reservasi Fasilitas</span><div class="stat-val tabular">${totalResv}</div><small style="color:var(--text-muted);">${approvedResv} disetujui</small></div>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Tren Bulanan Surat Masuk &amp; Keluar</h2><small style="color:var(--text-muted);">■ Masuk &nbsp; <span style="color:var(--gold);">■</span> Keluar</small></div>
            <div style="display:flex;align-items:flex-end;justify-content:space-around;height:165px;padding-top:24px;">
              ${months3.map(m => {
                const hM = Math.max(8, Math.round((m.masuk / maxBar) * 110));
                const hK = Math.max(8, Math.round((m.keluar / maxBar) * 110));
                return `
                <div style="text-align:center;">
                  <div style="display:flex;align-items:flex-end;gap:8px;justify-content:center;margin-bottom:8px;">
                    <div style="display:flex;flex-direction:column;align-items:center;"><small style="font-size:10px;font-weight:700;margin-bottom:2px;">${m.masuk}</small><div style="width:32px;height:${hM}px;background:#0B2945;border-radius:6px 6px 2px 2px;"></div></div>
                    <div style="display:flex;flex-direction:column;align-items:center;"><small style="font-size:10px;font-weight:700;margin-bottom:2px;">${m.keluar}</small><div style="width:32px;height:${hK}px;background:#F5C443;border-radius:6px 6px 2px 2px;"></div></div>
                  </div>
                  <small style="color:var(--text-muted);font-weight:600;">${esc(m.label)}</small>
                </div>`;
              }).join('')}
            </div>
          </div>

          <div class="card">
            <h2 class="sec-title mb-16">Penggunaan Fasilitas (Aktual)</h2>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
              ${facRows.length ? facRows.map(f => `
                <div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg-subtle);padding:9px 12px;border-radius:8px;">
                  <span><span style="color:${f[2]};">●</span> ${esc(f[0])}</span>
                  <strong class="tabular">${f[1]} reservasi</strong>
                </div>
              `).join('') : '<small style="color:var(--text-muted);">Belum ada data pemakaian ruangan.</small>'}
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
  let _adminTab = (function () { try { return sessionStorage.getItem('simhumas:tab:admin') || 'users'; } catch (e) { return 'users'; } })();
  let _migReport = null;
  let _usrF = { q: '', role: '', page: 1 };
  const USR_PAGE_SIZE = 10;
  function usrRoleRank(r) {
    const map = {
      'Super Admin': 0, 'Pimpinan': 1, 'Pimpinan Kampus': 1, 'Kepala Unit': 2,
      'Koordinator Media': 3,
      'Staf Media': 4, 'Staf Humas': 4, 'Staf Sarpras': 4, 'Teknisi': 4,
      'Dosen & Tendik': 5, 'Mahasiswa': 6, 'Eksternal': 7
    };
    return Object.prototype.hasOwnProperty.call(map, r) ? map[r] : 8;
  }

  function getUsrDirectoryData() {
    const d = Store.data;
    const uniqueUsers = (function () {
      const map = {};
      (d.users || []).forEach(function (u) {
        const key = String(u.email || u.id || '').toLowerCase().trim();
        if (!key) return;
        map[key] = u;
      });
      return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
        const ra = usrRoleRank(a.peran), rb = usrRoleRank(b.peran);
        if (ra !== rb) return ra - rb;
        return String(a.nama || '').localeCompare(String(b.nama || ''), 'id', { sensitivity: 'base' });
      });
    })();
    const usrFiltered = uniqueUsers.filter(function (u) {
      if (_usrF.role && u.peran !== _usrF.role) return false;
      if (_usrF.q) {
        const hay = ((u.nama || '') + ' ' + (u.nim_nip || u.id || '') + ' ' + (u.email || '') + ' ' + (u.hp || '') + ' ' + (u.unit || '') + ' ' + (u.peran || '')).toLowerCase();
        if (hay.indexOf(_usrF.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    const usrTotalPages = Math.max(1, Math.ceil(usrFiltered.length / USR_PAGE_SIZE));
    if (_usrF.page > usrTotalPages) _usrF.page = usrTotalPages;
    if (_usrF.page < 1) _usrF.page = 1;
    const usrPageList = usrFiltered.slice((_usrF.page - 1) * USR_PAGE_SIZE, _usrF.page * USR_PAGE_SIZE);
    const usrPageNums = (function () {
      const out = [];
      const cur = _usrF.page, tot = usrTotalPages;
      for (let p = 1; p <= tot; p++) {
        if (p === 1 || p === tot || Math.abs(p - cur) <= 2) out.push(p);
        else if (out[out.length - 1] !== '...') out.push('...');
      }
      return out;
    })();
    return { uniqueUsers, usrFiltered, usrTotalPages, usrPageList, usrPageNums };
  }

  function renderUsrDirectoryBodyHtml(ud) {
    const { usrFiltered, usrTotalPages, usrPageList, usrPageNums } = ud || getUsrDirectoryData();
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>NAMA, NIM/NIP &amp; EMAIL</th>
              <th>NO. WA</th>
              <th>STATUS</th>
              <th>PERAN</th>
              <th>UNIT / PRODI</th>
              <th>IDENTITAS &amp; AKSES</th>
              <th>AKSI</th>
            </tr>
          </thead>
          <tbody>
            ${usrPageList.map(u => {
              const isAktif = u.status_aktif !== false && String(u.status_aktif) !== 'false';
              const handle = u.nim_nip || u.id || '-';
              const aksesLabel = u.peran === 'Super Admin' ? 'Super Admin (Penuh)' : (u.izinkan_hapus ? 'Admin + Hapus Akun' : 'Akses Standar');
              return `
              <tr data-user-row data-role="${esc(u.peran || '')}" data-search="${esc(((u.nama || '') + ' ' + handle + ' ' + (u.email || '') + ' ' + (u.hp || '') + ' ' + (u.unit || '') + ' ' + (u.peran || '')).toLowerCase())}">
                <td>
                  <div><strong>${esc(u.nama)}</strong><span class="adm-handle-pill">@${esc(handle)}</span></div>
                  <small style="display:block;color:var(--text-muted);margin-top:2px;">${esc(u.email)}</small>
                </td>
                <td class="tabular">${esc(u.hp || '-')}</td>
                <td><span class="pill ${isAktif ? 'pill-green' : 'pill-warn'}">${isAktif ? 'Aktif' : (u.peran === 'Dosen & Tendik' ? 'Menunggu Verifikasi' : 'Nonaktif')}</span></td>
                <td>${esc(u.peran)}</td>
                <td>${esc(u.unit || '-')}</td>
                <td>
                  <div style="font-size:12.5px;">${esc(u.keanggotaan || 'Civitas Aktif')}</div>
                  <span class="adm-sub-badge">${esc(aksesLabel)}</span>
                </td>
                <td>
                  <div class="adm-act-col">
                    ${!isAktif ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.verifyUserAccount('${esc(u.id)}')">✓ Verifikasi</button>` : ''}
                    <button type="button" class="btn btn-outline btn-xs" onclick="Views.openEditUserModal('${esc(u.id)}')">Detail / Edit</button>
                    <button type="button" class="adm-btn-danger" onclick="Views.deleteUser('${esc(u.id)}')">${icon('trash')} Hapus</button>
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      ${!usrPageList.length ? '<div style="text-align:center;padding:24px;color:var(--text-muted);">Tidak ada pengguna yang cocok.</div>' : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <small style="color:var(--text-muted);">Menampilkan ${usrFiltered.length ? ((_usrF.page - 1) * USR_PAGE_SIZE + 1) : 0}–${Math.min(_usrF.page * USR_PAGE_SIZE, usrFiltered.length)} dari ${usrFiltered.length} pengguna</small>
        ${usrTotalPages > 1 ? `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-outline btn-xs" ${_usrF.page <= 1 ? 'disabled' : ''} onclick="Views.setUserPage(${_usrF.page - 1})">‹</button>
          ${usrPageNums.map(p => p === '...'
            ? '<span style="color:var(--text-muted);padding:0 4px;">…</span>'
            : `<button type="button" class="btn ${p === _usrF.page ? 'btn-navy' : 'btn-outline'} btn-xs" onclick="Views.setUserPage(${p})">${p}</button>`).join('')}
          <button type="button" class="btn btn-outline btn-xs" ${_usrF.page >= usrTotalPages ? 'disabled' : ''} onclick="Views.setUserPage(${_usrF.page + 1})">›</button>
        </div>` : ''}
      </div>
    `;
  }

  window.Views.admin = function () {
    const d = Store.data;
    const ud = getUsrDirectoryData();
    const { uniqueUsers, usrFiltered } = ud;
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SUPER ADMIN • KEAMANAN &amp; ARSITEKTUR GAS</div>
            <h1 class="page-title">Pengaturan Sistem, Rahasia &amp; Migrasi</h1>
            <p class="page-sub">Kelola 9 peran RBAC, rahasia Script Properties tersamar (R1–R13), migrasi database antar-spreadsheet, dan audit log.</p>
          </div>
          <div class="page-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
            ${(Store.role === 'Super Admin' || !!(Store.user && Store.user.darurat)) ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.runManualBackup()">💾 Backup Spreadsheet</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.resetDemo()">${icon('refresh')} Reset Data Simulasi</button>
          </div>
        </div>

        <div class="tab-bar mb-24">
          <button type="button" class="tab-btn ${_adminTab === 'users' ? 'active' : ''}" onclick="Views.setAdminTab('users')">${icon('users')} Pengguna &amp; RBAC (9 Peran)</button>
          <button type="button" class="tab-btn ${_adminTab === 'masukan' ? 'active' : ''}" onclick="Views.setAdminTab('masukan')">${icon('mail')} Masukan Layanan (${(d.masukan || []).length})</button>
          <button type="button" class="tab-btn ${_adminTab === 'secrets' ? 'active' : ''}" onclick="Views.setAdminTab('secrets')">${icon('lock')} Rahasia Script Properties</button>
          <button type="button" class="tab-btn ${_adminTab === 'migrasi' ? 'active' : ''}" onclick="Views.setAdminTab('migrasi')">${icon('database')} Migrasi Database</button>
          <button type="button" class="tab-btn ${_adminTab === 'logs' ? 'active' : ''}" onclick="Views.setAdminTab('logs')">${icon('shield-check')} Log Aktivitas &amp; Performa</button>
          <button type="button" class="tab-btn ${_adminTab === 'aset_master' ? 'active' : ''}" onclick="Views.setAdminTab('aset_master')">🏷️ Master Kode Aset &amp; Ruang</button>
          ${(Store.role === 'Super Admin' || !!(Store.user && Store.user.darurat)) ? `<button type="button" class="tab-btn ${_adminTab === 'vam_nota' ? 'active' : ''}" onclick="Views.setAdminTab('vam_nota')">🧾 Nota VAM Entertainment</button>` : ''}
        </div>

        ${_adminTab === 'users' ? (() => {
          const desainAktif = String(d.settings?.LAYANAN_DESAIN_AKTIF || 'true') !== 'false';
          const pimpinanFull = String(d.settings?.PIMPINAN_FULL_ACCESS || 'false') === 'true';
          const isSuper = Store.role === 'Super Admin' || !!(Store.user && Store.user.darurat);
          return `
          <div class="card mb-20" style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 20px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15px;">Layanan Opsional: Permintaan Desain</strong>
                <span class="pill ${desainAktif ? 'pill-green' : 'pill-rose'}">${desainAktif ? 'Aktif di Portal' : 'Dinonaktifkan'}</span>
              </div>
              <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">Aktifkan atau sembunyikan layanan <b>Permintaan Desain</b> di halaman Servicedesk dan form Ajukan Layanan.</div>
            </div>
            <label class="adm-switch" title="Aktifkan/nonaktifkan Permintaan Desain">
              <input type="checkbox" ${desainAktif ? 'checked' : ''} onchange="Views.toggleDesainService(this.checked)"/>
              <span class="adm-switch-slider"></span>
            </label>
          </div>

          ${isSuper ? (() => {
            const iconMode = window.SimMoments ? window.SimMoments.getIconMode() : 'normal';
            const previewUrl = window.SimMoments ? window.SimMoments.getActiveIconUrl(192) : 'assets/app-icon-192.png';
            const modeLabel = iconMode === 'custom' ? 'Logo Kustom (Upload Admin)' : 'Logo Normal (Standar)';
            const modeBadgeCls = iconMode === 'custom' ? 'pill-green' : 'pill-blue';
            return `
          <div class="card mb-20" style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 20px;border-left:4px solid var(--navy);">
            <div style="display:flex;align-items:center;gap:14px;flex:1;min-width:260px;">
              <div style="width:60px;height:60px;border-radius:14px;background:#0A0C10;border:1px solid rgba(15,23,42,.18);overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.12);">
                <img src="${esc(previewUrl)}" alt="Preview Logo Aplikasi" style="width:100%;height:100%;object-fit:cover;display:block;"/>
              </div>
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:15px;">Logo &amp; Ikon Aplikasi (Khusus Admin Darurat)</strong>
                  <span class="pill ${modeBadgeCls}">${esc(modeLabel)}</span>
                </div>
                <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">Upload logo kustom untuk ikon aplikasi (favicon, tab browser, layar utama HP) sesuka Anda, atau kembalikan ke <b>Logo Normal</b> kapan saja.</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <input type="file" id="inpCustomAppIcon" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="display:none;" onchange="Views.handleCustomAppIconUpload(this)"/>
              <button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('inpCustomAppIcon')?.click()">${icon('upload')} Upload Logo Baru</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="Views.setCustomAppIconMode('normal')">Kembalikan Logo Normal</button>
            </div>
          </div>`;
          })() : ''}

          ${isSuper ? `
          <div class="card mb-20" style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 20px;border-left:4px solid var(--gold);">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15px;">Hak Akses Peran "Pimpinan" (Khusus Admin Darurat)</strong>
                <span class="pill ${pimpinanFull ? 'pill-green' : 'pill-warn'}">${pimpinanFull ? 'Akses Penuh (Setara Kepala Unit)' : 'Mode Baca-Saja (Read-Only)'}</span>
              </div>
              <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">Secara default, peran <b>Pimpinan</b> dapat melihat seluruh modul tanpa bisa mengubah data. Aktifkan sakelar ini jika ingin memberikan hak penuh setara <b>Kepala Unit</b>.</div>
            </div>
            <label class="adm-switch" title="Aktifkan/nonaktifkan akses penuh Kepala Unit untuk peran Pimpinan">
              <input type="checkbox" ${pimpinanFull ? 'checked' : ''} onchange="Views.togglePimpinanAccess(this.checked)"/>
              <span class="adm-switch-slider"></span>
            </label>
          </div>
          ` : ''}

          ${isSuper ? (() => {
            let waT = {};
            try { waT = JSON.parse((d.settings && d.settings.WA_FEATURE_TOGGLES_JSON) || '{}') || {}; } catch (_) { waT = {}; }
            const masterOn = waT.master !== false;
            const waItems = [
              { k: 'tiket', label: 'Tiket Layanan & Status', desc: 'Peminjaman, kerusakan, berita & update status' },
              { k: 'kendaraan', label: 'Jadwal & Servis Kendaraan', desc: 'Booking driver & laporan kendala mobil' },
              { k: 'media_tugas', label: 'Tugas & Kolaborasi Media', desc: 'Penugasan PIC, kolaborasi & rekomendasi' },
              { k: 'media_review', label: 'Siap Review & Revisi Media', desc: 'Notif siap review, revisi & pengingat Koor' },
              { k: 'kebersihan_audit', label: 'Audit & Pengingat Kebersihan', desc: 'Komplain/audit zona & pengingat sesi CS' },
              { k: 'kebersihan_alat', label: 'Pengajuan Alat Kebersihan', desc: 'Notif pengajuan sapu/pel ke Staf Sarpras' },
              { k: 'aset_ac', label: 'Perawatan AC & Aset', desc: 'Pengingat cuci AC & laporan aset' },
              { k: 'lainnya', label: 'Notifikasi Sistem Lainnya', desc: 'Reset sandi & pemberitahuan umum' }
            ];
            return `
          <div class="card mb-20" style="padding:16px 20px;border-left:4px solid ${masterOn ? '#15803D' : '#DC2626'};">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px;">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:15px;">📲 Kontrol WA Otomatis (Khusus Admin Darurat)</strong>
                  <span class="pill ${masterOn ? 'pill-green' : 'pill-rose'}">${masterOn ? 'Master WA: AKTIF' : 'Mode Uji Coba (Semua WA OFF)'}</span>
                </div>
                <div style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">Matikan fungsi WA tertentu (atau matikan Master WA) saat uji coba fitur agar pesan tidak langsung terkirim ke staf/petugas.</div>
              </div>
              <label class="adm-switch" title="Master ON/OFF semua WA otomatis">
                <input type="checkbox" ${masterOn ? 'checked' : ''} onchange="Views.toggleWaFeature('master', this.checked)"/>
                <span class="adm-switch-slider"></span>
              </label>
            </div>
            <div class="grid grid-2" style="gap:8px;${masterOn ? '' : 'opacity:0.55;pointer-events:none;'}">
              ${waItems.map(it => {
                const isOn = waT[it.k] !== false;
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;border:1px solid var(--border-light);border-radius:10px;background:var(--bg-subtle);">
                    <div style="min-width:0;">
                      <strong style="font-size:12.5px;display:block;">${esc(it.label)}</strong>
                      <small style="color:var(--text-muted);font-size:11px;">${esc(it.desc)}</small>
                    </div>
                    <label class="adm-switch" style="flex-shrink:0;">
                      <input type="checkbox" ${isOn ? 'checked' : ''} onchange="Views.toggleWaFeature('${it.k}', this.checked)"/>
                      <span class="adm-switch-slider"></span>
                    </label>
                  </div>
                `;
              }).join('')}
            </div>
          </div>`;
          })() : ''}

          <div class="card">
            <div class="sec-head">
              <div>
                <h2 class="sec-title">Direktori Akun Pengguna (<span id="usrCountLabel">${usrFiltered.length}</span>)</h2>
                <div style="font-size:12.5px;color:var(--text-muted);">Kelola akun civitas, peran RBAC, reset PIN/sandi, dan hak akses admin.</div>
              </div>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddUserModal()">${icon('plus')} Tambah Pengguna</button>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
              <input type="search" id="usrSearch" class="input" style="flex:1;min-width:220px;" placeholder="Cari nama, NIM/NIP, email, no. WA, atau unit/prodi..." value="${esc(_usrF.q)}" oninput="Views.filterUserDirectory()"/>
              <select id="usrRoleFilter" class="select" style="min-width:190px;" onchange="Views.filterUserDirectory()">
                <option value="">Semua Peran (${uniqueUsers.length})</option>
                ${Array.from(new Set(uniqueUsers.map(u => u.peran).filter(Boolean))).sort((a, b) => usrRoleRank(a) - usrRoleRank(b) || a.localeCompare(b)).map(r => {
                  const cnt = uniqueUsers.filter(u => u.peran === r).length;
                  return `<option value="${esc(r)}" ${_usrF.role === r ? 'selected' : ''}>${esc(r)} (${cnt})</option>`;
                }).join('')}
              </select>
            </div>
            <div id="usrDirectoryBody">${renderUsrDirectoryBodyHtml(ud)}</div>
          </div>`;
        })() : _adminTab === 'masukan' ? (() => {
          const list = (d.masukan || []).slice().reverse();
          return `
          <div class="card">
            <div class="sec-head">
              <div>
                <h2 class="sec-title">Masukan &amp; Aspirasi Layanan (${list.length})</h2>
                <div style="font-size:12.5px;color:var(--text-muted);">Semua kritik, saran, dan evaluasi dari pengguna portal publik masuk di sini.</div>
              </div>
            </div>
            ${list.length ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>TANGGAL</th>
                      <th>PENGIRIM &amp; UNIT</th>
                      <th>KATEGORI</th>
                      <th>RATING</th>
                      <th>PESAN / MASUKAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${list.map(m => `
                      <tr>
                        <td class="tabular" style="white-space:nowrap;">${esc(String(m.created_at || '-').slice(0, 16).replace('T', ' '))}</td>
                        <td>
                          <strong>${esc(m.nama || 'Anonim')}</strong>
                          <small style="display:block;color:var(--text-muted);">${esc(m.unit || '-')}${m.email ? ' • ' + esc(m.email) : ''}</small>
                        </td>
                        <td><span class="pill pill-info">${esc(m.kategori || 'Umum')}</span></td>
                        <td class="tabular" style="white-space:nowrap;">${'★'.repeat(Math.max(1, Math.min(5, Number(m.rating || 5))))} <small style="color:var(--text-muted);">(${esc(m.rating || 5)}/5)</small></td>
                        <td style="max-width:420px;white-space:pre-wrap;line-height:1.5;">${esc(m.pesan || '')}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : `<div style="text-align:center;padding:36px 16px;color:var(--text-muted);">Belum ada masukan layanan yang masuk.</div>`}
          </div>`;
        })() : _adminTab === 'secrets' ? `
          <div class="card">
            <h2 class="sec-title mb-16">Brankas Rahasia — Wajib Script Properties (Aturan R1–R13)</h2>
            <p class="page-sub mb-16">Nilai rahasia Kelas A tidak pernah disimpan di Git, Google Sheets, atau dikirim mentah ke browser. Kosongkan input untuk mempertahankan nilai lama, atau ketik <code>__HAPUS__</code> untuk menghapus.</p>
            <form onsubmit="Views.saveSecrets(event)">
              <div class="grid grid-2">
                ${['FONNTE_TOKEN', 'WA_ADMIN_PRIBADI', 'GOOGLE_CLIENT_ID', 'WEBHOOK_SECRET', 'AI_API_KEY', 'YOUTUBE_API_KEY', 'META_GRAPH_TOKEN'].map(k => {
                  const s = (d.secretsMeta || []).find(x => x.key === k) || { key: k, ada: false, tersamar: '' };
                  const ph = k === 'WA_ADMIN_PRIBADI' ? 'Nomor WA pribadi Anda (mis. 0812xxx) untuk notif surat masuk...' : 'Masukkan nilai baru atau biarkan kosong...';
                  return `
                  <div class="form-group">
                    <label class="form-label">${esc(s.key)} ${s.ada ? `<span class="pill pill-ok" style="margin-left:6px;">Tersimpan: ${esc(s.tersamar)}</span>` : '<span class="pill pill-muted" style="margin-left:6px;">Belum diisi</span>'}</label>
                    <input type="${k === 'WA_ADMIN_PRIBADI' ? 'text' : 'password'}" class="input" data-secret-key="${esc(s.key)}" placeholder="${ph}" autocomplete="new-password" />
                  </div>
                `;
                }).join('')}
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
        ` : _adminTab === 'logs' ? (() => {
            if (API.isLive && !window.__admLogsLoaded) {
              window.__admLogsLoaded = true;
              setTimeout(function () { Views.refreshAdminLogs(true); }, 30);
            }
            const fmtLogTime = function (ts) {
              const s = String(ts || '');
              if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
                const dt = new Date(s);
                if (!isNaN(dt.getTime())) return dt.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' WIB';
              }
              return s || '-';
            };
            const fmtLogDetail = function (l) {
              if (l.detail) return l.detail;
              const parts = [];
              if (l.target_id) parts.push('Target: ' + l.target_id);
              if (l.detail_json) {
                try {
                  const obj = typeof l.detail_json === 'string' ? JSON.parse(l.detail_json) : l.detail_json;
                  if (obj && typeof obj === 'object') {
                    Object.keys(obj).forEach(k => { if (obj[k] !== '' && obj[k] !== undefined) parts.push(k + ': ' + obj[k]); });
                  }
                } catch (e) { parts.push(String(l.detail_json)); }
              }
              return parts.join(' • ') || '-';
            };
            const logRows = (d.logs || []).slice(0, 60);
            return `
          <div class="grid grid-3 mb-16">
            <div class="card stat-card"><span class="stat-label">Mode Koneksi</span><div style="font-weight:800;font-size:18px;">${API.isLive ? 'GAS REST API Live' : 'Mode Simulasi Lokal'}</div><small style="color:var(--text-muted);">Ubah GAS_URL di js/config.js</small></div>
            <div class="card stat-card"><span class="stat-label">Latensi Terakhir</span><div class="stat-val tabular" style="font-size:24px;">${API.Perf.lastTotalMs} ms</div><small style="color:var(--text-muted);">Server GAS: ${API.Perf.lastServerMs} ms</small></div>
            <div class="card stat-card"><span class="stat-label">Cache SWR &amp; Deduplikasi</span><div style="font-weight:800;font-size:18px;color:var(--ok-text);">Aktif (Scale Turbo)</div><small style="color:var(--text-muted);">CacheX Chunking + Anti-CORS</small></div>
          </div>
          <div class="card">
            <div class="sec-head" style="margin-bottom:14px;">
              <div>
                <h2 class="sec-title">Riwayat Audit Aktivitas (Real-Time Server)</h2>
                <small style="color:var(--text-muted);">Menampilkan ${logRows.length} aktivitas terbaru dari Google Sheets Log Audit.</small>
              </div>
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.refreshAdminLogs(false)">${icon('refresh')} Muat Ulang Log</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Waktu</th><th>Pengguna</th><th>Peran</th><th>Aksi</th><th>Modul</th><th>Detail</th></tr></thead>
                <tbody>
                  ${logRows.length ? logRows.map(l => `<tr><td class="tabular">${esc(fmtLogTime(l.timestamp))}</td><td>${esc(l.email || '-')}</td><td>${esc(l.peran || '-')}</td><td><span class="pill pill-info">${esc(l.aksi || '-')}</span></td><td>${esc(l.modul || '-')}</td><td>${esc(fmtLogDetail(l))}</td></tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">Belum ada riwayat aktivitas.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>`;
          })() : _adminTab === 'aset_master' ? (() => {
            const cats = (Views.getAssetCategories && Views.getAssetCategories()) || [];
            const rooms = Store.sortRoomList((d.fasilitas || []).filter(f => String(f.jenis || '').toLowerCase() === 'ruangan'));
            const qrLocked = Views.isAsetQrLocked ? Views.isAsetQrLocked() : false;
            return `
            <div class="card mb-20">
              <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
                <div style="min-width:0;flex:1 1 220px;">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                    <h2 class="sec-title" style="overflow-wrap:anywhere;margin:0;">🏷️ Master Format Kode Aset: <code style="word-break:break-all;font-size:12px;">IAIHM/INV/[KODE_RUANG]/[KAT]/[URUT]</code></h2>
                    <span class="pill ${qrLocked ? 'pill-ok' : 'pill-warn'}" style="font-size:11px;">${qrLocked ? '🔒 Mode QR Terkunci' : '🔓 Mode Validasi Awal'}</span>
                  </div>
                  <small style="color:var(--text-muted);">${qrLocked ? 'QR sudah dikunci permanen: pindah ruang mencatat histori perpindahan tanpa mengubah kode.' : 'Mode Validasi Awal aktif: edit ruang/kategori otomatis menyesuaikan kode &amp; hapus aset otomatis merapatkan nomor urut (Opsi A per ruang).'}</small>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${!qrLocked ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.bulkRegenerateAssetCodes()">${icon('refresh')} Ganti &amp; Rapikan Semua Kode</button>` : ''}
                  <button type="button" class="btn ${qrLocked ? 'btn-outline' : 'btn-navy'} btn-sm" onclick="Views.toggleAsetQrLock(${!qrLocked})">${qrLocked ? '🔓 Buka Kunci Validasi' : '🔒 Kunci Kode &amp; QR'}</button>
                </div>
              </div>
              <form onsubmit="Views.addAssetCategoryMaster(event)" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px;padding:10px 12px;background:var(--bg-subtle);border-radius:10px;">
                <input class="input" id="admCatNama" required placeholder="Tambah Kategori Baru (mis: Perlengkapan Lab)" oninput="var c=document.getElementById('admCatKode');if(c&&Views.autoGenerateCatCode)c.value=Views.autoGenerateCatCode(this.value);" style="flex:1.5;min-width:200px;height:36px;"/>
                <input class="input" id="admCatKode" required placeholder="Kode (otomatis)" maxlength="5" style="width:110px;height:36px;text-transform:uppercase;"/>
                <button type="submit" class="btn btn-navy btn-sm">+ Tambah Kategori</button>
              </form>
              <div class="grid grid-3" style="gap:8px;">
                ${cats.map((c, idx) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--border-light);border-radius:8px;background:var(--bg-surface);">
                    <div><strong style="font-size:13px;">${esc(c.nama)}</strong> <span class="pill pill-info" style="font-size:10.5px;margin-left:4px;">${esc(c.kode)}</span></div>
                    ${cats.length > 1 ? `<button type="button" class="adm-btn-danger" style="padding:2px 6px;font-size:10px;" onclick="Views.deleteAssetCategoryMaster(${idx})">×</button>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
            <div class="card">
              <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
                <div>
                  <h2 class="sec-title">🏢 Master Kode Singkatan Ruangan (${rooms.length} Ruang)</h2>
                  <small style="color:var(--text-muted);">Singkatan ruangan di-generate otomatis dan dapat disesuaikan di sini.</small>
                </div>
                <button type="button" class="btn btn-gold btn-sm" onclick="Views.saveRoomCodesMaster()">Simpan Semua Kode Ruang</button>
              </div>
              <div data-lenis-prevent style="max-height:360px;overflow-y:auto;">
                <div class="grid grid-3" style="gap:8px;">
                  ${rooms.map(r => {
                    const rc = r.kode_ruang || (Views.autoGenerateRoomCode ? Views.autoGenerateRoomCode(r.nama) : 'RM');
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border-light);border-radius:8px;background:var(--bg-subtle);">
                        <small style="font-weight:700;min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.nama)}</small>
                        <input class="input" data-room-code-id="${esc(r.id)}" value="${esc(rc)}" maxlength="8" style="width:82px;height:30px;padding:0 6px;font-size:12px;font-weight:700;text-transform:uppercase;text-align:center;"/>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
            `;
          })() : (() => {
            return renderVamNotaAdminTab();
          })()}
      </div>
    `;
  };

  window.Views.addAssetCategoryMaster = function (e) {
    e.preventDefault();
    const nama = document.getElementById('admCatNama').value.trim();
    const kode = document.getElementById('admCatKode').value.trim().toUpperCase() || Views.autoGenerateCatCode(nama);
    if (!nama) return;
    const cats = Views.getAssetCategories();
    if (cats.some(c => c.nama.toLowerCase() === nama.toLowerCase())) return App.toast('Kategori sudah ada.', 'warn');
    cats.push({ nama: nama, kode: kode });
    const json = JSON.stringify(cats);
    Store.mutate(s => { if (!s.settings) s.settings = {}; s.settings.ASET_CATEGORIES_JSON = json; });
    App.rerenderActive();
    App.toast('Kategori "' + nama + '" (' + kode + ') ditambahkan.', 'ok');
    if (API.isLive && Store.token) API.call('admin.savePublicSettings', { ASET_CATEGORIES_JSON: json }).catch(function () {});
  };
  window.Views.deleteAssetCategoryMaster = function (idx) {
    const cats = Views.getAssetCategories();
    if (cats.length <= 1) return;
    cats.splice(idx, 1);
    const json = JSON.stringify(cats);
    Store.mutate(s => { if (!s.settings) s.settings = {}; s.settings.ASET_CATEGORIES_JSON = json; });
    App.rerenderActive();
    App.toast('Kategori dihapus.', 'ok');
    if (API.isLive && Store.token) API.call('admin.savePublicSettings', { ASET_CATEGORIES_JSON: json }).catch(function () {});
  };
  window.Views.saveRoomCodesMaster = function () {
    const updates = [];
    document.querySelectorAll('[data-room-code-id]').forEach(inp => {
      const id = inp.getAttribute('data-room-code-id');
      const code = inp.value.trim().toUpperCase();
      if (id && code) updates.push({ id: id, kode_ruang: code });
    });
    Store.mutate(s => {
      updates.forEach(u => {
        const r = (s.fasilitas || []).find(f => f.id === u.id);
        if (r) r.kode_ruang = u.kode_ruang;
      });
    });
    App.toast('Kode singkatan ' + updates.length + ' ruangan disimpan!', 'ok');
    if (API.isLive && Store.token && updates.length) {
      API.call('aset.bulkRegenerateCodes', { mappings: [], room_codes: updates }).catch(function () {});
    }
  };
  window.Views.refreshAdminLogs = async function (silent) {
    if (!API.isLive) return;
    try {
      const res = await API.call('admin.logs', {}, { silent: Boolean(silent) });
      if (res && res.success && Array.isArray(res.data)) {
        Store.mutate(function (s) { s.logs = res.data; });
        App.rerenderActive();
        if (!silent) App.toast('Log aktivitas terbaru berhasil dimuat (' + res.data.length + ' entri).', 'ok');
      }
    } catch (err) {
      if (!silent) App.toast((err && err.message) || 'Gagal memuat log aktivitas.', 'err');
    }
  };

  window.Views.verifyUserAccount = async function (uid) {
    const u = (Store.data.users || []).find(function (x) { return x.id === uid; });
    if (!u) return;
    if (!confirm('Verifikasi dan aktifkan akun ' + u.nama + ' (' + u.peran + ')?')) return;
    Store.mutate(function (s) {
      const target = (s.users || []).find(function (x) { return x.id === uid; });
      if (target) { target.status_aktif = true; target.keanggotaan = 'Civitas Aktif'; }
    });
    App.rerenderActive();
    App.toast('Akun ' + u.nama + ' berhasil diverifikasi dan diaktifkan!', 'ok');
    if (API.isLive) {
      API.call('admin.saveUser', Object.assign({}, u, { status_aktif: true, keanggotaan: 'Civitas Aktif' })).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.setAdminTab = function (t) {
    _adminTab = t;
    try { sessionStorage.setItem('simhumas:tab:admin', String(t || 'users')); } catch (e) {}
    App.rerenderActive();
    if (t === 'vam_nota' && API.isLive && API.revalidateIfStale) {
      API.revalidateIfStale(true).catch(function () {});
    }
    if (t === 'secrets' && API.isLive) {
      API.call('admin.secrets', {}).then(function (res) {
        if (res && res.success && Array.isArray(res.data)) {
          Store.mutate(function (s) { s.secretsMeta = res.data; });
        }
      }).catch(function () {});
    }
  };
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
  window.Views.simulateSpecificUser = function (email) {
    const em = String(email || '').toLowerCase().trim();
    const u = (Store.data.users || []).find(x => String(x.email || '').toLowerCase().trim() === em);
    if (!u) { App.toast('Akun tidak ditemukan.', 'err'); return; }
    Store.setSession({
      token: Store.token || 'demo-sim-' + Date.now(),
      user: {
        id: u.id,
        email: u.email,
        nim_nip: u.nim_nip || '',
        nama: u.nama,
        role: u.peran || u.role || 'Mahasiswa',
        unit: u.unit || '',
        hp: u.hp || '',
        ttl: u.ttl || '',
        keanggotaan: u.keanggotaan || '',
        alamat: u.alamat || '',
        jabatan: u.jabatan || '',
        foto_profil: u.foto_profil || u.avatar_url || '',
        profil_lengkap: true
      }
    });
    App.toast('Simulasi aktif sebagai: ' + u.nama + ' (' + (u.peran || u.role) + ')', 'ok');
    App.go(Store.getHomeRoute());
  };

  window.Views.openAddUserModal = function () {
    App.openModal('Tambah Pengguna SIM-HUMAS', `
      <form id="frmUser" onsubmit="Views.saveNewUser(event)">
        <div class="form-group"><label class="form-label">Nama Lengkap *</label><input class="input" id="usNama" required/></div>
        <div class="form-group" id="usUsernameGroup">
          <label class="form-label" id="usUsernameLabel">Username Login (Opsional)</label>
          <input class="input" id="usUsername" placeholder="Contoh: nury / driver1 (huruf kecil tanpa spasi)"/>
          <div style="font-size:11.5px;color:var(--slate-500);margin-top:4px;" id="usUsernameHint">Digunakan untuk login bersama Password / PIN 6 digit (tanpa wajib email).</div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label" id="usEmailLabel">Email Kampus (Opsional)</label><input type="email" class="input" id="usEmail" placeholder="Opsional (boleh dikosongkan)"/></div>
          <div class="form-group"><label class="form-label">NIM / NIP</label><input class="input" id="usNim"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label" id="usHpLabel">No. WA</label><input class="input" id="usHp" placeholder="08xxxxxxxxxx"/></div>
          <div class="form-group"><label class="form-label">Unit / Prodi</label><input class="input" id="usUnit" value="Unit Humas"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Peran (RBAC)</label><select class="select" id="usRole" onchange="Views.onAddUserRoleChange(this.value)">${Store.ROLES_LIST.map(r => `<option>${r}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">PIN Awal (6 Digit)</label><input class="input" id="usPin" value="123456" maxlength="6"/></div>
        </div>
        <div class="form-group" id="usPasswordGroup">
          <label class="form-label">Password Awal <small style="font-weight:400;color:var(--text-muted);">(Minimal 4 karakter, opsional)</small></label>
          <input type="text" class="input" id="usPassword" placeholder="Kosongkan jika cukup pakai PIN 6 digit"/>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmUser').requestSubmit()">Simpan Pengguna</button>`);
    Views.onAddUserRoleChange(document.getElementById('usRole')?.value || '');
  };
  window.Views.onAddUserRoleChange = function (role) {
    const isPimpinan = role === 'Pimpinan' || role === 'Pimpinan Kampus';
    const isDriver = role === 'Driver';
    const isCredRole = isPimpinan || isDriver;
    const userGroup = document.getElementById('usUsernameGroup');
    const userLbl = document.getElementById('usUsernameLabel');
    const userInp = document.getElementById('usUsername');
    const passGroup = document.getElementById('usPasswordGroup');
    const emailInp = document.getElementById('usEmail');
    const emailLbl = document.getElementById('usEmailLabel');
    const hpLbl = document.getElementById('usHpLabel');
    const unitInp = document.getElementById('usUnit');
    if (userGroup) userGroup.style.display = 'block';
    if (passGroup) passGroup.style.display = 'block';
    if (userLbl) userLbl.textContent = isDriver ? 'Username Login Driver *' : (isPimpinan ? 'Username Login Pimpinan *' : 'Username Login (Opsional)');
    if (userInp) userInp.required = isCredRole;
    if (emailInp) {
      emailInp.required = false;
      emailInp.placeholder = isCredRole ? ('Opsional untuk ' + (isDriver ? 'Driver' : 'Pimpinan')) : 'Opsional (boleh dikosongkan)';
    }
    if (emailLbl) emailLbl.textContent = 'Email Kampus (Opsional)';
    if (hpLbl) hpLbl.textContent = isCredRole ? 'No. WA (Opsional)' : 'No. WA';
    if (unitInp) {
      if (isDriver && (unitInp.value.trim() === 'Unit Humas' || unitInp.value.trim() === 'Pimpinan / Rektorat')) unitInp.value = 'Transportasi / Sarpras';
      else if (isPimpinan && (unitInp.value.trim() === 'Unit Humas' || unitInp.value.trim() === 'Transportasi / Sarpras')) unitInp.value = 'Pimpinan / Rektorat';
      else if (!isCredRole && (unitInp.value.trim() === 'Pimpinan / Rektorat' || unitInp.value.trim() === 'Transportasi / Sarpras')) unitInp.value = 'Unit Humas';
    }
  };
  window.Views.saveNewUser = function (e) {
    e.preventDefault();
    const peran = document.getElementById('usRole').value;
    const isPimpinan = peran === 'Pimpinan' || peran === 'Pimpinan Kampus';
    const isDriver = peran === 'Driver';
    const isCredRole = isPimpinan || isDriver;
    const username = (document.getElementById('usUsername')?.value || '').trim().toLowerCase().replace(/\s+/g, '');
    let email = document.getElementById('usEmail').value.trim().toLowerCase();
    let nimNip = document.getElementById('usNim').value.trim();
    const namaVal = document.getElementById('usNama').value.trim();
    if (!namaVal) {
      App.toast('Nama Lengkap wajib diisi.', 'err');
      return;
    }
    if (isCredRole) {
      if (!username && !email) {
        App.toast('Username login wajib diisi untuk akun ' + peran + '.', 'err');
        return;
      }
      if (!email) email = username + (isDriver ? '@driver.simhumas.local' : '@pimpinan.simhumas.local');
      if (username) nimNip = username;
    } else if (!email) {
      const baseSlug = (username || nimNip || document.getElementById('usHp')?.value.trim() || namaVal).toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user';
      email = baseSlug + '.' + Date.now().toString().slice(-4) + '@simhumas.local';
    }
    const rawPass = (document.getElementById('usPassword')?.value || '').trim();
    const u = {
      id: 'USR-' + Date.now().toString().slice(-4),
      nama: document.getElementById('usNama').value.trim(),
      email: email,
      username: username,
      nim_nip: nimNip || username,
      hp: document.getElementById('usHp')?.value.trim() || '',
      peran: peran,
      unit: document.getElementById('usUnit').value.trim(),
      pin: document.getElementById('usPin')?.value.trim() || '123456',
      password: rawPass.length >= 4 ? rawPass : undefined,
      status_aktif: true,
      last_login: 'Baru ditambahkan'
    };
    Store.mutate(function (s) { s.users.push(u); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Pengguna ' + u.nama + ' berhasil ditambahkan!', 'ok');
    API.call('admin.saveUser', u).catch(function () {});
  };
  window.Views.togglePasswordVis = function (inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.type = inp.type === 'password' ? 'text' : 'password';
  };
  window.Views.openEditUserModal = function (userId) {
    const u = Store.data.users.find(x => x.id === userId);
    if (!u) return App.toast('Akun tidak ditemukan.', 'err');
    const initials = (u.nama || 'U').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();
    const handle = u.nim_nip || u.id || '-';
    const isAktif = u.status_aktif !== false && String(u.status_aktif) !== 'false';
    App.openModal('Kelola Akun — ' + u.nama, `
      <form id="frmEditUser" onsubmit="Views.saveEditedUser(event, '${esc(u.id)}')">
        <div class="adm-profile-banner">
          <div class="adm-avatar-lg">${(u.foto_profil || u.avatar_url) ? `<img src="${esc(u.foto_profil || u.avatar_url)}" referrerpolicy="no-referrer" alt="Avatar"/>` : esc(initials)}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:16px;font-weight:800;color:var(--navy);">${esc(u.nama)}</div>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">@${esc(handle)} • ${esc(u.peran)}</div>
            <span class="adm-sub-badge">${(u.foto_profil || u.avatar_url) ? 'Foto Profil Tersedia' : 'Belum Ada Foto Profil'}</span>
          </div>
          <button type="button" class="btn btn-outline btn-xs" onclick="App.closeModal();Views.simulateSpecificUser('${esc(u.email)}')">Simulasi Peran</button>
        </div>

        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Nama Lengkap</label>
            <input class="input" id="edNama" value="${esc(u.nama)}" required/>
          </div>
          <div class="form-group">
            <label class="form-label">Username / NIM / NIP (untuk Login)</label>
            <input class="input" id="edNim" value="${esc(u.nim_nip || '')}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Email ${(u.peran === 'Pimpinan' || u.peran === 'Pimpinan Kampus') ? '(Opsional)' : ''}</label>
            <input type="email" class="input" id="edEmail" value="${esc(u.email)}" ${(u.peran === 'Pimpinan' || u.peran === 'Pimpinan Kampus') ? '' : 'required'}/>
          </div>
          <div class="form-group">
            <label class="form-label">No. WA</label>
            <input class="input" id="edHp" value="${esc(u.hp || '')}" placeholder="08xxxxxxxxxx"/>
          </div>
          <div class="form-group">
            <label class="form-label">Peran</label>
            <select class="select" id="edRole">${Store.ROLES_LIST.map(r => `<option ${r === u.peran ? 'selected' : ''}>${r}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label">Unit / Program Studi</label>
            <input class="input" id="edUnit" value="${esc(u.unit || '')}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Status Akun</label>
            <select class="select" id="edStatus">
              <option value="true" ${isAktif ? 'selected' : ''}>Aktif</option>
              <option value="false" ${!isAktif ? 'selected' : ''}>Nonaktif</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Reset PIN 6-Digit (Opsional)</label>
            <input class="input" id="edPin" maxlength="6" placeholder="Kosongkan jika tetap"/>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Reset Sandi (Opsional)</label>
          <div class="adm-input-pass-wrap">
            <input type="password" class="input" id="edPass" placeholder="Kosongkan jika tidak mengubah sandi"/>
            <button type="button" class="adm-eye-btn" onclick="Views.togglePasswordVis('edPass')" title="Tampilkan/Sembunyikan Sandi">${icon('eye')}</button>
          </div>
        </div>

        <div class="adm-perm-box">
          <div class="adm-perm-title">${icon('shield-check')} HAK AKSES KHUSUS ADMIN</div>
          <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;">
            <input type="checkbox" id="edIzinkanHapus" ${u.izinkan_hapus ? 'checked' : ''} style="margin-top:3px;"/>
            <div>
              <div style="font-size:13.5px;font-weight:700;color:var(--navy);">Izinkan Hapus Direktori Akun</div>
              <div style="font-size:12px;color:#78350F;margin-top:2px;">Jika dicentang, akun ini ditandai memiliki wewenang pengelolaan penghapusan akun di direktori pengguna.</div>
            </div>
          </label>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmEditUser').requestSubmit()">Simpan Perubahan</button>`);
  };
  window.Views.saveEditedUser = async function (e, userId) {
    e.preventDefault();
    const payload = {
      id: userId,
      nama: document.getElementById('edNama').value.trim(),
      nim_nip: document.getElementById('edNim').value.trim(),
      email: document.getElementById('edEmail').value.trim().toLowerCase(),
      hp: document.getElementById('edHp').value.trim(),
      peran: document.getElementById('edRole').value,
      unit: document.getElementById('edUnit').value.trim(),
      status_aktif: document.getElementById('edStatus').value === 'true',
      izinkan_hapus: !!document.getElementById('edIzinkanHapus')?.checked
    };
    const newPin = document.getElementById('edPin').value.trim();
    const newPass = document.getElementById('edPass').value;
    if (newPin) payload.pin = newPin;
    if (newPass) payload.password = newPass;

    Store.mutate(function (s) {
      const idx = s.users.findIndex(x => x.id === userId);
      if (idx >= 0) s.users[idx] = Object.assign({}, s.users[idx], payload);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Akun ' + payload.nama + ' berhasil diperbarui!', 'ok');
    API.call('admin.saveUser', payload).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };
  window.Views.deleteUser = async function (userId) {
    const u = Store.data.users.find(x => x.id === userId);
    if (!u) return;
    if (Store.user && (Store.user.id === userId || (u.email && Store.user.email === u.email))) {
      return App.toast('Tidak dapat menghapus akun Anda yang sedang aktif.', 'err');
    }
    if (!confirm('Hapus akun "' + u.nama + '" dari direktori pengguna?')) return;
    Store.mutate(function (s) {
      s.users = s.users.filter(x => x.id !== userId);
    });
    App.rerenderActive();
    App.toast('Akun ' + u.nama + ' dihapus.', 'ok');
    API.call('admin.deleteUser', { id: userId, email: u.email || '' }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };
  window.Views.toggleWaFeature = function (key, enabled) {
    let cur = {};
    try { cur = JSON.parse((Store.data.settings && Store.data.settings.WA_FEATURE_TOGGLES_JSON) || '{}') || {}; } catch (_) { cur = {}; }
    cur[key] = !!enabled;
    const val = JSON.stringify(cur);
    Store.mutate(function (s) {
      if (!s.settings) s.settings = {};
      s.settings.WA_FEATURE_TOGGLES_JSON = val;
    });
    App.rerenderActive();
    App.toast((key === 'master' ? (enabled ? 'Master WA Otomatis diaktifkan.' : 'Mode Uji Coba: Semua WA Otomatis dimatikan.') : ('WA ' + key + ': ' + (enabled ? 'ON' : 'OFF'))), 'ok');
    API.call('admin.savePublicSettings', { WA_FEATURE_TOGGLES_JSON: val }).then(function (res) {
      if (!res || !res.success) App.toast((res && res.message) || 'Gagal menyimpan sakelar WA ke server.', 'err');
    }).catch(function (err) {
      if (err && err.message) App.toast('Gagal menyimpan ke server: ' + err.message, 'err');
    });
  };

  window.Views.togglePimpinanAccess = function (enabled) {
    const val = enabled ? 'true' : 'false';
    Store.mutate(function (s) {
      if (!s.settings) s.settings = {};
      s.settings.PIMPINAN_FULL_ACCESS = val;
    });
    App.rerenderActive();
    App.toast(enabled ? 'Peran Pimpinan kini memiliki akses penuh setara Kepala Unit.' : 'Peran Pimpinan dikembalikan ke Mode Baca-Saja (Read-Only).', 'ok');
    API.call('admin.savePublicSettings', { PIMPINAN_FULL_ACCESS: val }).catch(function (err) {
      if (err && err.message) App.toast('Gagal menyimpan ke server: ' + err.message, 'err');
    });
  };

  window.Views.toggleDesainService = function (isActive) {
    const val = isActive ? 'true' : 'false';
    Store.mutate(function (s) {
      if (!s.settings) s.settings = {};
      s.settings.LAYANAN_DESAIN_AKTIF = val;
    });
    App.rerenderActive();
    App.toast('Layanan Permintaan Desain ' + (isActive ? 'diaktifkan' : 'dinonaktifkan') + '.', 'ok');
    API.call('admin.savePublicSettings', { LAYANAN_DESAIN_AKTIF: val }).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };

  window.Views.setCustomAppIconMode = async function () {
    App.toast('Mengembalikan logo normal ke server...', 'info');
    try {
      const res = await API.call('admin.savePublicSettings', { CUSTOM_APP_ICON: '' });
      if (!res || !res.success) {
        return App.toast('Gagal menyimpan ke server: ' + ((res && res.message) || 'Coba login ulang sebagai Admin Darurat.'), 'err');
      }
      if (res.data && Array.isArray(res.data.updated) && res.data.updated.indexOf('CUSTOM_APP_ICON') === -1) {
        return App.toast('Server GAS belum mengizinkan CUSTOM_APP_ICON. Deploy ulang backend GAS terlebih dahulu.', 'err');
      }
      Store.mutate(function (s) {
        if (!s.settings) s.settings = {};
        s.settings.CUSTOM_APP_ICON = '';
      });
      if (window.SimMoments) window.SimMoments.applyActiveMoment();
      App.rerenderActive();
      App.toast('Ikon aplikasi berhasil dikembalikan ke Logo Normal di server!', 'ok');
    } catch (err) {
      App.toast('Gagal menyimpan ke server: ' + (err && err.message ? err.message : 'Koneksi terputus'), 'err');
    }
  };

  window.Views.handleCustomAppIconUpload = function (inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    if (!/^image\//i.test(file.type || '')) {
      inputEl.value = '';
      return App.toast('Pilih file gambar (PNG, JPG, WebP, atau SVG).', 'err');
    }
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = async function () {
        try {
          const size = 192;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#0A0C10';
          ctx.fillRect(0, 0, size, size);
          // Cover-crop 1:1 di tengah agar penuh rapi tanpa pinggiran putih
          const scale = Math.max(size / img.width, size / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);

          let dataUrl = canvas.toDataURL('image/png');
          if (dataUrl.length > 44000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.90);
          }
          if (dataUrl.length > 44000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          }

          App.toast('Menyimpan logo baru ke server...', 'info');
          const res = await API.call('admin.savePublicSettings', { CUSTOM_APP_ICON: dataUrl });
          if (!res || !res.success) {
            return App.toast('Gagal menyimpan logo ke server: ' + ((res && res.message) || 'Coba login ulang sebagai Admin Darurat.'), 'err');
          }
          if (res.data && Array.isArray(res.data.updated) && res.data.updated.indexOf('CUSTOM_APP_ICON') === -1) {
            return App.toast('Server GAS belum mengizinkan CUSTOM_APP_ICON. Deploy ulang backend GAS terlebih dahulu.', 'err');
          }

          Store.mutate(function (s) {
            if (!s.settings) s.settings = {};
            s.settings.CUSTOM_APP_ICON = dataUrl;
          });
          if (window.SimMoments) window.SimMoments.applyActiveMoment();
          App.rerenderActive();
          App.toast('Logo aplikasi kustom berhasil tersimpan di server!', 'ok');
        } catch (err) {
          App.toast('Gagal memproses/menyimpan gambar: ' + (err && err.message || err), 'err');
        } finally {
          inputEl.value = '';
        }
      };
      img.onerror = function () {
        inputEl.value = '';
        App.toast('File gambar tidak dapat dibaca.', 'err');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };
  function updateUsrDirectoryPartial() {
    const bodyEl = document.getElementById('usrDirectoryBody');
    if (!bodyEl) return false;
    const ud = getUsrDirectoryData();
    bodyEl.innerHTML = renderUsrDirectoryBodyHtml(ud);
    const cntEl = document.getElementById('usrCountLabel');
    if (cntEl) cntEl.textContent = String(ud.usrFiltered.length);
    return true;
  }
  window.Views.filterUserDirectory = function () {
    _usrF.q = (document.getElementById('usrSearch') && document.getElementById('usrSearch').value || '').trim();
    _usrF.role = (document.getElementById('usrRoleFilter') && document.getElementById('usrRoleFilter').value) || '';
    _usrF.page = 1;
    if (!updateUsrDirectoryPartial()) App.rerenderActive();
  };
  window.Views.setUserPage = function (p) {
    _usrF.page = Math.max(1, Number(p) || 1);
    if (!updateUsrDirectoryPartial()) App.rerenderActive();
  };

  // ============================================================================
  // NOTA TAGIHAN JASA VAM ENTERTAINMENT (KHUSUS ADMIN DARURAT)
  // ============================================================================
  const VAM_NOTA_STORE_KEY = 'simhumas:vam_notas_v1';
  const VAM_PROFILE_STORE_KEY = 'simhumas:vam_nota_profile_v1';
  let _vamEditingId = '';
  let _vamSearch = '';
  let _vamDidAutoSync = false;

  function getVamNotas() {
    try {
      const rawSrv = window.Store && Store.data && Store.data.settings && Store.data.settings.VAM_NOTAS_JSON;
      if (rawSrv !== undefined && rawSrv !== null && String(rawSrv).trim() !== '') {
        const srv = typeof rawSrv === 'string' ? JSON.parse(rawSrv) : rawSrv;
        if (Array.isArray(srv)) {
          try { localStorage.setItem(VAM_NOTA_STORE_KEY, JSON.stringify(srv)); } catch (e) {}
          return srv;
        }
      }
    } catch (e) {}
    try {
      const p = JSON.parse(localStorage.getItem(VAM_NOTA_STORE_KEY) || '[]');
      if (Array.isArray(p)) return p;
    } catch (e) {}
    return [];
  }
  function saveVamNotas(arr) {
    const clean = Array.isArray(arr) ? arr : [];
    try { localStorage.setItem(VAM_NOTA_STORE_KEY, JSON.stringify(clean)); } catch (e) {}
    try {
      if (window.Store && Store.mutate) {
        Store.mutate(function (s) {
          if (!s.settings) s.settings = {};
          s.settings.VAM_NOTAS_JSON = JSON.stringify(clean);
        });
      }
    } catch (e) {}
  }
  function isVamNotaSyncedToServer(id) {
    try {
      const rawSrv = window.Store && Store.data && Store.data.settings && Store.data.settings.VAM_NOTAS_JSON;
      if (!rawSrv) return false;
      const arr = typeof rawSrv === 'string' ? JSON.parse(rawSrv) : rawSrv;
      return Array.isArray(arr) && arr.some(x => x && x.id === id);
    } catch (e) { return false; }
  }
  function getVamProfile() {
    try {
      return Object.assign({
        bank: '',
        rek: '',
        an: 'Fahmi Adzani',
        sig: 'Fahmi Adzani',
        jbt: 'Founder & Creative Director — VAM Entertainment'
      }, JSON.parse(localStorage.getItem(VAM_PROFILE_STORE_KEY) || '{}') || {});
    } catch (e) {
      return { bank: '', rek: '', an: 'Fahmi Adzani', sig: 'Fahmi Adzani', jbt: 'Founder & Creative Director — VAM Entertainment' };
    }
  }
  function saveVamProfile(prof) {
    try { localStorage.setItem(VAM_PROFILE_STORE_KEY, JSON.stringify(prof || {})); } catch (e) {}
  }
  function nextVamInvoiceNo() {
    const now = new Date();
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const rom = romans[now.getMonth()] || 'XII';
    const yr = now.getFullYear();
    const list = getVamNotas();
    const num = String(list.length + 1).padStart(3, '0');
    return 'INV/VAM/' + rom + '/' + yr + '/' + num;
  }
  function encodeVamNotaPayload(nota) {
    const compact = {
      n: nota.nomor || '',
      t: nota.tanggal || '',
      k: nota.klien || '',
      it: (nota.items || []).map(x => [x.desc || '', Number(x.qty) || 0, x.sat || 'Paket', Number(x.harga) || 0]),
      st: nota.status || 'Belum Lunas',
      sig: nota.sig || 'Fahmi Adzani'
    };
    if (nota.jatuh_tempo) compact.jt = nota.jatuh_tempo;
    if (nota.hp) compact.hp = nota.hp;
    if (nota.alamat) compact.al = nota.alamat;
    if (Number(nota.diskon)) compact.dis = Number(nota.diskon);
    if (Number(nota.pajak)) compact.pjk = Number(nota.pajak);
    if (Number(nota.dp)) compact.dp = Number(nota.dp);
    if (nota.catatan) compact.cat = nota.catatan;
    if (nota.jbt && nota.jbt !== 'Founder & Creative Director — VAM Entertainment') compact.jbt = nota.jbt;
    if (nota.bank) compact.bank = nota.bank;
    if (nota.rek) compact.rek = nota.rek;
    if (nota.an) compact.an = nota.an;
    const arr = [
      nota.nomor || '', nota.tanggal || '', nota.jatuh_tempo || '',
      nota.klien || '', nota.hp || '', nota.alamat || '',
      Number(nota.diskon) || 0, Number(nota.pajak) || 0, Number(nota.dp) || 0,
      nota.catatan || '', nota.status || 'Belum Lunas',
      nota.sig || 'Fahmi Adzani',
      (nota.jbt && nota.jbt !== 'Founder & Creative Director — VAM Entertainment') ? nota.jbt : '',
      nota.bank || '', nota.rek || '', nota.an || '',
      (nota.items || []).map(x => [x.desc || '', Number(x.qty) || 0, x.sat === 'Paket' ? '' : (x.sat || ''), Number(x.harga) || 0])
    ];
    const enc = new TextEncoder();
    const bytes = enc.encode(JSON.stringify(compact));
    const arrBytes = enc.encode(JSON.stringify(arr));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return { compact, rawBytes: bytes, arrBytes: arrBytes, b64u: btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
  }
  async function compressBytesDeflateRaw(bytes) {
    if (typeof CompressionStream !== 'function') return null;
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      const u8 = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) {
      return null;
    }
  }
  function getVamNotaBaseOrigin() {
    return (location.origin && location.origin !== 'null')
      ? (location.origin + '/nota.html')
      : 'https://simhumas.iaikahm.ac.id/nota.html';
  }
  function getVamShortOrigin() {
    return (location.origin && location.origin !== 'null')
      ? (location.origin + '/n')
      : 'https://simhumas.iaikahm.ac.id/n';
  }
  function getVamSigVerifyUrl(nota) {
    const base = getVamShortOrigin();
    if (nota && nota.id && (nota._serverSynced || isVamNotaSyncedToServer(nota.id))) {
      return base + '?id=' + encodeURIComponent(nota.id) + '&sig=1';
    }
    let sub = 0;
    (nota.items || []).forEach(it => { sub += (Number(it.qty) || 0) * (Number(it.harga) || 0); });
    const tot = Math.max(0, sub - (Number(nota.diskon) || 0) + (Number(nota.pajak) || 0));
    return getVamNotaBaseOrigin() + '?ver=1&n=' + encodeURIComponent(nota.nomor || '') +
      '&t=' + encodeURIComponent(nota.tanggal || '') +
      '&k=' + encodeURIComponent(nota.klien || '') +
      '&tot=' + Math.round(tot) +
      '&st=' + encodeURIComponent(nota.status || 'Belum Lunas') +
      '&sig=' + encodeURIComponent(nota.sig || 'Fahmi Adzani');
  }
  async function getVamNotaUrlAsync(nota) {
    const shortBase = getVamShortOrigin();
    if (nota && nota.id && (nota._serverSynced || isVamNotaSyncedToServer(nota.id))) {
      return shortBase + '?id=' + encodeURIComponent(nota.id);
    }
    const p = encodeVamNotaPayload(nota);
    const z = await compressBytesDeflateRaw(p.arrBytes || p.rawBytes);
    if (z && z.length < p.b64u.length) {
      return shortBase + '?z=' + encodeURIComponent(z);
    }
    return getVamNotaBaseOrigin() + '?d=' + encodeURIComponent(p.b64u);
  }
  function getVamNotaUrl(nota, isSig) {
    if (isSig) return getVamSigVerifyUrl(nota);
    const base = getVamNotaBaseOrigin();
    if (nota && nota.id && (nota._serverSynced || isVamNotaSyncedToServer(nota.id))) {
      return base + '?id=' + encodeURIComponent(nota.id);
    }
    const p = encodeVamNotaPayload(nota);
    return base + '?d=' + encodeURIComponent(p.b64u);
  }
  function renderVamItemRowHtml(it, idx) {
    const desc = it && it.desc ? it.desc : '';
    const qty = it && it.qty !== undefined && it.qty !== '' ? it.qty : 1;
    const sat = it && it.sat ? it.sat : 'Paket';
    const harga = it && it.harga ? it.harga : '';
    const sub = (Number(qty) || 0) * (Number(harga) || 0);
    return `
      <tr class="vam-item-row">
        <td><input class="input vam-it-desc" placeholder="Contoh: Video Dokumentasi &amp; Editing" value="${esc(desc)}" required/></td>
        <td><input type="number" min="1" step="any" class="input vam-it-qty" placeholder="1" value="${esc(qty)}" oninput="Views.recalcVamNota()" style="text-align:center;"/></td>
        <td>
          <select class="select vam-it-sat">
            ${['Paket', 'Project', 'Hari', 'Jam', 'Pax', 'Unit', 'Orang', 'Konten'].map(s => `<option value="${s}" ${sat === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
        <td><input type="number" min="0" step="1000" class="input vam-it-harga" placeholder="500000" value="${esc(harga)}" oninput="Views.recalcVamNota()" onfocus="if(this.value==='0')this.value='';"/></td>
        <td style="text-align:right;font-weight:700;white-space:nowrap;" class="vam-it-sub">Rp ${Math.round(sub).toLocaleString('id-ID')}</td>
        <td style="text-align:center;"><button type="button" class="adm-btn-danger" style="padding:4px 8px;" onclick="Views.removeVamItemRow(this)">×</button></td>
      </tr>`;
  }
  function readVamNotaFromForm() {
    const rows = Array.from(document.querySelectorAll('#vamItemsBody .vam-item-row'));
    const items = rows.map(tr => ({
      desc: (tr.querySelector('.vam-it-desc')?.value || '').trim(),
      qty: Number(tr.querySelector('.vam-it-qty')?.value) || 0,
      sat: tr.querySelector('.vam-it-sat')?.value || 'Paket',
      harga: Number(tr.querySelector('.vam-it-harga')?.value) || 0
    })).filter(x => x.desc || x.harga > 0);
    return {
      id: _vamEditingId || ('vam_' + Date.now().toString(36)),
      nomor: (document.getElementById('vamNomor')?.value || '').trim() || nextVamInvoiceNo(),
      tanggal: document.getElementById('vamTgl')?.value || new Date().toISOString().slice(0, 10),
      jatuh_tempo: document.getElementById('vamJt')?.value || '',
      status: document.getElementById('vamStatus')?.value || 'Belum Lunas',
      klien: (document.getElementById('vamKlien')?.value || '').trim(),
      hp: (document.getElementById('vamHp')?.value || '').trim(),
      alamat: (document.getElementById('vamAlamat')?.value || '').trim(),
      items: items,
      diskon: Number(document.getElementById('vamDiskon')?.value) || 0,
      pajak: Number(document.getElementById('vamPajak')?.value) || 0,
      dp: Number(document.getElementById('vamDp')?.value) || 0,
      bank: (document.getElementById('vamBank')?.value || '').trim(),
      rek: (document.getElementById('vamRek')?.value || '').trim(),
      an: (document.getElementById('vamAn')?.value || '').trim(),
      catatan: (document.getElementById('vamCatatan')?.value || '').trim(),
      sig: (document.getElementById('vamSig')?.value || '').trim() || 'Fahmi Adzani',
      jbt: (document.getElementById('vamJbt')?.value || '').trim() || 'Founder & Creative Director — VAM Entertainment',
      updated_at: new Date().toISOString()
    };
  }
  function renderVamNotaAdminTab() {
    if (!_vamDidAutoSync) {
      _vamDidAutoSync = true;
      setTimeout(function () { if (window.Views && Views.syncVamNotasFromServer) Views.syncVamNotasFromServer(true); }, 50);
    }
    const list = getVamNotas();
    const editing = _vamEditingId ? list.find(x => x.id === _vamEditingId) : null;
    const prof = getVamProfile();
    const today = new Date().toISOString().slice(0, 10);
    const d = editing || {
      nomor: nextVamInvoiceNo(),
      tanggal: today,
      jatuh_tempo: '',
      status: 'Belum Lunas',
      klien: '',
      hp: '',
      alamat: '',
      items: [{ desc: '', qty: 1, sat: 'Paket', harga: '' }],
      diskon: '',
      pajak: '',
      dp: '',
      bank: prof.bank,
      rek: prof.rek,
      an: prof.an,
      catatan: '',
      sig: prof.sig || 'Fahmi Adzani',
      jbt: prof.jbt || 'Founder & Creative Director — VAM Entertainment'
    };
    const filtered = list.filter(x => {
      if (!_vamSearch) return true;
      const q = _vamSearch.toLowerCase();
      return String(x.nomor || '').toLowerCase().includes(q) || String(x.klien || '').toLowerCase().includes(q);
    }).slice().reverse();

    let initSub = 0;
    (d.items || []).forEach(it => { initSub += (Number(it.qty) || 0) * (Number(it.harga) || 0); });
    const initGrand = Math.max(0, initSub - (Number(d.diskon) || 0) + (Number(d.pajak) || 0));
    const initSisa = Math.max(0, initGrand - (Number(d.dp) || 0));

    return `
      <div class="card mb-20" style="border-left:4px solid var(--gold);">
        <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
          <div>
            <div class="page-eyebrow" style="margin-bottom:2px;">VAM ENTERTAINMENT • AGENCY INVOICE BUILDER</div>
            <h2 class="sec-title">${editing ? ('Edit Nota: ' + esc(d.nomor)) : 'Buat Nota Tagihan Jasa Baru'}</h2>
            <small style="color:var(--text-muted);">Nota dilengkapi QR Code pojok (pindai langsung buka nota digital) &amp; QR Tanda Tangan Elektronik atas nama <b>Fahmi Adzani</b>.</small>
          </div>
          ${editing ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.resetVamNotaForm()">+ Buat Nota Baru</button>` : ''}
        </div>

        <form id="frmVamNota" onsubmit="Views.submitVamNota(event)">
          <div class="grid grid-4" style="gap:12px;margin-bottom:14px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Nomor Nota / Invoice</label>
              <input class="input" id="vamNomor" value="${esc(d.nomor)}" required/>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Tanggal Terbit</label>
              <input type="date" class="input" id="vamTgl" value="${esc(d.tanggal)}" required/>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Jatuh Tempo (Opsional)</label>
              <input type="date" class="input" id="vamJt" value="${esc(d.jatuh_tempo || '')}"/>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Status Pembayaran</label>
              <select class="select" id="vamStatus">
                ${['Belum Lunas', 'DP (Uang Muka)', 'Lunas'].map(s => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="grid grid-3" style="gap:12px;margin-bottom:16px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Kepada (Nama Klien / Instansi)</label>
              <input class="input" id="vamKlien" placeholder="Contoh: PT Nusantara / Panitia Event..." value="${esc(d.klien)}" required/>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">No. WA / Telepon Klien</label>
              <input class="input" id="vamHp" placeholder="08xxxxxxxxxx" value="${esc(d.hp || '')}"/>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Alamat / Event / Keterangan Singkat</label>
              <input class="input" id="vamAlamat" placeholder="Malang / Acara Wisuda..." value="${esc(d.alamat || '')}"/>
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
              <label class="form-label" style="margin:0;">Rincian Item Jasa / Pekerjaan</label>
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.addVamItemRow()">+ Tambah Item Jasa</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>DESKRIPSI JASA / LAYANAN</th>
                    <th style="width:90px;text-align:center;">QTY</th>
                    <th style="width:120px;">SATUAN</th>
                    <th style="width:155px;">HARGA SATUAN (RP)</th>
                    <th style="width:140px;text-align:right;">SUBTOTAL</th>
                    <th style="width:48px;"></th>
                  </tr>
                </thead>
                <tbody id="vamItemsBody">
                  ${(d.items && d.items.length ? d.items : [{ desc: '', qty: 1, sat: 'Paket', harga: '' }]).map((it, idx) => renderVamItemRowHtml(it, idx)).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="grid grid-2" style="gap:16px;margin-bottom:16px;">
            <div style="background:var(--bg-subtle);padding:14px;border-radius:12px;border:1px solid var(--border-light);">
              <div style="font-size:12px;font-weight:700;color:var(--navy);margin-bottom:10px;">💳 Rekening Pembayaran &amp; Tanda Tangan QR</div>
              <div class="grid grid-3" style="gap:8px;margin-bottom:8px;">
                <input class="input" id="vamBank" placeholder="Bank (BCA/BRI/BSI)" value="${esc(d.bank || '')}"/>
                <input class="input" id="vamRek" placeholder="No. Rekening" value="${esc(d.rek || '')}"/>
                <input class="input" id="vamAn" placeholder="Atas Nama" value="${esc(d.an || '')}"/>
              </div>
              <div class="grid grid-2" style="gap:8px;margin-bottom:8px;">
                <input class="input" id="vamSig" placeholder="Nama Penandatangan" value="${esc(d.sig || 'Fahmi Adzani')}" required/>
                <input class="input" id="vamJbt" placeholder="Jabatan" value="${esc(d.jbt || 'Founder & Creative Director — VAM Entertainment')}"/>
              </div>
              <textarea class="textarea" id="vamCatatan" rows="2" placeholder="Catatan tambahan (opsional, misal: Pembayaran maksimal H+3 setelah acara...)">${esc(d.catatan || '')}</textarea>
            </div>

            <div style="background:var(--bg-subtle);padding:14px;border-radius:12px;border:1px solid var(--border-light);">
              <div style="font-size:12px;font-weight:700;color:var(--navy);margin-bottom:10px;">🧮 Ringkasan Tagihan</div>
              <div class="grid grid-3" style="gap:8px;margin-bottom:12px;">
                <div>
                  <label class="form-label" style="font-size:11px;">Diskon (Rp)</label>
                  <input type="number" min="0" step="1000" class="input" id="vamDiskon" placeholder="0" value="${esc(d.diskon || '')}" oninput="Views.recalcVamNota()" onfocus="if(this.value==='0')this.value='';"/>
                </div>
                <div>
                  <label class="form-label" style="font-size:11px;">Biaya Lain / Pajak</label>
                  <input type="number" min="0" step="1000" class="input" id="vamPajak" placeholder="0" value="${esc(d.pajak || '')}" oninput="Views.recalcVamNota()" onfocus="if(this.value==='0')this.value='';"/>
                </div>
                <div>
                  <label class="form-label" style="font-size:11px;">DP / Sudah Dibayar</label>
                  <input type="number" min="0" step="1000" class="input" id="vamDp" placeholder="0" value="${esc(d.dp || '')}" oninput="Views.recalcVamNota()" onfocus="if(this.value==='0')this.value='';"/>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;"><span>Subtotal Item:</span><strong id="vamSumSub">Rp ${Math.round(initSub).toLocaleString('id-ID')}</strong></div>
              <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:800;color:var(--navy);margin-bottom:4px;"><span>Total Tagihan:</span><span id="vamSumGrand">Rp ${Math.round(initGrand).toLocaleString('id-ID')}</span></div>
              <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:var(--gold);"><span>Sisa Tagihan:</span><span id="vamSumSisa">Rp ${Math.round(initSisa).toLocaleString('id-ID')}</span></div>
            </div>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.copyVamCurrentLink()">🔗 Salin Link Nota Digital</button>
            <button type="submit" class="btn btn-gold btn-sm">🧾 Simpan &amp; Terbitkan Nota (PDF + QR)</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="sec-head" style="flex-wrap:wrap;gap:10px;">
          <div>
            <h2 class="sec-title">Riwayat Nota VAM Entertainment (${list.length})</h2>
            <small style="color:var(--text-muted);">Klik <b>PDF / QR</b> untuk cetak/PDF, <b>✅ Lunas</b> untuk ubah status tanpa kirim ulang ke klien, atau <b>Salin Link</b> untuk WhatsApp.</small>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.syncVamNotasFromServer(false)">🔄 Sinkronkan Server</button>
            <input type="search" class="input" style="max-width:230px;height:36px;" placeholder="Cari no. nota atau klien..." value="${esc(_vamSearch)}" oninput="Views.filterVamNotas(this.value)"/>
          </div>
        </div>
        ${filtered.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>NO. NOTA &amp; TANGGAL</th>
                  <th>KLIEN</th>
                  <th>TOTAL TAGIHAN</th>
                  <th>STATUS</th>
                  <th style="text-align:right;">AKSI</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(n => {
                  let sub = 0;
                  (n.items || []).forEach(it => { sub += (Number(it.qty) || 0) * (Number(it.harga) || 0); });
                  const tot = Math.max(0, sub - (Number(n.diskon) || 0) + (Number(n.pajak) || 0));
                  const stCls = n.status === 'Lunas' ? 'pill-green' : (String(n.status || '').indexOf('DP') > -1 ? 'pill-gold' : 'pill-rose');
                  return `
                    <tr>
                      <td><strong>${esc(n.nomor)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${esc(n.tanggal)}</div></td>
                      <td><strong>${esc(n.klien)}</strong>${n.hp ? `<div style="font-size:11.5px;color:var(--text-muted);">${esc(n.hp)}</div>` : ''}</td>
                      <td><strong>Rp ${Math.round(tot).toLocaleString('id-ID')}</strong></td>
                      <td><span class="pill ${stCls}">${esc(n.status || 'Belum Lunas')}</span></td>
                      <td style="text-align:right;white-space:nowrap;">
                        ${n.status !== 'Lunas' ? `<button type="button" class="btn btn-outline btn-xs" style="color:#059669;border-color:#6EE7B7;" onclick="Views.markVamNotaLunas('${esc(n.id)}')">✅ Lunas</button>` : ''}
                        <button type="button" class="btn btn-gold btn-xs" onclick="Views.previewVamNotaById('${esc(n.id)}')">🧾 PDF / QR</button>
                        <button type="button" class="btn btn-outline btn-xs" onclick="Views.copyVamNotaById('${esc(n.id)}')">🔗 Link</button>
                        <button type="button" class="btn btn-outline btn-xs" onclick="Views.editVamNota('${esc(n.id)}')">✏️ Edit</button>
                        <button type="button" class="adm-btn-danger" onclick="Views.deleteVamNota('${esc(n.id)}')">Hapus</button>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada nota VAM Entertainment tersimpan.</div>`}
      </div>
    `;
  }

  window.Views.addVamItemRow = function () {
    const tbody = document.getElementById('vamItemsBody');
    if (!tbody) return;
    tbody.insertAdjacentHTML('beforeend', renderVamItemRowHtml({ desc: '', qty: 1, sat: 'Paket', harga: '' }, tbody.children.length));
  };
  window.Views.removeVamItemRow = function (btn) {
    const tbody = document.getElementById('vamItemsBody');
    const tr = btn && btn.closest('tr');
    if (!tbody || !tr) return;
    if (tbody.children.length <= 1) return App.toast('Minimal 1 baris item jasa.', 'warn');
    tr.remove();
    Views.recalcVamNota();
  };
  window.Views.recalcVamNota = function () {
    const rows = Array.from(document.querySelectorAll('#vamItemsBody .vam-item-row'));
    let sub = 0;
    rows.forEach(tr => {
      const q = Number(tr.querySelector('.vam-it-qty')?.value) || 0;
      const h = Number(tr.querySelector('.vam-it-harga')?.value) || 0;
      const line = q * h;
      sub += line;
      const subEl = tr.querySelector('.vam-it-sub');
      if (subEl) subEl.textContent = 'Rp ' + Math.round(line).toLocaleString('id-ID');
    });
    const dis = Number(document.getElementById('vamDiskon')?.value) || 0;
    const pjk = Number(document.getElementById('vamPajak')?.value) || 0;
    const dp = Number(document.getElementById('vamDp')?.value) || 0;
    const grand = Math.max(0, sub - dis + pjk);
    const sisa = Math.max(0, grand - dp);
    const eSub = document.getElementById('vamSumSub');
    const eGrand = document.getElementById('vamSumGrand');
    const eSisa = document.getElementById('vamSumSisa');
    if (eSub) eSub.textContent = 'Rp ' + Math.round(sub).toLocaleString('id-ID');
    if (eGrand) eGrand.textContent = 'Rp ' + Math.round(grand).toLocaleString('id-ID');
    if (eSisa) eSisa.textContent = 'Rp ' + Math.round(sisa).toLocaleString('id-ID');
  };
  window.Views.resetVamNotaForm = function () {
    _vamEditingId = '';
    App.rerenderActive();
  };
  window.Views.filterVamNotas = function (q) {
    _vamSearch = String(q || '').trim();
    App.rerenderActive();
  };
  window.Views.editVamNota = function (id) {
    _vamEditingId = id;
    App.rerenderActive();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  window.Views.runManualBackup = async function () {
    App.toast('Membuat salinan backup spreadsheet ke Google Drive...', 'info');
    try {
      const res = await API.call('admin.runBackup', {});
      if (res && res.success && res.data) {
        App.toast('Backup berhasil: ' + (res.data.name || 'Selesai'), 'ok');
        if (res.data.url && confirm('Backup tersimpan di Google Drive ("' + res.data.name + '"). Buka folder/file backup sekarang?')) {
          window.open(res.data.url, '_blank', 'noopener');
        }
      } else {
        App.toast((res && res.message) || 'Backup hanya tersedia setelah backend GAS terbaru di-deploy.', 'warn');
      }
    } catch (e) {
      App.toast('Gagal menjalankan backup: ' + (e && e.message || ''), 'err');
    }
  };

  window.Views.syncVamNotasFromServer = async function (silent) {
    try {
      let raw = null;
      if (API.isLive && Store.token) {
        try {
          const resApp = await API.call('app.bootstrap', {}, { silent: true });
          if (resApp && resApp.success && resApp.data && resApp.data.settings) {
            raw = resApp.data.settings.VAM_NOTAS_JSON;
          }
        } catch (e1) {}
      }
      if (raw === undefined || raw === null) {
        const gasUrl = (window.SIMHUMAS_CONFIG && window.SIMHUMAS_CONFIG.GAS_URL || '').trim();
        if (!gasUrl) return;
        const resp = await fetch(gasUrl + '?action=public.bootstrap&_t=' + Date.now(), { redirect: 'follow' });
        const json = await resp.json();
        raw = json && json.data && json.data.settings && json.data.settings.VAM_NOTAS_JSON;
      }
      if (raw !== undefined && raw !== null) {
        const arr = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw;
        if (Array.isArray(arr)) {
          saveVamNotas(arr);
          App.rerenderActive();
          if (!silent) App.toast('Daftar nota disinkronkan dari server (' + arr.length + ' nota).', 'ok');
        }
      }
    } catch (e) {
      if (!silent) App.toast('Gagal menyinkronkan dari server.', 'err');
    }
  };
  window.Views.markVamNotaLunas = async function (id) {
    const list = getVamNotas();
    const idx = list.findIndex(x => x.id === id);
    if (idx < 0) return;
    list[idx] = Object.assign({}, list[idx], { status: 'Lunas', updated_at: new Date().toISOString() });
    saveVamNotas(list);
    App.rerenderActive();
    App.toast('Status nota ' + list[idx].nomor + ' diubah menjadi LUNAS!', 'ok');
    try {
      await API.call('admin.savePublicSettings', { VAM_NOTAS_JSON: JSON.stringify(list) });
    } catch (e) {
      App.toast('Gagal menyimpan status ke server: ' + (e && e.message || ''), 'err');
    }
  };
  window.Views.deleteVamNota = async function (id) {
    if (!confirm('Hapus nota ini dari riwayat?')) return;
    const list = getVamNotas().filter(x => x.id !== id);
    saveVamNotas(list);
    if (_vamEditingId === id) _vamEditingId = '';
    App.rerenderActive();
    App.toast('Nota dihapus.', 'ok');
    try {
      await API.call('admin.savePublicSettings', { VAM_NOTAS_JSON: JSON.stringify(list) });
    } catch (e) {}
  };
  window.Views.copyVamCurrentLink = async function () {
    const nota = readVamNotaFromForm();
    if (!nota.klien || !nota.items.length) return App.toast('Isi nama klien dan minimal 1 item jasa terlebih dahulu.', 'warn');
    const url = await getVamNotaUrlAsync(nota);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => App.toast('Link Nota Digital disalin!', 'ok')).catch(() => prompt('Salin link nota:', url));
    } else {
      prompt('Salin link nota:', url);
    }
  };
  window.Views.copyVamNotaById = async function (id) {
    const nota = getVamNotas().find(x => x.id === id);
    if (!nota) return;
    const url = await getVamNotaUrlAsync(nota);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => App.toast('Link Nota Digital disalin!', 'ok')).catch(() => prompt('Salin link nota:', url));
    } else {
      prompt('Salin link nota:', url);
    }
  };
  function makeCrispQrImgHtml(text, displayPx) {
    try {
      if (typeof qrcode !== 'function') return '';
      const qr = qrcode(0, 'L');
      qr.addData(String(text));
      qr.make();
      const n = qr.getModuleCount();
      const q = 4;
      const tot = n + q * 2;
      const scale = Math.max(8, Math.ceil(720 / tot));
      const px = tot * scale;
      const c = document.createElement('canvas');
      c.width = px;
      c.height = px;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, px, px);
      ctx.fillStyle = '#000000';
      for (let r = 0; r < n; r++) {
        for (let col = 0; col < n; col++) {
          if (qr.isDark(r, col)) ctx.fillRect((col + q) * scale, (r + q) * scale, scale, scale);
        }
      }
      const dataUrl = c.toDataURL('image/png');
      return `<img src="${dataUrl}" alt="QR Code" width="${displayPx}" height="${displayPx}" style="width:${displayPx}px;height:${displayPx}px;display:block;"/>`;
    } catch (e) {
      return (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(text, displayPx, '#000000') : '';
    }
  }
  window.Views.openVamNotaPrintable = async function (nota) {
    const fullUrl = await getVamNotaUrlAsync(nota);
    const sigUrl = getVamSigVerifyUrl(nota);
    const fullQrSvg = makeCrispQrImgHtml(fullUrl, 68);
    const sigQrSvg = makeCrispQrImgHtml(sigUrl, 112);
    const logoUrl = (location.origin && location.origin !== 'null' ? location.origin + '/' : '') + 'assets/vam-logo.png';

    let subtotal = 0;
    const rowsHtml = (nota.items || []).map((it, idx) => {
      const q = Number(it.qty) || 0;
      const h = Number(it.harga) || 0;
      const line = q * h;
      subtotal += line;
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${esc(it.desc)}</strong></td>
          <td style="text-align:center;white-space:nowrap;">${q} ${esc(it.sat || 'Paket')}</td>
          <td style="text-align:right;white-space:nowrap;">Rp ${Math.round(h).toLocaleString('id-ID')}</td>
          <td style="text-align:right;white-space:nowrap;"><strong>Rp ${Math.round(line).toLocaleString('id-ID')}</strong></td>
        </tr>`;
    }).join('');
    const dis = Number(nota.diskon) || 0;
    const pjk = Number(nota.pajak) || 0;
    const dp = Number(nota.dp) || 0;
    const grand = Math.max(0, subtotal - dis + pjk);
    const sisa = Math.max(0, grand - dp);
    const st = nota.status || 'Belum Lunas';
    const stBg = st === 'Lunas' ? '#D1FAE5' : (st.indexOf('DP') > -1 ? '#FEF3C7' : '#FFE4E6');
    const stCol = st === 'Lunas' ? '#065F46' : (st.indexOf('DP') > -1 ? '#92400E' : '#9F1239');

    const styles = `
      .vam-doc{font-family:'Segoe UI',system-ui,sans-serif;color:#0F172A;font-size:12.5px;line-height:1.45;}
      .vam-head{background:linear-gradient(135deg,#091322 0%,#13294B 100%);color:#fff;padding:18px 22px;border-radius:10px 10px 0 0;border-bottom:4px solid #F59E0B;display:flex;justify-content:space-between;align-items:center;gap:14px;}
      .vam-brand-row{display:flex;align-items:center;gap:12px;}
      .vam-logo-badge{background:#fff;padding:5px 9px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
      .vam-logo-badge img{height:34px;width:auto;display:block;}
      .vam-brand{font-size:19px;font-weight:800;letter-spacing:.6px;margin:0;}
      .vam-sub{font-size:10.5px;color:#CBD5E1;margin-top:3px;}
      .vam-badge-wrap{text-align:right;}
      .vam-inv-lbl{font-size:10px;letter-spacing:1.6px;color:#FBBF24;font-weight:700;}
      .vam-inv-no{font-size:14px;font-weight:800;margin-top:2px;}
      .vam-st{display:inline-block;margin-top:5px;padding:3px 9px;border-radius:999px;font-size:10px;font-weight:800;text-transform:uppercase;background:${stBg};color:${stCol};}
      .vam-body{border:1px solid #E2E8F0;border-top:none;border-radius:0 0 10px 10px;padding:18px 22px;background:#fff;}
      .vam-info{display:flex;justify-content:space-between;gap:16px;padding-bottom:14px;margin-bottom:14px;border-bottom:1px dashed #CBD5E1;}
      .vam-lbl{font-size:10px;text-transform:uppercase;letter-spacing:.9px;color:#64748B;font-weight:700;margin-bottom:3px;}
      .vam-tbl{width:100%;border-collapse:collapse;margin-bottom:16px;}
      .vam-tbl th{background:#F8FAFC;color:#334155;font-size:10.5px;text-transform:uppercase;padding:8px 10px;border-top:1px solid #E2E8F0;border-bottom:1.5px solid #CBD5E1;text-align:left;}
      .vam-tbl td{padding:9px 10px;border-bottom:1px solid #F1F5F9;font-size:12px;}
      .vam-bot{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;}
      .vam-box{flex:1;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:11px 13px;font-size:11.5px;}
      .vam-sum{width:270px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:11px 13px;}
      .vam-srow{display:flex;justify-content:space-between;font-size:12px;padding:3px 0;}
      .vam-stot{display:flex;justify-content:space-between;font-size:14.5px;font-weight:800;color:#0B1628;border-top:1.5px solid #CBD5E1;margin-top:6px;padding-top:7px;}
      .vam-sig-row{display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px;padding-top:14px;border-top:1px solid #E2E8F0;gap:16px;}
      .vam-sig-card{text-align:center;min-width:200px;}
      .vam-sig-qr{width:116px;height:116px;margin:6px auto;padding:0;background:transparent;display:flex;align-items:center;justify-content:center;}
      .vam-sig-qr svg,.vam-sig-qr img{width:112px;height:112px;display:block;}
    `;
    const bodyHtml = `
      <div class="vam-doc">
        <div class="vam-head">
          <div class="vam-brand-row">
            <div class="vam-logo-badge"><img src="${esc(logoUrl)}" alt="VAM Creative Agency"/></div>
            <div>
              <div class="vam-brand">VAM ENTERTAINMENT</div>
              <div class="vam-sub">Creative Media • Event Production • Photobooth • Tour Wisata</div>
            </div>
          </div>
          <div class="vam-head-right">
            <div class="vam-badge-wrap">
              <div class="vam-inv-lbl">INVOICE / NOTA TAGIHAN</div>
              <div class="vam-inv-no">${esc(nota.nomor)}</div>
              <span class="vam-st">${esc(st)}</span>
            </div>
          </div>
        </div>
        <div class="vam-body">
          <div class="vam-info">
            <div>
              <div class="vam-lbl">Ditagihkan Kepada</div>
              <div style="font-size:14.5px;font-weight:800;">${esc(nota.klien)}</div>
              ${nota.hp ? `<div style="font-size:11.5px;color:#475569;">Telp/WA: ${esc(nota.hp)}</div>` : ''}
              ${nota.alamat ? `<div style="font-size:11.5px;color:#475569;">${esc(nota.alamat)}</div>` : ''}
            </div>
            <div style="text-align:right;font-size:12px;">
              <div><span style="color:#64748B;">Tanggal Terbit:</span> <strong>${esc(nota.tanggal)}</strong></div>
              ${nota.jatuh_tempo ? `<div><span style="color:#64748B;">Jatuh Tempo:</span> <strong>${esc(nota.jatuh_tempo)}</strong></div>` : ''}
              <div><span style="color:#64748B;">Mata Uang:</span> <strong>IDR (Rupiah)</strong></div>
            </div>
          </div>

          <table class="vam-tbl">
            <thead>
              <tr>
                <th style="width:36px;text-align:center;">No</th>
                <th>Deskripsi Jasa / Layanan</th>
                <th style="width:95px;text-align:center;">Qty</th>
                <th style="width:120px;text-align:right;">Harga Satuan</th>
                <th style="width:125px;text-align:right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          <div class="vam-bot">
            <div class="vam-box">
              <div class="vam-lbl">Informasi Pembayaran &amp; Catatan</div>
              ${nota.bank ? `<div><strong>Bank:</strong> ${esc(nota.bank)}</div>` : ''}
              ${nota.rek ? `<div><strong>No. Rek:</strong> ${esc(nota.rek)}${nota.an ? (' a.n. <b>' + esc(nota.an) + '</b>') : ''}</div>` : ''}
              <div style="margin-top:6px;color:#475569;">${esc(nota.catatan || 'Terima kasih atas kepercayaan Anda bekerja sama dengan VAM Entertainment.')}</div>
            </div>
            <div class="vam-sum">
              <div class="vam-srow"><span>Subtotal Layanan</span><strong>Rp ${Math.round(subtotal).toLocaleString('id-ID')}</strong></div>
              ${dis ? `<div class="vam-srow"><span>Diskon</span><strong style="color:#059669;">- Rp ${Math.round(dis).toLocaleString('id-ID')}</strong></div>` : ''}
              ${pjk ? `<div class="vam-srow"><span>Biaya Lain / Pajak</span><strong>Rp ${Math.round(pjk).toLocaleString('id-ID')}</strong></div>` : ''}
              <div class="vam-stot"><span>Total Tagihan</span><span>Rp ${Math.round(grand).toLocaleString('id-ID')}</span></div>
              ${dp ? `<div class="vam-srow" style="margin-top:4px;"><span>DP / Dibayar</span><strong>- Rp ${Math.round(dp).toLocaleString('id-ID')}</strong></div>
              <div class="vam-srow" style="color:#B45309;font-weight:800;"><span>Sisa Tagihan</span><span>Rp ${Math.round(sisa).toLocaleString('id-ID')}</span></div>` : ''}
            </div>
          </div>

          <div class="vam-sig-row">
            <div style="font-size:10.5px;color:#64748B;max-width:390px;">
              <strong>Dokumen Sah Elektronik:</strong><br/>
              Nota ini diterbitkan resmi dan disahkan dengan tanda tangan elektronik QR oleh <strong>VAM Entertainment</strong>. Pindai QR di pojok kiri bawah untuk membuka nota digital, atau QR tanda tangan untuk verifikasi keaslian.
            </div>
            <div class="vam-sig-card">
              <div style="font-size:11.5px;font-weight:600;color:#334155;">Hormat Kami, VAM Entertainment</div>
              <div class="vam-sig-qr">${sigQrSvg}</div>
              <div style="font-size:9.5px;color:#059669;font-weight:700;margin-bottom:2px;">✓ Ditandatangani secara elektronik oleh</div>
              <div style="font-size:13px;font-weight:800;text-decoration:underline;text-underline-offset:3px;">${esc(nota.sig || 'Fahmi Adzani')}</div>
              <div style="font-size:10.5px;color:#64748B;margin-top:2px;">${esc(nota.jbt || 'Founder & Creative Director — VAM Entertainment')}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    Views.openPrintableDoc({
      titleLabel: 'Nota Tagihan VAM Entertainment — ' + (nota.nomor || ''),
      docNomor: nota.nomor || '',
      fullQrSvg: fullQrSvg,
      styles: styles,
      bodyHtml: bodyHtml,
      extraPrintBg: '.vam-head,.vam-st,.vam-tbl th,.vam-box,.vam-sum'
    });
  };
  window.Views.previewVamNotaById = function (id) {
    const nota = getVamNotas().find(x => x.id === id);
    if (!nota) return;
    Views.openVamNotaPrintable(nota);
  };
  window.Views.submitVamNota = async function (e) {
    e.preventDefault();
    const nota = readVamNotaFromForm();
    if (!nota.klien) return App.toast('Nama klien wajib diisi.', 'warn');
    if (!nota.items.length) return App.toast('Isi minimal 1 item jasa.', 'warn');

    saveVamProfile({ bank: nota.bank, rek: nota.rek, an: nota.an, sig: nota.sig, jbt: nota.jbt });
    const list = getVamNotas();
    const idx = list.findIndex(x => x.id === nota.id);
    if (idx >= 0) list[idx] = nota;
    else list.push(nota);
    saveVamNotas(list);

    try {
      const res = await API.call('admin.savePublicSettings', { VAM_NOTAS_JSON: JSON.stringify(list) });
      if (res && res.success && res.data && Array.isArray(res.data.updated) && res.data.updated.indexOf('VAM_NOTAS_JSON') > -1) {
        nota._serverSynced = true;
      } else {
        App.toast('Info: Deploy ulang 01_Config_DB.gs di GAS agar QR memakai link super pendek.', 'warn');
      }
    } catch (err) {}

    _vamEditingId = '';
    App.rerenderActive();
    App.toast('Nota ' + nota.nomor + ' berhasil diterbitkan!', 'ok');
    Views.openVamNotaPrintable(nota);
  };
})();
