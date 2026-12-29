/**
 * ============================================================================
 * SIM-HUMAS — Full Site-Wide Bilingual Engine (ID <-> EN)
 * ============================================================================
 * Layer 1: Instant curated dictionary for all UI chrome (0ms).
 * Layer 2: Automatic cached live translation (Google Translate GTX + localStorage)
 *          for any remaining Indonesian sentences, news titles/summaries, agendas,
 *          and dynamic content so ZERO mixed-language text remains in EN mode.
 */
(function () {
  const CACHE_KEY = 'simhumas:tr_en_v1';
  let _trCache = {};
  try { _trCache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch (e) { _trCache = {}; }

  function saveCache() {
    try {
      const keys = Object.keys(_trCache);
      if (keys.length > 800) {
        const trimmed = {};
        keys.slice(-600).forEach(function (k) { trimmed[k] = _trCache[k]; });
        _trCache = trimmed;
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(_trCache));
    } catch (e) {}
  }

  const EXACT_MAP = {
    // Top Strip & Connection
    'Portal Resmi Layanan Media, Humas & Sarana Prasarana Kampus': 'Official Campus Media, PR & Facilities Service Portal',
    'Portal Resmi Layanan Administrasi & Sarana Prasarana Kampus': 'Official Campus Administration & Facilities Service Portal',
    'Terhubung GAS': 'Connected (GAS)',
    'Terhubung Edge': 'Connected (Edge)',
    'Mode Lokal Cepat': 'Fast Local Mode',
    'Menyinkronkan...': 'Syncing...',
    'Sistem Informasi Terpadu': 'Integrated Information System',

    // Navbar & Navigation
    'Semua Modul': 'All Modules',
    'Portal Publik': 'Public Portal',
    'Kembali ke Dashboard': 'Back to Dashboard',
    'Input Tiket': 'Submit Ticket',
    'Masuk': 'Sign In',
    'Keluar': 'Sign Out',
    'Masuk / Daftar Akun': 'Sign In / Register',
    'Masuk Akun Kampus': 'Campus Account Sign In',
    'Ajukan Layanan': 'Request Service',
    'Ajukan Layanan Sekarang': 'Request Service Now',
    'Pilih Layanan': 'Choose Service',
    'Ajukan Layanan (3-in-1)': 'Request Service (3-in-1)',
    'Lacak Status Tiket': 'Track Ticket Status',
    'Cek Jadwal & Booking': 'Check Schedule & Booking',
    'Pelacakan Tiket': 'Track Ticket',
    'Jadwal & Booking': 'Schedule & Booking',
    'Jadwal & Booking Fasilitas': 'Facility Schedule & Booking',
    'Lacak Tiket': 'Track Ticket',
    'Ajukan': 'Request',
    'Akun': 'Account',
    'Publik': 'Public',
    'Pantau': 'Monitor',
    'Keputusan': 'Decisions',
    'Tiket': 'Tickets',
    'Jadwal': 'Schedule',
    'Kalender': 'Calendar',
    'Perbaikan': 'Maintenance',
    'Fasilitas': 'Facilities',
    'Inventaris': 'Inventory',

    // Hero & Servicedesk
    'PORTAL LAYANAN SATU PINTU': 'ONE-STOP SERVICE PORTAL',
    '• PORTAL LAYANAN SATU PINTU': '• ONE-STOP SERVICE PORTAL',
    'Selamat Datang di SIM-HUMAS Servicedesk': 'Welcome to SIM-HUMAS Servicedesk',
    'LAYANAN TERSEDIA': 'AVAILABLE SERVICES',
    'Layanan Tersedia': 'Available Services',
    'Pilih layanan yang Anda butuhkan untuk membuka formulir pengajuan.': 'Select the service you need to open the request form.',
    'Peminjaman Ruangan': 'Room Booking',
    'Reservasi aula utama, ruang sidang, ruang rapat & laboratorium.': 'Reserve the main auditorium, seminar rooms, meeting rooms & laboratories.',
    'Peminjaman Barang': 'Equipment Loan',
    'Proyektor, mikrofon nirkabel, kamera, sound system & perlengkapan acara.': 'Projectors, wireless microphones, cameras, sound systems & event equipment.',
    'Laporan Kerusakan': 'Damage Report',
    'Lapor kendala AC, proyektor, listrik, jaringan WiFi & sanitasi.': 'Report issues with AC, projectors, electricity, WiFi networks & sanitation.',
    'Publikasi Berita': 'News Publication',
    'Rilis berita ke portal kampus, press release & media sosial resmi.': 'Publish news to the campus portal, press releases & official social media.',
    'Dokumentasi/Kerjasama Kegiatan': 'Event Documentation & Partnership',
    'Liputan foto/video acara, kerja sama kegiatan, kunjungan & kemitraan.': 'Photo/video event coverage, event collaborations, visits & partnerships.',
    'Permintaan Desain': 'Design Request',
    'Buka Formulir': 'Open Form',
    'Isi Form & Cek Jadwal': 'Fill Form & Check Schedule',
    'Pilih layanan lalu isi rincian kebutuhan. Ketersediaan ruang dicek otomatis.': 'Choose a service and fill in your request details. Room availability is checked automatically.',
    'Simpan Bukti Tiket QR': 'Save QR Ticket Receipt',
    'Dapatkan nomor tiket unik (mis. SH-2026-0136) sesaat setelah pengajuan dikirim.': 'Receive a unique ticket number (e.g. SH-2026-0136) right after submitting your request.',
    'Pantau & Unduh Surat': 'Track & Download Letter',
    'Cek progres di menu Pelacakan Tiket dan unduh surat persetujuan ber-QR.': 'Track progress in Ticket Tracking and download your QR-verified approval letter.',
    'Berita & Press Release Terbaru': 'Latest News & Press Releases',
    'Baca Berita Selengkapnya ↗': 'Read Full Article ↗',
    'Agenda & Event Kehumasan': 'PR Agenda & Events',
    'Informasi jadwal kegiatan dan agenda kehumasan kampus terkini (FYI).': 'Latest campus public relations schedule and events (FYI).',
    'Belum ada agenda atau event kehumasan terjadwal saat ini.': 'No PR agenda or events scheduled at this time.',
    'Liputan': 'Coverage',
    'Konferensi Pers': 'Press Conference',
    'Kerja Sama': 'Partnership',
    'Seremonial': 'Ceremonial',
    'Publikasi': 'Publication',
    'Berita Kampus': 'Campus News',
    'Pengumuman': 'Announcement',
    'Pertanyaan Umum (FAQ)': 'Frequently Asked Questions (FAQ)',
    'Siapa saja yang dapat menggunakan portal SIM-HUMAS ini?': 'Who can use this SIM-HUMAS portal?',
    'Apa yang harus dilakukan setelah membuat akun?': 'What should I do after creating an account?',
    'Bagaimana cara mengunduh surat izin atau bukti persetujuan?': 'How do I download an approval letter or permit?',
    'Bagaimana agar pengajuan ruangan tidak ditolak karena jadwal bentrok?': 'How do I avoid room booking rejections due to schedule conflicts?',

    // Sidebar Groups & Modules
    'PUSAT PANTAU': 'CONTROL CENTER',
    'Pusat Pantau': 'Control Center',
    'MEDIA & HUMAS': 'MEDIA & PR',
    'Media & Humas': 'Media & PR',
    'SARANA & PRASARANA': 'FACILITIES & ASSETS',
    'Sarana & Prasarana': 'Facilities & Assets',
    'MANAJERIAL & SISTEM': 'MANAGEMENT & SYSTEM',
    'Manajerial & Sistem': 'Management & System',
    'Dashboard Pantau 3-in-1': '3-in-1 Monitor Dashboard',
    'Keputusan Kepala Unit': 'Unit Head Decisions',
    'Semua Tiket Masuk': 'All Incoming Tickets',
    'Verifikasi Kartu (Scan QR)': 'Card Verification (QR Scan)',
    'Dashboard Media': 'Media Dashboard',
    'Kalender Konten': 'Content Calendar',
    'Humas Center': 'PR Center',
    'Inventaris & QR Aset': 'Inventory & QR Assets',
    'Kelola Fasilitas & Stok': 'Manage Facilities & Stock',
    'Papan Pemeliharaan': 'Maintenance Board',
    'Procurement Barang': 'Procurement',
    'Tugas, Anggaran & KPI': 'Tasks, Budget & KPI',
    'E-Arsip & Surat Keluar': 'E-Archive & Outgoing Mail',
    'Laporan & Ekspor': 'Reports & Export',
    'Pengaturan Super Admin': 'Super Admin Settings',
    'Lihat Web Publik (4 Menu)': 'View Public Web (4 Menus)',
    'Lihat Web Publik': 'View Public Web',
    'Pengelola Internal': 'Internal Staff',
    'Pemohon Terdaftar': 'Registered Applicant',
    'Profil & E-Card': 'Profile & E-Card',
    'Profil Saya': 'My Profile',

    // Profile & E-SimHumas Card
    'PROFIL STAF & KARTU DIGITAL': 'STAFF PROFILE & DIGITAL CARD',
    'PROFIL PENGGUNA': 'USER PROFILE',
    'Profil Saya & E-SimHumas Card': 'My Profile & E-SimHumas Card',
    'Kelola identitas resmi, foto profil yang dapat disesuaikan, dan kartu identitas staf ber-QR verifikasi.': 'Manage your official identity, adjustable profile photo, and QR-verified staff ID card.',
    'Kelola identitas resmi dan foto profil Anda untuk kemudahan pengajuan layanan.': 'Manage your official identity and profile photo for seamless service requests.',
    'Kembali ke Ajukan Layanan': 'Back to Request Service',
    'E-SimHumas Card Resmi': 'Official E-SimHumas Card',
    'Khusus Staf & Pengelola Internal — pindai QR untuk verifikasi keaslian kartu': 'Staff & Internal Managers Only — scan QR to verify card authenticity',
    'E-SIMHUMAS • KARTU IDENTITAS STAF': 'E-SIMHUMAS • STAFF IDENTITY CARD',
    '✓ TERVERIFIKASI': '✓ VERIFIED',
    'NAMA LENGKAP': 'FULL NAME',
    'NOMOR INDUK / NIP': 'ID NUMBER / NIP',
    'TEMPAT / TGL LAHIR': 'PLACE / DATE OF BIRTH',
    'KEANGGOTAAN': 'MEMBERSHIP',
    'DOMISILI': 'RESIDENCE',
    'UNIT / PRODI': 'UNIT / PROGRAM',
    'Belum diisi': 'Not filled yet',
    'Unduh Kartu (PNG)': 'Download Card (PNG)',
    'Cetak Kartu': 'Print Card',
    'Uji Scan Admin': 'Test Admin Scan',
    'Foto Profil (Geser & Perbesar Langsung)': 'Profile Photo (Drag & Zoom Directly)',
    'Terapkan Foto': 'Apply Photo',
    'Reset Posisi': 'Reset Position',
    'Hapus Foto Saat Ini': 'Remove Current Photo',
    'Kelengkapan Data Identitas': 'Identity Information',
    'Data Nama & NIM/NIP akan terkunci otomatis saat Anda mengajukan layanan.': 'Your Name & ID Number are automatically locked when submitting requests.',
    'Email Akun': 'Account Email',
    'Status Pemohon *': 'Applicant Status *',
    'Nama Lengkap *': 'Full Name *',
    'NIM / NIP (Opsional bagi Eksternal)': 'Student / Staff ID (Optional for External)',
    'Program Studi / Unit *': 'Study Program / Unit *',
    'No. WhatsApp Aktif *': 'Active WhatsApp No. *',
    'Tempat / Tanggal Lahir': 'Place / Date of Birth',
    'Keanggotaan': 'Membership',
    'Jabatan / Organisasi (Opsional)': 'Role / Organization (Optional)',
    'Domisili': 'Residence',
    'Simpan Profil & Perbarui E-Card': 'Save Profile & Update E-Card',
    '1. Pilih Provinsi...': '1. Select Province...',
    '2. Pilih Kab / Kota...': '2. Select City / Regency...',
    '3. Tahun': '3. Year',
    '4. Bulan': '4. Month',
    '5. Tanggal': '5. Day',
    'Pilih Provinsi → Kab/Kota → Tahun → Bulan → Tanggal.': 'Select Province → City/Regency → Year → Month → Day.',

    // Statuses & Common Buttons
    'Terjadwal': 'Scheduled',
    'Berlangsung': 'Ongoing',
    'Revisi': 'Revision',
    'Selesai': 'Completed',
    'Menunggu': 'Pending',
    'Disetujui': 'Approved',
    'Ditolak': 'Rejected',
    'Diproses': 'In Progress',
    'Aktif': 'Active',
    'Persiapan': 'Preparation',
    'Terbit': 'Published',
    'Sudah Terbit': 'Published',
    'Batal': 'Cancel',
    'Simpan': 'Save',
    'Simpan Perubahan': 'Save Changes',
    'Simpan Kontak': 'Save Contact',
    'Simpan Agenda': 'Save Event',
    'Simpan Campaign': 'Save Campaign',
    'Hapus': 'Delete',
    'Hapus Permanen': 'Delete Permanently',
    'Tutup': 'Close',
    'Kelola': 'Manage',
    'Cetak': 'Print',
    'Staf Media': 'Media Staff',
    'Koordinator Media': 'Media Coordinator',
    'Staf Sarpras': 'Facilities Staff',
    'Kepala Unit': 'Unit Head',
    'Mahasiswa': 'Student',
    'Dosen & Tendik': 'Lecturer & Staff',
    'Eksternal': 'External',
    'Layanan Administrasi & Sarana Prasarana Terpadu': 'Integrated Administration & Campus Facilities Services'
  };

  const PHRASE_RULES = [
    [/^Workspace Internal:\s*/i, 'Internal Workspace: '],
    [/^Kembali ke Dashboard\s+/i, 'Back to Dashboard — '],
    [/^Selamat pagi,/i, 'Good morning,'],
    [/^Selamat siang,/i, 'Good afternoon,'],
    [/^Selamat sore,/i, 'Good afternoon,'],
    [/^Selamat malam,/i, 'Good evening,'],
    [/^Tersimpan:\s*/i, 'Saved: '],
    [/^(\d+)\s+konten$/i, '$1 posts'],
    [/^(\d+)\s+campaign$/i, '$1 campaigns'],
    [/^Aktif\s*•\s*/i, 'Active • '],
    [/^© 2026 SIM-HUMAS\. Hak Cipta Dilindungi Undang-Undang\.$/i, '© 2026 SIM-HUMAS. All Rights Reserved.'],
    [/Diurutkan dari berita terbaru\.\s*Geser ke kiri untuk melihat hingga 7 berita terakhir\./i, 'Sorted from latest news. Swipe left to view up to the last 7 articles.'],
    [/Diurutkan dari berita terbaru\.\s*Klik berita untuk membaca selengkapnya\./i, 'Sorted from latest news. Click an article to read more.'],
    [/^Terverifikasi resmi oleh\s*/i, 'Officially verified by '],
    [/^Nomor Registrasi:/i, 'Registration No.:'],
    [/^Pemohon:/i, 'Applicant:'],
    [/^Jenis Layanan:/i, 'Service Type:'],
    [/^Perihal:/i, 'Subject:'],
    [/^Lokasi \/ Jadwal:/i, 'Location / Schedule:'],
    [/^Tanda Tangan Digital:/i, 'Digital Signature:'],
    [/^Status Terdaftar:/i, 'Registered Status:'],
    [/^Keamanan:/i, 'Security:']
  ];

  const PLACEHOLDER_MAP = {
    'Cari nama campaign, brand, klien...': 'Search campaign name, brand, client...',
    'Cari judul, isi catatan, tags...': 'Search title, notes, tags...',
    'Filter laporan...': 'Filter reports...',
    'Contoh: 081234567890': 'e.g. 081234567890',
    'Contoh: 2077011628': 'e.g. 2077011628',
    'Contoh: 80': 'e.g. 80',
    'Contoh: Kota Malang, Jawa Timur': 'e.g. Malang City, East Java',
    'Contoh: Staf Humas / Ketua UKM': 'e.g. PR Staff / Club Chair',
    'Contoh: Gedung B Ruang 204': 'e.g. Building B Room 204',
    'Contoh: SH-2026-0001': 'e.g. SH-2026-0001'
  };

  function todayLocalKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function resolveInitialLang() {
    const saved = localStorage.getItem('simhumas:lang');
    const savedDate = localStorage.getItem('simhumas:lang_date');
    if (saved === 'id' && savedDate === todayLocalKey()) return 'id';
    return 'en';
  }

  let _lang = resolveInitialLang();
  let _observer = null;
  let _rafId = null;
  let _pendingNodes = [];
  let _batchTimer = null;

  function looksTranslatableText(str) {
    const s = str.trim();
    if (s.length < 3) return false;
    if (/^[0-9\s\-\/\.\:\,\•\%\+\(\)\|\!\?]+$/.test(s)) return false;
    if (/^(https?:\/\/|#|SH-|AG-|KTK-|EVT-|BRT-|INV-|PR-|MNT-|DAM-|HMAC-)/i.test(s)) return false;
    if (/@/.test(s) && s.indexOf(' ') === -1) return false;
    if (/^(SIM-HUMAS|E-SIMHUMAS|VERIFIED QR|ID|EN|INTERNAL|FAQ|SLA|KPI|DAM|AI|PDF|CSV|PNG|GAS)$/i.test(s)) return false;
    return /[a-zA-Z]{2,}/.test(s);
  }

  function translateSync(raw) {
    if (!raw || typeof raw !== 'string') return { text: raw, done: true };
    const trimmed = raw.trim();
    if (!trimmed) return { text: raw, done: true };
    if (EXACT_MAP[trimmed]) {
      return { text: raw.replace(trimmed, EXACT_MAP[trimmed]), done: true };
    }
    if (_trCache[trimmed]) {
      return { text: raw.replace(trimmed, _trCache[trimmed]), done: true };
    }
    for (let i = 0; i < PHRASE_RULES.length; i++) {
      if (PHRASE_RULES[i][0].test(trimmed)) {
        const replaced = trimmed.replace(PHRASE_RULES[i][0], PHRASE_RULES[i][1]);
        return { text: raw.replace(trimmed, replaced), done: true };
      }
    }
    return { text: raw, done: false };
  }

  async function flushLiveTranslations() {
    if (_lang !== 'en' || !_pendingNodes.length) { _pendingNodes = []; return; }
    const batch = _pendingNodes.splice(0, 24);
    const uniqueMap = {};
    batch.forEach(function (item) {
      if (!uniqueMap[item.key]) uniqueMap[item.key] = [];
      uniqueMap[item.key].push(item);
    });
    const keys = Object.keys(uniqueMap).filter(function (k) { return !_trCache[k]; });
    if (!keys.length) {
      batch.forEach(function (item) {
        if (_lang === 'en' && _trCache[item.key] && item.node && item.node.parentElement) {
          item.node.nodeValue = item.orig.replace(item.key, _trCache[item.key]);
        }
      });
      if (_pendingNodes.length) _batchTimer = setTimeout(flushLiveTranslations, 80);
      return;
    }

    const sep = '\n|||\n';
    const joined = keys.join(sep);
    try {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=en&dt=t&q=' + encodeURIComponent(joined);
      const resp = await fetch(url);
      if (resp.ok) {
        const data = await resp.json();
        const translatedFull = Array.isArray(data && data[0])
          ? data[0].map(function (seg) { return seg && seg[0] ? seg[0] : ''; }).join('')
          : '';
        const parts = translatedFull.split(/\s*\|\|\|\s*/);
        if (parts.length === keys.length) {
          keys.forEach(function (k, idx) {
            const val = String(parts[idx] || '').trim();
            if (val) _trCache[k] = val;
          });
        } else {
          // Fallback: translate individually in parallel if separator split shifted
          await Promise.all(keys.slice(0, 10).map(async function (k) {
            try {
              const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=en&dt=t&q=' + encodeURIComponent(k));
              if (!r.ok) return;
              const d = await r.json();
              const t = Array.isArray(d && d[0]) ? d[0].map(s => s && s[0] ? s[0] : '').join('').trim() : '';
              if (t) _trCache[k] = t;
            } catch (e) {}
          }));
        }
        saveCache();
        if (_lang === 'en') {
          batch.forEach(function (item) {
            if (_trCache[item.key] && item.node && item.node.parentElement) {
              item.node.nodeValue = item.orig.replace(item.key, _trCache[item.key]);
            }
          });
        }
      }
    } catch (e) {}
    if (_pendingNodes.length && _lang === 'en') {
      _batchTimer = setTimeout(flushLiveTranslations, 120);
    }
  }

  function walkAndApply(root, lang) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('.ecard-name, .user-avatar, .lang-toggle')) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let n;
    while ((n = walker.nextNode())) {
      if (lang === 'en') {
        if (n.__simOrigId === undefined) n.__simOrigId = n.nodeValue;
        const res = translateSync(n.__simOrigId);
        if (res.text !== n.nodeValue) n.nodeValue = res.text;
        if (!res.done && looksTranslatableText(n.__simOrigId)) {
          const key = n.__simOrigId.trim();
          _pendingNodes.push({ node: n, orig: n.__simOrigId, key: key });
        }
      } else if (n.__simOrigId !== undefined && n.nodeValue !== n.__simOrigId) {
        n.nodeValue = n.__simOrigId;
      }
    }

    if (root.querySelectorAll) {
      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(function (el) {
        if (lang === 'en') {
          if (el.dataset.simOrigPh === undefined) el.dataset.simOrigPh = el.placeholder;
          const orig = el.dataset.simOrigPh;
          const mapped = PLACEHOLDER_MAP[orig] || _trCache[orig];
          if (mapped && el.placeholder !== mapped) el.placeholder = mapped;
        } else if (el.dataset.simOrigPh !== undefined && el.placeholder !== el.dataset.simOrigPh) {
          el.placeholder = el.dataset.simOrigPh;
        }
      });
    }

    if (lang === 'en' && _pendingNodes.length) {
      if (_batchTimer) clearTimeout(_batchTimer);
      _batchTimer = setTimeout(flushLiveTranslations, 50);
    }
  }

  function scheduleApply() {
    if (_lang !== 'en') return;
    if (_rafId) cancelAnimationFrame(_rafId);
    _rafId = requestAnimationFrame(function () {
      _rafId = null;
      walkAndApply(document.body, 'en');
    });
  }

  function ensureObserver() {
    if (_observer || typeof MutationObserver === 'undefined' || !document.body) return;
    _observer = new MutationObserver(function () {
      if (_lang === 'en') scheduleApply();
    });
    _observer.observe(document.body, { childList: true, subtree: true });
  }

  window.SimI18n = {
    getLang: function () { return _lang; },
    apply: function (lang, persistChoice) {
      _lang = (lang === 'id') ? 'id' : 'en';
      _pendingNodes = [];
      if (_batchTimer) { clearTimeout(_batchTimer); _batchTimer = null; }
      document.documentElement.lang = _lang;
      if (persistChoice !== false) {
        localStorage.setItem('simhumas:lang', _lang);
        localStorage.setItem('simhumas:lang_date', todayLocalKey());
      }
      ensureObserver();
      walkAndApply(document.body, _lang);
    },
    refresh: function () {
      if (_lang === 'en') walkAndApply(document.body, 'en');
    }
  };
})();
