/**
 * ============================================================================
 * SIM-HUMAS — Pemantauan Kebersihan Kampus (Kontrol Harian + 2 Mingguan + Audit)
 * ============================================================================
 */
(function () {
  window.Views = window.Views || {};

  const esc = (window.UIHelpers && window.UIHelpers.esc) || (s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));
  const icon = (typeof window.icon === 'function' && window.icon) || (window.UIHelpers && window.UIHelpers.icon) || (() => '');

  const SESSIONS = [
    { id: 'pagi', label: 'Bersih Pagi (Pembersihan Utama)', short: 'Pagi', startMin: 0, endMin: 10 * 60 + 30 },
    { id: 'kontrol', label: 'Kontrol Siang / Sore (Cek Tetap Bersih)', short: 'Siang/Sore', startMin: 10 * 60 + 30, endMin: 24 * 60 }
  ];

  const DAILY_EXTRA_TASKS = [
    'Cek & kosongkan tempat sampah ruang/koridor (siang & sore)',
    'Cek kebersihan & bau toilet + isi ulang sabun/air',
    'Rapikan meja, kursi & papan tulis setelah jam kuliah',
    'Cek area umum, resepsionis, tangga & musala tetap rapi'
  ];

  const BIWEEKLY_TASKS = [
    'Lap kaca jendela, pintu kaca & partisi ruangan',
    'Bersihkan sawang plafon, sudut atas & reling tangga',
    'Bersihkan kipas angin / kisi AC / exhaust & ventilasi',
    'Cuci tempat sampah & sikat lantai toilet menyeluruh',
    'Deep clean Musala, Auditorium & ruang pimpinan',
    'Rapikan gudang alat & cek stok bahan kebersihan'
  ];

  function getBiweeklyPeriod(dateStr) {
    const d = new Date((dateStr || todayIsoLocal()) + 'T00:00:00');
    const y = d.getFullYear();
    const m = d.getMonth();
    const day = d.getDate();
    const lastDay = new Date(y, m + 1, 0).getDate();
    const monthName = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const pad = n => String(n).padStart(2, '0');
    if (day <= 15) {
      return {
        label: 'Periode 1–15 ' + monthName,
        startIso: y + '-' + pad(m + 1) + '-01',
        endIso: y + '-' + pad(m + 1) + '-15'
      };
    }
    return {
      label: 'Periode 16–' + lastDay + ' ' + monthName,
      startIso: y + '-' + pad(m + 1) + '-16',
      endIso: y + '-' + pad(m + 1) + '-' + pad(lastDay)
    };
  }

  const CHECKLIST_ITEMS = [
    'Lantai disapu & dipel bersih',
    'Meja, kursi & fasilitas tertata rapi',
    'Tempat sampah dikosongkan',
    'Kaca, sudut & area bebas debu/bau'
  ];

  function todayIsoLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function detectCurrentSessionId() {
    const d = new Date();
    const mins = d.getHours() * 60 + d.getMinutes();
    const hit = SESSIONS.find(s => mins >= s.startMin && mins < s.endMin);
    return (hit && hit.id) || 'pagi';
  }

  function buildDefaultZones() {
    const allRooms = (Store.data.fasilitas || []).filter(f => f.jenis === 'Ruangan').map(f => String(f.nama || '').trim()).filter(Boolean);
    const lt1 = allRooms.filter(n => /\b1\d{2}\b|lt\.?\s*1|lobi|resepsionis|rektor|dosen|kantor|auditorium|aula|masjid|musala|halaman|parkir/i.test(n));
    const lt2 = allRooms.filter(n => /\b2\d{2}\b|lt\.?\s*2/i.test(n));
    const lt3 = allRooms.filter(n => /\b3\d{2}\b|lt\.?\s*3/i.test(n));
    return [
      { id: 'Z1', nama: 'Zona 1 — Lantai 1 & Area Umum', petugas_nama: '', petugas_email: '', petugas_hp: '', rooms: lt1.length ? lt1 : ['Lobi & Area Umum Lt 1', 'Toilet Lt 1', 'Halaman & Parkiran', 'Musala'] },
      { id: 'Z2', nama: 'Zona 2 — Lantai 2', petugas_nama: '', petugas_email: '', petugas_hp: '', rooms: lt2.length ? lt2 : ['Ruang Kelas Lt 2', 'Koridor & Tangga Lt 2', 'Toilet Lt 2'] },
      { id: 'Z3', nama: 'Zona 3 — Lantai 3', petugas_nama: '', petugas_email: '', petugas_hp: '', rooms: lt3.length ? lt3 : ['Ruang Kelas Lt 3', 'Koridor & Tangga Lt 3', 'Toilet Lt 3'] }
    ];
  }

  function sortRoomsNatural(rooms) {
    if (!Array.isArray(rooms)) return [];
    return rooms.slice().sort(function (a, b) {
      const sa = String(a || '').trim();
      const sb = String(b || '').trim();
      const aIsKelas = /^kelas\b/i.test(sa);
      const bIsKelas = /^kelas\b/i.test(sb);
      if (aIsKelas !== bIsKelas) return aIsKelas ? -1 : 1;
      return sa.localeCompare(sb, 'id', { numeric: true, sensitivity: 'base' });
    });
  }

  function getZones() {
    try {
      const raw = Store.data.settings && Store.data.settings.KEBERSIHAN_ZONA_JSON;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) {
          return arr.map(z => Object.assign({}, z, { rooms: sortRoomsNatural(z.rooms) }));
        }
      }
    } catch (_) {}
    return buildDefaultZones().map(z => Object.assign({}, z, { rooms: sortRoomsNatural(z.rooms) }));
  }

  function getZonePjs(z) {
    if (!z) return [];
    if (Array.isArray(z.pjs) && z.pjs.length) return z.pjs.filter(p => p && (p.email || p.nama));
    if (z.petugas_email || z.petugas_nama) {
      const emails = String(z.petugas_email || '').split(',').map(x => x.trim());
      const names = String(z.petugas_nama || '').split(',').map(x => x.trim());
      const hps = String(z.petugas_hp || '').split(',').map(x => x.trim());
      const len = Math.max(emails.length, names.length);
      const out = [];
      for (let i = 0; i < len; i++) {
        if (emails[i] || names[i]) out.push({ email: emails[i] || '', nama: names[i] || emails[i] || '', hp: hps[i] || '' });
      }
      return out;
    }
    return [];
  }

  function isUserAssignedToZone(z, u) {
    const meEm = String((u && u.email) || '').trim().toLowerCase();
    const meNm = String((u && u.nama) || '').trim().toLowerCase();
    return getZonePjs(z).some(p =>
      (meEm && String(p.email || '').trim().toLowerCase() === meEm) ||
      (meNm && String(p.nama || '').trim().toLowerCase() === meNm)
    );
  }

  function getKebLogs() {
    return Array.isArray(Store.data.kebersihan) ? Store.data.kebersihan : [];
  }

  let _kebDate = '';
  let _kebSesi = '';
  let _kebZona = 'ALL';
  let _kebTab = 'harian';

  function compressWatermarkedPhoto(file, meta) {
    return new Promise(function (resolve) {
      const reader = new FileReader();
      reader.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          const maxW = 1280;
          const scale = img.width > maxW ? (maxW / img.width) : 1;
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          // Watermark timestamp + lokasi + petugas di pojok bawah
          const now = new Date();
          const stamp = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' +
            String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ' WIB';
          const barH = Math.max(36, Math.round(h * 0.075));
          ctx.fillStyle = 'rgba(11, 41, 69, 0.78)';
          ctx.fillRect(0, h - barH, w, barH);
          ctx.fillStyle = '#F5C443';
          const fs = Math.max(12, Math.round(barH * 0.38));
          ctx.font = 'bold ' + fs + 'px Inter, Arial, sans-serif';
          const txt = 'SIM-HUMAS • ' + stamp + ' • ' + (meta.ruang || '') + ' (' + (meta.sesiLabel || '') + ') • ' + (meta.petugas || '');
          ctx.fillText(txt, 12, h - Math.round(barH * 0.35), w - 24);
          const dataUrl = c.toDataURL('image/jpeg', 0.8);
          resolve({ name: 'kebersihan-' + Date.now().toString(36) + '.jpg', mimeType: 'image/jpeg', base64: dataUrl.split(',')[1] || '', previewUrl: dataUrl });
        };
        img.onerror = function () {
          const dUrl = String(ev.target.result || '');
          resolve({ name: 'kebersihan.jpg', mimeType: file.type || 'image/jpeg', base64: dUrl.split(',')[1] || '', previewUrl: dUrl });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  let _kebMonth = '';

  function computeKebMatrix(monthIso, allZones, allLogs, isPetugasOnly, currentUser) {
    const mPrefix = String(monthIso || todayIsoLocal().slice(0, 7)).slice(0, 7);
    const monthLogs = allLogs.filter(l => String(l.tanggal || '').slice(0, 7) === mPrefix);
    const activeDates = Array.from(new Set(monthLogs.map(l => String(l.tanggal || '').slice(0, 10)).filter(Boolean)));
    const activeDays = Math.max(1, activeDates.length);

    const peopleMap = {};
    (Store.data.users || []).filter(u => u.peran === 'Petugas Kebersihan' && u.status_aktif !== false).forEach(u => {
      const key = String(u.email || u.nama || '').toLowerCase().trim();
      if (key) peopleMap[key] = { nama: u.nama || u.email, email: String(u.email || '').toLowerCase().trim(), zones: [] };
    });
    allZones.forEach(z => {
      getZonePjs(z).forEach(p => {
        const key = String(p.email || p.nama || '').toLowerCase().trim();
        if (!key) return;
        if (!peopleMap[key]) peopleMap[key] = { nama: p.nama || p.email, email: String(p.email || '').toLowerCase().trim(), zones: [] };
        if (peopleMap[key].zones.indexOf(z) === -1) peopleMap[key].zones.push(z);
      });
    });

    let people = Object.values(peopleMap);
    if (isPetugasOnly && currentUser) {
      const meEm = String(currentUser.email || '').toLowerCase().trim();
      const meNm = String(currentUser.nama || '').toLowerCase().trim();
      people = people.filter(p => (meEm && p.email === meEm) || (meNm && p.nama.toLowerCase().trim() === meNm));
    }

    return people.map(p => {
      const pEmail = p.email;
      const pName = String(p.nama || '').toLowerCase().trim();
      const assignedRoomsCount = p.zones.reduce((sum, z) => sum + (Array.isArray(z.rooms) ? z.rooms.length : 0), 0);
      const zoneNames = p.zones.map(z => z.nama);

      const pLogs = monthLogs.filter(l => {
        const ems = String(l.petugas_email || '').toLowerCase().split(',').map(s => s.trim());
        const nms = String(l.petugas_nama || '').toLowerCase().split(',').map(s => s.trim());
        const matchPerson = (pEmail && ems.indexOf(pEmail) !== -1) || (pName && nms.indexOf(pName) !== -1);
        const matchZone = zoneNames.indexOf(l.zona) !== -1;
        return matchPerson || matchZone;
      });

      const areaOkLogs = pLogs.filter(l => (!l.jenis_tugas || l.jenis_tugas === 'Harian') && (l.status === 'Bersih' || l.status === 'Terverifikasi'));
      const kontrolLogs = pLogs.filter(l => (l.sesi === 'kontrol' || l.sesi === 'siang' || l.sesi === 'sore') && (l.status === 'Bersih' || l.status === 'Terverifikasi'));
      const dailyTaskLogs = pLogs.filter(l => l.jenis_tugas === 'Tugas Harian' || l.jenis_tugas === 'Berkala');
      const biweeklyLogs = pLogs.filter(l => l.jenis_tugas === '2 Mingguan');
      const openAudit = pLogs.filter(l => l.status === 'Perlu Perbaikan').length;
      const resolvedAudit = pLogs.filter(l => l.jenis_tugas === 'Audit Mendadak' && (l.status === 'Bersih' || l.status === 'Terverifikasi')).length;

      const targetArea = Math.max(1, assignedRoomsCount * 2 * activeDays);
      const tuntasCount = areaOkLogs.length;
      const tanpaLaporan = activeDates.length ? Math.max(0, targetArea - tuntasCount - openAudit) : 0;

      const skorKetuntasan = activeDates.length ? Math.min(100, Math.round((tuntasCount / targetArea) * 100)) : 0;
      const skorSiangSore = activeDates.length ? Math.min(100, Math.round(((kontrolLogs.length + dailyTaskLogs.length) / Math.max(1, assignedRoomsCount * activeDays)) * 100)) : 0;
      const skorKualitas = activeDates.length ? Math.max(0, 100 - (openAudit * 15) - (resolvedAudit * 5)) : 0;
      const skorBerkala = activeDates.length ? Math.min(100, Math.round(((dailyTaskLogs.length + biweeklyLogs.length * 3) / Math.max(1, activeDays * 4 + 6)) * 100)) : 0;
      const skorTotal = activeDates.length ? Math.round((0.45 * skorKetuntasan) + (0.25 * skorSiangSore) + (0.15 * skorKualitas) + (0.15 * skorBerkala)) : 0;

      let rewardLabel = 'Belum Ada Data', rewardCls = 'pill-muted';
      if (activeDates.length) {
        if (skorTotal >= 90) { rewardLabel = '🏆 Layak Reward Penuh'; rewardCls = 'pill-ok'; }
        else if (skorTotal >= 75) { rewardLabel = '🌟 Baik (Reward Standar)'; rewardCls = 'pill-ok'; }
        else if (skorTotal >= 60) { rewardLabel = '⚠️ Cukup (Pembinaan)'; rewardCls = 'pill-warn'; }
        else { rewardLabel = '🔴 Kurang (Evaluasi)'; rewardCls = 'pill-err'; }
      }

      return {
        nama: p.nama,
        zonesLabel: zoneNames.length ? zoneNames.join(', ') : 'Belum ada zona',
        assignedRoomsCount: assignedRoomsCount,
        activeDays: activeDates.length,
        targetArea: activeDates.length ? targetArea : 0,
        tuntasCount: tuntasCount,
        tanpaLaporan: tanpaLaporan,
        kontrolCount: kontrolLogs.length,
        dailyTaskCount: dailyTaskLogs.length,
        biweeklyCount: biweeklyLogs.length,
        openAudit: openAudit,
        resolvedAudit: resolvedAudit,
        skorKetuntasan: skorKetuntasan,
        skorSiangSore: skorSiangSore,
        skorKualitas: skorKualitas,
        skorBerkala: skorBerkala,
        skorTotal: skorTotal,
        rewardLabel: rewardLabel,
        rewardCls: rewardCls
      };
    }).sort((a, b) => b.skorTotal - a.skorTotal);
  }

  function isRoomPhotoRequired(z, roomName) {
    if (!z || !Array.isArray(z.no_photo_rooms)) return true;
    return z.no_photo_rooms.indexOf(roomName) === -1;
  }

  window.Views.kebersihan = function () {
    const today = todayIsoLocal();
    if (!_kebDate) _kebDate = today;
    if (!_kebSesi) _kebSesi = detectCurrentSessionId();

    const u = Store.user || {};
    const isPetugasOnly = Store.role === 'Petugas Kebersihan';
    const isAdminOrSarpras = ['Super Admin', 'Kepala Unit', 'Staf Sarpras'].indexOf(Store.role) !== -1;
    const allZones = getZones();

    // Isolasi ketat: tiap Petugas Kebersihan HANYA melihat zona tugasnya sendiri
    let visibleZones = allZones;
    if (isPetugasOnly) {
      visibleZones = allZones.filter(z => isUserAssignedToZone(z, u));
    } else if (_kebZona !== 'ALL') {
      visibleZones = allZones.filter(z => z.id === _kebZona);
    }

    const allLogs = getKebLogs().slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    const logs = allLogs.filter(l => String(l.tanggal || '').slice(0, 10) === _kebDate);
    const sesiObj = SESSIONS.find(s => s.id === _kebSesi) || SESSIONS[0];
    const biweeklyPeriod = getBiweeklyPeriod(_kebDate);
    const matchSession = (l, sesiId) => {
      if (sesiId === 'kontrol') return l.sesi === 'kontrol' || l.sesi === 'siang' || l.sesi === 'sore';
      return l.sesi === sesiId;
    };

    let cntBersih = 0, cntBelum = 0, cntPerlu = 0;
    const zoneBlocks = visibleZones.map(z => {
      const rooms = Array.isArray(z.rooms) ? z.rooms : [];
      const cards = rooms.map(roomName => {
        const roomLogsToday = logs.filter(l => l.ruang === roomName && (l.zona === z.nama || !l.zona) && (!l.jenis_tugas || l.jenis_tugas === 'Harian' || l.jenis_tugas === 'Audit Mendadak'));
        const latestAuditAny = roomLogsToday.find(l => l.status === 'Perlu Perbaikan');
        const sessionLog = roomLogsToday.find(l => matchSession(l, _kebSesi));
        const matchLog = (latestAuditAny && (!sessionLog || String(latestAuditAny.created_at || '') >= String(sessionLog.created_at || '')))
          ? latestAuditAny
          : sessionLog;
        const needPhoto = isRoomPhotoRequired(z, roomName);
        const isAudit = matchLog && matchLog.status === 'Perlu Perbaikan';
        const isOk = matchLog && (matchLog.status === 'Bersih' || matchLog.status === 'Terverifikasi');
        if (isAudit) cntPerlu++;
        else if (isOk) cntBersih++;
        else cntBelum++;

        const borderCol = isAudit ? '#DC2626' : (isOk ? '#15803D' : '#D97706');
        const pillHtml = isAudit
          ? '<span class="pill pill-err">🔴 Perlu Tindaklanjut</span>'
          : (matchLog && matchLog.status === 'Terverifikasi'
            ? '<span class="pill pill-ok">✅ Terverifikasi</span>'
            : (isOk ? '<span class="pill pill-ok">🟢 Bersih</span>' : '<span class="pill pill-warn">🟡 Belum Dicek</span>'));

        const timeLabel = matchLog && matchLog.created_at
          ? new Date(matchLog.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
          : '';

        return `
          <div class="card" style="padding:12px 14px;border-left:4px solid ${borderCol};display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px;">
                <strong style="font-size:13.5px;color:var(--navy);">${esc(roomName)}</strong>
                ${pillHtml}
              </div>
              <small style="color:var(--text-muted);display:block;">
                ${matchLog
                  ? (isAudit
                    ? (`<span style="color:#b91c1c;font-weight:600;">⚠️ Perlu Tindaklanjut Audit</span>${timeLabel ? ' • 🕒 ' + esc(timeLabel) : ''}${matchLog.catatan ? '<br/>📝 ' + esc(matchLog.catatan) : ''}`)
                    : (`👤 ${esc(matchLog.petugas_nama || z.petugas_nama || '-')}${timeLabel ? ' • 🕒 ' + esc(timeLabel) : ''}${matchLog.catatan ? '<br/>💬 ' + esc(matchLog.catatan) : ''}`))
                  : `PJ: ${esc(z.petugas_nama || 'Belum diatur')}`
                }
              </small>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--border-light);">
              ${isPetugasOnly || isAdminOrSarpras ? `<button type="button" class="btn ${isAudit ? 'btn-danger' : (isOk ? 'btn-outline' : 'btn-gold')} ${isPetugasOnly ? 'btn-sm btn-block' : 'btn-xs'}" onclick="Views.openKebLogModal('${esc(z.id)}','${esc(roomName)}','${esc(_kebSesi)}','Harian',${isAudit ? 'true' : 'false'})">${isAudit ? '📷 Upload Hasil Tindakan' : (needPhoto ? ('📷 ' + (isOk ? 'Foto Ulang' : 'Lapor Bersih')) : ('✅ ' + (isOk ? 'Cek Ulang' : 'Lapor Bersih')))}</button>` : ''}
              ${matchLog && matchLog.foto_url ? `<button type="button" class="btn btn-outline ${isPetugasOnly ? 'btn-sm' : 'btn-xs'}" onclick="Views.previewKebPhoto('${esc(matchLog.id)}')">🖼️ Lihat Bukti</button>` : ''}
              ${isAdminOrSarpras && matchLog && matchLog.status === 'Bersih' ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.kebAdminAction('${esc(matchLog.id)}','verify','${esc(z.id)}','${esc(roomName)}')">✅ Verifikasi</button>` : ''}
              ${isAdminOrSarpras ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.openKebMoveAreaModal('${esc(z.id)}','${esc(roomName)}')" title="Pindah zona / ubah / hapus area">⇄ Pindah</button>` : ''}
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="card mb-16">
          <div class="sec-head" style="margin-bottom:10px;flex-wrap:wrap;gap:8px;">
            <div>
              <h2 class="sec-title">${esc(z.nama)}</h2>
              <small style="color:var(--text-muted);">Petugas PJ: <strong>${esc(z.petugas_nama || 'Belum ditugaskan')}</strong> • ${rooms.length} area</small>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${['Super Admin', 'Kepala Unit'].indexOf(Store.role) !== -1 ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.openKebAddAreaModal('${esc(z.id)}')">+ Tambah Area</button>` : ''}
              ${isAdminOrSarpras ? `<button type="button" class="btn btn-navy btn-xs" onclick="Views.openKebZoneAuditModal('${esc(z.id)}')">⚡ Audit / WA Zona</button>` : ''}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;">
            ${cards || '<div style="color:var(--text-muted);font-size:12.5px;">Belum ada ruangan pada zona ini.</div>'}
          </div>
        </div>
      `;
    }).join('');

    const isOwnLog = l => (
      !isPetugasOnly ||
      String(l.petugas_email || '').toLowerCase() === String(u.email || '').toLowerCase() ||
      String(l.petugas_nama || '').trim().toLowerCase() === String(u.nama || '').trim().toLowerCase()
    );
    const dailyTaskLogs = logs.filter(l => (l.jenis_tugas === 'Tugas Harian' || l.jenis_tugas === 'Berkala') && isOwnLog(l));
    const biweeklyLogs = allLogs.filter(l => {
      const dt = String(l.tanggal || '').slice(0, 10);
      return l.jenis_tugas === '2 Mingguan' && dt >= biweeklyPeriod.startIso && dt <= biweeklyPeriod.endIso && isOwnLog(l);
    });
    const totalTugasMasuk = dailyTaskLogs.length + biweeklyLogs.length;

    return `
      <div class="container">
        <div class="page-header">
          <div>
            <div class="page-eyebrow">SARANA &amp; PRASARANA • KONTROL HARIAN &amp; 2 MINGGUAN</div>
            <h1 class="page-title">Pemantauan Kebersihan Kampus</h1>
            <p class="page-sub">${isPetugasOnly ? 'Daftar area tugas Anda (Bersih Pagi &amp; Kontrol Siang/Sore) serta tugas harian &amp; 2 mingguan.' : 'Pantau kebersihan area secara fleksibel (Bersih Pagi + Kontrol Siang/Sore agar tetap aktif) serta tugas harian &amp; 2 mingguan.'}</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openKebSupplyModal()">🧹 Ajukan Alat Kebersihan</button>
            ${['Super Admin', 'Kepala Unit'].indexOf(Store.role) !== -1 ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openKebAddAreaModal()">+ Tambah Area</button><button type="button" class="btn btn-navy btn-sm" onclick="Views.openKebZoneConfigModal()">⚙️ Atur Zona &amp; Petugas</button>` : ''}
          </div>
        </div>

        ${isPetugasOnly && !visibleZones.length ? `
          <div class="card" style="text-align:center;padding:28px;">
            <strong style="display:block;font-size:15px;margin-bottom:6px;">Zona Tugas Anda Belum Diatur</strong>
            <p style="color:var(--text-muted);margin:0;">Silakan hubungi Admin Darurat untuk menetapkan zona lantai tugas Anda di menu <em>Atur Zona &amp; Petugas</em>.</p>
          </div>
        ` : `
          <div class="pv-stat-grid mb-16">
            <div class="pv-stat"><div class="pv-stat-top"><span>Bersih (${esc(sesiObj.short)})</span>${icon('check-circle')}</div><div class="pv-stat-val tabular" style="color:#15803D;">${cntBersih}</div><div class="pv-stat-sub">area selesai dicek</div></div>
            <div class="pv-stat"><div class="pv-stat-top"><span>Belum Dicek</span>${icon('clock')}</div><div class="pv-stat-val tabular" style="color:#D97706;">${cntBelum}</div><div class="pv-stat-sub">menunggu laporan kamera</div></div>
            <div class="pv-stat"><div class="pv-stat-top"><span>Perlu Perbaikan / Audit</span>${icon('alert')}</div><div class="pv-stat-val tabular" style="color:#DC2626;">${cntPerlu}</div><div class="pv-stat-sub">harus segera dirapikan</div></div>
            <div class="pv-stat"><div class="pv-stat-top"><span>Tugas Harian &amp; 2 Mingguan</span>${icon('sparkles')}</div><div class="pv-stat-val tabular" style="color:var(--navy);">${totalTugasMasuk}</div><div class="pv-stat-sub">${dailyTaskLogs.length} harian • ${biweeklyLogs.length} 2-mingguan</div></div>
          </div>

          <div class="tab-bar mb-16">
            <button type="button" class="tab-btn ${_kebTab === 'harian' ? 'active' : ''}" onclick="Views.setKebTab('harian')">🧹 Kontrol Area (Pagi &amp; Siang/Sore)</button>
            <button type="button" class="tab-btn ${_kebTab === 'berkala' ? 'active' : ''}" onclick="Views.setKebTab('berkala')">🗓️ Tugas Harian &amp; 2 Mingguan</button>
            <button type="button" class="tab-btn ${_kebTab === 'matrix' ? 'active' : ''}" onclick="Views.setKebTab('matrix')">📊 Matrix Kinerja &amp; Reward</button>
          </div>

          ${_kebTab === 'matrix' ? (() => {
            const curMonth = _kebMonth || (_kebDate || today).slice(0, 7);
            const matrixRows = computeKebMatrix(curMonth, allZones, allLogs, isPetugasOnly, u);
            return `
              <div class="card mb-16">
                <div class="sec-head" style="flex-wrap:wrap;gap:10px;margin-bottom:12px;">
                  <div>
                    <h2 class="sec-title">Matrix Kinerja Totalitas &amp; Evaluasi Reward</h2>
                    <small style="color:var(--text-muted);">Penilaian otomatis: <strong>45% Ketuntasan Area</strong> + <strong>25% Keaktifan Siang/Sore</strong> + <strong>15% Kualitas Bebas Audit</strong> + <strong>15% Tugas Harian &amp; 2 Mingguan</strong>.</small>
                  </div>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <input type="month" class="input" style="width:auto;" value="${esc(curMonth)}" onchange="Views.setKebMonth(this.value)"/>
                    ${!isPetugasOnly ? `<button type="button" class="btn btn-navy btn-sm" onclick="Views.exportKebMatrixPdf()">🖨️ Cetak Rekap Reward</button>` : ''}
                  </div>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Petugas &amp; Zona Tugas</th>
                        <th>Tuntas / Target</th>
                        <th>Kontrol Siang/Sore</th>
                        <th>Tanpa Laporan</th>
                        <th>Audit / Tindaklanjut</th>
                        <th>Harian &amp; 2 Mingguan</th>
                        <th>Skor Totalitas</th>
                        <th>Rekomendasi Reward</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${matrixRows.length ? matrixRows.map(r => `
                        <tr>
                          <td>
                            <strong>${esc(r.nama)}</strong>
                            <small style="display:block;color:var(--text-muted);">${esc(r.zonesLabel)} • ${r.assignedRoomsCount} area</small>
                          </td>
                          <td class="tabular"><strong>${r.tuntasCount}</strong> / ${r.targetArea} <small style="display:block;color:var(--text-muted);">${r.skorKetuntasan}% (${r.activeDays} hari aktif)</small></td>
                          <td class="tabular"><strong>${r.kontrolCount}</strong> lap. <small style="display:block;color:var(--text-muted);">${r.skorSiangSore}% aktif</small></td>
                          <td class="tabular"><strong style="color:${r.tanpaLaporan > 0 ? '#D97706' : '#15803D'};">${r.tanpaLaporan}</strong> <small style="display:block;color:var(--text-muted);">area terlewat</small></td>
                          <td class="tabular">
                            <span style="color:${r.openAudit > 0 ? '#DC2626' : '#15803D'};font-weight:700;">${r.openAudit} terbuka</span>
                            <small style="display:block;color:var(--text-muted);">${r.resolvedAudit} selesai • Kualitas ${r.skorKualitas}%</small>
                          </td>
                          <td class="tabular"><strong>${r.dailyTaskCount}</strong> harian • <strong>${r.biweeklyCount}</strong> 2-mgg <small style="display:block;color:var(--text-muted);">Skor ${r.skorBerkala}%</small></td>
                          <td class="tabular" style="min-width:120px;">
                            <div style="display:flex;align-items:center;gap:6px;">
                              <strong style="font-size:15px;color:var(--navy);">${r.skorTotal}</strong><small style="color:var(--text-muted);">/100</small>
                            </div>
                            <div style="height:6px;background:var(--bg-subtle);border-radius:99px;overflow:hidden;margin-top:4px;border:1px solid var(--border-light);">
                              <div style="height:100%;width:${r.skorTotal}%;background:${r.skorTotal >= 75 ? '#15803D' : (r.skorTotal >= 60 ? '#D97706' : '#DC2626')};"></div>
                            </div>
                          </td>
                          <td><span class="pill ${r.rewardCls}">${esc(r.rewardLabel)}</span></td>
                        </tr>
                      `).join('') : `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada petugas kebersihan terdaftar pada zona tugas.</td></tr>`}
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          })() : _kebTab === 'harian' ? `
            <div class="pv-toolbar">
              <div class="tab-bar" style="margin:0;">
                ${SESSIONS.map(s => `<button type="button" class="tab-btn ${_kebSesi === s.id ? 'active' : ''}" onclick="Views.setKebSesi('${s.id}')">${esc(s.label)}</button>`).join('')}
              </div>
              <input type="date" class="input" style="width:auto;" value="${esc(_kebDate)}" onchange="Views.setKebDate(this.value)"/>
              ${!isPetugasOnly ? `
                <select class="select" onchange="Views.setKebZona(this.value)">
                  <option value="ALL" ${_kebZona === 'ALL' ? 'selected' : ''}>Semua Zona (${allZones.length})</option>
                  ${allZones.map(z => `<option value="${esc(z.id)}" ${_kebZona === z.id ? 'selected' : ''}>${esc(z.nama)} (${esc(z.petugas_nama || '-')})</option>`).join('')}
                </select>
              ` : ''}
            </div>
            ${zoneBlocks}
          ` : `
            <div class="card mb-16">
              <div class="sec-head" style="flex-wrap:wrap;gap:8px;margin-bottom:12px;">
                <div>
                  <h2 class="sec-title">1. Tugas Harian (Kontrol Aktif Setelah Jam 08.00)</h2>
                  <small style="color:var(--text-muted);">Memastikan petugas tetap peduli kebersihan sepanjang hari, tidak hanya pagi hari • Tanggal ${esc(_kebDate)}</small>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;">
                ${DAILY_EXTRA_TASKS.map((taskTitle, idx) => {
                  const hit = dailyTaskLogs.find(l => l.ruang === taskTitle);
                  const tTime = hit && hit.created_at ? new Date(hit.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : '';
                  return `
                    <div class="card" style="padding:12px 14px;border-left:4px solid ${hit ? '#15803D' : '#D97706'};display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
                      <div>
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px;">
                          <strong style="font-size:13px;color:var(--navy);">${idx + 1}. ${esc(taskTitle)}</strong>
                          ${hit ? '<span class="pill pill-ok">✅ Selesai</span>' : '<span class="pill pill-warn">⏳ Belum</span>'}
                        </div>
                        <small style="color:var(--text-muted);">${hit ? ('👤 ' + esc(hit.petugas_nama) + (tTime ? ' • 🕒 ' + esc(tTime) : '')) : 'Belum ada laporan hari ini'}</small>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${(visibleZones[0] && (isPetugasOnly || isAdminOrSarpras)) ? `<button type="button" class="btn ${hit ? 'btn-outline' : 'btn-gold'} btn-xs" onclick="Views.openKebLogModal('${esc(visibleZones[0].id)}','${esc(taskTitle)}','kontrol','Tugas Harian')">📷 ${hit ? 'Lapor Ulang' : 'Lapor Selesai'}</button>` : ''}
                        ${hit && hit.foto_url ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.previewKebPhoto('${esc(hit.id)}')">🖼️ Bukti</button>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="card">
              <div class="sec-head" style="flex-wrap:wrap;gap:8px;margin-bottom:12px;">
                <div>
                  <h2 class="sec-title">2. Tugas 2 Mingguan (Deep Clean Berkala)</h2>
                  <small style="color:var(--text-muted);">Pembersihan mendalam agar kualitas kebersihan kampus maksimal • <strong>${esc(biweeklyPeriod.label)}</strong></small>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;">
                ${BIWEEKLY_TASKS.map((taskTitle, idx) => {
                  const hit = biweeklyLogs.find(l => l.ruang === taskTitle);
                  const tDate = hit && hit.tanggal ? String(hit.tanggal).slice(0, 10) : '';
                  return `
                    <div class="card" style="padding:12px 14px;border-left:4px solid ${hit ? '#15803D' : '#1E3A8A'};display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
                      <div>
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px;">
                          <strong style="font-size:13px;color:var(--navy);">${idx + 1}. ${esc(taskTitle)}</strong>
                          ${hit ? '<span class="pill pill-ok">✅ Selesai</span>' : '<span class="pill pill-muted">📌 Terjadwal</span>'}
                        </div>
                        <small style="color:var(--text-muted);">${hit ? ('👤 ' + esc(hit.petugas_nama) + (tDate ? ' • 📅 ' + esc(tDate) : '')) : 'Target selesai dalam ' + esc(biweeklyPeriod.label)}</small>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${(visibleZones[0] && (isPetugasOnly || isAdminOrSarpras)) ? `<button type="button" class="btn ${hit ? 'btn-outline' : 'btn-navy'} btn-xs" onclick="Views.openKebLogModal('${esc(visibleZones[0].id)}','${esc(taskTitle)}','kontrol','2 Mingguan')">📷 ${hit ? 'Foto Ulang' : 'Lapor 2 Mingguan'}</button>` : ''}
                        ${hit && hit.foto_url ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.previewKebPhoto('${esc(hit.id)}')">🖼️ Bukti</button>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `}
        `}
      </div>
    `;
  };

  window.Views.setKebTab = function (t) { _kebTab = t; App.rerenderActive(); };
  window.Views.setKebSesi = function (s) { _kebSesi = s; App.rerenderActive(); };
  window.Views.setKebDate = function (d) { _kebDate = d || todayIsoLocal(); App.rerenderActive(); };
  window.Views.setKebZona = function (z) { _kebZona = z; App.rerenderActive(); };
  window.Views.setKebMonth = function (m) { _kebMonth = m || todayIsoLocal().slice(0, 7); App.rerenderActive(); };
  window.Views.exportKebMatrixPdf = function () {
    const curMonth = _kebMonth || (_kebDate || todayIsoLocal()).slice(0, 7);
    const rows = computeKebMatrix(curMonth, getZones(), getKebLogs(), false, null);
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return App.toast('Izinkan pop-up browser untuk mencetak rekap.', 'warn');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Rekap Kinerja Kebersihan ${esc(curMonth)}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}h2{margin:0 0 4px}p{margin:0 0 16px;color:#475569;font-size:13px}table{width:100%;border-collapse:collapse;font-size:12.5px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style></head><body><h2>Rekap Matrix Kinerja &amp; Reward Petugas Kebersihan</h2><p>Periode: ${esc(curMonth)} • Dicetak: ${new Date().toLocaleDateString('id-ID')}</p><table><thead><tr><th>Petugas</th><th>Zona</th><th>Tuntas/Target</th><th>Siang/Sore</th><th>Tanpa Laporan</th><th>Audit</th><th>Harian &amp; 2-Mgg</th><th>Skor</th><th>Rekomendasi</th></tr></thead><tbody>${rows.map(r => `<tr><td><strong>${esc(r.nama)}</strong></td><td>${esc(r.zonesLabel)}</td><td>${r.tuntasCount}/${r.targetArea} (${r.skorKetuntasan}%)</td><td>${r.kontrolCount} (${r.skorSiangSore}%)</td><td>${r.tanpaLaporan}</td><td>${r.openAudit} terbuka / ${r.resolvedAudit} selesai</td><td>${r.dailyTaskCount} harian, ${r.biweeklyCount} 2-mgg</td><td><strong>${r.skorTotal}/100</strong></td><td>${esc(r.rewardLabel)}</td></tr>`).join('')}</tbody></table><script>window.onload=function(){window.print();};<\/script></body></html>`);
    win.document.close();
  };

  let _pendingKebPhoto = null;
  window.Views.openKebLogModal = function (zonaId, roomName, sesiId, jenisTugas, forcePhoto) {
    _pendingKebPhoto = null;
    const z = getZones().find(x => x.id === zonaId) || { id: zonaId, nama: 'Zona Tugas' };
    const sesiObj = SESSIONS.find(s => s.id === sesiId) || SESSIONS[0];
    const wajibFoto = Boolean(forcePhoto) || (jenisTugas && jenisTugas !== 'Harian') || isRoomPhotoRequired(z, roomName);
    App.openModal((forcePhoto ? 'Upload Hasil Tindakan — ' : 'Lapor Kebersihan — ') + roomName, `
      <form id="frmKebLog" onsubmit="Views.saveKebLog(event, '${esc(z.id)}', '${esc(roomName)}', '${esc(sesiId)}', '${esc(jenisTugas || 'Harian')}', ${wajibFoto ? 'true' : 'false'})">
        <div style="padding:8px 12px;border-radius:8px;background:var(--bg-subtle);font-size:12.5px;margin-bottom:12px;">
          📍 <strong>${esc(z.nama)}</strong> • 🕒 <strong>${esc(sesiObj.label)}</strong>
        </div>
        <div class="form-group">
          <label class="form-label">Checklist Kebersihan</label>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${CHECKLIST_ITEMS.map((c, idx) => `
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
                <input type="checkbox" name="kebChk" value="${esc(c)}" ${idx < 3 ? 'checked' : ''}/> <span>${esc(c)}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Foto Bukti Kamera Langsung ${wajibFoto ? '*' : '<small style="color:var(--text-muted);font-weight:400;">(Opsional untuk area ini)</small>'} <small style="color:var(--text-muted);font-weight:400;">(Otomatis diberi watermark jam)</small></label>
          <input type="file" id="kebCamFile" accept="image/*" capture="environment" style="display:none;" onchange="Views.onKebPhotoSelect(this, '${esc(roomName)}', '${esc(sesiObj.short)}')"/>
          <button type="button" class="btn btn-navy btn-sm" onclick="document.getElementById('kebCamFile').click()">📷 Ambil Foto Kamera</button>
          <div id="kebCamPreview" style="margin-top:8px;font-size:12px;color:var(--text-muted);">${wajibFoto ? 'Belum ada foto diambil.' : 'Area ini tidak wajib foto (boleh langsung simpan atau tambah foto opsional).'}</div>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan Kondisi (Opsional)</label>
          <input class="input" id="kebNote" placeholder="Contoh: Sabun toilet habis / lampu berkedip"/>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmKebLog').requestSubmit()">Simpan Laporan</button>`);
  };

  window.Views.onKebPhotoSelect = async function (inp, roomName, sesiLabel) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const u = Store.user || {};
    _pendingKebPhoto = await compressWatermarkedPhoto(f, { ruang: roomName, sesiLabel: sesiLabel, petugas: u.nama || 'Petugas' });
    const prev = document.getElementById('kebCamPreview');
    if (prev && _pendingKebPhoto) {
      prev.innerHTML = `<img src="${esc(_pendingKebPhoto.previewUrl)}" alt="Bukti" style="width:100%;max-height:180px;object-fit:cover;border-radius:8px;border:1px solid var(--border-light);"/>`;
    }
  };

  window.Views.saveKebLog = function (e, zonaId, roomName, sesiId, jenisTugas, wajibFoto) {
    e.preventDefault();
    const needPhoto = wajibFoto !== false;
    if (needPhoto && !_pendingKebPhoto) return App.toast('Wajib ambil foto bukti lewat kamera terlebih dahulu!', 'warn');
    const z = getZones().find(x => x.id === zonaId) || { nama: 'Zona Tugas' };
    const u = Store.user || {};
    const checklist = Array.from(document.querySelectorAll('#frmKebLog input[name="kebChk"]:checked')).map(el => el.value);
    const catatan = (document.getElementById('kebNote') && document.getElementById('kebNote').value.trim()) || '';
    const photo = _pendingKebPhoto || { previewUrl: '', base64: '', name: '', mimeType: '' };
    _pendingKebPhoto = null;
    const id = 'KBR-' + Date.now().toString(36).toUpperCase();
    const item = {
      id: id,
      tanggal: _kebDate || todayIsoLocal(),
      sesi: sesiId,
      zona: z.nama,
      ruang: roomName,
      jenis_tugas: jenisTugas,
      checklist: checklist,
      checklist_json: JSON.stringify(checklist),
      catatan: catatan,
      foto_url: photo.previewUrl,
      petugas_nama: u.nama || 'Petugas Kebersihan',
      petugas_email: u.email || '',
      status: 'Bersih',
      created_at: new Date().toISOString()
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.kebersihan)) s.kebersihan = [];
      s.kebersihan.unshift(item);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Mengunggah foto bukti & menyimpan laporan...', 'ok');
    if (Store.token) {
      API.call('kebersihan.log', Object.assign({}, item, {
        foto_url: '',
        fileBase64: photo.base64,
        fileName: photo.name,
        fileMime: photo.mimeType
      })).then(function (res) {
        if (res && res.success && res.data) {
          Store.mutate(function (s) {
            const idx = (s.kebersihan || []).findIndex(x => x.id === id);
            if (idx >= 0) s.kebersihan[idx] = Object.assign({}, s.kebersihan[idx], res.data);
          });
          App.toast('Laporan kebersihan tersimpan di server!', 'ok');
        } else if (!res || !res.success) {
          App.toast((res && res.message) || 'Gagal menyimpan ke server.', 'err');
        }
      }).catch(function (err) {
        if (err && err.message) App.toast(err.message, 'err');
      });
    }
  };

  window.Views.previewKebPhoto = function (logId) {
    const l = getKebLogs().find(x => String(x.id) === String(logId));
    if (!l || !l.foto_url) return App.toast('Foto tidak ditemukan.', 'warn');
    let chk = [];
    try { chk = Array.isArray(l.checklist) ? l.checklist : JSON.parse(l.checklist_json || '[]'); } catch (_) {}
    App.openModal('Bukti Kebersihan — ' + l.ruang, `
      <div style="text-align:center;background:#0f172a;border-radius:10px;padding:8px;margin-bottom:10px;">
        <img src="${esc(l.foto_url)}" alt="Bukti" style="max-width:100%;max-height:60vh;border-radius:8px;object-fit:contain;display:block;margin:0 auto;"/>
      </div>
      <div style="font-size:12.5px;">
        <div><strong>Petugas:</strong> ${esc(l.petugas_nama)} • <strong>Sesi:</strong> ${esc(l.sesi)} • <strong>Tanggal:</strong> ${esc(l.tanggal)}</div>
        ${chk.length ? `<div style="margin-top:6px;"><strong>Checklist:</strong> ${chk.map(c => '✓ ' + esc(c)).join(' • ')}</div>` : ''}
        ${l.catatan ? `<div style="margin-top:4px;"><strong>Catatan:</strong> ${esc(l.catatan)}</div>` : ''}
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`, 'modal-lg');
  };

  window.Views.kebAdminAction = function (logId, mode, zonaId, roomName, catatan) {
    const z = getZones().find(x => x.id === zonaId) || {};
    const pjs = getZonePjs(z);
    const pjNames = pjs.map(p => p.nama).filter(Boolean).join(', ') || z.petugas_nama || '';
    const pjEmails = pjs.map(p => p.email).filter(Boolean).join(', ') || z.petugas_email || '';
    const pjHps = pjs.map(p => p.hp).filter(Boolean);
    const sesiObj = SESSIONS.find(s => s.id === _kebSesi) || SESSIONS[0];
    if (mode === 'verify' && logId) {
      Store.mutate(s => {
        const hit = (s.kebersihan || []).find(x => x.id === logId);
        if (hit) hit.status = 'Terverifikasi';
      });
      App.rerenderActive();
    }
    API.call('kebersihan.verifyOrRemind', {
      id: logId,
      mode: mode,
      zona: z.nama || '',
      ruang: roomName,
      sesi: _kebSesi,
      sesi_label: sesiObj.label,
      tanggal: _kebDate || todayIsoLocal(),
      petugas_nama: pjNames,
      petugas_email: pjEmails,
      petugas_hp: pjHps.join(', '),
      petugas_hps: pjHps,
      catatan: catatan || ''
    }).then(function (res) {
      App.toast((res && res.message) || 'Tindakan terkirim.', res && res.success ? 'ok' : 'err');
      if (res && res.success && mode === 'audit') App.rerenderActive();
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server.', 'err');
    });
  };

  window.Views.kebRemindZone = function (zonaId) {
    Views.kebAdminAction('', 'remind', zonaId, 'Area ' + (getZones().find(z => z.id === zonaId)?.nama || 'Zona'), '');
  };

  window.Views.toggleKebAuditRoomNote = function (chk) {
    const wrap = chk && chk.closest ? chk.closest('.kza-room-item') : null;
    const inpWrap = wrap ? wrap.querySelector('.kza-room-note-wrap') : null;
    if (inpWrap) {
      inpWrap.style.display = chk.checked ? 'block' : 'none';
      if (chk.checked) {
        const inp = inpWrap.querySelector('input');
        if (inp) inp.focus();
      }
    }
  };

  window.Views.openKebZoneAuditModal = function (zonaId) {
    const z = getZones().find(x => x.id === zonaId);
    if (!z) return;
    const rooms = Array.isArray(z.rooms) ? z.rooms : [];
    const sesiObj = SESSIONS.find(s => s.id === _kebSesi) || SESSIONS[0];
    App.openModal('Audit & Kirim WA — ' + z.nama, `
      <form id="frmKebZoneAudit" onsubmit="Views.submitKebZoneAudit(event, '${esc(z.id)}')">
        <div style="padding:8px 12px;border-radius:8px;background:var(--bg-subtle);font-size:12.5px;margin-bottom:10px;">
          👤 Petugas PJ: <strong>${esc(z.petugas_nama || 'Belum diatur')}</strong> • 🕒 <strong>${esc(sesiObj.label)}</strong>
        </div>
        <div class="form-group">
          <label class="form-label">Pilih Area yang Perlu Tindaklanjut (centang untuk isi catatan per ruang)</label>
          <div style="max-height:220px;overflow-y:auto;border:1px solid var(--border-light);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:8px;">
            ${rooms.map((rm, idx) => `
              <div class="kza-room-item" style="padding-bottom:6px;${idx < rooms.length - 1 ? 'border-bottom:1px dashed var(--border-light);' : ''}">
                <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;font-weight:600;color:var(--navy);">
                  <input type="checkbox" name="kzaRoom" value="${esc(rm)}" onchange="Views.toggleKebAuditRoomNote(this)"/> <span>${esc(rm)}</span>
                </label>
                <div class="kza-room-note-wrap" style="display:none;margin-top:6px;padding-left:22px;">
                  <input type="text" class="input kza-room-note" data-room="${esc(rm)}" placeholder="Catatan khusus ${esc(rm)} (mis. kaca berdebu / lantai lengket)..." style="padding:6px 10px;font-size:12.5px;" />
                </div>
              </div>
            `).join('') || '<small style="color:var(--text-muted);">Belum ada area di zona ini.</small>'}
          </div>
          <small style="color:var(--text-muted);display:block;margin-top:4px;">Ruang yang dicentang otomatis berstatus <strong>Perlu Tindaklanjut</strong> &amp; petugas wajib upload foto hasil tindakan.</small>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Catatan General / Instruksi Umum (Opsional)</label>
          <textarea class="textarea" id="kzaNote" rows="2" placeholder="Contoh: Mohon segera dirapikan sebelum jam perkuliahan siang &amp; upload foto hasil tindakan."></textarea>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmKebZoneAudit').requestSubmit()">📲 Kirim Audit &amp; WA</button>`);
  };

  window.Views.submitKebZoneAudit = function (e, zonaId) {
    e.preventDefault();
    const checkedEls = Array.from(document.querySelectorAll('#frmKebZoneAudit input[name="kzaRoom"]:checked'));
    const generalNote = (document.getElementById('kzaNote') && document.getElementById('kzaNote').value.trim()) || '';
    const z = getZones().find(x => x.id === zonaId) || {};
    const pjs = getZonePjs(z);
    const pjNames = pjs.map(p => p.nama).filter(Boolean).join(', ') || z.petugas_nama || '';
    const pjEmails = pjs.map(p => p.email).filter(Boolean).join(', ') || z.petugas_email || '';
    const pjHps = pjs.map(p => p.hp).filter(Boolean);
    const sesiObj = SESSIONS.find(s => s.id === _kebSesi) || SESSIONS[0];
    const tgl = _kebDate || todayIsoLocal();
    App.closeModal();

    if (!checkedEls.length) {
      Views.kebAdminAction('', 'remind', zonaId, z.nama || 'Zona Kebersihan', generalNote);
      return;
    }

    const logs = getKebLogs().filter(l => String(l.tanggal || '').slice(0, 10) === tgl && (l.sesi === _kebSesi || (_kebSesi === 'kontrol' && (l.sesi === 'siang' || l.sesi === 'sore'))));
    const auditItems = checkedEls.map(function (chk) {
      const rm = chk.value;
      const wrap = chk.closest ? chk.closest('.kza-room-item') : null;
      const rmNote = (wrap && wrap.querySelector('.kza-room-note')?.value || '').trim();
      const combinedNote = [rmNote, generalNote].filter(Boolean).join(' • ') || 'Perlu tindaklanjut audit';
      const hit = logs.find(l => l.ruang === rm);
      const itemId = hit ? hit.id : ('KBR-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase());
      Store.mutate(s => {
        if (!Array.isArray(s.kebersihan)) s.kebersihan = [];
        if (hit) {
          const r = s.kebersihan.find(x => x.id === hit.id);
          if (r) { r.status = 'Perlu Perbaikan'; r.catatan = combinedNote; }
        } else {
          s.kebersihan.unshift({
            id: itemId,
            tanggal: tgl,
            sesi: _kebSesi,
            zona: z.nama || '',
            ruang: rm,
            jenis_tugas: 'Audit Mendadak',
            checklist_json: '[]',
            catatan: combinedNote,
            foto_url: '',
            petugas_nama: pjNames,
            petugas_email: pjEmails,
            status: 'Perlu Perbaikan',
            created_at: new Date().toISOString()
          });
        }
      });
      return { id: itemId, has_existing: Boolean(hit), ruang: rm, room_note: rmNote, catatan: combinedNote };
    });

    App.rerenderActive();
    API.call('kebersihan.verifyOrRemind', {
      mode: 'audit',
      zona: z.nama || '',
      ruang: auditItems.map(i => i.ruang).join(', '),
      items: auditItems,
      sesi: _kebSesi,
      sesi_label: sesiObj.label,
      tanggal: tgl,
      petugas_nama: pjNames,
      petugas_email: pjEmails,
      petugas_hp: pjHps.join(', '),
      petugas_hps: pjHps,
      catatan: generalNote
    }).then(function (res) {
      App.toast((res && res.message) || 'Audit & WA tindaklanjut terkirim.', res && res.success ? 'ok' : 'err');
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server.', 'err');
    });
  };

  window.Views.openKebAddAreaModal = function (presetZonaId) {
    const zones = getZones();
    App.openModal('Tambah Area / Ruangan Kebersihan', `
      <form id="frmKebAddArea" onsubmit="Views.saveKebAddArea(event)">
        <div class="form-group">
          <label class="form-label">Pilih Zona *</label>
          <select class="select" id="kaZona">
            ${zones.map(z => `<option value="${esc(z.id)}" ${presetZonaId === z.id ? 'selected' : ''}>${esc(z.nama)} (${esc(z.petugas_nama || 'Belum ada PJ')})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Nama Area / Ruangan Baru *</label>
          <input class="input" id="kaNama" required placeholder="Contoh: Toilet Lt 2, Tangga Barat, Halaman Depan, Musala"/>
          <small style="color:var(--text-muted);display:block;margin-top:4px;">Bisa masukkan beberapa area sekaligus dengan dipisahkan koma.</small>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmKebAddArea').requestSubmit()">Simpan Area</button>`);
  };

  window.Views.saveKebAddArea = function (e) {
    e.preventDefault();
    const zonaId = document.getElementById('kaZona').value;
    const raw = document.getElementById('kaNama').value;
    const newAreas = raw.split(',').map(x => x.trim()).filter(Boolean);
    if (!newAreas.length) return;
    const zones = getZones();
    const nextZones = zones.map(z => {
      if (z.id !== zonaId) return z;
      const curRooms = Array.isArray(z.rooms) ? z.rooms.slice() : [];
      newAreas.forEach(a => {
        if (!curRooms.some(r => r.toLowerCase() === a.toLowerCase())) curRooms.push(a);
      });
      return Object.assign({}, z, { rooms: curRooms });
    });
    Store.mutate(s => {
      if (!s.settings) s.settings = {};
      s.settings.KEBERSIHAN_ZONA_JSON = JSON.stringify(nextZones);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast(newAreas.length + ' area ditambahkan ke zona!', 'ok');
    API.call('kebersihan.saveZones', { zones: nextZones }).catch(function () {});
  };

  window.Views.openKebZoneConfigModal = function () {
    const zones = getZones();
    const petugasUsers = (Store.data.users || []).filter(u => u.peran === 'Petugas Kebersihan' && u.status_aktif !== false);
    App.openModal('Atur Zona & Petugas Kebersihan', `
      <form id="frmKebZones" onsubmit="Views.saveKebZoneConfig(event)">
        <small style="display:block;color:var(--text-muted);margin-bottom:10px;">Bisa pilih lebih dari 1 Petugas PJ per zona. Setiap petugas hanya melihat zona yang ditugaskan kepadanya.</small>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${zones.map((z, idx) => {
            const curPjs = getZonePjs(z);
            return `
            <div style="padding:10px 12px;border:1px solid var(--border-light);border-radius:10px;background:var(--bg-subtle);">
              <div class="form-group">
                <label class="form-label">Nama Zona ${idx + 1}</label>
                <input class="input" id="kzNama-${idx}" value="${esc(z.nama)}" required/>
              </div>
              <div class="form-group">
                <label class="form-label">Petugas PJ (boleh pilih lebih dari 1)</label>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  ${petugasUsers.length ? petugasUsers.map(u => {
                    const isChk = curPjs.some(p =>
                      (u.email && String(p.email || '').toLowerCase() === String(u.email).toLowerCase()) ||
                      (u.nama && String(p.nama || '').toLowerCase() === String(u.nama).toLowerCase())
                    );
                    return `
                      <label style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;border:1px solid var(--border-light);background:var(--bg-surface);font-size:12.5px;cursor:pointer;">
                        <input type="checkbox" name="kzPj-${idx}" value="${esc(u.email)}" data-nama="${esc(u.nama)}" data-hp="${esc(u.hp || '')}" ${isChk ? 'checked' : ''}/>
                        <span>${esc(u.nama)} <small style="color:var(--text-muted);">(${esc(u.hp || 'no WA')})</small></span>
                      </label>
                    `;
                  }).join('') : '<small style="color:var(--text-muted);">Belum ada akun peran Petugas Kebersihan di Data Pengguna.</small>'}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Daftar Ruangan / Area (pisahkan koma)</label>
                <textarea class="textarea" id="kzRooms-${idx}" rows="2">${esc((z.rooms || []).join(', '))}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Area Wajib Upload Foto <small style="color:var(--text-muted);font-weight:400;">(Hilangkan centang jika area cukup laporan tanpa foto)</small></label>
                <div style="display:flex;flex-wrap:wrap;gap:6px;max-height:110px;overflow-y:auto;padding:6px 8px;border:1px solid var(--border-light);border-radius:8px;background:var(--bg-surface);">
                  ${(z.rooms || []).map(rm => {
                    const reqPhoto = isRoomPhotoRequired(z, rm);
                    return `
                      <label style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;border:1px solid var(--border-light);font-size:12px;cursor:pointer;">
                        <input type="checkbox" name="kzPhoto-${idx}" value="${esc(rm)}" ${reqPhoto ? 'checked' : ''}/>
                        <span>${esc(rm)}</span>
                      </label>
                    `;
                  }).join('') || '<small style="color:var(--text-muted);">Belum ada ruangan.</small>'}
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmKebZones').requestSubmit()">Simpan Zona</button>`, 'modal-lg');
  };

  window.Views.saveKebZoneConfig = function (e) {
    e.preventDefault();
    const prevZones = getZones();
    const nextZones = prevZones.map((z, idx) => {
      const chks = Array.from(document.querySelectorAll('#frmKebZones input[name="kzPj-' + idx + '"]:checked'));
      const pjs = chks.map(el => ({
        email: el.value || '',
        nama: (el.dataset && el.dataset.nama) || '',
        hp: (el.dataset && el.dataset.hp) || ''
      }));
      const roomsStr = (document.getElementById('kzRooms-' + idx) && document.getElementById('kzRooms-' + idx).value) || '';
      const roomsList = roomsStr.split(',').map(x => x.trim()).filter(Boolean);
      const photoChks = Array.from(document.querySelectorAll('#frmKebZones input[name="kzPhoto-' + idx + '"]'));
      const uncheckedRooms = photoChks.filter(el => !el.checked).map(el => el.value);
      const prevNoPhoto = Array.isArray(z.no_photo_rooms) ? z.no_photo_rooms : [];
      const noPhotoRooms = roomsList.filter(rm => uncheckedRooms.indexOf(rm) !== -1 || (photoChks.every(el => el.value !== rm) && prevNoPhoto.indexOf(rm) !== -1));
      return {
        id: z.id,
        nama: (document.getElementById('kzNama-' + idx) && document.getElementById('kzNama-' + idx).value.trim()) || z.nama,
        pjs: pjs,
        petugas_email: pjs.map(p => p.email).filter(Boolean).join(', '),
        petugas_nama: pjs.map(p => p.nama).filter(Boolean).join(', '),
        petugas_hp: pjs.map(p => p.hp).filter(Boolean).join(', '),
        rooms: roomsList,
        no_photo_rooms: noPhotoRooms
      };
    });
    Store.mutate(s => {
      if (!s.settings) s.settings = {};
      s.settings.KEBERSIHAN_ZONA_JSON = JSON.stringify(nextZones);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Menyimpan zona & PJ ke server...', 'ok');
    API.call('kebersihan.saveZones', { zones: nextZones }).then(function (res) {
      if (res && res.success) App.toast('Pengaturan zona & PJ tersimpan di server!', 'ok');
      else App.toast((res && res.message) || 'Gagal menyimpan zona ke server. Pastikan GAS sudah di-deploy!', 'err');
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server.', 'err');
    });
  };

  window.Views.openKebMoveAreaModal = function (fromZoneId, roomName) {
    const zones = getZones();
    const curZone = zones.find(z => z.id === fromZoneId) || zones[0];
    const reqPhoto = isRoomPhotoRequired(curZone, roomName);
    App.openModal('Pindah / Edit Area — ' + roomName, `
      <form id="frmKebMoveArea" onsubmit="Views.saveKebMoveArea(event, '${esc(fromZoneId)}', '${esc(roomName)}')">
        <div class="form-group">
          <label class="form-label">Nama Ruangan / Area *</label>
          <input class="input" id="kmRoomName" required value="${esc(roomName)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Pindahkan ke Zona</label>
          <select class="select" id="kmTargetZone">
            ${zones.map(z => `<option value="${esc(z.id)}" ${z.id === fromZoneId ? 'selected' : ''}>${esc(z.nama)} (${esc(z.petugas_nama || 'Belum ada PJ')})</option>`).join('')}
          </select>
          <small style="display:block;color:var(--text-muted);margin-top:4px;">Saat ini berada di: <strong>${esc(curZone ? curZone.nama : fromZoneId)}</strong></small>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;font-weight:600;">
            <input type="checkbox" id="kmWajibFoto" ${reqPhoto ? 'checked' : ''}/>
            <span>📷 Wajib Upload Foto Bukti saat Lapor Bersih</span>
          </label>
          <small style="display:block;color:var(--text-muted);margin-top:3px;padding-left:24px;">Hilangkan centang jika area ini cukup checklist tanpa wajib foto (kecuali saat ada Audit Tindaklanjut).</small>
        </div>
      </form>
    `, `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.deleteKebArea('${esc(fromZoneId)}','${esc(roomName)}')">🗑️ Hapus Area</button><div style="display:flex;gap:8px;"><button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmKebMoveArea').requestSubmit()">Simpan</button></div>`);
  };

  window.Views.saveKebMoveArea = function (e, fromZoneId, oldRoomName) {
    e.preventDefault();
    const newName = (document.getElementById('kmRoomName')?.value || '').trim();
    const targetZoneId = (document.getElementById('kmTargetZone')?.value || fromZoneId).trim();
    const wajibFoto = Boolean(document.getElementById('kmWajibFoto')?.checked);
    if (!newName) return App.toast('Nama ruangan wajib diisi.', 'warn');
    const nextZones = getZones().map(z => Object.assign({}, z, {
      rooms: Array.isArray(z.rooms) ? z.rooms.slice() : [],
      no_photo_rooms: Array.isArray(z.no_photo_rooms) ? z.no_photo_rooms.slice() : []
    }));
    const srcZone = nextZones.find(z => z.id === fromZoneId);
    const dstZone = nextZones.find(z => z.id === targetZoneId);
    if (srcZone) {
      srcZone.rooms = srcZone.rooms.filter(r => r !== oldRoomName);
      srcZone.no_photo_rooms = srcZone.no_photo_rooms.filter(r => r !== oldRoomName);
    }
    if (dstZone) {
      if (dstZone.rooms.indexOf(newName) === -1) dstZone.rooms.push(newName);
      dstZone.no_photo_rooms = dstZone.no_photo_rooms.filter(r => r !== newName);
      if (!wajibFoto) dstZone.no_photo_rooms.push(newName);
    }
    Store.mutate(s => {
      if (!s.settings) s.settings = {};
      s.settings.KEBERSIHAN_ZONA_JSON = JSON.stringify(nextZones);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Menyimpan perpindahan area ke server...', 'ok');
    API.call('kebersihan.saveZones', { zones: nextZones }).then(function (res) {
      if (res && res.success) App.toast('Area "' + newName + '" tersimpan!', 'ok');
      else App.toast((res && res.message) || 'Gagal menyimpan ke server.', 'err');
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server.', 'err');
    });
  };

  window.Views.deleteKebArea = function (zoneId, roomName) {
    const nextZones = getZones().map(z => Object.assign({}, z, {
      rooms: (Array.isArray(z.rooms) ? z.rooms : []).filter(r => !(z.id === zoneId && r === roomName))
    }));
    Store.mutate(s => {
      if (!s.settings) s.settings = {};
      s.settings.KEBERSIHAN_ZONA_JSON = JSON.stringify(nextZones);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Menghapus area dari zona...', 'ok');
    API.call('kebersihan.saveZones', { zones: nextZones }).then(function (res) {
      if (res && res.success) App.toast('Area "' + roomName + '" dihapus.', 'ok');
      else App.toast((res && res.message) || 'Gagal menyimpan ke server.', 'err');
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server.', 'err');
    });
  };

  window.Views.onKebSupplyRowInput = function () {
    const list = document.getElementById('ksRowsWrap');
    if (!list) return;
    const rows = list.querySelectorAll('.ks-item-row');
    if (!rows.length) return;
    const lastInp = rows[rows.length - 1].querySelector('input[name="ksItemNama"]');
    if (lastInp && lastInp.value.trim()) {
      const row = document.createElement('div');
      row.className = 'ks-item-row';
      row.style.cssText = 'display:grid;grid-template-columns:1fr 92px;gap:8px;align-items:center;';
      row.innerHTML = `
        <input class="input" name="ksItemNama" placeholder="Tambah alat / bahan lain..." oninput="Views.onKebSupplyRowInput()"/>
        <input type="number" min="1" class="input" name="ksItemQty" value="1" placeholder="Jml"/>
      `;
      list.appendChild(row);
    }
  };

  window.Views.openKebSupplyModal = function () {
    const u = Store.user || {};
    const isPetugasOnly = Store.role === 'Petugas Kebersihan';
    const allZones = getZones();
    const myZones = isPetugasOnly ? allZones.filter(z => isUserAssignedToZone(z, u)) : allZones;
    const zoneOpts = myZones.length ? myZones : allZones;
    const lockedZona = (myZones[0] && myZones[0].nama) || (zoneOpts[0] && zoneOpts[0].nama) || 'Kebersihan Kampus';

    const meEmailLow = String(u.email || '').trim().toLowerCase();
    const meNamaLow = String(u.nama || '').trim().toLowerCase();
    const kebHist = (Store.data.pengadaan || []).filter(p => {
      if (String(p.unit || '') !== 'Kebersihan Kampus') return false;
      if (!isPetugasOnly) return true;
      try {
        const meta = JSON.parse(p.perbandingan_json || '{}');
        if (meta.pemohon_email && meEmailLow && String(meta.pemohon_email).toLowerCase() === meEmailLow) return true;
        if (meta.pemohon && meNamaLow && String(meta.pemohon).toLowerCase() === meNamaLow) return true;
      } catch (_) {}
      return String(p.penggunaan || '').toLowerCase().includes(lockedZona.toLowerCase());
    });

    const fmtDateId = function (iso) {
      const s = String(iso || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '-';
      try { return new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); } catch (_) { return s; }
    };
    const fmtMonthYearId = function (iso) {
      const s = String(iso || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
      try { return new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); } catch (_) { return s.slice(0, 7); }
    };

    App.openModal('Ajukan Alat / Bahan Kebersihan', `
      <form id="frmKebSupply" onsubmit="Views.saveKebSupply(event)">
        <div class="form-group">
          <div style="display:grid;grid-template-columns:1fr 92px;gap:8px;margin-bottom:4px;">
            <label class="form-label" style="margin:0;">Nama Alat / Bahan Kebersihan *</label>
            <label class="form-label" style="margin:0;">Jumlah *</label>
          </div>
          <div id="ksRowsWrap" style="display:flex;flex-direction:column;gap:8px;">
            <div class="ks-item-row" style="display:grid;grid-template-columns:1fr 92px;gap:8px;align-items:center;">
              <input class="input" name="ksItemNama" required placeholder="Contoh: Sapu Ijuk / Pel Lantai" oninput="Views.onKebSupplyRowInput()"/>
              <input type="number" min="1" class="input" name="ksItemQty" value="1" required placeholder="Jml"/>
            </div>
            <div class="ks-item-row" style="display:grid;grid-template-columns:1fr 92px;gap:8px;align-items:center;">
              <input class="input" name="ksItemNama" placeholder="Tambah alat / bahan lain..." oninput="Views.onKebSupplyRowInput()"/>
              <input type="number" min="1" class="input" name="ksItemQty" value="1" placeholder="Jml"/>
            </div>
          </div>
          <small style="color:var(--text-muted);display:block;margin-top:4px;">Baris baru otomatis muncul di bawahnya jika mengisi lebih dari 1 alat.</small>
        </div>
        <div class="grid grid-2">
          <div class="form-group">
            <label class="form-label">Zona / Area Penggunaan</label>
            ${isPetugasOnly ? `
              <input type="hidden" id="ksZona" value="${esc(lockedZona)}"/>
              <input class="input" value="🔒 ${esc(lockedZona)}" readonly style="background:var(--bg-subtle);font-weight:700;cursor:not-allowed;"/>
            ` : `
              <select class="select" id="ksZona">
                ${zoneOpts.map(z => `<option value="${esc(z.nama)}">${esc(z.nama)}</option>`).join('')}
              </select>
            `}
          </div>
          <div class="form-group">
            <label class="form-label">Urgensi</label>
            <select class="select" id="ksUrgensi">
              <option value="Normal">Normal</option>
              <option value="Mendesak">Mendesak (Stok Habis)</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan / Alasan (Opsional)</label>
          <textarea class="textarea" id="ksAlasan" rows="2" placeholder="Contoh: Pel lantai lama patah / stok sabun toilet lt 2 habis"></textarea>
        </div>
      </form>
      <div style="border-top:1px solid var(--border-light);margin-top:12px;padding-top:12px;">
        <strong style="font-size:13px;display:block;margin-bottom:8px;">📜 Riwayat Pengajuan &amp; Realisasi (${kebHist.length})</strong>
        <div data-lenis-prevent style="max-height:190px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
          ${kebHist.length ? kebHist.map(p => {
            const isDone = String(p.status || '').toLowerCase() === 'selesai' || String(p.status || '').toLowerCase() === 'disetujui' || String(p.tahap || '').indexOf('06') === 0;
            const realMonth = isDone ? fmtMonthYearId(p.updated_at || p.created_at) : '';
            return `
              <div style="padding:8px 11px;border-radius:9px;border:1px solid var(--border-light);background:var(--bg-subtle);font-size:12px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;">
                  <strong style="flex:1 1 200px;min-width:0;">${esc(p.kebutuhan)}</strong>
                  <span class="pill ${isDone ? 'pill-ok' : 'pill-warn'}" style="font-size:10.5px;">${esc(p.status || p.tahap || 'Menunggu')}</span>
                </div>
                <small style="display:block;color:var(--text-muted);margin-top:3px;">
                  📅 Diajukan: ${esc(fmtDateId(p.created_at))} • ${realMonth ? `<strong style="color:#15803D;">✅ Direalisasikan: ${esc(realMonth)}</strong>` : '⏳ Menunggu realisasi Staf Sarpras'}
                </small>
              </div>
            `;
          }).join('') : '<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:12px;">Belum ada riwayat pengajuan alat kebersihan.</div>'}
        </div>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmKebSupply').requestSubmit()">Kirim ke Staf Sarpras</button>`, 'modal-lg');
  };

  window.Views.saveKebSupply = function (e) {
    e.preventDefault();
    const rowEls = Array.from(document.querySelectorAll('#ksRowsWrap .ks-item-row'));
    const items = [];
    rowEls.forEach(r => {
      const nm = (r.querySelector('input[name="ksItemNama"]') && r.querySelector('input[name="ksItemNama"]').value.trim()) || '';
      const q = Math.max(1, Number((r.querySelector('input[name="ksItemQty"]') && r.querySelector('input[name="ksItemQty"]').value) || 1));
      if (nm) items.push({ nama: nm, qty: q });
    });
    if (!items.length) return App.toast('Minimal isi 1 nama alat / bahan kebersihan.', 'warn');
    const zona = (document.getElementById('ksZona') && document.getElementById('ksZona').value) || 'Kebersihan Kampus';
    const urgensi = document.getElementById('ksUrgensi').value;
    const alasan = document.getElementById('ksAlasan').value.trim();
    App.closeModal();
    App.toast('Mengirim pengajuan (' + items.length + ' item) ke Staf Sarpras...', 'ok');
    API.call('kebersihan.requestSupply', {
      items: items,
      zona: zona,
      urgensi: urgensi,
      alasan: alasan
    }).then(function (res) {
      if (res && res.success) {
        if (res.data) {
          Store.mutate(s => {
            if (res.data.proc) {
              if (!Array.isArray(s.pengadaan)) s.pengadaan = [];
              s.pengadaan.unshift(res.data.proc);
            }
            if (res.data.tiket) {
              if (!Array.isArray(s.tiket)) s.tiket = [];
              s.tiket.unshift(res.data.tiket);
            }
          });
        }
        App.toast(res.message || 'Pengajuan berhasil masuk ke Staf Sarpras!', 'ok');
      } else {
        App.toast((res && res.message) || 'Gagal mengirim pengajuan ke server.', 'err');
      }
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server.', 'err');
    });
  };
})();
