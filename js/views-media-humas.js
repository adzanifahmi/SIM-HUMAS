/**
 * ============================================================================
 * SIM-HUMAS — Views: Media Center, Digital Asset Management,
 *             Media Analytics Dashboard, & Humas Center
 * ============================================================================
 */
window.Views = window.Views || {};

(function () {
  const esc = function (s) { return window.UIHelpers.esc(s); };
  const pill = function (s) { return window.UIHelpers.statusPill(s); };

  // --------------------------------------------------------------------------
  // 1. MEDIA CENTER & CONTENT PLANNER (Sesuai Stitch #17)
  // --------------------------------------------------------------------------
  let _selectedKontenId = 'KNT-001';
  let _mediaChannelFilter = 'Semua';

  window.Views.media = function () {
    const list = Store.data.konten;
    const active = list.find(k => k.id === _selectedKontenId) || list[0];
    const siap = list.filter(k => k.status_alur === 'Siap Publikasi').length;
    const review = list.filter(k => k.status_alur === 'Menunggu Persetujuan').length;
    const prod = list.filter(k => k.status_alur === 'Dalam Pengerjaan').length;

    const channels = ['Semua', 'Instagram', 'TikTok', 'Facebook', 'YouTube', 'Website'];
    const days = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">KHUSUS TIM MEDIA &amp; KEPALA UNIT • DESEMBER 2026</div>
            <h1 class="page-title">Media Center &amp; Content Planner</h1>
            <p class="page-sub">Pusat kendali produksi konten kreatif, jadwal publikasi lintas kanal resmi kampus, dan persetujuan materi publikasi.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddKontenModal()">${icon('plus')} Buat Jadwal Konten</button>
            <button type="button" class="btn btn-navy btn-sm" onclick="App.exportCSV('kalender-konten.csv', Store.data.konten)">${icon('download')} Ekspor Laporan</button>
          </div>
        </div>

        <div class="grid grid-4 mb-16">
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Permintaan Desain</span><span class="pill pill-info">+4 Baru</span></div><div class="stat-val tabular">12 <small style="font-size:13px;font-weight:500;color:var(--text-muted);">antrean brief</small></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Konten Dalam Pengerjaan</span><span class="pill pill-warn">Aktif</span></div><div class="stat-val tabular">${prod + 7} <small style="font-size:13px;font-weight:500;color:var(--text-muted);">diproduksi</small></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Menunggu Persetujuan</span><span class="pill pill-warn">Perlu Review</span></div><div class="stat-val tabular">${review + 4} <small style="font-size:13px;font-weight:500;color:var(--text-muted);">tinjauan</small></div></div>
          <div class="card stat-card"><div class="stat-top"><span class="stat-label">Siap Publikasi</span><span class="pill pill-ok">Terjadwal</span></div><div class="stat-val tabular">${siap + 11} <small style="font-size:13px;font-weight:500;color:var(--text-muted);">minggu ini</small></div></div>
        </div>

        <div class="card card-navy mb-24" style="padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="drop-ico" style="background:var(--gold);color:var(--navy-deep);">${icon('clapperboard')}</span>
            <div>
              <small style="color:var(--gold);font-weight:700;display:block;">JADWAL PUBLIKASI TERDEKAT</small>
              <strong>${list.slice(0,3).length} Konten Siap Tayang</strong>
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
            ${list.slice(0, 3).map(k => `
              <button type="button" onclick="Views.selectKonten('${esc(k.id)}')" style="text-align:left;background:rgba(255,255,255,0.09);border:1px solid rgba(255,255,255,0.14);color:#fff;padding:8px 12px;border-radius:9px;">
                <small style="color:var(--gold);display:block;">● ${esc(k.kanal)} • ${esc(k.jam_publikasi)}</small>
                <strong style="font-size:12.5px;">${esc(k.judul)}</strong>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-2-1">
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Kalender Editorial — Desember 2026</h2>
              <div class="tab-bar">
                ${channels.map(c => `<button type="button" class="tab-btn ${_mediaChannelFilter === c ? 'active' : ''}" onclick="Views.setMediaChannel('${c}')">${c}</button>`).join('')}
              </div>
            </div>

            <div class="editorial-grid">
              ${days.map(day => {
                const match = list.find(k => Number(k.hari) === day && (_mediaChannelFilter === 'Semua' || k.kanal === _mediaChannelFilter));
                const isSel = match && active && match.id === active.id;
                return `
                  <div class="ed-cell ${isSel ? 'selected' : ''}" ${match ? `onclick="Views.selectKonten('${esc(match.id)}')"` : ''}>
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong class="tabular" style="font-size:12.5px;${day === 14 ? 'background:var(--navy);color:#fff;padding:1px 7px;border-radius:99px;' : ''}">${day}</strong>
                      ${day === 14 ? '<small style="font-size:10px;font-weight:700;color:var(--navy);">Hari Ini</small>' : ''}
                    </div>
                    ${match ? `
                      <div style="background:var(--bg-surface);border:1px solid var(--border-light);border-radius:6px;padding:6px;font-size:11.5px;">
                        <strong style="display:block;color:var(--navy);">${esc(match.kanal)}</strong>
                        <div style="font-weight:600;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(match.judul)}</div>
                        <small style="color:var(--text-muted);">PIC: ${esc(match.pic)}</small>
                      </div>
                    ` : '<small style="color:var(--text-muted);margin-top:auto;font-size:11px;">Tidak ada jadwal</small>'}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="card" id="mediaDetailCard">
            ${active ? `
              <div class="sec-head">
                <h2 class="sec-title">Detail Konten</h2>
                ${pill(active.status_alur)}
              </div>
              <div style="border-radius:12px;padding:18px;background:linear-gradient(135deg,#0B2945,#087E85);color:#fff;margin-bottom:14px;">
                <span class="pill pill-navy" style="background:rgba(0,0,0,0.35);">${esc(active.jenis)}</span>
                <h3 style="margin:12px 0 4px;font-size:19px;">${esc(active.judul)}</h3>
                <small style="color:rgba(255,255,255,0.82);">${esc(active.kanal)} • ${esc(active.tgl_publikasi)} • ${esc(active.jam_publikasi)}</small>
              </div>
              <div class="grid grid-2 mb-16" style="background:var(--bg-subtle);padding:10px 12px;border-radius:10px;font-size:12.5px;">
                <div><small style="color:var(--text-muted);display:block;">PIC / Penanggung Jawab</small><strong>${esc(active.pic)}</strong></div>
                <div><small style="color:var(--text-muted);display:block;">Target Publikasi</small><strong>${esc(active.tgl_publikasi)}</strong></div>
              </div>
              <div class="form-group">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <label class="form-label" style="margin:0;">Caption Publikasi</label>
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.copyText('${esc(active.caption + ' ' + active.hashtag)}')">${icon('copy')} Salin</button>
                </div>
                <div style="background:var(--bg-subtle);padding:12px;border-radius:8px;font-size:13px;color:var(--text-secondary);">${esc(active.caption)}</div>
              </div>
              <div class="mb-16" style="display:flex;gap:6px;flex-wrap:wrap;">
                ${String(active.hashtag || '').split(/\s+/).filter(Boolean).map(h => `<span class="pill pill-info">${esc(h)}</span>`).join('')}
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-gold btn-block btn-sm" onclick="Views.approveKonten('${esc(active.id)}')">${icon('check-circle')} Setujui &amp; Jadwalkan</button>
              </div>
            ` : '<p>Pilih konten di kalender.</p>'}
          </div>
        </div>
      </div>
    `;
  };

  window.Views.setMediaChannel = function (ch) { _mediaChannelFilter = ch; App.rerenderActive(); };
  window.Views.selectKonten = function (id) { _selectedKontenId = id; App.rerenderActive(); };
  window.Views.copyText = function (txt) {
    navigator.clipboard && navigator.clipboard.writeText(txt);
    App.toast('Caption & hashtag disalin ke clipboard!', 'ok');
  };
  window.Views.approveKonten = function (id) {
    Store.mutate(function (s) {
      const k = s.konten.find(x => x.id === id);
      if (k) k.status_alur = 'Siap Publikasi';
    });
    App.rerenderActive();
    App.toast('Konten disetujui & masuk jadwal publikasi!', 'ok');
    API.call('konten.update', { id: id, status_alur: 'Siap Publikasi' }).catch(function () {});
  };
  window.Views.openAddKontenModal = function () {
    App.openModal('Buat Jadwal Konten Baru', `
      <form id="frmKonten" onsubmit="Views.saveNewKonten(event)">
        <div class="form-group"><label class="form-label">Judul Konten *</label><input class="input" id="knJudul" required placeholder="Contoh: Infografis Jadwal UAS"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kanal</label><select class="select" id="knKanal"><option>Instagram</option><option>TikTok</option><option>YouTube</option><option>Website</option><option>Facebook</option></select></div>
          <div class="form-group"><label class="form-label">Tanggal (12–25 Des)</label><input type="number" min="12" max="25" value="17" class="input" id="knHari"/></div>
        </div>
        <div class="form-group"><label class="form-label">PIC Kreatif</label><input class="input" id="knPic" value="Rina Setiawati"/></div>
        <div class="form-group"><label class="form-label">Caption &amp; Brief</label><textarea class="textarea" id="knCaption" required placeholder="Tulis caption atau brief produksi..."></textarea></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmKonten').requestSubmit()">Simpan Jadwal</button>`);
  };
  window.Views.saveNewKonten = function (e) {
    e.preventDefault();
    const item = {
      id: 'KNT-' + String(Store.data.konten.length + 1).padStart(3, '0'),
      judul: document.getElementById('knJudul').value.trim(),
      jenis: 'Konten Editorial',
      kanal: document.getElementById('knKanal').value,
      hari: Number(document.getElementById('knHari').value) || 17,
      tgl_publikasi: (document.getElementById('knHari').value || 17) + ' Des 2026',
      jam_publikasi: '15:00 WIB',
      pic: document.getElementById('knPic').value.trim() || 'Tim Media',
      status_alur: 'Menunggu Persetujuan',
      caption: document.getElementById('knCaption').value.trim(),
      hashtag: '#SIMHUMAS #KampusUnggul',
      reach: 0, engagement: 0
    };
    Store.mutate(function (s) { s.konten.unshift(item); });
    _selectedKontenId = item.id;
    App.closeModal();
    App.rerenderActive();
    App.toast('Jadwal konten "' + item.judul + '" ditambahkan!', 'ok');
    API.call('konten.create', item).catch(function () {});
  };

  // --------------------------------------------------------------------------
  // 2. DIGITAL ASSET MANAGEMENT (Sesuai Stitch #19)
  // --------------------------------------------------------------------------
  let _damCat = 'Semua';

  window.Views.dam = function () {
    const cats = ['Semua', 'Bank Foto Kegiatan', 'Bank Video', 'Logo Resmi Kampus', 'Template Desain', 'Brand Guidelines', 'Arsip Poster & Banner'];
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SIM-HUMAS • REPOSITORI RESMI</div>
            <h1 class="page-title">Digital Asset Management (DAM)</h1>
            <p class="page-sub">Pusat arsip aset visual, identitas merek, dokumentasi kegiatan, dan materi publikasi resmi kampus.</p>
          </div>
          <div class="card" style="padding:10px 16px;display:flex;align-items:center;gap:12px;">
            <span class="drop-ico bg-navy-soft">${icon('database')}</span>
            <div><strong class="tabular">1.428 Aset</strong><small style="display:block;color:var(--text-muted);">72% Kapasitas Drive</small></div>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" class="input" id="damSearch" placeholder="Cari nama aset, kata kunci, atau kode arsip..." oninput="Views.renderDamGrid()" />
          <div class="tab-bar">
            ${cats.map(c => `<button type="button" class="tab-btn ${_damCat === c ? 'active' : ''}" onclick="Views.setDamCat('${c}')">${c}</button>`).join('')}
          </div>
        </div>

        <div class="grid grid-3" id="damGrid"></div>
      </div>
    `;
  };

  window.Views.setDamCat = function (c) { _damCat = c; App.rerenderActive(); };
  window.Views.renderDamGrid = function () {
    const el = document.getElementById('damGrid');
    if (!el) return;
    const q = (document.getElementById('damSearch')?.value || '').toLowerCase();
    const list = Store.data.dam.filter(a => {
      if (_damCat !== 'Semua' && a.kategori !== _damCat) return false;
      if (q && !(a.judul + ' ' + a.kegiatan + ' ' + a.kode + ' ' + a.format).toLowerCase().includes(q)) return false;
      return true;
    });
    el.innerHTML = list.map(a => `
      <div class="card card-hover" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
        <div style="height:130px;background:linear-gradient(135deg,${a.warna || '#0B2945'},#103B50);padding:14px;display:flex;flex-direction:column;justify-content:space-between;color:#fff;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="pill" style="background:rgba(0,0,0,0.4);color:#fff;">${esc(a.kategori)}</span>
            <span class="pill" style="background:#fff;color:#0B2945;">${esc(a.format)}</span>
          </div>
          <div style="opacity:0.85;font-size:12px;">${icon('images')} ${esc(a.kode)} • ${esc(a.kegiatan)}</div>
        </div>
        <div style="padding:16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
          <div>
            <small style="color:var(--text-muted);">${esc(a.kegiatan)} • ${esc(a.tahun)}</small>
            <h3 style="margin:4px 0 6px;font-size:15px;">${esc(a.judul)}</h3>
            <small style="color:var(--text-secondary);">${esc(a.ukuran)} • ${esc(a.jumlah_item)}</small>
          </div>
          <div class="grid grid-2" style="gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.toast('Pratinjau ${esc(a.kode)} dibuka','ok')">${icon('eye')} Preview</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="App.toast('Mengunduh ${esc(a.judul)} (${esc(a.ukuran)})','ok')">${icon('download')} Download</button>
          </div>
        </div>
      </div>
    `).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);">Aset tidak ditemukan.</div>';
  };

  // --------------------------------------------------------------------------
  // 3. MEDIA ANALYTICS DASHBOARD (Sesuai Stitch #20)
  // --------------------------------------------------------------------------
  window.Views.analytics = function () {
    const platforms = [
      { code: 'IG', name: 'Instagram', sub: '742K Reach • ER 7,8%', pct: 40, color: '#0B2945' },
      { code: 'TT', name: 'TikTok', sub: '588K Reach • ER 9,1%', pct: 32, color: '#F5C443' },
      { code: 'YT', name: 'YouTube', sub: '245K Views • ER 4,6%', pct: 13, color: '#B42318' },
      { code: 'WEB', name: 'Website Kampus', sub: '168K Kunjungan • 3m 12d', pct: 9, color: '#1D4ED8' },
      { code: 'FB', name: 'Facebook', sub: '97K Reach • ER 3,2%', pct: 6, color: '#64748B' }
    ];
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">KHUSUS KEPALA UNIT &amp; TIM MEDIA</div>
            <h1 class="page-title">Media Analytics Dashboard</h1>
            <p class="page-sub">Pemantauan kinerja publikasi digital, pertumbuhan audiens, dan efektivitas kampanye kampus.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">${icon('download')} Unduh Rekap Bulanan (PDF)</button>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">PERTUMBUHAN FOLLOWERS</span><div class="stat-val tabular">+14.820</div><span class="pill pill-ok">↗ +12,4% vs bulan lalu</span></div>
          <div class="card stat-card"><span class="stat-label">REACH &amp; IMPRESSIONS</span><div class="stat-val tabular">1,84 Jt</div><span class="pill pill-ok">↗ +18,7% jangkauan</span></div>
          <div class="card stat-card"><span class="stat-label">ENGAGEMENT RATE</span><div class="stat-val tabular">6,42%</div><span class="pill pill-info">Di atas target 5,0%</span></div>
          <div class="card card-navy stat-card"><span class="stat-label" style="color:rgba(255,255,255,0.75);">JUMLAH KONTEN TERBIT</span><div class="stat-val tabular">128</div><small style="color:var(--gold);">92% sesuai jadwal editorial • 5 Kanal</small></div>
        </div>

        <div class="grid grid-3-2 mb-24">
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Tren Performa Bulanan</h2>
              <small style="color:var(--text-muted);">● Reach (Ribu) &nbsp; <span style="color:var(--gold);">●</span> Engagement (%)</small>
            </div>
            <svg viewBox="0 0 540 190" style="width:100%;height:auto;">
              <line x1="36" y1="30" x2="520" y2="30" stroke="var(--border-light)"/>
              <line x1="36" y1="80" x2="520" y2="80" stroke="var(--border-light)"/>
              <line x1="36" y1="130" x2="520" y2="130" stroke="var(--border-light)"/>
              <polyline fill="none" stroke="#0B2945" stroke-width="3" points="60,122 150,104 240,94 330,74 420,50 505,28"/>
              <polyline fill="none" stroke="#F5C443" stroke-width="3" points="60,144 150,132 240,124 330,112 420,96 505,82"/>
              ${[['Jul',60,122],['Agu',150,104],['Sep',240,94],['Okt',330,74],['Nov',420,50],['Des',505,28]].map(p => `
                <circle cx="${p[1]}" cy="${p[2]}" r="4.5" fill="#0B2945"/>
                <text x="${p[1]}" y="172" text-anchor="middle" font-size="11" fill="var(--text-muted)">${p[0]}</text>
              `).join('')}
            </svg>
            <div class="grid grid-3 mt-16" style="background:var(--bg-subtle);padding:12px;border-radius:10px;">
              <div><small style="color:var(--text-muted);display:block;">Puncak Jangkauan</small><strong>1,84 Jt (Des)</strong></div>
              <div><small style="color:var(--text-muted);display:block;">Rata-rata Bulanan</small><strong>1,29 Jt Reach</strong></div>
              <div><small style="color:var(--text-muted);display:block;">Pertumbuhan Kuartal</small><strong style="color:var(--ok-text);">+34,2%</strong></div>
            </div>
          </div>

          <div class="card">
            <h2 class="sec-title mb-16">Performa Per Platform</h2>
            <div style="display:flex;flex-direction:column;gap:14px;">
              ${platforms.map(p => `
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <span style="width:32px;height:32px;border-radius:8px;background:${p.color};color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;">${p.code}</span>
                      <div><strong style="font-size:13px;display:block;">${p.name}</strong><small style="color:var(--text-muted);">${p.sub}</small></div>
                    </div>
                    <strong class="tabular">${p.pct}%</strong>
                  </div>
                  <div class="prog-track"><div class="prog-fill" style="width:${p.pct * 2.2}%;background:${p.color};"></div></div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="sec-title mb-16">Konten Dengan Performa Terbaik</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Konten &amp; Kanal</th><th>Tanggal Terbit</th><th>Reach / Views</th><th>Engagement</th><th>ER (%)</th><th>Status</th></tr></thead>
              <tbody>
                ${Store.data.konten.map(k => {
                  const er = k.reach ? ((k.engagement / k.reach) * 100).toFixed(2) : '0.00';
                  return `
                    <tr>
                      <td><strong>${esc(k.judul)}</strong><small style="display:block;color:var(--text-muted);">${esc(k.kanal)} • ${esc(k.jenis)}</small></td>
                      <td>${esc(k.tgl_publikasi)}</td>
                      <td class="tabular"><strong>${Number(k.reach || 0).toLocaleString('id-ID')}</strong></td>
                      <td class="tabular">${Number(k.engagement || 0).toLocaleString('id-ID')}</td>
                      <td class="tabular" style="color:var(--ok-text);font-weight:700;">${er}%</td>
                      <td>${pill(Number(er) > 8 ? 'Viral' : 'Unggulan')}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  };

  // --------------------------------------------------------------------------
  // 4. HUMAS CENTER DASHBOARD (Sesuai Stitch #21)
  // --------------------------------------------------------------------------
  let _humasTab = 'berita';

  window.Views.humas = function () {
    const d = Store.data;
    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">KHUSUS TIM HUMAS &amp; KEPALA UNIT</div>
            <h1 class="page-title">Humas Center Dashboard</h1>
            <p class="page-sub">Pusat pengelolaan komunikasi strategis, publikasi resmi, hubungan media eksternal, dan pemantauan reputasi kampus.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openAddBeritaModal()">${icon('megaphone')} Buat Press Release</button>
            <a href="#/ajukan?jenis=Publikasi%20Berita" class="btn btn-gold btn-sm">${icon('calendar')} Jadwalkan Konferensi Pers</a>
          </div>
        </div>

        <div class="grid grid-4 mb-24">
          <div class="card stat-card"><span class="stat-label">Monitoring Pemberitaan</span><div class="stat-val tabular">148</div><span class="pill pill-ok">↗ 92% Sentimen Positif</span></div>
          <div class="card stat-card"><span class="stat-label">Press Release Terbit</span><div class="stat-val tabular">${31 + d.berita.length}</div><span class="pill pill-info">+6 Bulan Ini</span></div>
          <div class="card stat-card"><span class="stat-label">Permintaan Publikasi</span><div class="stat-val tabular">19</div><span class="pill pill-warn">7 Menunggu Kurasi</span></div>
          <div class="card stat-card"><span class="stat-label">Pengaduan Masyarakat</span><div class="stat-val tabular">11</div><span class="pill pill-ok">8 Selesai Ditangani</span></div>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Tren Eksposur &amp; Sentimen Media</h2><small style="color:var(--text-muted);">6 Bulan Terakhir</small></div>
            <div style="display:flex;align-items:flex-end;justify-content:space-around;height:145px;background:var(--bg-subtle);border-radius:10px;padding:16px;">
              ${[['Jul',48,'#94A3B8'],['Agu',62,'#7D92AA'],['Sep',70,'#5C7590'],['Okt',84,'#385573'],['Nov',78,'#1D3C5C'],['Des',100,'#0B2945']].map(b => `
                <div style="text-align:center;">
                  <div style="width:36px;height:${b[1]}px;background:${b[2]};border-radius:6px 6px 2px 2px;margin:0 auto 6px;"></div>
                  <small style="font-size:11px;color:var(--text-muted);">${b[0]}</small>
                </div>
              `).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:12px;font-size:12.5px;flex-wrap:wrap;gap:8px;">
              <span>Media Nasional: <strong>64%</strong> • Regional: <strong>24%</strong> • Portal: <strong>12%</strong></span>
              <strong style="color:var(--ok-text);">+28% Jangkauan Pembaca</strong>
            </div>
          </div>

          <div class="card card-navy" style="display:flex;flex-direction:column;justify-content:space-between;">
            <small style="color:var(--gold);font-weight:700;">INDEKS REPUTASI</small>
            <div style="display:flex;align-items:center;gap:16px;margin:14px 0;">
              <svg width="76" height="76" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="7"/>
                <circle cx="40" cy="40" r="32" fill="none" stroke="#F5C443" stroke-width="7" stroke-dasharray="183 201" stroke-linecap="round" transform="rotate(-90 40 40)"/>
                <text x="40" y="45" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">91%</text>
              </svg>
              <div>
                <strong style="font-size:18px;display:block;">Sangat Baik</strong>
                <small>Skor kepercayaan publik berdasarkan analisis pemberitaan &amp; respons layanan.</small>
              </div>
            </div>
            <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:8px;display:flex;justify-content:space-between;font-size:12.5px;">
              <span>Peringkat Keterbukaan Informasi</span>
              <strong style="color:var(--gold);">Informatif</strong>
            </div>
          </div>
        </div>

        <div class="tab-bar mb-16">
          <button type="button" class="tab-btn ${_humasTab === 'berita' ? 'active' : ''}" onclick="Views.setHumasTab('berita')">Berita &amp; Press Release</button>
          <button type="button" class="tab-btn ${_humasTab === 'kontak' ? 'active' : ''}" onclick="Views.setHumasTab('kontak')">Database Kontak Media &amp; Mitra</button>
          <button type="button" class="tab-btn ${_humasTab === 'event' ? 'active' : ''}" onclick="Views.setHumasTab('event')">Agenda &amp; Event Kehumasan</button>
        </div>

        ${_humasTab === 'berita' ? `
          <div class="grid grid-3">
            ${d.berita.map(b => `
              <div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    ${pill(b.status)}
                    <small style="color:var(--text-muted);">${esc(b.tgl_terbit)}</small>
                  </div>
                  <h3 style="margin:0 0 8px;font-size:16px;">${esc(b.judul)}</h3>
                  <p style="margin:0;font-size:13px;color:var(--text-secondary);">${esc(b.ringkasan)}</p>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-light);">
                  <small style="color:var(--text-muted);">${b.media_mengutip ? b.media_mengutip + ' Media Mengutip' : 'Unit: ' + esc(b.unit)}</small>
                  ${b.status !== 'Terbit'
                    ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.publishBerita('${esc(b.id)}')">Tinjau &amp; Terbitkan</button>`
                    : `<span class="pill pill-ok">Sudah Terbit</span>`}
                </div>
              </div>
            `).join('')}
          </div>
        ` : _humasTab === 'kontak' ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Nama</th><th>Instansi</th><th>Kategori</th><th>Jabatan</th><th>Kontak</th></tr></thead>
              <tbody>
                ${d.kontak.map(c => `
                  <tr>
                    <td><strong>${esc(c.nama)}</strong></td>
                    <td>${esc(c.instansi)}</td>
                    <td>${pill(c.kategori)}</td>
                    <td>${esc(c.jabatan)}</td>
                    <td>${esc(c.hp)}<small style="display:block;color:var(--text-muted);">${esc(c.email)}</small></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="grid grid-3">
            ${d.kegiatan.map(k => `
              <div class="card">
                <div style="display:flex;justify-content:space-between;margin-bottom:8px;">${pill(k.status)}<small>${esc(k.kategori)}</small></div>
                <h3 style="margin:0 0 6px;font-size:15px;">${esc(k.nama)}</h3>
                <small style="color:var(--text-secondary);display:block;">${icon('map-pin')} ${esc(k.lokasi)} • ${esc(k.tanggal)}</small>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  };

  window.Views.setHumasTab = function (t) { _humasTab = t; App.rerenderActive(); };
  window.Views.publishBerita = function (id) {
    Store.mutate(function (s) {
      const b = s.berita.find(x => x.id === id);
      if (b) { b.status = 'Terbit'; b.media_mengutip = 6; }
    });
    App.rerenderActive();
    App.toast('Press release resmi diterbitkan!', 'ok');
    API.call('berita.updateStatus', { id: id, status: 'Terbit' }).catch(function () {});
  };
  window.Views.openAddBeritaModal = function () {
    App.openModal('Buat Press Release Baru', `
      <form id="frmBerita" onsubmit="Views.saveNewBerita(event)">
        <div class="form-group"><label class="form-label">Judul Rilis *</label><input class="input" id="brJudul" required placeholder="Judul berita resmi kampus"/></div>
        <div class="form-group"><label class="form-label">Kategori</label><select class="select" id="brKat"><option>Press Release</option><option>Kerja Sama</option><option>Pengumuman</option></select></div>
        <div class="form-group"><label class="form-label">Ringkasan *</label><textarea class="textarea" id="brRing" required placeholder="Paragraf pembuka berita..."></textarea></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmBerita').requestSubmit()">Simpan Rilis</button>`);
  };
  window.Views.saveNewBerita = function (e) {
    e.preventDefault();
    const item = {
      id: 'BRT-' + String(Store.data.berita.length + 1).padStart(3, '0'),
      judul: document.getElementById('brJudul').value.trim(),
      kategori: document.getElementById('brKat').value,
      ringkasan: document.getElementById('brRing').value.trim(),
      unit: (Store.user && Store.user.unit) || 'Humas',
      media_mengutip: 0,
      status: 'Menunggu',
      tgl_terbit: 'Hari ini'
    };
    Store.mutate(function (s) { s.berita.unshift(item); });
    App.closeModal();
    App.rerenderActive();
    App.toast('Draft press release disimpan!', 'ok');
    API.call('berita.create', item).catch(function () {});
  };
})();
