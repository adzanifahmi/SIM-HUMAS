/**
 * ============================================================================
 * SIM-HUMAS — Site-Wide Bilingual Engine (ID <-> EN)
 * ============================================================================
 * Translates all UI text nodes, placeholders, and titles across every page,
 * sidebar, navbar, modal, E-SimHumas card, and footer when EN mode is active,
 * while preserving original Indonesian text for instant lossless switch back.
 */
(function () {
  const EXACT_MAP = {
    // Top Strip & Connection
    'Portal Resmi Layanan Media, Humas & Sarana Prasarana Kampus': 'Official Campus Media, PR & Facilities Service Portal',
    'Portal Resmi Layanan Administrasi & Sarana Prasarana Kampus': 'Official Campus Administration & Facilities Service Portal',
    'Terhubung GAS': 'Connected (GAS)',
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
    'Ajukan Layanan (3-in-1)': 'Request Service (3-in-1)',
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

    // Public Portal & Servicedesk
    'LAYANAN TERSEDIA': 'AVAILABLE SERVICES',
    'Pilih layanan yang Anda butuhkan untuk membuka formulir pengajuan.': 'Select the service you need to open the request form.',
    'Peminjaman Ruangan': 'Room Booking',
    'Peminjaman Barang': 'Equipment Loan',
    'Laporan Kerusakan': 'Damage Report',
    'Publikasi Berita': 'News Publication',
    'Dokumentasi/Kerjasama Kegiatan': 'Event Documentation & Partnership',
    'Permintaan Desain': 'Design Request',
    'Buka Formulir': 'Open Form',
    'Berita & Press Release Terbaru': 'Latest News & Press Releases',
    'Baca Berita Selengkapnya ↗': 'Read Full Article ↗',
    'Agenda & Event Kehumasan': 'PR Agenda & Events',
    'Informasi jadwal kegiatan dan agenda kehumasan kampus terkini (FYI).': 'Latest campus public relations schedule and events (FYI).',
    'Belum ada agenda atau event kehumasan terjadwal saat ini.': 'No PR agenda or events scheduled at this time.',
    'Pertanyaan Umum (FAQ)': 'Frequently Asked Questions (FAQ)',
    'Siapa saja yang dapat menggunakan portal SIM-HUMAS ini?': 'Who can use this SIM-HUMAS portal?',
    'Apa yang harus dilakukan setelah membuat akun?': 'What should I do after creating an account?',
    'Bagaimana cara mengunduh surat izin atau bukti persetujuan?': 'How do I download an approval letter or permit?',
    'Bagaimana agar pengajuan ruangan tidak ditolak karena jadwal bentrok?': 'How do I avoid room booking rejections due to schedule conflicts?',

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

    // Forms (Ajukan Layanan)
    'FORMULIR LAYANAN': 'SERVICE REQUEST FORM',
    'Ajukan Layanan Resmi SIM-HUMAS': 'Submit Official SIM-HUMAS Service Request',
    'Lengkapi rincian kebutuhan Anda dan dapatkan bukti tiket ber-QR secara instan.': 'Complete your request details and receive an instant QR ticket receipt.',
    'Jenis Layanan *': 'Service Type *',
    'Tingkat Urgensi': 'Urgency Level',
    'Rendah': 'Low',
    'Sedang': 'Medium',
    'Tinggi': 'High',
    'Darurat': 'Urgent',
    'Nama Lengkap Pemohon': 'Applicant Full Name',
    'Unit / Prodi / Organisasi *': 'Unit / Program / Organization *',
    'Judul / Perihal Permohonan *': 'Request Title / Subject *',
    'Pilih Ruangan *': 'Select Room *',
    'Estimasi Jumlah Peserta *': 'Estimated Participants *',
    'Tanggal Pemakaian *': 'Usage Date *',
    'Jam Mulai *': 'Start Time *',
    'Jam Selesai *': 'End Time *',
    'Upload Surat Peminjaman (PDF / Gambar / Doc)': 'Upload Loan Request Letter (PDF / Image / Doc)',
    'Susunan Acara Singkat *': 'Brief Event Rundown *',
    'Kategori Fasilitas Rusak *': 'Damaged Facility Category *',
    'Lokasi / Gedung / Ruang *': 'Location / Building / Room *',
    'Kirim Pengajuan Layanan': 'Submit Service Request',
    'Ubah Identitas': 'Edit Identity',

    // Verification Page
    'Verifikasi Dokumen Resmi': 'Official Document Verification',
    'DOKUMEN ASLI & TERVERIFIKASI': 'AUTHENTIC & VERIFIED DOCUMENT',
    'Bukti Persetujuan Layanan Resmi': 'Official Service Approval Letter',
    'KARTU IDENTITAS ASLI & TERVERIFIKASI': 'AUTHENTIC & VERIFIED ID CARD',
    'Kartu Identitas Staf Resmi': 'Official Staff Identity Card',
    'TIDAK TERVERIFIKASI': 'UNVERIFIED',
    'Dokumen / Kartu Tidak Ditemukan': 'Document / Card Not Found',
    'VALIDASI DOKUMEN & IDENTITAS': 'DOCUMENT & IDENTITY VALIDATION',
    'Verifikasi QR SIM-HUMAS': 'SIM-HUMAS QR Verification',
    'Verifikasi': 'Verify',
    'Cek': 'Check',

    // Media Center & Humas Center
    'RINGKASAN MEDIA CENTER': 'MEDIA CENTER OVERVIEW',
    'Buka Kalender': 'Open Calendar',
    'Tambah Idea': 'Add Idea',
    'Tulis Konten': 'Create Content',
    'Buat Baru': 'Create New',
    'Konten bulan ini': 'Content this month',
    'semua status • klik lihat': 'all statuses • click to view',
    'belum dimulai • klik lihat': 'not started • click to view',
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
    'MANAJEMEN KAMPANYE': 'CAMPAIGN MANAGEMENT',
    'Unduh Daftar': 'Download List',
    'Tambah Campaign': 'Add Campaign',
    'Semua status': 'All statuses',
    'Semua platform': 'All platforms',
    'Galeri': 'Gallery',
    'Daftar': 'List',
    'Periode': 'Period',
    'Penanggung jawab': 'Person in charge',
    'Konten dibuat': 'Content created',
    'Progress tayang': 'Publish progress',
    'Lihat performa': 'View performance',
    'Belum ada campaign.': 'No campaigns yet.',
    'KHUSUS TIM HUMAS & KEPALA UNIT': 'PR TEAM & UNIT HEAD ONLY',
    'Humas Center Dashboard': 'PR Center Dashboard',
    'Buat Press Release': 'Create Press Release',
    'Jadwalkan Konferensi Pers': 'Schedule Press Conference',
    'Monitoring Pemberitaan': 'News Monitoring',
    'Press Release Terbit': 'Published Press Releases',
    'Permintaan Publikasi': 'Publication Requests',
    'Dokumentasi & Mitra': 'Documentation & Partners',
    'TREN EKSPOSUR & SENTIMEN MEDIA': 'MEDIA EXPOSURE & SENTIMENT TREND',
    'INDEKS RESPONS HUMAS': 'PR RESPONSE INDEX',
    'Belum Ada Data': 'No Data Yet',
    'Status Portal Humas': 'PR Portal Status',
    'Berita & Press Release': 'News & Press Releases',
    'Database Kontak Media & Mitra': 'Media & Partner Contacts',
    'Daftar Kontak Media, Jurnalis & Mitra': 'Media, Journalist & Partner Directory',
    'Tambah Database': 'Add Contact',
    'Tambah Agenda': 'Add Event',
    'Belum ada data kontak media & mitra.': 'No media & partner contacts yet.',
    'Belum ada agenda atau event kehumasan.': 'No PR agenda or events yet.',
    'NAMA': 'NAME',
    'INSTANSI': 'ORGANIZATION',
    'KATEGORI': 'CATEGORY',
    'JABATAN': 'POSITION',
    'KONTAK': 'CONTACT',
    'AKSI': 'ACTIONS',

    // Reports & Common Buttons
    'LAPORAN OPERASIONAL & ARSIP': 'OPERATIONAL REPORTS & ARCHIVE',
    'Ringkasan Layanan & Fasilitas': 'Services & Facilities Summary',
    'Ekspor Excel': 'Export Excel',
    'Ekspor PDF': 'Export PDF',
    'Surat Masuk (Unik)': 'Incoming Requests (Unique)',
    'Surat Keluar': 'Outgoing Letters',
    'Tindak Lanjut Tertunda': 'Pending Follow-ups',
    'Reservasi Fasilitas': 'Facility Reservations',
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
    'Layanan Administrasi & Sarana Prasarana Terpadu': 'Integrated Administration & Campus Facilities Services'
  };

  const PHRASE_RULES = [
    [/^Workspace Internal:\s*/i, 'Internal Workspace: '],
    [/^Selamat pagi,/i, 'Good morning,'],
    [/^Selamat siang,/i, 'Good afternoon,'],
    [/^Selamat sore,/i, 'Good afternoon,'],
    [/^Selamat malam,/i, 'Good evening,'],
    [/^Tersimpan:\s*/i, 'Saved: '],
    [/^(\d+)\s+konten$/i, '$1 posts'],
    [/^(\d+)\s+campaign$/i, '$1 campaigns'],
    [/^Aktif\s*•\s*/i, 'Active • '],
    [/^© 2026 SIM-HUMAS\. Hak Cipta Dilindungi Undang-Undang\.$/i, '© 2026 SIM-HUMAS. All Rights Reserved.'],
    [/^Diurutkan dari berita terbaru\./i, 'Sorted from latest news.'],
    [/^Terverifikasi resmi oleh\s*/i, 'Officially verified by '],
    [/^Nomor Registrasi:/i, 'Registration No.:'],
    [/^Pemohon:/i, 'Applicant:'],
    [/^Jenis Layanan:/i, 'Service Type:'],
    [/^Perihal:/i, 'Subject:'],
    [/^Lokasi \/ Jadwal:/i, 'Location / Schedule:'],
    [/^Tanda Tangan Digital:/i, 'Digital Signature:'],
    [/^Status Terdaftar:/i, 'Registered Status:'],
    [/^Keamanan:/i, 'Security:'],
    [/^Unit:\s*/i, 'Unit: ']
  ];

  const PLACEHOLDER_MAP = {
    'Cari nama campaign, brand, klien...': 'Search campaign name, brand, client...',
    'Filter laporan...': 'Filter reports...',
    'Contoh: 081234567890': 'e.g. 081234567890',
    'Contoh: 2077011628': 'e.g. 2077011628',
    'Contoh: 80': 'e.g. 80',
    'Contoh: Kota Malang, Jawa Timur': 'e.g. Malang City, East Java',
    'Contoh: Staf Humas / Ketua UKM': 'e.g. PR Staff / Club Chair',
    'Contoh: Gedung B Ruang 204': 'e.g. Building B Room 204',
    'Contoh: SH-2026-0001': 'e.g. SH-2026-0001'
  };

  let _lang = localStorage.getItem('simhumas:lang') || 'id';
  let _observer = null;
  let _rafId = null;

  function translateText(raw) {
    if (!raw || typeof raw !== 'string') return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    if (EXACT_MAP[trimmed]) {
      return raw.replace(trimmed, EXACT_MAP[trimmed]);
    }
    for (let i = 0; i < PHRASE_RULES.length; i++) {
      if (PHRASE_RULES[i][0].test(trimmed)) {
        const replaced = trimmed.replace(PHRASE_RULES[i][0], PHRASE_RULES[i][1]);
        return raw.replace(trimmed, replaced);
      }
    }
    return raw;
  }

  function walkAndApply(root, lang) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let n;
    while ((n = walker.nextNode())) {
      if (lang === 'en') {
        if (n.__simOrigId === undefined) n.__simOrigId = n.nodeValue;
        const tr = translateText(n.__simOrigId);
        if (tr !== n.nodeValue) n.nodeValue = tr;
      } else if (n.__simOrigId !== undefined && n.nodeValue !== n.__simOrigId) {
        n.nodeValue = n.__simOrigId;
      }
    }

    if (root.querySelectorAll) {
      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(function (el) {
        if (lang === 'en') {
          if (el.dataset.simOrigPh === undefined) el.dataset.simOrigPh = el.placeholder;
          const mapped = PLACEHOLDER_MAP[el.dataset.simOrigPh];
          if (mapped && el.placeholder !== mapped) el.placeholder = mapped;
        } else if (el.dataset.simOrigPh !== undefined && el.placeholder !== el.dataset.simOrigPh) {
          el.placeholder = el.dataset.simOrigPh;
        }
      });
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
    apply: function (lang) {
      _lang = (lang === 'en') ? 'en' : 'id';
      document.documentElement.lang = _lang;
      localStorage.setItem('simhumas:lang', _lang);
      ensureObserver();
      walkAndApply(document.body, _lang);
    },
    refresh: function () {
      if (_lang === 'en') walkAndApply(document.body, 'en');
    }
  };
})();
