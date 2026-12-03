/**
 * ============================================================================
 * SIM-HUMAS — Views: Beranda, Portal App Launcher, Login, Servicedesk,
 *             Ajukan Layanan (8 Formulir), & Daftar/Detail Tiket
 * ============================================================================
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
    if (/menunggu|proses|berjalan|ringan|hari ini|dalam pengerjaan|antrean/i.test(s)) return '<span class="pill pill-warn">' + esc(s) + '</span>';
    if (/ditolak|urgent|berat|sedang|prioritas|pemeliharaan/i.test(s)) return '<span class="pill pill-err">' + esc(s) + '</span>';
    return '<span class="pill pill-info">' + esc(s) + '</span>';
  }
  window.UIHelpers = { esc: esc, statusPill: statusPill };

  // --------------------------------------------------------------------------
  // 1. BERANDA PUBLIK (Sesuai Stitch #1: Beranda Desktop)
  // --------------------------------------------------------------------------
  window.Views.beranda = function () {
    const d = Store.data;
    const u = Store.user;
    const suratCount = 1280 + d.arsip.length;
    const ruangCount = 36 + d.fasilitas.length;
    return `
      <div class="container">
        <div class="hero-banner" style="border-radius:16px 16px 0 0;">
          <span class="hero-badge"><span style="width:8px;height:8px;border-radius:50%;background:var(--gold);display:inline-block;"></span> PORTAL LAYANAN TERPADU</span>
          <h1>Layanan Surat dan Fasilitas Kampus</h1>
          <p>Ajukan surat resmi, izin kegiatan kemahasiswaan, permintaan desain media, serta peminjaman ruangan dan peralatan kampus dalam satu pintu yang transparan dan terukur.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <a href="#/ajukan" class="btn btn-gold">${icon('file-plus')} Ajukan Surat &amp; Layanan</a>
            <a href="#/booking" class="btn btn-white">${icon('calendar-check')} Cek Ketersediaan</a>
            <a href="#/portal" class="btn btn-outline" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.28);">${icon('grid')} Buka App Launcher</a>
          </div>
        </div>
        <div class="quick-bar mb-24">
          <div class="quick-links">
            <a href="#/servicedesk" class="quick-link">${icon('headset')} Layanan</a>
            <a href="#/manajemen" class="quick-link">${icon('check-square')} Tugas</a>
            <a href="#/booking" class="quick-link">${icon('calendar-check')} Booking</a>
            <a href="#/laporan" class="quick-link">${icon('bar-chart')} Laporan</a>
            <a href="#/inventaris" class="quick-link">${icon('box')} Inventaris</a>
          </div>
          ${u
            ? `<a href="#/portal" class="btn btn-gold btn-sm">${icon('grid')} Ruang Kerja ${esc(u.nama)}</a>`
            : `<a href="#/login" class="btn btn-gold btn-sm">${icon('log-in')} Masuk dengan akun kampus</a>`}
        </div>

        <div class="sec-head">
          <div>
            <h2 class="sec-title">Layanan Utama Kampus</h2>
            <p class="page-sub" style="margin-top:4px;">Pilih layanan untuk memulai pengajuan atau pantau status tiket secara langsung.</p>
          </div>
          <a href="#/servicedesk" class="btn btn-outline btn-sm">Semua 8 Layanan ${icon('arrow-right')}</a>
        </div>

        <div class="grid grid-4 mb-24">
          ${[
            { no: '01', ico: 'mail', title: 'Surat dan Undangan', desc: 'Permohonan surat keterangan aktif, pengantar penelitian, dan undangan resmi unit kerja.', act: 'Surat dan Undangan' },
            { no: '02', ico: 'shield-check', title: 'Izin Kegiatan & Liputan', desc: 'Pengajuan izin penyelenggaraan seminar, lokakarya, dokumentasi, dan publikasi berita.', act: 'Dokumentasi Kegiatan' },
            { no: '03', ico: 'building', title: 'Peminjaman Ruangan', desc: 'Cek jadwal dan reservasi ruang kuliah umum, auditorium, serta ruang rapat fakultas.', act: 'Peminjaman Ruangan' },
            { no: '04', ico: 'box', title: 'Peminjaman Alat & Desain', desc: 'Peminjaman proyektor, tata suara, perangkat konferensi, serta permintaan desain media.', act: 'Permintaan Desain' }
          ].map(c => `
            <div class="card card-hover" style="border-top:3px solid var(--gold);display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                  <span class="drop-ico bg-navy-soft">${icon(c.ico)}</span>
                  <span class="tabular" style="font-size:12px;font-weight:700;color:var(--text-muted);">${c.no}</span>
                </div>
                <h3 style="margin:0 0 6px;font-size:16px;">${c.title}</h3>
                <p style="margin:0;font-size:13px;color:var(--text-secondary);">${c.desc}</p>
              </div>
              <a href="#/ajukan?jenis=${encodeURIComponent(c.act)}" style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13px;color:var(--navy);padding-top:10px;border-top:1px solid var(--border-light);">
                <span>Pilih Layanan</span> ${icon('arrow-right')}
              </a>
            </div>
          `).join('')}
        </div>

        <div class="grid grid-1-2">
          <div class="card">
            <h2 class="sec-title mb-16">Kinerja Layanan</h2>
            <div style="display:flex;align-items:center;gap:18px;margin-bottom:16px;">
              <svg width="78" height="78" viewBox="0 0 80 80" style="flex-shrink:0;">
                <circle cx="40" cy="40" r="32" fill="none" stroke="var(--bg-muted)" stroke-width="8"/>
                <circle cx="40" cy="40" r="32" fill="none" stroke="var(--gold)" stroke-width="8" stroke-dasharray="185 201" stroke-linecap="round" transform="rotate(-90 40 40)"/>
                <text x="40" y="45" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">92%</text>
              </svg>
              <div>
                <strong style="font-size:15px;">Penyelesaian Tepat Waktu</strong>
                <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-secondary);">Rata-rata waktu verifikasi surat dan fasilitas kurang dari 1×24 jam kerja.</p>
              </div>
            </div>
            <div class="grid grid-2">
              <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;">
                <small style="color:var(--text-muted);display:block;">Surat Terbit</small>
                <strong class="tabular" style="font-size:20px;">${suratCount.toLocaleString('id-ID')}</strong>
              </div>
              <div style="background:var(--bg-subtle);padding:12px;border-radius:10px;">
                <small style="color:var(--text-muted);display:block;">Fasilitas Aktif</small>
                <strong class="tabular" style="font-size:20px;">${ruangCount} Unit</strong>
              </div>
            </div>
          </div>

          <div class="card card-navy" style="display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
              <div>
                <small style="color:var(--gold);font-weight:700;letter-spacing:0.05em;">AKSES TERINTEGRASI SSO</small>
                <h2 style="margin:6px 0;font-size:24px;">Siap Mengajukan Layanan?</h2>
                <p style="margin:0;color:rgba(255,255,255,0.8);max-width:440px;">Masuk menggunakan akun kampus Anda untuk melacak status pengajuan secara real-time dan mengunduh surat bertanda tangan elektronik.</p>
              </div>
              <a href="${u ? '#/tiket' : '#/login'}" class="btn btn-gold">${icon('user')} ${u ? 'Pantau Tiket Saya' : 'Masuk dengan akun kampus'}</a>
            </div>
            <div class="grid grid-3">
              <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:10px;display:flex;align-items:center;gap:8px;">
                <span class="pill pill-ok">Disetujui</span> <span style="font-size:12.5px;">Auditorium Utama</span>
              </div>
              <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:10px;display:flex;align-items:center;gap:8px;">
                <span class="pill pill-info">Ditinjau</span> <span style="font-size:12.5px;">Surat Izin Riset</span>
              </div>
              <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:10px;display:flex;align-items:center;gap:8px;">
                <span class="pill pill-warn">Menunggu</span> <span style="font-size:12.5px;">Proyektor &amp; Audio</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  // --------------------------------------------------------------------------
  // 2. PORTAL UTAMA / APP LAUNCHER (Sesuai Stitch #11 + Referensi THE HUB)
  // --------------------------------------------------------------------------
  window.Views.portal = function () {
    const d = Store.data;
    const u = Store.user || { nama: 'Kepala Unit', role: 'Kepala Unit' };
    const tiketBaru = d.tiket.filter(t => t.status === 'Menunggu' || t.status === 'Ditinjau').length;
    const kontenAktif = d.konten.length;
    const asetCount = 244 + d.inventaris.length;
    const perbaikanAktif = d.perbaikan.filter(p => p.status !== 'Selesai').length;

    const tiles = [
      { route: 'dasbor', ico: 'grid', bg: 'bg-blue-soft', title: 'Dashboard', sub: 'Ruang kerja keputusan', badge: tiketBaru },
      { route: 'media', ico: 'clapperboard', bg: 'bg-blue-soft', title: 'Media Center', sub: 'Kalender & produksi', badge: kontenAktif },
      { route: 'humas', ico: 'megaphone', bg: 'bg-teal-soft', title: 'Humas Center', sub: 'Berita & relasi media' },
      { route: 'inventaris', ico: 'building', bg: 'bg-green-soft', title: 'Sarpras', sub: 'Inventaris & QR Aset' },
      { route: 'dam', ico: 'images', bg: 'bg-rose-soft', title: 'Digital Assets', sub: 'Galeri foto & template' },
      { route: 'analytics', ico: 'trending-up', bg: 'bg-gold-soft', title: 'Media Analytics', sub: 'Performa kanal digital' },
      { route: 'servicedesk', ico: 'headset', bg: 'bg-blue-soft', title: 'Helpdesk', sub: 'Layanan satu pintu', badge: tiketBaru },
      { route: 'manajemen', ico: 'check-square', bg: 'bg-green-soft', title: 'Manajemen Tugas', sub: 'Tugas, RKA & KPI' },
      { route: 'booking', ico: 'calendar-check', bg: 'bg-gold-soft', title: 'Booking Ruangan', sub: 'Jadwal & ketersediaan' },
      { route: 'procurement', ico: 'wallet', bg: 'bg-gold-soft', title: 'Pengadaan', sub: '6 tahap & vendor' },
      { route: 'arsip', ico: 'folder-archive', bg: 'bg-navy-soft', title: 'E-Arsip', sub: 'Surat keluar digital' },
      { route: 'laporan', ico: 'bar-chart', bg: 'bg-blue-soft', title: 'Laporan Kinerja', sub: 'Grafik & Excel/PDF' }
    ];

    const ann = d.pengumuman[0] || { judul: 'Selamat Datang di SIM-HUMAS', penulis: 'Tim Pengelola', tanggal: 'Hari ini', isi: 'Semua modul layanan kini terhubung dalam satu portal.', praise: 12 };

    return `
      <div class="container">
        <div class="hero-banner mb-24" style="display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;">
          <div>
            <span class="hero-badge hero-badge-gold">${icon('shield-check')} PORTAL KERJA TERPADU</span>
            <h1>Selamat datang, ${esc(u.nama)}!</h1>
            <p>Kelola pekerjaan, layanan, publikasi, dan fasilitas kampus dalam satu platform terpadu. Peran aktif: <strong>${esc(u.role)}</strong>.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a href="#/dasbor" class="btn btn-gold">${icon('grid')} Dashboard Operasional Kampus</a>
              <a href="#/maintenance" class="btn btn-white">${icon('wrench')} Papan Pemeliharaan (${perbaikanAktif})</a>
            </div>
          </div>
          <div style="background:rgba(0,20,41,0.5);border:1px solid rgba(255,255,255,0.16);border-radius:14px;padding:18px 22px;display:flex;align-items:center;gap:18px;min-width:265px;">
            <div>
              <small style="letter-spacing:0.06em;font-weight:700;color:rgba(255,255,255,0.68);">STATUS SISTEM</small>
              <div style="font-size:17px;font-weight:800;margin:2px 0;">Operasional Normal</div>
              <small style="color:var(--gold);">12 Modul Terhubung</small>
            </div>
            <svg width="58" height="58" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="25" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6"/>
              <circle cx="32" cy="32" r="25" fill="none" stroke="#F5C443" stroke-width="6" stroke-dasharray="152 157" stroke-linecap="round" transform="rotate(-90 32 32)"/>
              <text x="32" y="36" text-anchor="middle" font-size="13" font-weight="800" fill="#FFFFFF">98%</text>
            </svg>
          </div>
        </div>

        <div class="sec-head">
          <h2 class="sec-title">Ringkasan Aktivitas</h2>
          <small style="color:var(--text-muted);">Pembaruan terkini hari ini</small>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card card-hover" onclick="App.go('tiket')" style="cursor:pointer;">
            <div class="stat-top"><span class="stat-label">Permintaan Masuk</span><span class="drop-ico bg-blue-soft">${icon('ticket')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${d.tiket.length + 7}</span><span class="pill pill-info">Baru</span></div>
          </div>
          <div class="card stat-card card-hover" onclick="App.go('media')" style="cursor:pointer;">
            <div class="stat-top"><span class="stat-label">Konten Diproses</span><span class="drop-ico bg-gold-soft">${icon('clapperboard')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${kontenAktif + 3}</span><span class="pill pill-warn">Berjalan</span></div>
          </div>
          <div class="card stat-card card-hover" onclick="App.go('inventaris')" style="cursor:pointer;">
            <div class="stat-top"><span class="stat-label">Inventaris Aset</span><span class="drop-ico bg-green-soft">${icon('box')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${asetCount}</span><span class="pill pill-ok">Terdata</span></div>
          </div>
          <div class="card stat-card card-hover" onclick="App.go('maintenance')" style="cursor:pointer;">
            <div class="stat-top"><span class="stat-label">Perbaikan Tertunda</span><span class="drop-ico bg-rose-soft">${icon('wrench')}</span></div>
            <div class="stat-bot"><span class="stat-val tabular">${perbaikanAktif}</span><span class="pill pill-err">Prioritas</span></div>
          </div>
        </div>

        <div class="sec-head">
          <h2 class="sec-title">Aplikasi Saya</h2>
          <div style="display:flex;align-items:center;gap:10px;">
            <input type="search" class="input" id="portalTileSearch" placeholder="Cari modul cepat..." style="height:36px;width:210px;" oninput="Views.filterPortalTiles(this.value)" />
            <small style="color:var(--text-muted);">12 Modul Layanan</small>
          </div>
        </div>

        <div class="grid grid-4 app-tile-grid-mobile mb-24" id="portalTilesGrid">
          ${tiles.map(t => `
            <a href="#/${t.route}" class="app-tile" data-tile="${esc(t.title.toLowerCase() + ' ' + t.sub.toLowerCase())}">
              ${t.badge ? `<span class="tile-badge">${t.badge}</span>` : ''}
              <span class="app-tile-ico ${t.bg}">${icon(t.ico)}</span>
              <div><strong>${t.title}</strong><small style="display:block;margin-top:2px;">${t.sub}</small></div>
            </a>
          `).join('')}
        </div>

        <!-- Intranet Hub Widgets (THE HUB): Pengumuman, Agenda & Umpan Balik -->
        <div class="grid grid-3">
          <div class="card">
            <h2 class="sec-title mb-16">Kabar &amp; Apresiasi Unit</h2>
            <div style="font-weight:700;margin-bottom:4px;">${esc(ann.judul)}</div>
            <small style="color:var(--text-muted);display:block;margin-bottom:10px;">${esc(ann.penulis)} • ${esc(ann.tanggal)}</small>
            <p style="margin:0 0 14px;color:var(--text-secondary);font-size:13px;">${esc(ann.isi)}</p>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.praiseAnn()">
              ${icon('check-circle')} Beri Apresiasi (<span id="annPraiseNum">${ann.praise || 18}</span>)
            </button>
          </div>

          <div class="card">
            <h2 class="sec-title mb-16">Agenda Terdekat</h2>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${d.kegiatan.map(k => `
                <div style="background:var(--bg-subtle);padding:10px 12px;border-radius:9px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <strong style="font-size:13px;display:block;">${esc(k.nama)}</strong>
                    <small style="color:var(--text-muted);">${esc(k.lokasi)} • ${esc(k.tanggal)}</small>
                  </div>
                  ${statusPill(k.status)}
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <h2 class="sec-title mb-16">Umpan Balik Cepat</h2>
            <form onsubmit="Views.submitFeedback(event)">
              <textarea class="textarea mb-16" id="fbText" placeholder="Ada kebutuhan modul atau masukan untuk portal SIM-HUMAS? Sampaikan di sini..." required></textarea>
              <button type="submit" class="btn btn-gold btn-sm btn-block">${icon('mail')} Kirim Masukan</button>
            </form>
          </div>
        </div>
      </div>
    `;
  };

  window.Views.filterPortalTiles = function (q) {
    const s = String(q || '').toLowerCase().trim();
    document.querySelectorAll('#portalTilesGrid .app-tile').forEach(function (el) {
      el.style.display = (!s || el.getAttribute('data-tile').indexOf(s) > -1) ? '' : 'none';
    });
  };

  window.Views.praiseAnn = function () {
    Store.mutate(function (s) {
      if (s.pengumuman[0]) s.pengumuman[0].praise = (s.pengumuman[0].praise || 18) + 1;
    });
    const el = document.getElementById('annPraiseNum');
    if (el) el.textContent = Store.data.pengumuman[0].praise;
    App.toast('Apresiasi terkirim untuk tim unit!', 'ok');
  };

  window.Views.submitFeedback = function (e) {
    e.preventDefault();
    const ta = document.getElementById('fbText');
    const pesan = ta.value.trim();
    if (!pesan) return;
    ta.value = '';
    App.toast('Terima kasih! Masukan Anda langsung dicatat.', 'ok');
    API.call('umpanBalik.create', { pesan: pesan }).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 3. LOGIN & REGISTRASI (Sesuai Stitch #16 + Akses Darurat R4/R9)
  // --------------------------------------------------------------------------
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
              <div class="page-eyebrow" style="color:var(--gold);">PORTAL TERPADU</div>
              <h1 style="margin:6px 0 10px;font-size:26px;line-height:1.25;">Akses Layanan Administrasi &amp; Sarpras Kampus</h1>
              <p style="margin:0;color:rgba(255,255,255,0.78);font-size:13.5px;">Satu pintu terintegrasi untuk pengajuan surat, peminjaman fasilitas, publikasi media, dan pemantauan kinerja unit.</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <small style="letter-spacing:0.06em;font-weight:700;color:rgba(255,255,255,0.6);">PEMISAHAN HAK AKSES PORTAL</small>
              <div class="role-card-mini">
                <span class="drop-ico" style="background:var(--gold);color:var(--navy-deep);">${icon('user')}</span>
                <div><strong style="font-size:13px;display:block;">Umum / Mahasiswa / Dosen</strong><small>Layanan publik, surat resmi, booking &amp; pelacakan tiket.</small></div>
              </div>
              <div class="role-card-mini">
                <span class="drop-ico" style="background:rgba(255,255,255,0.16);color:#fff;">${icon('users')}</span>
                <div><strong style="font-size:13px;display:block;">Tim Bidang &amp; Teknisi</strong><small>Operasional Media Center, Humas Center, &amp; Sarpras.</small></div>
              </div>
              <div class="role-card-mini">
                <span class="drop-ico" style="background:rgba(255,255,255,0.16);color:#fff;">${icon('bar-chart')}</span>
                <div><strong style="font-size:13px;display:block;">Kepala Unit &amp; Super Admin</strong><small>Monitoring eksekutif, keputusan konflik, &amp; evaluasi KPI.</small></div>
              </div>
            </div>
          </div>

          <div class="login-right">
            <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:4px;border-radius:10px;gap:4px;">
              <button type="button" class="btn btn-navy btn-sm" id="tabLoginBtn" onclick="Views.switchAuthTab('login')">${icon('log-in')} Masuk (Login)</button>
              <button type="button" class="btn btn-outline btn-sm" style="border:none;background:transparent;" id="tabRegBtn" onclick="Views.switchAuthTab('reg')">${icon('plus')} Daftar Mahasiswa</button>
            </div>

            <div id="authLoginPane">
              <h2 style="margin:0 0 4px;">Selamat Datang Kembali</h2>
              <p style="margin:0 0 16px;color:var(--text-secondary);font-size:13px;">Pilih metode masuk yang paling nyaman untuk mengakses akun Anda.</p>

              <div class="tab-bar mb-16">
                <button type="button" class="tab-btn active" id="modePinBtn" onclick="Views.switchLoginMode('pin')">Login Cepat (NIM + PIN)</button>
                <button type="button" class="tab-btn" id="modePassBtn" onclick="Views.switchLoginMode('password')">Email + Password</button>
                <button type="button" class="tab-btn" id="modeDaruratBtn" onclick="Views.switchLoginMode('emergency')">Akses Darurat</button>
              </div>

              <form onsubmit="Views.doLogin(event)">
                <input type="hidden" id="loginModeVal" value="pin" />
                <div class="form-group">
                  <label class="form-label" id="loginIdLabel">Nomor Induk Mahasiswa (NIM) / Email</label>
                  <input type="text" class="input" id="loginId" placeholder="Contoh: 2023101045 atau kepala.unit@kampus.ac.id" value="kepala.unit@kampus.ac.id" required />
                </div>
                <div class="form-group">
                  <label class="form-label" id="loginSecLabel">PIN 6-Digit</label>
                  <input type="password" class="input" id="loginSecret" placeholder="Masukkan PIN 6 digit" value="123456" required />
                </div>
                <button type="submit" class="btn btn-gold btn-block mb-16" id="btnSubmitLogin">Masuk Sekarang ${icon('arrow-right')}</button>
              </form>

              <div style="text-align:center;color:var(--text-muted);font-size:12px;margin:14px 0;">— atau pilih peran cepat (UAT Mode Lokal) —</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
                ${['Super Admin','Kepala Unit','Staf Media','Staf Humas','Staf Sarpras','Teknisi','Mahasiswa'].map(r => `
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.quickDemoRole('${r}')">${r}</button>
                `).join('')}
              </div>
            </div>

            <div id="authRegPane" style="display:none;">
              <h2 style="margin:0 0 4px;">Daftar Akun Mahasiswa</h2>
              <p style="margin:0 0 16px;color:var(--text-secondary);font-size:13px;">Buat akun untuk mengajukan surat, booking fasilitas, dan melacak tiket.</p>
              <form onsubmit="Views.doRegister(event)">
                <div class="form-group"><label class="form-label">Nama Lengkap</label><input class="input" id="regNama" required placeholder="Nama sesuai KTM"/></div>
                <div class="grid grid-2">
                  <div class="form-group"><label class="form-label">NIM</label><input class="input" id="regNim" required placeholder="2023101045"/></div>
                  <div class="form-group"><label class="form-label">PIN 6 Digit</label><input type="password" maxlength="6" pattern="\\d{6}" class="input" id="regPin" required placeholder="6 angka"/></div>
                </div>
                <div class="form-group"><label class="form-label">Email Kampus</label><input type="email" class="input" id="regEmail" required placeholder="nama@student.kampus.ac.id"/></div>
                <div class="form-group"><label class="form-label">Program Studi / Organisasi</label><input class="input" id="regUnit" required placeholder="Contoh: BEM Fakultas Teknik"/></div>
                <button type="submit" class="btn btn-gold btn-block">${icon('check-circle')} Daftar &amp; Masuk</button>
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
    document.getElementById('tabLoginBtn').className = t === 'login' ? 'btn btn-navy btn-sm' : 'btn btn-outline btn-sm';
    document.getElementById('tabRegBtn').className = t === 'reg' ? 'btn btn-navy btn-sm' : 'btn btn-outline btn-sm';
  };

  window.Views.switchLoginMode = function (mode) {
    document.getElementById('loginModeVal').value = mode;
    ['modePinBtn','modePassBtn','modeDaruratBtn'].forEach(id => document.getElementById(id).classList.remove('active'));
    if (mode === 'pin') {
      document.getElementById('modePinBtn').classList.add('active');
      document.getElementById('loginIdLabel').textContent = 'Nomor Induk Mahasiswa (NIM) / Email';
      document.getElementById('loginSecLabel').textContent = 'PIN 6-Digit';
    } else if (mode === 'password') {
      document.getElementById('modePassBtn').classList.add('active');
      document.getElementById('loginIdLabel').textContent = 'Email Kampus';
      document.getElementById('loginSecLabel').textContent = 'Kata Sandi';
    } else {
      document.getElementById('modeDaruratBtn').classList.add('active');
      document.getElementById('loginIdLabel').textContent = 'Username Darurat';
      document.getElementById('loginSecLabel').textContent = 'Sandi Akses Darurat (Script Properties)';
      document.getElementById('loginId').value = 'darurat';
    }
  };

  window.Views.doLogin = async function (e) {
    e.preventDefault();
    const mode = document.getElementById('loginModeVal').value;
    const id = document.getElementById('loginId').value.trim();
    const sec = document.getElementById('loginSecret').value;
    try {
      const action = mode === 'emergency' ? 'auth.loginEmergency' : 'auth.login';
      const payload = mode === 'emergency' ? { username: id, password: sec } : { identifier: id, secret: sec, mode: mode };
      const res = await API.call(action, payload);
      if (!res.success) throw new Error(res.message);
      Store.setSession({ token: res.data.token, user: res.data.user });
      if (res.data.bootstrap) Store.mergeBootstrap(res.data.bootstrap);
      App.toast(res.message || 'Berhasil masuk!', 'ok');
      App.go('portal');
    } catch (err) {
      App.toast(err.message, 'err');
    }
  };

  window.Views.doRegister = async function (e) {
    e.preventDefault();
    try {
      const res = await API.call('auth.register', {
        nama: document.getElementById('regNama').value.trim(),
        nim_nip: document.getElementById('regNim').value.trim(),
        pin: document.getElementById('regPin').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        unit: document.getElementById('regUnit').value.trim()
      });
      if (!res.success) throw new Error(res.message);
      Store.setSession({ token: res.data.token, user: res.data.user });
      App.toast(res.message, 'ok');
      App.go('portal');
    } catch (err) {
      App.toast(err.message, 'err');
    }
  };

  window.Views.quickDemoRole = function (role) {
    Store.switchRoleDemo(role);
    App.toast('Berhasil masuk sebagai ' + role + ' (Mode UAT)', 'ok');
    App.go('portal');
  };

  // --------------------------------------------------------------------------
  // 4. SIM-HUMAS SERVICEDESK (Sesuai Stitch #23 + 8 Layanan PRD)
  // --------------------------------------------------------------------------
  window.Views.servicedesk = function () {
    const services = [
      { ico: 'palette', bg: 'bg-blue-soft', title: 'Permintaan Desain', desc: 'Poster, banner, flyer, feeds medsos & materi visual kegiatan.' },
      { ico: 'clapperboard', bg: 'bg-teal-soft', title: 'Dokumentasi Kegiatan', desc: 'Penugasan fotografer, videografer & liputan acara kampus.' },
      { ico: 'megaphone', bg: 'bg-gold-soft', title: 'Publikasi Berita', desc: 'Rilis berita portal kampus, press release & media sosial.' },
      { ico: 'wrench', bg: 'bg-rose-soft', title: 'Laporan Kerusakan', desc: 'Lapor kendala AC, proyektor, listrik, WiFi & sanitasi.' },
      { ico: 'building', bg: 'bg-green-soft', title: 'Peminjaman Ruangan', desc: 'Reservasi aula, ruang sidang, ruang rapat & laboratorium.' },
      { ico: 'box', bg: 'bg-blue-soft', title: 'Peminjaman Barang', desc: 'Proyektor, kamera, sound system & kendaraan operasional.' },
      { ico: 'shopping-cart', bg: 'bg-gold-soft', title: 'Pengajuan Barang', desc: 'Usulan pengadaan sarana & perlengkapan unit kerja.' },
      { ico: 'file-text', bg: 'bg-navy-soft', title: 'Surat dan Undangan', desc: 'Surat izin kegiatan, pengantar, dan layanan administrasi lainnya.' }
    ];
    const faqs = [
      { q: 'Apa itu SIM-HUMAS Servicedesk?', a: 'Pusat layanan terpadu satu pintu bagi sivitas akademika untuk mengajukan kebutuhan Media, Humas, dan Sarana Prasarana dengan nomor tiket, PIC, dan pelacakan status transparan.' },
      { q: 'Bagaimana cara melacak status tiket pengajuan saya?', a: 'Buka menu Layanan → Daftar & Pelacakan Tiket. Masukkan nomor tiket (misal SH-2026-0128) untuk melihat progres, penanggung jawab, hingga bukti penyelesaian.' },
      { q: 'Berapa lama estimasi penyelesaian permintaan desain atau perbaikan?', a: 'Permintaan desain standar selesai dalam 2–3 hari kerja. Laporan kerusakan fasilitas berkategori Urgent ditangani teknisi maksimal 1×24 jam.' },
      { q: 'Apakah booking ruangan otomatis mendeteksi bentrok jadwal?', a: 'Ya. Sistem memeriksa jadwal di dalam LockService server secara atomik sehingga tidak ada dua pemohon yang dapat memesan ruangan pada slot waktu yang sama.' }
    ];

    return `
      <div class="container">
        <div class="card mb-24" style="background:linear-gradient(180deg,var(--bg-subtle) 0%, var(--bg-surface) 100%);padding:32px;">
          <span class="pill pill-ok mb-16">● Portal Layanan Terpadu Kampus</span>
          <h1 class="page-title" style="font-size:32px;">Selamat Datang di SIM-HUMAS Servicedesk</h1>
          <p class="page-sub mb-16">Sampaikan permintaan layanan desain, publikasi, peminjaman fasilitas, atau laporan kerusakan. Jam layanan: <strong>${esc(Store.data.settings.JAM_LAYANAN)}</strong>.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
            <a href="#/ajukan" class="btn btn-gold">${icon('file-plus')} Ajukan Tiket Baru</a>
            <a href="#/tiket" class="btn btn-outline">${icon('ticket')} Lacak Tiket Saya</a>
          </div>
          <input type="search" class="input" placeholder="Cari jenis layanan atau panduan cepat..." oninput="Views.filterServiceCards(this.value)" />
        </div>

        <div class="sec-head">
          <h2 class="sec-title">8 Layanan Satu Pintu (Campus Service Center)</h2>
          <small style="color:var(--text-muted);">Klik kartu untuk langsung membuka formulir</small>
        </div>

        <div class="grid grid-4 mb-24" id="serviceCardsGrid">
          ${services.map(s => `
            <a href="#/ajukan?jenis=${encodeURIComponent(s.title)}" class="card card-hover" data-srv="${esc((s.title + ' ' + s.desc).toLowerCase())}" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
              <div>
                <span class="drop-ico ${s.bg} mb-16">${icon(s.ico)}</span>
                <h3 style="margin:0 0 6px;font-size:15px;">${s.title}</h3>
                <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">${s.desc}</p>
              </div>
              <span style="font-size:12.5px;font-weight:700;color:var(--navy);display:inline-flex;align-items:center;gap:4px;">Ajukan sekarang ${icon('chevron-right')}</span>
            </a>
          `).join('')}
        </div>

        <div class="sec-head"><h2 class="sec-title">FAQ (Pertanyaan Umum)</h2></div>
        <div>
          ${faqs.map((f, i) => `
            <div class="faq-item ${i === 0 ? 'open' : ''}">
              <button type="button" class="faq-q" onclick="this.parentElement.classList.toggle('open')">
                <span style="display:flex;align-items:center;gap:12px;">
                  <span class="drop-ico bg-blue-soft" style="width:30px;height:30px;">${icon('headset')}</span>
                  <span>${f.q}</span>
                </span>
                ${icon('chevron-down')}
              </button>
              <div class="faq-a">${f.a}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  window.Views.filterServiceCards = function (q) {
    const s = String(q || '').toLowerCase().trim();
    document.querySelectorAll('#serviceCardsGrid [data-srv]').forEach(el => {
      el.style.display = (!s || el.getAttribute('data-srv').indexOf(s) > -1) ? '' : 'none';
    });
  };

  // --------------------------------------------------------------------------
  // 5. FORMULIR PENGAJUAN LAYANAN DINAMIS (8 JENIS LAYANAN)
  // --------------------------------------------------------------------------
  window.Views.ajukan = function (params) {
    const jenis = (params && params.jenis) || 'Permintaan Desain';
    const u = Store.user || { nama: '', unit: '', email: '' };
    const options = [
      'Permintaan Desain', 'Dokumentasi Kegiatan', 'Publikasi Berita',
      'Laporan Kerusakan', 'Peminjaman Ruangan', 'Peminjaman Barang',
      'Pengajuan Barang', 'Surat dan Undangan'
    ];
    return `
      <div class="container" style="max-width:860px;">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">CAMPUS SERVICE CENTER</div>
            <h1 class="page-title">Formulir Pengajuan Layanan &amp; Surat</h1>
            <p class="page-sub">Setiap pengajuan otomatis memperoleh nomor tiket, penugasan PIC, dan notifikasi progres.</p>
          </div>
          <a href="#/tiket" class="btn btn-outline btn-sm">${icon('ticket')} Daftar Tiket</a>
        </div>

        <div class="card">
          <form onsubmit="Views.submitTiket(event)">
            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Jenis Layanan *</label>
                <select class="select" id="tkJenis" onchange="Views.toggleFormExtra(this.value)">
                  ${options.map(o => `<option value="${esc(o)}" ${o === jenis ? 'selected' : ''}>${esc(o)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Tingkat Urgensi *</label>
                <select class="select" id="tkUrgensi">
                  <option value="Rendah">Rendah (Standar)</option>
                  <option value="Sedang" selected>Sedang</option>
                  <option value="Tinggi">Tinggi</option>
                  <option value="Urgent">Urgent (Prioritas Cepat)</option>
                </select>
              </div>
            </div>

            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">Nama Pemohon *</label>
                <input class="input" id="tkPemohon" value="${esc(u.nama)}" required placeholder="Nama lengkap pemohon" />
              </div>
              <div class="form-group">
                <label class="form-label">Unit / Program Studi / Organisasi *</label>
                <input class="input" id="tkUnit" value="${esc(u.unit)}" required placeholder="Contoh: BEM Fakultas Teknik / Prodi Informatika" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Judul Permintaan *</label>
              <input class="input" id="tkJudul" required placeholder="Contoh: Poster Seminar Nasional AI / AC Ruang 203 Tidak Dingin" />
            </div>

            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label" id="tkLokasiLabel">Lokasi / Fasilitas</label>
                <input class="input" id="tkLokasi" placeholder="Contoh: Ruang Sidang B-101 / Gedung A Lt. 2" />
              </div>
              <div class="form-group">
                <label class="form-label">Target Penyelesaian / Tanggal Kegiatan *</label>
                <input type="date" class="input" id="tkTarget" value="${new Date(Date.now() + 86400000 * 2).toISOString().slice(0,10)}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Deskripsi Kebutuhan Lengkap *</label>
              <textarea class="textarea" id="tkDesk" required placeholder="Jelaskan detail ukuran/spesifikasi desain, kronologi kerusakan, atau rundown peminjaman..."></textarea>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border-light);">
              <a href="#/servicedesk" class="btn btn-outline">Batal</a>
              <button type="submit" class="btn btn-gold">${icon('check-circle')} Kirim Pengajuan Tiket</button>
            </div>
          </form>
        </div>
      </div>
    `;
  };

  window.Views.toggleFormExtra = function (jenis) {
    const lbl = document.getElementById('tkLokasiLabel');
    if (!lbl) return;
    lbl.textContent = jenis === 'Laporan Kerusakan' ? 'Lokasi Kerusakan (Gedung & Ruangan) *'
      : (jenis.indexOf('Peminjaman') > -1 ? 'Nama Ruangan / Peralatan *' : 'Lokasi / Kanal Publikasi');
  };

  window.Views.submitTiket = function (e) {
    e.preventDefault();
    const payload = {
      jenis_layanan: document.getElementById('tkJenis').value,
      urgensi: document.getElementById('tkUrgensi').value,
      pemohon: document.getElementById('tkPemohon').value.trim(),
      unit: document.getElementById('tkUnit').value.trim(),
      judul: document.getElementById('tkJudul').value.trim(),
      lokasi: document.getElementById('tkLokasi').value.trim() || '-',
      target_selesai: document.getElementById('tkTarget').value,
      deskripsi: document.getElementById('tkDesk').value.trim()
    };
    const seq = String(Store.data.tiket.length + 142).padStart(4, '0');
    const newTiket = Object.assign({
      no_tiket: 'SH-2026-' + seq,
      no_agenda: 'AG-' + seq,
      kategori: /Kerusakan|Peminjaman|Pengajuan/.test(payload.jenis_layanan) ? 'Sarpras' : (/Desain|Dokumentasi/.test(payload.jenis_layanan) ? 'Media' : 'Humas'),
      email_pemohon: (Store.user && Store.user.email) || 'pemohon@kampus.ac.id',
      pic: 'Menunggu Penugasan',
      status: 'Menunggu',
      konflik_info: '',
      catatan_keputusan: '',
      created_at: new Date().toISOString()
    }, payload);

    // Optimistic UI Instan (<2ms)
    Store.mutate(function (s) {
      s.tiket.unshift(newTiket);
      if (payload.jenis_layanan === 'Laporan Kerusakan') {
        s.perbaikan.unshift({
          id: 'MNT-' + (206 + s.perbaikan.length),
          no_tiket: newTiket.no_tiket,
          judul: payload.judul,
          lokasi: payload.lokasi,
          kategori: 'Fasilitas',
          urgensi: payload.urgensi,
          teknisi: '',
          status: 'Laporan Masuk',
          estimasi_biaya: 0,
          estimasi_selesai: payload.target_selesai
        });
      }
    });

    App.toast('Tiket ' + newTiket.no_tiket + ' berhasil diajukan!', 'ok');
    App.go('tiket');
    API.call('tiket.create', payload).catch(function (err) {
      App.toast('Gagal sinkron ke server: ' + err.message, 'err');
    });
  };

  // --------------------------------------------------------------------------
  // 6. DAFTAR & PELACAKAN TIKET (Filter Instan + Modal Detail + Ekspor CSV)
  // --------------------------------------------------------------------------
  window.Views.tiket = function () {
    const list = Store.data.tiket;
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">PELACAKAN LAYANAN</div>
            <h1 class="page-title">Daftar &amp; Pelacakan Tiket</h1>
            <p class="page-sub">Filter tiket secara instan berdasarkan nomor, layanan, status, atau unit pengaju.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('tiket-sim-humas.csv', Store.data.tiket)">${icon('download')} Ekspor Excel (CSV)</button>
            <a href="#/ajukan" class="btn btn-gold btn-sm">${icon('plus')} Pengajuan Baru</a>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" class="input" id="tkSearch" placeholder="Cari nomor tiket, judul, atau pemohon..." oninput="Views.renderTiketRows()" />
          <select class="select" id="tkFilterStatus" onchange="Views.renderTiketRows()">
            <option value="">Semua Status</option>
            <option value="Menunggu">Menunggu</option>
            <option value="Ditinjau">Ditinjau</option>
            <option value="Diproses">Diproses</option>
            <option value="Disetujui">Disetujui</option>
            <option value="Ditolak">Ditolak</option>
          </select>
          <select class="select" id="tkFilterKat" onchange="Views.renderTiketRows()">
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
                <th>No. Tiket / Agenda</th>
                <th>Layanan &amp; Judul</th>
                <th>Pemohon / Unit</th>
                <th>PIC</th>
                <th>Target</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="tiketTableBody"></tbody>
          </table>
        </div>
      </div>
    `;
  };

  window.Views.renderTiketRows = function () {
    const tbody = document.getElementById('tiketTableBody');
    if (!tbody) return;
    const q = (document.getElementById('tkSearch')?.value || '').toLowerCase();
    const st = document.getElementById('tkFilterStatus')?.value || '';
    const kat = document.getElementById('tkFilterKat')?.value || '';

    const rows = Store.data.tiket.filter(t => {
      if (st && t.status !== st) return false;
      if (kat && t.kategori !== kat) return false;
      if (q && !(t.no_tiket + ' ' + t.no_agenda + ' ' + t.judul + ' ' + t.pemohon + ' ' + t.unit).toLowerCase().includes(q)) return false;
      return true;
    });

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted);">Tidak ada tiket yang cocok dengan filter.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map(t => `
      <tr>
        <td class="tabular">
          <strong style="color:var(--navy);">${esc(t.no_tiket)}</strong>
          <small style="display:block;color:var(--text-muted);">${esc(t.no_agenda || '')}</small>
        </td>
        <td>
          <strong>${esc(t.judul)}</strong>
          <small style="display:block;color:var(--text-muted);">${esc(t.jenis_layanan)} • ${esc(t.kategori)}</small>
        </td>
        <td>${esc(t.pemohon)}<small style="display:block;color:var(--text-muted);">${esc(t.unit)}</small></td>
        <td>${esc(t.pic)}</td>
        <td class="tabular">${esc(t.target_selesai)}</td>
        <td>${statusPill(t.status)}</td>
        <td>
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.openTiketDetail('${esc(t.no_tiket)}')">${icon('eye')} Detail</button>
        </td>
      </tr>
    `).join('');
  };

  window.Views.openTiketDetail = function (noTiket) {
    const t = Store.data.tiket.find(x => x.no_tiket === noTiket);
    if (!t) return;
    const canDecide = Store.user && ['Super Admin','Kepala Unit','Staf Media','Staf Humas','Staf Sarpras'].includes(Store.user.role);
    App.openModal('Detail Tiket ' + t.no_tiket, `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <span class="pill pill-navy">${esc(t.no_agenda || t.no_tiket)}</span>
        ${statusPill(t.status)}
      </div>
      <h3 style="margin:0 0 8px;">${esc(t.judul)}</h3>
      <p style="color:var(--text-secondary);margin:0 0 16px;">${esc(t.deskripsi)}</p>
      <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:12px;border-radius:10px;font-size:13px;">
        <div><small style="color:var(--text-muted);display:block;">Pemohon</small><strong>${esc(t.pemohon)} (${esc(t.unit)})</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Lokasi / Jadwal</small><strong>${esc(t.lokasi)}</strong></div>
        <div><small style="color:var(--text-muted);display:block;">PIC Penangan</small><strong>${esc(t.pic)}</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Urgensi / Target</small><strong>${esc(t.urgensi)} • ${esc(t.target_selesai)}</strong></div>
      </div>
      ${t.konflik_info ? `<div style="background:var(--err-bg);color:var(--err-text);padding:10px 12px;border-radius:8px;font-size:13px;margin-bottom:14px;"><strong>Konflik Terdeteksi:</strong> ${esc(t.konflik_info)}</div>` : ''}
      ${canDecide ? `
        <div class="form-group">
          <label class="form-label">Perbarui Status &amp; Catatan</label>
          <select class="select mb-16" id="mdTiketStatus">
            ${['Menunggu','Ditinjau','Diproses','Disetujui','Ditolak'].map(s => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <textarea class="textarea" id="mdTiketNote" placeholder="Tambahkan catatan keputusan atau arahan untuk pemohon...">${esc(t.catatan_keputusan || '')}</textarea>
        </div>
      ` : (t.catatan_keputusan ? `<div class="card" style="padding:12px;"><small>Catatan Petugas:</small><p style="margin:4px 0 0;">${esc(t.catatan_keputusan)}</p></div>` : '')}
    `, canDecide ? `
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button class="btn btn-gold btn-sm" onclick="Views.saveTiketStatus('${esc(t.no_tiket)}')">${icon('check')} Simpan Perubahan</button>
    ` : `<button class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>`);
  };

  window.Views.saveTiketStatus = function (noTiket) {
    const status = document.getElementById('mdTiketStatus').value;
    const catatan = document.getElementById('mdTiketNote').value.trim();
    Store.mutate(function (s) {
      const t = s.tiket.find(x => x.no_tiket === noTiket);
      if (t) { t.status = status; t.catatan_keputusan = catatan; }
    });
    App.closeModal();
    Views.renderTiketRows();
    App.toast('Tiket ' + noTiket + ' diubah ke "' + status + '"', 'ok');
    API.call('tiket.updateStatus', { no_tiket: noTiket, status: status, catatan_keputusan: catatan }).catch(function () {});
  };
})();
