/**
 * ============================================================================
 * SIM-HUMAS — Publivia Media Suite + Humas Center
 * ============================================================================
 * Mengintegrasikan seluruh fitur PubliviaOS (Dashboard Media, Kalender Konten
 * Drag & Drop, Content Toolkit, Campaign, Bank Ideas, Resources & DAM,
 * Media Analytics, dan AI Assistant) dengan tema resmi SIM-HUMAS (Navy & Gold).
 * Modul Humas Center tetap dipertahankan utuh di bagian akhir berkas.
 */
(function () {
  window.Views = window.Views || {};
  const esc = function (s) { return window.UIHelpers.esc(s); };
  const pill = function (s) { return window.UIHelpers.statusPill(s); };

  const STATUS_LABELS = {
    draft: 'Draft',
    in_progress: 'In Progress',
    content_done: 'Content Done',
    revision: 'Revision',
    scheduled: 'Scheduled',
    published: 'Published'
  };
  const STATUS_LIST = ['draft', 'in_progress', 'content_done', 'revision', 'scheduled', 'published'];
  const CAMP_STATUS_LABELS = { active: 'Aktif', draft: 'Persiapan', paused: 'Dijeda', done: 'Selesai' };
  const RES_CATS = ['AI Prompt', 'Hook & Copywriting', 'Template & Checklist', 'Referensi Kampus', 'Lainnya'];
  function getChannelStyle(acc, plat) {
    const raw = String(acc || '').trim();
    const pl = String(plat || '').trim();
    if (/youtube|\byt\b/i.test(pl) || /youtube|\byt\b/i.test(raw)) {
      return { bg: 'rgba(220,38,38,0.12)', fg: '#DC2626', bd: 'rgba(220,38,38,0.32)', label: 'YouTube' };
    }
    if (/pmb/i.test(raw)) {
      return { bg: 'rgba(217,119,6,0.14)', fg: '#B45309', bd: 'rgba(217,119,6,0.35)', label: 'PMB' };
    }
    if (/kampus|campus|iaihm/i.test(raw)) {
      return { bg: 'rgba(29,78,216,0.12)', fg: '#1D4ED8', bd: 'rgba(29,78,216,0.3)', label: 'Kampus' };
    }
    if (/cetak|internal/i.test(raw) || /desain & cetak/i.test(pl)) {
      return { bg: 'rgba(124,58,237,0.12)', fg: '#6D28D9', bd: 'rgba(124,58,237,0.3)', label: 'Cetak' };
    }
    return { bg: 'rgba(71,85,105,0.12)', fg: '#475569', bd: 'rgba(71,85,105,0.28)', label: 'Lainnya' };
  }
  function accountBadgeHtml(acc, plat) {
    const raw = String(acc || '').trim();
    const st = getChannelStyle(raw, plat);
    return '<span style="display:inline-block;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:700;background:' + st.bg + ';color:' + st.fg + ';border:1px solid ' + st.bd + ';white-space:nowrap;">' + esc(raw || '-') + '</span>';
  }
  const VOICE_TONES = ['santai', 'profesional', 'hangat', 'humoris', 'tegas', 'edukatif'];

  function md() {
    if (!Store.data.mediaData) {
      Store.mutate(function (s) {
        s.mediaData = {
          campaigns: [], contents: [], ideas: [], resources: [], notes: [],
          extra: {
            targets: {}, manual: [], voice: {},
            settings: {
              accounts: ['@kampus.official', 'Internal Kampus / Cetak'],
              platforms: ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'Threads', 'Desain & Cetak'],
              formats: ['Reels', 'Feed', 'Carousel', 'Story', 'Video', 'Poster / Flyer', 'Banner / Spanduk', 'Sertifikat', 'Backdrop Panggung', 'ID Card / Lanyard', 'Desain Lainnya'],
              pillars: ['Edukasi & Info', 'Prestasi & Karya', 'Kehidupan Kampus', 'Cerita & Inspirasi', 'Interaksi & Promosi'],
              colors: ['#0B2945', '#087E85', '#D97706', '#15803D', '#B42318', '#6D28D9'],
              teams: ['Staf Media']
            }
          }
        };
      });
    }
    const m = Store.data.mediaData;
    ['campaigns', 'contents', 'ideas', 'resources', 'notes'].forEach(function (k) {
      if (!Array.isArray(m[k])) m[k] = [];
      else if (m[k].some(function (x) { return !x || typeof x !== 'object'; })) {
        m[k] = m[k].filter(function (x) { return x && typeof x === 'object'; });
      }
    });
    return m;
  }

  const NEW_DEFAULT_PILLARS = ['Edukasi & Info', 'Prestasi & Karya', 'Kehidupan Kampus', 'Cerita & Inspirasi', 'Interaksi & Promosi'];
  const LEGACY_PILLARS_RE = /^(inspiration|education|engagement|behind the scenes|storytelling)$/i;
  const DEFAULT_STAF_STATUSES = ['draft', 'in_progress', 'content_done'];

  const NATIONAL_HOLIDAYS_FIXED = {
    '01-01': 'Tahun Baru Masehi',
    '01-05': 'Dies Natalis Universitas Brawijaya (UB)',
    '01-10': 'Hari Gerakan Satu Juta Pohon',
    '01-25': 'Hari Gizi Nasional',
    '02-09': ['Hari Pers Nasional', 'Dies Natalis Polinema'],
    '02-14': 'Hari Peringatan PETA',
    '02-21': 'Hari Peduli Sampah Nasional',
    '03-08': 'Hari Perempuan Internasional',
    '03-22': 'Hari Air Sedunia',
    '03-24': 'Hari Peringatan Bandung Lautan Api',
    '04-01': 'Hari Jadi Kota Malang',
    '04-21': 'Hari Kartini',
    '04-22': 'Hari Bumi',
    '05-01': 'Hari Buruh Internasional',
    '05-02': 'Hari Pendidikan Nasional',
    '05-20': 'Hari Kebangkitan Nasional',
    '06-01': 'Hari Lahir Pancasila',
    '06-05': 'Hari Lingkungan Hidup Sedunia',
    '06-21': 'Dies Natalis UIN Maulana Malik Ibrahim Malang',
    '07-23': 'Hari Anak Nasional',
    '08-14': 'Hari Pramuka',
    '08-17': 'Hari Kemerdekaan RI',
    '08-20': 'Dies Natalis Universitas Muhammadiyah Malang (UMM)',
    '09-09': 'Hari Olahraga Nasional',
    '09-24': 'Hari Tani Nasional',
    '10-01': 'Hari Kesaktian Pancasila',
    '10-02': 'Hari Batik Nasional',
    '10-05': 'Hari TNI',
    '10-12': 'Hari Jadi Provinsi Jawa Timur',
    '10-17': 'Hari Jadi Kota Batu',
    '10-18': 'Dies Natalis Universitas Negeri Malang (UM)',
    '10-22': 'Hari Santri Nasional',
    '10-28': 'Hari Sumpah Pemuda',
    '11-10': 'Hari Pahlawan',
    '11-25': 'Hari Guru Nasional',
    '11-28': 'Hari Jadi Kabupaten Malang',
    '12-01': 'Hari AIDS Sedunia',
    '12-10': 'Hari HAM Sedunia',
    '12-19': 'Hari Bela Negara',
    '12-22': 'Hari Ibu',
    '12-25': 'Hari Raya Natal'
  };
  const NATIONAL_HOLIDAYS_DATED = {
    '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW',
    '2026-02-17': 'Tahun Baru Imlek 2577',
    '2026-02-19': 'Awal Ramadan 1447 H',
    '2026-03-19': 'Hari Suci Nyepi 1948',
    '2026-03-20': 'Hari Raya Idulfitri 1447 H',
    '2026-03-21': 'Hari Raya Idulfitri 1447 H (Hari Kedua)',
    '2026-04-03': 'Wafat Yesus Kristus',
    '2026-05-14': 'Kenaikan Yesus Kristus',
    '2026-05-27': 'Hari Raya Iduladha 1447 H',
    '2026-05-31': 'Hari Raya Waisak 2570',
    '2026-06-16': 'Tahun Baru Islam 1448 H',
    '2026-08-25': 'Maulid Nabi Muhammad SAW',
    '2027-01-06': 'Isra Mikraj Nabi Muhammad SAW 1448 H',
    '2027-02-06': 'Tahun Baru Imlek 2578',
    '2027-02-08': 'Awal Ramadan 1448 H',
    '2027-03-09': 'Hari Suci Nyepi 1949',
    '2027-03-10': 'Hari Raya Idulfitri 1448 H',
    '2027-03-11': 'Hari Raya Idulfitri 1448 H (Hari Kedua)',
    '2027-03-26': 'Wafat Yesus Kristus',
    '2027-05-06': 'Kenaikan Yesus Kristus',
    '2027-05-17': 'Hari Raya Iduladha 1448 H',
    '2027-05-20': 'Hari Raya Waisak 2571',
    '2027-06-06': 'Tahun Baru Islam 1449 H',
    '2027-08-15': 'Maulid Nabi Muhammad SAW 1449 H',
    '2027-12-26': 'Isra Mikraj Nabi Muhammad SAW 1449 H',
    '2028-01-28': 'Awal Ramadan 1449 H'
  };
  function getNationalHolidaysForDate(iso) {
    if (!iso || iso.length < 10) return [];
    const list = [];
    const pushItem = function (v) {
      if (!v) return;
      if (Array.isArray(v)) v.forEach(x => { if (x) list.push(x); });
      else list.push(v);
    };
    pushItem(NATIONAL_HOLIDAYS_DATED[iso]);
    pushItem(NATIONAL_HOLIDAYS_FIXED[iso.slice(5, 10)]);
    return list;
  }

  function mSet() {
    const d = md();
    const s = (d.extra && d.extra.settings) || {};
    const rawPil = Array.isArray(s.pillars) ? s.pillars : [];
    const isLegacyDefault = !rawPil.length || rawPil.every(function (p) { return LEGACY_PILLARS_RE.test(String(p || '').trim()); });
    if (isLegacyDefault && d.extra && d.extra.settings) {
      d.extra.settings.pillars = NEW_DEFAULT_PILLARS.slice();
    }
    const defAccounts = s.accounts && s.accounts.length ? s.accounts.slice() : ['@kampus.official'];
    if (defAccounts.indexOf('Internal Kampus / Cetak') === -1) defAccounts.push('Internal Kampus / Cetak');
    const defPlatforms = s.platforms && s.platforms.length ? s.platforms.slice() : ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'Threads'];
    if (defPlatforms.indexOf('Desain & Cetak') === -1) defPlatforms.push('Desain & Cetak');
    const coreFormats = ['Reels', 'Feed', 'Carousel', 'Story', 'Video', 'Poster / Flyer', 'Banner / Spanduk', 'Sertifikat', 'Backdrop Panggung', 'ID Card / Lanyard', 'Desain Lainnya'];
    const defFormats = s.formats && s.formats.length ? s.formats.slice() : coreFormats.slice();
    coreFormats.forEach(function (df) {
      if (!defFormats.some(x => String(x || '').trim().toLowerCase() === df.toLowerCase())) {
        defFormats.push(df);
      }
    });
    return {
      accounts: defAccounts,
      platforms: defPlatforms,
      formats: defFormats,
      pillars: !isLegacyDefault ? rawPil : NEW_DEFAULT_PILLARS.slice(),
      colors: s.colors && s.colors.length ? s.colors : ['#0B2945', '#087E85', '#D97706', '#15803D', '#B42318', '#6D28D9'],
      teams: s.teams && s.teams.length ? s.teams : ['Rina Setiawati', 'Dimas Aditya', 'Bagus Pratama'],
      staffStatusPerms: (s.staffStatusPerms && typeof s.staffStatusPerms === 'object') ? s.staffStatusPerms : {},
      attendance: Array.isArray(s.attendance) ? s.attendance : [],
      mediaRoster: Array.isArray(s.mediaRoster) ? s.mediaRoster : [],
      ideaAuthors: (s.ideaAuthors && typeof s.ideaAuthors === 'object') ? s.ideaAuthors : {}
    };
  }

  let _syncedRosterOnce = false;
  function getMediaTeamNames(includeKoor) {
    const seen = {};
    const out = [];
    function pushName(nm) {
      const v = String(nm || '').trim();
      if (!v) return;
      const low = v.toLowerCase();
      if (seen[low]) return;
      seen[low] = true;
      out.push(v);
    }
    (Store.data.users || []).forEach(u => {
      const r = u.peran || u.role || '';
      if (r === 'Staf Media' || (includeKoor && r === 'Koordinator Media')) {
        pushName(u.nama || u.email);
      }
    });
    if (!out.length) {
      (mSet().mediaRoster || []).forEach(m => {
        if (typeof m === 'string') pushName(m);
        else if (m && (m.role === 'Staf Media' || (includeKoor && m.role === 'Koordinator Media') || !m.role)) pushName(m.nama);
      });
    }
    if (!out.length) {
      (md().contents || []).forEach(c => {
        if (c.pic) pushName(c.pic);
        getContentCollaborators(c).forEach(pushName);
      });
    }
    return out;
  }

  function syncMediaRosterIfAdmin() {
    if (_syncedRosterOnce || !API.isLive) return;
    if (Store.role !== 'Super Admin' && Store.role !== 'Kepala Unit') return;
    const seen = {};
    const roster = [];
    (Store.data.users || []).forEach(u => {
      if (u.peran === 'Staf Media' || u.peran === 'Koordinator Media') {
        const nama = String(u.nama || u.email || '').trim();
        if (!nama || seen[nama.toLowerCase()]) return;
        seen[nama.toLowerCase()] = true;
        roster.push({ nama: nama, email: String(u.email || '').trim(), role: u.peran });
      }
    });
    if (!roster.length) return;
    const curSet = mSet();
    if (JSON.stringify(curSet.mediaRoster || []) === JSON.stringify(roster)) { _syncedRosterOnce = true; return; }
    _syncedRosterOnce = true;
    const val = Object.assign({}, curSet, { mediaRoster: roster });
    Store.mutate(function (s) {
      if (!s.mediaData.extra) s.mediaData.extra = {};
      s.mediaData.extra.settings = val;
    });
    API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: val }, { silent: true }).catch(function () {});
  }

  function normalizeMediaName(rawName) {
    const raw = String(rawName || '').trim();
    if (!raw) return '';
    const rawLow = raw.toLowerCase();
    const users = (Store.data.users || []).filter(u => u.status_aktif !== false);
    const exactAll = users.find(u => String(u.nama || '').trim().toLowerCase() === rawLow);
    if (exactAll && exactAll.nama) return String(exactAll.nama).trim();
    const mediaUsers = users.filter(u => u.peran === 'Staf Media' || u.peran === 'Koordinator Media');
    if (rawLow.split(/\s+/).length >= 2) {
      const prefixMatches = mediaUsers.filter(u => {
        const kLow = String(u.nama || '').trim().toLowerCase();
        if (kLow.split(/\s+/).length < 2) return false;
        if (rawLow.indexOf(kLow + ' ') === 0 || kLow.indexOf(rawLow + ' ') === 0) return true;
        // Cocokkan variasi singkatan akhir nama (mis. "Afifah Auliya Rahma L" -> "Afifah Auliya Rahma Librana S.Pd")
        if (rawLow.length >= 12 && kLow.indexOf(rawLow) === 0) return true;
        if (kLow.length >= 12 && rawLow.indexOf(kLow) === 0) return true;
        return false;
      });
      if (prefixMatches.length >= 1) {
        prefixMatches.sort((a, b) => String(b.nama || '').length - String(a.nama || '').length);
        if (prefixMatches[0].nama) return String(prefixMatches[0].nama).trim();
      }
    }
    return raw;
  }

  function cleanMediaPersonTokens(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/[.,]/g, ' ')
      .replace(/\b(s\s*pd|s\s*kom|m\s*pd|s\s*sos|s\s*ag|s\s*e|s\s*h|m\s*m|m\s*ag|dr|hj|h)\b/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function isSameMediaPerson(nameA, nameB) {
    const aTok = cleanMediaPersonTokens(nameA);
    const bTok = cleanMediaPersonTokens(nameB);
    if (!aTok.length || !bTok.length) return false;
    const aStr = aTok.join(' ');
    const bStr = bTok.join(' ');
    if (aStr === bStr) return true;
    const minLen = Math.min(aTok.length, bTok.length);
    if (minLen >= 2 && (aStr.indexOf(bStr + ' ') === 0 || bStr.indexOf(aStr + ' ') === 0)) return true;
    if (aTok.length >= 3 && bTok.length >= 3 && aTok.slice(0, 3).join(' ') === bTok.slice(0, 3).join(' ')) return true;
    // Cocokkan 2 kata depan sama persis + kata berikutnya singkatan/awalan (mis. "Afifah Auliya R" vs "Afifah Auliya Rahma Librana")
    if (minLen >= 2 && aTok[0] === bTok[0] && aTok[1] === bTok[1]) {
      const shorter = aTok.length <= bTok.length ? aTok : bTok;
      const longer = aTok.length <= bTok.length ? bTok : aTok;
      let allPrefix = true;
      for (let idx = 2; idx < shorter.length; idx++) {
        if (longer[idx].indexOf(shorter[idx]) !== 0 && shorter[idx].indexOf(longer[idx]) !== 0) {
          allPrefix = false;
          break;
        }
      }
      if (allPrefix) return true;
    }
    return false;
  }

  function getContentCollaborators(c) {
    if (!c) return [];
    const picLow = normalizeMediaName(c.pic).toLowerCase();
    const rawList = String(c.assign || '').split(',').concat(Array.isArray(c.collaborators) ? c.collaborators : []);
    return rawList
      .map(x => normalizeMediaName(x))
      .filter((v, i, arr) => v && v.toLowerCase() !== picLow && arr.findIndex(z => z.toLowerCase() === v.toLowerCase()) === i);
  }

  function getContentTeam(c) {
    if (!c) return [];
    const list = [];
    const pic = normalizeMediaName(c.pic);
    if (pic) list.push(pic);
    getContentCollaborators(c).forEach(nm => list.push(nm));
    return list;
  }

  function isIdeaPublishedInPeriod(idea, allContents, matchPeriod) {
    if (!idea || idea.status !== 'Converted') return false;
    const cid = String(idea.contentId || '').trim();
    const titleUp = String(idea.title || '').trim().toUpperCase();
    const linked = (allContents || []).find(function (c) {
      if (cid && String(c.id || '') === cid) return true;
      if (!cid && titleUp && String(c.title || '').trim().toUpperCase() === titleUp) return true;
      return false;
    });
    if (!linked || linked.status !== 'published') return false;
    const dt = linked.date || linked.deadline || linked.updated_at || idea.created_at || idea.date || '';
    return dt ? matchPeriod(dt) : true;
  }

  function isUserInContentTeam(c, nama) {
    const rawMe = String(nama || '').trim();
    const normMe = normalizeMediaName(rawMe);
    if (!rawMe && !normMe) return false;
    const rawPic = String((c && c.pic) || '').trim();
    if (rawPic && (isSameMediaPerson(rawPic, rawMe) || isSameMediaPerson(rawPic, normMe))) return true;
    return getContentTeam(c).some(nm => isSameMediaPerson(nm, rawMe) || isSameMediaPerson(nm, normMe));
  }

  function getStaffAttendanceStats(picName, email) {
    const sessions = mSet().attendance || [];
    const nameLow = String(picName || '').trim().toLowerCase();
    const candidateKeys = [];
    const kEmail = staffPermKey(email, '');
    const kNama = staffPermKey('', picName);
    if (kEmail) candidateKeys.push(kEmail);
    if (kNama && !candidateKeys.includes(kNama)) candidateKeys.push(kNama);
    (Store.data.users || []).forEach(u => {
      if (nameLow && String(u.nama || '').trim().toLowerCase() === nameLow) {
        const ue = staffPermKey(u.email, '');
        if (ue && !candidateKeys.includes(ue)) candidateKeys.push(ue);
      }
    });
    let hadir = 0, izin = 0, sakit = 0, alpha = 0, total = 0;
    sessions.forEach(ses => {
      const recs = (ses && ses.records) || {};
      const names = (ses && ses.names) || {};
      let val = '';
      for (let i = 0; i < candidateKeys.length; i++) {
        if (recs[candidateKeys[i]]) { val = recs[candidateKeys[i]]; break; }
      }
      if (!val && nameLow) {
        const matchKey = Object.keys(names).find(k => String(names[k] || '').trim().toLowerCase() === nameLow && recs[k]);
        if (matchKey) val = recs[matchKey];
      }
      if (!val) return;
      total++;
      if (val === 'Hadir') hadir++;
      else if (val === 'Izin') izin++;
      else if (val === 'Sakit') sakit++;
      else if (val === 'Alpha') alpha++;
    });
    const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return { hadir, izin, sakit, alpha, total, pct };
  }

  function getIdeaAuthor(idea) {
    if (!idea) return { nama: '', email: '' };
    const authMap = mSet().ideaAuthors || {};
    const fromMap = authMap[idea.id] || {};
    let nama = String(idea.created_by || fromMap.nama || '').trim();
    let email = String(idea.created_by_email || fromMap.email || '').trim();
    if (!nama && Array.isArray(Store.data.logs)) {
      const lg = Store.data.logs.find(l => l.target_id === idea.id && /IDEA/i.test(String(l.aksi || '') + ' ' + String(l.modul || '')));
      if (lg && lg.email) {
        email = String(lg.email).trim();
        const u = (Store.data.users || []).find(x => String(x.email || '').toLowerCase() === email.toLowerCase());
        nama = (u && u.nama) ? String(u.nama).trim() : email;
      }
    }
    return { nama: nama, email: email };
  }

  window.Views.openAttendanceModal = function (editId) {
    if (!['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role)) {
      return App.toast('Hanya Koordinator Media atau Admin Darurat yang dapat mencatat presensi.', 'err');
    }
    const seenMembers = {};
    const members = [];
    (Store.data.users || [])
      .filter(u => u.peran === 'Staf Media' || u.peran === 'Koordinator Media')
      .forEach(u => {
        const nama = String(u.nama || u.email || 'Anggota').trim();
        const email = String(u.email || '').trim();
        const dedupKey = nama.toLowerCase();
        if (seenMembers[dedupKey]) return;
        seenMembers[dedupKey] = true;
        members.push({ nama: nama, email: email, role: u.peran });
      });
    const sessions = (mSet().attendance || []).slice().sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));
    const editSes = editId ? sessions.find(x => x.id === editId) : null;
    const canDel = (Store.role === 'Super Admin' || Store.role === 'Kepala Unit');
    const canEditAtt = ['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role);
    const todayStr = window.UIHelpers ? window.UIHelpers.getLocalTodayStr() : new Date().toISOString().slice(0, 10);
    const initJudul = editSes ? (editSes.judul || '') : '';
    const initTgl = editSes ? (editSes.tanggal || todayStr) : todayStr;
    const initKat = editSes ? (editSes.kategori || 'Rapat Tim') : 'Rapat Tim';
    const editRecs = (editSes && editSes.records) ? editSes.records : {};

    App.openModal(editSes ? ('✏️ Edit Presensi — ' + initJudul) : '📋 Presensi Kegiatan Bersama Tim Media', `
      <form id="frmAttendance" onsubmit="Views.saveAttendanceSession(event, '${esc(editSes ? editSes.id : '')}')" style="margin-bottom:16px;">
        <div class="grid grid-2" style="margin-bottom:10px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Nama Kegiatan / Rapat *</label>
            <input class="input" id="attJudul" required value="${esc(initJudul)}" placeholder="Contoh: Rapat Mingguan / Liputan Wisuda"/>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Tanggal &amp; Kategori *</label>
            <div style="display:flex;gap:6px;">
              <input type="date" class="input" id="attTgl" required value="${esc(initTgl)}" style="flex:1;"/>
              <select class="select" id="attKat" style="width:130px;">
                ${['Rapat Tim', 'Liputan Bersama', 'Evaluasi', 'Lainnya'].map(k => `<option ${initKat === k ? 'selected' : ''}>${k}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
        <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;padding:10px 12px;max-height:240px;overflow-y:auto;">
          <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:8px;">Daftar Anggota (${members.length} Orang) — Pilih status kehadiran:</div>
          ${members.length ? members.map((m, idx) => {
            const key = staffPermKey(m.email, m.nama);
            const curSt = editSes ? (editRecs[key] || editRecs[staffPermKey('', m.nama)] || 'Hadir') : 'Hadir';
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border-light);flex-wrap:wrap;">
                <div style="min-width:140px;flex:1;">
                  <strong style="font-size:13px;">${esc(m.nama)}</strong>
                  <small style="color:var(--text-muted);margin-left:6px;">${esc(m.role)}</small>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;" data-att-key="${esc(key)}" data-att-name="${esc(m.nama)}">
                  ${['Hadir', 'Izin', 'Sakit', 'Alpha'].map(st => `
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:3px 8px;border-radius:999px;background:var(--bg-surface);border:1px solid var(--border-light);cursor:pointer;">
                      <input type="radio" name="att_${idx}" value="${st}" ${st === curSt ? 'checked' : ''}/> ${st}
                    </label>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('') : '<small style="color:var(--text-muted);">Belum ada akun Staf Media / Koordinator Media terdaftar.</small>'}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">
          ${editSes ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openAttendanceModal()">Batal Edit</button>` : ''}
          <button type="submit" class="btn btn-gold btn-sm">${editSes ? 'Simpan Perubahan Presensi' : 'Simpan Presensi Kegiatan'}</button>
        </div>
      </form>

      <div style="border-top:1px solid var(--border-light);padding-top:12px;">
        <strong style="font-size:13px;display:block;margin-bottom:8px;">Riwayat Presensi (${sessions.length} Sesi) — Klik untuk lihat rincian</strong>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:200px;overflow-y:auto;">
          ${sessions.length ? sessions.map(ses => {
            const vals = Object.values(ses.records || {});
            const hCnt = vals.filter(v => v === 'Hadir').length;
            const iCnt = vals.filter(v => v === 'Izin' || v === 'Sakit').length;
            const aCnt = vals.filter(v => v === 'Alpha').length;
            return `
              <div onclick="Views.openAttendanceDetailModal('${esc(ses.id)}')" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-subtle);border-radius:8px;flex-wrap:wrap;cursor:pointer;border:1px solid var(--border-light);">
                <div>
                  <strong style="font-size:13px;display:block;">${esc(ses.judul)}</strong>
                  <small style="color:var(--text-muted);">${esc(ses.tanggal)} • ${esc(ses.kategori || 'Kegiatan')} • Dicatat: ${esc(ses.created_by || '-')}</small>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;" onclick="event.stopPropagation()">
                  <span class="pill pill-ok">Hadir: ${hCnt}</span>
                  ${iCnt ? `<span class="pill pill-info">Izin/Sakit: ${iCnt}</span>` : ''}
                  ${aCnt ? `<span class="pill pill-err">Alpha: ${aCnt}</span>` : ''}
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAttendanceDetailModal('${esc(ses.id)}')">Lihat</button>
                  ${canEditAtt ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.openAttendanceModal('${esc(ses.id)}')">Edit</button>` : ''}
                  ${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteAttendanceSession('${esc(ses.id)}')">Hapus</button>` : ''}
                </div>
              </div>
            `;
          }).join('') : '<small style="color:var(--text-muted);">Belum ada sesi presensi tercatat.</small>'}
        </div>
      </div>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`);
  };

  window.Views.openAttendanceDetailModal = function (sesId) {
    const ses = (mSet().attendance || []).find(x => x.id === sesId);
    if (!ses) return App.toast('Data presensi tidak ditemukan.', 'err');
    const recs = ses.records || {};
    const namesMap = ses.names || {};
    const users = Store.data.users || [];
    const rows = Object.keys(recs).map(function (k) {
      let displayName = namesMap[k] || '';
      let role = '';
      const matched = users.find(u => staffPermKey(u.email, '') === k || staffPermKey('', u.nama) === k);
      if (matched) {
        if (!displayName) displayName = matched.nama || matched.email || k;
        role = matched.peran || matched.role || '';
      }
      if (!displayName) displayName = k;
      return { nama: displayName, role: role, status: recs[k] };
    });
    const order = { Hadir: 1, Izin: 2, Sakit: 3, Alpha: 4 };
    rows.sort((a, b) => (order[a.status] || 9) - (order[b.status] || 9) || a.nama.localeCompare(b.nama));
    const hCnt = rows.filter(r => r.status === 'Hadir').length;
    const iCnt = rows.filter(r => r.status === 'Izin').length;
    const sCnt = rows.filter(r => r.status === 'Sakit').length;
    const aCnt = rows.filter(r => r.status === 'Alpha').length;

    App.openModal('Detail Presensi — ' + ses.judul, `
      <div style="padding:12px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);margin-bottom:14px;">
        <strong style="font-size:15px;display:block;">${esc(ses.judul)}</strong>
        <small style="color:var(--text-muted);display:block;margin-top:2px;">${esc(ses.tanggal)} • ${esc(ses.kategori || 'Kegiatan')} • Dicatat oleh: <strong>${esc(ses.created_by || '-')}</strong></small>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
          <span class="pill pill-ok">Hadir: ${hCnt}</span>
          <span class="pill pill-info">Izin: ${iCnt}</span>
          <span class="pill pill-warn">Sakit: ${sCnt}</span>
          <span class="pill pill-err">Alpha: ${aCnt}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto;">
        ${rows.map((r, i) => {
          const pCls = r.status === 'Hadir' ? 'pill-ok' : r.status === 'Izin' ? 'pill-info' : r.status === 'Sakit' ? 'pill-warn' : 'pill-err';
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;background:var(--bg-subtle);border-radius:8px;">
              <div>
                <strong style="font-size:13.5px;">${i + 1}. ${esc(r.nama)}</strong>
                ${r.role ? `<small style="color:var(--text-muted);margin-left:6px;">${esc(r.role)}</small>` : ''}
              </div>
              <span class="pill ${pCls}">${esc(r.status)}</span>
            </div>
          `;
        }).join('') || '<small style="color:var(--text-muted);">Belum ada daftar peserta tercatat.</small>'}
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" style="margin-right:auto;" onclick="Views.openAttendanceModal()">← Kembali ke Presensi</button>
      ${['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role) ? `<button type="button" class="btn btn-outline btn-sm" onclick="Views.openAttendanceModal('${esc(ses.id)}')">✏️ Edit Presensi</button>` : ''}
      <button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>
    `);
  };

  window.Views.saveAttendanceSession = function (e, editId) {
    e.preventDefault();
    const judul = document.getElementById('attJudul').value.trim();
    const tanggal = document.getElementById('attTgl').value;
    const kategori = document.getElementById('attKat').value;
    if (!judul || !tanggal) return;
    const records = {};
    const names = {};
    document.querySelectorAll('#frmAttendance [data-att-key]').forEach(function (wrap) {
      const k = wrap.getAttribute('data-att-key');
      const nm = wrap.getAttribute('data-att-name') || '';
      const checked = wrap.querySelector('input[type="radio"]:checked');
      if (k && checked) {
        records[k] = checked.value;
        if (nm) names[k] = nm;
      }
    });
    const curSet = mSet();
    const prevList = curSet.attendance || [];
    const oldSes = editId ? prevList.find(x => x.id === editId) : null;
    const ses = {
      id: oldSes ? oldSes.id : ('ATT-' + Date.now().toString(36).toUpperCase()),
      judul: judul || 'Kegiatan Tim Media',
      tanggal: tanggal,
      kategori: kategori,
      created_by: oldSes ? (oldSes.created_by || (Store.user && Store.user.nama) || Store.role) : ((Store.user && Store.user.nama) || Store.role),
      updated_by: oldSes ? ((Store.user && Store.user.nama) || Store.role) : '',
      records: records,
      names: names
    };
    const nextAtt = oldSes ? prevList.map(x => x.id === editId ? ses : x) : [ses].concat(prevList);
    const val = Object.assign({}, curSet, { attendance: nextAtt });
    Store.mutate(function (s) {
      if (!s.mediaData.extra) s.mediaData.extra = {};
      s.mediaData.extra.settings = val;
    });
    App.toast(oldSes ? ('Perubahan presensi "' + judul + '" disimpan!') : ('Presensi "' + judul + '" berhasil disimpan!'), 'ok');
    API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: val }, { silent: true }).catch(function () {});
    Views.openAttendanceModal();
    App.rerenderActive();
  };

  window.Views.deleteAttendanceSession = function (id) {
    if (Store.role !== 'Super Admin' && Store.role !== 'Kepala Unit') return;
    if (!confirm('Hapus riwayat presensi kegiatan ini?')) return;
    const curSet = mSet();
    const nextAtt = (curSet.attendance || []).filter(x => x.id !== id);
    const val = Object.assign({}, curSet, { attendance: nextAtt });
    Store.mutate(function (s) {
      if (!s.mediaData.extra) s.mediaData.extra = {};
      s.mediaData.extra.settings = val;
    });
    App.toast('Sesi presensi dihapus.', 'ok');
    API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: val }, { silent: true }).catch(function () {});
    Views.openAttendanceModal();
    App.rerenderActive();
  };

  function staffPermKey(email, nama) {
    return String(email || nama || '').trim().toLowerCase();
  }

  function getAllowedStatusesForUser(userObj, roleHint) {
    const role = roleHint || (userObj && userObj.role) || Store.role;
    if (['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(role)) {
      return STATUS_LIST.slice();
    }
    const perms = mSet().staffStatusPerms || {};
    const kEmail = staffPermKey(userObj && userObj.email, '');
    const kNama = staffPermKey('', userObj && userObj.nama);
    const saved = (kEmail && Array.isArray(perms[kEmail]) && perms[kEmail].length)
      ? perms[kEmail]
      : ((kNama && Array.isArray(perms[kNama]) && perms[kNama].length) ? perms[kNama] : DEFAULT_STAF_STATUSES);
    return STATUS_LIST.filter(st => saved.includes(st));
  }

  function hasEditorialPerm(userObj, roleHint) {
    const allowed = getAllowedStatusesForUser(userObj, roleHint);
    return allowed.includes('revision') || allowed.includes('scheduled') || allowed.includes('published');
  }

  function getLatestRevisionNote(contentId, contentObj) {
    const notes = (md().notes || []).filter(n => n.contentId === contentId && /^\[REVISI\]/i.test(String(n.text || '')));
    if (notes.length) {
      const last = notes[notes.length - 1];
      return {
        text: String(last.text || '').replace(/^\[REVISI\]\s*/i, '').trim(),
        by: (last.name || 'Koordinator') + (last.role ? ' (' + last.role + ')' : '')
      };
    }
    if (contentObj && contentObj.revisionNote) {
      return { text: String(contentObj.revisionNote), by: contentObj.revisionBy || 'Koordinator / Admin' };
    }
    return null;
  }

  window.Views.openStaffStatusPermModal = function (picName, email) {
    if (!['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role)) {
      return App.toast('Hanya Koordinator Media atau Admin Darurat yang dapat mengatur hak status.', 'err');
    }
    const key = staffPermKey(email, picName);
    const curAllowed = getAllowedStatusesForUser({ email: email, nama: picName }, 'Staf Media');
    App.openModal('Atur Hak Status Konten — ' + picName, `
      <form id="frmStaffPerm" onsubmit="Views.saveStaffStatusPerm(event, '${esc(key)}', '${esc(picName)}')">
        <p style="font-size:13px;color:var(--text-secondary);margin-top:0;">
          Pilih status konten yang boleh diaktifkan/dipilih oleh <strong>${esc(picName)}</strong> saat membuat atau memperbarui konten:
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;margin:14px 0;">
          ${STATUS_LIST.map(st => `
            <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-subtle);border-radius:10px;cursor:pointer;">
              <input type="checkbox" name="spStatus" value="${st}" ${curAllowed.includes(st) ? 'checked' : ''} style="width:16px;height:16px;"/>
              <div>
                <strong style="display:block;font-size:13.5px;">${STATUS_LABELS[st]}</strong>
                <small style="color:var(--text-muted);">${
                  st === 'draft' ? 'Membuat rencana / draf konten awal' :
                  st === 'in_progress' ? 'Menandai konten sedang dikerjakan' :
                  st === 'content_done' ? 'Menandai hasil desain/video selesai & siap direview' :
                  st === 'revision' ? 'Menandai konten perlu revisi' :
                  st === 'scheduled' ? 'Menjadwalkan konten siap tayang' :
                  'Menandai konten sudah resmi terbit (Published)'
                }</small>
              </div>
            </label>
          `).join('')}
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmStaffPerm').requestSubmit()">Simpan Hak Status</button>
    `);
  };

  window.Views.saveStaffStatusPerm = function (e, key, picName) {
    e.preventDefault();
    const checked = Array.prototype.slice.call(document.querySelectorAll('#frmStaffPerm input[name="spStatus"]:checked')).map(el => el.value);
    if (!checked.length) return App.toast('Minimal pilih 1 status yang diizinkan.', 'warn');
    const curSet = mSet();
    const nextPerms = Object.assign({}, curSet.staffStatusPerms || {});
    nextPerms[key] = checked;
    const val = Object.assign({}, curSet, { staffStatusPerms: nextPerms });
    Store.mutate(function (s) {
      if (!s.mediaData.extra) s.mediaData.extra = {};
      s.mediaData.extra.settings = val;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Hak status untuk ' + picName + ' diperbarui (' + checked.length + ' status aktif).', 'ok');
    API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: val }, { silent: true }).catch(function () {});
  };

  function engOf(c) {
    return (Number(c.likes) || 0) + (Number(c.comments) || 0) + (Number(c.shares) || 0) + (Number(c.saves) || 0);
  }
  function erOf(c) {
    const r = Number(c.reach) || 0;
    return r > 0 ? (engOf(c) / r) * 100 : 0;
  }
  function fmtNum(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function fmtRp(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); }
  function todayIso() { return new Date().toISOString().slice(0, 10); }
  function statusBadgeHtml(st) {
    const k = STATUS_LABELS[st] ? st : 'draft';
    return `<span class="pv-status pv-st-${k}">${esc(STATUS_LABELS[k])}</span>`;
  }
  function campColor(cid) {
    const c = md().campaigns.find(x => x.id === cid);
    return (c && c.color) || '#0B2945';
  }
  function campName(cid) {
    const c = md().campaigns.find(x => x.id === cid);
    return (c && c.name) || '-';
  }

  function mediaSubNav() {
    if (Store.role === 'Staf Media') return '';
    return `
      <div class="pv-subnav no-print" style="justify-content:flex-end;">
        <div class="pv-actions">
          <button type="button" class="btn btn-outline btn-xs" onclick="if(window.SimTour)SimTour.start('media')">${icon('sparkles')} Tur Panduan</button>
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.openMediaSettingsModal()">${icon('settings')} Master Media</button>
          <button type="button" class="btn btn-navy btn-xs" onclick="Views.openAiAssistantModal()">${icon('sparkles')} AI Assistant</button>
          <button type="button" class="btn btn-gold btn-xs" onclick="Views.openQuickAddMediaModal()">${icon('plus')} Buat Baru</button>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 1. DASHBOARD MEDIA (Publivia Ringkasan, Prioritas Kerja & Performance)
  // ==========================================================================
  let _dashTrendMetric = 'reach';

  let _backfilledIdeaAuthors = false;
  function backfillIdeaAuthorsFromLogs() {
    if (_backfilledIdeaAuthors) return;
    if (Store.role !== 'Super Admin' && Store.role !== 'Kepala Unit') return;
    const ideas = md().ideas || [];
    const logs = Store.data.logs || [];
    if (!ideas.length) return;
    if (!logs.length && API.isLive) {
      _backfilledIdeaAuthors = true;
      API.call('admin.logs', {}, { silent: true }).then(function (res) {
        if (res && res.success && Array.isArray(res.data)) {
          Store.data.logs = res.data;
          _backfilledIdeaAuthors = false;
          backfillIdeaAuthorsFromLogs();
        }
      }).catch(function () {});
      return;
    }
    if (!logs.length) return;
    const curSet = mSet();
    const authors = Object.assign({}, curSet.ideaAuthors || {});
    let changed = false;
    ideas.forEach(function (i) {
      if (authors[i.id] && authors[i.id].nama) return;
      const au = getIdeaAuthor(i);
      if (au.nama || au.email) {
        authors[i.id] = { nama: au.nama, email: au.email };
        changed = true;
      }
    });
    _backfilledIdeaAuthors = true;
    if (!changed) return;
    const val = Object.assign({}, curSet, { ideaAuthors: authors });
    Store.mutate(function (s) {
      if (!s.mediaData.extra) s.mediaData.extra = {};
      s.mediaData.extra.settings = val;
    });
    if (API.isLive) API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: val }, { silent: true }).catch(function () {});
  }

  let _staffLogsFetchedAt = 0;

  function parseLogDate(ts) {
    const s = String(ts || '').trim();
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : d;
    }
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function getMemberLoginStats(picName, emailHint) {
    const users = Store.data.users || [];
    const usr = users.find(u =>
      (emailHint && String(u.email || '').toLowerCase() === String(emailHint).toLowerCase()) ||
      String(u.nama || '').trim().toLowerCase() === String(picName || '').trim().toLowerCase()
    );
    const em = String((usr && usr.email) || emailHint || '').toLowerCase();
    const userLogs = (Store.data.logs || []).filter(l => em && String(l.email || '').toLowerCase() === em);
    const loginLogs = userLogs.filter(l => /^(LOGIN|WEB_OPEN)$/i.test(String(l.aksi || '').trim()));
    const timestamps = loginLogs.map(l => l.timestamp).filter(Boolean);
    if (!timestamps.length && usr && usr.last_login) timestamps.push(usr.last_login);

    const months = {};
    const hours = {};
    timestamps.forEach(function (ts) {
      const d = parseLogDate(ts);
      if (!d) return;
      const ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      months[ym] = (months[ym] || 0) + 1;
      const hh = String(d.getHours()).padStart(2, '0');
      hours[hh] = (hours[hh] || 0) + 1;
    });

    const count = timestamps.length;
    const monthCount = Math.max(1, Object.keys(months).length);
    const avgPerMonth = count ? (Math.round((count / monthCount) * 10) / 10) : 0;

    let peakHour = '-';
    let maxH = 0;
    Object.keys(hours).forEach(function (hh) {
      if (hours[hh] > maxH) {
        maxH = hours[hh];
        peakHour = hh + ':00 WIB';
      }
    });

    let lastLogin = 'Belum tercatat';
    if (usr && usr.last_login) {
      const d = parseLogDate(usr.last_login);
      lastLogin = d
        ? (d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'))
        : String(usr.last_login).slice(0, 16).replace('T', ' ');
    } else if (timestamps[0]) {
      lastLogin = String(timestamps[0]).slice(0, 16).replace('T', ' ');
    }

    return { usr, em, userLogs, count, avgPerMonth, peakHour, lastLogin };
  }

  window.Views.openStaffDetailModal = function (picName, emailHint, _fromLogReload) {
    if (Store.role !== 'Super Admin' && Store.role !== 'Kepala Unit') return;
    if (API.isLive && !_fromLogReload && (Date.now() - _staffLogsFetchedAt) > 60000) {
      _staffLogsFetchedAt = Date.now();
      API.call('admin.logs', {}, { silent: true }).then(function (res) {
        if (res && res.success && Array.isArray(res.data)) {
          Store.data.logs = res.data;
          backfillIdeaAuthorsFromLogs();
          if (document.getElementById('modalBackdrop') && document.getElementById('modalBackdrop').classList.contains('open')) {
            Views.openStaffDetailModal(picName, emailHint, true);
          }
        }
      }).catch(function () {});
    }
    const loginStats = getMemberLoginStats(picName, emailHint);
    const usr = loginStats.usr;
    const em = loginStats.em;
    const logs = loginStats.userLogs;
    const mdata = md();
    const myContents = (mdata.contents || []).filter(c => isUserInContentTeam(c, picName));
    const collabCnt = myContents.filter(c => String(c.pic || '').trim().toLowerCase() !== String(picName || '').trim().toLowerCase()).length;
    const today = new Date().toISOString().slice(0, 10);
    const doneCnt = myContents.filter(c => ['content_done', 'scheduled', 'published'].includes(c.status)).length;
    const revCnt = myContents.filter(c => c.status === 'revision').length;
    const lateCnt = myContents.filter(c => c.deadline && c.deadline < today && !['content_done', 'scheduled', 'published'].includes(c.status)).length;

    const loginCount = loginStats.count;
    const uniqueIdeaLogIds = {};
    logs.filter(l => /IDEA/i.test(String(l.aksi || '') + ' ' + String(l.modul || ''))).forEach(l => {
      uniqueIdeaLogIds[l.target_id || l.timestamp || Math.random()] = true;
    });
    const ideaLogs = Object.keys(uniqueIdeaLogIds).length;
    const myIdeaList = (mdata.ideas || []).filter(i => {
      const auth = getIdeaAuthor(i);
      const by = String(auth.nama || i.pic || '').trim().toLowerCase();
      const byEm = String(auth.email || '').trim().toLowerCase();
      return (em && byEm === em) || (by && by === String(picName || '').trim().toLowerCase());
    });
    const totalIdeas = Math.max(ideaLogs, myIdeaList.length);
    const convertedIdeas = myIdeaList.filter(i => i.status === 'Converted').length;
    const attStats = getStaffAttendanceStats(picName, em);
    const newsCnt = (Store.data.berita || []).filter(b => String(b.penulis || '').toLowerCase().includes(String(picName || '').toLowerCase())).length;
    const lastLogin = loginStats.lastLogin;

    const score = (loginCount * 2) + (totalIdeas * 4) + (doneCnt * 6) + (attStats.hadir * 5) + (newsCnt * 4) - (lateCnt * 3);
    const statusLabel = score >= 25 ? ['Sangat Aktif & Serius', 'pill-ok'] : score >= 10 ? ['Aktif', 'pill-info'] : score > 0 ? ['Perlu Dorongan', 'pill-warn'] : ['Belum Aktif', 'pill-err'];

    App.openModal('Pantau Perkembangan Anggota — ' + picName, `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;background:var(--bg-subtle);margin-bottom:14px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:15.5px;">${esc(picName)}</strong>
          <small style="display:block;color:var(--text-muted);">${esc((usr && usr.peran) || 'Tim Media')} ${em ? '• ' + esc(em) : ''}</small>
        </div>
        <span class="pill ${statusLabel[1]}">${statusLabel[0]}</span>
      </div>

      <div class="grid grid-2" style="gap:10px;margin-bottom:14px;">
        <div class="card" style="padding:12px;text-align:center;">
          <small style="color:var(--text-muted);display:block;">Konten &amp; Project Bersama</small>
          <strong class="tabular" style="font-size:20px;color:var(--ok-text);">${doneCnt}/${myContents.length}</strong>
          <small style="display:block;color:${lateCnt ? 'var(--err-text)' : 'var(--text-muted)'};font-size:11px;">Kolaborasi: ${collabCnt} • Revisi: ${revCnt} • Telat: ${lateCnt}</small>
        </div>
        <div class="card" style="padding:12px;text-align:center;">
          <small style="color:var(--text-muted);display:block;">Kehadiran Kegiatan</small>
          <strong class="tabular" style="font-size:20px;">${attStats.total ? (attStats.hadir + '/' + attStats.total + ' (' + attStats.pct + '%)') : '-'}</strong>
          <small style="display:block;color:var(--text-muted);font-size:11px;">Izin: ${attStats.izin} • Sakit: ${attStats.sakit} • Alpha: ${attStats.alpha}</small>
        </div>
        <div class="card" style="padding:12px;text-align:center;">
          <small style="color:var(--text-muted);display:block;">Sumbang Ide (Bank Ideas)</small>
          <strong class="tabular" style="font-size:20px;">${totalIdeas}</strong>
          <small style="display:block;color:var(--text-muted);font-size:11px;">Terpakai: ${convertedIdeas} • Berita: ${newsCnt}</small>
        </div>
        <div class="card" style="padding:12px;text-align:center;">
          <small style="color:var(--text-muted);display:block;">Masuk Web (Login)</small>
          <strong class="tabular" style="font-size:20px;">${loginCount}x <small style="font-size:12px;font-weight:600;color:var(--text-secondary);">(${loginStats.avgPerMonth}x/bln)</small></strong>
          <small style="display:block;color:var(--text-muted);font-size:11px;">Jam tersering: ${esc(loginStats.peakHour)} • Terakhir: ${esc(lastLogin)}</small>
        </div>
      </div>

      <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:10px;">
        <strong style="font-size:12.5px;display:block;margin-bottom:8px;">Aktivitas Terakhir di Sistem (${logs.length} log)</strong>
        ${logs.length ? logs.slice(0, 8).map(l => {
          let dtLbl = String(l.timestamp || '');
          const dObj = dtLbl ? new Date(dtLbl) : null;
          if (dObj && !isNaN(dObj.getTime())) {
            dtLbl = dObj.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':') + ' WIB';
          }
          let devLbl = '';
          try {
            const det = typeof l.detail === 'string' && l.detail ? JSON.parse(l.detail) : (l.detail || {});
            if (det && det.device) devLbl = det.device;
          } catch (e) {}
          const devBadge = devLbl === 'Mobile'
            ? '<span class="pill pill-warn" style="font-size:10px;padding:1px 6px;">📱 Mobile</span>'
            : (devLbl === 'Desktop' ? '<span class="pill pill-muted" style="font-size:10px;padding:1px 6px;">💻 Desktop</span>' : '');
          return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding:5px 0;border-bottom:1px solid var(--border-light);flex-wrap:wrap;">
            <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;"><span class="pill pill-info" style="font-size:10px;padding:1px 6px;">${esc(l.aksi)}</span> <span>${esc(l.modul || '')}</span> ${devBadge}</span>
            <small class="tabular" style="color:var(--text-muted);">${esc(dtLbl)}</small>
          </div>`;
        }).join('') : '<small style="color:var(--text-muted);">Belum ada riwayat aktivitas terekam.</small>'}
      </div>
    `, `<button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>`);
  };

  let _normalizedContentTitles = false;
  function uppercaseExistingContentsIfNeeded() {
    if (_normalizedContentTitles) return;
    _normalizedContentTitles = true;
    const contents = md().contents || [];
    const changed = [];
    contents.forEach(function (c) {
      const up = String(c.title || '').trim().toUpperCase();
      if (up && c.title !== up) {
        c.title = up;
        changed.push(Object.assign({}, c));
      }
    });
    if (changed.length) {
      Store.mutate(function (s) {
        (s.mediaData.contents || []).forEach(function (c) {
          const up = String(c.title || '').trim().toUpperCase();
          if (up && c.title !== up) c.title = up;
        });
      });
      if (API.isLive && Store.isInternal()) {
        changed.forEach(function (item) {
          API.call('media.saveContent', item, { silent: true }).catch(function () {});
        });
      }
    }
  }

  let _suratDeepLinkSyncKey = '';

  window.Views.media = function (params) {
    uppercaseExistingContentsIfNeeded();
    if (params && params.konten) {
      const targetKonten = String(params.konten).trim();
      const foundK = ((Store.data.mediaData && Store.data.mediaData.contents) || []).find(c => String(c.id || '') === targetKonten);
      if (foundK && typeof Views.openContentModal === 'function') {
        setTimeout(function () { Views.openContentModal(targetKonten); }, 220);
      } else if (API.isLive && typeof API.revalidateIfStale === 'function') {
        API.revalidateIfStale('bypassEdge').then(function () {
          setTimeout(function () {
            if (typeof Views.openContentModal === 'function') Views.openContentModal(targetKonten);
          }, 150);
        }).catch(function () {});
      }
    }
    if (params && params.surat) {
      const targetSurat = String(params.surat).trim();
      const foundLocal = targetSurat !== 'latest' && (Store.data.arsip || []).find(x => x.no_agenda === targetSurat || x.no_surat === targetSurat);
      if (!foundLocal && API.isLive && typeof API.revalidateIfStale === 'function' && _suratDeepLinkSyncKey !== targetSurat) {
        _suratDeepLinkSyncKey = targetSurat;
        API.revalidateIfStale('bypassEdge').then(function () {
          setTimeout(function () {
            const card = document.getElementById('stafSuratTugasCard');
            if (card) {
              card.scrollIntoView({ behavior: 'smooth', block: 'center' });
              card.style.boxShadow = '0 0 0 3px rgba(245,196,67,0.65)';
              setTimeout(function () { if (card) card.style.boxShadow = ''; }, 2400);
            }
            if (targetSurat !== 'latest' && window.Views && typeof Views.openSuratTugasPreview === 'function') {
              const f2 = (Store.data.arsip || []).find(x => x.no_agenda === targetSurat || x.no_surat === targetSurat);
              if (f2) Views.openSuratTugasPreview(targetSurat);
            }
          }, 150);
        }).catch(function () {});
      }
      setTimeout(function () {
        const card = document.getElementById('stafSuratTugasCard');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.style.boxShadow = '0 0 0 3px rgba(245,196,67,0.65)';
          setTimeout(function () { if (card) card.style.boxShadow = ''; }, 2400);
        }
        if (foundLocal && window.Views && typeof Views.openSuratTugasPreview === 'function') {
          Views.openSuratTugasPreview(targetSurat);
        }
      }, 280);
    }
    const d = md();
    const u = Store.user || { nama: 'Tim Media' };
    const today = todayIso();
    const ym = today.slice(0, 7);
    const hr = new Date().getHours();
    const greet = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam';

    const contents = d.contents || [];
    const monthItems = contents.filter(c => (c.date || '').startsWith(ym));
    const draftCnt = contents.filter(c => c.status === 'draft').length;
    const progCnt = contents.filter(c => c.status === 'in_progress').length;
    const doneCnt = contents.filter(c => c.status === 'content_done').length;
    const revCnt = contents.filter(c => c.status === 'revision').length;
    const schedCnt = contents.filter(c => c.status === 'scheduled').length;
    const lateDeadline = contents.filter(c => c.deadline && c.deadline < today && c.status !== 'published' && c.status !== 'scheduled');
    const overduePost = contents.filter(c => c.date && c.date < today && c.status !== 'published');

    // Prioritas kerja
    const alerts = [];
    overduePost.forEach(c => alerts.push({ kind: 'Lewat Jadwal', cls: 'pill-err', item: c, msg: `Jadwal ${c.date} belum berstatus Published.` }));
    lateDeadline.forEach(c => {
      if (!overduePost.some(x => x.id === c.id)) alerts.push({ kind: 'Deadline Terlewat', cls: 'pill-err', item: c, msg: `Deadline ${c.deadline} telah terlewat.` });
    });
    contents.filter(c => c.status === 'revision').forEach(c => {
      const rn = getLatestRevisionNote(c.id, c);
      alerts.push({ kind: 'Revisi', cls: 'pill-warn', item: c, msg: rn ? ('Catatan revisi: ' + rn.text) : 'Memerlukan revisi sebelum dijadwalkan.' });
    });
    contents.filter(c => c.status === 'content_done').forEach(c => {
      if (!overduePost.some(x => x.id === c.id) && !lateDeadline.some(x => x.id === c.id)) {
        alerts.push({ kind: 'Siap Review', cls: 'pill-info', item: c, msg: 'Hasil konten selesai, siap ditinjau & dijadwalkan.' });
      }
    });

    // Performance bulan ini
    const pubMonth = contents.filter(c => c.status === 'published' && ((c.date || '').startsWith(ym) || !c.date));
    const totReach = pubMonth.reduce((a, c) => a + (Number(c.reach) || 0), 0);
    const totEng = pubMonth.reduce((a, c) => a + engOf(c), 0);
    const avgEr = totReach > 0 ? ((totEng / totReach) * 100).toFixed(2) : '0.00';

    // Engagement per platform
    const platMap = {};
    contents.filter(c => c.status === 'published' || c.reach > 0).forEach(c => {
      const p = c.platform || 'Lainnya';
      if (!platMap[p]) platMap[p] = { reach: 0, eng: 0, cnt: 0 };
      platMap[p].reach += Number(c.reach) || 0;
      platMap[p].eng += engOf(c);
      platMap[p].cnt++;
    });

    // Top 3 konten
    const topContents = contents.slice().filter(c => c.reach > 0).sort((a, b) => erOf(b) - erOf(a)).slice(0, 3);

    // 7 hari ke depan
    const next7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const upcoming = contents.filter(c => c.date && c.date >= today && c.date <= next7).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

    // Idea siap pakai & Resource favorit
    const readyIdeas = (d.ideas || []).filter(i => i.status !== 'Converted' && i.status !== 'Archived').slice(0, 4);
    const favRes = (d.resources || []).filter(r => r.favorite).slice(0, 4);

    // Total Deadline & Urutan Deadline Terdekat
    const deadlineList = contents
      .filter(c => c.deadline && c.status !== 'published')
      .slice()
      .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));
    const todayMs = new Date(today + 'T00:00:00').getTime();

    // Rekap Progres & Perkembangan Anggota Media (Staf Media + Koordinator Media)
    syncMediaRosterIfAdmin();
    backfillIdeaAuthorsFromLogs();
    const isMediaLead = ['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role);
    const canSeeStaffDetail = (Store.role === 'Super Admin' || Store.role === 'Kepala Unit');
    const staffProgress = [];
    if (isMediaLead) {
      const byPic = {};
      (Store.data.users || []).forEach(usr => {
        if ((usr.peran === 'Staf Media' || usr.peran === 'Koordinator Media') && usr.status_aktif !== false) {
          const pic = (usr.nama || usr.email || 'Staf').trim();
          byPic[pic] = { pic, role: usr.peran, email: usr.email || '', total: 0, prog: 0, done: 0, rev: 0, nearest: '' };
        }
      });
      contents.forEach(c => {
        const teamMembers = getContentTeam(c);
        if (!teamMembers.length) return;
        teamMembers.forEach(memberName => {
          const mLow = String(memberName || '').trim().toLowerCase();
          const keys = Object.keys(byPic);
          let matchedKey = keys.find(k => k.toLowerCase() === mLow);
          if (!matchedKey && mLow.split(/\s+/).length >= 2) {
            const prefixMatches = keys.filter(k => {
              const kLow = k.toLowerCase();
              return kLow.split(/\s+/).length >= 2 && (mLow.indexOf(kLow + ' ') === 0 || kLow.indexOf(mLow + ' ') === 0);
            });
            if (prefixMatches.length === 1) matchedKey = prefixMatches[0];
          }
          if (!matchedKey) matchedKey = memberName;
          if (!byPic[matchedKey]) {
            const usrMatch = (Store.data.users || []).find(x => String(x.nama || '').trim().toLowerCase() === mLow);
            byPic[matchedKey] = { pic: memberName, role: usrMatch ? usrMatch.peran : '', email: usrMatch ? usrMatch.email : '', total: 0, prog: 0, done: 0, rev: 0, nearest: '' };
          }
          byPic[matchedKey].total++;
          if (c.status === 'in_progress') byPic[matchedKey].prog++;
          if (c.status === 'content_done' || c.status === 'scheduled' || c.status === 'published') byPic[matchedKey].done++;
          if (c.status === 'revision') byPic[matchedKey].rev++;
          if (c.deadline && c.status !== 'published' && (!byPic[matchedKey].nearest || c.deadline < byPic[matchedKey].nearest)) {
            byPic[matchedKey].nearest = c.deadline;
          }
        });
      });
      Object.keys(byPic).forEach(k => staffProgress.push(byPic[k]));
      staffProgress.sort((a, b) => {
        const aKoor = a.role === 'Koordinator Media' ? 0 : 1;
        const bKoor = b.role === 'Koordinator Media' ? 0 : 1;
        if (aKoor !== bKoor) return aKoor - bKoor;
        return String(a.pic || '').localeCompare(String(b.pic || ''), 'id', { sensitivity: 'base' });
      });
    }

    return `
      <div class="container">
        ${mediaSubNav('media')}

        <div class="page-header">
          <div>
            <div class="page-eyebrow">RINGKASAN MEDIA CENTER</div>
            <h1 class="page-title">${greet}, ${esc(u.nama)}</h1>
            <p class="page-sub">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.downloadSopInternalPdf()">${icon('file-text')} SOP Internal</button>
            <a href="#/media-kalender" class="btn btn-outline btn-sm">${icon('calendar')} Buka Kalender</a>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.openIdeaModal()">${icon('sparkles')} Tambah Idea</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openContentModal()">${icon('plus')} Tulis Konten</button>
          </div>
        </div>

        ${(() => {
          const myRevItems = contents.filter(c => c.status === 'revision' && (Store.role !== 'Staf Media' || isUserInContentTeam(c, u.nama)));
          if (!myRevItems.length) return '';
          return `
            <div class="card mb-20" style="border-left:4px solid #D97706;background:var(--warn-soft, rgba(245,158,11,0.1));">
              <div class="sec-head" style="margin-bottom:10px;">
                <div>
                  <h2 class="sec-title" style="color:var(--warn-text, #B45309);">⚠️ Ada ${myRevItems.length} Konten Perlu Revisi</h2>
                  <small style="color:var(--text-secondary);">Segera cek catatan revisi dari Koordinator / Admin dan perbaiki kontennya.</small>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${myRevItems.map(c => {
                  const rn = getLatestRevisionNote(c.id, c);
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 12px;background:var(--bg-surface);border-radius:10px;border:1px solid var(--border-light);flex-wrap:wrap;">
                      <div style="min-width:0;flex:1;">
                        <strong style="display:block;font-size:13.5px;">${esc(c.title)} <span class="pill pill-warn" style="margin-left:6px;">Revisi</span></strong>
                        <small style="color:var(--text-secondary);display:block;margin-top:3px;">${rn ? '📝 <strong>Catatan (' + esc(rn.by) + '):</strong> ' + esc(rn.text) : 'Belum ada catatan tambahan. Klik untuk lihat detail.'}</small>
                      </div>
                      <button type="button" class="btn btn-gold btn-xs" onclick="Views.openContentModal('${esc(c.id)}')">Perbaiki Sekarang</button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        })()}

        <!-- 7 Stat Cards (Semua Bisa Diklik untuk Lihat Daftar Konten — berlaku untuk Admin, Koor, Staf) -->
        ${(() => {
          const workingCnt = draftCnt + progCnt;
          const schedCnt = contents.filter(c => c.status === 'scheduled').length;
          const pubCnt = contents.filter(c => c.status === 'published').length;
          const lateMap = {};
          overduePost.concat(lateDeadline).forEach(c => { lateMap[c.id] = c; });
          const lateTotal = Object.keys(lateMap).length;
          return `
            <div class="pv-stat-grid">
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('month')"><div class="pv-stat-top"><span>Konten bulan ini</span>${icon('file-text')}</div><div class="pv-stat-val tabular">${monthItems.length}</div><div class="pv-stat-sub">semua status • klik lihat</div></div>
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('working')"><div class="pv-stat-top"><span>Dikerjakan</span>${icon('activity')}</div><div class="pv-stat-val tabular" style="color:var(--info-text,#1D4ED8);">${workingCnt}</div><div class="pv-stat-sub">draft &amp; in progress • klik lihat</div></div>
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('content_done')"><div class="pv-stat-top"><span>Siap Review</span>${icon('check-circle')}</div><div class="pv-stat-val tabular" style="color:#0F766E;">${doneCnt}</div><div class="pv-stat-sub">content done • klik lihat</div></div>
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('revision')"><div class="pv-stat-top"><span>Revisi</span>${icon('alert')}</div><div class="pv-stat-val tabular" style="color:var(--warn-text);">${revCnt}</div><div class="pv-stat-sub">perlu perbaikan • klik lihat</div></div>
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('scheduled')"><div class="pv-stat-top"><span>Dijadwalkan</span>${icon('clock')}</div><div class="pv-stat-val tabular" style="color:#6D28D9;">${schedCnt}</div><div class="pv-stat-sub">ACC / scheduled • klik lihat</div></div>
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('published')"><div class="pv-stat-top"><span>Terbit (Published)</span>${icon('calendar-check')}</div><div class="pv-stat-val tabular" style="color:#15803D;">${pubCnt}</div><div class="pv-stat-sub">sudah tayang • klik lihat</div></div>
              <div class="pv-stat" style="cursor:pointer;" onclick="Views.openMediaStatModal('late')"><div class="pv-stat-top"><span>Terlambat</span>${icon('clock')}</div><div class="pv-stat-val tabular" style="color:var(--danger);">${lateTotal}</div><div class="pv-stat-sub">lewat deadline / jadwal • klik lihat</div></div>
            </div>
          `;
        })()}

        <!-- Panel KPI Interaktif (Khusus Koordinator Media & Staf Media — Progres Pribadi + Target Tim) -->
        ${(() => {
          const isStafOnly = Store.role === 'Staf Media';
          const period = isStafOnly
            ? (window._stafKpiPeriod || (function () {
                try {
                  return localStorage.getItem('simhumas:staf_kpi_period') || 'semester';
                } catch (_) { return 'semester'; }
              })())
            : (window._mediaKpiPeriod || (function () {
                try {
                  return localStorage.getItem('simhumas:media_kpi_period') || 'month';
                } catch (_) { return 'month'; }
              })());
          if (isStafOnly) window._stafKpiPeriod = period;
          else window._mediaKpiPeriod = period;

          const availMonthSet = new Set([ym]);
          contents.forEach(c => {
            const dt = String(c.date || c.deadline || c.updated_at || '').slice(0, 7);
            if (/^\d{4}-\d{2}$/.test(dt)) availMonthSet.add(dt);
          });
          (Store.data.berita || []).forEach(b => {
            const dt = String(resolveBeritaDate(b) || '').slice(0, 7);
            if (/^\d{4}-\d{2}$/.test(dt)) availMonthSet.add(dt);
          });
          const availMonths = Array.from(availMonthSet).sort((a, b) => b.localeCompare(a));
          const availYears = Array.from(new Set([ym.slice(0, 4)].concat(availMonths.map(m => m.slice(0, 4))))).sort((a, b) => b.localeCompare(a));

          const isCustomYear = String(period).indexOf('year:') === 0;
          const isCustomMonth = /^\d{4}-\d{2}$/.test(String(period));
          const isYear = period === 'year' || isCustomYear;
          const isSem = isStafOnly && period === 'semester';
          const curYr = isCustomYear ? String(period).slice(5, 9) : (isCustomMonth ? String(period).slice(0, 4) : ym.slice(0, 4));
          const targetYm = isCustomMonth ? String(period) : ym;
          const curMo = Number(targetYm.slice(5, 7)) || 1;
          const semHalf = curMo <= 6 ? 1 : 2;
          const periodLabel = isYear
            ? ('Tahun ' + curYr)
            : (isSem
              ? ('6 Bulan • ' + (semHalf === 1 ? 'Jan–Jun ' : 'Jul–Des ') + curYr)
              : new Date(targetYm + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }));
          const matchPeriod = function (dt) {
            const s = String(dt || '');
            if (isYear) return s.startsWith(curYr);
            if (isSem) {
              if (!s.startsWith(curYr + '-')) return false;
              const m = Number(s.slice(5, 7));
              return semHalf === 1 ? (m >= 1 && m <= 6) : (m >= 7 && m <= 12);
            }
            return s.startsWith(targetYm);
          };
          const pCont = contents.filter(c => matchPeriod(c.date || c.deadline || c.updated_at || ''));
          const isPub = c => c.status === 'published';
          const isPmbAcc = c => /pmb/i.test(String(c.account || c.brand || ''));
          const igKampus = pCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmbAcc(c)).length;
          const igPmb = pCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmbAcc(c)).length;
          const reels = pCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels').length;
          const nonSosmed = pCont.filter(c => c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak').length;
          const beritaPeriod = (Store.data.berita || []).filter(b => b.status === 'Terbit' && matchPeriod(resolveBeritaDate(b))).length;
          const mult = isYear ? 12 : (isSem ? 6 : 1);
          const tgtIgK = 8 * mult, tgtIgP = 8 * mult, tgtReels = 4 * mult;
          const pIgK = Math.min(100, Math.round((igKampus / tgtIgK) * 100));
          const pIgP = Math.min(100, Math.round((igPmb / tgtIgP) * 100));
          const pReels = Math.min(100, Math.round((reels / tgtReels) * 100));
          const teamKpiPct = Math.round((pIgK + pIgP + pReels) / 3);

          const donutCirc = 2 * Math.PI * 42; // ~263.89

          const isVideoCont = c => {
            const t = String(c.type || '').toLowerCase();
            const pl = String(c.platform || '').toLowerCase();
            return t === 'reels' || t === 'video' || t.indexOf('video') > -1 || pl === 'youtube' || pl === 'tiktok';
          };
          const isNonSosmedCont = c => c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak';

          if (isStafOnly) {
            const matchedMeUsr = (Store.data.users || []).find(usr => u.email && String(usr.email || '').trim().toLowerCase() === String(u.email || '').trim().toLowerCase());
            const resolvedMeNama = String((matchedMeUsr && matchedMeUsr.nama) || normalizeMediaName(u.nama) || u.nama || '').trim();
            const myNameLow = resolvedMeNama.toLowerCase();
            const myEmailLow = String(u.email || '').trim().toLowerCase();
            const myCont = pCont.filter(c => isUserInContentTeam(c, resolvedMeNama));
            const myDone = myCont.filter(c => ['content_done', 'scheduled', 'published'].includes(c.status)).length;
            const myPub = myCont.filter(c => c.status === 'published').length;
            const myRev = myCont.filter(c => c.status === 'revision').length;
            const myDraft = myCont.filter(c => c.status === 'draft').length;
            const myPctDone = myCont.length ? Math.round((myDone / myCont.length) * 100) : 0;

            const myWithDl = myCont.filter(c => c.deadline);
            const myLate = myWithDl.filter(c => c.status !== 'published' && c.deadline < today).length;
            const myOnTimePct = myWithDl.length ? Math.round(((myWithDl.length - myLate) / myWithDl.length) * 100) : (myCont.length ? 100 : 0);

            // Target Karya & Kontribusi Lintas Bidang (3 karya/bulan -> 18/6 bln, 36/tahun)
            const myVideoCont = myCont.filter(isVideoCont);
            const myDesignCont = myCont.filter(c => !isVideoCont(c));
            const myBerita = (Store.data.berita || []).filter(b => matchPeriod(resolveBeritaDate(b)) && myNameLow && (String(b.penulis || '').toLowerCase().includes(myNameLow) || isSameMediaPerson(b.penulis, resolvedMeNama)));
            const myIdeas = (d.ideas || []).filter(id => {
              if (!isIdeaPublishedInPeriod(id, contents, matchPeriod)) return false;
              const au = getIdeaAuthor(id);
              const by = String(au.nama || id.pic || '').trim();
              const byEm = String(au.email || '').trim().toLowerCase();
              return (myEmailLow && byEm === myEmailLow) || (by && (by.toLowerCase() === myNameLow || isSameMediaPerson(by, resolvedMeNama)));
            });
            const myUploadVerifs = pCont.filter(c => {
              if (isUserInContentTeam(c, resolvedMeNama)) return false;
              const ch = getPublishChecks(c);
              return Object.keys(ch).some(k => ch[k] && ch[k].done && isSameMediaPerson(ch[k].by, resolvedMeNama));
            });
            const myTugasAdmin = (Store.data.tugas || []).filter(t => {
              if (String(t.status || '').toLowerCase() !== 'selesai') return false;
              const dt = t.deadline || t.updated_at || '';
              if (dt && !matchPeriod(dt)) return false;
              if (myCont.some(c => c.id === ('KTGS-' + t.id))) return false;
              return isSameMediaPerson(t.pic, resolvedMeNama);
            });

            const myAdminCnt = myUploadVerifs.length + myTugasAdmin.length;
            const myKaryaTotal = myDesignCont.length + myVideoCont.length + myBerita.length + myIdeas.length + myAdminCnt;
            const tgtKarya = 3 * mult;
            const myKaryaPct = Math.min(100, Math.round((myKaryaTotal / tgtKarya) * 100));

            const karyaParts = [];
            if (myDesignCont.length) karyaParts.push('Desain ' + myDesignCont.length);
            if (myVideoCont.length) karyaParts.push('Video ' + myVideoCont.length);
            if (myBerita.length) karyaParts.push('Berita ' + myBerita.length);
            if (myIdeas.length) karyaParts.push('Ide Terpakai ' + myIdeas.length);
            if (myAdminCnt) karyaParts.push('Admin/Tugas ' + myAdminCnt);
            const karyaDesc = myKaryaTotal + '/' + tgtKarya + ' karya' + (karyaParts.length ? (' (' + karyaParts.join(' • ') + ')') : ' (Desain / Video / Berita / Ide / Admin)');

            const hasPersonalWork = myCont.length > 0 || myKaryaTotal > 0;
            const myScore = !hasPersonalWork
              ? 0
              : Math.round((myKaryaPct * 0.50) + (myPctDone * 0.20) + (myOnTimePct * 0.15) + (teamKpiPct * 0.15));
            const dLen = Math.round((myScore / 100) * donutCirc);
            const predikat = !hasPersonalWork
              ? 'Belum Ada Karya Periode Ini'
              : (myScore >= 85 ? 'Memenuhi Target (≥ 85%)' : (myScore >= 60 ? 'Progres Berjalan Baik' : 'Perlu Percepatan'));
            const donutColor = !hasPersonalWork ? '#94A3B8' : (myScore >= 85 ? '#15803D' : (myScore >= 60 ? '#0B2945' : '#D97706'));
            window._lastStafKpiAnalysis = {
              nama: u.nama || 'Staf Media',
              periodLabel,
              isYear,
              myScore,
              hasPersonalWork,
              myAll: myCont.length,
              myDone,
              myPub,
              myRev,
              myDraft,
              myPctDone,
              myOnTimePct,
              myLate,
              myWithDlCount: myWithDl.length,
              myKaryaTotal,
              tgtKarya,
              myKaryaPct,
              myDesign: myDesignCont.length,
              myVideo: myVideoCont.length,
              myBerita: myBerita.length,
              myIdeas: myIdeas.length,
              myAdmin: myAdminCnt,
              teamKpiPct,
              igKampus, tgtIgK,
              igPmb, tgtIgP,
              reels, tgtReels,
              berita: beritaPeriod
            };

            return `
              <div class="grid grid-2-1 mb-20">
                <div class="card">
                  <div class="sec-head" style="margin-bottom:14px;flex-wrap:wrap;gap:8px;">
                    <div>
                      <h2 class="sec-title">Capaian Progres Pribadi &amp; Target Tim</h2>
                      <small style="color:var(--text-muted);">Otomatis terhitung dari kontribusi lintas bidang atas nama <strong>${esc(resolvedMeNama)}</strong> • ${esc(periodLabel)}</small>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <div class="tab-bar">
                        <button type="button" class="tab-btn ${period === 'semester' ? 'active' : ''}" onclick="Views.setMediaKpiPeriod('semester')">6 Bulan</button>
                        <button type="button" class="tab-btn ${period === 'year' ? 'active' : ''}" onclick="Views.setMediaKpiPeriod('year')">Tahun Ini</button>
                      </div>
                      <select class="select" style="width:auto;height:32px;font-size:12px;padding:2px 32px 2px 10px;" onchange="if(this.value) Views.setMediaKpiPeriod(this.value)" title="Pilih bulan atau tahun sebelumnya">
                        <option value="">📅 Periode Lainnya...</option>
                        ${availYears.map(yr => `<option value="year:${esc(yr)}" ${period === ('year:' + yr) ? 'selected' : ''}>Tahun ${esc(yr)}</option>`).join('')}
                        ${availMonths.map(m => {
                          const mLbl = new Date(m + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
                          return `<option value="${esc(m)}" ${period === m ? 'selected' : ''}>${esc(mLbl)}</option>`;
                        }).join('')}
                      </select>
                      <button type="button" class="btn btn-gold btn-xs" onclick="Views.openMediaKpiAnalysisModal()" title="Analisis perkembangan akun &amp; langkah agar capai target ≥ 85%">📊 Analisis</button>
                      <button type="button" class="btn btn-navy btn-xs" onclick="Views.exportStafKpiPdf()" title="Unduh Laporan Kinerja PDF (${esc(periodLabel)})">${icon('file-text')} Export PDF</button>
                    </div>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:14px;">
                    <div onclick="Views.openMediaKpiListModal('my_all')" style="cursor:pointer;" title="Klik lihat daftar tugas konten &amp; kolaborasi saya">
                      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                        <span style="font-size:13px;"><strong>Tugas Konten &amp; Kolaborasi Tuntas</strong> <small style="color:var(--text-muted);">• ${myDone}/${myCont.length} selesai (${myPub} terbit${myRev ? ', ' + myRev + ' revisi' : ''})</small></span>
                        <strong class="tabular" style="font-size:13.5px;color:#15803D;">${myPctDone}%</strong>
                      </div>
                      <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${myPctDone}%;background:#15803D;"></div></div>
                    </div>
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                        <span style="font-size:13px;"><strong>Ketepatan Deadline (On-Time)</strong> <small style="color:var(--text-muted);">• ${myWithDl.length ? ((myWithDl.length - myLate) + '/' + myWithDl.length + ' tepat waktu') : (myCont.length ? 'Semua jadwal aman' : 'Belum ada tugas ber-deadline')}</small></span>
                        <strong class="tabular" style="font-size:13.5px;color:#2563EB;">${myOnTimePct}%</strong>
                      </div>
                      <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${myOnTimePct}%;background:#2563EB;"></div></div>
                    </div>
                    <div onclick="Views.openMediaKpiListModal('my_karya')" style="cursor:pointer;" title="Klik lihat rincian karya &amp; kontribusi lintas bidang saya">
                      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                        <span style="font-size:13px;"><strong>Target Karya &amp; Kontribusi Lintas Bidang</strong> <small style="color:var(--text-muted);">• ${esc(karyaDesc)}</small></span>
                        <strong class="tabular" style="font-size:13.5px;color:#D97706;">${myKaryaPct}%</strong>
                      </div>
                      <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${myKaryaPct}%;background:#D97706;"></div></div>
                    </div>
                    <div onclick="Views.openMediaKpiListModal('team_all')" style="cursor:pointer;" title="Klik lihat daftar target wajib tim media">
                      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                        <span style="font-size:13px;"><strong>Target Wajib Tim Media (SOP Pola A)</strong> <small style="color:var(--text-muted);">• IG Kampus ${igKampus}/${tgtIgK} • IG PMB ${igPmb}/${tgtIgP} • Reels ${reels}/${tgtReels} • Berita ${beritaPeriod}</small></span>
                        <strong class="tabular" style="font-size:13.5px;color:var(--navy);">${teamKpiPct}%</strong>
                      </div>
                      <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${teamKpiPct}%;background:var(--navy);"></div></div>
                    </div>
                  </div>
                </div>
                <div class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;">
                  <svg width="124" height="124" viewBox="0 0 110 110">
                    <circle cx="55" cy="55" r="42" fill="none" stroke="var(--border-light)" stroke-width="11"/>
                    <circle cx="55" cy="55" r="42" fill="none" stroke="${donutColor}" stroke-width="11" stroke-dasharray="${dLen} ${donutCirc.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 55 55)"/>
                    <text x="55" y="54" text-anchor="middle" font-size="21" font-weight="800" fill="currentColor">${myScore}%</text>
                    <text x="55" y="69" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">Skor Pribadi</text>
                  </svg>
                  <div>
                    <strong style="display:block;font-size:15px;">${predikat}</strong>
                    <small style="color:var(--text-muted);display:block;margin-top:2px;">Karya: <strong>${myKaryaTotal}/${tgtKarya}</strong> • Tim: <strong>${teamKpiPct}%</strong></small>
                    <small style="color:var(--text-muted);display:block;margin-top:2px;font-size:10.5px;">Bobot: 50% Karya • 20% Tugas • 15% On-Time • 15% Tim (Target ≥ 85%)</small>
                    <small style="color:var(--text-muted);display:block;margin-top:1px;font-size:10px;">Reward Tahunan: ≥ 85% = 100% Liburan • &lt; 85% = 35% Support</small>
                  </div>
                  ${(myRev > 0 || myDraft > 0) ? `
                    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:2px;">
                      ${myRev > 0 ? `<span class="pill pill-warn" style="cursor:pointer;" onclick="Views.openMediaStatModal('revision')">⚠️ ${myRev} Perlu Revisi</span>` : ''}
                      ${myDraft > 0 ? `<span class="pill pill-info" style="cursor:pointer;" onclick="Views.openMediaStatModal('working')">📝 ${myDraft} Draft Aktif</span>` : ''}
                    </div>
                  ` : (!hasPersonalWork
                    ? `<span class="pill pill-muted">💡 Yuk ambil 1 karya Desain / Video / Berita</span>`
                    : `<span class="pill pill-ok">✓ Semua Tugas Terkendali</span>`)}
                </div>
              </div>
            `;
          }

          // Tampilan Koordinator Media / Kabag / Super Admin (Target Kanal & KPI Tim Media)
          const pubSosmed = pCont.filter(c => isPub(c) && !isNonSosmedCont(c));
          const verifCnt = pubSosmed.filter(c => {
            const ch = getPublishChecks(c);
            const pls = getPublishPlatforms(c);
            return pls.some(pl => ch[pl] && ch[pl].done) || Object.keys(ch).some(k => ch[k] && ch[k].done);
          }).length;
          const pVerif = pubSosmed.length ? Math.round((verifCnt / pubSosmed.length) * 100) : 0;
          const dLenTeam = Math.round((teamKpiPct / 100) * donutCirc);
          const teamPredikat = teamKpiPct >= 80 ? 'Performa Sangat Baik' : (teamKpiPct >= 50 ? 'On Track (Berjalan)' : 'Perlu Percepatan Target');
          const teamColor = teamKpiPct >= 80 ? '#15803D' : (teamKpiPct >= 50 ? '#0B2945' : '#D97706');

          return `
            <div class="grid grid-2-1 mb-20">
              <div class="card">
                <div class="sec-head" style="margin-bottom:14px;flex-wrap:wrap;gap:8px;">
                  <div>
                    <h2 class="sec-title">Capaian Target Wajib &amp; KPI Tim Media</h2>
                    <small style="color:var(--text-muted);">SOP Pola A • ${esc(periodLabel)} • Klik baris untuk lihat daftar konten</small>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span class="pill pill-info" style="font-size:11px;">Target KPI: 80%</span>
                    <div class="tab-bar">
                      <button type="button" class="tab-btn ${period === 'month' ? 'active' : ''}" onclick="Views.setMediaKpiPeriod('month')">Bulan Ini</button>
                      <button type="button" class="tab-btn ${period === 'year' ? 'active' : ''}" onclick="Views.setMediaKpiPeriod('year')">Tahun Ini</button>
                    </div>
                    <select class="select" style="width:auto;height:32px;font-size:12px;padding:2px 32px 2px 10px;" onchange="if(this.value) Views.setMediaKpiPeriod(this.value)" title="Pilih bulan atau tahun sebelumnya">
                      <option value="">📅 Periode Lainnya...</option>
                      ${availYears.map(yr => `<option value="year:${esc(yr)}" ${period === ('year:' + yr) ? 'selected' : ''}>Tahun ${esc(yr)}</option>`).join('')}
                      ${availMonths.map(m => {
                        const mLbl = new Date(m + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
                        return `<option value="${esc(m)}" ${period === m ? 'selected' : ''}>${esc(mLbl)}</option>`;
                      }).join('')}
                    </select>
                    ${typeof Views.downloadKpiPdf === 'function' ? `<button type="button" class="btn btn-navy btn-xs" onclick="Views.downloadKpiPdf('${isYear ? 'yearly' : 'monthly'}', '${esc(isYear ? curYr : targetYm)}')">${icon('download')} Download KPI (${esc(periodLabel)})</button>` : ''}
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:14px;">
                  <div onclick="Views.openMediaKpiListModal('ig_kampus')" style="cursor:pointer;" title="Klik lihat konten IG Kampus">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                      <span style="font-size:13px;"><strong>IG Kampus (@ihm_campus)</strong> <small style="color:var(--text-muted);">• ${igKampus}/${tgtIgK} konten terbit</small></span>
                      <strong class="tabular" style="font-size:13.5px;color:var(--navy);">${pIgK}%</strong>
                    </div>
                    <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${pIgK}%;background:var(--navy);"></div></div>
                  </div>
                  <div onclick="Views.openMediaKpiListModal('ig_pmb')" style="cursor:pointer;" title="Klik lihat konten IG PMB">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                      <span style="font-size:13px;"><strong>IG PMB (@pmb_ihm)</strong> <small style="color:var(--text-muted);">• ${igPmb}/${tgtIgP} konten terbit</small></span>
                      <strong class="tabular" style="font-size:13.5px;color:#15803D;">${pIgP}%</strong>
                    </div>
                    <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${pIgP}%;background:#15803D;"></div></div>
                  </div>
                  <div onclick="Views.openMediaKpiListModal('reels')" style="cursor:pointer;" title="Klik lihat konten Video Reels">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                      <span style="font-size:13px;"><strong>Video Reels Gabungan</strong> <small style="color:var(--text-muted);">• ${reels}/${tgtReels} video reels terbit</small></span>
                      <strong class="tabular" style="font-size:13.5px;color:#D97706;">${pReels}%</strong>
                    </div>
                    <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${pReels}%;background:#D97706;"></div></div>
                  </div>
                  <div onclick="Views.openMediaKpiListModal('verif_upload')" style="cursor:pointer;" title="Klik lihat status verifikasi upload &amp; desain non-sosmed">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                      <span style="font-size:13px;"><strong>Verifikasi Upload &amp; Output Non-Sosmed</strong> <small style="color:var(--text-muted);">• ${verifCnt}/${pubSosmed.length} tercentang • Berita ${beritaPeriod} • Desain Non-Sosmed ${nonSosmed}</small></span>
                      <strong class="tabular" style="font-size:13.5px;color:#2563EB;">${pVerif}%</strong>
                    </div>
                    <div class="prog-track" style="height:9px;"><div class="prog-fill" style="width:${pVerif}%;background:#2563EB;"></div></div>
                  </div>
                </div>
              </div>
              <div class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;">
                <svg width="124" height="124" viewBox="0 0 110 110">
                  <circle cx="55" cy="55" r="42" fill="none" stroke="var(--border-light)" stroke-width="11"/>
                  <circle cx="55" cy="55" r="42" fill="none" stroke="${teamColor}" stroke-width="11" stroke-dasharray="${dLenTeam} ${donutCirc.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 55 55)"/>
                  <text x="55" y="54" text-anchor="middle" font-size="21" font-weight="800" fill="currentColor">${teamKpiPct}%</text>
                  <text x="55" y="69" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">Rata-rata KPI</text>
                </svg>
                <div>
                  <strong style="display:block;font-size:15px;">${teamPredikat}</strong>
                  <small style="color:var(--text-muted);display:block;margin-top:2px;">Dihitung otomatis dari capaian IG Kampus, IG PMB &amp; Reels (${esc(periodLabel)}).</small>
                </div>
                ${doneCnt > 0 ? `<span class="pill pill-warn" style="cursor:pointer;" onclick="Views.openMediaStatModal('content_done')">👀 ${doneCnt} Konten Siap Review</span>` : `<span class="pill pill-ok">✓ Target Terpantau Real-Time</span>`}
              </div>
            </div>
          `;
        })()}

        <!-- Total Deadline & Urutan Deadline Terdekat (4 per halaman + warna jenis akun) -->
        ${(() => {
          const perPage = 4;
          const totalDlPages = Math.max(1, Math.ceil(deadlineList.length / perPage));
          const curDlPage = Math.min(totalDlPages, Math.max(1, Number(window._deadlinePage || 1)));
          window._deadlinePage = curDlPage;
          const pageItems = deadlineList.slice((curDlPage - 1) * perPage, curDlPage * perPage);
          return `
        <div class="card mb-20" id="pvDeadlineCard" ${curDlPage > 1 ? `data-swipe-prev="Views.setDeadlinePage(${curDlPage - 1})" data-swipe-prev-peek="Views._peekDeadlinePage(${curDlPage - 1})"` : ''} ${curDlPage < totalDlPages ? `data-swipe-next="Views.setDeadlinePage(${curDlPage + 1})" data-swipe-next-peek="Views._peekDeadlinePage(${curDlPage + 1})"` : ''}>
          <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
            <div>
              <h2 class="sec-title">Total Deadline (${deadlineList.length}) &amp; Urutan Terdekat</h2>
              <small style="color:var(--text-muted);">Diurutkan otomatis dari deadline paling dekat • Menampilkan 4 teratas per slide.</small>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#B45309;background:rgba(217,119,6,0.12);padding:2px 8px;border-radius:999px;">● PMB</span>
              <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#1D4ED8;background:rgba(29,78,216,0.1);padding:2px 8px;border-radius:999px;">● Kampus</span>
              <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#DC2626;background:rgba(220,38,38,0.1);padding:2px 8px;border-radius:999px;">● YouTube</span>
              <span class="pill ${deadlineList.length ? 'pill-warn' : 'pill-ok'}">${deadlineList.length} Deadline Aktif</span>
            </div>
          </div>
          ${pageItems.length ? `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${pageItems.map(c => {
                const diffDays = Math.round((new Date(c.deadline + 'T00:00:00').getTime() - todayMs) / 86400000);
                const dlBadge = diffDays < 0
                  ? `<span class="pill pill-err">Lewat ${Math.abs(diffDays)} hari</span>`
                  : diffDays === 0
                    ? `<span class="pill pill-warn">Hari ini</span>`
                    : `<span class="pill pill-info">H-${diffDays}</span>`;
                const ch = getChannelStyle(c.account, c.platform);
                return `
                  <div onclick="Views.openContentModal('${esc(c.id)}')" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-subtle);border-left:4px solid ${ch.fg};border-radius:10px;cursor:pointer;flex-wrap:wrap;">
                    <div style="min-width:0;flex:1;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                        <strong style="font-size:13.5px;">${esc(c.title)}</strong>
                        ${accountBadgeHtml(c.account, c.platform)}
                      </div>
                      <small style="color:var(--text-muted);">PIC: ${esc(normalizeMediaName(c.pic) || 'Belum ditugaskan')}${getContentCollaborators(c).length ? ' (+' + getContentCollaborators(c).length + ' tim)' : ''} • ${esc(c.platform)} • ${esc(STATUS_LABELS[c.status] || c.status)}</small>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                      <span class="tabular" style="font-size:12.5px;font-weight:700;">${esc(c.deadline)}</span>
                      ${dlBadge}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
            ${totalDlPages > 1 ? `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--border-light);flex-wrap:wrap;">
                <small style="color:var(--text-muted);">Slide ${curDlPage} dari ${totalDlPages} (menampilkan ${(curDlPage - 1) * perPage + 1}–${Math.min(deadlineList.length, curDlPage * perPage)} dari ${deadlineList.length})</small>
                <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-xs" ${curDlPage <= 1 ? 'disabled' : ''} onclick="Views.setDeadlinePage(${curDlPage - 1})">‹ Sebelumnya</button>
                  ${Array.from({ length: totalDlPages }, (_, idx) => idx + 1).map(p => `
                    <button type="button" class="btn ${p === curDlPage ? 'btn-navy' : 'btn-outline'} btn-xs" onclick="Views.setDeadlinePage(${p})">${p}</button>
                  `).join('')}
                  <button type="button" class="btn btn-outline btn-xs" ${curDlPage >= totalDlPages ? 'disabled' : ''} onclick="Views.setDeadlinePage(${curDlPage + 1})">Berikutnya ›</button>
                </div>
              </div>
            ` : ''}
          ` : '<div style="padding:14px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada konten dengan deadline aktif.</div>'}
        </div>
          `;
        })()}

        ${isMediaLead ? (() => {
          if (API.isLive && !sessionStorage.getItem('simhumas_visit_pinged')) {
            sessionStorage.setItem('simhumas_visit_pinged', '1');
            API.call('auth.pingVisit', {}, { silent: true }).catch(function () {});
          }
          if (canSeeStaffDetail && API.isLive && !(Store.data.logs || []).length && (Date.now() - _staffLogsFetchedAt) > 30000) {
            _staffLogsFetchedAt = Date.now();
            API.call('admin.logs', {}, { silent: true }).then(function (res) {
              if (res && res.success && Array.isArray(res.data)) {
                Store.data.logs = res.data;
                backfillIdeaAuthorsFromLogs();
                App.rerenderActive();
              }
            }).catch(function () {});
          }
          const todayStr = new Date().toISOString().slice(0, 10);
          return `
          <div class="card mb-20">
            <div class="sec-head">
              <div>
                <h2 class="sec-title">Progres &amp; Perkembangan Anggota Media (${staffProgress.length} Orang)</h2>
                <small style="color:var(--text-muted);">Semua metrik tampil dalam 1 tabel — geser ke kanan untuk melihat Sumbang Ide, Berita, Rata-rata Masuk Web/Bulan, dan Jam Tersering.</small>
              </div>
              <button type="button" class="btn btn-navy btn-xs" onclick="Views.openAttendanceModal()">${icon('check-square')} Presensi Kegiatan</button>
            </div>
            ${staffProgress.length ? `
              <div class="table-wrap" style="overflow-x:auto;">
                <table class="data-table" style="min-width:1180px;white-space:nowrap;">
                  <thead>
                    <tr>
                      <th style="width:42px;text-align:center;">No</th>
                      <th style="position:sticky;left:0;z-index:3;background:var(--bg-subtle);box-shadow:2px 0 6px rgba(15,23,42,0.06);">Nama Anggota (PIC)</th>
                      <th>Sumbang Ide</th>
                      <th>Total Konten</th>
                      <th>Dikerjakan</th>
                      <th>Selesai</th>
                      <th>Revisi</th>
                      <th>Telat</th>
                      <th>Kolaborasi</th>
                      <th>Kehadiran</th>
                      <th>Berita</th>
                      <th>Masuk Web</th>
                      <th>Rata-rata / Bln</th>
                      <th>Jam Tersering</th>
                      <th>Terakhir Masuk</th>
                      <th>Hak Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${staffProgress.map((sp, spIdx) => {
                      const isStaf = sp.role === 'Staf Media' || !sp.role;
                      const allowedSt = getAllowedStatusesForUser({ email: sp.email, nama: sp.pic }, sp.role || 'Staf Media');
                      const att = getStaffAttendanceStats(sp.pic, sp.email);
                      const myC = (d.contents || []).filter(c => isUserInContentTeam(c, sp.pic));
                      const collabCnt = myC.filter(c => String(c.pic || '').trim().toLowerCase() !== String(sp.pic || '').trim().toLowerCase()).length;
                      const lateCnt = myC.filter(c => c.deadline && c.deadline < todayStr && !['content_done', 'scheduled', 'published'].includes(c.status)).length;
                      const myIdeas = (d.ideas || []).filter(i => {
                        const au = getIdeaAuthor(i);
                        const by = String(au.nama || i.pic || '').trim().toLowerCase();
                        const byEm = String(au.email || '').trim().toLowerCase();
                        return (sp.email && byEm === String(sp.email).toLowerCase()) || (by && by === String(sp.pic || '').trim().toLowerCase());
                      });
                      const newsCnt = (Store.data.berita || []).filter(b => String(b.penulis || '').toLowerCase().includes(String(sp.pic || '').toLowerCase())).length;
                      const lgStats = getMemberLoginStats(sp.pic, sp.email);
                      const usrObj = lgStats.usr || {};
                      const picLow = String(sp.pic || '').trim().toLowerCase();
                      const fallbackFotoUsr = !usrObj.foto_profil
                        ? (Store.data.users || []).find(x => String(x.nama || '').trim().toLowerCase() === picLow && String(x.foto_profil || '').trim())
                        : null;
                      const fotoUrl = String(usrObj.foto_profil || (fallbackFotoUsr && fallbackFotoUsr.foto_profil) || '').trim();
                      const initials = String(sp.pic || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
                      return `
                      <tr ${canSeeStaffDetail ? `onclick="Views.openStaffDetailModal('${esc(sp.pic)}','${esc(sp.email || '')}')" style="cursor:pointer;" title="Klik untuk melihat rincian log aktivitas"` : ''}>
                        <td class="tabular" style="text-align:center;font-weight:700;color:var(--text-muted);">${spIdx + 1}</td>
                        <td style="position:sticky;left:0;z-index:2;background:var(--bg-surface);box-shadow:2px 0 6px rgba(15,23,42,0.06);">
                          <div style="display:flex;align-items:center;gap:10px;">
                            ${fotoUrl ? `
                              <img src="${esc(fotoUrl)}" referrerpolicy="no-referrer" alt="${esc(sp.pic)}" onclick="event.stopPropagation();App.openModal('${esc(sp.pic)}','<div style=\\'text-align:center;\\'><img src=\\'${esc(fotoUrl)}\\' referrerpolicy=\\'no-referrer\\' style=\\'max-width:100%;max-height:70vh;border-radius:12px;object-fit:contain;\\'/></div>','<button type=\\'button\\' class=\\'btn btn-outline btn-sm\\' onclick=\\'App.closeModal()\\'>Tutup</button>')" style="width:32px;height:32px;border-radius:999px;object-fit:cover;border:1.5px solid var(--border);cursor:zoom-in;flex-shrink:0;" title="Klik untuk perbesar foto"/>
                            ` : `
                              <span style="width:32px;height:32px;border-radius:999px;background:var(--navy);color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${esc(initials)}</span>
                            `}
                            <div>
                              <strong>${esc(sp.pic)}</strong>
                              ${sp.role ? `<span class="pill ${sp.role === 'Koordinator Media' ? 'pill-gold' : 'pill-muted'}" style="margin-left:6px;font-size:10.5px;">${esc(sp.role)}</span>` : ''}
                            </div>
                          </div>
                        </td>
                        <td class="tabular"><span class="pill pill-gold">${myIdeas.length}</span></td>
                        <td class="tabular">${sp.total}</td>
                        <td class="tabular"><span class="pill pill-info">${sp.prog}</span></td>
                        <td class="tabular"><span class="pill pill-ok">${sp.done}</span></td>
                        <td class="tabular"><span class="pill ${sp.rev ? 'pill-warn' : 'pill-info'}">${sp.rev}</span></td>
                        <td class="tabular"><span class="pill ${lateCnt ? 'pill-err' : 'pill-muted'}">${lateCnt}</span></td>
                        <td class="tabular">${collabCnt}</td>
                        <td class="tabular">${att.total ? `<span class="pill ${att.pct >= 75 ? 'pill-ok' : 'pill-warn'}">${att.hadir}/${att.total} (${att.pct}%)</span>` : '<span style="color:var(--text-muted);">-</span>'}</td>
                        <td class="tabular">${newsCnt}</td>
                        <td class="tabular"><strong>${lgStats.count}x</strong></td>
                        <td class="tabular"><span class="pill pill-info">${lgStats.avgPerMonth}x/bln</span></td>
                        <td class="tabular">${esc(lgStats.peakHour)}</td>
                        <td class="tabular"><small style="color:var(--text-muted);">${esc(lgStats.lastLogin)}</small></td>
                        <td onclick="event.stopPropagation()">
                          ${isStaf
                            ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.openStaffStatusPermModal('${esc(sp.pic)}','${esc(sp.email || '')}')">${icon('settings')} ${allowedSt.length} Status</button>`
                            : `<span class="pill pill-ok">Penuh (6)</span>`}
                        </td>
                      </tr>
                    `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div style="padding:14px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada progres konten staf.</div>'}
          </div>
        `;
        })() : ''}

        <!-- Action Center: Prioritas Kerja (Admin/Koor) atau My Project & Kolaborasi (Staf) -->
        ${(() => {
          const isMediaLead = ['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role);
          if (isMediaLead) {
            return `
              <div class="pv-action-center">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div>
                    <span class="pill pill-err">PERLU TINDAKAN</span>
                    <h2 style="margin:6px 0 2px;font-size:17px;">Prioritas Kerja (${alerts.length})</h2>
                    <small style="color:var(--text-secondary);">${alerts.length ? 'Hal yang perlu segera ditindaklanjuti tim media.' : 'Semua jadwal & deadline terkendali!'}</small>
                  </div>
                </div>
                ${alerts.slice(0, 5).map(a => `
                  <div class="pv-action-row">
                    <div>
                      <span class="pill ${a.cls}">${esc(a.kind)}</span>
                      <strong style="margin-left:6px;font-size:13.5px;">${esc(a.item.title)}</strong>
                      <small style="display:block;color:var(--text-muted);margin-top:2px;">${esc(a.item.account || '-')} • ${esc(a.item.platform)} • ${esc(a.msg)}</small>
                    </div>
                    <button type="button" class="btn btn-outline btn-xs" onclick="Views.openContentModal('${esc(a.item.id)}')">Lihat / Edit</button>
                  </div>
                `).join('')}
              </div>
            `;
          }
          const meNorm = normalizeMediaName(u.nama || '').trim().toLowerCase();
          const meRawLow = String(u.nama || '').trim().toLowerCase();
          const matchesMe = function (nm) {
            const n = normalizeMediaName(nm || '').trim().toLowerCase();
            const r = String(nm || '').trim().toLowerCase();
            return Boolean((n && meNorm && n === meNorm) || (r && meRawLow && r === meRawLow));
          };
          const activeContents = contents.filter(c => c.status !== 'published');
          const sortUrgent = function (arr) {
            const rank = function (c) {
              const isLate = (c.deadline && c.deadline < today && c.status !== 'scheduled') || (c.date && c.date < today);
              if (c.status === 'revision' || isLate) return 0;
              if (c.status === 'in_progress') return 1;
              if (c.status === 'draft') return 2;
              return 3;
            };
            return arr.slice().sort((a, b) => rank(a) - rank(b) || String(a.deadline || a.date || '9999').localeCompare(String(b.deadline || b.date || '9999')));
          };
          const myProjects = sortUrgent(activeContents.filter(c => matchesMe(c.pic)));
          const collabProjects = sortUrgent(activeContents.filter(c => !matchesMe(c.pic) && getContentCollaborators(c).some(matchesMe)));
          const renderProjCard = function (c, isCollab) {
            const isLate = (c.deadline && c.deadline < today && c.status !== 'scheduled') || (c.date && c.date < today);
            const isRev = c.status === 'revision';
            const rn = isRev ? getLatestRevisionNote(c.id, c) : null;
            const stCls = isRev ? 'pill-warn' : (isLate ? 'pill-err' : (c.status === 'content_done' || c.status === 'scheduled' ? 'pill-info' : 'pill-muted'));
            const stLbl = isRev ? 'Revisi' : (isLate ? 'Terlambat' : (STATUS_LABELS[c.status] || c.status));
            return `
              <div class="pv-action-row" style="align-items:flex-start;gap:10px;${isRev ? 'border-color:rgba(217,119,6,0.45);background:rgba(245,158,11,0.06);' : ''}">
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                    <span class="pill ${stCls}">${esc(stLbl)}</span>
                    <strong style="font-size:13.5px;">${esc(c.title)}</strong>
                    ${accountBadgeHtml(c.account, c.platform)}
                  </div>
                  <small style="display:block;color:var(--text-muted);">${esc(c.platform)}${c.deadline || c.date ? ' • Target: ' + esc(c.deadline || c.date) : ''}${isCollab ? ' • PIC: <strong>' + esc(normalizeMediaName(c.pic) || '-') + '</strong>' : ''}</small>
                  ${isRev ? `<small style="display:block;color:#B45309;font-weight:600;margin-top:3px;">⚠️ ${esc(rn ? ('Catatan revisi: ' + rn.text) : 'Memerlukan revisi sebelum dijadwalkan.')}</small>` : ''}
                </div>
                <button type="button" class="btn btn-outline btn-xs" style="flex-shrink:0;" onclick="Views.openContentModal('${esc(c.id)}')">Lihat / Edit</button>
              </div>
            `;
          };
          const needCount = myProjects.filter(c => c.status === 'revision').length + collabProjects.filter(c => c.status === 'revision').length;
          const mySuratTugas = (Store.data.arsip || []).filter(a => {
            if (!/(surat tugas|undangan)/i.test(String(a.jenis_surat || a.jenis || ''))) return false;
            const list = String(a.penerima || a.tujuan || '').split(',').map(x => x.trim()).filter(Boolean);
            return list.some(x => matchesMe(x));
          });
          const mySuratTugasHtml = mySuratTugas.length ? `
            <div class="card mb-24" id="stafSuratTugasCard" style="border:1px solid rgba(11,41,69,0.22);background:linear-gradient(135deg,rgba(11,41,69,0.03),rgba(245,196,67,0.08));transition:box-shadow .25s ease;">
              <div class="sec-head" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                <div>
                  <span class="pill pill-navy">SURAT TUGAS &amp; UNDANGAN (${mySuratTugas.length})</span>
                  <h2 style="margin:6px 0 2px;font-size:16px;">📜 Surat Tugas &amp; Undangan Saya</h2>
                  <small style="color:var(--text-secondary);">Surat tugas / undangan rapat resmi ber-QR yang diterbitkan untuk Anda.</small>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${mySuratTugas.map((a, stIdx) => {
                  const isUnd = /undangan/i.test(String(a.jenis_surat || a.jenis || '')) || /\/UND\//i.test(String(a.no_surat || ''));
                  const pics = String(a.penerima || a.tujuan || '').split(',').map(x => x.trim()).filter(Boolean);
                  const isMain = pics[0] && matchesMe(pics[0]);
                  const stKey = a.no_agenda || a.no_surat || String(stIdx);
                  const cardStyle = isUnd
                    ? 'border:1px solid rgba(217,119,6,0.35);border-left:4px solid #D97706;background:rgba(245,196,67,0.12);'
                    : 'border:1px solid rgba(11,41,69,0.22);border-left:4px solid #0B2945;background:rgba(11,41,69,0.03);';
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 14px;border-radius:10px;${cardStyle}">
                      <div style="min-width:190px;flex:1 1 200px;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          <span class="pill ${isUnd ? 'pill-warn' : 'pill-navy'}" style="font-size:10px;">${isUnd ? '📩 Undangan Rapat' : '📄 Surat Tugas'}</span>
                          <strong style="font-size:13px;color:var(--navy);">${esc(a.no_surat || a.no_agenda)}</strong>
                          ${!isUnd ? `<span class="pill ${isMain ? 'pill-navy' : 'pill-muted'}" style="font-size:10px;">${isMain ? '★ PIC Utama' : 'PIC Pendukung'}</span>` : ''}
                        </div>
                        <div style="font-size:13px;font-weight:700;margin-top:3px;">${esc(a.perihal || '-')}</div>
                        <small style="color:var(--text-muted);">📅 ${esc(a.tgl_terbit || a.tanggal || '-')}</small>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0;">
                        <button type="button" class="btn btn-navy btn-xs" onclick="if(window.Views && Views.openSuratTugasPreview) Views.openSuratTugasPreview('${esc(stKey)}')">👁️ Lihat Surat</button>
                        <button type="button" class="btn btn-gold btn-xs" onclick="if(window.Views && Views.printSuratTugasA4) Views.printSuratTugasA4('${esc(stKey)}')">🖨️ Unduh PDF</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : '';
          return `
            ${mySuratTugasHtml}
            <div class="card mb-24" style="border:1px solid ${needCount ? 'rgba(217,119,6,0.45)' : 'var(--border-light)'};">
              <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
                <div>
                  <span class="pill ${needCount ? 'pill-warn' : 'pill-navy'}">${needCount ? 'PERLU TINDAKAN (' + needCount + ' REVISI)' : 'FOKUS PROJECT SAYA'}</span>
                  <h2 style="margin:6px 0 2px;font-size:17px;">My Project &amp; Kolaborasi</h2>
                  <small style="color:var(--text-secondary);">Hanya menampilkan tugas aktif milik Anda pribadi sebagai PIC maupun anggota kolaborasi.</small>
                </div>
              </div>
              <div class="grid grid-2" style="gap:14px;align-items:start;">
                <div style="border:1px solid var(--border-light);border-radius:12px;padding:12px;background:var(--bg-subtle);display:flex;flex-direction:column;gap:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid var(--border-light);">
                    <strong style="font-size:13.5px;color:var(--navy);">🎯 My Project (${myProjects.length})</strong>
                    <small style="color:var(--text-muted);">${myProjects.length > 4 ? 'Scroll untuk lainnya ↕' : 'Sebagai PIC'}</small>
                  </div>
                  <div data-lenis-prevent style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto;padding-right:2px;">
                    ${myProjects.length ? myProjects.map(c => renderProjCard(c, false)).join('') : `
                      <div style="text-align:center;padding:18px 10px;color:var(--text-muted);font-size:12.5px;">
                        <div style="margin-bottom:8px;">Belum ada My Project aktif. Segera ambil ide di Bank Ideas atau buat konten baru!</div>
                        <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
                          <button type="button" class="btn btn-gold btn-xs" onclick="Views.openContentModal('')">+ Tulis Konten</button>
                          <button type="button" class="btn btn-outline btn-xs" onclick="App.go('media-ideas')">💡 Bank Ideas</button>
                        </div>
                      </div>
                    `}
                  </div>
                </div>
                <div style="border:1px solid var(--border-light);border-radius:12px;padding:12px;background:var(--bg-subtle);display:flex;flex-direction:column;gap:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid var(--border-light);">
                    <strong style="font-size:13.5px;color:var(--navy);">🤝 Project Kolaborasi (${collabProjects.length})</strong>
                    <small style="color:var(--text-muted);">${collabProjects.length > 4 ? 'Scroll untuk lainnya ↕' : 'Diajak Collab'}</small>
                  </div>
                  <div data-lenis-prevent style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto;padding-right:2px;">
                    ${collabProjects.length ? collabProjects.map(c => renderProjCard(c, true)).join('') : `
                      <div style="text-align:center;padding:18px 10px;color:var(--text-muted);font-size:12.5px;">Belum ada project kolaborasi aktif saat ini.</div>
                    `}
                  </div>
                </div>
              </div>
            </div>
          `;
        })()}

        <!-- Performance & Top Content -->
        <div class="card mb-24">
          <div class="sec-head">
            <div><h2 class="sec-title">Performance Konten Tayang</h2><small style="color:var(--text-muted);">Ringkasan metrik konten bulan ini</small></div>
            <a href="#/analytics" class="btn btn-outline btn-xs">Buka Analytics Lengkap</a>
          </div>
          <div class="grid grid-4 mb-16">
            <div class="pv-stat"><span class="stat-label">Total Reach / View</span><div class="stat-val tabular" style="font-size:22px;">${fmtNum(totReach)}</div></div>
            <div class="pv-stat"><span class="stat-label">Total Engagement</span><div class="stat-val tabular" style="font-size:22px;">${fmtNum(totEng)}</div></div>
            <div class="pv-stat"><span class="stat-label">Rata-rata ER</span><div class="stat-val tabular" style="font-size:22px;color:var(--ok-text);">${avgEr}%</div></div>
            <div class="pv-stat"><span class="stat-label">Konten Tayang</span><div class="stat-val tabular" style="font-size:22px;">${pubMonth.length}</div></div>
          </div>
          <div class="grid grid-2">
            <div style="padding:14px;background:var(--bg-subtle);border-radius:10px;">
              <strong style="font-size:13.5px;display:block;margin-bottom:10px;">Konten Terbaik (ER Tertinggi)</strong>
              ${topContents.map((c, idx) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:12.5px;cursor:pointer;" onclick="Views.openContentModal('${esc(c.id)}')">
                  <div style="min-width:0;flex:1;padding-right:8px;">
                    <strong>#${idx + 1} ${esc(c.title)}</strong>
                    <small style="display:block;color:var(--text-muted);">${esc(c.platform)} • Reach ${fmtNum(c.reach)}</small>
                  </div>
                  <span class="pill pill-ok tabular">${erOf(c).toFixed(2)}% ER</span>
                </div>
              `).join('') || '<small style="color:var(--text-muted);">Belum ada data metrik.</small>'}
            </div>
            <div style="padding:14px;background:var(--bg-subtle);border-radius:10px;">
              <strong style="font-size:13.5px;display:block;margin-bottom:10px;">Engagement per Platform</strong>
              ${Object.keys(platMap).map(p => {
                const maxEng = Math.max(1, ...Object.values(platMap).map(x => x.eng));
                const pct = Math.round((platMap[p].eng / maxEng) * 100);
                return `
                  <div style="margin-bottom:10px;">
                    <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                      <strong>${esc(p)} (${platMap[p].cnt})</strong>
                      <span class="tabular">${fmtNum(platMap[p].eng)} eng</span>
                    </div>
                    <div class="pv-prog-bar"><i style="width:${pct}%;"></i></div>
                  </div>
                `;
              }).join('') || '<small style="color:var(--text-muted);">Belum ada data platform.</small>'}
            </div>
          </div>
        </div>

        <!-- Idea Siap Pakai & Resource Favorit -->
        <div class="grid grid-2 mb-24">
          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Idea Siap Pakai (${readyIdeas.length})</h2>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-outline btn-xs" onclick="Views.openRandomIdeaModal()">Acak Idea</button>
                <a href="#/media-ideas" class="btn btn-outline btn-xs">Lihat Semua</a>
              </div>
            </div>
            ${readyIdeas.map(i => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-light);gap:8px;">
                <div style="min-width:0;flex:1;">
                  <strong style="font-size:13px;display:block;">${esc(i.title)}</strong>
                  <small style="color:var(--text-muted);display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:2px;">${accountBadgeHtml(i.brand)} <span>• ${esc(i.platform)} • ${esc(i.format)}</span></small>
                </div>
                <button type="button" class="btn btn-gold btn-xs" onclick="Views.convertIdeaToContent('${esc(i.id)}')">Pakai</button>
              </div>
            `).join('') || '<small style="color:var(--text-muted);">Belum ada ide tersimpan.</small>'}
          </div>

          <div class="card">
            <div class="sec-head">
              <h2 class="sec-title">Resource Favorit (${favRes.length})</h2>
              <a href="#/dam" class="btn btn-outline btn-xs">Buka Resources</a>
            </div>
            ${favRes.map(r => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-light);gap:8px;cursor:pointer;" onclick="Views.openResourceModal('${esc(r.id)}')">
                <div style="min-width:0;flex:1;">
                  <strong style="font-size:13px;display:block;">★ ${esc(r.title)}</strong>
                  <small style="color:var(--text-muted);">${esc(r.type)} • ${esc(r.resourceType)}</small>
                </div>
                ${icon('arrow-right')}
              </div>
            `).join('') || '<small style="color:var(--text-muted);">Tandai resource sebagai favorit agar tampil di sini.</small>'}
          </div>
        </div>

        <!-- Jadwal 7 Hari & Progress Campaign -->
        <div class="grid grid-2">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Jadwal 7 Hari ke Depan (${upcoming.length})</h2><a href="#/media-kalender" class="btn btn-outline btn-xs">Semua</a></div>
            ${upcoming.map(c => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-light);gap:8px;cursor:pointer;" onclick="Views.openContentModal('${esc(c.id)}')">
                <div>
                  <strong style="font-size:13px;display:block;">${esc(c.title)}</strong>
                  <small style="color:var(--text-muted);display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:2px;"><span>${esc(c.date)} ${esc(c.time)} • ${esc(c.platform)}</span> ${accountBadgeHtml(c.account)}</small>
                </div>
                ${statusBadgeHtml(c.status)}
              </div>
            `).join('') || '<small style="color:var(--text-muted);">Tidak ada jadwal konten dalam 7 hari ke depan.</small>'}
          </div>

          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Progress Campaign</h2><a href="#/media-campaign" class="btn btn-outline btn-xs">Lihat Semua</a></div>
            ${(d.campaigns || []).slice(0, 4).map(cmp => {
              const pub = contents.filter(c => c.campaignId === cmp.id && c.status === 'published').length;
              const tot = contents.filter(c => c.campaignId === cmp.id).length;
              const pct = Math.min(100, Math.round((pub / Math.max(1, cmp.target)) * 100));
              return `
                <div style="margin-bottom:12px;">
                  <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
                    <strong><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(cmp.color)};margin-right:6px;"></span>${esc(cmp.name)}</strong>
                    <span class="tabular">${pub}/${cmp.target} tayang (${tot} total)</span>
                  </div>
                  <div class="pv-prog-bar"><i style="width:${pct}%;background:${esc(cmp.color)};"></i></div>
                </div>
              `;
            }).join('') || '<small style="color:var(--text-muted);">Belum ada campaign aktif.</small>'}
          </div>
        </div>
      </div>
    `;
  };

  // ==========================================================================
  // 2. KALENDER KONTEN (Bulanan Drag & Drop, Tray, Filter, Daftar & Export)
  // ==========================================================================
  let _calY = new Date().getFullYear();
  let _calM = new Date().getMonth();
  let _calView = 'calendar';
  let _calF = { q: '', acc: '', st: '', plat: '', camp: '', pil: '' };

  function calFiltered() {
    return (md().contents || []).filter(c => {
      if (_calF.q && !((c.title || '') + ' ' + (c.caption || '') + ' ' + (c.pic || '')).toLowerCase().includes(_calF.q.toLowerCase())) return false;
      if (_calF.acc && c.account !== _calF.acc) return false;
      if (_calF.st && c.status !== _calF.st) return false;
      if (_calF.plat && c.platform !== _calF.plat) return false;
      if (_calF.camp && c.campaignId !== _calF.camp) return false;
      if (_calF.pil && c.pillar !== _calF.pil) return false;
      return true;
    });
  }

  function renderCalBodyHtml() {
    const visible = calFiltered();
    const unscheduled = visible.filter(c => !c.date);
    const today = todayIso();
    const firstDay = new Date(_calY, _calM, 1);
    const monthLabel = firstDay.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const startOffset = (firstDay.getDay() + 6) % 7; // Senin = 0
    const startCell = new Date(_calY, _calM, 1 - startOffset);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const dt = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
      const iso = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
      const items = visible.filter(c => c.date === iso);
      cells.push({ dt, iso, inMonth: dt.getMonth() === _calM, isToday: iso === today, items });
    }
    return `
      <!-- Tray Belum Dijadwalkan -->
      <div class="pv-tray" ondragover="event.preventDefault();this.classList.add('is-drop')" ondragleave="this.classList.remove('is-drop')" ondrop="Views.dropContentOnDate(event, '')">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:13px;">Belum Dijadwalkan (${unscheduled.length})</strong>
          <small style="color:var(--text-muted);">Tarik ke tanggal di bawah atau klik untuk mengatur jadwal</small>
        </div>
        <div class="pv-tray-items">
          ${unscheduled.map(c => `
            <div class="pv-chip" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${esc(c.id)}')" onclick="Views.openContentModal('${esc(c.id)}')" style="border-left-color:${esc(campColor(c.campaignId))};">
              <span class="pv-chip-title">${esc(c.title)}</span>
              <span class="pv-chip-meta"><span>${esc(c.platform)} • ${esc(c.type)}</span><span>${esc(STATUS_LABELS[c.status] || 'Draft')}</span></span>
            </div>
          `).join('') || '<small style="color:var(--text-muted);">Semua konten yang sesuai filter sudah terjadwal.</small>'}
        </div>
      </div>

      ${_calView === 'calendar' ? `
        <div class="card" id="pvCalCard" data-swipe-prev="Views.shiftCalMonth(-1)" data-swipe-next="Views.shiftCalMonth(1)" data-swipe-prev-peek="Views._peekCalMonth(-1)" data-swipe-next-peek="Views._peekCalMonth(1)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.shiftCalMonth(-1)">◀</button>
              <strong style="font-size:17px;min-width:160px;text-align:center;text-transform:capitalize;">${esc(monthLabel)}</strong>
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.shiftCalMonth(1)">▶</button>
              <button type="button" class="btn btn-navy btn-xs" onclick="Views.goCalToday()">Hari Ini</button>
            </div>
            <small style="color:var(--text-muted);">Total tampil: <strong>${visible.length}</strong> konten</small>
          </div>

          <div class="pv-cal-grid pv-cal-desktop">
            ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(h => `<div class="pv-cal-dow">${h}</div>`).join('')}
            ${cells.map(cell => `
              <div class="pv-cal-cell ${cell.inMonth ? '' : 'is-out'} ${cell.isToday ? 'is-today' : ''}"
                   ondragover="event.preventDefault();this.classList.add('is-drop')"
                   ondragleave="this.classList.remove('is-drop')"
                   ondrop="Views.dropContentOnDate(event, '${cell.iso}')">
                <div class="pv-cal-day">
                  <span>${cell.dt.getDate()}</span>
                  <button type="button" class="pv-cal-add" title="Tambah konten pada ${cell.iso}" onclick="Views.openContentModal('', '${cell.iso}')">+</button>
                </div>
                ${(() => {
                  const isAdminDarurat = Store.role === 'Super Admin' || Store.role === 'Kepala Unit';
                  const holidays = isAdminDarurat ? getNationalHolidaysForDate(cell.iso) : [];
                  return holidays.map(h => {
                    const alreadyHas = cell.items.some(ci => String(ci.title || '').toLowerCase().includes(h.toLowerCase().split(' ').slice(0, 2).join(' ')));
                    return `<div onclick="event.stopPropagation();Views.openHolidayRecommendModal('${esc(cell.iso)}','${esc(h.replace(/'/g, "\\'"))}')" title="Klik untuk rekomendasikan hari besar ini ke kalender Koordinator" style="margin-bottom:4px;padding:4px 7px;border-radius:7px;border:1px dashed ${alreadyHas ? '#15803D' : '#D97706'};background:${alreadyHas ? 'rgba(21,128,61,0.08)' : 'rgba(245,158,11,0.12)'};color:${alreadyHas ? '#15803D' : '#B45309'};font-size:10.5px;font-weight:700;cursor:pointer;line-height:1.25;">${alreadyHas ? '✓' : '📅'} ${esc(h)}</div>`;
                  }).join('');
                })()}
                ${cell.items.map(c => {
                  const isRec = String(c.brief || '').indexOf('[REKOMENDASI ADMIN]') > -1;
                  const picNorm = normalizeMediaName(c.pic || '');
                  const hasPic = Boolean(picNorm && !/^belum\s*(ditugaskan|diisi|ada)|^-$/i.test(picNorm));
                  const picShort = hasPic ? picNorm.split(/\s+/)[0] : '';
                  const picBadge = hasPic
                    ? `<span title="PIC: ${esc(picNorm)}" style="display:inline-block;font-size:9.5px;font-weight:700;color:#047857;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.28);padding:1px 5px;border-radius:4px;margin-top:3px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">👤 ${esc(picShort)}</span>`
                    : `<span title="Belum ada PIC ditugaskan" style="display:inline-block;font-size:9.5px;font-weight:700;color:#B45309;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.32);padding:1px 5px;border-radius:4px;margin-top:3px;">⚠ Belum PIC</span>`;
                  return `
                  <div class="pv-chip" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${esc(c.id)}')" onclick="Views.openContentModal('${esc(c.id)}')" style="border-left-color:${esc(campColor(c.campaignId))};">
                    ${isRec ? `<span style="display:inline-block;font-size:9.5px;font-weight:800;color:#B45309;background:rgba(245,158,11,0.16);padding:1px 5px;border-radius:4px;margin-bottom:2px;">⭐ Rekomendasi Admin</span>` : ''}
                    <span class="pv-chip-title">${esc(c.title)}</span>
                    <span class="pv-chip-meta"><span>${esc(c.time || '')} ${esc(c.platform)}</span><span>${esc(STATUS_LABELS[c.status] || '')}</span></span>
                    ${picBadge}
                  </div>
                `; }).join('')}
              </div>
            `).join('')}
          </div>

          <!-- Mobile Agenda -->
          <div class="pv-cal-mobile">
            ${cells.filter(c => {
              const isAdminDarurat = Store.role === 'Super Admin' || Store.role === 'Kepala Unit';
              return c.inMonth && (c.items.length || (isAdminDarurat && getNationalHolidaysForDate(c.iso).length));
            }).map(cell => {
              const isAdminDarurat = Store.role === 'Super Admin' || Store.role === 'Kepala Unit';
              const holidays = isAdminDarurat ? getNationalHolidaysForDate(cell.iso) : [];
              return `
              <div style="padding:10px;border:1px solid var(--border-light);border-radius:8px;">
                <strong style="font-size:13px;display:block;margin-bottom:6px;">${cell.iso}</strong>
                ${holidays.map(h => `
                  <div onclick="Views.openHolidayRecommendModal('${esc(cell.iso)}','${esc(h.replace(/'/g, "\\'"))}')" style="margin-bottom:6px;padding:6px 9px;border-radius:8px;border:1px dashed #D97706;background:rgba(245,158,11,0.12);color:#B45309;font-size:11.5px;font-weight:700;cursor:pointer;">📅 ${esc(h)} • Klik untuk rekomendasikan ke Koor</div>
                `).join('')}
                ${cell.items.map(c => {
                  const picNormM = normalizeMediaName(c.pic || '');
                  const hasPicM = Boolean(picNormM && !/^belum\s*(ditugaskan|diisi|ada)|^-$/i.test(picNormM));
                  const picBadgeM = hasPicM
                    ? `<span style="display:inline-block;font-size:9.5px;font-weight:700;color:#047857;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.28);padding:1px 6px;border-radius:4px;margin-top:3px;">👤 ${esc(picNormM)}</span>`
                    : `<span style="display:inline-block;font-size:9.5px;font-weight:700;color:#B45309;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.32);padding:1px 6px;border-radius:4px;margin-top:3px;">⚠ Belum PIC</span>`;
                  return `
                  <div class="pv-chip" style="margin-bottom:4px;border-left-color:${esc(campColor(c.campaignId))};" onclick="Views.openContentModal('${esc(c.id)}')">
                    ${String(c.brief || '').indexOf('[REKOMENDASI ADMIN]') > -1 ? `<span style="display:inline-block;font-size:9.5px;font-weight:800;color:#B45309;background:rgba(245,158,11,0.16);padding:1px 5px;border-radius:4px;margin-bottom:2px;">⭐ Rekomendasi Admin</span>` : ''}
                    <span class="pv-chip-title">${esc(c.title)}</span>
                    <span class="pv-chip-meta"><span>${esc(c.platform)} • ${esc(c.time)}</span><span>${esc(STATUS_LABELS[c.status] || '')}</span></span>
                    ${picBadgeM}
                  </div>
                `; }).join('')}
              </div>
            `; }).join('') || '<div style="text-align:center;padding:20px;color:var(--text-muted);">Belum ada jadwal di bulan ini.</div>'}
          </div>
        </div>
      ` : `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Tanggal</th><th>Judul Konten</th><th>Akun &amp; Platform</th><th>Pillar</th><th>Status</th><th>PIC</th><th>Reach / ER</th></tr></thead>
            <tbody>
              ${visible.map(c => `
                <tr style="cursor:pointer;" onclick="Views.openContentModal('${esc(c.id)}')">
                  <td class="tabular">${esc(c.date || 'Belum diatur')}<small style="display:block;color:var(--text-muted);">${esc(c.time || '')}</small></td>
                  <td><strong>${esc(c.title)}</strong><small style="display:block;color:var(--text-muted);">${esc(campName(c.campaignId))}</small></td>
                  <td>${accountBadgeHtml(c.account)}<small style="display:block;color:var(--text-muted);margin-top:3px;">${esc(c.platform)} • ${esc(c.type)}</small></td>
                  <td><small>${esc(c.pillar || '-')}</small></td>
                  <td>${statusBadgeHtml(c.status)}${c.status === 'published' ? `<div style="margin-top:4px;">${renderPublishCheckButtons(c, '')}</div>` : ''}</td>
                  <td>${esc(normalizeMediaName(c.pic) || '-')}</td>
                  <td class="tabular">${fmtNum(c.reach)} <small style="color:var(--ok-text);">(${erOf(c).toFixed(2)}%)</small></td>
                </tr>
              `).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Tidak ada konten yang cocok.</td></tr>'}
            </tbody>
          </table>
        </div>
      `}
    `;
  }

  window.Views['media-kalender'] = function () {
    uppercaseExistingContentsIfNeeded();
    const d = md();
    const s = mSet();
    const visible = calFiltered();

    return `
      <div class="container">
        ${mediaSubNav('media-kalender')}

        <div class="page-header">
          <div>
            <div class="page-eyebrow">PERENCANAAN EDITORIAL</div>
            <h1 class="page-title">Kalender Konten</h1>
            <p class="page-sub">Tarik kartu konten ke tanggal lain untuk menjadwalkan ulang. Klik kartu untuk membuka detail, brief, metrik &amp; catatan tim.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openCalExportModal()">${icon('download')} Export Tabel</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openContentModal()">${icon('plus')} Tambah Konten</button>
          </div>
        </div>

        <!-- Toolbar Filter -->
        <div class="pv-toolbar">
          <input type="search" class="input pv-search" placeholder="Cari judul, caption, PIC..." value="${esc(_calF.q)}" oninput="Views.setCalFilter('q', this.value)" />
          <select class="select" onchange="Views.setCalFilter('acc', this.value)">
            <option value="">Semua akun</option>
            ${s.accounts.map(a => `<option value="${esc(a)}" ${_calF.acc === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
          </select>
          <select class="select" onchange="Views.setCalFilter('st', this.value)">
            <option value="">Semua status</option>
            ${STATUS_LIST.map(st => `<option value="${st}" ${_calF.st === st ? 'selected' : ''}>${STATUS_LABELS[st]}</option>`).join('')}
          </select>
          <select class="select" onchange="Views.setCalFilter('plat', this.value)">
            <option value="">Semua platform</option>
            ${s.platforms.map(p => `<option value="${esc(p)}" ${_calF.plat === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
          <select class="select" onchange="Views.setCalFilter('camp', this.value)">
            <option value="">Semua campaign</option>
            ${(d.campaigns || []).map(c => `<option value="${esc(c.id)}" ${_calF.camp === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select class="select" onchange="Views.setCalFilter('pil', this.value)">
            <option value="">Semua pillar</option>
            ${s.pillars.map(p => `<option value="${esc(p)}" ${_calF.pil === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.resetCalFilter()">Reset</button>
          <div class="tab-bar" style="margin-left:auto;">
            <button type="button" class="tab-btn ${_calView === 'calendar' ? 'active' : ''}" onclick="Views.setCalView('calendar')">Kalender</button>
            <button type="button" id="calDaftarTabBtn" class="tab-btn ${_calView === 'list' ? 'active' : ''}" onclick="Views.setCalView('list')">Daftar (${visible.length})</button>
          </div>
        </div>

        <div id="calBodyContainer">${renderCalBodyHtml()}</div>
      </div>
    `;
  };

  window.Views.setCalFilter = function (k, v) {
    _calF[k] = v;
    const bodyEl = document.getElementById('calBodyContainer');
    if (bodyEl) {
      bodyEl.innerHTML = renderCalBodyHtml();
      const tabBtn = document.getElementById('calDaftarTabBtn');
      if (tabBtn) tabBtn.textContent = 'Daftar (' + calFiltered().length + ')';
      return;
    }
    App.rerenderActive();
  };
  window.Views.resetCalFilter = function () { _calF = { q: '', acc: '', st: '', plat: '', camp: '', pil: '' }; App.rerenderActive(); };
  window.Views.setCalView = function (v) { _calView = v; App.rerenderActive(); };
  window.Views.shiftCalMonth = function (d) { _calM += d; if (_calM < 0) { _calM = 11; _calY--; } if (_calM > 11) { _calM = 0; _calY++; } App.rerenderActive(); };
  window.Views._peekCalMonth = function (d) {
    const oldY = _calY, oldM = _calM;
    _calM += d;
    if (_calM < 0) { _calM = 11; _calY--; }
    if (_calM > 11) { _calM = 0; _calY++; }
    let inner = '';
    try {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderCalBodyHtml();
      const card = tmp.querySelector('#pvCalCard');
      inner = card ? card.innerHTML : '';
    } finally {
      _calY = oldY;
      _calM = oldM;
    }
    return inner;
  };
  window.Views._peekDeadlinePage = function (p) {
    const today = todayIso();
    const todayMs = new Date(today + 'T00:00:00').getTime();
    const deadlineList = (md().contents || [])
      .filter(c => c.deadline && c.status !== 'published')
      .slice()
      .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));
    const perPage = 4;
    const totalDlPages = Math.max(1, Math.ceil(deadlineList.length / perPage));
    const curDlPage = Math.min(totalDlPages, Math.max(1, Number(p || 1)));
    const pageItems = deadlineList.slice((curDlPage - 1) * perPage, curDlPage * perPage);
    return `
      <div class="sec-head" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h2 class="sec-title">Total Deadline (${deadlineList.length}) &amp; Urutan Terdekat</h2>
          <small style="color:var(--text-muted);">Diurutkan otomatis dari deadline paling dekat • Menampilkan 4 teratas per slide.</small>
        </div>
        <span class="pill ${deadlineList.length ? 'pill-warn' : 'pill-ok'}">Slide ${curDlPage} / ${totalDlPages}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${pageItems.map(c => {
          const diffDays = Math.round((new Date(c.deadline + 'T00:00:00').getTime() - todayMs) / 86400000);
          const dlBadge = diffDays < 0 ? `<span class="pill pill-err">Lewat ${Math.abs(diffDays)} hari</span>` : (diffDays === 0 ? `<span class="pill pill-warn">Hari ini</span>` : `<span class="pill pill-info">H-${diffDays}</span>`);
          const ch = getChannelStyle(c.account, c.platform);
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-subtle);border-left:4px solid ${ch.fg};border-radius:10px;flex-wrap:wrap;"><div style="min-width:0;flex:1;"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;"><strong style="font-size:13.5px;">${esc(c.title)}</strong>${accountBadgeHtml(c.account, c.platform)}</div><small style="color:var(--text-muted);">PIC: ${esc(normalizeMediaName(c.pic) || 'Belum ditugaskan')} • ${esc(c.platform)}</small></div><div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span class="tabular" style="font-size:12.5px;font-weight:700;">${esc(c.deadline)}</span>${dlBadge}</div></div>`;
        }).join('')}
      </div>`;
  };
  window.Views.goCalToday = function () { const n = new Date(); _calY = n.getFullYear(); _calM = n.getMonth(); App.rerenderActive(); };

  window.Views.dropContentOnDate = function (e, targetDate) {
    e.preventDefault();
    document.querySelectorAll('.is-drop').forEach(el => el.classList.remove('is-drop'));
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    let moved = null;
    Store.mutate(function (s) {
      const c = (s.mediaData.contents || []).find(x => x.id === id);
      if (c) {
        c.date = targetDate;
        if (targetDate && !c.date) c.date = targetDate;
        if (!targetDate) c.time = '';
        moved = c;
      }
    });
    if (moved) {
      App.rerenderActive();
      App.toast(targetDate ? `Konten dijadwalkan ke ${targetDate}` : 'Konten dipindahkan ke tray belum dijadwalkan', 'ok');
      API.call('media.moveContent', { id: moved.id, date: moved.date, time: moved.time, status: moved.status }).catch(function () {});
    }
  };

  // ==========================================================================
  // 3. CONTENT TOOLKIT (Publivia-Style Strategy, AI Context & Kamus Konten)
  // ==========================================================================
  let _tkAcc = '';
  let _tkTool = ''; // '' = overview, atau 'niche'|'audience'|'voice'|'planner'|'ideation'|'brief'|'caption'|'hooks'|'cta'|'eval'|'kamus'
  let _tkPlanPreview = [];
  let _tkAiOut = {};
  let _tkAiBusy = false;
  let _tkKamusCat = 'Semua';
  let _tkKamusQ = '';

  const KAMUS_KONTEN = [
    { cat: 'Dasar', term: 'Niche', def: 'Bidang atau topik spesifik yang kamu garap, supaya akunmu dikenal untuk satu hal.' },
    { cat: 'Dasar', term: 'Audience', def: 'Kelompok orang yang ingin kamu jangkau dan layani lewat konten.' },
    { cat: 'Dasar', term: 'Persona', def: 'Gambaran satu orang fiktif yang mewakili audiens: usia, kebiasaan, masalah, dan keinginannya.' },
    { cat: 'Dasar', term: 'Pillar', def: 'Tema besar yang berulang di kontenmu, misalnya edukasi, cerita di balik layar, atau promosi.' },
    { cat: 'Dasar', term: 'Funnel', def: 'Tahapan perjalanan audiens dari kenal, percaya, sampai bertindak/mendaftar.' },
    { cat: 'Dasar', term: 'Brand voice', def: 'Gaya bahasa dan kepribadian yang konsisten dalam semua tulisan akun.' },
    { cat: 'Dasar', term: 'KPI', def: 'Angka utama yang dipakai untuk menilai apakah tujuan tercapai.' },
    { cat: 'Konten', term: 'Hook', def: 'Kalimat atau visual pembuka yang membuat orang berhenti menggulir.' },
    { cat: 'Konten', term: 'Tension', def: 'Bagian yang menahan rasa penasaran atau memperjelas masalah sebelum jawabannya.' },
    { cat: 'Konten', term: 'Payoff', def: 'Isi yang menjawab janji hook dan memberi nilai nyata.' },
    { cat: 'Konten', term: 'CTA', def: 'Ajakan bertindak, misalnya komentar, klik link, atau kirim pesan.' },
    { cat: 'Konten', term: 'CTV', def: 'Penutup yang menawarkan nilai agar orang mau bertindak, misalnya "simpan ini untuk nanti".' },
    { cat: 'Konten', term: 'HTPC', def: 'Rangka brief: Hook, Tension, Payoff, Call to Value.' },
    { cat: 'Konten', term: 'Caption', def: 'Teks yang menyertai unggahan.' },
    { cat: 'Konten', term: 'Hashtag', def: 'Kata kunci berawalan # yang membantu konten ditemukan.' },
    { cat: 'Konten', term: 'Thumbnail / cover', def: 'Gambar sampul yang terlihat sebelum konten dibuka.' },
    { cat: 'Konten', term: 'Carousel', def: 'Unggahan beberapa slide yang digeser.' },
    { cat: 'Konten', term: 'Reels / Shorts', def: 'Video pendek vertikal di Instagram, YouTube, dan sejenisnya.' },
    { cat: 'Konten', term: 'Talking head', def: 'Video yang menampilkan orang berbicara langsung ke kamera.' },
    { cat: 'Konten', term: 'B-roll', def: 'Rekaman pendukung yang menutupi atau memperkaya narasi utama.' },
    { cat: 'Performa', term: 'Reach', def: 'Jumlah akun unik yang melihat konten.' },
    { cat: 'Performa', term: 'View', def: 'Berapa kali konten ditonton atau dilihat. Satu orang bisa menyumbang lebih dari satu view.' },
    { cat: 'Performa', term: 'Impression', def: 'Berapa kali konten tampil di layar, termasuk tampilan berulang.' },
    { cat: 'Performa', term: 'Engagement', def: 'Interaksi pada konten: like, komentar, share, dan save.' },
    { cat: 'Performa', term: 'Engagement Rate (ER)', def: 'Interaksi dibagi Reach/View lalu dikali 100. Di aplikasi ini: (like + komentar + share + save) ÷ Reach/View.' },
    { cat: 'Performa', term: 'Save rate', def: 'Persentase penonton yang menyimpan konten. Tanda konten berguna.' },
    { cat: 'Performa', term: 'Share rate', def: 'Persentase penonton yang membagikan konten. Tanda konten layak disebarkan.' },
    { cat: 'Performa', term: 'Watch time / retention', def: 'Lama video ditonton dan berapa banyak penonton bertahan sampai akhir.' },
    { cat: 'Performa', term: 'CTR', def: 'Persentase orang yang mengklik setelah melihat. Click-through rate.' },
    { cat: 'Performa', term: 'Conversion', def: 'Orang yang melakukan tindakan akhir yang diharapkan, misalnya mendaftar atau menghubungi humas.' },
    { cat: 'Performa', term: 'Insight', def: 'Data statistik bawaan platform tentang performa dan audiens.' },
    { cat: 'Performa', term: 'A/B test', def: 'Menguji dua versi yang hanya beda satu hal untuk melihat mana lebih baik.' },
    { cat: 'Performa', term: 'Winning / Good / Optimasi / Stop', def: 'Penilaian di Evaluasi berdasarkan ER: pertahankan, jaga, perbaiki, atau hentikan.' },
    { cat: 'Penjualan', term: 'Lead', def: 'Calon pendaftar/mitra yang sudah menunjukkan minat, misalnya bertanya lewat DM.' },
    { cat: 'Penjualan', term: 'ICP', def: 'Profil audiens/calon mahasiswa ideal: tipe audiens yang paling cocok dan potensial.' },
    { cat: 'Penjualan', term: 'Social proof', def: 'Bukti dari orang lain bahwa kampus/program layak dipercaya, seperti testimoni & prestasi.' },
    { cat: 'Penjualan', term: 'FOMO', def: 'Rasa takut ketinggalan (misal kuota beasiswa terbatas) yang mendorong orang bertindak cepat.' },
    { cat: 'Penjualan', term: 'Link in bio', def: 'Tautan di profil yang menjadi tujuan ajakan di konten.' }
  ];

  function tkCtx(acc) {
    const d = md();
    const extra = (d && d.extra) || {};
    return {
      niche: (extra.niche && extra.niche[acc]) || null,
      audience: (extra.audience && extra.audience[acc]) || null,
      voice: (extra.voice && extra.voice[acc]) || { tones: [], address: '', words: '', avoid: '', emoji: 'few', length: 'medium', lang: 'id', cta: '' }
    };
  }

  function tkBuildContextText(acc) {
    const c = tkCtx(acc);
    const parts = ['Akun/Brand: ' + acc];
    if (c.niche) parts.push('Niche & Value: ' + (c.niche.niche || c.niche.summary || '') + (c.niche.bio ? ' | Bio: ' + c.niche.bio : ''));
    if (c.audience) parts.push('Audience Profile: ' + (c.audience.persona || c.audience.summary || '') + (c.audience.pain ? ' | Masalah: ' + c.audience.pain : ''));
    if (c.voice && (c.voice.tones?.length || c.voice.address || c.voice.words)) {
      parts.push('Brand Voice: Tone=' + (c.voice.tones || []).join(',') + ', Sapaan=' + (c.voice.address || '-') + ', Bahasa=' + (c.voice.lang || 'id') + ', Kata kunci=' + (c.voice.words || '-') + ', CTA=' + (c.voice.cta || '-'));
    }
    return parts.join('\n');
  }

  window.Views['media-toolkit'] = function () {
    const s = mSet() || {};
    const rawProfiles = Array.isArray(Store.data.mediaProfiles) ? Store.data.mediaProfiles : [];
    const accList = Array.from(new Set([].concat(Array.isArray(s.accounts) ? s.accounts : [], rawProfiles.map(p => p && p.handle).filter(Boolean))));
    if (!_tkAcc || accList.indexOf(_tkAcc) === -1) _tkAcc = accList[0] || '@simhumas_official';
    const d = md() || {};
    const ctx = tkCtx(_tkAcc);
    const contents = (Array.isArray(d.contents) ? d.contents : []).filter(c => c && (!c.account || c.account === _tkAcc));
    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthName = new Date().toLocaleDateString('id-ID', { month: 'long' });
    const monthCount = contents.filter(c => String(c.date || '').startsWith(thisMonth)).length;
    const nowMs = Date.now();
    const next7Count = contents.filter(c => {
      const t = new Date(c.date || '').getTime();
      return t >= nowMs - 86400000 && t <= nowMs + 7 * 86400000;
    }).length;
    const posted30Count = contents.filter(c => c.status === 'posted' || c.status === 'scheduled').length;

    const toolHeader = `
      <div class="page-header">
        <div>
          <div class="page-eyebrow">CONTENT TOOLKIT • TERINTEGRASI AI</div>
          <h1 class="page-title">Content Toolkit</h1>
          <p class="page-sub">Alat bantu menyusun strategi, rencana, dan evaluasi konten. Hasilnya tersimpan per akun dan dipakai AI sebagai konteks.</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <label style="font-size:12.5px;font-weight:700;color:var(--text-muted);">Akun / brand</label>
          <select class="select" style="width:auto;" onchange="Views.setToolkitAccount(this.value)">
            ${accList.map(a => `<option value="${esc(a)}" ${_tkAcc === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
          </select>
        </div>
      </div>
    `;

    if (!_tkTool) {
      const toolCard = (id, ico, title, desc, isRef) => `
        <div class="card" onclick="Views.openToolkitTool('${id}')" style="cursor:pointer;padding:18px;transition:transform .15s,border-color .15s;${isRef ? 'border-color:#F59E0B;' : ''}" onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='none'">
          <div style="width:34px;height:34px;border-radius:9px;background:var(--bg-subtle);color:var(--text-primary);display:inline-flex;align-items:center;justify-content:center;margin-bottom:10px;">${icon(ico)}</div>
          <strong style="display:block;font-size:15px;color:var(--navy);margin-bottom:4px;">${title}</strong>
          <small style="color:var(--text-muted);line-height:1.45;display:block;">${desc}</small>
        </div>
      `;

      return `
        <div class="container">
          ${mediaSubNav('media-toolkit')}
          ${toolHeader}

          <!-- Konteks AI per Akun -->
          <div style="margin-bottom:22px;">
            <strong style="font-size:15px;display:block;">Konteks AI untuk ${esc(_tkAcc)}</strong>
            <small style="color:var(--text-muted);display:block;margin-bottom:12px;">Hasil yang disimpan dipakai otomatis oleh alat Toolkit dan Perencana AI.</small>
            <div class="grid grid-2">
              <div class="card" style="padding:18px;">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                  ${icon('target')} <strong style="font-size:14.5px;">Niche &amp; Value Builder</strong>
                </div>
                <p style="font-size:13px;color:var(--text-muted);margin:0 0 14px;min-height:20px;">
                  ${ctx.niche ? esc(ctx.niche.niche || ctx.niche.summary || 'Tersimpan') : 'Belum ada untuk akun ini.'}
                </p>
                <button type="button" class="btn ${ctx.niche ? 'btn-outline' : 'btn-gold'} btn-sm" onclick="Views.openToolkitTool('niche')">
                  ${ctx.niche ? 'Edit Konteks' : 'Buat sekarang'}
                </button>
              </div>
              <div class="card" style="padding:18px;">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                  ${icon('users')} <strong style="font-size:14.5px;">Audience Profile</strong>
                </div>
                <p style="font-size:13px;color:var(--text-muted);margin:0 0 14px;min-height:20px;">
                  ${ctx.audience ? esc(ctx.audience.persona || ctx.audience.summary || 'Tersimpan') : 'Belum ada untuk akun ini.'}
                </p>
                <button type="button" class="btn ${ctx.audience ? 'btn-outline' : 'btn-gold'} btn-sm" onclick="Views.openToolkitTool('audience')">
                  ${ctx.audience ? 'Edit Konteks' : 'Buat sekarang'}
                </button>
              </div>
            </div>
          </div>

          <!-- Alur Kerja 4 Langkah -->
          <div style="margin-bottom:24px;">
            <strong style="font-size:15px;display:block;">Alur kerja</strong>
            <small style="color:var(--text-muted);display:block;margin-bottom:12px;">Terisi otomatis dari data yang sudah ada.</small>
            <div class="grid grid-4">
              <div class="card" style="padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);margin-bottom:6px;"><span class="pill pill-navy">1</span> Langkah 1</div>
                  <strong style="display:block;font-size:14.5px;">Fondasi</strong>
                  <small style="color:var(--text-muted);">Niche: ${ctx.niche ? 'siap' : 'belum'} • Audiens: ${ctx.audience ? 'siap' : 'belum'}</small>
                </div>
                <button type="button" class="btn btn-gold btn-sm btn-block" onclick="Views.openToolkitTool('niche')">Lengkapi</button>
              </div>
              <div class="card" style="padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);margin-bottom:6px;"><span class="pill pill-navy">2</span> Langkah 2</div>
                  <strong style="display:block;font-size:14.5px;">Rencana bulan ini</strong>
                  <small style="color:var(--text-muted);">${esc(monthName)}: ${monthCount ? monthCount + ' konten' : 'belum ada konten'}</small>
                </div>
                <button type="button" class="btn btn-gold btn-sm btn-block" onclick="Views.openToolkitTool('planner')">Buat rencana</button>
              </div>
              <div class="card" style="padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);margin-bottom:6px;"><span class="pill pill-navy">3</span> Langkah 3</div>
                  <strong style="display:block;font-size:14.5px;">Produksi</strong>
                  <small style="color:var(--text-muted);">${next7Count ? next7Count + ' konten 7 hari ke depan' : 'Belum ada konten 7 hari ke depan'}</small>
                </div>
                <button type="button" class="btn btn-outline btn-sm btn-block" onclick="Views.openToolkitTool('brief')">Buat brief</button>
              </div>
              <div class="card" style="padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);margin-bottom:6px;"><span class="pill pill-navy">4</span> Langkah 4</div>
                  <strong style="display:block;font-size:14.5px;">Evaluasi</strong>
                  <small style="color:var(--text-muted);">${posted30Count ? posted30Count + ' konten terjadwal/terposting' : 'Belum ada konten terposting'}</small>
                </div>
                <button type="button" class="btn btn-outline btn-sm btn-block" onclick="Views.openToolkitTool('eval')">Evaluasi konten</button>
              </div>
            </div>
          </div>

          <!-- Alat -->
          <strong style="font-size:15px;display:block;margin-bottom:12px;">Alat</strong>

          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:8px;">FONDASI</div>
          <div class="grid grid-3 mb-20">
            ${toolCard('niche', 'target', 'Niche & Value Builder', 'Temukan niche, core value, dan bio profil dari empat kuadran Ikigai dengan bantuan AI.')}
            ${toolCard('audience', 'users', 'Audience Profile', 'Petakan satu audiens ideal untuk akun ini menjadi persona yang siap dipakai AI.')}
            ${toolCard('voice', 'palette', 'Brand Voice', 'Atur gaya bahasa akun ini sekali, lalu dipakai otomatis oleh AI saat membuat caption.')}
          </div>

          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:8px;">PERENCANAAN</div>
          <div class="grid grid-3 mb-20">
            ${toolCard('planner', 'calendar', 'Rencana Bulanan', 'Buat draft konten beberapa hari sekaligus dengan AI, memakai niche dan audiens akun ini.')}
            ${toolCard('ideation', 'lightbulb', 'Bank Ide Konten', 'Dapatkan ide konten siap produksi dari satu tema lewat AI, lalu simpan ke Bank Ideas.')}
          </div>

          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:8px;">PRODUKSI</div>
          <div class="grid grid-3 mb-20">
            ${toolCard('brief', 'file-text', 'Content Brief (HTPC)', 'Susun brief Hook, Tension, Payoff, Call to Value dengan AI yang siap diproduksi kreator.')}
            ${toolCard('caption', 'pen-tool', 'Caption & Hashtag', 'Buat beberapa varian caption beserta hashtag lewat AI, mengikuti Brand Voice akun ini.')}
            ${toolCard('hooks', 'zap', 'Hook Bank', 'Buat pilihan hook (kalimat pembuka 3 detik pertama) dengan AI untuk topik konten kamu.')}
            ${toolCard('cta', 'megaphone', 'Bank CTA dan CTV', 'Buat kalimat penutup konten dengan AI. CTA meminta tindakan, CTV menawarkan nilai agar audiens mau bertindak.')}
          </div>

          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:8px;">EVALUASI</div>
          <div class="grid grid-3 mb-20">
            ${toolCard('eval', 'bar-chart', 'Evaluasi Konten', 'Analisis performa konten terposting dan dapatkan rekomendasi optimasi berbasis AI.')}
          </div>

          <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:8px;">REFERENSI</div>
          <div class="grid grid-3">
            ${toolCard('kamus', 'book-open', 'Kamus Konten', 'Arti istilah yang sering dipakai tim konten, dengan bahasa sederhana.', true)}
          </div>
        </div>
      `;
    }

    const backBtn = `<button type="button" class="btn btn-outline btn-sm mb-16" onclick="Views.openToolkitTool('')">← Kembali ke Toolkit</button>`;
    const aiOutBox = (key, extraBtn) => _tkAiOut[key] ? `
      <div class="card" style="margin-top:16px;background:var(--bg-subtle);border-color:var(--border);">
        <div class="sec-head">
          <strong style="color:var(--text-primary);">${icon('sparkles')} Hasil AI (${esc(_tkAcc)})</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.copyToolkitOut('${key}')">Salin</button>
            ${extraBtn || ''}
          </div>
        </div>
        <pre style="white-space:pre-wrap;font-family:inherit;font-size:13.5px;line-height:1.6;margin:0;color:var(--text-primary);">${esc(_tkAiOut[key])}</pre>
      </div>
    ` : '';

    let bodyHtml = '';
    if (_tkTool === 'niche') {
      const n = ctx.niche || {};
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Niche &amp; Value Builder — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Isi 4 kuadran Ikigai atau gunakan AI untuk merumuskan niche, core value, dan bio profil.</small>
          <form onsubmit="Views.saveToolkitNiche(event)">
            <div class="grid grid-2">
              <div class="form-group"><label class="form-label">1. Keahlian / Kekuatan Utama</label><input class="input" id="tkNicheSkill" value="${esc(n.skill || '')}" placeholder="Mis. Edukasi keislaman, riset mahasiswa, dakwah digital"/></div>
              <div class="form-group"><label class="form-label">2. Topik yang Paling Diminati</label><input class="input" id="tkNichePassion" value="${esc(n.passion || '')}" placeholder="Mis. Prestasi mahasiswa, beasiswa, kehidupan kampus"/></div>
              <div class="form-group"><label class="form-label">3. Kebutuhan Audiens / Calon Mahasiswa</label><input class="input" id="tkNicheNeed" value="${esc(n.need || '')}" placeholder="Mis. Info pendaftaran, prospek lulusan, tips kuliah"/></div>
              <div class="form-group"><label class="form-label">4. Nilai / Dampak Lembaga</label><input class="input" id="tkNicheImpact" value="${esc(n.impact || '')}" placeholder="Mis. Peningkatan pendaftar PMB & reputasi kampus"/></div>
            </div>
            <div class="form-group"><label class="form-label">Rumusan Niche &amp; Core Value (akan menjadi Konteks AI)</label><textarea class="textarea" id="tkNicheSummary" rows="3" placeholder="Klik Generate AI atau tulis rumusan niche akun ini...">${esc(n.niche || '')}</textarea></div>
            <div class="form-group"><label class="form-label">Bio Profil Rekomendasi</label><input class="input" id="tkNicheBio" value="${esc(n.bio || '')}" placeholder="Bio singkat 1-2 baris untuk profil sosmed"/></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-navy btn-sm" ${_tkAiBusy ? 'disabled' : ''} onclick="Views.generateToolkitNicheAI()">${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Rumuskan Niche & Bio dengan AI'}</button>
              <button type="submit" class="btn btn-gold btn-sm">${icon('check')} Simpan ke Konteks AI</button>
            </div>
          </form>
          ${aiOutBox('niche')}
        </div>
      `;
    } else if (_tkTool === 'audience') {
      const a = ctx.audience || {};
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Audience Profile — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Petakan audiens ideal agar AI memahami siapa yang diajak bicara.</small>
          <form onsubmit="Views.saveToolkitAudience(event)">
            <div class="grid grid-2">
              <div class="form-group"><label class="form-label">Segmen Audiens Utama</label><input class="input" id="tkAudSeg" value="${esc(a.segment || '')}" placeholder="Mis. Siswa SMA/MA kelas 12 & orang tua di Jawa Timur"/></div>
              <div class="form-group"><label class="form-label">Rentang Usia &amp; Latar</label><input class="input" id="tkAudAge" value="${esc(a.age || '')}" placeholder="Mis. 17–22 tahun, aktif Instagram & TikTok"/></div>
              <div class="form-group"><label class="form-label">Masalah / Kebingungan Utama</label><input class="input" id="tkAudPain" value="${esc(a.pain || '')}" placeholder="Mis. Bingung memilih prodi, biaya kuliah, info beasiswa"/></div>
              <div class="form-group"><label class="form-label">Harapan / Tujuan Audiens</label><input class="input" id="tkAudGoal" value="${esc(a.goal || '')}" placeholder="Mis. Kuliah berkualitas, lingkungan islami, karier jelas"/></div>
            </div>
            <div class="form-group"><label class="form-label">Ringkasan Persona Audiens (Konteks AI)</label><textarea class="textarea" id="tkAudPersona" rows="3" placeholder="Klik Buat Persona AI atau tulis ringkasan persona...">${esc(a.persona || '')}</textarea></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-navy btn-sm" ${_tkAiBusy ? 'disabled' : ''} onclick="Views.generateToolkitAudienceAI()">${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Buat Persona dengan AI'}</button>
              <button type="submit" class="btn btn-gold btn-sm">${icon('check')} Simpan ke Konteks AI</button>
            </div>
          </form>
          ${aiOutBox('audience')}
        </div>
      `;
    } else if (_tkTool === 'voice') {
      const voice = ctx.voice;
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Brand Voice — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Gaya bahasa resmi yang dipakai otomatis oleh AI saat membuat caption &amp; brief.</small>
          <form onsubmit="Views.saveToolkitVoice(event)">
            <div class="form-group">
              <label class="form-label">Nada / Tone (pilih maks. 3)</label>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${VOICE_TONES.map(t => `
                  <label style="display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border:1px solid var(--border);border-radius:999px;font-size:12px;cursor:pointer;">
                    <input type="checkbox" name="tkTone" value="${t}" ${(voice.tones || []).indexOf(t) > -1 ? 'checked' : ''} /> ${t}
                  </label>
                `).join('')}
              </div>
            </div>
            <div class="grid grid-2">
              <div class="form-group"><label class="form-label">Sapaan Audiens</label><input class="input" id="tkVoiceAddr" value="${esc(voice.address || '')}" placeholder="Mis. Sobat Kampus"/></div>
              <div class="form-group"><label class="form-label">Bahasa</label><select class="select" id="tkVoiceLang"><option value="id" ${voice.lang === 'id' ? 'selected' : ''}>Bahasa Indonesia</option><option value="mix" ${voice.lang === 'mix' ? 'selected' : ''}>Campur (ID + EN)</option><option value="en" ${voice.lang === 'en' ? 'selected' : ''}>English</option></select></div>
              <div class="form-group"><label class="form-label">Panjang Caption</label><select class="select" id="tkVoiceLen"><option value="short" ${voice.length === 'short' ? 'selected' : ''}>Pendek (1-3 kalimat)</option><option value="medium" ${voice.length === 'medium' ? 'selected' : ''}>Sedang (3-6 kalimat)</option><option value="long" ${voice.length === 'long' ? 'selected' : ''}>Panjang / Bercerita</option></select></div>
              <div class="form-group"><label class="form-label">Pemakaian Emoji</label><select class="select" id="tkVoiceEmoji"><option value="none" ${voice.emoji === 'none' ? 'selected' : ''}>Tanpa Emoji</option><option value="few" ${voice.emoji === 'few' ? 'selected' : ''}>Secukupnya (1-3)</option><option value="many" ${voice.emoji === 'many' ? 'selected' : ''}>Ekspresif</option></select></div>
            </div>
            <div class="form-group"><label class="form-label">Kata / Nilai yang Sering Dipakai</label><input class="input" id="tkVoiceWords" value="${esc(voice.words || '')}" placeholder="Mis. unggul, kolaborasi, berdampak"/></div>
            <div class="form-group"><label class="form-label">Kata yang Dihindari</label><input class="input" id="tkVoiceAvoid" value="${esc(voice.avoid || '')}" placeholder="Mis. bahasa terlalu kaku"/></div>
            <div class="form-group"><label class="form-label">Gaya CTA Penutup</label><input class="input" id="tkVoiceCta" value="${esc(voice.cta || '')}" placeholder="Mis. Simpan & bagikan ke temanmu!"/></div>
            <button type="submit" class="btn btn-gold btn-sm">${icon('check')} Simpan Brand Voice</button>
          </form>
        </div>
      `;
    } else if (_tkTool === 'planner') {
      const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Rencana Konten Bulanan (AI) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">AI menyusun draf rencana konten berdasarkan Niche &amp; Audience akun ini, siap masuk ke Kalender.</small>
          <form onsubmit="Views.generateMonthlyPlan(event)">
            <div class="grid grid-3">
              <div class="form-group"><label class="form-label">Mulai Tanggal</label><input type="date" class="input" id="plStart" value="${besok}" required/></div>
              <div class="form-group"><label class="form-label">Jumlah Hari</label><select class="select" id="plDays"><option value="3">3 hari</option><option value="5">5 hari</option><option value="7" selected>7 hari</option><option value="14">14 hari</option></select></div>
              <div class="form-group"><label class="form-label">Platform Utama</label><select class="select" id="plPlat">${s.platforms.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}</select></div>
            </div>
            <div class="form-group"><label class="form-label">Tujuan / Tema Kampanye *</label><input class="input" id="plGoal" required placeholder="Mis. Promosi PMB Gelombang 1 & Beasiswa Prestasi"/></div>
            <div class="form-group"><label class="form-label">Catatan Detail (Promo, Tanggal Penting, Gaya Visual)</label><textarea class="textarea" id="plNotes" rows="3" placeholder="Tuliskan detail materi agar AI menghasilkan brief yang tepat..."></textarea></div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'AI Menyusun Rencana...' : 'Buat Pratinjau Rencana dengan AI'}</button>
          </form>
          ${_tkPlanPreview.length ? `
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-light);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <strong>Pratinjau (${_tkPlanPreview.length} Draft)</strong>
                <button type="button" class="btn btn-navy btn-xs" onclick="Views.applyMonthlyPlan()">${icon('check-circle')} Masukkan Semua ke Kalender</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto;">
                ${_tkPlanPreview.map(it => `
                  <div style="padding:10px;background:var(--bg-subtle);border-radius:8px;font-size:12.5px;">
                    <div style="display:flex;justify-content:space-between;"><strong>${esc(it.title)}</strong><small>${esc(it.date)}</small></div>
                    <small style="color:var(--text-muted);display:block;">${esc(it.platform)} • ${esc(it.type)} • ${esc(it.pillar)}</small>
                    <small style="color:var(--text-secondary);">${esc(it.brief)}</small>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    } else if (_tkTool === 'ideation') {
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Bank Ide Konten (AI) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Masukkan satu tema, AI akan menghasilkan ide konten siap produksi sesuai konteks akun.</small>
          <form onsubmit="Views.runToolkitSimpleAI(event, 'ideation')">
            <div class="grid grid-3">
              <div class="form-group" style="grid-column:span 2;"><label class="form-label">Tema / Topik Utama *</label><input class="input" id="tkPromptInp" required placeholder="Mis. Keunggulan Prodi PAI & Prospek Karier Lulusan"/></div>
              <div class="form-group"><label class="form-label">Platform</label><select class="select" id="tkPlatInp">${s.platforms.map(p => `<option>${esc(p)}</option>`).join('')}</select></div>
            </div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Generate 6 Ide Konten AI'}</button>
          </form>
          ${aiOutBox('ideation', `<button type="button" class="btn btn-gold btn-xs" onclick="Views.saveToolkitOutToIdea()">+ Simpan ke Bank Ideas</button>`)}
        </div>
      `;
    } else if (_tkTool === 'brief') {
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Content Brief (HTPC) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Susun kerangka Hook, Tension, Payoff, Call to Value (HTPC) dengan AI.</small>
          <form onsubmit="Views.runToolkitSimpleAI(event, 'brief')">
            <div class="grid grid-3">
              <div class="form-group" style="grid-column:span 2;"><label class="form-label">Judul / Topik Konten *</label><input class="input" id="tkPromptInp" required placeholder="Mis. Kenapa Kuliah di IAIHM Malang?"/></div>
              <div class="form-group"><label class="form-label">Format</label><select class="select" id="tkPlatInp">${s.formats.map(f => `<option>${esc(f)}</option>`).join('')}</select></div>
            </div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Susun Brief HTPC dengan AI'}</button>
          </form>
          ${aiOutBox('brief')}
        </div>
      `;
    } else if (_tkTool === 'caption') {
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Caption &amp; Hashtag (AI) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Otomatis mengikuti Brand Voice, sapaan, panjang caption, dan CTA akun ${esc(_tkAcc)}.</small>
          <form onsubmit="Views.runToolkitSimpleAI(event, 'caption')">
            <div class="grid grid-3">
              <div class="form-group" style="grid-column:span 2;"><label class="form-label">Pesan / Isi Konten *</label><input class="input" id="tkPromptInp" required placeholder="Mis. Pengumuman pembukaan pendaftaran beasiswa tahfidz"/></div>
              <div class="form-group"><label class="form-label">Platform</label><select class="select" id="tkPlatInp">${s.platforms.map(p => `<option>${esc(p)}</option>`).join('')}</select></div>
            </div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Buat 3 Varian Caption & Hashtag AI'}</button>
          </form>
          ${aiOutBox('caption')}
        </div>
      `;
    } else if (_tkTool === 'hooks') {
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Hook Bank (AI) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Buat variasi kalimat pembuka 3 detik pertama agar audiens berhenti scroll.</small>
          <form onsubmit="Views.runToolkitSimpleAI(event, 'hooks')">
            <div class="grid grid-3">
              <div class="form-group" style="grid-column:span 2;"><label class="form-label">Topik Konten *</label><input class="input" id="tkPromptInp" required placeholder="Mis. Tips manajemen waktu mahasiswa aktif organisasi"/></div>
              <div class="form-group"><label class="form-label">Gaya Hook</label><select class="select" id="tkPlatInp"><option>Campuran (Edukasi, FOMO, Pertanyaan)</option><option>Pertanyaan Pemantik</option><option>Fakta Mengejutkan</option><option>Cerita / Relatable</option></select></div>
            </div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Generate 10 Hook 3 Detik AI'}</button>
          </form>
          ${aiOutBox('hooks')}
        </div>
      `;
    } else if (_tkTool === 'cta') {
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Bank CTA dan CTV (AI) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">CTA meminta tindakan (daftar/komentar/klik link), sedangkan CTV menawarkan nilai agar audiens mau bertindak.</small>
          <form onsubmit="Views.runToolkitSimpleAI(event, 'cta')">
            <div class="grid grid-3">
              <div class="form-group" style="grid-column:span 2;"><label class="form-label">Topik / Penawaran Konten *</label><input class="input" id="tkPromptInp" required placeholder="Mis. Pendaftaran PMB Gelombang 1 & link brosur di bio"/></div>
              <div class="form-group"><label class="form-label">Aksi Target</label><select class="select" id="tkPlatInp"><option>Daftar / Klik Link Bio</option><option>Simpan & Bagikan (Save/Share)</option><option>Komentar / Tanya via DM</option></select></div>
            </div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'Memproses AI...' : 'Buat Variasi CTA & CTV AI'}</button>
          </form>
          ${aiOutBox('cta')}
        </div>
      `;
    } else if (_tkTool === 'eval') {
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Evaluasi Konten (AI) — ${esc(_tkAcc)}</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Analisis performa konten (${contents.length} item di kalender) dan rekomendasi strategi bulan berikutnya.</small>
          <form onsubmit="Views.runToolkitSimpleAI(event, 'eval')">
            <div class="form-group"><label class="form-label">Catatan Performa / Metrik yang Ingin Dievaluasi *</label><textarea class="textarea" id="tkPromptInp" rows="3" required placeholder="Mis. Reels tentang beasiswa reach 4.200 ER 6.1%, sedangkan poster pengumuman statis reach 650 ER 1.4%. Apa yang harus dioptimasi?"></textarea></div>
            <button type="submit" class="btn btn-gold btn-sm" ${_tkAiBusy ? 'disabled' : ''}>${icon('sparkles')} ${_tkAiBusy ? 'Menganalisis AI...' : 'Evaluasi & Beri Rekomendasi AI'}</button>
          </form>
          ${aiOutBox('eval')}
        </div>
      `;
    } else if (_tkTool === 'kamus') {
      const q = _tkKamusQ.toLowerCase();
      const renderKamusRows = function () {
        const q = String(_tkKamusQ || '').trim().toLowerCase();
        const filtered = KAMUS_KONTEN.filter(it => {
          if (_tkKamusCat !== 'Semua' && it.cat !== _tkKamusCat) return false;
          if (q && !(it.term + ' ' + it.def).toLowerCase().includes(q)) return false;
          return true;
        });
        return filtered.map(it => `
          <div class="kamus-row">
            <strong style="font-size:13.5px;color:var(--text-primary);">${esc(it.term)}</strong>
            <span style="font-size:13.5px;color:var(--text-secondary);line-height:1.5;">${esc(it.def)}</span>
          </div>
        `).join('') || '<div style="padding:24px;text-align:center;color:var(--text-muted);">Istilah tidak ditemukan.</div>';
      };
      window._renderKamusRows = renderKamusRows;
      bodyHtml = `
        <div class="card">
          <h2 class="sec-title mb-4">Kamus Konten</h2>
          <small style="color:var(--text-muted);display:block;margin-bottom:14px;">Arti istilah yang sering dipakai tim konten, dengan bahasa sederhana.</small>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <input type="search" class="input" style="flex:1;min-width:220px;" placeholder="Cari istilah..." value="${esc(_tkKamusQ)}" oninput="Views.setKamusQuery(this.value)"/>
            <div class="tab-bar">
              ${['Semua', 'Dasar', 'Konten', 'Performa', 'Penjualan'].map(cat => `
                <button type="button" class="tab-btn ${_tkKamusCat === cat ? 'active' : ''}" onclick="Views.setKamusCat('${cat}')">${cat}</button>
              `).join('')}
            </div>
          </div>
          <div id="kamusListContainer" style="display:flex;flex-direction:column;">
            ${renderKamusRows()}
          </div>
        </div>
      `;
    }

    return `
      <div class="container">
        ${mediaSubNav('media-toolkit')}
        ${toolHeader}
        ${backBtn}
        ${bodyHtml}
      </div>
    `;
  };

  window.Views.setToolkitAccount = function (acc) { _tkAcc = acc; App.rerenderActive(); };
  window.Views.openToolkitTool = function (tool) { _tkTool = tool || ''; App.rerenderActive(); };
  window.Views.setKamusCat = function (cat) { _tkKamusCat = cat; App.rerenderActive(); };
  window.Views.setKamusQuery = function (q) {
    _tkKamusQ = q;
    const el = document.getElementById('kamusListContainer');
    if (el && typeof window._renderKamusRows === 'function') {
      el.innerHTML = window._renderKamusRows();
      return;
    }
    App.rerenderActive();
  };
  window.Views.copyToolkitOut = function (key) {
    const txt = _tkAiOut[key] || '';
    if (!txt) return;
    navigator.clipboard?.writeText(txt).then(() => App.toast('Hasil AI disalin!', 'ok')).catch(() => App.toast('Gagal menyalin.', 'err'));
  };

  async function callToolkitAI(prompt, fallbackText) {
    const ctxText = tkBuildContextText(_tkAcc);
    const fullPrompt = 'KONTEKS AKUN:\n' + ctxText + '\n\nTUGAS:\n' + prompt;
    _tkAiBusy = true;
    App.rerenderActive();
    try {
      const res = await API.call('media.aiGenerate', { prompt: fullPrompt });
      _tkAiBusy = false;
      if (res && res.success && res.data && res.data.text) return res.data.text;
      return fallbackText;
    } catch (e) {
      _tkAiBusy = false;
      return fallbackText + '\n\n(Catatan mode lokal: ' + (e.message || 'AI live belum aktif') + ')';
    }
  }

  function cleanAiSummary(txt) {
    const lines = String(txt || '').replace(/\*\*/g, '').split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length > 1 && /^(berikut|tentu|ini adalah|baik)/i.test(lines[0]) && lines[0].endsWith(':')) {
      lines.shift();
    }
    return lines.join('\n').trim();
  }

  window.Views.generateToolkitNicheAI = async function () {
    const snap = {
      skill: document.getElementById('tkNicheSkill')?.value || '',
      passion: document.getElementById('tkNichePassion')?.value || '',
      need: document.getElementById('tkNicheNeed')?.value || '',
      impact: document.getElementById('tkNicheImpact')?.value || '',
      bio: document.getElementById('tkNicheBio')?.value || ''
    };
    const skill = snap.skill.trim() || 'Edukasi & informasi kampus';
    const passion = snap.passion.trim() || 'Prestasi & kehidupan mahasiswa';
    const need = snap.need.trim() || 'Info PMB, beasiswa & prospek kuliah';
    const impact = snap.impact.trim() || 'Meningkatkan reputasi & pendaftar kampus';
    const out = await callToolkitAI(
      `Berdasarkan 4 kuadran Ikigai berikut:\n- Keahlian: ${skill}\n- Minat: ${passion}\n- Kebutuhan Audiens: ${need}\n- Dampak: ${impact}\nRumuskan secara langsung tanpa kalimat pengantar:\n1. Niche Utama (1 kalimat tajam)\n2. 3 Core Value\n3. Bio Profil Instagram/TikTok (maks 150 karakter).`,
      `1. Niche Utama: Pusat informasi edukatif seputar ${passion} & ${need} berbasis ${skill}.\n2. Core Value: Informatif, Inspiratif, Terpercaya.\n3. Bio Profil: Portal Resmi ${_tkAcc} | ${need} & ${passion} | Info lengkap di link bio.`
    );
    _tkAiOut.niche = out;
    App.rerenderActive();
    if (document.getElementById('tkNicheSkill')) document.getElementById('tkNicheSkill').value = snap.skill;
    if (document.getElementById('tkNichePassion')) document.getElementById('tkNichePassion').value = snap.passion;
    if (document.getElementById('tkNicheNeed')) document.getElementById('tkNicheNeed').value = snap.need;
    if (document.getElementById('tkNicheImpact')) document.getElementById('tkNicheImpact').value = snap.impact;
    if (document.getElementById('tkNicheBio')) document.getElementById('tkNicheBio').value = snap.bio;
    const sum = document.getElementById('tkNicheSummary');
    if (sum) sum.value = cleanAiSummary(out);
  };

  window.Views.saveToolkitNiche = function (e) {
    e.preventDefault();
    const skill = document.getElementById('tkNicheSkill').value.trim();
    const passion = document.getElementById('tkNichePassion').value.trim();
    const need = document.getElementById('tkNicheNeed').value.trim();
    const impact = document.getElementById('tkNicheImpact').value.trim();
    const rawNiche = document.getElementById('tkNicheSummary').value.trim();
    const val = {
      account: _tkAcc,
      skill: skill,
      passion: passion,
      need: need,
      impact: impact,
      niche: rawNiche || (_tkAiOut.niche ? cleanAiSummary(_tkAiOut.niche) : '') || [skill, passion, need].filter(Boolean).join(' • ') || 'Niche Tersimpan',
      bio: document.getElementById('tkNicheBio').value.trim()
    };
    Store.mutate(s => {
      if (!s.mediaData.extra.niche) s.mediaData.extra.niche = {};
      s.mediaData.extra.niche[_tkAcc] = val;
    });
    App.toast('Konteks Niche & Value untuk ' + _tkAcc + ' disimpan!', 'ok');
    API.call('media.saveExtra', { key: 'niche_' + _tkAcc, type: 'niche', value: val }).catch(() => {});
    _tkTool = '';
    App.rerenderActive();
  };

  window.Views.generateToolkitAudienceAI = async function () {
    const snap = {
      seg: document.getElementById('tkAudSeg')?.value || '',
      age: document.getElementById('tkAudAge')?.value || '',
      pain: document.getElementById('tkAudPain')?.value || '',
      goal: document.getElementById('tkAudGoal')?.value || ''
    };
    const seg = snap.seg.trim() || 'Calon mahasiswa & civitas akademika';
    const age = snap.age.trim() || '17-24 tahun';
    const pain = snap.pain.trim() || 'Bingung memilih prodi & info beasiswa';
    const goal = snap.goal.trim() || 'Kuliah berkualitas & prospek jelas';
    const out = await callToolkitAI(
      `Susun 1 Persona Audiens ringkas & tajam (langsung ke isi tanpa kalimat pengantar) untuk:\n- Segmen: ${seg}\n- Usia/Latar: ${age}\n- Masalah: ${pain}\n- Harapan: ${goal}\nSertakan gaya konten yang paling cocok untuk persona ini.`,
      `Persona Utama: ${seg} (${age}). Masalah terbesar mereka adalah ${pain}, dengan harapan ${goal}. Konten paling efektif: Reels singkat, testimoni mahasiswa, dan infografis alur pendaftaran.`
    );
    _tkAiOut.audience = out;
    App.rerenderActive();
    if (document.getElementById('tkAudSeg')) document.getElementById('tkAudSeg').value = snap.seg;
    if (document.getElementById('tkAudAge')) document.getElementById('tkAudAge').value = snap.age;
    if (document.getElementById('tkAudPain')) document.getElementById('tkAudPain').value = snap.pain;
    if (document.getElementById('tkAudGoal')) document.getElementById('tkAudGoal').value = snap.goal;
    const p = document.getElementById('tkAudPersona');
    if (p) p.value = cleanAiSummary(out);
  };

  window.Views.saveToolkitAudience = function (e) {
    e.preventDefault();
    const seg = document.getElementById('tkAudSeg').value.trim();
    const age = document.getElementById('tkAudAge').value.trim();
    const pain = document.getElementById('tkAudPain').value.trim();
    const goal = document.getElementById('tkAudGoal').value.trim();
    const rawPersona = document.getElementById('tkAudPersona').value.trim();
    const val = {
      account: _tkAcc,
      segment: seg,
      age: age,
      pain: pain,
      goal: goal,
      persona: rawPersona || (_tkAiOut.audience ? cleanAiSummary(_tkAiOut.audience) : '') || [seg, age, goal].filter(Boolean).join(' • ') || 'Persona Tersimpan'
    };
    Store.mutate(s => {
      if (!s.mediaData.extra.audience) s.mediaData.extra.audience = {};
      s.mediaData.extra.audience[_tkAcc] = val;
    });
    App.toast('Konteks Audience Profile untuk ' + _tkAcc + ' disimpan!', 'ok');
    API.call('media.saveExtra', { key: 'audience_' + _tkAcc, type: 'audience', value: val }).catch(() => {});
    _tkTool = '';
    App.rerenderActive();
  };

  window.Views.saveToolkitVoice = function (e) {
    e.preventDefault();
    const tones = Array.from(document.querySelectorAll('input[name="tkTone"]:checked')).map(x => x.value).slice(0, 3);
    const v = {
      account: _tkAcc,
      tones: tones,
      address: document.getElementById('tkVoiceAddr').value.trim(),
      lang: document.getElementById('tkVoiceLang').value,
      length: document.getElementById('tkVoiceLen').value,
      emoji: document.getElementById('tkVoiceEmoji').value,
      words: document.getElementById('tkVoiceWords').value.trim(),
      avoid: document.getElementById('tkVoiceAvoid').value.trim(),
      cta: document.getElementById('tkVoiceCta').value.trim()
    };
    Store.mutate(function (s) {
      if (!s.mediaData.extra.voice) s.mediaData.extra.voice = {};
      s.mediaData.extra.voice[_tkAcc] = v;
    });
    App.toast('Brand Voice untuk ' + _tkAcc + ' disimpan!', 'ok');
    API.call('media.saveExtra', { key: 'voice_' + _tkAcc, type: 'voice', value: v }).catch(function () {});
  };

  window.Views.runToolkitSimpleAI = async function (e, toolKey) {
    e.preventDefault();
    const topik = document.getElementById('tkPromptInp')?.value.trim() || '';
    const opt = document.getElementById('tkPlatInp')?.value || '';
    const prompts = {
      ideation: `Buat 6 ide konten siap produksi untuk platform ${opt} dengan tema "${topik}". Untuk setiap ide tuliskan: Judul, Format, dan Sudut Pandang Singkat.`,
      brief: `Susun Content Brief format HTPC (Hook, Tension, Payoff, Call to Value) untuk konten "${topik}" format ${opt}.`,
      caption: `Buat 3 varian Caption & Hashtag untuk ${opt} tentang "${topik}". Ikuti Brand Voice akun pada konteks.`,
      hooks: `Buat 10 Hook pembuka 3 detik pertama (${opt}) untuk topik "${topik}".`,
      cta: `Buat 5 variasi CTA (Call to Action) dan 5 variasi CTV (Call to Value) untuk topik "${topik}" dengan target aksi "${opt}".`,
      eval: `Evaluasi performa konten berikut dan berikan 5 poin aksi perbaikan konkret:\n${topik}`
    };
    const fallback = `[Hasil Lokal — ${toolKey.toUpperCase()}]\nTopik: ${topik} (${opt})\n• Pastikan hook 3 detik pertama langsung menyentuh kebutuhan audiens.\n• Akhiri dengan CTA/CTV yang jelas sesuai Brand Voice ${_tkAcc}.`;
    _tkAiOut[toolKey] = await callToolkitAI(prompts[toolKey] || topik, fallback);
    App.rerenderActive();
  };

  window.Views.saveToolkitOutToIdea = function () {
    const txt = _tkAiOut.ideation || '';
    if (!txt) return;
    const item = {
      id: 'ID' + Date.now().toString(36).toUpperCase(),
      title: 'Ide AI: ' + (txt.split('\n')[0] || 'Konten Baru').slice(0, 60),
      account: _tkAcc,
      platform: 'Instagram',
      pillar: (mSet().pillars && mSet().pillars[0]) || 'Edukasi',
      notes: txt,
      status: 'idea',
      created_at: todayIso()
    };
    Store.mutate(s => { s.mediaData.ideas = [item].concat(s.mediaData.ideas || []); });
    App.toast('Ide AI disimpan ke Bank Ideas!', 'ok');
    API.call('media.saveIdea', item).catch(() => {});
  };

  window.Views.generateMonthlyPlan = async function (e) {
    e.preventDefault();
    const start = document.getElementById('plStart').value || todayIso();
    const days = Number(document.getElementById('plDays').value || 7);
    const plat = document.getElementById('plPlat').value;
    const goal = document.getElementById('plGoal').value.trim();
    const notes = document.getElementById('plNotes')?.value.trim() || '';
    const s = mSet();
    const baseTime = new Date(start + 'T08:00:00').getTime();

    const aiText = await callToolkitAI(
      `Buat ${days} baris rencana konten singkat untuk platform ${plat}, tujuan "${goal}". Catatan: ${notes || '-'}. Format setiap baris persis: TANGGAL | PILAR | FORMAT | JUDUL | BRIEF_SINGKAT (satu baris per hari).`,
      ''
    );

    _tkPlanPreview = [];
    const lines = String(aiText || '').split('\n').map(l => l.trim()).filter(l => l.includes('|'));
    for (let i = 0; i < days; i++) {
      const dt = new Date(baseTime + i * 86400000).toISOString().slice(0, 10);
      const pil = s.pillars[i % s.pillars.length];
      const fmt = s.formats[i % s.formats.length];
      const parts = lines[i] ? lines[i].split('|').map(x => x.trim()) : [];
      _tkPlanPreview.push({
        title: parts[3] || `${goal} — Hari ${i + 1} (${pil})`,
        account: _tkAcc,
        platform: plat,
        type: parts[2] || fmt,
        pillar: parts[1] || pil,
        date: dt,
        time: '',
        status: 'draft',
        brief: parts[4] || `Fokus ${pil} untuk tujuan: ${goal}. Format ${fmt} di ${plat}.`
      });
    }
    App.rerenderActive();
    App.toast(_tkPlanPreview.length + ' draft rencana konten siap ditinjau.', 'ok');
  };

  window.Views.applyMonthlyPlan = function () {
    if (!_tkPlanPreview.length) return;
    const batch = _tkPlanPreview.map((it, idx) => Object.assign({ id: 'K' + Date.now().toString(36).toUpperCase() + idx, pic: (Store.user && Store.user.nama) || 'Tim Media' }, it));
    Store.mutate(function (s) {
      s.mediaData.contents = batch.concat(s.mediaData.contents || []);
    });
    _tkPlanPreview = [];
    App.toast(batch.length + ' konten berhasil dimasukkan ke Kalender!', 'ok');
    API.call('media.saveContentsBatch', { items: batch }).catch(function () {});
    App.go('media-kalender');
  };

  // ==========================================================================
  // 4. CAMPAIGN (Galeri & Daftar Campaign, Warna Label, Budget & Progress)
  // ==========================================================================
  let _campView = 'gallery';
  let _campF = { q: '', st: '', plat: '' };

  function renderCampBodyHtml() {
    const d = md();
    const list = (d.campaigns || []).filter(c => {
      if (_campF.q && !((c.name || '') + ' ' + (c.brand || '') + ' ' + (c.client || '')).toLowerCase().includes(_campF.q.toLowerCase())) return false;
      if (_campF.st && c.status !== _campF.st) return false;
      if (_campF.plat && !(c.platforms || []).includes(_campF.plat)) return false;
      return true;
    });
    if (_campView !== 'gallery') {
      return `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Campaign</th><th>Brand / Klien</th><th>Periode</th><th>Target</th><th>Budget</th><th>Status</th></tr></thead>
            <tbody>
              ${list.map(c => `
                <tr style="cursor:pointer;" onclick="Views.openCampaignModal('${esc(c.id)}')">
                  <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(c.color)};margin-right:6px;"></span><strong>${esc(c.name)}</strong></td>
                  <td>${esc(c.brand)}<small style="display:block;color:var(--text-muted);">${esc(c.client)}</small></td>
                  <td class="tabular">${esc(c.start)} — ${esc(c.end)}</td>
                  <td class="tabular">${c.target} konten</td>
                  <td class="tabular">${fmtRp(c.budget)}</td>
                  <td><span class="pill pill-navy">${esc(CAMP_STATUS_LABELS[c.status] || c.status)}</span></td>
                </tr>
              `).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada campaign yang cocok.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    }
    return `
      <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">${list.length} campaign</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:16px;">
        ${list.map(c => {
          const items = (d.contents || []).filter(k => k.campaignId === c.id);
          const pub = items.filter(k => k.status === 'published').length;
          const pct = Math.min(100, Math.round((pub / Math.max(1, c.target)) * 100));
          const fmtDt = function (iso) {
            if (!iso) return '-';
            const dt = new Date(iso + 'T00:00:00');
            return isNaN(dt.getTime()) ? iso : dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
          };
          const stLabel = CAMP_STATUS_LABELS[c.status] || c.status || 'Aktif';
          const isAktif = String(c.status || 'active').toLowerCase() === 'active';
          const stStyle = isAktif
            ? 'background:#ECFDF5;color:#047857;border:1px solid #A7F3D0;'
            : 'background:#F1F5F9;color:#475569;border:1px solid #CBD5E1;';
          return `
            <div class="card card-hover" style="border-top:4px solid ${esc(c.color || '#0B2945')};padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:4px;">
                  <h3 style="margin:0;font-size:15.5px;font-weight:700;line-height:1.3;">${esc(c.name)}</h3>
                  <span style="flex-shrink:0;font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:6px;${stStyle}">${esc(stLabel)}</span>
                </div>
                <small style="color:var(--text-muted);display:block;font-size:12px;margin-bottom:14px;">${esc(c.brand || '-')} • ${esc(c.client || 'Internal')}</small>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;margin-bottom:14px;">
                  <div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">Periode</div>
                    <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);line-height:1.3;">${esc(fmtDt(c.start))} – ${esc(fmtDt(c.end))}</div>
                  </div>
                  <div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">Budget</div>
                    <div class="tabular" style="font-size:12.5px;font-weight:600;color:var(--text-primary);">${fmtRp(c.budget)}</div>
                  </div>
                  <div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">Penanggung jawab</div>
                    <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);">${esc(normalizeMediaName(c.pic) || '-')}</div>
                  </div>
                  <div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">Konten dibuat</div>
                    <div class="tabular" style="font-size:12.5px;font-weight:600;color:var(--text-primary);">${items.length} konten</div>
                  </div>
                </div>

                <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px;">
                  ${(c.platforms || []).map(p => `<span style="font-size:11px;font-weight:500;padding:3px 9px;border-radius:6px;background:var(--bg-subtle);border:1px solid var(--border-light);color:var(--text-secondary);">${esc(p)}</span>`).join('')}
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:6px;">
                  <span style="color:var(--text-muted);">Progress tayang</span>
                  <strong class="tabular" style="color:var(--text-primary);">${pub}/${c.target || 0}</strong>
                </div>
                <div class="pv-prog-bar"><i style="width:${pct}%;background:${esc(c.color || '#0B2945')};"></i></div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-light);">
                <button type="button" class="btn btn-outline btn-sm" onclick="App.go('analytics')">Lihat performa</button>
                <button type="button" class="icon-btn" title="Edit Campaign" onclick="Views.openCampaignModal('${esc(c.id)}')">${icon('edit')}</button>
              </div>
            </div>
          `;
        }).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;padding:30px;color:var(--text-muted);">Belum ada campaign.</div>'}
      </div>
    `;
  }

  window.Views['media-campaign'] = function () {
    const s = mSet();

    return `
      <div class="container">
        ${mediaSubNav('media-campaign')}

        <div class="page-header">
          <div>
            <div class="page-eyebrow">MANAJEMEN KAMPANYE</div>
            <h1 class="page-title">Campaign</h1>
            <p class="page-sub">Setiap konten terhubung ke campaign. Warna label di sini digunakan langsung pada kalender editorial.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="App.exportCSV('campaigns-simhumas.csv', Store.data.mediaData.campaigns)">${icon('download')} Unduh Daftar</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openCampaignModal()">${icon('plus')} Tambah Campaign</button>
          </div>
        </div>

        <div class="pv-toolbar">
          <input type="search" class="input pv-search" placeholder="Cari nama campaign, brand, klien..." value="${esc(_campF.q)}" oninput="Views.setCampFilter('q', this.value)" />
          <select class="select" onchange="Views.setCampFilter('st', this.value)">
            <option value="">Semua status</option>
            ${Object.keys(CAMP_STATUS_LABELS).map(k => `<option value="${k}" ${_campF.st === k ? 'selected' : ''}>${CAMP_STATUS_LABELS[k]}</option>`).join('')}
          </select>
          <select class="select" onchange="Views.setCampFilter('plat', this.value)">
            <option value="">Semua platform</option>
            ${s.platforms.map(p => `<option value="${esc(p)}" ${_campF.plat === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
          <div class="tab-bar" style="margin-left:auto;">
            <button type="button" class="tab-btn ${_campView === 'gallery' ? 'active' : ''}" onclick="Views.setCampView('gallery')">Galeri</button>
            <button type="button" class="tab-btn ${_campView === 'list' ? 'active' : ''}" onclick="Views.setCampView('list')">Daftar</button>
          </div>
        </div>

        <div id="campBodyContainer">${renderCampBodyHtml()}</div>
      </div>
    `;
  };

  window.Views.setCampFilter = function (k, v) {
    _campF[k] = v;
    const bodyEl = document.getElementById('campBodyContainer');
    if (bodyEl) {
      bodyEl.innerHTML = renderCampBodyHtml();
      return;
    }
    App.rerenderActive();
  };
  window.Views.setCampView = function (v) { _campView = v; App.rerenderActive(); };

  // ==========================================================================
  // 5. BANK IDEAS (Galeri & List, Filter, Acak Idea, Konversi ke Konten)
  // ==========================================================================
  let _ideaView = 'gallery';
  let _ideaF = { q: '', pil: '', st: '', plat: '', brand: '', fav: '' };

  let _normalizedIdeaTitles = false;
  function uppercaseExistingIdeasIfNeeded() {
    if (_normalizedIdeaTitles) return;
    _normalizedIdeaTitles = true;
    const ideas = md().ideas || [];
    const changed = [];
    ideas.forEach(function (i) {
      const up = String(i.title || '').trim().toUpperCase();
      if (up && i.title !== up) {
        i.title = up;
        changed.push(Object.assign({}, i));
      }
    });
    if (changed.length) {
      Store.mutate(function (s) {
        (s.mediaData.ideas || []).forEach(function (i) {
          const up = String(i.title || '').trim().toUpperCase();
          if (up && i.title !== up) i.title = up;
        });
      });
      if (API.isLive && Store.isInternal()) {
        changed.forEach(function (item) {
          API.call('media.saveIdea', item, { silent: true }).catch(function () {});
        });
      }
    }
  }

  function resolveIdeaTs(i) {
    if (!i || typeof i !== 'object') return 0;
    const raw = i.created_at || i.createdAt || i.tanggal || i.date || i.updated_at || '';
    if (raw) {
      const t = new Date(raw).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    const idMatch = String(i.id || '').match(/(\d{13})/);
    if (idMatch) return Number(idMatch[1]) || 0;
    return 0;
  }

  function formatIdeaDateLabel(i) {
    const ts = resolveIdeaTs(i);
    if (!ts) return '-';
    try {
      return new Date(ts).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (_) {
      return new Date(ts).toISOString().slice(0, 10);
    }
  }

  function renderIdeaBodyHtml() {
    const d = md();
    const allIdeas = Array.isArray(d.ideas) ? d.ideas : [];
    const list = allIdeas.filter(i => {
      if (_ideaF.q && !((i.title || '') + ' ' + (i.brand || '') + ' ' + (i.notes || '')).toLowerCase().includes(_ideaF.q.toLowerCase())) return false;
      if (_ideaF.pil && i.pillar !== _ideaF.pil) return false;
      if (_ideaF.st && i.status !== _ideaF.st) return false;
      if (_ideaF.plat && !String(i.platform || '').toLowerCase().split(',').map(x => x.trim()).includes(_ideaF.plat.toLowerCase())) return false;
      if (_ideaF.brand && String(i.brand || '').trim() !== _ideaF.brand) return false;
      if (_ideaF.fav === 'yes' && !i.favorite) return false;
      return true;
    }).slice().sort((a, b) => resolveIdeaTs(b) - resolveIdeaTs(a));

    const summaryBar = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:0 0 12px;padding:8px 12px;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;font-size:12.5px;color:var(--text-secondary);">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span>💡 Total Ide: <strong style="color:var(--navy);">${allIdeas.length}</strong></span>
          ${list.length !== allIdeas.length ? `<span>• Ditampilkan: <strong style="color:var(--navy);">${list.length}</strong></span>` : ''}
        </div>
        <small style="color:var(--text-muted);">Diurutkan dari waktu input terbaru</small>
      </div>
    `;

    if (_ideaView !== 'gallery') {
      return summaryBar + `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Favorit</th><th>Judul Idea</th><th>Tgl Input</th><th>Referensi</th><th>Brand / Platform</th><th>Pillar</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${list.map(i => {
                const rawSrc = String(i.source || '').trim();
                const srcHref = rawSrc ? (/^https?:\/\//i.test(rawSrc) ? rawSrc : (/\./.test(rawSrc) ? 'https://' + rawSrc : '')) : '';
                return `
                <tr>
                  <td><button type="button" class="btn btn-outline btn-xs" onclick="Views.toggleIdeaFav('${esc(i.id)}')">${i.favorite ? '★' : '☆'}</button></td>
                  <td><strong style="cursor:pointer;" onclick="Views.openIdeaModal('${esc(i.id)}')">${esc(i.title)}</strong></td>
                  <td><small style="white-space:nowrap;color:var(--text-secondary);">${esc(formatIdeaDateLabel(i))}</small></td>
                  <td>${srcHref ? `<a href="${esc(srcHref)}" target="_blank" rel="noopener" style="font-size:12px;font-weight:700;color:var(--navy);text-decoration:underline;">🔗 Buka Link ↗</a>` : '<small style="color:var(--text-muted);">-</small>'}</td>
                  <td><div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;">${accountBadgeHtml(i.brand)} <span>• ${esc(i.platform)}</span></div></td>
                  <td><small>${esc(i.pillar)}</small></td>
                  <td><span class="pill pill-muted">${esc(i.status)}</span></td>
                  <td>${i.status !== 'Converted' ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.convertIdeaToContent('${esc(i.id)}')">Jadikan Konten</button>` : '✓'}</td>
                </tr>`;
              }).join('') || '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada ide yang cocok.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    }
    return summaryBar + `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">
        ${list.map(i => {
          const au = getIdeaAuthor(i);
          const u = Store.user || {};
          const meN = String(u.nama || '').trim().toLowerCase();
          const meE = String(u.email || '').trim().toLowerCase();
          const isOwn = (!au.nama && !au.email) || (au.email && meE && au.email.toLowerCase() === meE) || (au.nama && meN && au.nama.toLowerCase() === meN);
          const canEditIdea = isOwn || Store.role === 'Super Admin' || Store.role === 'Kepala Unit';
          const rawSrc = String(i.source || '').trim();
          const srcHref = rawSrc ? (/^https?:\/\//i.test(rawSrc) ? rawSrc : (/\./.test(rawSrc) ? 'https://' + rawSrc : '')) : '';
          const dateLabel = formatIdeaDateLabel(i);
          return `
          <div class="card card-hover" style="padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:7px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="pill ${i.status === 'Converted' ? 'pill-ok' : i.status === 'Selected' ? 'pill-info' : 'pill-muted'}" style="font-size:10.5px;padding:2px 8px;">${esc(i.status)}</span>
                  <small style="font-size:11px;color:var(--text-muted);white-space:nowrap;">📅 ${esc(dateLabel)}</small>
                </div>
                <button type="button" class="btn btn-outline btn-xs" style="padding:2px 7px;font-size:11px;" onclick="Views.toggleIdeaFav('${esc(i.id)}')" title="Favorit">${i.favorite ? '★' : '☆'}</button>
              </div>
              <h3 style="margin:0 0 4px;font-size:13.5px;line-height:1.3;cursor:pointer;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;" onclick="Views.openIdeaModal('${esc(i.id)}')">${esc(i.title)}</h3>
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-bottom:4px;font-size:11px;color:var(--text-muted);">${accountBadgeHtml(i.brand)} <span>• ${esc(i.platform)} • ${esc(i.format)} • ${esc(i.pillar)}</span></div>
              ${au.nama ? `<small style="color:var(--text-secondary);display:block;font-size:11px;margin-bottom:4px;">💡 ${esc(au.nama)}</small>` : ''}
              ${srcHref ? `<a href="${esc(srcHref)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:var(--navy);background:rgba(11,41,69,0.08);padding:2px 8px;border-radius:6px;text-decoration:none;margin-bottom:5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🔗 Referensi ↗</a>` : ''}
              ${i.thumb_url ? `<div style="margin-bottom:5px;"><img src="${esc(i.thumb_url)}" alt="${esc(i.title)}" onclick="event.stopPropagation();Views.previewContentImage('${esc(i.thumb_url)}')" style="width:100%;max-height:88px;object-fit:cover;border-radius:7px;border:1px solid var(--border-light);cursor:pointer;background:#fff;" title="Klik untuk perbesar gambar referensi"/></div>` : ''}
              <p style="margin:0;font-size:11.5px;line-height:1.35;color:var(--text-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(i.notes || i.adaptation || '-')}</p>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:7px;border-top:1px solid var(--border-light);gap:6px;">
              <button type="button" class="btn btn-outline btn-xs" style="padding:3px 9px;font-size:11px;" onclick="Views.openIdeaModal('${esc(i.id)}')">${canEditIdea ? 'Ubah' : 'Detail'}</button>
              ${i.status !== 'Converted'
                ? `<button type="button" class="btn btn-gold btn-xs" style="padding:3px 9px;font-size:11px;" onclick="Views.convertIdeaToContent('${esc(i.id)}')">Jadikan Konten →</button>`
                : `<small style="color:var(--ok-text);font-weight:700;font-size:11px;">✓ Jadi konten</small>`}
            </div>
          </div>`;
        }).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;padding:30px;color:var(--text-muted);">Belum ada ide.</div>'}
      </div>
    `;
  }

  window.Views['media-ideas'] = function () {
    backfillIdeaAuthorsFromLogs();
    uppercaseExistingIdeasIfNeeded();
    const d = md();
    const s = mSet();
    const brandOpts = Array.from(new Set((s.accounts || []).concat((d.ideas || []).map(x => String(x.brand || '').trim())).filter(Boolean)));

    return `
      <div class="container">
        ${mediaSubNav('media-ideas')}

        <div class="page-header">
          <div>
            <div class="page-eyebrow">INSPIRASI &amp; REFERENSI</div>
            <h1 class="page-title">Bank Ideas</h1>
            <p class="page-sub">Simpan, kelola, acak, dan konversikan ide konten langsung ke dalam Kalender Konten.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openRandomIdeaModal()">${icon('sparkles')} Acak Idea</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openIdeaModal()">${icon('plus')} Tambah Idea</button>
          </div>
        </div>

        <div class="pv-toolbar">
          <input type="search" class="input pv-search" placeholder="Cari judul, brand, catatan..." value="${esc(_ideaF.q)}" oninput="Views.setIdeaFilter('q', this.value)" />
          <select class="select" onchange="Views.setIdeaFilter('pil', this.value)"><option value="">Semua pillar</option>${s.pillars.map(p => `<option value="${esc(p)}" ${_ideaF.pil === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
          <select class="select" onchange="Views.setIdeaFilter('st', this.value)"><option value="">Semua status</option>${['New', 'Selected', 'Converted', 'Archived'].map(st => `<option value="${st}" ${_ideaF.st === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
          <select class="select" onchange="Views.setIdeaFilter('plat', this.value)"><option value="">Semua platform</option>${s.platforms.map(p => `<option value="${esc(p)}" ${_ideaF.plat === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
          <select class="select" onchange="Views.setIdeaFilter('brand', this.value)"><option value="">Semua brand</option>${brandOpts.map(b => `<option value="${esc(b)}" ${_ideaF.brand === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>
          <select class="select" onchange="Views.setIdeaFilter('fav', this.value)"><option value="">Semua</option><option value="yes" ${_ideaF.fav === 'yes' ? 'selected' : ''}>★ Favorit</option></select>
          <div class="tab-bar" style="margin-left:auto;">
            <button type="button" class="tab-btn ${_ideaView === 'gallery' ? 'active' : ''}" onclick="Views.setIdeaView('gallery')">Galeri</button>
            <button type="button" class="tab-btn ${_ideaView === 'list' ? 'active' : ''}" onclick="Views.setIdeaView('list')">Daftar</button>
          </div>
        </div>

        <div id="ideaBodyContainer">${renderIdeaBodyHtml()}</div>
      </div>
    `;
  };

  window.Views.setIdeaFilter = function (k, v) {
    _ideaF[k] = v;
    const bodyEl = document.getElementById('ideaBodyContainer');
    if (bodyEl) {
      bodyEl.innerHTML = renderIdeaBodyHtml();
      return;
    }
    App.rerenderActive();
  };
  window.Views.setIdeaView = function (v) { _ideaView = v; App.rerenderActive(); };
  window.Views.toggleIdeaFav = function (id) {
    let fav = false;
    Store.mutate(function (s) {
      const it = (s.mediaData.ideas || []).find(x => x.id === id);
      if (it) { it.favorite = !it.favorite; fav = it.favorite; }
    });
    App.rerenderActive();
    API.call('media.toggleIdeaFav', { id: id, favorite: fav }).catch(function () {});
  };

  // ==========================================================================
  // 6. RESOURCES & DIGITAL ASSET (DAM) — Gabungan Publivia Resources + DAM
  // ==========================================================================
  let _resTab = 'resources';
  let _resF = { q: '', kind: '', cat: '', fav: '' };
  let _damCat = 'Semua';
  let _pendingResImg = null;
  let _removedResImg = false;

  function getFilteredResources() {
    const d = md();
    return (d.resources || []).filter(r => {
      if (_resF.q && !((r.title || '') + ' ' + (r.content || '') + ' ' + (r.tags || '') + ' ' + (r.url || '')).toLowerCase().includes(_resF.q.toLowerCase())) return false;
      if (_resF.kind && r.type !== _resF.kind) return false;
      if (_resF.cat && r.resourceType !== _resF.cat) return false;
      if (_resF.fav === 'yes' && !r.favorite) return false;
      return true;
    });
  }

  function parseResourceProfileMeta(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return null;
    const href = /^https?:\/\//i.test(u) ? u : ('https://' + u);
    let host = '', path = '';
    try {
      const p = new URL(href);
      host = p.hostname.replace(/^www\./i, '').toLowerCase();
      path = p.pathname.replace(/^\/+|\/+$/g, '');
    } catch (_) {
      return { href, platform: 'Link Referensi', handle: u, bg: 'linear-gradient(135deg,#0B2945,#1E3A5F)' };
    }
    const seg = path.split('/')[0] || '';
    if (host.includes('instagram.com')) {
      return { href, platform: 'Instagram', handle: seg ? ('@' + seg.replace(/^@/, '')) : 'instagram.com', bg: 'linear-gradient(135deg,#833AB4,#FD1D1D,#F77737)' };
    }
    if (host.includes('tiktok.com')) {
      return { href, platform: 'TikTok', handle: seg ? (seg.startsWith('@') ? seg : '@' + seg) : 'tiktok.com', bg: 'linear-gradient(135deg,#0f172a,#1e293b 65%,#0891b2)' };
    }
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      return { href, platform: 'YouTube', handle: seg || 'youtube.com', bg: 'linear-gradient(135deg,#991b1b,#dc2626)' };
    }
    if (host.includes('facebook.com') || host.includes('fb.com')) {
      return { href, platform: 'Facebook', handle: seg || 'facebook.com', bg: 'linear-gradient(135deg,#1e3a8a,#2563eb)' };
    }
    if (host.includes('threads.net')) {
      return { href, platform: 'Threads', handle: seg || 'threads.net', bg: 'linear-gradient(135deg,#111827,#374151)' };
    }
    return { href, platform: 'Web / Referensi', handle: host + (seg ? '/' + seg : ''), bg: 'linear-gradient(135deg,#0B2945,#1E3A5F)' };
  }

  function renderResourceThumbHtml(r) {
    const meta = parseResourceProfileMeta(r && r.url);
    const customThumb = String((r && r.thumb_url) || '').trim();
    if (!meta && !customThumb) return '';
    const href = meta ? meta.href : '#';
    const isSocial = meta && ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'Threads'].indexOf(meta.platform) !== -1;
    if (customThumb) {
      return `
        <div style="position:relative;height:132px;border-radius:8px;overflow:hidden;border:1px solid var(--border-light);margin-bottom:8px;background:#0f172a;">
          <img src="${esc(customThumb)}" alt="${esc((r && r.title) || 'Referensi')}" onclick="event.stopPropagation();Views.previewContentImage('${esc(customThumb)}')" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block;cursor:pointer;" title="Klik untuk perbesar tampilan"/>
          ${meta ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="position:absolute;left:8px;bottom:8px;background:rgba(15,23,42,0.82);color:#fff;padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:700;max-width:calc(100% - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-decoration:none;">🔗 ${esc(meta.platform)} • ${esc(meta.handle)} ↗</a>` : ''}
        </div>
      `;
    }
    const cardInner = `
      <div style="display:flex;width:100%;height:100%;padding:12px 14px;flex-direction:column;justify-content:space-between;background:${meta.bg};color:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span style="display:inline-block;background:rgba(255,255,255,0.2);padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:700;">${esc(meta.platform)}</span>
          <small style="opacity:.85;font-size:10.5px;">Buka ↗</small>
        </div>
        <div>
          <strong style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(meta.handle)}</strong>
          <small style="opacity:.85;font-size:11px;">Klik untuk lihat profil kampus ↗</small>
        </div>
      </div>
    `;
    if (isSocial) {
      return `
        <a href="${esc(href)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="display:block;height:104px;border-radius:8px;overflow:hidden;border:1px solid var(--border-light);margin-bottom:8px;text-decoration:none;" title="Buka ${esc(href)}">
          ${cardInner}
        </a>
      `;
    }
    const mshotUrl = 'https://s0.wp.com/mshots/v1/' + encodeURIComponent(href) + '?w=600';
    return `
      <a href="${esc(href)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="display:block;position:relative;height:112px;border-radius:8px;overflow:hidden;border:1px solid var(--border-light);margin-bottom:8px;background:${meta.bg};text-decoration:none;color:#fff;" title="Buka ${esc(href)}">
        <img src="${esc(mshotUrl)}" alt="${esc((r && r.title) || meta.platform)}" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block;background:#fff;"/>
        <div style="display:none;width:100%;height:100%;">${cardInner}</div>
        <span style="position:absolute;left:8px;bottom:8px;background:rgba(15,23,42,0.82);color:#fff;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700;max-width:calc(100% - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🔗 ${esc(meta.platform)} • ${esc(meta.handle)} ↗</span>
      </a>
    `;
  }

  function renderResGridHtml(list) {
    return (list || getFilteredResources()).map(r => `
      <div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="pill pill-info">${esc(r.resourceType || r.type)}</span>
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.toggleResourceFav('${esc(r.id)}')">${r.favorite ? '★' : '☆'}</button>
          </div>
          <h3 style="margin:0 0 6px;font-size:15.5px;cursor:pointer;" onclick="Views.openResourceModal('${esc(r.id)}')">${esc(r.title)}</h3>
          ${renderResourceThumbHtml(r)}
          <p style="margin:0;font-size:12.5px;color:var(--text-secondary);white-space:pre-line;max-height:90px;overflow:hidden;">${esc(r.content || '-')}</p>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-light);">
          <small style="color:var(--text-muted);">${esc(r.tags || '-')}</small>
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.openResourceModal('${esc(r.id)}')">Buka / Edit</button>
        </div>
      </div>
    `).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;padding:30px;color:var(--text-muted);">Belum ada resource.</div>';
  }

  window.Views.dam = function () {
    const resList = getFilteredResources();
    const cats = ['Semua', 'Bank Foto Kegiatan Kampus', 'Bank Foto Kegiatan Mahasiswa', 'Bank Video', 'Bank Logo', 'Template Desain'];
    const damItems = (Store.data.dam || []).filter(x => _damCat === 'Semua' || x.kategori === _damCat);

    return `
      <div class="container">
        ${mediaSubNav('dam')}

        <div class="page-header">
          <div>
            <div class="page-eyebrow">NOTES, PROMPT &amp; REPOSITORI ASET</div>
            <h1 class="page-title">Resources &amp; Digital Asset (DAM)</h1>
            <p class="page-sub">Simpan catatan, AI prompt, formula copywriting, brand profile, serta repositori aset media kampus.</p>
          </div>
          <div class="page-actions">
            ${_resTab === 'dam' ? `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openDamAssetModal()">${icon('plus')} Tambah Digital Aset</button>` : `<button type="button" class="btn btn-gold btn-sm" onclick="Views.openResourceModal()">${icon('plus')} Tambah Resource</button>`}
          </div>
        </div>

        <div class="tab-bar mb-16">
          <button type="button" id="resTabCountBtn" class="tab-btn ${_resTab === 'resources' ? 'active' : ''}" onclick="Views.setResTab('resources')">Resources &amp; Notes (${resList.length})</button>
          <button type="button" class="tab-btn ${_resTab === 'dam' ? 'active' : ''}" onclick="Views.setResTab('dam')">Digital Asset Kampus (${damItems.length})</button>
        </div>

        ${_resTab === 'resources' ? `
          <div class="pv-toolbar">
            <input type="search" class="input pv-search" placeholder="Cari judul, isi catatan, tags..." value="${esc(_resF.q)}" oninput="Views.setResFilter('q', this.value)" />
            <select class="select" onchange="Views.setResFilter('kind', this.value)">
              <option value="">Semua tipe</option>
              <option value="Notes" ${_resF.kind === 'Notes' ? 'selected' : ''}>Notes</option>
              <option value="Resources" ${_resF.kind === 'Resources' ? 'selected' : ''}>Resources</option>
            </select>
            <select class="select" onchange="Views.setResFilter('cat', this.value)">
              <option value="">Semua kategori</option>
              ${RES_CATS.map(c => `<option value="${esc(c)}" ${_resF.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
            <select class="select" onchange="Views.setResFilter('fav', this.value)">
              <option value="">Semua</option>
              <option value="yes" ${_resF.fav === 'yes' ? 'selected' : ''}>★ Favorit</option>
            </select>
          </div>

          <div id="resGridContainer" class="grid grid-3">
            ${renderResGridHtml(resList)}
          </div>
        ` : `
          <div class="tab-bar mb-16">
            ${cats.map(c => `<button type="button" class="tab-btn ${_damCat === c ? 'active' : ''}" onclick="Views.setDamCat('${c}')">${c}</button>`).join('')}
          </div>
          <div class="grid grid-4">
            ${damItems.map(a => {
              const isFolder = a.format === 'Folder' || (!String(a.file_url || '').startsWith('data:') && String(a.file_url || '').includes('drive.google.com/drive/folders'));
              const isImg = !isFolder && (String(a.file_url || '').startsWith('data:image/') || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(String(a.file_url || '')));
              const driveIdMatch = String(a.file_url || '').match(/\/d\/([a-zA-Z0-9_-]+)/) || String(a.file_url || '').match(/[?&]id=([a-zA-Z0-9_-]+)/);
              const imgSrc = isImg ? a.file_url : (!isFolder && driveIdMatch ? `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w600` : '');
              const safeUrl = esc(a.file_url || '#');
              return `
              <div class="card card-hover" style="padding:0;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;">
                <div>
                  <div style="height:${isFolder ? '140px' : '190px'};position:relative;background:${isFolder ? 'linear-gradient(135deg,#0B2945,#1E3A5F)' : '#0f172a'};color:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                    ${isFolder ? `
                      <a href="${safeUrl}" target="_blank" rel="noopener" style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;color:#fff;text-decoration:none;padding:12px;">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" fill="rgba(245,158,11,0.2)"/></svg>
                        <div style="font-size:11px;opacity:.9;margin-top:6px;font-weight:600;">Folder Google Drive</div>
                      </a>
                      <span class="pill" style="position:absolute;top:10px;left:10px;background:rgba(15,23,42,0.72);color:#fff;font-size:11px;">Folder</span>
                    ` : (imgSrc ? `
                      <a href="javascript:void(0)" onclick="Views.previewDamImage('${esc(imgSrc)}', '${esc(a.judul)}', '${safeUrl}')" style="display:block;width:100%;height:100%;cursor:zoom-in;">
                        <img src="${esc(imgSrc)}" alt="${esc(a.judul)}" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.style.display='none'"/>
                      </a>
                    ` : `
                      <a href="${safeUrl}" target="_blank" rel="noopener" style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;color:#fff;text-decoration:none;padding:12px;">
                        <div style="font-size:32px;line-height:1;">📄</div>
                        <div style="font-size:11px;opacity:.85;margin-top:6px;">${esc(a.ukuran || 'File')}</div>
                      </a>
                    `)}
                    ${Store.canDelete() ? `<button type="button" title="Hapus" onclick="Views.deleteDamAsset('${esc(a.id)}')" style="position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:999px;border:none;background:rgba(220,38,38,0.88);color:#fff;cursor:pointer;font-weight:700;line-height:1;">×</button>` : ''}
                  </div>
                  <div style="padding:12px 14px;">
                    <h3 style="margin:0 0 4px;font-size:14px;line-height:1.35;">${esc(a.judul)}</h3>
                    <small style="color:var(--text-secondary);">${esc(a.kategori)}${a.kegiatan ? ' • ' + esc(a.kegiatan) : ''}</small>
                  </div>
                </div>
                <div style="padding:10px 14px;border-top:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <small style="color:var(--text-muted);">${esc(a.ukuran || (isFolder ? 'Drive' : ''))}</small>
                  <div style="display:flex;gap:6px;">
                    ${a.file_url ? `<a href="${safeUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-xs" style="text-decoration:none;">${isFolder ? 'Buka Folder' : 'Buka'}</a>` : ''}
                    ${!isFolder && a.file_url ? `<a href="${safeUrl}" download="${esc(a.judul || 'aset')}" class="btn btn-gold btn-xs" style="text-decoration:none;">${icon('download')} Unduh</a>` : ''}
                  </div>
                </div>
              </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  };

  window.Views.setResTab = function (t) { _resTab = t; App.rerenderActive(); };
  window.Views.setResFilter = function (k, v) {
    _resF[k] = v;
    const gridEl = document.getElementById('resGridContainer');
    if (gridEl) {
      const list = getFilteredResources();
      gridEl.innerHTML = renderResGridHtml(list);
      const tabBtn = document.getElementById('resTabCountBtn');
      if (tabBtn) tabBtn.textContent = 'Resources & Notes (' + list.length + ')';
      return;
    }
    App.rerenderActive();
  };
  window.Views.setDamCat = function (c) { _damCat = c; App.rerenderActive(); };
  window.Views.toggleResourceFav = function (id) {
    let fav = false;
    Store.mutate(function (s) {
      const it = (s.mediaData.resources || []).find(x => x.id === id);
      if (it) { it.favorite = !it.favorite; fav = it.favorite; }
    });
    App.rerenderActive();
    API.call('media.toggleResourceFav', { id: id, favorite: fav }).catch(function () {});
  };

  // ==========================================================================
  // 7. MEDIA ANALYTICS (Filter, KPI + Target, Tren, Platform/Campaign, Top/Bottom 5)
  // ==========================================================================
  let _anF = { camp: '', acc: '', plat: '', from: '', to: '' };
  let _anGran = (function () {
    try {
      const v = localStorage.getItem('simhumas:an_gran');
      return (v === 'day' || v === 'week' || v === 'month') ? v : 'month';
    } catch (_) { return 'month'; }
  })();
  let _anTab = (function () {
    try {
      const v = localStorage.getItem('simhumas:an_tab');
      return (v === 'overview' || v === 'profiles') ? v : 'overview';
    } catch (_) { return 'overview'; }
  })(); // 'overview' | 'profiles'

  window.Views.analytics = function () {
    const d = md();
    const s = mSet();
    // Karya non-sosial media (mis. Desain & Cetak: sertifikat, banner) tidak masuk Media Analytics
    const NON_SOCIAL_PLAT = ['Desain & Cetak'];
    const NON_SOCIAL_ACC = ['Internal Kampus / Cetak'];
    const anPlatforms = (s.platforms || []).filter(p => NON_SOCIAL_PLAT.indexOf(p) === -1);
    const anAccounts = (s.accounts || []).filter(a => NON_SOCIAL_ACC.indexOf(a) === -1);
    const profiles = d.profiles || [];
    const snapshots = d.snapshots || [];
    const rows = (d.contents || []).filter(c => {
      if (NON_SOCIAL_PLAT.indexOf(c.platform) > -1 || NON_SOCIAL_ACC.indexOf(c.account) > -1) return false;
      if (_anF.camp && c.campaignId !== _anF.camp) return false;
      if (_anF.acc && c.account !== _anF.acc) return false;
      if (_anF.plat && c.platform !== _anF.plat) return false;
      if (_anF.from && c.date && c.date < _anF.from) return false;
      if (_anF.to && c.date && c.date > _anF.to) return false;
      return true;
    });

    const pub = rows.filter(c => c.status === 'published' || c.reach > 0);
    const totReach = pub.reduce((a, c) => a + (Number(c.reach) || 0), 0);
    const totLikes = pub.reduce((a, c) => a + (Number(c.likes) || 0), 0);
    const totComm = pub.reduce((a, c) => a + (Number(c.comments) || 0), 0);
    const totShare = pub.reduce((a, c) => a + (Number(c.shares) || 0), 0);
    const totSave = pub.reduce((a, c) => a + (Number(c.saves) || 0), 0);
    const totEng = totLikes + totComm + totShare + totSave;
    const avgEr = totReach > 0 ? ((totEng / totReach) * 100) : 0;

    // Target akun
    const targetAcc = _anF.acc || anAccounts[0] || s.accounts[0];
    const tgt = (d.extra && d.extra.targets && d.extra.targets[targetAcc]) || { posts: 12, reach: 300000, er: 4.0 };

    // Tren Views
    const bucket = {};
    pub.forEach(c => {
      const dt = c.date || todayIso();
      let k = dt.slice(0, 7);
      if (_anGran === 'day') k = dt;
      else if (_anGran === 'week') k = dt.slice(0, 7) + '-W' + Math.ceil(Number(dt.slice(8, 10)) / 7);
      bucket[k] = (bucket[k] || 0) + (Number(c.reach) || 0);
    });
    const trendKeys = Object.keys(bucket).sort();
    const maxTrend = Math.max(1, ...Object.values(bucket));

    // Per Platform, Campaign, Format, Pillar
    const platEng = {}, platCnt = {}, campEng = {}, fmtStats = {}, pilStats = {};
    pub.forEach(c => {
      const p = c.platform || 'Lainnya';
      platEng[p] = (platEng[p] || 0) + engOf(c);
      platCnt[p] = (platCnt[p] || 0) + 1;
      const cn = campName(c.campaignId);
      campEng[cn] = (campEng[cn] || 0) + engOf(c);
      const fm = c.type || 'Lainnya';
      if (!fmtStats[fm]) fmtStats[fm] = { cnt: 0, reach: 0, eng: 0 };
      fmtStats[fm].cnt++; fmtStats[fm].reach += Number(c.reach) || 0; fmtStats[fm].eng += engOf(c);
      const pl = c.pillar || 'Umum';
      if (!pilStats[pl]) pilStats[pl] = { cnt: 0, reach: 0, eng: 0 };
      pilStats[pl].cnt++; pilStats[pl].reach += Number(c.reach) || 0; pilStats[pl].eng += engOf(c);
    });

    const bestPlat = Object.keys(platEng).sort((a, b) => platEng[b] - platEng[a])[0] || '—';

    // Evaluasi status konten (Winning >=6%, Good >=3%, Optimasi >=1%, Stop <1%)
    const evalCounts = { winning: 0, good: 0, opt: 0, stop: 0 };
    pub.forEach(c => {
      const e = erOf(c);
      if (e >= 6) evalCounts.winning++;
      else if (e >= 3) evalCounts.good++;
      else if (e >= 1) evalCounts.opt++;
      else evalCounts.stop++;
    });

    // Konsistensi produksi
    const today = todayIso();
    const scheduledAll = rows.filter(c => c.date);
    const lateAll = rows.filter(c => c.date && c.date < today && c.status !== 'published');
    const noUrlAll = pub.filter(c => !c.publishedUrl);
    const konsPct = scheduledAll.length ? Math.round((pub.length / scheduledAll.length) * 100) : 0;

    // Heatmap waktu posting (Hari x Slot Jam) — hanya hitung konten dengan Jam Tayang Aktual
    const heat = {};
    const dayLbls = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    let heatFilledCount = 0;
    pub.forEach(c => {
      if (!c.date || !c.time) return;
      const tmMatch = String(c.time).trim().match(/^(\d{1,2}):(\d{2})/);
      if (!tmMatch) return;
      heatFilledCount++;
      const dt = new Date(c.date + 'T08:00:00');
      const dIdx = isNaN(dt.getTime()) ? 1 : dt.getDay();
      const hr = Number(tmMatch[1]);
      const slot = hr < 11 ? 'Pagi' : hr < 15 ? 'Siang' : hr < 18 ? 'Sore' : 'Malam';
      const hk = dayLbls[dIdx] + '|' + slot;
      if (!heat[hk]) heat[hk] = { cnt: 0, erSum: 0 };
      heat[hk].cnt++; heat[hk].erSum += erOf(c);
    });
    const heatMissingCount = Math.max(0, pub.length - heatFilledCount);

    const sortedByEr = pub.slice().sort((a, b) => erOf(b) - erOf(a));
    const sortedByViews = pub.slice().sort((a, b) => (Number(b.reach) || 0) - (Number(a.reach) || 0));
    const recentFirst = pub.slice().sort((a, b) => String(b.date || b.created_at || '').localeCompare(String(a.date || a.created_at || '')) || (Number(b.reach) || 0) - (Number(a.reach) || 0));
    const recentPub = pub.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const top5 = sortedByEr.slice(0, 5);
    const bottom5 = sortedByEr.slice().reverse().slice(0, 5);

    // SVG Line chart path untuk Tren Views (Meta style)
    const svgW = 640, svgH = 140;
    const pts = trendKeys.map((k, i) => {
      const x = trendKeys.length > 1 ? Math.round((i / (trendKeys.length - 1)) * (svgW - 40) + 20) : svgW / 2;
      const y = Math.round(svgH - 22 - ((bucket[k] / maxTrend) * (svgH - 42)));
      return { x, y, k, v: bucket[k] };
    });
    const linePath = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x + ' ' + p.y).join(' ');

    // Temuan & Rekomendasi otomatis
    const topFmt = Object.keys(fmtStats).sort((a, b) => fmtStats[b].reach - fmtStats[a].reach)[0];
    const findings = [];
    const recs = [];
    if (pub.length === 0) {
      findings.push('Belum ada konten tayang dengan data performa pada filter ini.');
      recs.push('Sinkronkan akun Meta/YouTube, impor CSV insight, atau isi angka reach & interaksi pada konten yang sudah tayang.');
    } else {
      findings.push(`Total ${pub.length} konten menghasilkan ${fmtNum(totReach)} views/reach dengan rata-rata ER ${avgEr.toFixed(2)}%.`);
      if (topFmt) findings.push(`Format paling efektif: ${topFmt} (${fmtNum(fmtStats[topFmt].reach)} reach dari ${fmtStats[topFmt].cnt} konten).`);
      if (evalCounts.winning > 0) recs.push(`Duplikasi pola dari ${evalCounts.winning} konten berstatus Winning (ER ≥ 6%) untuk jadwal bulan depan.`);
      if (lateAll.length > 0) recs.push(`Ada ${lateAll.length} konten melewati jadwal tayang — tinjau ulang alur persetujuan di Kalender Konten.`);
      if (!recs.length) recs.push('Pertahankan konsistensi jam tayang & tingkatkan CTA save/share untuk menaikkan ER.');
    }
    if (API.isLive && Store.isInternal() && profiles.length) {
      setTimeout(function () { if (typeof Views.autoSyncProfilesIfNeeded === 'function') Views.autoSyncProfilesIfNeeded(); }, 60);
    }

    return `
      <div class="container">
        ${mediaSubNav('analytics')}

        <div class="page-header">
          <div>
            <div class="page-eyebrow">PERFORMA &amp; EVALUASI</div>
            <h1 class="page-title">Media Analytics</h1>
            <p class="page-sub">ER (Engagement Rate) = (Like + Komentar + Share + Save) ÷ Reach/View.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="Views.openTargetModal()">${icon('target')} Target Akun</button>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.openSocialProfileModal()">${icon('plus')} Daftarkan Link Sosmed</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">${icon('printer')} Export Laporan PDF</button>
          </div>
        </div>

        <div class="tab-bar mb-16 no-print">
          <button type="button" class="tab-btn ${_anTab === 'overview' ? 'active' : ''}" onclick="Views.setAnTab('overview')">Analisis Konten &amp; Performa</button>
          <button type="button" class="tab-btn ${_anTab === 'profiles' ? 'active' : ''}" onclick="Views.setAnTab('profiles')">Profil Sosmed Terpantau &amp; Rekap Tgl 1 (${profiles.length})</button>
        </div>

        ${_anTab === 'profiles' ? `
          <div class="card mb-24" style="border-left:4px solid var(--gold);display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
            <div>
              <span class="pill pill-gold">OTOMATIS TIAP TANGGAL 1 (08:00 WIB)</span>
              <h3 style="margin:6px 0 2px;font-size:16px;">Analisis Bulanan Profil Sosmed Terdaftar</h3>
              <small style="color:var(--text-secondary);">Daftarkan link profil sosmed sekali saja. Setiap tanggal 1, sistem GAS otomatis merekap performa bulan lalu &amp; mengirim ringkasan ke email unit. Anda juga bisa impor CSV ekspor Meta/TikTok/YouTube kapan saja.</small>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="Views.runMonthlyAuditNow()">${icon('refresh')} Jalankan Rekap Sekarang</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="Views.openSocialProfileModal()">${icon('plus')} Tambah Link Profil</button>
            </div>
          </div>

          <div class="grid grid-3 mb-24">
            ${profiles.map(pr => `
              <div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span class="pill pill-navy">${esc(pr.platform)}</span>
                    <span class="pill pill-ok">${esc(pr.status || 'Aktif')}</span>
                  </div>
                  <h3 style="margin:0 0 2px;font-size:16px;">${esc(pr.handle)}</h3>
                  <small style="color:var(--text-muted);display:block;margin-bottom:6px;">${esc(pr.nama_akun || pr.handle)}</small>
                  ${(pr.platform === 'Instagram' || pr.platform === 'Facebook') ? (pr.meta_id
                    ? `<small style="display:inline-block;background:var(--bg-subtle);padding:2px 7px;border-radius:6px;font-size:10.5px;color:var(--text-secondary);margin-bottom:6px;">Meta ID: <code>${esc(pr.meta_id)}</code></small><br/>`
                    : `<small style="display:inline-block;background:var(--err-bg);color:var(--err-text);padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:700;margin-bottom:6px;">⚠ Meta ID belum diisi — klik Edit</small><br/>`) : ''}
                  <a href="${esc(pr.url)}" target="_blank" rel="noopener" style="font-size:12px;color:var(--navy);text-decoration:underline;word-break:break-all;">${esc(pr.url)}</a>
                  <div class="grid grid-2" style="margin-top:12px;padding:10px;background:var(--bg-subtle);border-radius:8px;">
                    <div><small style="color:var(--text-muted);display:block;">Followers</small><strong class="tabular">${fmtNum(pr.followers)}</strong></div>
                    <div><small style="color:var(--text-muted);display:block;">Total Views/Reach</small><strong class="tabular">${fmtNum(pr.total_views)}</strong></div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border-light);">
                  <button type="button" class="btn btn-navy btn-xs" onclick="Views.syncSocialProfile('${esc(pr.id)}')">${icon('refresh')} Sinkron</button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.openSocialProfileModal('${esc(pr.id)}')">Edit</button>
                  <label class="btn btn-outline btn-xs" style="cursor:pointer;margin:0;">
                    📥 Import CSV
                    <input type="file" accept=".csv" hidden onchange="Views.importSocialCsv('${esc(pr.id)}', this)" />
                  </label>
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.openSnapshotModal('${esc(pr.id)}')">+ Snapshot</button>
                  <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteSocialProfile('${esc(pr.id)}')" style="margin-left:auto;">Hapus</button>
                </div>
              </div>
            `).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;padding:30px;color:var(--text-muted);">Belum ada link profil sosmed yang didaftarkan.</div>'}
          </div>

          <div class="card">
            <div class="sec-head">
              <div><h2 class="sec-title">Riwayat Snapshot Analisis Bulanan (${snapshots.length})</h2><small style="color:var(--text-muted);">Rekap otomatis tiap tanggal 1, hasil import CSV, atau input manual.</small></div>
              <button type="button" class="btn btn-outline btn-xs" onclick="App.exportCSV('snapshot-bulanan-sosmed.csv', Store.data.mediaData.snapshots)">${icon('download')} Unduh CSV</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Bulan</th><th>Akun &amp; Platform</th><th style="text-align:right;">Followers</th><th style="text-align:right;">Reach/Views</th><th style="text-align:right;">Engagement</th><th style="text-align:right;">ER</th><th style="text-align:right;">Konten</th><th>Sumber</th></tr></thead>
                <tbody>
                  ${snapshots.slice().sort((a, b) => String(b.bulan).localeCompare(String(a.bulan))).map(sn => `
                    <tr>
                      <td class="tabular"><strong>${esc(sn.bulan)}</strong></td>
                      <td><strong>${esc(sn.handle)}</strong><small style="display:block;color:var(--text-muted);">${esc(sn.platform)} • Top: ${esc(sn.top_content || '-')}</small>${sn.catatan ? `<small style="display:block;color:var(--text-secondary);font-size:11px;">${esc(sn.catatan)}</small>` : ''}</td>
                      <td class="tabular" style="text-align:right;">${fmtNum(sn.followers)}</td>
                      <td class="tabular" style="text-align:right;">${fmtNum(sn.reach)}</td>
                      <td class="tabular" style="text-align:right;">${fmtNum(sn.engagement)}</td>
                      <td class="tabular" style="text-align:right;color:var(--ok-text);font-weight:700;">${Number(sn.er_persen || 0).toFixed(2)}%</td>
                      <td class="tabular" style="text-align:right;">${sn.total_posts || 0}</td>
                      <td><span class="pill pill-info">${esc(sn.sumber || '-')}</span></td>
                    </tr>
                  `).join('') || '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada snapshot bulanan.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        ` : `

        <div class="pv-toolbar">
          <select class="select" onchange="Views.setAnFilter('camp', this.value)"><option value="">Semua campaign</option>${(d.campaigns || []).map(c => `<option value="${esc(c.id)}" ${_anF.camp === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
          <select class="select" onchange="Views.setAnFilter('acc', this.value)"><option value="">Semua akun</option>${anAccounts.map(a => `<option value="${esc(a)}" ${_anF.acc === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
          <select class="select" onchange="Views.setAnFilter('plat', this.value)"><option value="">Semua platform</option>${anPlatforms.map(p => `<option value="${esc(p)}" ${_anF.plat === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
          <input type="date" class="input" value="${esc(_anF.from)}" onchange="Views.setAnFilter('from', this.value)" title="Dari tanggal" />
          <input type="date" class="input" value="${esc(_anF.to)}" onchange="Views.setAnFilter('to', this.value)" title="Sampai tanggal" />
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.resetAnFilter()">Reset</button>
        </div>

        <!-- 5 KPI Cards ala Publivia -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;margin-bottom:20px;">
          <div class="card card-navy" style="padding:16px;"><span class="stat-label" style="color:rgba(255,255,255,0.75);">KONTEN TAYANG</span><div class="stat-val tabular" style="color:#fff;">${pub.length}</div><small style="color:var(--gold);">Target: ${tgt.posts}/bln</small></div>
          <div class="card stat-card"><span class="stat-label">TOTAL REACH / VIEW</span><div class="stat-val tabular">${fmtNum(totReach)}</div><small style="color:var(--text-muted);">Target: ${fmtNum(tgt.reach)}</small></div>
          <div class="card stat-card"><span class="stat-label">TOTAL INTERAKSI</span><div class="stat-val tabular">${fmtNum(totEng)}</div><small style="color:var(--text-muted);">Like • Komen • Share • Save</small></div>
          <div class="card stat-card" style="border-top:3px solid var(--gold);"><span class="stat-label">RATA-RATA ER</span><div class="stat-val tabular" style="color:var(--ok-text);">${avgEr.toFixed(2)}%</div><small style="color:var(--text-muted);">Target ER: ${tgt.er}%</small></div>
          <div class="card stat-card"><span class="stat-label">PLATFORM TERBAIK</span><div class="stat-val" style="font-size:20px;">${esc(bestPlat)}</div><small style="color:var(--text-muted);">Engagement tertinggi</small></div>
        </div>

        <!-- Tren Views (Meta Line Chart + Breakdown) -->
        <div class="card mb-24">
          <div class="sec-head">
            <h2 class="sec-title">Tren Views / Content Overview</h2>
            <div class="tab-bar">
              <button type="button" class="tab-btn ${_anGran === 'day' ? 'active' : ''}" onclick="Views.setAnGran('day')">Harian</button>
              <button type="button" class="tab-btn ${_anGran === 'week' ? 'active' : ''}" onclick="Views.setAnGran('week')">Mingguan</button>
              <button type="button" class="tab-btn ${_anGran === 'month' ? 'active' : ''}" onclick="Views.setAnGran('month')">Bulanan</button>
            </div>
          </div>
          ${pts.length ? `
            <div style="overflow-x:auto;">
              <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;max-height:170px;display:block;">
                <line x1="16" y1="${svgH - 22}" x2="${svgW - 16}" y2="${svgH - 22}" stroke="var(--border)" stroke-width="1"/>
                <path d="${linePath}" fill="none" stroke="var(--navy)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                ${pts.map(p => `
                  <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="var(--gold)" stroke="var(--navy)" stroke-width="2"/>
                  <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-primary)">${fmtNum(p.v)}</text>
                  <text x="${p.x}" y="${svgH - 6}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${esc(p.k)}</text>
                `).join('')}
              </svg>
            </div>
          ` : '<div style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada data views pada filter ini.</div>'}
        </div>

        <!-- Recent Content & Top Content by Views (Kartu Visual ala Meta Business Suite) -->
        <div class="card mb-24">
          <div class="sec-head">
            <div><h2 class="sec-title">Recent &amp; Top Content by Views</h2><small style="color:var(--text-muted);">Klik kartu konten untuk update metrik (Upload / Ctrl+V screenshot). <strong>Wajib update 7 hari pasca upload.</strong></small></div>
            <a href="#/media-kalender" class="btn btn-outline btn-xs">Lihat Semua Konten</a>
          </div>
          <div style="display:flex;gap:12px;overflow-x:auto;padding-bottom:8px;">
            ${recentFirst.slice(0, 8).map(c => {
              const hasMetrics = !!(c.metrics_updated_at || Number(c.reach || 0) > 0 || Number(c.likes || 0) > 0);
              const daysSince = c.date ? Math.floor((Date.now() - new Date(c.date + 'T00:00:00').getTime()) / 86400000) : 0;
              const isOverdueH7 = !hasMetrics && c.date && daysSince >= 7;
              const badgeBg = hasMetrics ? 'var(--ok-bg)' : (isOverdueH7 ? 'var(--err-bg)' : 'var(--bg-subtle)');
              const badgeCol = hasMetrics ? 'var(--ok-text)' : (isOverdueH7 ? 'var(--err-text)' : 'var(--warn-text)');
              const badgeTxt = c.metrics_updated_at
                ? '✅ Update: ' + esc(c.metrics_updated_at)
                : (hasMetrics ? '✅ Metrik terisi' : (isOverdueH7 ? '🔴 Terlambat Update H+' + daysSince : '🕒 Wajib update H+7 pasca upload'));
              const pub = String(c.publishedUrl || '').trim();
              const autoThumb = resolveContentThumb(c);
              const fbThumb = resolvePublishedThumb(c);
              const onErrAttr = (fbThumb && fbThumb !== autoThumb)
                ? `onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${esc(fbThumb)}';return;}this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';"`
                : `onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';"`;
              return `
              <div onclick="Views.openMetricUpdateModal('${esc(c.id)}')" style="min-width:218px;max-width:218px;border:1px solid var(--border-light);border-radius:12px;overflow:hidden;background:var(--bg-surface);cursor:pointer;flex-shrink:0;">
                <div style="height:110px;background:linear-gradient(135deg,#0B2945,#1A4B7A);color:#fff;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                  ${autoThumb ? `<img src="${esc(autoThumb)}" referrerpolicy="no-referrer" alt="" style="width:100%;height:100%;object-fit:cover;" ${onErrAttr}/>` : ''}
                  <strong style="font-size:12px;padding:10px;text-align:center;display:${autoThumb ? 'none' : 'flex'};align-items:center;justify-content:center;">${esc(c.type || 'Konten')}</strong>
                  <span class="pill pill-gold" style="position:absolute;top:8px;left:8px;font-size:10px;">${esc(c.platform)}</span>
                  ${pub ? `<a href="${esc(pub)}" target="_blank" rel="noopener" onclick="event.stopPropagation();" style="position:absolute;top:8px;right:8px;font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,0.6);color:#fff;font-weight:700;">↗ Post</a>` : ''}
                </div>
                <div style="padding:10px;">
                  <div style="font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:3px;">${esc(c.title)}</div>
                  <small style="color:var(--text-muted);display:block;font-size:11px;margin-bottom:8px;">${esc(c.date || '-')} ${esc(c.time || '')}</small>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11.5px;color:var(--text-secondary);margin-bottom:8px;">
                    <span>👁 ${fmtNum(c.reach)}</span>
                    <span>❤ ${fmtNum(c.likes)}</span>
                    <span>💬 ${fmtNum(c.comments)}</span>
                    <span>↗ ${fmtNum(c.shares)}</span>
                  </div>
                  <div style="font-size:10.5px;font-weight:700;padding:4px 7px;border-radius:6px;background:${badgeBg};color:${badgeCol};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${badgeTxt}
                  </div>
                </div>
              </div>
            `; }).join('') || '<div style="padding:20px;color:var(--text-muted);">Belum ada konten tayang.</div>'}
          </div>
        </div>

        <!-- Komposisi Interaksi & Porsi Platform -->
        <div class="grid grid-2 mb-24">
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:12px;">Komposisi Interaksi</h2>
            ${[['Likes', totLikes, '#0B2945'], ['Komentar', totComm, '#087E85'], ['Share', totShare, '#D97706'], ['Save', totSave, '#15803D']].map(it => {
              const pct = totEng > 0 ? Math.round((it[1] / totEng) * 100) : 0;
              return `
                <div style="margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><strong>${it[0]}</strong><span class="tabular">${fmtNum(it[1])} (${pct}%)</span></div>
                  <div class="pv-prog-bar"><i style="width:${pct}%;background:${it[2]};"></i></div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:12px;">Porsi Konten &amp; Format Teratas</h2>
            ${Object.keys(fmtStats).map(fm => {
              const mx = Math.max(1, ...Object.values(fmtStats).map(x => x.cnt));
              return `
                <div style="margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><strong>${esc(fm)}</strong><span class="tabular">${fmtStats[fm].cnt} konten • ${fmtNum(fmtStats[fm].reach)} reach</span></div>
                  <div class="pv-prog-bar"><i style="width:${Math.round((fmtStats[fm].cnt / mx) * 100)}%;background:var(--gold);"></i></div>
                </div>
              `;
            }).join('') || '<small style="color:var(--text-muted);">Belum ada data format.</small>'}
          </div>
        </div>

        <!-- Performa per Format & Performa per Pillar -->
        <div class="grid grid-2 mb-24">
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:10px;">Performa per Format</h2>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Format</th><th style="text-align:right;">Konten</th><th style="text-align:right;">Reach/View</th><th style="text-align:right;">ER</th></tr></thead>
                <tbody>
                  ${Object.keys(fmtStats).map(fm => {
                    const st = fmtStats[fm];
                    const er = st.reach > 0 ? ((st.eng / st.reach) * 100).toFixed(2) : '0.00';
                    return `<tr><td><strong>${esc(fm)}</strong></td><td class="tabular" style="text-align:right;">${st.cnt}</td><td class="tabular" style="text-align:right;">${fmtNum(st.reach)}</td><td class="tabular" style="text-align:right;color:var(--ok-text);font-weight:700;">${er}%</td></tr>`;
                  }).join('') || '<tr><td colspan="4">Belum ada data.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:10px;">Performa per Pillar</h2>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Pillar</th><th style="text-align:right;">Konten</th><th style="text-align:right;">Reach/View</th><th style="text-align:right;">ER</th></tr></thead>
                <tbody>
                  ${Object.keys(pilStats).map(pl => {
                    const st = pilStats[pl];
                    const er = st.reach > 0 ? ((st.eng / st.reach) * 100).toFixed(2) : '0.00';
                    return `<tr><td><strong>${esc(pl)}</strong></td><td class="tabular" style="text-align:right;">${st.cnt}</td><td class="tabular" style="text-align:right;">${fmtNum(st.reach)}</td><td class="tabular" style="text-align:right;color:var(--ok-text);font-weight:700;">${er}%</td></tr>`;
                  }).join('') || '<tr><td colspan="4">Belum ada data.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Heatmap Waktu Posting Terbaik -->
        <div class="card mb-24">
          <div class="sec-head"><h2 class="sec-title">Waktu Posting Terbaik (Heatmap ER)</h2><small style="color:var(--text-muted);">Berdasarkan jam tayang aktual (${heatFilledCount} konten terisi${heatMissingCount ? ' • ' + heatMissingCount + ' belum isi jam tayang' : ''})</small></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Slot</th>${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<th style="text-align:center;">${d}</th>`).join('')}</tr></thead>
              <tbody>
                ${['Pagi', 'Siang', 'Sore', 'Malam'].map(sl => `
                  <tr>
                    <td><strong>${sl}</strong></td>
                    ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(dy => {
                      const cell = heat[dy + '|' + sl];
                      const avg = cell ? (cell.erSum / cell.cnt).toFixed(1) : '';
                      const bg = cell ? 'background:var(--ok-bg);color:var(--ok-text);font-weight:700;' : 'color:var(--text-muted);';
                      return `<td style="text-align:center;${bg}">${cell ? avg + '% (' + cell.cnt + ')' : '—'}</td>`;
                    }).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Konsistensi Produksi & Status Evaluasi Konten -->
        <div class="grid grid-2 mb-24">
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:10px;">Konsistensi Produksi</h2>
            <div style="font-size:22px;font-weight:800;margin-bottom:8px;" class="tabular">${pub.length} / ${scheduledAll.length} <small style="font-size:13px;font-weight:500;color:var(--text-muted);">konten terjadwal sudah tayang (${konsPct}%)</small></div>
            <div class="pv-prog-bar" style="margin-bottom:12px;"><i style="width:${konsPct}%;"></i></div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0;"><span>Terlewat jadwal</span><strong class="tabular" style="color:var(--danger);">${lateAll.length}</strong></div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0;"><span>Tayang tanpa link publikasi</span><strong class="tabular">${noUrlAll.length}</strong></div>
          </div>
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:10px;">Status Evaluasi Konten</h2>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
              <div style="display:flex;justify-content:space-between;"><span>🟢 Winning (ER ≥ 6%)</span><strong class="tabular">${evalCounts.winning}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>🔵 Good (ER 3% – 5.9%)</span><strong class="tabular">${evalCounts.good}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>🟡 Optimasi (ER 1% – 2.9%)</span><strong class="tabular">${evalCounts.opt}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>🔴 Stop / Evaluasi (ER &lt; 1%)</span><strong class="tabular">${evalCounts.stop}</strong></div>
            </div>
          </div>
        </div>

        <div class="grid grid-2 mb-24">
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:12px;">Engagement per Platform</h2>
            ${Object.keys(platEng).map(p => {
              const mx = Math.max(1, ...Object.values(platEng));
              return `
                <div style="margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><strong>${esc(p)}</strong><span class="tabular">${fmtNum(platEng[p])}</span></div>
                  <div class="pv-prog-bar"><i style="width:${Math.round((platEng[p] / mx) * 100)}%;"></i></div>
                </div>
              `;
            }).join('') || '<small style="color:var(--text-muted);">Belum ada data.</small>'}
          </div>
          <div class="card">
            <h2 class="sec-title" style="margin-bottom:12px;">Engagement per Campaign</h2>
            ${Object.keys(campEng).map(cn => {
              const mx = Math.max(1, ...Object.values(campEng));
              return `
                <div style="margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;"><strong>${esc(cn)}</strong><span class="tabular">${fmtNum(campEng[cn])}</span></div>
                  <div class="pv-prog-bar"><i style="width:${Math.round((campEng[cn] / mx) * 100)}%;background:var(--gold);"></i></div>
                </div>
              `;
            }).join('') || '<small style="color:var(--text-muted);">Belum ada data.</small>'}
          </div>
        </div>

        <div class="grid grid-2 mb-24">
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Top 5 Konten</h2><span class="pill pill-ok">ER Tertinggi</span></div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>#</th><th>Konten</th><th>Platform</th><th style="text-align:right;">Reach</th><th style="text-align:right;">ER</th></tr></thead>
                <tbody>
                  ${top5.map((c, i) => `<tr><td>${i + 1}</td><td><strong>${esc(c.title)}</strong></td><td>${esc(c.platform)}</td><td class="tabular" style="text-align:right;">${fmtNum(c.reach)}</td><td class="tabular" style="text-align:right;color:var(--ok-text);font-weight:700;">${erOf(c).toFixed(2)}%</td></tr>`).join('') || '<tr><td colspan="5">Belum ada data.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="sec-head"><h2 class="sec-title">Bottom 5 Konten</h2><span class="pill pill-warn">Perlu Evaluasi</span></div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>#</th><th>Konten</th><th>Platform</th><th style="text-align:right;">Reach</th><th style="text-align:right;">ER</th></tr></thead>
                <tbody>
                  ${bottom5.map((c, i) => `<tr><td>${i + 1}</td><td><strong>${esc(c.title)}</strong></td><td>${esc(c.platform)}</td><td class="tabular" style="text-align:right;">${fmtNum(c.reach)}</td><td class="tabular" style="text-align:right;font-weight:700;">${erOf(c).toFixed(2)}%</td></tr>`).join('') || '<tr><td colspan="5">Belum ada data.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Temuan Utama & Rekomendasi -->
        <div class="grid grid-2">
          <div class="card"><h2 class="sec-title" style="margin-bottom:8px;">Temuan Utama</h2><ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">${findings.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
          <div class="card"><h2 class="sec-title" style="margin-bottom:8px;">Rekomendasi</h2><ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">${recs.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>
        </div>
        `}
      </div>
    `;
  };

  window.Views.setAnFilter = function (k, v) { _anF[k] = v; App.rerenderActive(); };
  window.Views.resetAnFilter = function () { _anF = { camp: '', acc: '', plat: '', from: '', to: '' }; App.rerenderActive(); };
  window.Views.setAnGran = function (g) {
    _anGran = g;
    try { localStorage.setItem('simhumas:an_gran', String(g || 'month')); } catch (_) {}
    App.rerenderActive();
  };
  window.Views.setAnTab = function (t) {
    _anTab = t;
    try { localStorage.setItem('simhumas:an_tab', String(t || 'overview')); } catch (_) {}
    App.rerenderActive();
  };

  window.Views.openSocialProfileModal = function (editId) {
    const s = mSet();
    const existing = editId ? (md().profiles || []).find(x => x.id === editId) : null;
    App.openModal(existing ? ('Edit Profil Sosmed — ' + existing.handle) : 'Daftarkan Link Profil Sosmed', `
      <form id="frmSocProf" onsubmit="Views.saveSocialProfile(event, '${esc(editId || '')}')">
        <div class="form-group">
          <label class="form-label">Link Profil Media Sosial *</label>
          <input type="url" class="input" id="spUrl" required value="${esc(existing ? existing.url : '')}" placeholder="https://instagram.com/kampus.official atau https://youtube.com/@IAIHMTV" oninput="Views.autoDetectSocialUrl(this.value)" />
          <small style="color:var(--text-muted);font-size:11.5px;">Platform &amp; @username akan terdeteksi otomatis dari link.</small>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Platform</label><select class="select" id="spPlat">${s.platforms.map(p => `<option value="${esc(p)}" ${existing && existing.platform === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Username / Handle *</label><input class="input" id="spHandle" required value="${esc(existing ? existing.handle : '')}" placeholder="@kampus.official"/></div>
        </div>
        <div class="grid grid-2">
          <div class="card" style="padding:12px;"><label class="form-label">Nama Tampilan Akun</label><input class="input" id="spName" value="${esc(existing ? (existing.nama_akun || '') : '')}" placeholder="Mis. Instagram Resmi Kampus"/></div>
          <div class="card" style="padding:12px;"><label class="form-label">Followers / Subscribers Saat Ini</label><input type="number" min="0" class="input" id="spFollowers" value="${existing ? Number(existing.followers || 0) : 0}"/></div>
        </div>
        <div class="form-group" style="margin-top:8px;">
          <label class="form-label">Meta IG Business ID / FB Page ID (Wajib untuk Sinkron Realtime Instagram)</label>
          <input class="input" id="spMetaId" value="${esc(existing ? (existing.meta_id || '') : '')}" placeholder="Contoh: 17841418550568523 (isi META_GRAPH_TOKEN di Super Admin)"/>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmSocProf').requestSubmit()">Simpan &amp; Pantau</button>`);
  };

  window.Views.autoDetectSocialUrl = function (url) {
    const u = String(url || '').trim();
    const platEl = document.getElementById('spPlat');
    const handEl = document.getElementById('spHandle');
    if (!platEl || !handEl) return;
    if (/instagram\.com/i.test(u)) platEl.value = 'Instagram';
    else if (/tiktok\.com/i.test(u)) platEl.value = 'TikTok';
    else if (/youtube\.com|youtu\.be/i.test(u)) platEl.value = 'YouTube';
    else if (/facebook\.com|fb\.com/i.test(u)) platEl.value = 'Facebook';
    else if (/threads\.net/i.test(u)) platEl.value = 'Threads';
    const m = u.match(/(?:instagram\.com|tiktok\.com|youtube\.com|facebook\.com|threads\.net)\/(@?[A-Za-z0-9._-]+)/i);
    if (m && m[1] && !/^(channel|c|user|pages)$/i.test(m[1])) {
      handEl.value = m[1].startsWith('@') ? m[1] : '@' + m[1];
    }
  };

  window.Views.saveSocialProfile = async function (e, editId) {
    e.preventDefault();
    const prev = editId ? (md().profiles || []).find(x => x.id === editId) : null;
    const item = {
      id: (prev && prev.id) || ('PRF' + Date.now().toString(36).toUpperCase()),
      url: document.getElementById('spUrl').value.trim(),
      platform: document.getElementById('spPlat').value,
      handle: document.getElementById('spHandle').value.trim(),
      nama_akun: document.getElementById('spName').value.trim() || document.getElementById('spHandle').value.trim(),
      followers: Number(document.getElementById('spFollowers').value || 0),
      meta_id: document.getElementById('spMetaId')?.value.trim() || '',
      total_views: prev ? Number(prev.total_views || 0) : 0,
      auto_mode: 'Rekap Otomatis & Realtime',
      status: 'Aktif'
    };
    Store.mutate(function (s) {
      if (!s.mediaData.profiles) s.mediaData.profiles = [];
      const idx = s.mediaData.profiles.findIndex(x => x.id === item.id);
      if (idx >= 0) s.mediaData.profiles[idx] = Object.assign({}, s.mediaData.profiles[idx], item);
      else s.mediaData.profiles.unshift(item);
    });
    _anTab = 'profiles';
    try { localStorage.setItem('simhumas:an_tab', 'profiles'); } catch (_) {}
    App.closeModal();
    App.rerenderActive();
    App.toast('Profil ' + item.handle + ' berhasil disimpan! Memulai sinkronisasi...', 'ok');
    try {
      await API.call('media.saveProfile', item);
      if ((item.platform === 'YouTube') || ((item.platform === 'Instagram' || item.platform === 'Facebook') && item.meta_id)) {
        Views.syncSocialProfile(item.id);
      }
    } catch (err) {}
  };

  let _autoSyncingProfiles = false;
  window.Views.autoSyncProfilesIfNeeded = async function () {
    if (_autoSyncingProfiles || !API.isLive || !Store.isInternal()) return;
    const list = (md().profiles || []).filter(p => p.status !== 'Nonaktif' && (p.platform === 'YouTube' || ((p.platform === 'Instagram' || p.platform === 'Facebook') && p.meta_id)));
    if (!list.length) return;
    try {
      const last = Number(localStorage.getItem('simhumas:analytics_autosync_at') || '0');
      if (last && (Date.now() - last) < 10 * 60 * 1000) return;
      localStorage.setItem('simhumas:analytics_autosync_at', String(Date.now()));
    } catch (e) {}
    _autoSyncingProfiles = true;
    try {
      const ym = todayIso().slice(0, 7);
      for (const p of list) {
        try {
          const res = await API.call('media.syncProfileNow', { id: p.id, bulan: ym, meta_id: p.meta_id || '' }, { silent: true });
          if (res && res.success && res.data) {
            Store.mutate(function (s) {
              if (!s.mediaData.snapshots) s.mediaData.snapshots = [];
              const idx = s.mediaData.snapshots.findIndex(x => x.id === res.data.id);
              if (idx >= 0) s.mediaData.snapshots[idx] = res.data;
              else s.mediaData.snapshots.unshift(res.data);
              const pr = (s.mediaData.profiles || []).find(x => x.id === p.id);
              if (pr) {
                if (res.data.followers) pr.followers = res.data.followers;
                if (res.data.reach) pr.total_views = res.data.reach;
              }
            });
          } else if (res && res.success === false) {
            App.toast('Info Sinkron ' + p.handle + ': ' + (res.message || 'Gagal dari server.'), 'warn');
          }
        } catch (e) {
          if (e && e.message) App.toast('Info Sinkron ' + p.handle + ': ' + e.message, 'warn');
        }
      }
      if (typeof API.revalidateIfStale === 'function') API.revalidateIfStale(true);
      App.rerenderActive();
    } finally {
      _autoSyncingProfiles = false;
    }
  };

  window.Views.deleteSocialProfile = function (id) {
    Store.mutate(function (s) {
      s.mediaData.profiles = (s.mediaData.profiles || []).filter(x => x.id !== id);
    });
    App.rerenderActive();
    App.toast('Profil sosmed dihapus.', 'ok');
    API.call('media.deleteProfile', { id: id }).catch(function () {});
  };

  window.Views.syncSocialProfile = async function (id) {
    const pr = (md().profiles || []).find(x => x.id === id);
    if (!pr) return;
    const ym = todayIso().slice(0, 7);
    if (API.isLive) {
      try {
        const res = await API.call('media.syncProfileNow', { id: id, bulan: ym, meta_id: pr.meta_id || '' });
        if (res && res.success && res.data) {
          Store.mutate(function (s) {
            if (!s.mediaData.snapshots) s.mediaData.snapshots = [];
            const idx = s.mediaData.snapshots.findIndex(x => x.id === res.data.id);
            if (idx >= 0) s.mediaData.snapshots[idx] = res.data;
            else s.mediaData.snapshots.unshift(res.data);
            const prof = (s.mediaData.profiles || []).find(x => x.id === id);
            if (prof) {
              if (res.data.followers) prof.followers = res.data.followers;
              if (res.data.reach) prof.total_views = res.data.reach;
            }
          });
          App.rerenderActive();
          if (typeof API.revalidateIfStale === 'function') API.revalidateIfStale(true);
          App.toast(res.message || 'Snapshot & statistik konten diperbarui!', 'ok');
          return;
        }
        App.toast((res && res.message) || 'Gagal sinkronisasi dengan server GAS.', 'err');
        return;
      } catch (err) {
        App.toast(err.message || 'Gagal sinkronisasi.', 'err');
        return;
      }
    }
    // Fallback lokal
    const allC = (md().contents || []).filter(c => c.platform === pr.platform || c.account === pr.handle);
    const reach = allC.reduce((a, c) => a + (Number(c.reach) || 0), 0);
    const eng = allC.reduce((a, c) => a + engOf(c), 0);
    const snap = {
      id: 'SNP-' + ym.replace('-', '') + '-' + pr.id, bulan: ym, profile_id: pr.id,
      platform: pr.platform, handle: pr.handle, followers: pr.followers || 0, reach: reach,
      engagement: eng, er_persen: reach > 0 ? Number(((eng / reach) * 100).toFixed(2)) : 0,
      total_posts: allC.length, top_content: (allC[0] && allC[0].title) || '-', sumber: 'Sinkronisasi Manual'
    };
    Store.mutate(function (s) {
      if (!s.mediaData.snapshots) s.mediaData.snapshots = [];
      const idx = s.mediaData.snapshots.findIndex(x => x.id === snap.id);
      if (idx >= 0) s.mediaData.snapshots[idx] = snap;
      else s.mediaData.snapshots.unshift(snap);
    });
    App.rerenderActive();
    App.toast('Snapshot ' + pr.handle + ' bulan ' + ym + ' diperbarui!', 'ok');
  };

  window.Views.runMonthlyAuditNow = async function () {
    if (API.isLive) {
      try {
        const res = await API.call('media.runMonthlyAudit', {});
        if (res && res.success) {
          App.toast(res.message || 'Rekap bulanan selesai!', 'ok');
          API.revalidateIfStale(true);
          return;
        }
      } catch (err) {
        App.toast(err.message || 'Gagal menjalankan rekap.', 'err');
        return;
      }
    }
    const list = md().profiles || [];
    for (const p of list) await Views.syncSocialProfile(p.id);
    App.toast('Rekap analisis bulanan selesai untuk ' + list.length + ' profil!', 'ok');
  };

  window.Views.openSnapshotModal = function (profileId) {
    const pr = (md().profiles || []).find(x => x.id === profileId);
    if (!pr) return;
    const ym = todayIso().slice(0, 7);
    App.openModal('Catat Snapshot Bulanan — ' + pr.handle, `
      <form id="frmSnap" onsubmit="Views.saveManualSnapshot(event, '${esc(pr.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Bulan (YYYY-MM) *</label><input class="input" id="snBulan" required value="${ym}"/></div>
          <div class="form-group"><label class="form-label">Followers / Subscribers</label><input type="number" min="0" class="input" id="snFol" value="${Number(pr.followers || 0)}"/></div>
          <div class="form-group"><label class="form-label">Total Reach / Views</label><input type="number" min="0" class="input" id="snReach" value="0"/></div>
          <div class="form-group"><label class="form-label">Total Engagement</label><input type="number" min="0" class="input" id="snEng" value="0"/></div>
          <div class="form-group"><label class="form-label">Jumlah Konten Tayang</label><input type="number" min="0" class="input" id="snPosts" value="0"/></div>
          <div class="form-group"><label class="form-label">Konten Terbaik</label><input class="input" id="snTop" placeholder="Judul konten terbaik"/></div>
        </div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmSnap').requestSubmit()">Simpan Snapshot</button>`);
  };

  window.Views.saveManualSnapshot = function (e, profileId) {
    e.preventDefault();
    const pr = (md().profiles || []).find(x => x.id === profileId);
    if (!pr) return;
    const reach = Number(document.getElementById('snReach').value || 0);
    const eng = Number(document.getElementById('snEng').value || 0);
    const snap = {
      id: 'SNP-' + Date.now().toString(36).toUpperCase(),
      bulan: document.getElementById('snBulan').value.trim(),
      profile_id: pr.id, platform: pr.platform, handle: pr.handle,
      followers: Number(document.getElementById('snFol').value || 0),
      reach: reach, engagement: eng,
      er_persen: reach > 0 ? Number(((eng / reach) * 100).toFixed(2)) : 0,
      total_posts: Number(document.getElementById('snPosts').value || 0),
      top_content: document.getElementById('snTop').value.trim() || '-',
      sumber: 'Input Manual'
    };
    Store.mutate(function (s) {
      if (!s.mediaData.snapshots) s.mediaData.snapshots = [];
      s.mediaData.snapshots.unshift(snap);
      pr.followers = snap.followers;
      pr.total_views = snap.reach;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Snapshot bulanan disimpan!', 'ok');
    API.call('media.saveSnapshot', snap).catch(function () {});
  };

  function parseCsvRows(text, sep) {
    const rows = [];
    let row = [], cur = '', inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], nx = text[i + 1];
      if (ch === '"') {
        if (inQ && nx === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === sep && !inQ) {
        row.push(cur.trim()); cur = '';
      } else if ((ch === '\n' || ch === '\r') && !inQ) {
        if (ch === '\r' && nx === '\n') i++;
        row.push(cur.trim());
        if (row.some(Boolean)) rows.push(row);
        row = []; cur = '';
      } else {
        cur += ch;
      }
    }
    row.push(cur.trim());
    if (row.some(Boolean)) rows.push(row);
    return rows;
  }

  window.Views.importSocialCsv = function (profileId, input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const pr = (md().profiles || []).find(x => x.id === profileId);
    if (!pr) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        input.value = '';
        let raw = String(ev.target.result || '').replace(/^\uFEFF/, '');
        // Jika file UTF-16LE (sering dari Meta Business Suite), buang null bytes
        if (raw.indexOf('\u0000') > -1) raw = raw.replace(/\u0000/g, '');
        const linesRaw = raw.split(/\r?\n/);
        // Lewati baris sep=, atau baris judul tunggal Meta Business Suite sebelum header
        while (linesRaw.length > 1 && (/^sep\s*=/i.test(linesRaw[0]) || !linesRaw[0].trim())) {
          linesRaw.shift();
        }
        const cleaned = linesRaw.join('\n');
        const firstLine = linesRaw[0] || '';
        const sep = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
        const rows = parseCsvRows(cleaned, sep);
        if (rows.length < 2) {
          App.toast('File CSV kosong atau hanya berisi 1 baris.', 'err');
          return;
        }
        // Jika baris 0 hanya 1 kolom (judul laporan Meta), gunakan baris 1 sebagai header
        let hdrIdx = 0;
        if (rows[0].length === 1 && rows.length > 2 && rows[1].length > 1) hdrIdx = 1;

        const headers = rows[hdrIdx].map(h => String(h || '').toLowerCase().trim());
        const findCol = re => headers.findIndex(h => re.test(h));
        const iReach = findCol(/reach|views|plays|pemutaran|impressions|tayangan|jangkauan|primary/);
        const iLikes = findCol(/like|suka|reaksi|reaction/);
        const iComm = findCol(/comment|komentar/);
        const iShare = findCol(/share|bagikan|dibagikan/);
        const iSave = findCol(/save|simpan|disimpan/);
        const iTitle = findCol(/title|judul|caption|description|deskripsi|post/);
        const iFol = findCol(/follower|pengikut|subscriber/);

        const toNum = v => Number(String(v || '').replace(/[^0-9.\-]/g, '')) || 0;

        let reach = 0, eng = 0, followers = Number(pr.followers || 0), topTitle = '-', maxR = -1, posts = 0;
        for (let i = hdrIdx + 1; i < rows.length; i++) {
          const cols = rows[i];
          if (!cols || !cols.length) continue;
          const r = iReach > -1 ? toNum(cols[iReach]) : (cols.length === 2 ? toNum(cols[1]) : 0);
          const eSum = (iLikes > -1 ? toNum(cols[iLikes]) : 0) +
                       (iComm > -1 ? toNum(cols[iComm]) : 0) +
                       (iShare > -1 ? toNum(cols[iShare]) : 0) +
                       (iSave > -1 ? toNum(cols[iSave]) : 0);
          if (iFol > -1 && toNum(cols[iFol]) > followers) followers = toNum(cols[iFol]);
          reach += r; eng += eSum; posts++;
          if (r > maxR && iTitle > -1 && cols[iTitle]) { maxR = r; topTitle = String(cols[iTitle]).slice(0, 60); }
        }
        const ym = todayIso().slice(0, 7);
        const snap = {
          id: 'SNP-CSV-' + Date.now().toString(36).toUpperCase(),
          bulan: ym, profile_id: pr.id, platform: pr.platform, handle: pr.handle,
          followers: followers, reach: reach, engagement: eng,
          er_persen: reach > 0 ? Number(((eng / reach) * 100).toFixed(2)) : 0,
          total_posts: posts, top_content: topTitle,
          catatan: `Import dari ${file.name} (${posts} baris)`,
          sumber: 'Import CSV'
        };
        Store.mutate(function (s) {
          if (!s.mediaData.snapshots) s.mediaData.snapshots = [];
          s.mediaData.snapshots.unshift(snap);
          const targetPr = (s.mediaData.profiles || []).find(x => x.id === pr.id);
          if (targetPr) { targetPr.total_views = reach; targetPr.followers = followers; }
        });
        App.rerenderActive();
        App.toast(`Import CSV sukses: ${posts} baris dianalisis (Reach ${fmtNum(reach)}, ER ${snap.er_persen}%)!`, 'ok');
        API.call('media.saveSnapshot', snap).catch(function () {});
      } catch (err) {
        App.toast('Gagal membaca CSV: ' + (err.message || err), 'err');
      }
    };
    reader.readAsText(file);
  };

  // ==========================================================================
  // 8. MODAL-MODAL PUBLIVIA (Konten, Idea, Acak Idea, Campaign, Resource, Target, Export, Settings, AI)
  // ==========================================================================
  window.Views.openQuickAddMediaModal = function () {
    App.openModal('Buat Baru (Media Suite)', `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button type="button" class="decision-row" style="text-align:left;width:100%;" onclick="App.closeModal();Views.openContentModal()"><strong>✏️ Tulis Konten</strong><small style="display:block;color:var(--text-muted);">Tambahkan konten baru ke planner &amp; kalender</small></button>
        <button type="button" class="decision-row" style="text-align:left;width:100%;" onclick="App.closeModal();Views.openIdeaModal()"><strong>💡 Tambah Idea</strong><small style="display:block;color:var(--text-muted);">Simpan ide konten ke Bank Ideas</small></button>
        <button type="button" class="decision-row" style="text-align:left;width:100%;" onclick="App.closeModal();Views.openCampaignModal()"><strong>🚩 Tambah Campaign</strong><small style="display:block;color:var(--text-muted);">Kelola konten dalam satu campaign &amp; warna label</small></button>
        <button type="button" class="decision-row" style="text-align:left;width:100%;" onclick="App.closeModal();Views.openResourceModal()"><strong>📚 Tambah Resource / Notes</strong><small style="display:block;color:var(--text-muted);">Simpan catatan, AI prompt, formula, atau template</small></button>
      </div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`);
  };

  function getPublishPlatforms(c) {
    if (!c || c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak') return [];
    let plats = [];
    if (Array.isArray(c.publish_platforms) && c.publish_platforms.length) plats = c.publish_platforms.slice();
    else if (typeof c.publish_platforms === 'string' && c.publish_platforms.trim()) {
      try { const p = JSON.parse(c.publish_platforms); if (Array.isArray(p)) plats = p; } catch (e) {}
    }
    if (!plats.length && c.platform) plats = [c.platform];
    return plats.filter(Boolean);
  }

  function getPublishChecks(c) {
    if (!c || !c.publish_checks) return {};
    if (typeof c.publish_checks === 'string') {
      try { const o = JSON.parse(c.publish_checks); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
    }
    return typeof c.publish_checks === 'object' ? c.publish_checks : {};
  }

  function canVerifyPublishUpload() {
    if (Store.isReadOnlyPimpinan && Store.isReadOnlyPimpinan()) return false;
    return getAllowedStatusesForUser(Store.user, Store.role).includes('published');
  }

  function renderPublishCheckButtons(c, refreshStatKind) {
    const plats = getPublishPlatforms(c);
    if (!plats.length) return '';
    const checks = getPublishChecks(c);
    const canToggle = canVerifyPublishUpload();
    return `
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;" onclick="event.stopPropagation()">
        ${plats.map(pl => {
          const ch = checks[pl];
          const done = !!(ch && ch.done);
          const tip = canToggle
            ? (done
              ? ('Sudah terupload • dicek oleh ' + (ch.by || 'Tim') + (ch.at ? ' (' + ch.at + ')' : '') + ' — klik untuk batal')
              : ('Belum dicek upload di ' + pl + ' — klik untuk tandai sudah terupload'))
            : (done
              ? ('Sudah terupload • dicek oleh ' + (ch.by || 'Tim') + (ch.at ? ' (' + ch.at + ')' : ''))
              : ('Belum dicek upload di ' + pl + ' (khusus Koordinator / Admin / Staf akses Published)'));
          if (!canToggle) {
            return `<span title="${esc(tip)}" style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:default;border:1px ${done ? 'solid #16A34A' : 'dashed #D97706'};background:${done ? 'rgba(22,163,74,0.12)' : 'rgba(245,158,11,0.12)'};color:${done ? '#15803D' : '#B45309'};">${done ? '✓' : '○'} ${esc(pl)}</span>`;
          }
          return `<button type="button" title="${esc(tip)}" onclick="event.stopPropagation();Views.togglePublishCheck('${esc(c.id)}','${esc(pl)}','${esc(refreshStatKind || '')}')" style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:pointer;border:1px ${done ? 'solid #16A34A' : 'dashed #D97706'};background:${done ? 'rgba(22,163,74,0.12)' : 'rgba(245,158,11,0.12)'};color:${done ? '#15803D' : '#B45309'};">${done ? '✓' : '○'} ${esc(pl)}</button>`;
        }).join('')}
      </div>
    `;
  }

  window.Views.togglePublishCheck = function (contentId, plat, refreshStatKind) {
    if (!canVerifyPublishUpload()) {
      return App.toast('Hanya Koordinator Media, Admin Darurat, atau Staf dengan akses Published yang dapat mengubah status upload.', 'err');
    }
    const stamp = new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const byName = (Store.user && Store.user.nama) || Store.role || 'Tim Media';
    let updatedItem = null;
    let nowDone = false;
    Store.mutate(function (s) {
      const idx = (s.mediaData.contents || []).findIndex(x => x.id === contentId);
      if (idx < 0) return;
      const cur = s.mediaData.contents[idx];
      const checks = Object.assign({}, getPublishChecks(cur));
      const plats = getPublishPlatforms(cur);
      if (plats.indexOf(plat) === -1) plats.push(plat);
      const prevDone = !!(checks[plat] && checks[plat].done);
      nowDone = !prevDone;
      checks[plat] = nowDone ? { done: true, by: byName, at: stamp } : { done: false, by: byName, at: stamp };
      s.mediaData.contents[idx] = Object.assign({}, cur, {
        publish_platforms: plats,
        publish_checks: checks
      });
      updatedItem = s.mediaData.contents[idx];
    });
    if (!updatedItem) return;
    App.toast(nowDone ? ('Terverifikasi: sudah upload di ' + plat + '!') : ('Tanda upload ' + plat + ' dibatalkan.'), nowDone ? 'ok' : 'warn');
    const modalBox = document.getElementById('mcPubChecksBox');
    if (modalBox) modalBox.innerHTML = renderPublishCheckButtons(updatedItem, refreshStatKind);
    else if (refreshStatKind && refreshStatKind.indexOf('kpi:') === 0) {
      Views.openMediaKpiListModal(refreshStatKind.slice(4));
      App.rerenderActive();
    }
    else if (refreshStatKind) Views.openMediaStatModal(refreshStatKind);
    else App.rerenderActive();
    API.call('media.saveContent', updatedItem, { silent: true }).catch(function () {});
  };

  window.Views.setMediaKpiPeriod = function (p) {
    const val = String(p || '');
    const isValidCustom = /^year:\d{4}$/.test(val) || /^\d{4}-\d{2}$/.test(val);
    if (Store.role === 'Staf Media') {
      window._stafKpiPeriod = isValidCustom ? val : (val === 'year' ? 'year' : 'semester');
      try { localStorage.setItem('simhumas:staf_kpi_period', window._stafKpiPeriod); } catch (_) {}
    } else {
      window._mediaKpiPeriod = isValidCustom ? val : (val === 'year' ? 'year' : 'month');
      try { localStorage.setItem('simhumas:media_kpi_period', window._mediaKpiPeriod); } catch (_) {}
    }
    App.rerenderActive();
  };

  window.Views.setDeadlinePage = function (p) {
    window._deadlinePage = Math.max(1, Number(p) || 1);
    App.rerenderActive();
  };

  let _pendingHolidayImg = null;
  async function handleHolidayImageFile(f, fromPaste) {
    if (!f || !/^image\//i.test(f.type || '')) {
      return App.toast('Harap pilih/tempel file gambar (JPG/PNG/WEBP).', 'warn');
    }
    const imgItem = await compressImageFile(f);
    if (fromPaste && (!imgItem.name || imgItem.name === 'image.png')) {
      imgItem.name = 'paste-ref-' + Date.now().toString(36) + '.png';
    }
    _pendingHolidayImg = imgItem;
    const wrap = document.getElementById('hrImgPreviewWrap');
    if (wrap) {
      wrap.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <img src="${esc(imgItem.previewUrl)}" alt="Preview Referensi" onclick="Views.previewContentImage('${esc(imgItem.previewUrl)}')" style="width:96px;height:70px;object-fit:cover;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;background:#fff;" title="Klik untuk perbesar"/>
          <div style="min-width:0;flex:1;">
            <strong style="display:block;font-size:12px;">${esc(imgItem.name)}</strong>
            <small style="color:var(--ok-text, #15803D);display:block;">${fromPaste ? '📋 Berhasil ditempel (Ctrl+V)! ' : ''}Siap diunggah saat kirim rekomendasi</small>
            <button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:4px;" onclick="Views.removeHolidayImage()">Hapus Gambar</button>
          </div>
        </div>
      `;
    }
    if (fromPaste) App.toast('Gambar referensi berhasil ditempel!', 'ok');
  }
  window.Views.onHolidayImageSelect = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    await handleHolidayImageFile(f, false);
  };
  window.Views.onHolidayImagePaste = async function (e) {
    const items = (e && e.clipboardData && e.clipboardData.items) || [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        e.preventDefault();
        const f = items[i].getAsFile();
        if (f) await handleHolidayImageFile(f, true);
        return;
      }
    }
  };
  window.Views.removeHolidayImage = function () {
    _pendingHolidayImg = null;
    const inp = document.getElementById('hrImgFile');
    if (inp) inp.value = '';
    const wrap = document.getElementById('hrImgPreviewWrap');
    if (wrap) wrap.innerHTML = '<small style="color:var(--text-muted);">Belum ada gambar referensi. Pilih file atau tekan <strong>Ctrl+V</strong> di area ini.</small>';
  };

  window.Views.openHolidayRecommendModal = function (iso, holidayName) {
    if (Store.role !== 'Super Admin' && Store.role !== 'Kepala Unit') return;
    _pendingHolidayImg = null;
    const s = mSet();
    const accOpts = (s.accounts || []).filter(a => !/internal kampus/i.test(a));
    const defaultAcc = accOpts.find(a => /kampus|campus/i.test(a)) || accOpts[0] || '@ihm_campus';
    const teamNames = getMediaTeamNames(true);
    App.openModal('📅 Rekomendasi Hari Besar — ' + holidayName, `
      <div id="hrModalPasteWrap" onpaste="Views.onHolidayImagePaste(event)" style="display:flex;flex-direction:column;gap:12px;">
        <div style="padding:12px;border-radius:10px;background:rgba(245,158,11,0.1);border:1px solid rgba(217,119,6,0.35);">
          <strong style="display:block;font-size:14px;color:#B45309;">${esc(holidayName)}</strong>
          <small style="color:var(--text-secondary);">Tanggal: <strong>${esc(iso)}</strong> • Otomatis kirim WA rekomendasi konten ke <strong>Koor Media</strong> (@ihm_campus) atau <strong>Koor PMB</strong> (@pmb_iaihm).</small>
        </div>
        <div class="grid grid-2">
          <div class="form-group" style="margin:0;">
            <label class="form-label">Akun Tujuan Awal</label>
            <select class="select" id="hrAcc">
              ${(s.accounts || [defaultAcc]).map(a => `<option value="${esc(a)}" ${a === defaultAcc ? 'selected' : ''}>${esc(a)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Tugaskan Staf / PIC (Opsional)</label>
            <select class="select" id="hrPic">
              <option value="">Belum Ditugaskan (Koor yang atur)</option>
              ${teamNames.map(nm => `<option value="${esc(nm)}">${esc(nm)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group" style="margin:0;">
          <label class="form-label">Link Referensi (Opsional)</label>
          <input class="input" type="url" id="hrSource" placeholder="https://... (link contoh desain / IG / Drive)" />
        </div>
        <div class="form-group" style="margin:0;">
          <label class="form-label">Upload / Paste Gambar Referensi (Ctrl+V)</label>
          <div tabindex="0" style="padding:10px 12px;border-radius:10px;border:1.5px dashed var(--border);background:var(--bg-subtle);display:flex;flex-direction:column;gap:8px;outline:none;">
            <input type="file" id="hrImgFile" accept="image/*" class="input" style="padding:6px 8px;height:auto;" onchange="Views.onHolidayImageSelect(this)" />
            <div id="hrImgPreviewWrap"><small style="color:var(--text-muted);">Belum ada gambar referensi. Pilih file atau tekan <strong>Ctrl+V</strong> di modal ini.</small></div>
          </div>
        </div>
        <div class="form-group" style="margin:0;">
          <label class="form-label">Catatan Tambahan Admin (Opsional)</label>
          <textarea class="textarea" id="hrNote" rows="2" placeholder="Contoh: Buat ucapan versi IG Kampus &amp; PMB dengan tone resmi..."></textarea>
        </div>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal();Views.openContentModal('', '${esc(iso)}', { title: 'UCAPAN ${esc(holidayName.toUpperCase().replace(/'/g, "\\'"))}', brief: '⭐ [REKOMENDASI ADMIN] Konten ucapan/peringatan ${esc(holidayName.replace(/'/g, "\\'"))} (${esc(iso)}).' })">Edit Detail Dulu</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="Views.sendHolidayToCoordinators('${esc(iso)}', '${esc(holidayName.replace(/'/g, "\\'"))}')">⭐ Masukkan ke Kalender Koor</button>
    `);
  };

  window.Views.sendHolidayToCoordinators = function (iso, holidayName) {
    const s = mSet();
    const accEl = document.getElementById('hrAcc');
    const picEl = document.getElementById('hrPic');
    const srcEl = document.getElementById('hrSource');
    const noteEl = document.getElementById('hrNote');
    const accVal = (accEl && accEl.value) || (s.accounts && s.accounts[0]) || '@ihm_campus';
    const picVal = (picEl && picEl.value.trim()) || '';
    const sourceVal = (srcEl && srcEl.value.trim()) || '';
    const extraNote = (noteEl && noteEl.value.trim()) || '';
    const platVal = (s.platforms || []).find(p => p === 'Instagram') || (s.platforms && s.platforms[0]) || 'Instagram';
    const fmtVal = (s.formats || []).find(f => /^feed/i.test(f)) || (s.formats && s.formats[0]) || 'Feed';
    const pilVal = (s.pillars && s.pillars[0]) || 'Edukasi & Info';
    const pendingImg = _pendingHolidayImg;
    _pendingHolidayImg = null;
    const id = 'K' + Date.now().toString(36).toUpperCase();
    const item = {
      id: id,
      title: ('UCAPAN ' + String(holidayName || '').trim()).toUpperCase(),
      campaignId: '',
      account: accVal,
      platform: platVal,
      type: fmtVal,
      pillar: pilVal,
      status: 'draft',
      date: iso,
      time: '',
      deadline: iso,
      pic: picVal,
      assign: picVal,
      publish_platforms: [platVal],
      publish_checks: {},
      brief: '⭐ [REKOMENDASI ADMIN] Pembuatan konten ucapan/peringatan ' + holidayName + ' (' + iso + ').' + (extraNote ? '\nCatatan Admin: ' + extraNote : ''),
      source: sourceVal,
      hasil: '',
      publishedUrl: '',
      thumb_url: pendingImg ? pendingImg.previewUrl : '',
      caption: '',
      hashtags: '',
      reach: 0, likes: 0, comments: 0, shares: 0, saves: 0
    };
    const apiPayload = Object.assign({}, item);
    if (pendingImg && pendingImg.fileBase64) {
      apiPayload.fileBase64 = pendingImg.fileBase64;
      apiPayload.fileName = pendingImg.name;
      apiPayload.fileMime = pendingImg.mimeType;
      apiPayload.thumb_url = '';
    }
    Store.mutate(function (st) {
      if (!Array.isArray(st.mediaData.contents)) st.mediaData.contents = [];
      st.mediaData.contents.unshift(item);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Hari besar "' + holidayName + '" dikirim ke Kalender & WA Koordinator!', 'ok');
    API.call('media.saveContent', apiPayload).then(function (res) {
      if (res && res.success && res.data && res.data.thumb_url) {
        Store.mutate(function (st) {
          const found = (st.mediaData.contents || []).find(x => x.id === id);
          if (found) found.thumb_url = res.data.thumb_url;
        });
      } else if (!res || !res.success) {
        Store.mutate(function (st) {
          st.mediaData.contents = (st.mediaData.contents || []).filter(x => x.id !== id);
        });
        if (App.rerenderActive) App.rerenderActive();
        App.toast((res && res.message) || 'Gagal mengirim rekomendasi hari besar ke server.', 'err');
      }
    }).catch(function (err) {
      Store.mutate(function (st) {
        st.mediaData.contents = (st.mediaData.contents || []).filter(x => x.id !== id);
      });
      if (App.rerenderActive) App.rerenderActive();
      App.toast((err && err.message) || 'Gagal mengirim rekomendasi hari besar ke server.', 'err');
    });
  };

  window.Views.openMediaKpiAnalysisModal = function () {
    const a = window._lastStafKpiAnalysis;
    if (!a) {
      return App.toast('Data analisis KPI belum tersedia.', 'warn');
    }
    const gapScore = Math.max(0, 85 - a.myScore);
    const needKarya = Math.max(0, a.tgtKarya - a.myKaryaTotal);
    const needTasks = Math.max(0, a.myAll - a.myDone);
    const statusClr = !a.hasPersonalWork ? '#64748B' : (a.myScore >= 85 ? '#15803D' : (a.myScore >= 60 ? '#0B2945' : '#D97706'));
    const statusBg = !a.hasPersonalWork ? 'rgba(100,116,139,0.1)' : (a.myScore >= 85 ? 'rgba(21,128,61,0.1)' : (a.myScore >= 60 ? 'rgba(11,41,69,0.08)' : 'rgba(217,119,6,0.1)'));
    const recs = [];
    if (needKarya > 0) {
      recs.push(`<strong>Tambah ${needKarya} Karya Lagi</strong> (saat ini ${a.myKaryaTotal}/${a.tgtKarya}): bisa dari desain, project video/reels, berita kampus, ide Bank Ideas yang dipakai/dikonversi, atau tugas admin.`);
    } else {
      recs.push(`<strong>Target Karya Tercapai (${a.myKaryaTotal}/${a.tgtKarya})</strong> — pertahankan ritme produksi 3 karya/bulan.`);
    }
    if (a.myRev > 0) {
      recs.push(`<strong>Selesaikan ${a.myRev} Konten Revisi</strong> segera agar masuk status Content Done / Scheduled dan tidak menahan skor tugas.`);
    }
    if (needTasks > 0) {
      recs.push(`<strong>Tuntaskan ${needTasks} Tugas Aktif</strong> yang masih Draft/In Progress (${a.myDone}/${a.myAll} selesai) untuk mendongkrak bobot Ketuntasan Tugas (20%).`);
    }
    if (a.myLate > 0) {
      recs.push(`<strong>Jaga Ketepatan Deadline</strong>: ada ${a.myLate} tugas melewati deadline — prioritaskan deadline terdekat di Dashboard agar bobot On-Time (15%) kembali naik.`);
    } else if (a.myAll > 0) {
      recs.push(`<strong>Ketepatan Deadline 100%</strong> — pertahankan ketepatan waktu pada setiap deadline.`);
    }
    const needPmb = Math.max(0, a.tgtIgP - a.igPmb);
    const needKampus = Math.max(0, a.tgtIgK - a.igKampus);
    const needReels = Math.max(0, a.tgtReels - a.reels);
    const teamGaps = [];
    if (needPmb > 0) teamGaps.push(`IG PMB kurang ${needPmb}`);
    if (needKampus > 0) teamGaps.push(`IG Kampus kurang ${needKampus}`);
    if (needReels > 0) teamGaps.push(`Reels kurang ${needReels}`);
    if (teamGaps.length) {
      recs.push(`<strong>Bantu Kejar Target Tim (Bobot 15%)</strong>: ${teamGaps.join(' • ')}. Jika tidak memegang desain, ambil kontribusi video/reels atau usul ide di Bank Ideas.`);
    }
    App.openModal('📊 Analisis Perkembangan Akun — ' + a.nama, `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="padding:14px;border-radius:12px;background:${statusBg};border:1px solid ${statusClr}33;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;font-weight:700;color:${statusClr};text-transform:uppercase;letter-spacing:.04em;">${esc(a.periodLabel)} • Target Minimal 85%</div>
            <div style="font-size:20px;font-weight:800;color:var(--text-primary);margin-top:2px;">Skor Anda: <span style="color:${statusClr};">${a.myScore}%</span> ${gapScore > 0 ? `<small style="font-size:12.5px;font-weight:600;color:#B45309;">(kurang ${gapScore}% lagi untuk 100% Liburan)</small>` : `<small style="font-size:12.5px;font-weight:700;color:#15803D;">(Memenuhi Syarat 100% Liburan ✓)</small>`}</div>
          </div>
          <span class="pill ${a.myScore >= 85 ? 'pill-ok' : 'pill-warn'}">${a.myScore >= 85 ? '100% Liburan' : 'Saat ini: 35% Support'}</span>
        </div>

        <div class="grid grid-2" style="gap:10px;">
          <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
            <small style="color:var(--text-muted);display:block;">Bobot Karya (50%)</small>
            <strong style="font-size:15px;">${a.myKaryaPct}%</strong> <small style="color:var(--text-muted);">(${a.myKaryaTotal}/${a.tgtKarya} karya)</small>
          </div>
          <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
            <small style="color:var(--text-muted);display:block;">Tugas Tuntas (20%)</small>
            <strong style="font-size:15px;">${a.myPctDone}%</strong> <small style="color:var(--text-muted);">(${a.myDone}/${a.myAll} selesai)</small>
          </div>
          <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
            <small style="color:var(--text-muted);display:block;">On-Time Deadline (15%)</small>
            <strong style="font-size:15px;">${a.myOnTimePct}%</strong> <small style="color:var(--text-muted);">(${a.myLate} terlambat)</small>
          </div>
          <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
            <small style="color:var(--text-muted);display:block;">Target Tim (15%)</small>
            <strong style="font-size:15px;">${a.teamKpiPct}%</strong> <small style="color:var(--text-muted);">(SOP Pola A)</small>
          </div>
        </div>

        <div style="padding:12px 14px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-light);">
          <strong style="display:block;font-size:13.5px;margin-bottom:8px;">🎯 Langkah yang Harus Dilakukan Agar Sesuai Target:</strong>
          <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--text-secondary);">
            ${recs.map(r => `<li>${r}</li>`).join('')}
          </ul>
        </div>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="App.closeModal();Views.openIdeaModal()">+ Usul Ide Baru</button>
    `);
  };

  window.Views.buildStafKpiReportData = function (targetUserOrName, periodOverride, fallbackSum) {
    const d = md();
    const contents = d.contents || [];
    let u = null;
    if (targetUserOrName && typeof targetUserOrName === 'object') {
      u = targetUserOrName;
    } else if (typeof targetUserOrName === 'string' && targetUserOrName.trim()) {
      const qLow = targetUserOrName.trim().toLowerCase();
      u = (Store.data.users || []).find(x => String(x.nama || '').trim().toLowerCase() === qLow || String(x.id || '').trim().toLowerCase() === qLow)
        || { nama: targetUserOrName.trim(), email: '', unit: 'Media Center', peran: 'Staf Media' };
    } else {
      u = Store.user || { nama: 'Staf Media', email: '', unit: 'Media Center' };
    }

    const period = periodOverride || window._stafKpiPeriod || (function () {
      try {
        const v = localStorage.getItem('simhumas:staf_kpi_period');
        return (v === 'year' || v === 'semester') ? v : 'semester';
      } catch (_) { return 'semester'; }
    })();
    const isYear = period === 'year';
    const todayStr = todayIso();
    const ym = todayStr.slice(0, 7);
    const curYr = ym.slice(0, 4);
    const curMo = Number(ym.slice(5, 7)) || 1;
    const semHalf = period === 's1' ? 1 : (period === 's2' ? 2 : (curMo <= 6 ? 1 : 2));
    const perTag = isYear ? '1TH' : ('S' + semHalf);
    const periodLabel = isYear
      ? ('1 Tahun (Tahun ' + curYr + ')')
      : ('6 Bulan (Semester ' + semHalf + ' • ' + (semHalf === 1 ? 'Jan–Jun ' : 'Jul–Des ') + curYr + ')');
    const mult = isYear ? 12 : 6;
    const matchPeriod = function (dt) {
      const s = String(dt || '');
      if (isYear) return s.startsWith(curYr);
      if (!s.startsWith(curYr + '-')) return false;
      const m = Number(s.slice(5, 7));
      return semHalf === 1 ? (m >= 1 && m <= 6) : (m >= 7 && m <= 12);
    };
    const isVideoCont = c => {
      const t = String(c.type || '').toLowerCase();
      const pl = String(c.platform || '').toLowerCase();
      return t === 'reels' || t === 'video' || t.indexOf('video') > -1 || pl === 'youtube' || pl === 'tiktok';
    };

    const pCont = contents.filter(c => matchPeriod(c.date || c.deadline || c.updated_at || ''));
    const matchedMeUsr = (Store.data.users || []).find(usr => u.email && String(usr.email || '').trim().toLowerCase() === String(u.email || '').trim().toLowerCase());
    const resolvedMeNama = String((matchedMeUsr && matchedMeUsr.nama) || normalizeMediaName(u.nama) || u.nama || '').trim();
    const myNameLow = resolvedMeNama.toLowerCase();
    const myEmailLow = String(u.email || '').trim().toLowerCase();
    const myCont = pCont.filter(c => isUserInContentTeam(c, resolvedMeNama));
    let myDone = myCont.filter(c => ['content_done', 'scheduled', 'published'].includes(c.status)).length;
    let myTotalCont = myCont.length;
    const myPub = myCont.filter(c => c.status === 'published').length;
    const myPctDone = myTotalCont ? Math.round((myDone / myTotalCont) * 100) : 0;
    const myWithDl = myCont.filter(c => c.deadline);
    const myLate = myWithDl.filter(c => c.status !== 'published' && c.deadline < todayStr).length;
    let myOnTimePct = myWithDl.length ? Math.round(((myWithDl.length - myLate) / myWithDl.length) * 100) : (myTotalCont ? 100 : 0);

    const myBerita = (Store.data.berita || []).filter(b => matchPeriod(resolveBeritaDate(b)) && myNameLow && (String(b.penulis || '').toLowerCase().includes(myNameLow) || isSameMediaPerson(b.penulis, resolvedMeNama)));
    const myIdeas = (d.ideas || []).filter(id => {
      if (!isIdeaPublishedInPeriod(id, contents, matchPeriod)) return false;
      const au = getIdeaAuthor(id);
      const by = String(au.nama || id.pic || '').trim();
      const byEm = String(au.email || '').trim().toLowerCase();
      return (myEmailLow && byEm === myEmailLow) || (by && (by.toLowerCase() === myNameLow || isSameMediaPerson(by, resolvedMeNama)));
    });
    const myUploadVerifs = pCont.filter(c => {
      if (isUserInContentTeam(c, resolvedMeNama)) return false;
      const ch = getPublishChecks(c);
      return Object.keys(ch).some(k => ch[k] && ch[k].done && isSameMediaPerson(ch[k].by, resolvedMeNama));
    });
    const myTugasAdmin = (Store.data.tugas || []).filter(t => {
      if (String(t.status || '').toLowerCase() !== 'selesai') return false;
      const dt = t.deadline || t.updated_at || '';
      if (dt && !matchPeriod(dt)) return false;
      if (myCont.some(c => c.id === ('KTGS-' + t.id))) return false;
      return isSameMediaPerson(t.pic, resolvedMeNama);
    });

    const karyaRows = [];
    myCont.forEach(c => karyaRows.push({
      jenis: isVideoCont(c) ? 'Project Video' : 'Desain Konten',
      judul: c.title || '-',
      kanal: (c.account || '-') + ' (' + (c.platform || '-') + ')',
      tanggal: c.date || c.deadline || '-',
      status: STATUS_LABELS[c.status] || c.status
    }));
    myBerita.forEach(b => karyaRows.push({
      jenis: 'Berita Humas',
      judul: b.judul || '-',
      kanal: 'Humas Center',
      tanggal: resolveBeritaDate(b) || '-',
      status: b.status || 'Terbit'
    }));
    myIdeas.forEach(i => karyaRows.push({
      jenis: 'Bank Ide',
      judul: i.title || '-',
      kanal: i.platform || 'Konsep',
      tanggal: String(i.created_at || i.date || '-').slice(0, 10),
      status: i.status || 'Tercatat'
    }));
    myUploadVerifs.forEach(c => karyaRows.push({
      jenis: 'Verifikasi Upload',
      judul: c.title || '-',
      kanal: c.platform || '-',
      tanggal: c.date || '-',
      status: 'Tercentang'
    }));
    myTugasAdmin.forEach(t => karyaRows.push({
      jenis: 'Tugas Admin',
      judul: t.judul || '-',
      kanal: t.bidang || 'Media',
      tanggal: t.deadline || '-',
      status: 'Selesai'
    }));

    const isPub = c => c.status === 'published';
    const isPmbAcc = c => /pmb/i.test(String(c.account || c.brand || ''));
    const igKampus = pCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmbAcc(c)).length;
    const igPmb = pCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmbAcc(c)).length;
    const reels = pCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels').length;
    const tgtIgK = 8 * mult, tgtIgP = 8 * mult, tgtReels = 4 * mult;
    const teamKpiPct = Math.round((Math.min(100, Math.round((igKampus / tgtIgK) * 100)) + Math.min(100, Math.round((igPmb / tgtIgP) * 100)) + Math.min(100, Math.round((reels / tgtReels) * 100))) / 3);

    let karyaCnt = karyaRows.length;
    let tgtKarya = 3 * mult;
    const myKaryaPct = Math.min(100, Math.round((karyaCnt / tgtKarya) * 100));
    const hasPersonalWork = myTotalCont > 0 || karyaCnt > 0;
    let myScore = !hasPersonalWork
      ? 0
      : Math.round((myKaryaPct * 0.50) + (myPctDone * 0.20) + (myOnTimePct * 0.15) + (teamKpiPct * 0.15));

    // Fallback ringkasan jika dibuka publik di HP tanpa login (dari parameter QR sum)
    if (!hasPersonalWork && fallbackSum) {
      const sp = String(fallbackSum).split('-').map(Number);
      if (sp.length >= 6 && sp.every(n => isFinite(n))) {
        myDone = sp[0]; myTotalCont = sp[1]; myOnTimePct = sp[2]; karyaCnt = sp[3]; tgtKarya = sp[4] || tgtKarya; myScore = sp[5];
      }
    }
    const predikat = (myScore === 0 && myTotalCont === 0 && karyaCnt === 0)
      ? 'Belum Ada Karya Periode Ini'
      : (myScore >= 85 ? 'Memenuhi Target (≥ 85%)' : (myScore >= 60 ? 'Progres Berjalan Baik' : 'Perlu Percepatan'));

    const settings = (Store.data && Store.data.settings) || {};
    const kampusNama = (settings.NAMA_KAMPUS && settings.NAMA_KAMPUS !== 'Universitas Negeri Nusantara')
      ? settings.NAMA_KAMPUS
      : 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    const unitNama = settings.NAMA_UNIT || 'Unit Media, Humas & Sarana Prasarana';
    const kepalaNama = settings.KEPALA_UNIT_NAMA || 'Fahmi Rahmatulloh Adzani, S.Pd.';
    const tglCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const logoUrl = (location.origin !== 'null' ? location.origin + '/' : '') + 'assets/logo-iaihm.jpg';
    const docNomor = 'KPI-STAF/' + perTag + '/' + curYr;
    const verifyBase = (location.origin && location.origin !== 'null') ? (location.origin + location.pathname) : 'https://simhumas.iaikahm.ac.id/';
    const nmQ = encodeURIComponent(u.nama || 'Staf Media');
    const unQ = encodeURIComponent(u.unit || 'Media Center');

    const stafQrUrl = verifyBase + '#/verifikasi?kode=KPI-STAF-ID-' + perTag + '-' + curYr + '&nm=' + nmQ + '&un=' + unQ + '&sc=' + myScore;
    const atasanQrUrl = verifyBase + '#/verifikasi?kode=KPI-STAF-ATASAN-' + perTag + '-' + curYr + '&nm=' + nmQ + '&sc=' + myScore;
    const fullQrUrl = verifyBase + '#/verifikasi?kode=KPI-F-' + perTag + '-' + curYr + '&nm=' + nmQ + '&s=' + [myDone, myTotalCont, myOnTimePct, karyaCnt, tgtKarya, myScore].join('-');

    const stafQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(stafQrUrl, 88, '#0B2945') : '';
    const atasanQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(atasanQrUrl, 88, '#0B2945') : '';
    const fullQrSvg = (window.UIHelpers && typeof UIHelpers.qrSvg === 'function') ? UIHelpers.qrSvg(fullQrUrl, 52, '#0B2945') : '';

    const styles = `
      .staf-rep{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#0F2334;font-size:11.5px;line-height:1.45;}
      .staf-rep .kop{display:flex;align-items:center;gap:14px;border-bottom:3px double #0B2945;padding-bottom:10px;margin-bottom:14px;}
      .staf-rep .kop img{width:58px;height:58px;object-fit:contain;flex-shrink:0;}
      .staf-rep .banner{background:#0B2945;color:#fff;border-radius:10px;padding:14px 18px;border-left:5px solid #F5C443;margin-bottom:14px;}
      .staf-rep .banner h1{margin:0 0 3px;font-size:16px;color:#fff;}
      .staf-rep .banner small{color:#FDE68A;font-size:11px;font-weight:700;}
      .staf-rep .meta{width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px;}
      .staf-rep .meta td{border:1px solid #CBD5E1;padding:6px 9px;}
      .staf-rep .meta td.lbl{background:#F1F5F9;font-weight:700;color:#0B2945;width:19%;}
      .staf-rep .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;}
      .staf-rep .kbox{border:1px solid #CBD5E1;border-top:3px solid #0B2945;border-radius:8px;padding:9px;text-align:center;background:#F8FAFC;}
      .staf-rep .kbox b{display:block;font-size:16px;color:#0B2945;}
      .staf-rep .kbox span{font-size:10px;color:#475569;font-weight:600;}
      .staf-rep table.tbl{width:100%;border-collapse:collapse;font-size:10.8px;margin-bottom:16px;}
      .staf-rep table.tbl th{background:#0B2945;color:#fff;padding:7px 8px;text-align:left;}
      .staf-rep table.tbl td{border:1px solid #CBD5E1;padding:6px 8px;vertical-align:top;}
      .staf-rep table.tbl tr:nth-child(even) td{background:#F8FAFC;}
      .staf-rep .signs{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:20px;align-items:stretch;page-break-inside:avoid;}
      .staf-rep .sbox{text-align:center;font-size:clamp(9.5px,2.4vw,11px);display:flex;flex-direction:column;align-items:center;}
      .staf-rep .shead{height:42px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;line-height:1.35;}
      .staf-rep .sqr{margin:8px auto;display:inline-flex;justify-content:center;align-items:center;height:88px;}
      .staf-rep .sname{height:36px;display:flex;align-items:center;justify-content:center;font-weight:700;text-decoration:underline;line-height:1.25;}
    `;
    const bodyHtml = `<div class="staf-rep">
      <div class="kop">
        <img src="${esc(logoUrl)}" onerror="this.style.display='none'"/>
        <div>
          <strong style="font-size:14.5px;display:block;color:#0B2945;">${esc(kampusNama)}</strong>
          <div style="font-size:11.5px;font-weight:700;color:#1E3A5F;">${esc(unitNama)}</div>
          <div style="font-size:10px;color:#475569;">Sistem Informasi Media, Humas, Sarana &amp; Prasarana (SIM-HUMAS)</div>
        </div>
      </div>
      <div class="banner">
        <small>LAPORAN KINERJA INDIVIDU STAF MEDIA • ${esc(periodLabel.toUpperCase())}</small>
        <h1>REKAPITULASI CAPAIAN &amp; KONTRIBUSI KARYA STAF</h1>
      </div>
      <table class="meta">
        <tr><td class="lbl">Nama Staf</td><td><strong>${esc(u.nama || '-')}</strong></td><td class="lbl">Periode Penilaian</td><td><strong>${esc(periodLabel)}</strong></td></tr>
        <tr><td class="lbl">Jabatan / Peran</td><td>Staf Media (${esc(u.unit || 'Media Center')})</td><td class="lbl">Nomor &amp; Tgl Cetak</td><td>${esc(docNomor)} • ${esc(tglCetak)}</td></tr>
        <tr><td class="lbl">Predikat Kinerja</td><td colspan="3"><strong>${myScore}% — ${esc(predikat)}</strong> (Bobot: 50% Karya + 20% Tugas + 15% On-Time + 15% Tim • Reward Tahunan: ≥ 85% = 100% Liburan, &lt; 85% = 35% Support)</td></tr>
      </table>
      <div class="kpis">
        <div class="kbox"><b>${myScore}%</b><span>Skor Kinerja Pribadi</span></div>
        <div class="kbox"><b>${myDone}/${myTotalCont}</b><span>Tugas Tuntas (${myPub} Terbit)</span></div>
        <div class="kbox"><b>${myOnTimePct}%</b><span>Ketepatan Deadline</span></div>
        <div class="kbox"><b>${karyaCnt}/${tgtKarya}</b><span>Karya Lintas Bidang</span></div>
      </div>
      <strong style="display:block;margin-bottom:6px;color:#0B2945;font-size:12px;">Rincian Karya &amp; Kontribusi (${karyaRows.length} Item)</strong>
      <table class="tbl">
        <thead><tr><th style="width:5%;">No</th><th style="width:17%;">Jalur Karya</th><th style="width:36%;">Judul / Aktivitas</th><th style="width:20%;">Kanal / Platform</th><th style="width:11%;">Tanggal</th><th style="width:11%;">Status</th></tr></thead>
        <tbody>
          ${karyaRows.length ? karyaRows.map((r, i) => `
            <tr><td>${i + 1}</td><td><strong>${esc(r.jenis)}</strong></td><td>${esc(r.judul)}</td><td>${esc(r.kanal)}</td><td>${esc(r.tanggal)}</td><td>${esc(r.status)}</td></tr>
          `).join('') : `<tr><td colspan="6" style="text-align:center;color:#64748B;padding:14px;">${fallbackSum ? 'Ringkasan capaian terverifikasi digital (' + karyaCnt + '/' + tgtKarya + ' karya). Masuk ke akun SIM-HUMAS untuk melihat rincian tiap item.' : 'Belum ada karya tercatat pada periode ini.'}</td></tr>`}
        </tbody>
      </table>
      <div class="signs">
        <div class="sbox">
          <div class="shead"><span>Staf Media yang Bersangkutan,</span></div>
          <div class="sqr">${stafQrSvg}</div>
          <div class="sname">${esc(u.nama || '-')}</div>
          <small style="color:#64748B;font-size:9px;">Scan QR untuk Kartu Identitas Staf</small>
        </div>
        <div class="sbox">
          <div class="shead"><span>Malang, ${esc(tglCetak)}</span><span>Mengetahui, Atasan / Kepala Unit</span></div>
          <div class="sqr">${atasanQrSvg}</div>
          <div class="sname">${esc(kepalaNama)}</div>
          <small style="color:#64748B;font-size:9px;">Scan QR untuk Verifikasi Pengesahan</small>
        </div>
      </div>
    </div>`;

    return {
      titleLabel: 'Laporan Kinerja Staf Media — ' + periodLabel,
      docNomor: docNomor,
      fullQrSvg: fullQrSvg,
      styles: styles,
      bodyHtml: bodyHtml
    };
  };

  window.Views.exportStafKpiPdf = function () {
    const rep = Views.buildStafKpiReportData(Store.user);
    if (typeof Views.openPrintableDoc === 'function') {
      Views.openPrintableDoc({ titleLabel: rep.titleLabel, docNomor: rep.docNomor, fullQrSvg: rep.fullQrSvg, styles: rep.styles, bodyHtml: rep.bodyHtml });
    } else {
      const w = window.open('', '_blank');
      if (!w) return App.toast('Izinkan pop-up browser untuk mengunduh PDF.', 'warn');
      w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(rep.titleLabel) + '</title><style>' + rep.styles + '</style></head><body>' + rep.bodyHtml + '<script>window.onload=function(){window.print();};<\/script></body></html>');
      w.document.close();
    }
  };

  window.Views.filterTeamKpiModal = function (secKey, btn) {
    const wrap = document.getElementById('teamKpiModalList');
    if (!wrap) return;
    wrap.querySelectorAll('[data-kpi-sec]').forEach(el => {
      el.style.display = (secKey === 'all' || el.getAttribute('data-kpi-sec') === secKey) ? '' : 'none';
    });
    document.querySelectorAll('.kpi-tab-card').forEach(b => {
      b.style.borderColor = 'var(--border-light)';
      b.style.borderWidth = '1px';
    });
    if (btn) {
      btn.style.borderColor = '#0B2945';
      btn.style.borderWidth = '1.5px';
    }
    wrap.scrollTop = 0;
  };

  window.Views.openMediaKpiListModal = function (kind) {
    const d = md();
    const contents = d.contents || [];
    const u = Store.user || { nama: '', email: '' };
    const ym = new Date().toISOString().slice(0, 7);
    const curYr = ym.slice(0, 4);
    const curMo = Number(ym.slice(5, 7)) || 1;
    const semHalf = curMo <= 6 ? 1 : 2;
    const isStafOnly = Store.role === 'Staf Media';
    const activePeriod = isStafOnly ? (window._stafKpiPeriod || 'semester') : (window._mediaKpiPeriod || 'month');
    const isYear = activePeriod === 'year';
    const isSem = isStafOnly && activePeriod === 'semester';
    const matchPeriod = function (dt) {
      const s = String(dt || '');
      if (isYear) return s.startsWith(curYr);
      if (isSem) {
        if (!s.startsWith(curYr + '-')) return false;
        const m = Number(s.slice(5, 7));
        return semHalf === 1 ? (m >= 1 && m <= 6) : (m >= 7 && m <= 12);
      }
      return s.startsWith(ym);
    };
    const pCont = contents.filter(c => matchPeriod(c.date || c.deadline || c.updated_at || ''));
    const isPub = c => c.status === 'published';
    const isPmbAcc = c => /pmb/i.test(String(c.account || c.brand || ''));
    const isVideoCont = c => {
      const t = String(c.type || '').toLowerCase();
      const pl = String(c.platform || '').toLowerCase();
      return t === 'reels' || t === 'video' || t.indexOf('video') > -1 || pl === 'youtube' || pl === 'tiktok';
    };

    const renderKpiCard = function (c, accent, extraBadge, withChecksKind) {
      const picNm = normalizeMediaName(c.pic) || '-';
      const collabCnt = getContentCollaborators(c).length;
      const tLow = String(c.type || '').toLowerCase();
      const fmtIco = (tLow === 'reels' || tLow === 'video' || tLow.indexOf('video') > -1) ? '🎬' : (c.platform === 'Desain & Cetak' ? '🖼️' : '🎨');
      const stCls = c.status === 'published' ? 'pill-ok' : (c.status === 'revision' ? 'pill-warn' : 'pill-info');
      const dtStr = c.date || c.deadline || '-';
      const reachNum = Number(c.reach || 0);
      return `
        <div onclick="App.closeModal();Views.openContentModal('${esc(c.id)}')" style="flex-shrink:0;padding:11px 13px;border-radius:10px;border:1px solid var(--border-light);border-left:4px solid ${accent};background:var(--bg-surface);cursor:pointer;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:var(--bg-subtle);border:1px solid var(--border-light);color:var(--text-primary);">${fmtIco} ${esc(c.type || c.platform || 'Konten')}</span>
              <span style="font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:999px;background:${accent}18;color:${accent};">${esc(c.account || c.platform || '-')}</span>
              ${extraBadge ? `<span style="font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(217,119,6,0.14);color:#B45309;">${esc(extraBadge)}</span>` : ''}
            </div>
            <span class="pill ${stCls}" style="font-size:10.5px;">${esc(STATUS_LABELS[c.status] || c.status)}</span>
          </div>
          <strong style="font-size:13.5px;line-height:1.35;color:var(--text-primary);">${esc(c.title)}</strong>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--text-muted);">
            <span>📅 ${esc(dtStr)} • 👤 ${esc(picNm)}${collabCnt ? ' (+' + collabCnt + ' tim)' : ''}</span>
            ${reachNum > 0 ? `<span class="tabular" style="font-weight:700;color:var(--text-secondary);">👁 ${reachNum.toLocaleString('id-ID')}</span>` : ''}
          </div>
          ${withChecksKind && c.status === 'published' ? renderPublishCheckButtons(c, withChecksKind) : ''}
        </div>
      `;
    };

    if (kind === 'my_karya') {
      const matchedMeUsr = (Store.data.users || []).find(usr => u.email && String(usr.email || '').trim().toLowerCase() === String(u.email || '').trim().toLowerCase());
      const resolvedMeNama = String((matchedMeUsr && matchedMeUsr.nama) || normalizeMediaName(u.nama) || u.nama || '').trim();
      const myNameLow = resolvedMeNama.toLowerCase();
      const myEmailLow = String(u.email || '').trim().toLowerCase();
      const myCont = pCont.filter(c => isUserInContentTeam(c, resolvedMeNama));
      const myBerita = (Store.data.berita || []).filter(b => matchPeriod(resolveBeritaDate(b)) && myNameLow && (String(b.penulis || '').toLowerCase().includes(myNameLow) || isSameMediaPerson(b.penulis, resolvedMeNama)));
      const myIdeas = (d.ideas || []).filter(id => {
        if (!isIdeaPublishedInPeriod(id, contents, matchPeriod)) return false;
        const au = getIdeaAuthor(id);
        const by = String(au.nama || id.pic || '').trim();
        const byEm = String(au.email || '').trim().toLowerCase();
        return (myEmailLow && byEm === myEmailLow) || (by && (by.toLowerCase() === myNameLow || isSameMediaPerson(by, resolvedMeNama)));
      });
      const myUploadVerifs = pCont.filter(c => {
        if (isUserInContentTeam(c, resolvedMeNama)) return false;
        const ch = getPublishChecks(c);
        return Object.keys(ch).some(k => ch[k] && ch[k].done && isSameMediaPerson(ch[k].by, resolvedMeNama));
      });
      const myTugasAdmin = (Store.data.tugas || []).filter(t => {
        if (String(t.status || '').toLowerCase() !== 'selesai') return false;
        const dt = t.deadline || t.updated_at || '';
        if (dt && !matchPeriod(dt)) return false;
        if (myCont.some(c => c.id === ('KTGS-' + t.id))) return false;
        return isSameMediaPerson(t.pic, resolvedMeNama);
      });
      const rows = [];
      myCont.forEach(c => {
        const isVid = isVideoCont(c);
        rows.push({
          accent: isVid ? '#D97706' : '#0B2945',
          badge: isVid ? '🎬 Project Video' : '🎨 Desain Konten',
          title: c.title,
          sub: (c.date || c.deadline || '-') + ' • ' + (c.account || '-') + ' • ' + (c.type || '-'),
          pillText: STATUS_LABELS[c.status] || c.status,
          pillCls: c.status === 'published' ? 'pill-ok' : (c.status === 'revision' ? 'pill-warn' : 'pill-info'),
          onclick: `App.closeModal();Views.openContentModal('${esc(c.id)}')`
        });
      });
      myBerita.forEach(b => rows.push({
        accent: '#2563EB',
        badge: '📰 Berita Humas',
        title: b.judul || 'Berita Humas',
        sub: resolveBeritaDate(b) + ' • Humas Center',
        pillText: b.status || 'Terbit',
        pillCls: b.status === 'Terbit' ? 'pill-ok' : 'pill-info',
        onclick: `App.closeModal();App.go('humas')`
      }));
      myIdeas.forEach(i => rows.push({
        accent: '#7C3AED',
        badge: '💡 Bank Ide',
        title: i.title || 'Ide Konten',
        sub: (i.pillar || 'Umum') + ' • ' + (i.platform || '-'),
        pillText: i.status || 'Tercatat',
        pillCls: 'pill-gold',
        onclick: `App.closeModal();App.go('media-ideas')`
      }));
      myUploadVerifs.forEach(c => rows.push({
        accent: '#15803D',
        badge: '✅ Verifikasi Upload',
        title: c.title,
        sub: (c.date || '-') + ' • Admin sosmed (' + (c.platform || '-') + ')',
        pillText: 'Tercentang',
        pillCls: 'pill-ok',
        onclick: `App.closeModal();Views.openContentModal('${esc(c.id)}')`
      }));
      myTugasAdmin.forEach(t => rows.push({
        accent: '#087E85',
        badge: '📋 Tugas Admin',
        title: t.judul || 'Tugas Staf',
        sub: (t.deadline || '-') + ' • ' + (t.bidang || 'Media'),
        pillText: 'Selesai',
        pillCls: 'pill-ok',
        onclick: `App.closeModal();App.go('tugas')`
      }));
      const tgtKarya = isYear ? 36 : (isSem ? 18 : 3);
      const vidCnt = myCont.filter(isVideoCont).length;
      const desCnt = myCont.length - vidCnt;
      return App.openModal('Karya & Kontribusi Lintas Bidang (' + rows.length + '/' + tgtKarya + ')', `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:8px;margin-bottom:12px;">
          <div style="padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border-left:3px solid #0B2945;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">🎨 Desain</small><strong class="tabular" style="font-size:15px;">${desCnt}</strong></div>
          <div style="padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border-left:3px solid #D97706;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">🎬 Video</small><strong class="tabular" style="font-size:15px;">${vidCnt}</strong></div>
          <div style="padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border-left:3px solid #2563EB;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">📰 Berita</small><strong class="tabular" style="font-size:15px;">${myBerita.length}</strong></div>
          <div style="padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border-left:3px solid #15803D;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">💡 Ide/Admin</small><strong class="tabular" style="font-size:15px;">${myIdeas.length + myUploadVerifs.length + myTugasAdmin.length}</strong></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto;padding-right:2px;">
          ${rows.length ? rows.map(r => `
            <div onclick="${r.onclick}" style="flex-shrink:0;padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);border-left:4px solid ${r.accent};background:var(--bg-surface);cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div style="min-width:0;flex:1;">
                <span style="display:inline-block;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:${r.accent}18;color:${r.accent};margin-bottom:3px;">${r.badge}</span>
                <strong style="display:block;font-size:13.5px;">${esc(r.title)}</strong>
                <small style="color:var(--text-muted);">${esc(r.sub)}</small>
              </div>
              <span class="pill ${r.pillCls}">${esc(r.pillText)}</span>
            </div>
          `).join('') : '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada karya tercatat di periode ini. Anda bisa berkontribusi lewat Desain, Project Video/Kolaborasi, Berita, atau Bank Ide.</div>'}
        </div>
      `, '<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>');
    }

    if (kind === 'team_all') {
      const mult = isYear ? 12 : (isSem ? 6 : 1);
      const listIgK = pCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmbAcc(c));
      const listIgP = pCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmbAcc(c));
      const listReels = pCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels');
      const listBerita = (Store.data.berita || []).filter(b => b.status === 'Terbit' && matchPeriod(resolveBeritaDate(b)));
      const tgtK = 8 * mult, tgtP = 8 * mult, tgtR = 4 * mult;
      const secBox = function (secKey, title, badgeTxt, accent, bodyHtml) {
        return `
          <div data-kpi-sec="${secKey}" style="flex-shrink:0;border:1px solid var(--border-light);border-radius:12px;background:var(--bg-subtle);margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:${accent}14;border-bottom:1px solid var(--border-light);border-radius:11px 11px 0 0;">
              <strong style="font-size:12.5px;color:${accent};">${title}</strong>
              <span class="tabular" style="font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:${accent};color:#fff;">${badgeTxt}</span>
            </div>
            <div style="padding:8px;display:flex;flex-direction:column;gap:7px;">${bodyHtml}</div>
          </div>
        `;
      };
      return App.openModal('Rincian Target Wajib Tim Media (SOP Pola A)', `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin-bottom:12px;">
          <button type="button" onclick="Views.filterTeamKpiModal('all', this)" class="kpi-tab-card" style="text-align:left;padding:8px 10px;border-radius:8px;border:1.5px solid #0B2945;background:var(--bg-subtle);cursor:pointer;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">📊 Semua</small><strong class="tabular" style="font-size:14px;">${listIgK.length + listIgP.length + listReels.length + listBerita.length} item</strong></button>
          <button type="button" onclick="Views.filterTeamKpiModal('igk', this)" class="kpi-tab-card" style="text-align:left;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light);border-left:3px solid #0B2945;background:var(--bg-subtle);cursor:pointer;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">🏛️ IG Kampus</small><strong class="tabular" style="font-size:14px;">${listIgK.length}/${tgtK}</strong></button>
          <button type="button" onclick="Views.filterTeamKpiModal('igp', this)" class="kpi-tab-card" style="text-align:left;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light);border-left:3px solid #15803D;background:var(--bg-subtle);cursor:pointer;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">🎓 IG PMB</small><strong class="tabular" style="font-size:14px;">${listIgP.length}/${tgtP}</strong></button>
          <button type="button" onclick="Views.filterTeamKpiModal('reels', this)" class="kpi-tab-card" style="text-align:left;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light);border-left:3px solid #D97706;background:var(--bg-subtle);cursor:pointer;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">🎬 Reels</small><strong class="tabular" style="font-size:14px;">${listReels.length}/${tgtR}</strong></button>
          <button type="button" onclick="Views.filterTeamKpiModal('berita', this)" class="kpi-tab-card" style="text-align:left;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light);border-left:3px solid #2563EB;background:var(--bg-subtle);cursor:pointer;"><small style="color:var(--text-muted);display:block;font-size:10.5px;">📰 Berita</small><strong class="tabular" style="font-size:14px;">${listBerita.length}</strong></button>
        </div>
        <div id="teamKpiModalList" style="display:block;max-height:54vh;overflow-y:auto;padding-right:2px;">
          ${secBox('igk', '🏛️ IG Kampus (@ihm_campus)', listIgK.length + '/' + tgtK, '#0B2945',
            listIgK.length ? listIgK.map(c => renderKpiCard(c, '#0B2945', String(c.type || '').toLowerCase() === 'reels' ? 'Masuk Target Reels' : '', '')).join('') : '<div style="padding:10px;text-align:center;color:var(--text-muted);font-size:12px;">Belum ada konten IG Kampus terbit di periode ini.</div>'
          )}
          ${secBox('igp', '🎓 IG PMB (@pmb_ihm)', listIgP.length + '/' + tgtP, '#15803D',
            listIgP.length ? listIgP.map(c => renderKpiCard(c, '#15803D', String(c.type || '').toLowerCase() === 'reels' ? 'Masuk Target Reels' : '', '')).join('') : '<div style="padding:10px;text-align:center;color:var(--text-muted);font-size:12px;">Belum ada konten IG PMB terbit di periode ini.</div>'
          )}
          ${secBox('reels', '🎬 Video Reels Gabungan', listReels.length + '/' + tgtR, '#D97706',
            listReels.length ? listReels.map(c => renderKpiCard(c, '#D97706', '', '')).join('') : '<div style="padding:10px;text-align:center;color:var(--text-muted);font-size:12px;">Belum ada Video Reels terbit di periode ini.</div>'
          )}
          ${secBox('berita', '📰 Berita Humas Center (Terbit)', listBerita.length + ' Rilis', '#2563EB',
            listBerita.length ? listBerita.map(b => `
              <div onclick="App.closeModal();App.go('humas')" style="flex-shrink:0;padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);border-left:4px solid #2563EB;background:var(--bg-surface);cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                <div style="min-width:0;flex:1;">
                  <strong style="display:block;font-size:13px;">${esc(b.judul || 'Berita Humas')}</strong>
                  <small style="color:var(--text-muted);">📅 ${esc(resolveBeritaDate(b))} • ✍️ ${esc(b.penulis || 'Humas')}</small>
                </div>
                <span class="pill pill-ok" style="font-size:10.5px;">Terbit</span>
              </div>
            `).join('') : '<div style="padding:10px;text-align:center;color:var(--text-muted);font-size:12px;">Belum ada rilis berita terbit di periode ini.</div>'
          )}
        </div>
      `, '<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>');
    }

    const map = {
      ig_kampus: { title: 'Konten IG Kampus Terbit', accent: '#0B2945', list: pCont.filter(c => isPub(c) && c.platform === 'Instagram' && !isPmbAcc(c)) },
      ig_pmb: { title: 'Konten IG PMB Terbit', accent: '#15803D', list: pCont.filter(c => isPub(c) && c.platform === 'Instagram' && isPmbAcc(c)) },
      reels: { title: 'Video Reels Gabungan Terbit', accent: '#D97706', list: pCont.filter(c => isPub(c) && String(c.type || '').toLowerCase() === 'reels') },
      nonsosmed: { title: 'Desain Non-Sosmed / Cetak', accent: '#6D28D9', list: pCont.filter(c => c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak') },
      verif_upload: { title: 'Verifikasi Upload & Desain Non-Sosmed', accent: '#2563EB', list: pCont.filter(c => isPub(c) || c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak') },
      my_all: { title: 'Tugas Konten & Kolaborasi Saya (' + (u.nama || '-') + ')', accent: '#15803D', list: pCont.filter(c => isUserInContentTeam(c, u.nama)) },
      my_nonsosmed: { title: 'Desain Non-Sosmed Saya', accent: '#D97706', list: pCont.filter(c => isUserInContentTeam(c, u.nama) && (c.platform === 'Desain & Cetak' || c.account === 'Internal Kampus / Cetak')) }
    };
    const info = map[kind] || { title: 'Daftar Konten', accent: '#0B2945', list: pCont };
    const pubInList = info.list.filter(isPub).length;
    const progInList = info.list.length - pubInList;
    App.openModal(info.title + ' (' + info.list.length + ')', `
      ${info.list.length ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);font-size:12px;">
          <span class="pill pill-info">Total: <strong>${info.list.length}</strong></span>
          <span class="pill pill-ok">Terbit: <strong>${pubInList}</strong></span>
          ${progInList ? `<span class="pill pill-warn">Proses/Review: <strong>${progInList}</strong></span>` : ''}
        </div>
      ` : ''}
      <div style="display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow-y:auto;">
        ${info.list.length ? info.list.map(c => renderKpiCard(c, info.accent, '', kind === 'verif_upload' ? 'kpi:verif_upload' : '')).join('') : '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px;">Belum ada konten pada kategori ini untuk periode yang dipilih.</div>'}
      </div>
    `, '<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>');
  };

  window.Views.openMediaStatModal = function (kind) {
    const contents = md().contents || [];
    const today = todayIso();
    const ym = today.slice(0, 7);
    const lateUnique = [];
    const seenLate = {};
    contents.forEach(c => {
      const isLate = (c.date && c.date < today && c.status !== 'published') || (c.deadline && c.deadline < today && c.status !== 'published' && c.status !== 'scheduled');
      if (isLate && !seenLate[c.id]) { seenLate[c.id] = true; lateUnique.push(c); }
    });
    const map = {
      month: { title: 'Konten Bulan Ini', list: contents.filter(c => (c.date || '').startsWith(ym)) },
      working: { title: 'Konten Dikerjakan (Draft & In Progress)', list: contents.filter(c => c.status === 'draft' || c.status === 'in_progress') },
      draft: { title: 'Konten Status: Draft', list: contents.filter(c => c.status === 'draft') },
      in_progress: { title: 'Konten Sedang Dikerjakan', list: contents.filter(c => c.status === 'in_progress') },
      content_done: { title: 'Konten Siap Review (Content Done)', list: contents.filter(c => c.status === 'content_done') },
      revision: { title: 'Konten Perlu Revisi', list: contents.filter(c => c.status === 'revision') },
      published: { title: 'Konten Terbit (Published)', list: contents.filter(c => c.status === 'published') },
      scheduled: { title: 'Konten Terjadwal', list: contents.filter(c => c.status === 'scheduled') },
      late: { title: 'Konten Terlambat (Lewat Deadline / Jadwal)', list: lateUnique },
      late_deadline: { title: 'Konten Deadline Terlewat', list: lateUnique },
      overdue_post: { title: 'Konten Lewat Jadwal Tayang', list: lateUnique }
    };
    const cfg = map[kind] || { title: 'Daftar Konten', list: contents };
    const isAdminDarurat = Store.role === 'Super Admin';
    const todayMs = new Date(today + 'T00:00:00').getTime();
    App.openModal(cfg.title + ' (' + cfg.list.length + ')', cfg.list.length ? `
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#B45309;background:rgba(217,119,6,0.12);padding:2px 8px;border-radius:999px;">● PMB</span>
        <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#1D4ED8;background:rgba(29,78,216,0.1);padding:2px 8px;border-radius:999px;">● Kampus</span>
        <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#DC2626;background:rgba(220,38,38,0.1);padding:2px 8px;border-radius:999px;">● YouTube</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${cfg.list.map(c => {
          const ch = getChannelStyle(c.account, c.platform);
          let reviewMetaHtml = '';
          let remindBtnHtml = '';
          if (kind === 'content_done' && isAdminDarurat) {
            const doneRaw = String(c.content_done_at || c.updated_at || c.date || '').trim();
            const doneIso = doneRaw ? doneRaw.slice(0, 10) : '';
            let doneLbl = '-';
            let diffDays = 0;
            if (/^\d{4}-\d{2}-\d{2}$/.test(doneIso)) {
              const dtMs = new Date(doneIso + 'T00:00:00').getTime();
              diffDays = Math.max(0, Math.round((todayMs - dtMs) / 86400000));
              try {
                doneLbl = new Date(doneIso + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
              } catch (_) { doneLbl = doneIso; }
            }
            const pillCls = diffDays >= 3 ? 'pill-err' : (diffDays >= 1 ? 'pill-warn' : 'pill-info');
            const waitTxt = doneLbl === '-' ? 'Tanggal siap review belum tercatat' : ('Siap Review: ' + doneLbl + ' • ' + (diffDays === 0 ? 'Hari ini' : ('Lewat ' + diffDays + ' hari')));
            reviewMetaHtml = `<div style="margin-top:5px;"><span class="pill ${pillCls}" style="font-size:10.5px;padding:2px 8px;">🕒 ${esc(waitTxt)}</span></div>`;
            const isPmb = /pmb/i.test(String(c.account || c.brand || c.title || ''));
            const koorLbl = isPmb ? '📲 WA Koor PMB' : '📲 WA Koor Kampus';
            remindBtnHtml = `<button type="button" class="btn btn-gold btn-xs" onclick="event.stopPropagation();Views.sendReviewReminderWa('${esc(c.id)}', this)" title="Kirim pengingat WA otomatis ke Koordinator terkait">${koorLbl}</button>`;
          }
          return `
          <div class="mobile-stack-item" onclick="App.closeModal();Views.openContentModal('${esc(c.id)}')" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:var(--bg-subtle);border-left:4px solid ${ch.fg};border-radius:10px;cursor:pointer;">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                <strong style="font-size:13.5px;">${esc(c.title)}</strong>
                ${accountBadgeHtml(c.account, c.platform)}
              </div>
              <small style="color:var(--text-muted);display:block;">PIC: ${esc(normalizeMediaName(c.pic) || 'Belum ditugaskan')} • ${esc(c.platform)} • ${c.date ? 'Tayang: ' + esc(c.date) + (c.time ? ' ' + esc(c.time) : '') : 'Deadline: ' + esc(c.deadline || '-')}</small>
              ${reviewMetaHtml}
              ${c.status === 'published' ? renderPublishCheckButtons(c, kind) : ''}
            </div>
            <div class="mobile-stack-actions" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex-shrink:0;">
              <span class="pill pill-info">${esc(STATUS_LABELS[c.status] || c.status)}</span>
              ${remindBtnHtml}
            </div>
          </div>
          `;
        }).join('')}
      </div>
    ` : '<div style="padding:20px;text-align:center;color:var(--text-muted);">Belum ada konten pada kategori ini.</div>', `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>`);
  };

  window.Views.sendReviewReminderWa = function (contentId, btnEl) {
    if (Store.role !== 'Super Admin') return App.toast('Fitur ini khusus Admin Darurat.', 'err');
    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Mengirim WA...'; }
    API.call('media.remindReviewWa', { id: contentId }).then(function (res) {
      if (res && res.success) {
        App.toast(res.message || 'Pengingat WA otomatis terkirim ke Koordinator!', 'ok');
        if (btnEl) { btnEl.textContent = '✓ Terkirim'; }
      } else {
        App.toast((res && res.message) || 'Gagal mengirim WA pengingat.', 'err');
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = origText; }
      }
    }).catch(function (err) {
      App.toast((err && err.message) || 'Gagal menghubungi server untuk kirim WA.', 'err');
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = origText; }
    });
  };

  let _metricImgs = [];

  function normalizeDriveImgUrl(u) {
    const s = String(u || '').trim();
    if (!s) return '';
    const m = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([A-Za-z0-9_-]{15,})/);
    if (m && m[1]) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000';
    return s;
  }

  function resolvePublishedThumb(c) {
    if (!c) return '';
    const pub = String(c.publishedUrl || '').trim();
    if (!pub) return '';
    const ytM = pub.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
    const igM = pub.match(/(?:instagram\.com|instagr\.am)\/(?:[^/?#]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
    if (ytM) return 'https://i.ytimg.com/vi/' + ytM[1] + '/hqdefault.jpg';
    if (igM) return '/api/ig-thumb?code=' + encodeURIComponent(igM[1]);
    if (/\.(jpg|jpeg|png|webp)(\?|$)/i.test(pub)) return pub;
    return '';
  }

  function resolveContentThumb(c) {
    if (!c) return '';
    const pubThumb = resolvePublishedThumb(c);
    const rawT = String(c.thumb_url || '').trim();
    if (rawT) {
      // Abaikan URL CDN Instagram lama yang cepat kedaluwarsa jika link postingan tersedia
      if (pubThumb && /(?:scontent|cdninstagram|instagram\.com\/p\/[^/]+\/media)/i.test(rawT)) {
        return pubThumb;
      }
      return normalizeDriveImgUrl(rawT);
    }
    return pubThumb;
  }

  window.Views.openMetricUpdateModal = function (contentId) {
    const c = (md().contents || []).find(x => x.id === contentId);
    if (!c) return;
    _metricImgs = [];
    const thumb = resolveContentThumb(c);
    App.openModal('Update Metrik — ' + c.title, `
      <div id="muPasteZone" tabindex="0" onpaste="Views.onMetricImgPaste(event)" style="outline:none;">
        ${thumb ? `
          <div style="display:flex;align-items:center;gap:12px;padding:10px;background:var(--bg-subtle);border-radius:10px;margin-bottom:12px;">
            <img src="${esc(thumb)}" referrerpolicy="no-referrer" alt="" style="width:68px;height:68px;object-fit:cover;border-radius:8px;flex-shrink:0;border:1px solid var(--border);" onerror="this.style.display='none';"/>
            <div style="min-width:0;flex:1;">
              <strong style="display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.title)}</strong>
              <small style="color:var(--text-muted);display:block;">${esc(c.platform)} • ${esc(c.date || '-')}</small>
              ${c.publishedUrl ? `<a href="${esc(c.publishedUrl)}" target="_blank" rel="noopener" style="font-size:12px;font-weight:700;color:var(--info-text,#2563EB);">↗ Buka Postingan Asli</a>` : ''}
            </div>
          </div>
        ` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;background:var(--bg-subtle);border-radius:10px;margin-bottom:12px;font-size:12.5px;">
          <span>🕒 <strong>Aturan:</strong> Update metrik 7 hari pasca upload (bisa diperbarui kapan saja).</span>
          <span style="color:var(--text-muted);">${c.metrics_updated_at ? 'Terakhir update: <b>' + esc(c.metrics_updated_at) + '</b>' : 'Belum pernah diupdate'}</span>
        </div>

        <div style="border:2px dashed var(--border);border-radius:12px;padding:14px;text-align:center;margin-bottom:12px;">
          <div style="font-size:13px;font-weight:700;margin-bottom:4px;">Upload atau Tekan <kbd style="padding:2px 6px;border:1px solid var(--border);border-radius:4px;">Ctrl+V</kbd> untuk Paste Screenshot Insight (Maks. 5 Gambar)</div>
          <small style="color:var(--text-muted);display:block;margin-bottom:10px;">Screenshot dari Instagram / Meta Business Suite akan dianalisis otomatis oleh AI.</small>
          <input type="file" id="muFileInp" accept="image/*" multiple style="display:none;" onchange="Views.onMetricImgSelect(event)"/>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('muFileInp').click()">${icon('upload')} Pilih Gambar (Maks 5)</button>
            <button type="button" class="btn btn-navy btn-xs" id="btnMuAnalyze" onclick="Views.analyzeMetricScreenshotsAI()">${icon('sparkles')} Analisis Screenshot dengan AI</button>
          </div>
          <div id="muImgPreview" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px;"></div>
        </div>

        <form id="frmMetricUpd" onsubmit="Views.saveMetricUpdate(event, '${esc(c.id)}')">
          <div class="grid grid-2" style="margin-bottom:8px;">
            <div class="form-group"><label class="form-label">Tanggal Tayang Aktual</label><input type="date" class="input" id="muDate" value="${esc(c.date || '')}"/></div>
            <div class="form-group"><label class="form-label">Jam Tayang Aktual <small style="color:var(--text-muted);font-weight:400;">(untuk Heatmap ER)</small></label><input type="time" class="input" id="muTime" value="${esc(c.time || '')}"/></div>
          </div>
          <div class="grid grid-3">
            <div class="form-group"><label class="form-label">Views / Reach</label><input type="number" min="0" class="input" id="muReach" value="${Number(c.reach || 0)}"/></div>
            <div class="form-group"><label class="form-label">Likes</label><input type="number" min="0" class="input" id="muLikes" value="${Number(c.likes || 0)}"/></div>
            <div class="form-group"><label class="form-label">Komentar</label><input type="number" min="0" class="input" id="muComments" value="${Number(c.comments || 0)}"/></div>
            <div class="form-group"><label class="form-label">Share</label><input type="number" min="0" class="input" id="muShares" value="${Number(c.shares || 0)}"/></div>
            <div class="form-group"><label class="form-label">Save</label><input type="number" min="0" class="input" id="muSaves" value="${Number(c.saves || 0)}"/></div>
          </div>
        </form>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal();Views.openContentModal('${esc(c.id)}')" style="margin-right:auto;">Edit Detail Konten</button>
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmMetricUpd').requestSubmit()">Simpan Metrik</button>
    `);
    setTimeout(() => document.getElementById('muPasteZone')?.focus(), 80);
  };

  function renderMetricPreviews() {
    const box = document.getElementById('muImgPreview');
    if (!box) return;
    box.innerHTML = _metricImgs.map((img, i) => `
      <div style="position:relative;width:68px;height:68px;border-radius:8px;overflow:hidden;border:1px solid var(--border);">
        <img src="data:${img.mimeType};base64,${img.data}" style="width:100%;height:100%;object-fit:cover;"/>
        <button type="button" onclick="Views.removeMetricImg(${i})" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;border:none;background:rgba(0,0,0,0.7);color:#fff;font-size:11px;line-height:1;cursor:pointer;">×</button>
      </div>
    `).join('');
  }

  function pushMetricFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    if (_metricImgs.length >= 5) { App.toast('Maksimal 5 gambar screenshot.', 'warn'); return; }
    const reader = new FileReader();
    reader.onload = function (ev) {
      const dataUrl = String(ev.target.result || '');
      const parts = dataUrl.split(',');
      if (parts.length < 2) return;
      if (_metricImgs.length < 5) {
        _metricImgs.push({ mimeType: file.type || 'image/png', data: parts[1] });
        renderMetricPreviews();
      }
    };
    reader.readAsDataURL(file);
  }

  window.Views.removeMetricImg = function (idx) { _metricImgs.splice(idx, 1); renderMetricPreviews(); };
  window.Views.onMetricImgSelect = function (e) { Array.from(e.target.files || []).forEach(pushMetricFile); };
  window.Views.onMetricImgPaste = function (e) {
    const items = (e.clipboardData && e.clipboardData.items) || [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.startsWith('image/')) {
        e.preventDefault();
        pushMetricFile(items[i].getAsFile());
      }
    }
  };

  window.Views.analyzeMetricScreenshotsAI = async function () {
    if (!_metricImgs.length) return App.toast('Upload atau Ctrl+V minimal 1 screenshot terlebih dahulu.', 'warn');
    const btn = document.getElementById('btnMuAnalyze');
    if (btn) { btn.disabled = true; btn.textContent = 'Menganalisis AI...'; }
    try {
      const res = await API.call('media.aiGenerate', {
        prompt: 'Ekstrak angka metrik dari screenshot insight Instagram/sosmed ini. Kembalikan HANYA JSON valid tanpa markdown dengan key persis: {"reach":0,"likes":0,"comments":0,"shares":0,"saves":0,"posted_time":""}. Ambil Views/Reach utama sebagai reach, dan jika ada jam posting isi posted_time format HH:MM (24 jam).',
        images: _metricImgs
      });
      if (!res || !res.success || !res.data || !res.data.text) throw new Error('AI tidak mengembalikan data.');
      const match = String(res.data.text).match(/\{[\s\S]*?\}/);
      if (!match) throw new Error('Format angka tidak terbaca oleh AI.');
      const parsed = JSON.parse(match[0]);
      if (parsed.reach != null) document.getElementById('muReach').value = Number(parsed.reach) || 0;
      if (parsed.likes != null) document.getElementById('muLikes').value = Number(parsed.likes) || 0;
      if (parsed.comments != null) document.getElementById('muComments').value = Number(parsed.comments) || 0;
      if (parsed.shares != null) document.getElementById('muShares').value = Number(parsed.shares) || 0;
      if (parsed.saves != null) document.getElementById('muSaves').value = Number(parsed.saves) || 0;
      if (parsed.posted_time && /^\d{1,2}:\d{2}/.test(String(parsed.posted_time))) {
        const tm = String(parsed.posted_time).trim().padStart(5, '0').slice(0, 5);
        const muT = document.getElementById('muTime');
        if (muT && !muT.value) muT.value = tm;
      }
      App.toast('Metrik berhasil diekstrak oleh AI! Periksa lalu klik Simpan Metrik.', 'ok');
    } catch (err) {
      App.toast('Analisis AI: ' + (err.message || 'Gagal membaca screenshot'), 'err');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = icon('sparkles') + ' Analisis Screenshot dengan AI'; }
    }
  };

  window.Views.saveMetricUpdate = function (e, contentId) {
    e.preventDefault();
    const stamp = new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    let updatedItem = null;
    Store.mutate(function (s) {
      const idx = (s.mediaData.contents || []).findIndex(x => x.id === contentId);
      if (idx >= 0) {
        const muD = document.getElementById('muDate')?.value || '';
        const muT = document.getElementById('muTime')?.value || '';
        s.mediaData.contents[idx] = Object.assign({}, s.mediaData.contents[idx], {
          date: muD || s.mediaData.contents[idx].date || '',
          time: muT || '',
          reach: Number(document.getElementById('muReach').value || 0),
          likes: Number(document.getElementById('muLikes').value || 0),
          comments: Number(document.getElementById('muComments').value || 0),
          shares: Number(document.getElementById('muShares').value || 0),
          saves: Number(document.getElementById('muSaves').value || 0),
          metrics_updated_at: stamp
        });
        updatedItem = s.mediaData.contents[idx];
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Metrik konten disimpan (' + stamp + ')!', 'ok');
    if (updatedItem) API.call('media.saveContent', updatedItem).catch(function () {});
  };

  window.Views.advanceContentField = function (nextId) {
    if (!nextId) return;
    setTimeout(function () {
      const el = document.getElementById(nextId);
      if (!el) return;
      el.focus();
      try {
        if (typeof el.showPicker === 'function') el.showPicker();
      } catch (e) {}
    }, 60);
  };

  window.Views.onContentCampaignChange = function (campId, isNew) {
    const mcType = document.getElementById('mcType');
    const lockNote = document.getElementById('mcTypeLockNote');
    if (mcType) {
      Array.prototype.slice.call(mcType.options).forEach(function (opt) {
        if (opt.value) opt.disabled = false;
      });
      mcType.style.pointerEvents = '';
      mcType.style.background = '';
      mcType.removeAttribute('title');
    }
    if (lockNote) lockNote.textContent = '';

    const isRestrictedRole = (Store.role === 'Koordinator Media' || Store.role === 'Staf Media');
    if (isRestrictedRole && mcType && campId && campId !== '__none__') {
      const camp = (md().campaigns || []).find(x => x.id === campId);
      const campNm = String((camp && camp.name) || '').trim();
      if (/reels/i.test(campNm)) {
        const reelsOpt = Array.prototype.slice.call(mcType.options).find(o => /^reels$/i.test(o.value));
        if (reelsOpt) {
          mcType.value = reelsOpt.value;
          Array.prototype.slice.call(mcType.options).forEach(function (opt) {
            opt.disabled = (opt.value !== reelsOpt.value);
          });
          mcType.style.pointerEvents = 'none';
          mcType.style.background = 'var(--bg-subtle)';
          mcType.title = 'Terkunci ke Reels karena Campaign Reels dipilih';
          if (lockNote) lockNote.textContent = '🔒 Terkunci Reels (Campaign Reels)';
        }
      } else if (/pmb|kampus|campus/i.test(campNm)) {
        Array.prototype.slice.call(mcType.options).forEach(function (opt) {
          if (/^reels$/i.test(opt.value)) opt.disabled = true;
        });
        if (/^reels$/i.test(mcType.value)) mcType.value = '';
        if (lockNote) lockNote.textContent = '🚫 Reels dinonaktifkan (gunakan Campaign Reels)';
      }
    }
    if (isNew && campId) Views.advanceContentField('mcAcc');
  };

  window.Views.onContentStatusChange = function (val, isNew) {
    const revWrap = document.getElementById('mcRevNoteWrap');
    const revInp = document.getElementById('mcRevNote');
    const canRevise = getAllowedStatusesForUser(Store.user, Store.role).includes('revision');
    if (revWrap && canRevise) {
      const show = (val === 'revision');
      revWrap.style.display = show ? 'block' : 'none';
      if (revInp) revInp.required = show;
      if (show && revInp) { setTimeout(() => revInp.focus(), 60); return; }
    }
    if (isNew && val) Views.advanceContentField('mcDeadline');
  };

  let _pendingContentImg = null;
  let _removedContentImg = false;
  let _pendingIdeaImg = null;
  let _removedIdeaImg = false;

  window.Views.previewContentImage = function (src) {
    if (!src) return;
    let lb = document.getElementById('mcImgLightbox');
    if (lb) lb.remove();
    lb = document.createElement('div');
    lb.id = 'mcImgLightbox';
    lb.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;gap:12px;';
    lb.onclick = function (e) { if (e.target === lb) lb.remove(); };
    lb.innerHTML = `
      <img src="${esc(src)}" alt="Preview Konten" style="max-width:94vw;max-height:82vh;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,0.45);object-fit:contain;background:#fff;"/>
      <div style="display:flex;gap:10px;">
        <a href="${esc(src)}" target="_blank" rel="noopener" class="btn btn-gold btn-sm">Buka di Tab Baru</a>
        <button type="button" class="btn btn-outline btn-sm" style="background:#fff;color:#0F172A;" onclick="document.getElementById('mcImgLightbox').remove()">Tutup</button>
      </div>
    `;
    document.body.appendChild(lb);
  };

  async function handleContentImageFile(f, fromPaste) {
    if (!f) return;
    if (!/^image\//i.test(f.type)) {
      return App.toast('Harap pilih/tempel file gambar (JPG/PNG/WEBP).', 'warn');
    }
    const item = await compressImageFile(f);
    if (fromPaste && (!item.name || item.name === 'image.png')) {
      item.name = 'paste-desain-' + Date.now().toString(36) + '.png';
    }
    _pendingContentImg = item;
    _removedContentImg = false;
    const wrap = document.getElementById('mcImgPreviewWrap');
    if (wrap) {
      wrap.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <img src="${esc(item.previewUrl)}" alt="Preview" onclick="Views.previewContentImage('${esc(item.previewUrl)}')" style="width:110px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;" title="Klik untuk perbesar"/>
          <div style="min-width:0;flex:1;">
            <strong style="display:block;font-size:12.5px;">${esc(item.name)}</strong>
            <small style="color:var(--ok-text, #15803D);display:block;">${fromPaste ? '📋 Berhasil ditempel (Ctrl+V)! ' : ''}Siap diunggah saat klik Simpan Konten • Klik gambar untuk perbesar</small>
            <button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:6px;" onclick="Views.removeContentImage()">Hapus Gambar</button>
          </div>
        </div>
      `;
    }
    if (fromPaste) App.toast('Gambar desain berhasil ditempel dari clipboard!', 'ok');
  }

  window.Views.onContentImageSelect = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    if (!/^image\//i.test(f.type)) {
      inp.value = '';
      return App.toast('Harap pilih file gambar (JPG/PNG/WEBP).', 'warn');
    }
    await handleContentImageFile(f, false);
  };

  window.Views.removeContentImage = function () {
    _pendingContentImg = null;
    _removedContentImg = true;
    const inp = document.getElementById('mcImgFile');
    if (inp) inp.value = '';
    const wrap = document.getElementById('mcImgPreviewWrap');
    if (wrap) wrap.innerHTML = '<small style="color:var(--text-muted);">Belum ada gambar diunggah.</small>';
  };

  window.Views.openContentModal = function (id, presetDate, prefill) {
    _pendingContentImg = null;
    _removedContentImg = false;
    const d = md();
    const s = mSet();
    const cur = id ? (d.contents || []).find(x => x.id === id) : null;
    const isNew = !cur;
    const c = cur || Object.assign({
      id: '', title: '', campaignId: '', account: '', platform: '', type: '',
      pillar: '', date: presetDate || '', time: '', deadline: '', status: '',
      pic: (Store.user && Store.user.nama) || s.teams[0], assign: '', brief: '', source: '', hasil: '', caption: '', hashtags: '',
      publishedUrl: '', reach: 0, likes: 0, comments: 0, shares: 0, saves: 0
    }, prefill || {});
    const linkedIdea = cur
      ? (d.ideas || []).find(i => i.contentId === cur.id || (i.status === 'Converted' && String(i.title || '').trim().toUpperCase() === String(cur.title || '').trim().toUpperCase()))
      : null;
    const resolvedSource = String(c.source || (linkedIdea && linkedIdea.source) || '').trim();
    const resolvedSourceHref = resolvedSource ? (/^https?:\/\//i.test(resolvedSource) ? resolvedSource : (/\./.test(resolvedSource) ? 'https://' + resolvedSource : '')) : '';
    const notes = cur ? (d.notes || []).filter(n => n.contentId === cur.id) : [];

    const isStafMedia = Store.role === 'Staf Media';
    const isLead = ['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role);
    const canEditOthers = isLead || hasEditorialPerm(Store.user, Store.role);
    const curUserName = String((Store.user && Store.user.nama) || '').trim().toLowerCase();
    const fixedPic = cur
      ? normalizeMediaName(c.pic)
      : (isStafMedia ? ((Store.user && Store.user.nama) || '') : (prefill && prefill.pic ? normalizeMediaName(prefill.pic) : ''));
    const canEditContent = canEditOthers || !cur || !fixedPic || isUserInContentTeam(c, curUserName);
    const curCollabs = getContentCollaborators(c);
    const curCollabsLow = curCollabs.map(x => x.toLowerCase());
    const allMediaTeam = getMediaTeamNames(true);
    const stafMediaUsers = getMediaTeamNames(false);
    const picOptions = stafMediaUsers.slice();
    if (isLead) {
      allMediaTeam.forEach(nm => { if (!picOptions.some(x => x.toLowerCase() === nm.toLowerCase())) picOptions.push(nm); });
      const meName = String((Store.user && Store.user.nama) || '').trim();
      if (meName && !picOptions.some(x => x.toLowerCase() === meName.toLowerCase())) picOptions.push(meName);
    }
    if (fixedPic && !picOptions.some(x => x.toLowerCase() === String(fixedPic).toLowerCase())) picOptions.unshift(fixedPic);
    const collabCandidates = allMediaTeam.filter(nm => nm.toLowerCase() !== String(fixedPic || '').toLowerCase());
    const allowedStatuses = getAllowedStatusesForUser(Store.user, Store.role);
    const canWriteRevNote = allowedStatuses.includes('revision');
    const revNoteInfo = cur && cur.status === 'revision' ? getLatestRevisionNote(cur.id, cur) : null;
    const campVal = cur ? (c.campaignId || '__none__') : (c.campaignId || '');

    App.openModal(cur ? (canEditContent ? 'Detail & Edit Konten' : 'Detail Konten (Hanya Baca)') : 'Konten Baru', `
      <form id="frmPvContent" onsubmit="Views.savePvContent(event, '${esc(c.id)}', '${esc((prefill && prefill._ideaId) || '')}')">
        ${!canEditContent ? `
          <div style="padding:10px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);margin-bottom:14px;font-size:13px;color:var(--text-secondary);">
            🔒 Konten ini ditugaskan ke <strong>${esc(fixedPic)}</strong>. Hanya PIC yang ditugaskan, Koordinator Media, atau Admin yang dapat mengubah konten ini.
          </div>
        ` : ''}
        ${revNoteInfo ? `
          <div style="padding:10px 14px;border-radius:10px;background:var(--warn-soft, rgba(245,158,11,0.12));border:1px solid #D97706;margin-bottom:14px;">
            <strong style="display:block;font-size:13px;color:var(--warn-text, #B45309);">⚠️ Catatan Revisi dari ${esc(revNoteInfo.by)}</strong>
            <div style="font-size:13px;margin-top:4px;white-space:pre-wrap;">${esc(revNoteInfo.text)}</div>
          </div>
        ` : ''}
        <fieldset ${!canEditContent ? 'disabled' : ''} style="border:none;padding:0;margin:0;">
        <div class="grid grid-2">
          <div class="form-group" style="grid-column:1/-1;">
            <label class="form-label">Judul Konten * <small style="color:var(--text-muted);font-weight:400;">(otomatis HURUF BESAR saat disimpan)</small></label>
            <input class="input" id="mcTitle" required value="${esc(String(c.title || '').toUpperCase())}" placeholder="Tulis judul konten lalu tekan Enter..." style="text-transform:uppercase;"
              ${isNew ? `onkeydown="if(event.key==='Enter'&&this.value.trim()){event.preventDefault();Views.advanceContentField('mcCamp');}" onblur="if(this.value.trim()&&!document.getElementById('mcCamp').value){Views.advanceContentField('mcCamp');}"` : ''}/>
          </div>
          <div class="form-group">
            <label class="form-label">Campaign *</label>
            <select class="select" id="mcCamp" required onchange="Views.onContentCampaignChange(this.value, ${isNew ? 'true' : 'false'})">
              <option value="" disabled ${!campVal ? 'selected' : ''}>-- Pilih Campaign --</option>
              <option value="__none__" ${campVal === '__none__' ? 'selected' : ''}>(Tanpa Campaign)</option>
              ${(d.campaigns || []).map(k => `<option value="${esc(k.id)}" ${campVal === k.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Akun *</label>
            <select class="select" id="mcAcc" required ${isNew ? `onchange="if(this.value)Views.advanceContentField('mcPlat')"` : ''}>
              <option value="" disabled ${!c.account ? 'selected' : ''}>-- Pilih Akun --</option>
              ${s.accounts.map(a => `<option value="${esc(a)}" ${c.account === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Platform *</label>
            <select class="select" id="mcPlat" required onchange="if(this.value==='Desain & Cetak'){const acc=document.getElementById('mcAcc');if(acc&&!acc.value)acc.value='Internal Kampus / Cetak';}${isNew ? `if(this.value)Views.advanceContentField('mcType');` : ''}">
              <option value="" disabled ${!c.platform ? 'selected' : ''}>-- Pilih Platform --</option>
              ${s.platforms.map(p => `<option value="${esc(p)}" ${c.platform === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Format * <small id="mcTypeLockNote" style="color:#B45309;font-weight:700;"></small></label>
            <select class="select" id="mcType" required ${isNew ? `onchange="if(this.value)Views.advanceContentField('mcPillar')"` : ''}>
              <option value="" disabled ${!c.type ? 'selected' : ''}>-- Pilih Format --</option>
              ${s.formats.map(f => `<option value="${esc(f)}" ${c.type === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Content Pillar *</label>
            <select class="select" id="mcPillar" required ${isNew ? `onchange="if(this.value)Views.advanceContentField('mcStatus')"` : ''}>
              <option value="" disabled ${!c.pillar ? 'selected' : ''}>-- Pilih Content Pillar --</option>
              ${s.pillars.map(p => `<option value="${esc(p)}" ${c.pillar === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Status *</label>
            <select class="select" id="mcStatus" required onchange="Views.onContentStatusChange(this.value, ${isNew ? 'true' : 'false'})">
              <option value="" disabled ${!c.status ? 'selected' : ''}>-- Pilih Status --</option>
              ${(cur && c.status && !allowedStatuses.includes(c.status)) ? `<option value="${esc(c.status)}" selected>${esc(STATUS_LABELS[c.status] || c.status)} (Saat ini)</option>` : ''}
              ${allowedStatuses.map(st => `<option value="${st}" ${c.status === st ? 'selected' : ''}>${STATUS_LABELS[st]}</option>`).join('')}
            </select>
            ${isStafMedia ? `<small style="color:var(--text-muted);display:block;margin-top:3px;">Hak status Anda diatur oleh Koordinator / Admin.</small>` : ''}
          </div>
          <div class="form-group">
            <label class="form-label">Deadline *</label>
            <input type="date" class="input" id="mcDeadline" required value="${esc(c.deadline || presetDate || '')}" ${isNew && isLead ? `onchange="if(this.value&&!document.getElementById('mcPic').value)Views.advanceContentField('mcPic')"` : ''}/>
          </div>
          <div class="form-group">
            <label class="form-label">Jam Tayang Aktual <small style="color:var(--text-muted);font-weight:400;">(Heatmap ER)</small></label>
            <input type="time" class="input" id="mcTime" value="${esc(c.time || '')}"/>
          </div>
          <div class="form-group">
            <label class="form-label">PIC / Assign Tim ${isStafMedia ? '🔒' : '<small style="color:var(--text-muted);font-weight:400;">(Opsional)</small>'}</label>
            ${isStafMedia
              ? `<input class="input" id="mcPic" value="${esc(fixedPic)}" readonly style="background:var(--bg-subtle);color:var(--text-secondary);"/>`
              : `<select class="select" id="mcPic">
                  <option value="" ${!fixedPic ? 'selected' : ''}>-- Belum Ditentukan (Opsional) --</option>
                  ${picOptions.map(nm => `<option value="${esc(nm)}" ${fixedPic === nm ? 'selected' : ''}>${esc(nm)}</option>`).join('')}
                </select>`}
          </div>
        </div>
        <div class="form-group" style="background:var(--bg-subtle);padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);">
          <label class="form-label" style="margin-bottom:6px;">🤝 Project Bersama / Kolaborator (Opsional)</label>
          <small style="color:var(--text-muted);display:block;margin-bottom:8px;">Pilih rekan tim yang ikut mengerjakan (mis. liputan/video bersama) agar sama-sama terekam kontribusinya &amp; bisa ikut update.</small>
          ${collabCandidates.length ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${collabCandidates.map(nm => `
                <label style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--bg-surface);border:1px solid var(--border-light);font-size:12px;cursor:pointer;">
                  <input type="checkbox" name="mcCollab" value="${esc(nm)}" ${curCollabsLow.includes(nm.toLowerCase()) ? 'checked' : ''}/>
                  <span>${esc(nm)}</span>
                </label>
              `).join('')}
            </div>
          ` : `<small style="color:var(--text-muted);">Daftar rekan tim sedang disinkronkan. Buka sekali dari Admin Darurat atau deploy ulang GAS agar daftar Staf Media muncul di sini.</small>`}
        </div>
        ${canWriteRevNote ? `
          <div class="form-group" id="mcRevNoteWrap" style="display:${c.status === 'revision' ? 'block' : 'none'};background:var(--warn-soft, rgba(245,158,11,0.1));padding:10px 12px;border-radius:10px;border:1px solid #D97706;">
            <label class="form-label" style="color:var(--warn-text, #B45309);">Catatan Revisi untuk Staf *</label>
            <textarea class="textarea" id="mcRevNote" rows="2" placeholder="Tuliskan bagian yang perlu direvisi oleh staf..." ${c.status === 'revision' ? 'required' : ''}>${esc(revNoteInfo ? revNoteInfo.text : '')}</textarea>
          </div>
        ` : ''}
        <div class="form-group"><label class="form-label">Brief Konten</label><textarea class="textarea" id="mcBrief" rows="2">${esc(c.brief)}</textarea></div>
        <div class="form-group" id="mcImgDropZone" style="background:var(--bg-subtle);padding:12px;border-radius:10px;border:1.5px dashed var(--border);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <label class="form-label" style="margin:0;">Gambar / Pratinjau Desain Konten ${canEditContent ? '<small style="color:var(--navy);font-weight:600;">(Bisa Ctrl+V / Paste Gambar)</small>' : ''}</label>
            ${canEditContent ? `
              <label class="btn btn-outline btn-xs" style="cursor:pointer;margin:0;">
                ${icon('upload')} ${c.status === 'revision' ? 'Upload Ulang Gambar Revisi' : (c.thumb_url ? 'Ganti Gambar' : 'Upload Gambar')}
                <input type="file" id="mcImgFile" accept="image/*" style="display:none;" onchange="Views.onContentImageSelect(this)"/>
              </label>
            ` : ''}
          </div>
          <div id="mcImgPreviewWrap">
            ${c.thumb_url ? `
              <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                <img src="${esc(c.thumb_url)}" alt="Desain Konten" onclick="Views.previewContentImage('${esc(c.thumb_url)}')" style="width:110px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;background:#fff;" title="Klik untuk perbesar"/>
                <div style="min-width:0;flex:1;">
                  <strong style="display:block;font-size:12.5px;">Gambar Desain Terlampir</strong>
                  <small style="color:var(--text-muted);display:block;">Klik gambar untuk melihat ukuran penuh (atau tekan <strong>Ctrl+V</strong> untuk ganti gambar).</small>
                  ${canEditContent ? `<button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:6px;" onclick="Views.removeContentImage()">Hapus Gambar</button>` : ''}
                </div>
              </div>
            ` : `<small style="color:var(--text-muted);">Belum ada gambar diunggah. Klik <strong>Upload Gambar</strong> atau tekan <strong>Ctrl+V (Paste)</strong> langsung di jendela ini untuk menempel screenshot/desain.</small>`}
          </div>
        </div>
        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <label class="form-label" style="margin:0;">Link Referensi (Bank Ideas / Inspirasi)</label>
            ${resolvedSourceHref ? `<a href="${esc(resolvedSourceHref)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--navy);background:rgba(11,41,69,0.08);padding:3px 9px;border-radius:8px;text-decoration:none;">🔗 Buka Link Referensi ↗</a>` : ''}
          </div>
          <input class="input" id="mcSource" value="${esc(resolvedSource)}" placeholder="https://... (otomatis terisi jika dari Bank Ideas)"/>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Link Hasil Konten (Drive/Canva/Figma)</label><input class="input" id="mcHasil" value="${esc(c.hasil)}" placeholder="https://..."/></div>
          <div class="form-group"><label class="form-label">Published URL</label><input class="input" id="mcPubUrl" value="${esc(c.publishedUrl)}" placeholder="https://..."/></div>
        </div>
        ${c.platform !== 'Desain & Cetak' ? (() => {
          const socialChoices = (s.platforms || []).filter(p => p !== 'Desain & Cetak');
          const selPlats = getPublishPlatforms(c);
          return `
            <div class="form-group" style="background:var(--bg-subtle);padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);">
              <label class="form-label" style="margin-bottom:4px;">📢 Target Upload Sosmed &amp; Cek Status Terupload</label>
              <small style="color:var(--text-muted);display:block;margin-bottom:8px;">Pilih sosmed tujuan konten ini. Jika status sudah <strong>Published</strong>, klik tombol sosmed untuk verifikasi sudah terupload atau belum.</small>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${socialChoices.map(pl => `
                  <label style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:var(--bg-surface);border:1px solid var(--border-light);font-size:12px;cursor:pointer;">
                    <input type="checkbox" name="mcPubPlats" value="${esc(pl)}" ${selPlats.includes(pl) ? 'checked' : ''}/>
                    <span>${esc(pl)}</span>
                  </label>
                `).join('')}
              </div>
              ${cur && c.status === 'published' ? `
                <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border-light);">
                  <strong style="font-size:12px;display:block;margin-bottom:4px;">Klik untuk Verifikasi Upload Sosmed:</strong>
                  <div id="mcPubChecksBox">${renderPublishCheckButtons(c, '')}</div>
                </div>
              ` : ''}
            </div>
          `;
        })() : ''}
        <div class="form-group"><label class="form-label">Caption</label><textarea class="textarea" id="mcCaption" rows="2">${esc(c.caption)}</textarea></div>
        <div class="form-group"><label class="form-label">Hashtag</label><input class="input" id="mcHashtags" value="${esc(c.hashtags)}"/></div>
        </fieldset>

        ${cur ? `
          <div style="border-top:1px solid var(--border-light);padding-top:10px;">
            <strong style="font-size:13px;display:block;margin-bottom:6px;">Catatan Tim (${notes.length})</strong>
            <div style="max-height:110px;overflow-y:auto;margin-bottom:8px;">
              ${notes.map(n => `<div style="font-size:12px;padding:6px 8px;background:var(--bg-subtle);border-radius:6px;margin-bottom:4px;"><strong>${esc(n.name)}</strong> (${esc(n.role)}): ${esc(n.text)}</div>`).join('') || '<small style="color:var(--text-muted);">Belum ada catatan.</small>'}
            </div>
            <div style="display:flex;gap:6px;">
              <input class="input" id="mcNoteInp" placeholder="Tulis catatan untuk tim..." style="height:34px;font-size:12.5px;"/>
              <button type="button" class="btn btn-outline btn-xs" onclick="Views.sendContentNote('${esc(cur.id)}')">Kirim</button>
            </div>
          </div>
        ` : ''}
      </form>
    `, `
      ${cur && Store.canDelete() ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.deletePvContent('${esc(cur.id)}')">Hapus</button>` : ''}
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">${canEditContent ? 'Batal' : 'Tutup'}</button>
      ${canEditContent ? `<button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmPvContent').requestSubmit()">Simpan Konten</button>` : ''}
    `);
    if (isNew) setTimeout(() => { const t = document.getElementById('mcTitle'); if (t) t.focus(); }, 80);
    if (canEditContent) {
      if (window._mcPasteHandler) {
        document.removeEventListener('paste', window._mcPasteHandler);
      }
      window._mcPasteHandler = function (ev) {
        const frm = document.getElementById('frmPvContent');
        if (!frm) {
          document.removeEventListener('paste', window._mcPasteHandler);
          window._mcPasteHandler = null;
          return;
        }
        const cd = ev.clipboardData || window.clipboardData;
        if (!cd) return;
        let imgFile = null;
        if (cd.items && cd.items.length) {
          for (let i = 0; i < cd.items.length; i++) {
            if (cd.items[i].type && cd.items[i].type.indexOf('image/') === 0) {
              imgFile = cd.items[i].getAsFile();
              break;
            }
          }
        }
        if (!imgFile && cd.files && cd.files.length) {
          for (let j = 0; j < cd.files.length; j++) {
            if (cd.files[j].type && cd.files[j].type.indexOf('image/') === 0) {
              imgFile = cd.files[j];
              break;
            }
          }
        }
        if (imgFile) {
          ev.preventDefault();
          handleContentImageFile(imgFile, true);
        }
      };
      document.addEventListener('paste', window._mcPasteHandler);
    }
    Views.onContentCampaignChange(campVal, false);
  };

  window.Views.calcModalEr = function () {
    const r = Number(document.getElementById('mcReach')?.value || 0);
    const e = Number(document.getElementById('mcLikes')?.value || 0) + Number(document.getElementById('mcComments')?.value || 0) + Number(document.getElementById('mcShares')?.value || 0) + Number(document.getElementById('mcSaves')?.value || 0);
    const el = document.getElementById('mcEr');
    if (el) el.value = (r > 0 ? ((e / r) * 100).toFixed(2) : '0.00') + '%';
  };

  window.Views.savePvContent = function (e, existId, fromIdeaId) {
    e.preventDefault();
    const id = existId || ('K' + Date.now().toString(36).toUpperCase());
    const prev = existId ? (md().contents || []).find(x => x.id === existId) : null;
    if (Store.role === 'Staf Media' && prev && prev.pic && !hasEditorialPerm(Store.user, Store.role)) {
      const me = String((Store.user && Store.user.nama) || '').trim();
      if (!isUserInContentTeam(prev, me)) {
        return App.toast('Hanya PIC / tim kolaborator yang ditugaskan (' + prev.pic + '), staf dengan akses revisi/jadwal/publish, Koordinator Media, atau Admin yang dapat mengubah konten ini.', 'err');
      }
    }
    const deadline = document.getElementById('mcDeadline').value;
    const rawCamp = document.getElementById('mcCamp').value;
    const accVal = document.getElementById('mcAcc').value;
    const platVal = document.getElementById('mcPlat').value;
    const typeVal = document.getElementById('mcType').value;
    const pillarVal = document.getElementById('mcPillar').value;
    const statusVal = document.getElementById('mcStatus').value;
    if (!rawCamp || !accVal || !platVal || !typeVal || !pillarVal || !statusVal || !deadline) {
      return App.toast('Harap lengkapi seluruh kolom wajib (Judul, Campaign, Akun, Platform, Format, Content Pillar, Status, dan Deadline).', 'warn');
    }
    if ((Store.role === 'Koordinator Media' || Store.role === 'Staf Media') && rawCamp !== '__none__') {
      const campObj = (md().campaigns || []).find(x => x.id === rawCamp);
      const campNm = String((campObj && campObj.name) || '').trim();
      if (/reels/i.test(campNm) && !/^reels$/i.test(typeVal)) {
        return App.toast('Campaign Reels wajib menggunakan format Reels.', 'warn');
      }
      if (/pmb|kampus|campus/i.test(campNm) && /^reels$/i.test(typeVal)) {
        return App.toast('Campaign PMB / Kampus tidak boleh memilih format Reels (gunakan Campaign Reels).', 'warn');
      }
    }
    const revNoteEl = document.getElementById('mcRevNote');
    const revNoteText = (statusVal === 'revision' && revNoteEl) ? revNoteEl.value.trim() : '';
    if (statusVal === 'revision' && revNoteEl && !revNoteText) {
      revNoteEl.focus();
      return App.toast('Tuliskan catatan revisi untuk staf terlebih dahulu.', 'warn');
    }
    const picVal = Store.role === 'Staf Media'
      ? ((prev && prev.pic) ? prev.pic : ((Store.user && Store.user.nama) || ''))
      : document.getElementById('mcPic').value.trim();
    const collabVals = Array.prototype.slice.call(document.querySelectorAll('#frmPvContent input[name="mcCollab"]:checked'))
      .map(el => el.value.trim())
      .filter(v => v && v.toLowerCase() !== picVal.toLowerCase());
    const pendingImg = _pendingContentImg;
    const nextThumbUrl = pendingImg
      ? pendingImg.previewUrl
      : (_removedContentImg ? '' : String((prev && prev.thumb_url) || ''));
    const mcTimeVal = document.getElementById('mcTime') ? document.getElementById('mcTime').value : '';
    const pubPlatVals = Array.prototype.slice.call(document.querySelectorAll('#frmPvContent input[name="mcPubPlats"]:checked')).map(el => el.value.trim()).filter(Boolean);
    const item = {
      id: id,
      title: document.getElementById('mcTitle').value.trim().toUpperCase(),
      campaignId: rawCamp === '__none__' ? '' : rawCamp,
      account: accVal,
      platform: platVal,
      type: typeVal,
      pillar: pillarVal,
      status: statusVal,
      date: deadline,
      time: mcTimeVal || '',
      deadline: deadline,
      pic: picVal,
      assign: collabVals.join(', '),
      publish_platforms: platVal === 'Desain & Cetak' ? [] : (pubPlatVals.length ? pubPlatVals : [platVal]),
      publish_checks: getPublishChecks(prev),
      brief: document.getElementById('mcBrief').value.trim(),
      source: document.getElementById('mcSource') ? document.getElementById('mcSource').value.trim() : String((prev && prev.source) || ''),
      hasil: document.getElementById('mcHasil').value.trim(),
      publishedUrl: document.getElementById('mcPubUrl').value.trim(),
      thumb_url: nextThumbUrl,
      caption: document.getElementById('mcCaption').value.trim(),
      hashtags: document.getElementById('mcHashtags').value.trim(),
      revisionNote: statusVal === 'revision' ? (revNoteText || (prev && prev.revisionNote) || '') : '',
      revisionBy: statusVal === 'revision' ? ((Store.user && Store.user.nama) || Store.role) : '',
      reach: Number((prev && prev.reach) || 0),
      likes: Number((prev && prev.likes) || 0),
      comments: Number((prev && prev.comments) || 0),
      shares: Number((prev && prev.shares) || 0),
      saves: Number((prev && prev.saves) || 0),
      content_done_at: statusVal === 'content_done'
        ? ((prev && prev.status === 'content_done' && prev.content_done_at) ? prev.content_done_at : new Date().toISOString())
        : ((prev && prev.content_done_at) || ''),
      updated_at: new Date().toISOString()
    };
    _pendingContentImg = null;
    _removedContentImg = false;
    let convertedIdeaPayload = null;
    let prevIdeaSnapshot = null;
    Store.mutate(function (s) {
      const idx = (s.mediaData.contents || []).findIndex(x => x.id === id);
      if (idx >= 0) s.mediaData.contents[idx] = item;
      else s.mediaData.contents.unshift(item);
      if (revNoteText) {
        if (!Array.isArray(s.mediaData.notes)) s.mediaData.notes = [];
        s.mediaData.notes.push({
          id: 'NT-' + Date.now().toString(36),
          contentId: id,
          name: (Store.user && Store.user.nama) || 'Koordinator',
          role: Store.role || 'Koordinator Media',
          text: '[REVISI] ' + revNoteText,
          created_at: new Date().toISOString()
        });
      }
      if (fromIdeaId) {
        const idea = (s.mediaData.ideas || []).find(i => i.id === fromIdeaId);
        if (idea) {
          prevIdeaSnapshot = { status: idea.status, contentId: idea.contentId || '' };
          idea.status = 'Converted';
          idea.contentId = id;
          convertedIdeaPayload = Object.assign({}, idea);
        }
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast(statusVal === 'revision' ? 'Status diubah ke Revisi & catatan dikirim ke staf!' : (pendingImg ? 'Konten & gambar sedang disimpan ke Drive...' : ('Konten "' + item.title + '" disimpan!')), 'ok');
    const apiPayload = Object.assign({}, item, {
      revisionNote: (document.getElementById('mcRevNote') && document.getElementById('mcRevNote').value.trim()) || ''
    });
    if (pendingImg && pendingImg.base64) {
      apiPayload.thumb_url = '';
      apiPayload.fileBase64 = pendingImg.base64;
      apiPayload.fileName = 'konten-' + id + '-' + (pendingImg.name || 'desain.jpg');
      apiPayload.fileMime = pendingImg.mimeType || 'image/jpeg';
    }
    const rollbackUnsavedContent = function (errMsg) {
      Store.mutate(function (s) {
        const idx = (s.mediaData.contents || []).findIndex(x => x.id === id);
        if (idx >= 0) {
          if (prev) s.mediaData.contents[idx] = prev;
          else s.mediaData.contents.splice(idx, 1);
        }
        if (fromIdeaId && prevIdeaSnapshot) {
          const idea = (s.mediaData.ideas || []).find(i => i.id === fromIdeaId);
          if (idea) {
            idea.status = prevIdeaSnapshot.status;
            idea.contentId = prevIdeaSnapshot.contentId;
          }
        }
      });
      if (App.rerenderActive) App.rerenderActive();
      App.toast(errMsg || 'Gagal menyimpan konten ke server! Periksa koneksi lalu coba lagi.', 'err');
    };
    API.call('media.saveContent', apiPayload).then(function (res) {
      if (res && res.success) {
        if (res.data && res.data.thumb_url) {
          Store.mutate(function (s) {
            const idx = (s.mediaData.contents || []).findIndex(x => x.id === id);
            if (idx >= 0) s.mediaData.contents[idx].thumb_url = res.data.thumb_url;
          });
        }
        if (convertedIdeaPayload) {
          API.call('media.saveIdea', convertedIdeaPayload, { silent: true }).then(function (iRes) {
            if (!iRes || !iRes.success) {
              App.toast((iRes && iRes.message) || 'Konten tersimpan, namun status ide gagal diperbarui di server.', 'warn');
            }
          }).catch(function () {
            App.toast('Konten tersimpan, namun status ide gagal diperbarui di server.', 'warn');
          });
        }
      } else {
        rollbackUnsavedContent(res && res.message);
      }
    }).catch(function (err) {
      rollbackUnsavedContent(err && err.message);
    });
    if (revNoteText) {
      API.call('media.saveNote', { contentId: id, text: '[REVISI] ' + revNoteText }, { silent: true }).catch(function () {});
    }
  };

  window.Views.deletePvContent = function (id) {
    const prevContent = (md().contents || []).find(x => x.id === id);
    const prevContentSnap = prevContent ? Object.assign({}, prevContent) : null;
    const linkedIdeasSnap = (md().ideas || [])
      .filter(i => i.contentId === id || (prevContent && i.status === 'Converted' && !i.contentId && String(i.title || '').trim().toUpperCase() === String(prevContent.title || '').trim().toUpperCase()))
      .map(i => Object.assign({}, i));
    const linkedIdeaIds = linkedIdeasSnap.map(i => i.id);
    Store.mutate(function (s) {
      s.mediaData.contents = (s.mediaData.contents || []).filter(x => x.id !== id);
      if (linkedIdeaIds.length) {
        s.mediaData.ideas = (s.mediaData.ideas || []).filter(i => !linkedIdeaIds.includes(i.id));
      }
    });
    App.closeModal();
    App.rerenderActive();
    App.toast(linkedIdeaIds.length ? 'Konten & ide terkait di Bank Ideas dihapus.' : 'Konten dihapus.', 'ok');
    API.call('media.deleteContent', { id: id }).then(function (res) {
      if (!res || !res.success) {
        Store.mutate(function (s) {
          if (prevContentSnap && !(s.mediaData.contents || []).some(x => x.id === id)) {
            s.mediaData.contents.unshift(prevContentSnap);
          }
          linkedIdeasSnap.forEach(function (li) {
            if (!(s.mediaData.ideas || []).some(x => x.id === li.id)) s.mediaData.ideas.unshift(li);
          });
        });
        if (App.rerenderActive) App.rerenderActive();
        App.toast((res && res.message) || 'Gagal menghapus konten di server.', 'err');
      }
    }).catch(function (err) {
      Store.mutate(function (s) {
        if (prevContentSnap && !(s.mediaData.contents || []).some(x => x.id === id)) {
          s.mediaData.contents.unshift(prevContentSnap);
        }
        linkedIdeasSnap.forEach(function (li) {
          if (!(s.mediaData.ideas || []).some(x => x.id === li.id)) s.mediaData.ideas.unshift(li);
        });
      });
      if (App.rerenderActive) App.rerenderActive();
      App.toast((err && err.message) || 'Gagal menghapus konten di server.', 'err');
    });
  };

  window.Views.sendContentNote = function (cid) {
    const inp = document.getElementById('mcNoteInp');
    const text = inp ? inp.value.trim() : '';
    if (!text) return;
    const u = Store.user || { nama: 'Tim Media', role: 'Staf Media', email: '-' };
    const note = { id: 'N' + Date.now(), contentId: cid, userId: u.email, name: u.nama, role: u.role, text: text, time: new Date().toISOString() };
    Store.mutate(function (s) {
      if (!s.mediaData.notes) s.mediaData.notes = [];
      s.mediaData.notes.push(note);
    });
    API.call('media.saveNote', { contentId: cid, text: text }).catch(function () {});
    Views.openContentModal(cid);
  };

  async function handleIdeaImageFile(f, fromPaste) {
    if (!f) return;
    if (!/^image\//i.test(f.type)) {
      return App.toast('Harap pilih/tempel file gambar (JPG/PNG/WEBP).', 'warn');
    }
    const item = await compressImageFile(f);
    if (fromPaste && (!item.name || item.name === 'image.png')) {
      item.name = 'paste-ide-' + Date.now().toString(36) + '.png';
    }
    _pendingIdeaImg = item;
    _removedIdeaImg = false;
    const wrap = document.getElementById('miImgPreviewWrap');
    if (wrap) {
      wrap.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <img src="${esc(item.previewUrl)}" alt="Preview" onclick="Views.previewContentImage('${esc(item.previewUrl)}')" style="width:110px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;background:#fff;" title="Klik untuk perbesar"/>
          <div style="min-width:0;flex:1;">
            <strong style="display:block;font-size:12.5px;">${esc(item.name)}</strong>
            <small style="color:var(--ok-text, #15803D);display:block;">${fromPaste ? '📋 Berhasil ditempel (Ctrl+V)! ' : ''}Siap diunggah saat klik Simpan Idea • Klik gambar untuk perbesar</small>
            <button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:6px;" onclick="Views.removeIdeaImage()">Hapus Gambar</button>
          </div>
        </div>
      `;
    }
    if (fromPaste) App.toast('Gambar referensi berhasil ditempel dari clipboard!', 'ok');
  }

  window.Views.onIdeaImageSelect = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    if (!/^image\//i.test(f.type)) {
      inp.value = '';
      return App.toast('Harap pilih file gambar (JPG/PNG/WEBP).', 'warn');
    }
    await handleIdeaImageFile(f, false);
  };

  window.Views.removeIdeaImage = function () {
    _pendingIdeaImg = null;
    _removedIdeaImg = true;
    const inp = document.getElementById('miImgFile');
    if (inp) inp.value = '';
    const wrap = document.getElementById('miImgPreviewWrap');
    if (wrap) wrap.innerHTML = '<small style="color:var(--text-muted);">Gambar referensi dihapus. Klik Simpan Idea untuk menyimpan.</small>';
  };

  window.Views.openIdeaModal = function (id) {
    _pendingIdeaImg = null;
    _removedIdeaImg = false;
    const d = md();
    const s = mSet();
    const cur = id ? (d.ideas || []).find(x => x.id === id) : null;
    const it = cur || { id: '', title: '', brand: s.accounts[0], pillar: s.pillars[0], platform: s.platforms[0], format: s.formats[0], source: '', notes: '', adaptation: '', status: 'New', favorite: false };
    const auth = cur ? getIdeaAuthor(cur) : { nama: (Store.user && Store.user.nama) || '', email: (Store.user && Store.user.email) || '' };
    const u = Store.user || {};
    const meNama = String(u.nama || '').trim().toLowerCase();
    const meEmail = String(u.email || '').trim().toLowerCase();
    const isProposer = !cur || (!auth.nama && !auth.email) ||
      (auth.email && meEmail && auth.email.toLowerCase() === meEmail) ||
      (auth.nama && meNama && auth.nama.toLowerCase() === meNama);
    const isAdmin = (Store.role === 'Super Admin' || Store.role === 'Kepala Unit' || Store.role === 'Koordinator Media');
    const canEditCore = !cur || isProposer || isAdmin;

    const rawSrc = String(it.source || '').trim();
    const srcHref = rawSrc ? (/^https?:\/\//i.test(rawSrc) ? rawSrc : (/\./.test(rawSrc) ? 'https://' + rawSrc : '')) : '';

    App.openModal(cur ? (canEditCore ? 'Ubah Idea' : 'Detail Idea (Hanya Baca)') : 'Idea Baru', `
      <form id="frmPvIdea" onsubmit="Views.savePvIdea(event, '${esc(it.id)}')">
        ${cur && !canEditCore ? `
          <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);margin-bottom:12px;font-size:12.5px;color:var(--text-secondary);">
            🔒 Ide ini diusulkan oleh <strong>${esc(auth.nama || auth.email)}</strong>. Anda dapat membuka link referensinya langsung, namun tidak berhak mengubah ide milik staf lain.
          </div>
        ` : ''}
        ${srcHref ? `
          <div style="padding:10px 12px;border-radius:10px;background:rgba(11,41,69,0.06);border:1px solid var(--border-light);margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <a href="${esc(srcHref)}" target="_blank" rel="noopener" style="font-size:13px;font-weight:700;color:var(--navy);word-break:break-all;text-decoration:underline;">🔗 ${esc(rawSrc)} ↗</a>
            <a href="${esc(srcHref)}" target="_blank" rel="noopener" class="btn btn-navy btn-xs" style="text-decoration:none;flex-shrink:0;">Buka Link ↗</a>
          </div>
        ` : ''}
        <fieldset ${!canEditCore ? 'disabled' : ''} style="border:none;padding:0;margin:0;">
          <div class="grid grid-2">
            <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Judul Idea * <small style="color:var(--text-muted);font-weight:400;">(otomatis HURUF BESAR saat disimpan)</small></label><input class="input" id="miTitle" required value="${esc(String(it.title || '').toUpperCase())}" style="text-transform:uppercase;"/></div>
            <div class="form-group"><label class="form-label">Brand / Akun</label><select class="select" id="miBrand">${s.accounts.map(a => `<option value="${esc(a)}" ${it.brand === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}<option value="General" ${it.brand === 'General' ? 'selected' : ''}>General</option></select></div>
            <div class="form-group"><label class="form-label">Content Pillar</label><select class="select" id="miPillar">${s.pillars.map(p => `<option value="${esc(p)}" ${it.pillar === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
            <div class="form-group" style="grid-column:1/-1;">
              <label class="form-label">Platform / Sosmed (bisa pilih lebih dari 1) *</label>
              ${(() => {
                const selectedPlats = String(it.platform || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
                return `<div style="display:flex;flex-wrap:wrap;gap:8px;padding:8px 10px;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;">
                  ${s.platforms.map(p => `
                    <label style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--bg-surface);border:1px solid var(--border-light);font-size:12.5px;cursor:pointer;">
                      <input type="checkbox" name="miPlat" value="${esc(p)}" ${selectedPlats.includes(p.toLowerCase()) ? 'checked' : ''}/>
                      <span>${esc(p)}</span>
                    </label>
                  `).join('')}
                </div>`;
              })()}
            </div>
            <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Format</label><select class="select" id="miFmt">${s.formats.map(f => `<option value="${esc(f)}" ${it.format === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></div>
            <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Source / Link Referensi</label><input class="input" id="miSource" value="${esc(it.source)}" placeholder="https://..."/></div>
            <div class="form-group" id="miImgDropZone" style="grid-column:1/-1;background:var(--bg-subtle);padding:12px;border-radius:10px;border:1.5px dashed var(--border);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <label class="form-label" style="margin:0;">Gambar Referensi (Opsional) ${canEditCore ? '<small style="color:var(--navy);font-weight:600;">(Bisa Ctrl+V / Paste Gambar)</small>' : ''}</label>
                ${canEditCore ? `
                  <label class="btn btn-outline btn-xs" style="cursor:pointer;margin:0;">
                    ${icon('upload')} ${it.thumb_url ? 'Ganti Gambar' : 'Upload Gambar'}
                    <input type="file" id="miImgFile" accept="image/*" style="display:none;" onchange="Views.onIdeaImageSelect(this)"/>
                  </label>
                ` : ''}
              </div>
              <div id="miImgPreviewWrap">
                ${it.thumb_url ? `
                  <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                    <img src="${esc(it.thumb_url)}" alt="Referensi Ide" onclick="Views.previewContentImage('${esc(it.thumb_url)}')" style="width:110px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;background:#fff;" title="Klik untuk perbesar"/>
                    <div style="min-width:0;flex:1;">
                      <strong style="display:block;font-size:12.5px;">Gambar Referensi Terlampir</strong>
                      <small style="color:var(--text-muted);display:block;">Klik gambar untuk perbesar${canEditCore ? ' (atau tekan <strong>Ctrl+V</strong> untuk ganti gambar)' : ''}.</small>
                      ${canEditCore ? `<button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:6px;" onclick="Views.removeIdeaImage()">Hapus Gambar</button>` : ''}
                    </div>
                  </div>
                ` : `<small style="color:var(--text-muted);">Opsional — klik <strong>Upload Gambar</strong> atau tekan <strong>Ctrl+V (Paste)</strong> langsung di jendela ini untuk menempel screenshot referensi.</small>`}
              </div>
            </div>
            <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Catatan</label><textarea class="textarea" id="miNotes" rows="2">${esc(it.notes)}</textarea></div>
            <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Adaptasi Ide</label><textarea class="textarea" id="miAdapt" rows="2">${esc(it.adaptation)}</textarea></div>
            <div class="form-group"><label class="form-label">Status</label><select class="select" id="miStatus">${['New', 'Selected', 'Converted', 'Archived'].map(st => `<option ${it.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></div>
            <div class="form-group" style="display:flex;align-items:center;padding-top:24px;"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="miFav" ${it.favorite ? 'checked' : ''}/> <span>Tandai Favorit ★</span></label></div>
          </div>
        </fieldset>
      </form>
    `, `
      ${cur && canEditCore ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.deletePvIdea('${esc(cur.id)}')">Hapus</button>` : ''}
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">${canEditCore ? 'Batal' : 'Tutup'}</button>
      ${canEditCore ? `<button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmPvIdea').requestSubmit()">Simpan Idea</button>` : ''}
    `);
    if (canEditCore) {
      if (window._miPasteHandler) {
        document.removeEventListener('paste', window._miPasteHandler);
      }
      window._miPasteHandler = function (ev) {
        const frm = document.getElementById('frmPvIdea');
        if (!frm) {
          document.removeEventListener('paste', window._miPasteHandler);
          window._miPasteHandler = null;
          return;
        }
        const cd = ev.clipboardData || window.clipboardData;
        if (!cd) return;
        let imgFile = null;
        if (cd.items && cd.items.length) {
          for (let i = 0; i < cd.items.length; i++) {
            if (cd.items[i].type && cd.items[i].type.indexOf('image/') === 0) {
              imgFile = cd.items[i].getAsFile();
              break;
            }
          }
        }
        if (!imgFile && cd.files && cd.files.length) {
          for (let i = 0; i < cd.files.length; i++) {
            if (cd.files[i].type && cd.files[i].type.indexOf('image/') === 0) {
              imgFile = cd.files[i];
              break;
            }
          }
        }
        if (imgFile) {
          ev.preventDefault();
          handleIdeaImageFile(imgFile, true);
        }
      };
      document.addEventListener('paste', window._miPasteHandler);
    }
  };

  window.Views.savePvIdea = function (e, existId) {
    e.preventDefault();
    const id = existId || ('I' + Date.now().toString(36).toUpperCase());
    const prev = existId ? (md().ideas || []).find(x => x.id === existId) : null;
    const prevAuth = prev ? getIdeaAuthor(prev) : { nama: '', email: '' };
    const u = Store.user || {};
    const meNama = String(u.nama || '').trim().toLowerCase();
    const meEmail = String(u.email || '').trim().toLowerCase();
    const isProposer = !prev || (!prevAuth.nama && !prevAuth.email) ||
      (prevAuth.email && meEmail && prevAuth.email.toLowerCase() === meEmail) ||
      (prevAuth.nama && meNama && prevAuth.nama.toLowerCase() === meNama);
    const canEditCore = !prev || isProposer || (Store.role === 'Super Admin' || Store.role === 'Kepala Unit' || Store.role === 'Koordinator Media');

    const pickedPlats = Array.prototype.slice.call(document.querySelectorAll('#frmPvIdea input[name="miPlat"]:checked')).map(el => el.value.trim()).filter(Boolean);
    if (canEditCore && !pickedPlats.length) {
      return App.toast('Pilih minimal 1 Platform / Sosmed.', 'warn');
    }

    const pendingImg = _pendingIdeaImg;
    const nextThumbUrl = pendingImg
      ? pendingImg.previewUrl
      : (_removedIdeaImg ? '' : String((prev && prev.thumb_url) || ''));
    _pendingIdeaImg = null;
    _removedIdeaImg = false;

    const item = {
      id: id,
      title: String(canEditCore ? document.getElementById('miTitle').value.trim() : prev.title).toUpperCase(),
      brand: canEditCore ? document.getElementById('miBrand').value : prev.brand,
      pillar: canEditCore ? document.getElementById('miPillar').value : prev.pillar,
      platform: canEditCore ? pickedPlats.join(', ') : prev.platform,
      format: canEditCore ? document.getElementById('miFmt').value : prev.format,
      source: canEditCore ? document.getElementById('miSource').value.trim() : (prev.source || ''),
      thumb_url: nextThumbUrl,
      notes: canEditCore ? document.getElementById('miNotes').value.trim() : (prev.notes || ''),
      adaptation: document.getElementById('miAdapt').value.trim(),
      status: document.getElementById('miStatus').value,
      contentId: (prev && prev.contentId) || '',
      favorite: document.getElementById('miFav').checked,
      created_by: prevAuth.nama || (prev && prev.created_by) || (u.nama || ''),
      created_by_email: prevAuth.email || (prev && prev.created_by_email) || (u.email || ''),
      created_at: (prev && prev.created_at) || new Date().toISOString()
    };
    const curSet = mSet();
    const nextAuthors = Object.assign({}, curSet.ideaAuthors || {});
    if (item.created_by || item.created_by_email) {
      nextAuthors[id] = { nama: item.created_by, email: item.created_by_email };
    }
    const nextSettings = Object.assign({}, curSet, { ideaAuthors: nextAuthors });
    const prevIdeaIdx = (md().ideas || []).findIndex(x => x.id === id);
    const prevIdeaSnapshot = prevIdeaIdx >= 0 ? Object.assign({}, md().ideas[prevIdeaIdx]) : null;
    Store.mutate(function (s) {
      const idx = (s.mediaData.ideas || []).findIndex(x => x.id === id);
      if (idx >= 0) s.mediaData.ideas[idx] = item;
      else s.mediaData.ideas.unshift(item);
      if (!s.mediaData.extra) s.mediaData.extra = {};
      s.mediaData.extra.settings = nextSettings;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast(pendingImg ? 'Idea & gambar referensi sedang disimpan ke Drive...' : 'Idea disimpan!', 'ok');
    const apiPayload = Object.assign({}, item);
    if (pendingImg && pendingImg.base64) {
      apiPayload.thumb_url = '';
      apiPayload.fileBase64 = pendingImg.base64;
      apiPayload.fileName = 'ide-' + id + '-' + (pendingImg.name || 'referensi.jpg');
      apiPayload.fileMime = pendingImg.mimeType || 'image/jpeg';
    }
    const rollbackIdeaSave = function (errMsg) {
      Store.mutate(function (s) {
        const idx = (s.mediaData.ideas || []).findIndex(x => x.id === id);
        if (prevIdeaSnapshot) {
          if (idx >= 0) s.mediaData.ideas[idx] = prevIdeaSnapshot;
          else s.mediaData.ideas.unshift(prevIdeaSnapshot);
        } else if (idx >= 0) {
          s.mediaData.ideas.splice(idx, 1);
        }
      });
      if (App.rerenderActive) App.rerenderActive();
      App.toast(errMsg || 'Gagal menyimpan ide ke server! Periksa koneksi lalu coba lagi.', 'err');
    };
    API.call('media.saveIdea', apiPayload).then(function (res) {
      if (res && res.success) {
        if (res.data) {
          Store.mutate(function (s) {
            const idx = (s.mediaData.ideas || []).findIndex(x => x.id === id);
            if (idx >= 0) s.mediaData.ideas[idx] = Object.assign({}, s.mediaData.ideas[idx], res.data);
          });
          if (res.data.thumb_url && App.rerenderActive) App.rerenderActive();
        }
        API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: nextSettings }, { silent: true }).catch(function () {});
      } else {
        rollbackIdeaSave(res && res.message);
      }
    }).catch(function (err) {
      rollbackIdeaSave(err && err.message);
    });
  };

  window.Views.deletePvIdea = function (id) {
    const prevIdea = (md().ideas || []).find(x => x.id === id);
    const prevSnapshot = prevIdea ? Object.assign({}, prevIdea) : null;
    Store.mutate(function (s) { s.mediaData.ideas = (s.mediaData.ideas || []).filter(x => x.id !== id); });
    App.closeModal();
    App.rerenderActive();
    API.call('media.deleteIdea', { id: id }).then(function (res) {
      if (res && res.success) {
        App.toast('Ide berhasil dihapus & disinkronkan.', 'ok');
      } else {
        if (prevSnapshot) {
          Store.mutate(function (s) { s.mediaData.ideas.unshift(prevSnapshot); });
          if (App.rerenderActive) App.rerenderActive();
        }
        App.toast((res && res.message) || 'Gagal menghapus ide di server.', 'err');
      }
    }).catch(function (err) {
      if (prevSnapshot) {
        Store.mutate(function (s) { s.mediaData.ideas.unshift(prevSnapshot); });
        if (App.rerenderActive) App.rerenderActive();
      }
      App.toast((err && err.message) || 'Gagal menghapus ide di server.', 'err');
    });
  };

  window.Views.openRandomIdeaModal = function () {
    const pool = (md().ideas || []).filter(i => i.status !== 'Converted' && i.status !== 'Archived');
    if (!pool.length) { App.toast('Belum ada ide yang tersedia untuk diacak.', 'warn'); return; }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    App.openModal('🎲 Acak Idea Konten', `
      <div style="padding:16px;background:var(--bg-subtle);border-radius:12px;">
        <span class="pill pill-info">${esc(pick.platform)} • ${esc(pick.format)}</span>
        <h3 style="margin:8px 0 6px;">${esc(pick.title)}</h3>
        <small style="color:var(--text-muted);display:block;margin-bottom:8px;">${esc(pick.brand)} • Pillar: ${esc(pick.pillar)}</small>
        <p style="margin:0;font-size:13px;color:var(--text-secondary);">${esc(pick.adaptation || pick.notes || '-')}</p>
      </div>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="Views.openRandomIdeaModal()">Acak Lagi</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="App.closeModal();Views.convertIdeaToContent('${esc(pick.id)}')">Gunakan Idea Ini</button>
    `);
  };

  window.Views.convertIdeaToContent = function (ideaId) {
    const idea = (md().ideas || []).find(x => x.id === ideaId);
    if (!idea) return;
    const author = getIdeaAuthor(idea);
    const ideaAuthorName = (author && author.nama) || idea.pic || '';
    Views.openContentModal('', '', {
      _ideaId: idea.id,
      collaborators: ideaAuthorName ? [ideaAuthorName] : [],
      title: idea.title,
      account: idea.brand === 'General' ? mSet().accounts[0] : idea.brand,
      platform: String(idea.platform || '').split(',')[0].trim() || mSet().platforms[0],
      type: idea.format,
      pillar: idea.pillar,
      source: idea.source || '',
      thumb_url: idea.thumb_url || '',
      brief: [idea.notes, idea.adaptation].filter(Boolean).join('\n\n')
    });
  };

  window.Views.openCampaignModal = function (id) {
    const d = md();
    const s = mSet();
    const accList = (s.accounts && s.accounts.length) ? s.accounts : ['Kampus Official'];
    const cur = id ? (d.campaigns || []).find(x => x.id === id) : null;
    const c = cur || { id: '', name: '', brand: accList[0], client: '', pic: (Store.user && Store.user.nama) || '', color: s.colors[0], start: todayIso(), end: '', budget: 0, target: 8, status: 'active', platforms: ['Instagram'], notes: '' };
    const selectedBrands = String(c.brand || '').split(',').map(x => x.trim()).filter(Boolean);
    const brandOpts = accList.slice();
    selectedBrands.forEach(b => { if (!brandOpts.some(x => x.toLowerCase() === b.toLowerCase())) brandOpts.push(b); });

    const teamNames = getMediaTeamNames(true);
    const picBase = teamNames.length ? teamNames : (s.teams && s.teams.length ? s.teams : []);
    const selectedPics = String(c.pic || '').split(',').map(x => x.trim()).filter(Boolean);
    const picOpts = picBase.slice();
    selectedPics.forEach(p => { if (!picOpts.some(x => x.toLowerCase() === p.toLowerCase())) picOpts.push(p); });

    App.openModal(cur ? 'Edit Campaign' : 'Campaign Baru', `
      <form id="frmPvCamp" onsubmit="Views.savePvCampaign(event, '${esc(c.id)}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Campaign *</label><input class="input" id="mkName" required value="${esc(c.name)}"/></div>
          <div class="form-group"><label class="form-label">Klien / Unit</label><input class="input" id="mkClient" value="${esc(c.client)}"/></div>
          <div class="form-group" style="grid-column:1/-1;">
            <label class="form-label">Brand / Akun (bisa pilih lebih dari 1) *</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;">
              ${brandOpts.map(a => `
                <label style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--bg-surface);border:1px solid var(--border-light);font-size:12.5px;cursor:pointer;">
                  <input type="checkbox" name="mkBrand" value="${esc(a)}" ${selectedBrands.some(x => x.toLowerCase() === a.toLowerCase()) ? 'checked' : ''}/>
                  <span>${esc(a)}</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div class="form-group" style="grid-column:1/-1;">
            <label class="form-label">PIC / Tim Terlibat (bisa pilih lebih dari 1)</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:10px;">
              ${picOpts.length ? picOpts.map(nm => `
                <label style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--bg-surface);border:1px solid var(--border-light);font-size:12.5px;cursor:pointer;">
                  <input type="checkbox" name="mkPic" value="${esc(nm)}" ${selectedPics.some(x => x.toLowerCase() === nm.toLowerCase()) ? 'checked' : ''}/>
                  <span>${esc(nm)}</span>
                </label>
              `).join('') : '<small style="color:var(--text-muted);">Belum ada data anggota tim media.</small>'}
            </div>
          </div>
          <div class="form-group"><label class="form-label">Tanggal Mulai</label><input type="date" class="input" id="mkStart" value="${esc(c.start)}"/></div>
          <div class="form-group"><label class="form-label">Tanggal Selesai</label><input type="date" class="input" id="mkEnd" value="${esc(c.end)}"/></div>
          <div class="form-group"><label class="form-label">Budget (Rp)</label><input type="number" min="0" class="input" id="mkBudget" value="${Number(c.budget || 0)}"/></div>
          <div class="form-group"><label class="form-label">Target Konten</label><input type="number" min="1" class="input" id="mkTarget" value="${Number(c.target || 1)}"/></div>
          <div class="form-group"><label class="form-label">Status</label><select class="select" id="mkStatus">${Object.keys(CAMP_STATUS_LABELS).map(k => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${CAMP_STATUS_LABELS[k]}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Warna Label</label><input type="color" class="input" id="mkColor" value="${esc(c.color || '#0B2945')}" style="padding:4px;"/></div>
          <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Platform</label><div style="display:flex;gap:8px;flex-wrap:wrap;">${s.platforms.map(p => `<label style="font-size:12.5px;"><input type="checkbox" name="mkPlat" value="${esc(p)}" ${(c.platforms || []).includes(p) ? 'checked' : ''}/> ${esc(p)}</label>`).join('')}</div></div>
          <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Catatan Brief</label><textarea class="textarea" id="mkNotes" rows="2">${esc(c.notes)}</textarea></div>
        </div>
      </form>
    `, `
      ${cur ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.deletePvCampaign('${esc(cur.id)}')">Hapus</button>` : ''}
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmPvCamp').requestSubmit()">Simpan Campaign</button>
    `);
  };

  window.Views.savePvCampaign = function (e, existId) {
    e.preventDefault();
    const id = existId || ('C' + Date.now().toString(36).toUpperCase());
    const brands = Array.from(document.querySelectorAll('#frmPvCamp input[name="mkBrand"]:checked')).map(x => x.value.trim()).filter(Boolean);
    if (!brands.length) return App.toast('Pilih minimal 1 Brand / Akun.', 'warn');
    const pics = Array.from(document.querySelectorAll('#frmPvCamp input[name="mkPic"]:checked')).map(x => x.value.trim()).filter(Boolean);
    const plats = Array.from(document.querySelectorAll('input[name="mkPlat"]:checked')).map(x => x.value);
    const item = {
      id: id, name: document.getElementById('mkName').value.trim(), brand: brands.join(', '),
      client: document.getElementById('mkClient').value.trim(), pic: pics.join(', '),
      start: document.getElementById('mkStart').value, end: document.getElementById('mkEnd').value,
      budget: Number(document.getElementById('mkBudget').value || 0), target: Math.max(1, Number(document.getElementById('mkTarget').value || 1)),
      status: document.getElementById('mkStatus').value, color: document.getElementById('mkColor').value,
      platforms: plats.length ? plats : ['Instagram'], notes: document.getElementById('mkNotes').value.trim()
    };
    Store.mutate(function (s) {
      const idx = (s.mediaData.campaigns || []).findIndex(x => x.id === id);
      if (idx >= 0) s.mediaData.campaigns[idx] = item;
      else s.mediaData.campaigns.unshift(item);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Campaign disimpan!', 'ok');
    API.call('media.saveCampaign', item).catch(function () {});
  };

  window.Views.deletePvCampaign = function (id) {
    Store.mutate(function (s) { s.mediaData.campaigns = (s.mediaData.campaigns || []).filter(x => x.id !== id); });
    App.closeModal();
    App.rerenderActive();
    API.call('media.deleteCampaign', { id: id }).catch(function () {});
  };

  async function handleResImageFile(f, fromPaste) {
    if (!f) return;
    if (!/^image\//i.test(f.type)) return App.toast('Harap pilih/tempel file gambar (JPG/PNG/WEBP).', 'warn');
    const item = await compressImageFile(f);
    if (fromPaste && (!item.name || item.name === 'image.png')) {
      item.name = 'paste-res-' + Date.now().toString(36) + '.png';
    }
    _pendingResImg = item;
    _removedResImg = false;
    const wrap = document.getElementById('rsImgPreviewWrap');
    if (wrap) {
      wrap.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <img src="${esc(item.previewUrl)}" alt="Preview" onclick="Views.previewContentImage('${esc(item.previewUrl)}')" style="width:120px;height:78px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;background:#fff;"/>
          <div style="min-width:0;flex:1;">
            <strong style="display:block;font-size:12.5px;">${esc(item.name)}</strong>
            <small style="color:var(--ok-text, #15803D);display:block;">${fromPaste ? '📋 Berhasil ditempel (Ctrl+V)! ' : ''}Siap diunggah saat klik Simpan Resource</small>
            <button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:6px;" onclick="Views.removeResImage()">Hapus Gambar</button>
          </div>
        </div>
      `;
    }
    if (fromPaste) App.toast('Screenshot berhasil ditempel (Ctrl+V)!', 'ok');
  }

  window.Views.onResImageSelect = async function (inp) {
    const f = inp && inp.files && inp.files[0];
    if (f) await handleResImageFile(f, false);
  };

  window.Views.removeResImage = function () {
    _pendingResImg = null;
    _removedResImg = true;
    const inp = document.getElementById('rsImgFile');
    if (inp) inp.value = '';
    const wrap = document.getElementById('rsImgPreviewWrap');
    if (wrap) wrap.innerHTML = '<small style="color:var(--text-muted);">Gambar dihapus. Klik Simpan Resource untuk menyimpan.</small>';
  };

  window.Views.openResourceModal = function (id) {
    _pendingResImg = null;
    _removedResImg = false;
    const cur = id ? (md().resources || []).find(x => x.id === id) : null;
    const r = cur || { id: '', title: '', type: 'Resources', resourceType: RES_CATS[0], content: '', url: '', thumb_url: '', tags: '', favorite: false };
    const u = Store.user || {};
    const meNama = String(u.nama || '').trim().toLowerCase();
    const meEmail = String(u.email || '').trim().toLowerCase();
    const isAuthor = !cur || (!r.created_by && !r.created_by_email) ||
      (r.created_by_email && meEmail && String(r.created_by_email).toLowerCase() === meEmail) ||
      (r.created_by && meNama && String(r.created_by).trim().toLowerCase() === meNama);
    const canDelRes = cur && (isAuthor || ['Super Admin', 'Kepala Unit', 'Koordinator Media'].includes(Store.role));
    App.openModal(cur ? 'Edit Resource' : 'Resource Baru', `
      <form id="frmPvRes" onsubmit="Views.savePvResource(event, '${esc(r.id)}')">
        <div class="grid grid-2">
          <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Judul *</label><input class="input" id="rsTitle" required value="${esc(r.title)}" placeholder="Contoh: IG Unmuh Jember / Master Prompt Berita"/></div>
          <div class="form-group"><label class="form-label">Tipe</label><select class="select" id="rsType"><option value="Notes" ${r.type === 'Notes' ? 'selected' : ''}>Catatan / Prompt</option><option value="Resources" ${r.type === 'Resources' ? 'selected' : ''}>Referensi / Link</option></select></div>
          <div class="form-group"><label class="form-label">Kategori</label><select class="select" id="rsCat">${RES_CATS.map(c => `<option ${r.resourceType === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="form-group" style="grid-column:1/-1;"><label class="form-label">Isi / Catatan / Formula</label><textarea class="textarea" id="rsContent" rows="3">${esc(r.content)}</textarea></div>
          <div class="form-group"><label class="form-label">URL Profil / Link (Opsional)</label><input class="input" id="rsUrl" value="${esc(r.url)}" placeholder="https://instagram.com/..."/></div>
          <div class="form-group"><label class="form-label">Tags (pisahkan koma)</label><input class="input" id="rsTags" value="${esc(r.tags)}" placeholder="kampus, ig, referensi"/></div>
          <div class="form-group" style="grid-column:1/-1;">
            <label class="form-label">Screenshot / Thumbnail Tampilan Profil (Opsional — bisa Ctrl+V)</label>
            <div tabindex="0" style="padding:10px 12px;border:1.5px dashed var(--border);border-radius:10px;background:var(--bg-subtle);" title="Klik di sini lalu tekan Ctrl+V untuk menempel screenshot profil">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <input type="file" id="rsImgFile" accept="image/*" class="input" style="flex:1;min-width:190px;padding:6px;" onchange="Views.onResImageSelect(this)"/>
                <small style="color:var(--text-muted);">Atau screenshot profil IG (Win+Shift+S) lalu tekan <strong>Ctrl+V</strong> di form ini</small>
              </div>
              <div id="rsImgPreviewWrap">
                ${r.thumb_url ? `
                  <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                    <img src="${esc(r.thumb_url)}" alt="Thumbnail" onclick="Views.previewContentImage('${esc(r.thumb_url)}')" style="width:120px;height:78px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;background:#fff;"/>
                    <div>
                      <small style="display:block;color:var(--text-secondary);">Thumbnail tersimpan • Klik untuk perbesar</small>
                      <button type="button" class="btn btn-danger-outline btn-xs" style="margin-top:6px;" onclick="Views.removeResImage()">Hapus Gambar</button>
                    </div>
                  </div>
                ` : '<small style="color:var(--text-muted);">Belum ada gambar screenshot. (Instagram memblokir pratinjau otomatis, jadi tempel screenshot dengan Ctrl+V agar tampilan profilnya muncul di kartu.)</small>'}
              </div>
            </div>
          </div>
          <div class="form-group" style="grid-column:1/-1;"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="rsFav" ${r.favorite ? 'checked' : ''}/> <span>Tandai Favorit ★</span></label></div>
        </div>
      </form>
    `, `
      ${canDelRes ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="Views.deletePvResource('${esc(cur.id)}')">Hapus</button>` : ''}
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmPvRes').requestSubmit()">Simpan Resource</button>
    `);
    const frm = document.getElementById('frmPvRes');
    if (frm) {
      frm.addEventListener('paste', function (ev) {
        const items = (ev.clipboardData && ev.clipboardData.items) || [];
        for (let i = 0; i < items.length; i++) {
          if (items[i].type && items[i].type.indexOf('image/') === 0) {
            const f = items[i].getAsFile();
            if (f) {
              ev.preventDefault();
              handleResImageFile(f, true);
              break;
            }
          }
        }
      });
    }
  };

  window.Views.openDamAssetModal = function () {
    App.openModal('Tambah Digital Aset Kampus', `
      <form id="frmDamAsset" onsubmit="Views.saveDamAsset(event)">
        <div class="form-group"><label class="form-label">Nama Aset / Folder *</label><input class="input" id="dmJudul" required placeholder="Contoh: Dokumentasi Wisuda 2026 / Logo DEMA"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori *</label><select class="select" id="dmKat"><option>Bank Foto Kegiatan Kampus</option><option>Bank Foto Kegiatan Mahasiswa</option><option>Bank Video</option><option>Bank Logo</option><option>Template Desain</option></select></div>
          <div class="form-group"><label class="form-label">Unit / Prodi / Ormawa (Opsional)</label><input class="input" id="dmUnit" list="dmUnitList" placeholder="Contoh: Prodi PAI / DEMA / SEMA / FMBK"/><datalist id="dmUnitList"><option value="Kampus / Umum"/><option value="Prodi PAI"/><option value="Prodi MPI"/><option value="DEMA"/><option value="SEMA"/><option value="FMBK"/></datalist></div>
        </div>
        <div class="form-group">
          <label class="form-label">Link Google Drive *</label>
          <input type="url" class="input" id="dmUrl" required placeholder="https://drive.google.com/..."/>
          <small style="color:var(--text-muted);display:block;margin-top:4px;">Gunakan link folder atau file Google Drive agar ringan dan aman untuk file berukuran besar.</small>
        </div>
      </form>
    `, `<button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('frmDamAsset').requestSubmit()">Simpan Aset</button>`);
  };

  window.Views.saveDamAsset = async function (e) {
    e.preventDefault();
    const judul = document.getElementById('dmJudul').value.trim();
    const kat = document.getElementById('dmKat').value;
    const unit = (document.getElementById('dmUnit') && document.getElementById('dmUnit').value.trim()) || '';
    const url = document.getElementById('dmUrl').value.trim();
    if (!url) {
      return App.toast('Link Google Drive wajib diisi.', 'warn');
    }
    _resTab = 'dam';
    App.closeModal();

    const item = {
      id: 'DAM-' + Date.now().toString(36).toUpperCase(),
      judul: judul || 'Folder Google Drive',
      kategori: kat,
      kegiatan: unit,
      format: 'Folder',
      file_url: url,
      jumlah_item: 'Folder Drive',
      ukuran: ''
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.dam)) s.dam = [];
      s.dam.unshift(item);
    });
    App.rerenderActive();
    App.toast('Digital aset disimpan!', 'ok');
    API.call('dam.create', item).catch(function (err) {
      if (err && err.message) App.toast(err.message, 'err');
    });
  };

  window.Views.previewDamImage = function (imgUrl, title, rawUrl) {
    const openHref = rawUrl && rawUrl !== '#' ? rawUrl : imgUrl;
    App.openModal(title || 'Preview Aset', `
      <div style="text-align:center;background:#0f172a;border-radius:10px;padding:10px;">
        <img src="${esc(imgUrl)}" alt="${esc(title)}" style="max-width:100%;max-height:72vh;border-radius:8px;object-fit:contain;display:block;margin:0 auto;"/>
      </div>
    `, `
      <a href="${esc(openHref)}" download="${esc(title || 'aset')}" class="btn btn-gold btn-sm" style="text-decoration:none;">${icon('download')} Unduh</a>
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
    `, 'modal-lg');
  };

  window.Views.deleteDamAsset = function (id) {
    if (!Store.canDelete()) return App.toast('Hanya Admin Darurat / Kepala Unit yang dapat menghapus digital aset.', 'err');
    if (!confirm('Hapus digital aset ini?')) return;
    Store.mutate(function (s) { s.dam = (s.dam || []).filter(x => x.id !== id); });
    App.rerenderActive();
    App.toast('Digital aset dihapus.', 'ok');
    API.call('dam.delete', { id: id }).catch(function () {});
  };

  window.Views.savePvResource = function (e, existId) {
    e.preventDefault();
    const id = existId || ('RES' + Date.now().toString(36).toUpperCase());
    const prevList = Array.isArray(md().resources) ? md().resources : [];
    const prevIdx = prevList.findIndex(x => x.id === id);
    const prevSnapshot = prevIdx >= 0 ? Object.assign({}, prevList[prevIdx]) : null;
    const pendingImg = _pendingResImg;
    const nextThumbUrl = pendingImg
      ? pendingImg.previewUrl
      : (_removedResImg ? '' : String((prevSnapshot && prevSnapshot.thumb_url) || ''));
    _pendingResImg = null;
    _removedResImg = false;
    const item = {
      id: id,
      title: document.getElementById('rsTitle').value.trim(),
      type: document.getElementById('rsType').value,
      resourceType: document.getElementById('rsCat').value,
      content: document.getElementById('rsContent').value.trim(),
      url: document.getElementById('rsUrl').value.trim(),
      thumb_url: nextThumbUrl,
      tags: document.getElementById('rsTags').value.trim(),
      favorite: document.getElementById('rsFav').checked,
      createdAt: (prevSnapshot && prevSnapshot.createdAt) || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.mediaData.resources)) s.mediaData.resources = [];
      const idx = s.mediaData.resources.findIndex(x => x.id === id);
      if (idx >= 0) s.mediaData.resources[idx] = item;
      else s.mediaData.resources.unshift(item);
    });
    App.closeModal();
    App.rerenderActive();
    App.toast(pendingImg ? 'Mengunggah thumbnail & menyimpan resource...' : 'Menyimpan resource ke server...', 'ok');
    const apiPayload = Object.assign({}, item);
    if (pendingImg && pendingImg.base64) {
      apiPayload.thumb_url = '';
      apiPayload.fileBase64 = pendingImg.base64;
      apiPayload.fileName = 'res-' + id + '-' + (pendingImg.name || 'referensi.jpg');
      apiPayload.fileMime = pendingImg.mimeType || 'image/jpeg';
    }
    const rollbackRes = function (msg) {
      Store.mutate(function (s) {
        if (!Array.isArray(s.mediaData.resources)) s.mediaData.resources = [];
        const idx = s.mediaData.resources.findIndex(x => x.id === id);
        if (prevSnapshot) {
          if (idx >= 0) s.mediaData.resources[idx] = prevSnapshot;
          else s.mediaData.resources.unshift(prevSnapshot);
        } else if (idx >= 0) {
          s.mediaData.resources.splice(idx, 1);
        }
      });
      if (App.rerenderActive) App.rerenderActive();
      App.toast('Gagal simpan resource ke server: ' + (msg || 'Periksa koneksi / sheet Media_Resources'), 'err');
    };
    API.call('media.saveResource', apiPayload).then(function (res) {
      if (res && res.success) {
        if (res.data) {
          Store.mutate(function (s) {
            const idx = (s.mediaData.resources || []).findIndex(x => x.id === id);
            if (idx >= 0) s.mediaData.resources[idx] = Object.assign({}, s.mediaData.resources[idx], res.data);
          });
          if (res.data.thumb_url && App.rerenderActive) App.rerenderActive();
        }
        if (pendingImg && (!res.data || !res.data.thumb_url)) {
          App.toast('Teks tersimpan, tapi gambar belum tersimpan ke Drive. Pastikan backend GAS (05_Media_Center.gs) sudah di-deploy versi terbaru!', 'warn');
        } else {
          App.toast('Resource tersimpan permanen di server!', 'ok');
        }
      } else {
        rollbackRes(res && res.message);
      }
    }).catch(function (err) {
      rollbackRes(err && err.message);
    });
  };

  window.Views.deletePvResource = function (id) {
    Store.mutate(function (s) { s.mediaData.resources = (s.mediaData.resources || []).filter(x => x.id !== id); });
    App.closeModal();
    App.rerenderActive();
    API.call('media.deleteResource', { id: id }).catch(function () {});
  };

  window.Views.openTargetModal = function () {
    const s = mSet();
    const acc = _anF.acc || s.accounts[0];
    const t = (md().extra.targets && md().extra.targets[acc]) || { posts: 12, reach: 300000, er: 4.0 };
    App.openModal('Target Bulanan — ' + acc, `
      <form id="frmPvTgt" onsubmit="Views.savePvTarget(event, '${esc(acc)}')">
        <div class="form-group"><label class="form-label">Target Jumlah Konten / Bulan</label><input type="number" min="1" class="input" id="tgPosts" value="${t.posts || 12}" required/></div>
        <div class="form-group"><label class="form-label">Target Total Reach / View</label><input type="number" min="0" class="input" id="tgReach" value="${t.reach || 300000}" required/></div>
        <div class="form-group"><label class="form-label">Target Rata-rata ER (%)</label><input type="number" step="0.1" min="0" class="input" id="tgEr" value="${t.er || 4.0}" required/></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmPvTgt').requestSubmit()">Simpan Target</button>`);
  };

  window.Views.savePvTarget = function (e, acc) {
    e.preventDefault();
    const val = { account: acc, posts: Number(document.getElementById('tgPosts').value || 12), reach: Number(document.getElementById('tgReach').value || 0), er: Number(document.getElementById('tgEr').value || 0) };
    Store.mutate(function (s) {
      if (!s.mediaData.extra.targets) s.mediaData.extra.targets = {};
      s.mediaData.extra.targets[acc] = val;
    });
    App.closeModal();
    App.rerenderActive();
    App.toast('Target akun diperbarui!', 'ok');
    API.call('media.saveExtra', { key: 'target_' + acc, type: 'target', value: val }).catch(function () {});
  };

  window.Views.openCalExportModal = function () {
    const rows = calFiltered().map(c => ({
      Tanggal: c.date || 'Belum dijadwalkan', Jam: c.time || '', Judul: c.title,
      Campaign: campName(c.campaignId), Akun: c.account, Platform: c.platform,
      Format: c.type, Pillar: c.pillar, Status: STATUS_LABELS[c.status] || c.status,
      PIC: c.pic, Reach: c.reach || 0, Engagement: engOf(c), ER_Persen: erOf(c).toFixed(2)
    }));
    App.openModal('Export Tabel Konten', `
      <p style="font-size:13px;color:var(--text-secondary);">Mengikuti filter aktif di kalender (${rows.length} konten siap diekspor).</p>
    `, `
      <button type="button" class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
      <button type="button" class="btn btn-outline btn-sm" onclick="window.print()">Cetak / PDF</button>
      <button type="button" class="btn btn-gold btn-sm" onclick="App.exportCSV('kalender-konten-simhumas.csv', ${JSON.stringify(rows).replace(/"/g, '&quot;')});App.closeModal()">Unduh CSV</button>
    `);
  };

  window.Views.openMediaSettingsModal = function () {
    const s = mSet();
    App.openModal('Master Data Media (Publivia)', `
      <form id="frmPvSet" onsubmit="Views.saveMediaSettings(event)">
        <div class="form-group"><label class="form-label">Akun Media Sosial (pisahkan koma)</label><input class="input" id="msAcc" value="${esc(s.accounts.join(', '))}"/></div>
        <div class="form-group"><label class="form-label">Platform (pisahkan koma)</label><input class="input" id="msPlat" value="${esc(s.platforms.join(', '))}"/></div>
        <div class="form-group"><label class="form-label">Format Konten (pisahkan koma)</label><input class="input" id="msFmt" value="${esc(s.formats.join(', '))}"/></div>
        <div class="form-group"><label class="form-label">Content Pillar (pisahkan koma)</label><textarea class="textarea" id="msPil" rows="2">${esc(s.pillars.join(', '))}</textarea></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" onclick="document.getElementById('frmPvSet').requestSubmit()">Simpan Master Data</button>`);
  };

  window.Views.saveMediaSettings = function (e) {
    e.preventDefault();
    const split = id => document.getElementById(id).value.split(',').map(x => x.trim()).filter(Boolean);
    const val = Object.assign({}, mSet(), {
      accounts: split('msAcc'), platforms: split('msPlat'), formats: split('msFmt'), pillars: split('msPil')
    });
    Store.mutate(function (s) { s.mediaData.extra.settings = val; });
    App.closeModal();
    App.rerenderActive();
    App.toast('Master data media diperbarui!', 'ok');
    API.call('media.saveExtra', { key: 'settings_master', type: 'settings', value: val }).catch(function () {});
  };

  let _aiSending = false;
  let _aiPendingFiles = [];

  function aiWelcomeMsg() {
    const u = Store.user || {};
    const first = String(u.nama || '').trim().split(/\s+/)[0];
    return {
      role: 'ai',
      text: 'Halo' + (first ? ' ' + first : '') + '! Saya AI Asisten SIM-HUMAS. Tanyakan ide konten, caption, hook Reels, skrip video, atau kirim foto/file/paste screenshot untuk dibantu analisis.',
      ts: ''
    };
  }

  function aiChatStorageKey() {
    const u = Store.user || {};
    const ident = String(u.email || u.id || u.nama || 'guest').trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_');
    return 'simhumas:ai_chat:' + ident;
  }

  function loadAiHistory() {
    try {
      const raw = localStorage.getItem(aiChatStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {}
    return [aiWelcomeMsg()];
  }

  function saveAiHistory(list) {
    try {
      localStorage.setItem(aiChatStorageKey(), JSON.stringify(list));
    } catch (e) {
      // Jika kuota penuh karena lampiran gambar, pangkas thumbnail lama namun pertahankan teks
      try {
        const trimmed = list.slice(-30).map(function (m, i, arr) {
          if (i < arr.length - 6 && Array.isArray(m.attachments)) {
            return Object.assign({}, m, { attachments: m.attachments.map(a => ({ name: a.name, kind: a.kind })) });
          }
          return m;
        });
        localStorage.setItem(aiChatStorageKey(), JSON.stringify(trimmed));
      } catch (e2) {}
    }
  }

  function buildAiSystemPrompt() {
    const u = Store.user || {};
    const d = md();
    const myContents = (d.contents || []).filter(c => c.pic === u.nama || c.assign === u.nama).slice(0, 5).map(c => c.title + ' (' + c.platform + ', ' + (STATUS_LABELS[c.status] || c.status) + ')');
    const recentUserMsgs = loadAiHistory().filter(m => m.role === 'user' && m.text).slice(-5).map(m => '- ' + String(m.text).slice(0, 120));
    return [
      'Kamu adalah AI Asisten pribadi di portal internal SIM-HUMAS kampus.',
      'Profil user yang sedang berbicara denganmu:',
      '- Nama: ' + (u.nama || 'Staf Media'),
      '- Peran: ' + (u.role || Store.role || 'Staf Media'),
      '- Unit/Prodi: ' + (u.unit || '-'),
      myContents.length ? '- Tugas konten aktif user: ' + myContents.join('; ') : '',
      recentUserMsgs.length ? 'Pola pikir & gaya komunikasi user dari obrolan sebelumnya:\n' + recentUserMsgs.join('\n') : '',
      'Sesuaikan gaya bahasa, sudut pandang, dan saran agar relevan dengan karakter, peran, dan cara berpikir user ini. Jawab dalam Bahasa Indonesia yang ringkas, jelas, dan aplikatif.'
    ].filter(Boolean).join('\n');
  }

  function buildAiConversationPrompt(userText, attachments, history) {
    const recentTurns = (history || []).slice(-8).filter(m => m.text).map(function (m) {
      return (m.role === 'user' ? 'User' : 'AI') + ': ' + String(m.text).slice(0, 500);
    });
    const textFiles = (attachments || []).filter(a => a.textContent).map(a => '[Isi File: ' + a.name + ']\n' + a.textContent.slice(0, 6000));
    const blocks = [];
    if (recentTurns.length) blocks.push('Konteks percakapan sebelumnya:\n' + recentTurns.join('\n'));
    if (textFiles.length) blocks.push(textFiles.join('\n\n'));
    blocks.push('Pesan user saat ini:\n' + (userText || 'Tolong analisis foto/file terlampir.'));
    return blocks.join('\n\n');
  }

  function renderAiAttachmentsHtml(attachments) {
    if (!Array.isArray(attachments) || !attachments.length) return '';
    return '<div class="ai-msg-atts">' + attachments.map(function (a) {
      if (a.kind === 'image' && a.previewUrl) {
        return `<img src="${esc(a.previewUrl)}" alt="${esc(a.name || 'gambar')}" class="ai-msg-img" onclick="window.open('${esc(a.previewUrl)}','_blank')"/>`;
      }
      return `<span class="ai-msg-file">${icon('file-text')} ${esc(a.name || 'Lampiran')}</span>`;
    }).join('') + '</div>';
  }

  function renderAiMessagesHtml(list) {
    return list.map(function (m, idx) {
      const isUser = m.role === 'user';
      return `
        <div class="ai-room-msg ${isUser ? 'user' : 'ai'}">
          <div class="ai-room-msg-head">
            <span>${isUser ? esc((Store.user && Store.user.nama) || 'Anda') : '✨ AI Asisten'}</span>
            ${idx > 0 || list.length > 1 ? `<button type="button" class="ai-room-del" title="Hapus pesan ini" onclick="Views.deleteAiMessage(${idx})">×</button>` : ''}
          </div>
          ${renderAiAttachmentsHtml(m.attachments)}
          ${m.text ? `<div class="ai-room-msg-body">${esc(m.text)}</div>` : ''}
          ${m.ts ? `<div class="ai-room-msg-ts">${esc(m.ts)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderPendingFilesHtml() {
    if (!_aiPendingFiles.length) return '';
    return `<div class="ai-pending-bar">${_aiPendingFiles.map(function (f, i) {
      if (f.kind === 'image' && f.previewUrl) {
        return `<div class="ai-pending-chip"><img src="${esc(f.previewUrl)}" alt=""/><span>${esc(f.name)}</span><button type="button" onclick="Views.removeAiPendingFile(${i})">×</button></div>`;
      }
      return `<div class="ai-pending-chip">${icon('file-text')}<span>${esc(f.name)}</span><button type="button" onclick="Views.removeAiPendingFile(${i})">×</button></div>`;
    }).join('')}</div>`;
  }

  function compressImageFile(file) {
    return new Promise(function (resolve) {
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          const maxDim = 1280;
          let w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          const dataUrl = cv.toDataURL('image/jpeg', 0.82);
          resolve({ kind: 'image', name: file.name || 'screenshot.jpg', mimeType: 'image/jpeg', previewUrl: dataUrl, base64: dataUrl.split(',')[1] });
        };
        img.onerror = function () {
          const dataUrl = String(reader.result || '');
          resolve({ kind: 'image', name: file.name || 'image.png', mimeType: file.type || 'image/png', previewUrl: dataUrl, base64: dataUrl.split(',')[1] || '' });
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function readAttachmentFile(file) {
    if (!file) return Promise.resolve(null);
    if (/^image\//i.test(file.type)) return compressImageFile(file);
    if (/^text\/|\.(txt|csv|md|json|log)$/i.test(file.name) || /^text\//i.test(file.type)) {
      return new Promise(function (resolve) {
        const r = new FileReader();
        r.onload = function () { resolve({ kind: 'file', name: file.name, mimeType: file.type || 'text/plain', textContent: String(r.result || '') }); };
        r.readAsText(file);
      });
    }
    return new Promise(function (resolve) {
      const r = new FileReader();
      r.onload = function () {
        const dataUrl = String(r.result || '');
        resolve({ kind: 'file', name: file.name, mimeType: file.type || 'application/pdf', base64: dataUrl.split(',')[1] || '' });
      };
      r.readAsDataURL(file);
    });
  }

  window.Views.onAiFilesSelected = async function (fileList) {
    const files = Array.prototype.slice.call(fileList || []);
    for (let i = 0; i < files.length; i++) {
      if (_aiPendingFiles.length >= 5) break;
      const item = await readAttachmentFile(files[i]);
      if (item) _aiPendingFiles.push(item);
    }
    const inp = document.getElementById('aiFileInp');
    if (inp) inp.value = '';
    if (document.getElementById('aiRoomLog')) App.rerenderActive();
  };

  window.Views.onAiPaste = async function (e) {
    const items = (e && e.clipboardData && e.clipboardData.items) ? Array.prototype.slice.call(e.clipboardData.items) : [];
    const imgItems = items.filter(it => it.kind === 'file' && /^image\//i.test(it.type));
    if (!imgItems.length) return;
    e.preventDefault();
    for (let i = 0; i < imgItems.length; i++) {
      if (_aiPendingFiles.length >= 5) break;
      const f = imgItems[i].getAsFile();
      if (f) {
        const item = await compressImageFile(f);
        item.name = 'screenshot-' + new Date().toTimeString().slice(0, 8).replace(/:/g, '') + '.jpg';
        _aiPendingFiles.push(item);
      }
    }
    App.toast('Screenshot ditempel! Siap dikirim.', 'ok');
    if (document.getElementById('aiRoomLog')) App.rerenderActive();
  };

  window.Views.removeAiPendingFile = function (idx) {
    _aiPendingFiles.splice(idx, 1);
    if (document.getElementById('aiRoomLog')) App.rerenderActive();
  };

  window.Views['ai-assistant'] = function () {
    const list = loadAiHistory();
    const u = Store.user || {};
    setTimeout(function () {
      const log = document.getElementById('aiRoomLog');
      if (log) log.scrollTop = log.scrollHeight;
    }, 30);
    return `
      <div class="page-wrap">
        <div class="ai-room-wrap card">
          <div class="ai-room-header">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="ai-room-avatar">${icon('sparkles')}</div>
              <div>
                <h1 style="margin:0;font-size:18px;font-weight:800;">AI Asisten Media &amp; Konten</h1>
                <small style="color:var(--text-muted);">Terhubung sebagai <strong>${esc(u.nama || 'Staf')}</strong> (${esc(u.role || Store.role || 'Staf Media')}) • Bisa kirim foto, file &amp; paste screenshot</small>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.clearAiHistory()">${icon('trash')} Hapus Semua Obrolan</button>
            </div>
          </div>

          <div class="ai-room-log" id="aiRoomLog">
            ${renderAiMessagesHtml(list)}
            ${_aiSending ? `
              <div class="ai-room-msg ai">
                <div class="ai-room-msg-head"><span>✨ AI Asisten</span></div>
                <div class="ai-typing-wrap"><span class="ai-typing-dots"><span></span><span></span><span></span></span><span>AI sedang mengetik...</span></div>
              </div>
            ` : ''}
          </div>

          <div class="ai-room-prompts">
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.sendAiPrompt('Buatkan 3 ide konten Reels kampus minggu ini beserta hook 3 detik')">💡 3 Ide Reels Minggu Ini</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.sendAiPrompt('Buatkan template caption IG profesional untuk publikasi acara kampus')">✍️ Template Caption Acara</button>
            <button type="button" class="btn btn-outline btn-xs" onclick="Views.sendAiPrompt('Buatkan konsep konten carousel Edukasi & Info untuk PMB kampus')">📚 Ide Carousel Edukasi</button>
          </div>

          ${renderPendingFilesHtml()}

          <form class="ai-room-composer" onsubmit="event.preventDefault();Views.sendAiPrompt(document.getElementById('aiRoomInp').value);">
            <input type="file" id="aiFileInp" multiple accept="image/*,.pdf,.txt,.csv,.md,.json" style="display:none;" onchange="Views.onAiFilesSelected(this.files)"/>
            <button type="button" class="btn btn-outline" style="height:46px;padding:0 14px;flex-shrink:0;" title="Lampirkan Foto / File" onclick="document.getElementById('aiFileInp').click()">${icon('upload')}</button>
            <textarea class="textarea ai-room-input" id="aiRoomInp" rows="2" placeholder="Tulis pesan, brief, atau tekan Ctrl+V untuk paste screenshot... (Enter kirim)" onpaste="Views.onAiPaste(event)" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();Views.sendAiPrompt(this.value);}"></textarea>
            <button type="submit" class="btn btn-navy" style="height:46px;padding:0 20px;flex-shrink:0;" ${_aiSending ? 'disabled' : ''}>${_aiSending ? '...' : 'Kirim'}</button>
          </form>
        </div>
      </div>
    `;
  };

  window.Views.deleteAiMessage = function (idx) {
    const list = loadAiHistory();
    if (idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    if (!list.length) list.push(aiWelcomeMsg());
    saveAiHistory(list);
    if (document.getElementById('aiRoomLog')) App.rerenderActive();
    if (document.getElementById('pvAiLog')) Views.openAiAssistantModal();
  };

  window.Views.clearAiHistory = function () {
    if (!confirm('Hapus semua riwayat obrolan AI Asisten di akun Anda?')) return;
    const fresh = [aiWelcomeMsg()];
    saveAiHistory(fresh);
    _aiPendingFiles = [];
    App.toast('Riwayat obrolan AI berhasil dihapus.', 'ok');
    if (document.getElementById('aiRoomLog')) App.rerenderActive();
    if (document.getElementById('pvAiLog')) Views.openAiAssistantModal();
  };

  window.Views.openAiAssistantModal = function () {
    const list = loadAiHistory();
    App.openModal('✨ Content Assistant (AI)', `
      <div class="pv-chat-log" id="pvAiLog">
        ${list.map((m, idx) => `<div class="pv-chat-msg ${m.role}">${esc(m.text)}${idx > 0 || list.length > 1 ? `<button type="button" onclick="Views.deleteAiMessage(${idx})" title="Hapus" style="margin-left:8px;background:none;border:none;color:inherit;opacity:0.65;cursor:pointer;font-weight:700;">×</button>` : ''}</div>`).join('')}
        ${_aiSending ? `<div class="pv-chat-msg ai"><span class="ai-typing-dots"><span></span><span></span><span></span></span> Sedang mengetik...</div>` : ''}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button type="button" class="btn btn-outline btn-xs" onclick="Views.sendAiPrompt('Buatkan 3 ide konten Reels kampus minggu ini beserta hook 3 detik')">💡 3 Ide Reels Minggu Ini</button>
        <button type="button" class="btn btn-outline btn-xs" onclick="Views.sendAiPrompt('Buatkan template caption IG profesional untuk publikasi acara kampus')">✍️ Template Caption Acara</button>
      </div>
      <form onsubmit="event.preventDefault();Views.sendAiPrompt(document.getElementById('pvAiInp').value);" style="display:flex;gap:8px;">
        <input class="input" id="pvAiInp" placeholder="Tulis pertanyaan atau brief singkat..." required />
        <button type="submit" class="btn btn-navy btn-sm" ${_aiSending ? 'disabled' : ''}>Kirim</button>
      </form>
    `, `
      <button type="button" class="btn btn-danger-outline btn-sm" style="margin-right:auto;" onclick="Views.clearAiHistory()">Hapus Chat</button>
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup</button>
    `);
    const log = document.getElementById('pvAiLog');
    if (log) log.scrollTop = log.scrollHeight;
  };

  window.Views.sendAiPrompt = async function (prompt) {
    const p = String(prompt || '').trim();
    const atts = _aiPendingFiles.slice();
    if ((!p && !atts.length) || _aiSending) return;
    const isRoom = !!document.getElementById('aiRoomLog');
    const isModal = !!document.getElementById('pvAiLog');
    const ts = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const prevHistory = loadAiHistory();
    const savedAtts = atts.map(a => ({ kind: a.kind, name: a.name, mimeType: a.mimeType, previewUrl: a.previewUrl || '' }));
    const nextList = prevHistory.concat([{ role: 'user', text: p, attachments: savedAtts, ts: ts }]);
    saveAiHistory(nextList);
    _aiPendingFiles = [];
    _aiSending = true;
    if (isRoom) App.rerenderActive();
    else if (isModal) Views.openAiAssistantModal();

    const imagesPayload = atts.filter(a => a.base64).slice(0, 5).map(a => ({ mimeType: a.mimeType || 'image/png', data: a.base64 }));
    try {
      const res = await API.call('media.aiGenerate', {
        system: buildAiSystemPrompt(),
        prompt: buildAiConversationPrompt(p, atts, prevHistory),
        images: imagesPayload
      }, { silent: true });
      const reply = (res && res.data && res.data.text) || (res && res.message) || 'Tidak ada respons.';
      const after = loadAiHistory();
      after.push({ role: 'ai', text: reply, ts: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) });
      saveAiHistory(after);
    } catch (err) {
      const after = loadAiHistory();
      after.push({ role: 'ai', text: '⚠️ ' + (err.message || 'Gagal menghubungi AI.'), ts: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) });
      saveAiHistory(after);
    }
    _aiSending = false;
    if (document.getElementById('aiRoomLog')) App.rerenderActive();
    else if (document.getElementById('pvAiLog')) Views.openAiAssistantModal();
  };

  // ==========================================================================
  // 9. HUMAS CENTER DASHBOARD (Tetap Utuh)
  // ==========================================================================
  let _humasTab = 'berita';
  let _humasBeritaPage = 1;
  let _humasChartMode = (function () {
    try {
      const v = localStorage.getItem('simhumas:humas_chart_mode');
      return (v === 'trend' || v === 'category') ? v : 'trend';
    } catch (_) { return 'trend'; }
  })();
  window.Views.setHumasChartMode = function (mode) {
    _humasChartMode = mode === 'category' ? 'category' : 'trend';
    try { localStorage.setItem('simhumas:humas_chart_mode', _humasChartMode); } catch (_) {}
    App.rerenderActive();
  };

  window.Views.humas = function () {
    const d = Store.data;
    const beritaList = d.berita || [];
    const terbitCnt = beritaList.filter(b => b.status === 'Terbit').length;
    const drafCnt = beritaList.filter(b => b.status !== 'Terbit').length;
    const curYm = new Date().toISOString().slice(0, 7);
    const curMonthLbl = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const terbitBulanIni = beritaList.filter(b => b.status === 'Terbit' && String(resolveBeritaDate(b)).startsWith(curYm)).length;
    const tiketList = d.tiket || [];
    const pubTiket = tiketList.filter(t => /Publikasi|Berita/i.test(t.jenis_layanan || ''));
    const pubDone = pubTiket.filter(t => t.status === 'Disetujui' || t.status === 'Selesai').length;
    const pubWait = pubTiket.filter(t => ['Menunggu', 'Ditinjau', 'Diproses', 'Revisi'].includes(t.status)).length;
    const docTiket = tiketList.filter(t => /Dokumentasi|Kerjasama/i.test(t.jenis_layanan || ''));
    const docDone = docTiket.filter(t => t.status === 'Disetujui' || t.status === 'Selesai').length;
    const docWait = docTiket.filter(t => ['Menunggu', 'Ditinjau', 'Diproses', 'Revisi'].includes(t.status)).length;
    const humasAll = pubTiket.concat(docTiket);
    const humasDone = humasAll.filter(t => t.status === 'Disetujui' || t.status === 'Selesai').length;
    const repPct = humasAll.length ? Math.round((humasDone / humasAll.length) * 100) : 0;
    const repDash = Math.round((repPct / 100) * 201);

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
          <div class="card stat-card"><span class="stat-label">Monitoring Pemberitaan</span><div class="stat-val tabular">${beritaList.length}</div><span class="pill ${beritaList.length ? 'pill-ok' : 'pill-info'}">${terbitCnt} Terbit • ${drafCnt} Draf</span></div>
          <div class="card stat-card"><span class="stat-label">Terbit Bulan Ini</span><div class="stat-val tabular">${terbitBulanIni}</div><span class="pill ${drafCnt ? 'pill-warn' : 'pill-info'}">${drafCnt ? (drafCnt + ' Draf Menunggu') : esc(curMonthLbl)}</span></div>
          <div class="card stat-card"><span class="stat-label">Permintaan Publikasi</span><div class="stat-val tabular">${pubTiket.length}</div><span class="pill ${pubWait ? 'pill-warn' : (pubDone ? 'pill-ok' : 'pill-info')}">${pubDone} Selesai • ${pubWait} Menunggu</span></div>
          <div class="card stat-card"><span class="stat-label">Dokumentasi &amp; Mitra</span><div class="stat-val tabular">${docTiket.length}</div><span class="pill ${docWait ? 'pill-warn' : (docDone ? 'pill-ok' : 'pill-info')}">${docDone} Selesai • ${docWait} Menunggu</span></div>
        </div>

        <div class="grid grid-2-1 mb-24">
          <div class="card">
            <div class="sec-head" style="margin-bottom:12px;">
              <div>
                <h2 class="sec-title">${_humasChartMode === 'trend' ? 'Tren Publikasi Berita Bulanan' : 'Sebaran Kategori Berita'}</h2>
                <small style="color:var(--text-muted);">${_humasChartMode === 'trend' ? 'Perkembangan jumlah rilis berita terbit per bulan' : 'Proporsi topik berita yang paling banyak dipublikasikan'}</small>
              </div>
              <div class="tab-bar">
                <button type="button" class="tab-btn ${_humasChartMode === 'trend' ? 'active' : ''}" onclick="Views.setHumasChartMode('trend')">📈 Tren Bulanan</button>
                <button type="button" class="tab-btn ${_humasChartMode === 'category' ? 'active' : ''}" onclick="Views.setHumasChartMode('category')">🏷️ Per Kategori</button>
              </div>
            </div>
            ${beritaList.length ? (() => {
              if (_humasChartMode === 'trend') {
                const monthMap = {};
                beritaList.forEach(function (b) {
                  const dt = String(resolveBeritaDate(b) || '').slice(0, 7);
                  if (!/^\d{4}-\d{2}$/.test(dt)) return;
                  monthMap[dt] = (monthMap[dt] || 0) + 1;
                });
                const keys = Object.keys(monthMap).sort().slice(-6);
                if (!keys.length) {
                  return '<div style="height:175px;background:var(--bg-subtle);border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:13px;">Belum ada tanggal publikasi pada berita.</div>';
                }
                const maxVal = Math.max(1, ...keys.map(k => monthMap[k]));
                const svgW = 540, svgH = 166, padL = 36, padR = 36, padT = 24, padB = 28;
                const plotW = svgW - padL - padR;
                const plotH = svgH - padT - padB;
                const pts = keys.map(function (k, idx) {
                  const x = keys.length === 1 ? (svgW / 2) : Math.round(padL + (idx / (keys.length - 1)) * plotW);
                  const y = Math.round(padT + plotH - (monthMap[k] / maxVal) * plotH);
                  const dtLbl = new Date(k + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
                  return { k: k, lbl: dtLbl, v: monthMap[k], x: x, y: y };
                });
                const linePath = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x + ' ' + p.y).join(' ');
                const areaPath = pts.length > 1 ? (linePath + ' L' + pts[pts.length - 1].x + ' ' + (svgH - padB) + ' L' + pts[0].x + ' ' + (svgH - padB) + ' Z') : '';
                const peak = pts.slice().sort((a, b) => b.v - a.v)[0];
                return `
                  <div style="background:var(--bg-subtle);border-radius:12px;padding:10px 12px;border:1px solid var(--border-light);">
                    <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;max-height:170px;display:block;">
                      <defs>
                        <linearGradient id="humasTrendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#087E85" stop-opacity="0.28"/>
                          <stop offset="100%" stop-color="#087E85" stop-opacity="0.02"/>
                        </linearGradient>
                      </defs>
                      ${[0, 0.5, 1].map(f => {
                        const gy = Math.round(padT + plotH * (1 - f));
                        return `<line x1="${padL}" y1="${gy}" x2="${svgW - padR}" y2="${gy}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="${f === 0 ? '' : '4 4'}" stroke-width="1"/>`;
                      }).join('')}
                      ${areaPath ? `<path d="${areaPath}" fill="url(#humasTrendGrad)"/>` : ''}
                      ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#0B2945" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
                      ${pts.map(p => `
                        <circle cx="${p.x}" cy="${p.y}" r="5" fill="#F5C443" stroke="#0B2945" stroke-width="2.2"/>
                        <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--text-primary)">${p.v}</text>
                        <text x="${p.x}" y="${svgH - 8}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${esc(p.lbl)}</text>
                      `).join('')}
                    </svg>
                  </div>
                  <div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12.5px;flex-wrap:wrap;gap:8px;align-items:center;">
                    <span>Puncak Publikasi: <strong>${esc(peak.lbl)} (${peak.v} berita)</strong> • Bulan Ini: <strong>${terbitBulanIni} berita</strong></span>
                    <strong style="color:var(--ok-text);">✓ Sinkron Real-Time</strong>
                  </div>
                `;
              } else {
                const catMap = {};
                beritaList.forEach(function (b) {
                  const kat = String(b.kategori || 'Umum').trim() || 'Umum';
                  catMap[kat] = (catMap[kat] || 0) + 1;
                });
                const cats = Object.keys(catMap).map(k => ({ name: k, cnt: catMap[k] })).sort((a, b) => b.cnt - a.cnt);
                const maxCat = Math.max(1, ...cats.map(c => c.cnt));
                const barCols = ['#0B2945', '#087E85', '#D97706', '#15803D', '#2563EB', '#6366F1'];
                return `
                  <div style="display:flex;flex-direction:column;gap:10px;max-height:190px;overflow-y:auto;padding-right:4px;">
                    ${cats.map((c, idx) => {
                      const pctShare = Math.round((c.cnt / beritaList.length) * 100);
                      const pctBar = Math.max(6, Math.round((c.cnt / maxCat) * 100));
                      const col = barCols[idx % barCols.length];
                      return `
                        <div>
                          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:4px;">
                            <strong>${esc(c.name)}</strong>
                            <span class="tabular" style="color:var(--text-secondary);"><strong>${c.cnt} berita</strong> (${pctShare}%)</span>
                          </div>
                          <div class="pv-prog-bar" style="height:8px;"><i style="width:${pctBar}%;background:${col};"></i></div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                  <div style="display:flex;justify-content:space-between;margin-top:12px;font-size:12.5px;flex-wrap:wrap;gap:8px;align-items:center;">
                    <span>Kategori Teratas: <strong>${esc(cats[0] ? cats[0].name : '-')}</strong> (${cats[0] ? cats[0].cnt : 0} rilis) • Total: <strong>${beritaList.length}</strong></span>
                    <strong style="color:var(--ok-text);">✓ ${cats.length} Kategori Aktif</strong>
                  </div>
                `;
              }
            })() : `
              <div style="height:175px;background:var(--bg-subtle);border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:13px;">
                Belum ada data pemberitaan untuk ditampilkan.
              </div>
            `}
          </div>

          <div class="card card-navy" style="display:flex;flex-direction:column;justify-content:space-between;">
            <small style="color:var(--gold);font-weight:700;">INDEKS RESPONS HUMAS</small>
            <div style="display:flex;align-items:center;gap:16px;margin:14px 0;">
              <svg width="76" height="76" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="7"/>
                <circle cx="40" cy="40" r="32" fill="none" stroke="#F5C443" stroke-width="7" stroke-dasharray="${repDash} 201" stroke-linecap="round" transform="rotate(-90 40 40)"/>
                <text x="40" y="45" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">${repPct}%</text>
              </svg>
              <div>
                <strong style="font-size:18px;display:block;">${humasAll.length ? (repPct >= 75 ? 'Sangat Baik' : 'Dalam Proses') : 'Belum Ada Data'}</strong>
                <small>Dihitung otomatis dari rasio penyelesaian permohonan publikasi &amp; dokumentasi.</small>
              </div>
            </div>
            <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:8px;display:flex;justify-content:space-between;font-size:12.5px;">
              <span>Status Portal Humas</span>
              <strong style="color:var(--gold);">Aktif</strong>
            </div>
          </div>
        </div>

        <div class="tab-bar mb-16">
          <button type="button" class="tab-btn ${_humasTab === 'berita' ? 'active' : ''}" onclick="Views.setHumasTab('berita')">Berita &amp; Press Release</button>
          <button type="button" class="tab-btn ${_humasTab === 'kontak' ? 'active' : ''}" onclick="Views.setHumasTab('kontak')">Database Kontak Media &amp; Mitra</button>
          <button type="button" class="tab-btn ${_humasTab === 'event' ? 'active' : ''}" onclick="Views.setHumasTab('event')">Agenda &amp; Event Kehumasan</button>
        </div>

        ${_humasTab === 'berita' ? `
          ${pubTiket.length ? `
            <div class="card mb-24">
              <div class="sec-head" style="margin-bottom:12px;">
                <div>
                  <h2 class="sec-title">Tugas &amp; Permohonan Publikasi Berita Masuk (${pubTiket.length})</h2>
                  <small style="color:var(--text-muted);">Daftar pengajuan berita dari pemohon beserta file Word rilis &amp; foto untuk ditindaklanjuti PIC.</small>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:12px;">
                ${pubTiket.slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).map(t => {
                  const meta = window.UIHelpers && UIHelpers.parseTiketMeta ? UIHelpers.parseTiketMeta(t) : { details: [], cleanDesc: String(t.deskripsi || '') };
                  const cleanSummary = String(meta.cleanDesc || '').replace(/^Naskah Berita:\s*/i, '').trim();
                  return `
                    <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:12px 14px;">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                        <div style="flex:1;min-width:220px;">
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                            <span class="pill pill-navy" style="font-size:11px;">${esc(t.no_agenda || t.no_tiket)}</span>
                            ${pill(t.status)}
                            <span class="pill pill-info" style="font-size:11px;">PIC: ${esc(t.pic || 'Belum Ditugaskan')}</span>
                          </div>
                          <h3 style="margin:0 0 3px;font-size:14.5px;line-height:1.35;">${esc(t.judul)}</h3>
                          <small style="color:var(--text-muted);display:block;">Pemohon: <strong>${esc(t.pemohon || '-')}</strong> (${esc(t.unit || '-')}) • WA: ${esc(t.hp_pemohon || '-')}</small>
                          ${cleanSummary ? `<p style="margin:6px 0 0;font-size:12.5px;color:var(--text-secondary);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(cleanSummary)}</p>` : ''}
                        </div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                          ${window.Views && Views.openTiketDetail ? `<button type="button" class="btn btn-outline btn-xs" onclick="Views.openTiketDetail('${esc(t.no_tiket)}')">${icon('eye')} Detail &amp; Lampiran</button>` : ''}
                          ${t.status !== 'Selesai' && t.status !== 'Dibatalkan'
                            ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.markBeritaTiketDone('${esc(t.no_tiket)}')">${icon('check')} Tandai Terbit / Selesai</button>`
                            : `<span class="pill pill-ok" style="font-size:11px;">Selesai Dipublikasikan</span>`}
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
          ${(() => {
            const sortedBerita = (d.berita || []).slice().sort((a, b) => String(resolveBeritaDate(b)).localeCompare(String(resolveBeritaDate(a))));
            const perPage = 6;
            const totalPages = Math.max(1, Math.ceil(sortedBerita.length / perPage));
            const curPage = Math.min(totalPages, Math.max(1, _humasBeritaPage));
            const pagedBerita = sortedBerita.slice((curPage - 1) * perPage, curPage * perPage);
            return `
              <div class="grid grid-3">
                ${pagedBerita.map(b => `
                  <div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                        ${pill(b.status)}
                        <div style="display:flex;align-items:center;gap:6px;"><small style="color:var(--text-muted);">${esc(resolveBeritaDate(b))}</small>${Store.canDelete() ? `<button type="button" class="btn btn-danger-outline btn-xs" style="padding:2px 7px;line-height:1;" title="Hapus Berita" onclick="Views.deleteBerita('${esc(b.id)}')">×</button>` : ''}</div>
                      </div>
                      <h3 style="margin:0 0 8px;font-size:15.5px;line-height:1.35;">${esc(Views.cleanBeritaTitle(b))}</h3>
                      <p style="margin:0;font-size:13px;color:var(--text-secondary);line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${esc(Views.cleanBeritaSummary(b))}</p>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-light);">
                      <small style="color:var(--text-muted);">${b.media_mengutip ? b.media_mengutip + ' Media Mengutip' : 'Unit: ' + esc(b.unit)}</small>
                      ${b.status !== 'Terbit'
                        ? `<button type="button" class="btn btn-gold btn-xs" onclick="Views.publishBerita('${esc(b.id)}')">Tinjau &amp; Terbitkan</button>`
                        : `<span class="pill pill-ok">Sudah Terbit</span>`}
                    </div>
                  </div>
                `).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:24px;">Belum ada berita atau press release.</div>'}
              </div>
              ${totalPages > 1 ? `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px;">
                  <small style="color:var(--text-muted);">Menampilkan ${(curPage - 1) * perPage + 1}–${Math.min(curPage * perPage, sortedBerita.length)} dari ${sortedBerita.length} berita</small>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                    <button type="button" class="btn btn-outline btn-xs" ${curPage <= 1 ? 'disabled' : ''} onclick="Views.setHumasBeritaPage(${curPage - 1})">‹</button>
                    ${Array.from({ length: totalPages }, (_, idx) => {
                      const p = idx + 1;
                      return `<button type="button" class="btn ${p === curPage ? 'btn-navy' : 'btn-outline'} btn-xs" onclick="Views.setHumasBeritaPage(${p})">${p}</button>`;
                    }).join('')}
                    <button type="button" class="btn btn-outline btn-xs" ${curPage >= totalPages ? 'disabled' : ''} onclick="Views.setHumasBeritaPage(${curPage + 1})">›</button>
                  </div>
                </div>
              ` : ''}
            `;
          })()}
        ` : _humasTab === 'kontak' ? `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <strong style="font-size:14px;">Daftar Kontak Media, Jurnalis &amp; Mitra</strong>
            <button type="button" class="btn btn-navy btn-sm" onclick="Views.openAddKontakModal()">${icon('plus')} Tambah Database</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Nama</th><th>Instansi</th><th>Kategori</th><th>Jabatan</th><th>Kontak</th><th style="text-align:right;">Aksi</th></tr></thead>
              <tbody>
                ${d.kontak.length ? d.kontak.map(c => `
                  <tr>
                    <td><strong>${esc(c.nama)}</strong></td>
                    <td>${esc(c.instansi)}</td>
                    <td>${pill(c.kategori)}</td>
                    <td>${esc(c.jabatan)}</td>
                    <td>${esc(c.hp)}<small style="display:block;color:var(--text-muted);">${esc(c.email)}</small></td>
                    <td style="text-align:right;white-space:nowrap;">
                      <button type="button" class="icon-btn" title="Edit Kontak" onclick="Views.openAddKontakModal('${esc(c.id)}')">${icon('edit')}</button>
                      <button type="button" class="icon-btn" title="Hapus Permanen" style="color:#DC2626;" onclick="Views.deleteKontak('${esc(c.id)}')">${icon('trash')}</button>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">Belum ada data kontak media &amp; mitra.</td></tr>`}
              </tbody>
            </table>
          </div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <strong style="font-size:14px;">Agenda &amp; Event Kehumasan</strong>
            <button type="button" class="btn btn-gold btn-sm" onclick="Views.openAddAgendaModal()">${icon('plus')} Tambah Agenda</button>
          </div>
          <div class="grid grid-3">
            ${d.kegiatan.length ? d.kegiatan.map(k => `
              <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">${pill(window.UIHelpers.resolveAgendaStatus(k))}<small>${esc(k.kategori)}</small></div>
                  <h3 style="margin:0 0 6px;font-size:15px;">${esc(k.nama)}</h3>
                  <small style="color:var(--text-secondary);display:block;">${icon('map-pin')} ${esc(k.lokasi)} • ${esc(k.tanggal)}${k.jam ? ' • ' + esc(k.jam) : ''}</small>
                </div>
                <div style="display:flex;justify-content:flex-end;gap:6px;padding-top:8px;border-top:1px solid var(--border-light);">
                  <button type="button" class="btn btn-outline btn-xs" onclick="Views.openAddAgendaModal('${esc(k.id)}')">${icon('edit')} Edit</button>
                  <button type="button" class="btn btn-danger-outline btn-xs" onclick="Views.deleteAgenda('${esc(k.id)}')">${icon('trash')} Hapus</button>
                </div>
              </div>
            `).join('') : `<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:24px;">Belum ada agenda atau event kehumasan.</div>`}
          </div>
        `}
      </div>
    `;
  };

  window.Views.setHumasTab = function (t) { _humasTab = t; App.rerenderActive(); };
  window.Views.setHumasBeritaPage = function (p) { _humasBeritaPage = Math.max(1, Number(p) || 1); App.rerenderActive(); };
  window.Views.markBeritaTiketDone = function (noTiket) {
    const cat = 'Berita telah selesai dipublikasikan oleh tim Humas & Media.';
    Store.mutate(function (s) {
      const t = (s.tiket || []).find(x => x.no_tiket === noTiket);
      if (t) { t.status = 'Selesai'; t.catatan_keputusan = cat; }
    });
    App.rerenderActive();
    App.toast('Publikasi berita ' + noTiket + ' ditandai Selesai (WA otomatis dikirim ke pemohon)!', 'ok');
    API.call('tiket.updateStatus', { no_tiket: noTiket, status: 'Selesai', catatan_keputusan: cat }).catch(function () {});
  };
  let _autoSyncedBeritaDates = false;
  let _autoSyncedAgendaStatus = false;
  window.Views.autoSyncBeritaDatesIfNeeded = function () {
    if (!_autoSyncedAgendaStatus && Store.data && Array.isArray(Store.data.kegiatan)) {
      _autoSyncedAgendaStatus = true;
      const stale = [];
      Store.data.kegiatan.forEach(function (k) {
        const nextSt = window.UIHelpers.resolveAgendaStatus(k);
        if (k.status !== nextSt) {
          k.status = nextSt;
          stale.push(Object.assign({}, k));
        }
      });
      if (stale.length) {
        Store.mutate(function (s) {
          (s.kegiatan || []).forEach(function (k) {
            const nextSt = window.UIHelpers.resolveAgendaStatus(k);
            if (k.status !== nextSt) k.status = nextSt;
          });
        });
        if (API.isLive && Store.isInternal()) {
          // Jalankan berurutan & senyap (maks 3 per sesi) agar tidak memicu antrean paralel ke GAS
          (async function () {
            for (const item of stale.slice(0, 3)) {
              try {
                await API.call('kegiatan.update', { id: item.id, nama: item.nama, kategori: item.kategori, status: item.status, tanggal: item.tanggal, lokasi: item.lokasi }, { silent: true });
              } catch (e) {}
            }
          })();
        }
      }
    }
    if (_autoSyncedBeritaDates || !API.isLive || !Store.isInternal()) return;
    // Hanya sinkronkan tanggal berita saat berada di modul Humas Center & maksimal 1x per 12 jam
    const hashRoute = String(window.location.hash || '').toLowerCase();
    if (hashRoute.indexOf('humas') === -1) return;
    try {
      const lastSync = Number(localStorage.getItem('simhumas:berita_sync_at') || '0');
      if (lastSync && (Date.now() - lastSync) < 12 * 60 * 60 * 1000) return;
    } catch (e) {}
    const list = (Store.data && Store.data.berita) || [];
    const needsSync = list.some(b => /^https?:\/\//i.test(String(b.isi || '')) && (!b.tgl_terbit || b.tgl_terbit === '2020-01-01' || b.tgl_terbit === '2026-12-14'));
    if (!needsSync) return;
    _autoSyncedBeritaDates = true;
    try { localStorage.setItem('simhumas:berita_sync_at', String(Date.now())); } catch (e) {}
    API.call('berita.syncDates', {}, { silent: true }).then(function (res) {
      if (res && res.success && res.data && res.data.updated > 0) {
        API.revalidateIfStale(true);
      }
    }).catch(function () {});
  };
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

  window.Views.deleteBerita = function (id) {
    if (!Store.canDelete()) return App.toast('Hanya Admin Darurat / Kepala Unit yang dapat menghapus rilis berita.', 'err');
    if (!confirm('Hapus permanen rilis berita ini?')) return;
    Store.mutate(function (s) { s.berita = (s.berita || []).filter(x => x.id !== id); });
    App.rerenderActive();
    App.toast('Rilis berita dihapus.', 'ok');
    API.call('berita.delete', { id: id }).catch(function () {});
  };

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
    App.openModal('Buat Press Release / Tambah Link Berita', `
      <form id="frmBerita" onsubmit="Views.saveNewBerita(event)">
        <div class="form-group">
          <label class="form-label">Link Berita Asli *</label>
          <input type="url" class="input" id="brUrl" required placeholder="https://kampus.ac.id/berita/..."/>
          <small style="color:var(--text-muted);display:block;margin-top:4px;">Masukkan link berita — gambar thumbnail, judul, dan ringkasan akan diambil otomatis.</small>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori</label><select class="select" id="brKat"><option>Press Release</option><option>Berita Kampus</option><option>Kerja Sama</option><option>Pengumuman</option></select></div>
          <div class="form-group"><label class="form-label">Status Publikasi</label><select class="select" id="brStatus"><option value="Terbit">Terbit (Langsung Tayang)</option><option value="Draf">Draf (Simpan Sementara)</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">Judul Rilis (Opsional, otomatis dari link)</label><input class="input" id="brJudul" placeholder="Kosongkan untuk ambil otomatis dari link"/></div>
        <div class="form-group"><label class="form-label">Ringkasan (Opsional, otomatis dari link)</label><textarea class="textarea" id="brRing" rows="2" placeholder="Kosongkan untuk ambil otomatis dari link..."></textarea></div>
      </form>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button><button class="btn btn-gold btn-sm" id="btnSaveBerita" onclick="document.getElementById('frmBerita').requestSubmit()">Simpan Rilis</button>`);
  };
  function normBeritaUrlKey(u) {
    return String(u || '').trim().replace(/#.*$/, '').replace(/\/+$/, '').toLowerCase();
  }
  function slugToBeritaTitle(u) {
    const path = String(u || '').replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    const seg = path.split('/').filter(Boolean).pop() || '';
    if (!seg) return 'Berita & Press Release Kampus';
    return seg.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
  }
  window.Views.cleanBeritaTitle = function (b) {
    const j = String((b && b.judul) || '').trim();
    if (!j || /^https?:\/\//i.test(j)) return slugToBeritaTitle((b && (b.isi || b.url)) || j);
    return j;
  };
  window.Views.cleanBeritaSummary = function (b) {
    const r = String((b && b.ringkasan) || '').trim();
    if (!r || /^https?:\/\//i.test(r)) return 'Baca selengkapnya rilis resmi di portal kampus.';
    return r;
  };

  window.Views.saveNewBerita = async function (e) {
    e.preventDefault();
    const url = document.getElementById('brUrl').value.trim();
    const normU = normBeritaUrlKey(url);
    if (normU && (Store.data.berita || []).some(b => normBeritaUrlKey(b.isi || b.url) === normU)) {
      return App.toast('Link berita ini sudah ada di daftar rilis.', 'warn');
    }
    const btn = document.getElementById('btnSaveBerita');
    if (btn) { btn.disabled = true; btn.textContent = 'Mengambil info berita...'; }
    const payload = {
      url: url,
      isi: url,
      judul: document.getElementById('brJudul').value.trim(),
      kategori: document.getElementById('brKat').value,
      ringkasan: document.getElementById('brRing').value.trim(),
      unit: (Store.user && Store.user.unit) || 'Humas',
      status: document.getElementById('brStatus')?.value || 'Terbit'
    };
    try {
      const res = await API.call('berita.create', payload);
      if (!res || !res.success || !res.data) {
        if (btn) { btn.disabled = false; btn.textContent = 'Simpan Rilis'; }
        return App.toast((res && res.message) || 'Gagal mengambil data berita dari server.', 'err');
      }
      const saved = res.data;
      Store.mutate(function (s) {
        if (!s.berita.some(b => b.id === saved.id || normBeritaUrlKey(b.isi || b.url) === normU)) {
          s.berita.unshift(saved);
        }
      });
      App.closeModal();
      App.rerenderActive();
      App.toast('Berita / Press Release berhasil ditambahkan!', 'ok');
    } catch (err) {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan Rilis'; }
      App.toast((err && err.message) ? err.message : 'Gagal menyimpan berita.', 'err');
    }
  };

  window.Views.openAddKontakModal = function (id) {
    const existing = id ? (Store.data.kontak || []).find(x => x.id === id) : null;
    const katOpts = ['Media Massa', 'Jurnalis', 'Mitra Kampus', 'Komunitas', 'Instansi Pemerintah'];
    App.openModal(existing ? 'Edit Kontak Media & Mitra' : 'Tambah Database Kontak Media & Mitra', `
      <form id="frmKontak" onsubmit="Views.saveNewKontak(event, '${esc(id || '')}')">
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Nama Lengkap *</label><input class="input" id="ktNama" required value="${esc(existing ? existing.nama : '')}" placeholder="Contoh: Budi Santoso"/></div>
          <div class="form-group"><label class="form-label">Instansi / Media *</label><input class="input" id="ktInstansi" required value="${esc(existing ? existing.instansi : '')}" placeholder="Contoh: Kompas / Mitra"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori</label><select class="select" id="ktKat">${katOpts.map(o => `<option ${existing && existing.kategori === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Jabatan</label><input class="input" id="ktJabatan" value="${esc(existing && existing.jabatan !== '-' ? existing.jabatan : '')}" placeholder="Contoh: Redaktur / Humas"/></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">No. HP / WhatsApp *</label><input type="tel" inputmode="numeric" pattern="[0-9]*" class="input" id="ktHp" required value="${esc(existing ? existing.hp : '')}" placeholder="081234567890"/></div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" class="input" id="ktEmail" value="${esc(existing && existing.email !== '-' ? existing.email : '')}" placeholder="email@media.com"/></div>
        </div>
      </form>
    `, `
      ${existing ? `<button type="button" class="btn btn-danger-outline btn-sm" style="margin-right:auto;" onclick="Views.deleteKontak('${esc(existing.id)}', true)">Hapus Permanen</button>` : ''}
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button class="btn btn-navy btn-sm" onclick="document.getElementById('frmKontak').requestSubmit()">${existing ? 'Simpan Perubahan' : 'Simpan Kontak'}</button>
    `);
  };

  window.Views.saveNewKontak = async function (e, editId) {
    e.preventDefault();
    const isEdit = !!editId;
    const tempId = editId || ('KTK-' + Date.now().toString().slice(-4));
    const item = {
      id: tempId,
      nama: document.getElementById('ktNama').value.trim(),
      instansi: document.getElementById('ktInstansi').value.trim(),
      kategori: document.getElementById('ktKat').value,
      jabatan: document.getElementById('ktJabatan').value.trim() || '-',
      hp: document.getElementById('ktHp').value.trim(),
      email: document.getElementById('ktEmail').value.trim() || '-'
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.kontak)) s.kontak = [];
      if (isEdit) {
        const idx = s.kontak.findIndex(x => x.id === editId);
        if (idx >= 0) s.kontak[idx] = Object.assign({}, s.kontak[idx], item);
      } else {
        s.kontak.unshift(item);
      }
    });
    _humasTab = 'kontak';
    App.closeModal();
    App.rerenderActive();
    App.toast(isEdit ? 'Kontak media & mitra diperbarui!' : 'Kontak media & mitra disimpan!', 'ok');
    try {
      const res = await API.call(isEdit ? 'kontak.update' : 'kontak.create', item);
      if (res && res.success && res.data && !isEdit) {
        Store.mutate(function (s) {
          const idx = (s.kontak || []).findIndex(x => x.id === tempId);
          if (idx >= 0) s.kontak[idx] = res.data;
        });
      }
    } catch (err) {
      App.toast((err && err.message) || 'Gagal sinkron kontak ke server GAS (pastikan Kode.gs sudah di-deploy ulang).', 'err');
    }
  };

  window.Views.deleteKontak = async function (id, fromModal) {
    if (!confirm('Hapus permanen kontak media & mitra ini dari database?')) return;
    Store.mutate(function (s) {
      s.kontak = (s.kontak || []).filter(x => x.id !== id);
    });
    if (fromModal) App.closeModal();
    App.rerenderActive();
    App.toast('Kontak dihapus permanen.', 'ok');
    try {
      await API.call('kontak.delete', { id: id });
    } catch (err) {
      App.toast((err && err.message) || 'Gagal menghapus kontak di server GAS.', 'err');
    }
  };

  window.Views.onAgendaDateChange = function () {
    const tglEl = document.getElementById('agTgl');
    const stEl = document.getElementById('agStatus');
    if (tglEl && stEl) {
      stEl.value = window.UIHelpers.resolveAgendaStatus({ tanggal: tglEl.value });
    }
  };

  window.Views.openAddAgendaModal = function (id) {
    const existing = id ? (Store.data.kegiatan || []).find(x => x.id === id) : null;
    const katOpts = ['Konferensi Pers', 'Liputan', 'Kerja Sama', 'Seremonial', 'Publikasi'];
    const stOpts = ['Terjadwal', 'Berlangsung', 'Selesai'];
    const initTgl = existing && existing.tanggal ? existing.tanggal : window.UIHelpers.getLocalTodayStr();
    const initStatus = window.UIHelpers.resolveAgendaStatus({ tanggal: initTgl });
    App.openModal(existing ? 'Edit Agenda & Event Kehumasan' : 'Tambah Agenda & Event Kehumasan', `
      <form id="frmAgenda" onsubmit="Views.saveNewAgenda(event, '${esc(id || '')}')">
        <div class="form-group"><label class="form-label">Nama Agenda / Event *</label><input class="input" id="agNama" required value="${esc(existing ? existing.nama : '')}" placeholder="Contoh: Konferensi Pers PMB 2027"/></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Kategori</label><select class="select" id="agKat">${katOpts.map(o => `<option ${existing && existing.kategori === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Status (Otomatis sesuai tanggal)</label><select class="select" id="agStatus" disabled>${stOpts.map(o => `<option ${initStatus === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Tanggal *</label><input type="date" class="input" id="agTgl" required value="${esc(initTgl)}" oninput="Views.onAgendaDateChange()" onchange="Views.onAgendaDateChange()"/></div>
          <div class="form-group"><label class="form-label">Jam (Opsional)</label><input type="text" class="input" id="agJam" value="${esc(existing && existing.jam ? existing.jam : '')}" placeholder="Contoh: 09:00 - 12:00 WIB"/></div>
        </div>
        <div class="form-group"><label class="form-label">Lokasi *</label><input class="input" id="agLokasi" required value="${esc(existing ? existing.lokasi : '')}" placeholder="Contoh: Auditorium IAIHM"/></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-light);font-size:11.5px;color:var(--text-secondary);">
          <span>✨ Bahasa judul, jam, &amp; lokasi otomatis dirapikan sesuai EYD saat disimpan.</span>
          <button type="button" class="btn btn-outline btn-xs" onclick="Views.polishAgendaWithAi()">✨ Rapikan dengan AI</button>
        </div>
      </form>
    `, `
      ${existing ? `<button type="button" class="btn btn-danger-outline btn-sm" style="margin-right:auto;" onclick="Views.deleteAgenda('${esc(existing.id)}', true)">Hapus Permanen</button>` : ''}
      <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Batal</button>
      <button class="btn btn-gold btn-sm" onclick="document.getElementById('frmAgenda').requestSubmit()">${existing ? 'Simpan Perubahan' : 'Simpan Agenda'}</button>
    `);
  };

  window.Views.polishAgendaWithAi = async function () {
    const namaEl = document.getElementById('agNama');
    const lokEl = document.getElementById('agLokasi');
    const jamEl = document.getElementById('agJam');
    const rawNama = (namaEl && namaEl.value.trim()) || '';
    const rawLok = (lokEl && lokEl.value.trim()) || '';
    if (!rawNama && !rawLok) return App.toast('Isi Nama Agenda atau Lokasi terlebih dahulu.', 'warn');
    if (namaEl && window.UIHelpers.polishAgendaText) namaEl.value = window.UIHelpers.polishAgendaText(rawNama, 'nama');
    if (lokEl && window.UIHelpers.polishAgendaText) lokEl.value = window.UIHelpers.polishAgendaText(rawLok, 'lokasi');
    if (jamEl && window.UIHelpers.polishAgendaJam) jamEl.value = window.UIHelpers.polishAgendaJam(jamEl.value);
    if (API.isLive && Store.token) {
      try {
        App.toast('Merapikan redaksi agenda dengan AI...', 'info');
        const prompt = 'Rapikan ejaan, huruf kapital, dan bahasa Indonesia baku yang profesional dan ringkas untuk agenda kampus berikut. Balas HANYA JSON valid {"nama":"...","lokasi":"..."} tanpa penjelasan.\nNama: ' + (namaEl ? namaEl.value : rawNama) + '\nLokasi: ' + (lokEl ? lokEl.value : rawLok);
        const res = await API.call('media.aiGenerate', { prompt: prompt }, { silent: true });
        const txt = res && res.success && res.data && (res.data.text || res.data);
        const m = String(txt || '').match(/\{[\s\S]*\}/);
        if (m) {
          const parsed = JSON.parse(m[0]);
          if (parsed.nama && namaEl) namaEl.value = String(parsed.nama).trim();
          if (parsed.lokasi && lokEl) lokEl.value = String(parsed.lokasi).trim();
        }
      } catch (e) {}
    }
    App.toast('Bahasa agenda dirapikan!', 'ok');
  };

  window.Views.saveNewAgenda = async function (e, editId) {
    e.preventDefault();
    const isEdit = !!editId;
    const tempId = editId || ('EVT-' + Date.now().toString().slice(-4));
    const agTgl = document.getElementById('agTgl').value;
    const rawNama = document.getElementById('agNama').value.trim();
    const rawJam = document.getElementById('agJam') ? document.getElementById('agJam').value.trim() : '';
    const rawLok = document.getElementById('agLokasi').value.trim();
    const cleanNama = (window.UIHelpers && UIHelpers.polishAgendaText) ? UIHelpers.polishAgendaText(rawNama, 'nama') : rawNama;
    const cleanJam = (window.UIHelpers && UIHelpers.polishAgendaJam) ? UIHelpers.polishAgendaJam(rawJam) : rawJam;
    const cleanLok = (window.UIHelpers && UIHelpers.polishAgendaText) ? UIHelpers.polishAgendaText(rawLok, 'lokasi') : rawLok;
    const item = {
      id: tempId,
      nama: cleanNama,
      kategori: document.getElementById('agKat').value,
      status: window.UIHelpers.resolveAgendaStatus({ tanggal: agTgl }),
      tanggal: agTgl,
      jam: cleanJam,
      lokasi: cleanLok
    };
    Store.mutate(function (s) {
      if (!Array.isArray(s.kegiatan)) s.kegiatan = [];
      if (isEdit) {
        const idx = s.kegiatan.findIndex(x => x.id === editId);
        if (idx >= 0) s.kegiatan[idx] = Object.assign({}, s.kegiatan[idx], item);
      } else {
        s.kegiatan.unshift(item);
      }
    });
    _humasTab = 'event';
    App.closeModal();
    App.rerenderActive();
    App.toast(isEdit ? 'Agenda & event kehumasan diperbarui!' : 'Agenda & event kehumasan disimpan!', 'ok');
    try {
      const res = await API.call(isEdit ? 'kegiatan.update' : 'kegiatan.create', item);
      if (res && res.success && res.data && !isEdit) {
        Store.mutate(function (s) {
          const idx = (s.kegiatan || []).findIndex(x => x.id === tempId);
          if (idx >= 0) s.kegiatan[idx] = res.data;
        });
      }
    } catch (err) {
      App.toast((err && err.message) || 'Gagal sinkron agenda ke server GAS (pastikan Kode.gs sudah di-deploy ulang).', 'err');
    }
  };

  window.Views.deleteAgenda = async function (id, fromModal) {
    if (!confirm('Hapus permanen agenda & event ini dari database?')) return;
    Store.mutate(function (s) {
      s.kegiatan = (s.kegiatan || []).filter(x => x.id !== id);
    });
    if (fromModal) App.closeModal();
    App.rerenderActive();
    App.toast('Agenda dihapus permanen.', 'ok');
    try {
      await API.call('kegiatan.delete', { id: id });
    } catch (err) {
      App.toast((err && err.message) || 'Gagal menghapus agenda di server GAS.', 'err');
    }
  };
})();
