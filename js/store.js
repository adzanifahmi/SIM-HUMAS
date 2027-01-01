/**
 * ============================================================================
 * SIM-HUMAS v2.0 — Store, SWR Cache, Matriks Portal 3-in-1 & Backoffice
 * ============================================================================
 * memisahkan 2 dunia secara mutlak:
 * 1. Portal Publik 3-in-1 (Mahasiswa, Dosen & Tendik, Pihak Eksternal/Tamu)
 *    -> Hanya 4 menu: Servicedesk, Ajukan Layanan, Pelacakan Tiket, Jadwal & Booking.
 * 2. Dashboard Internal (Kepala Unit, Super Admin, Staf Bidang, Teknisi, Pimpinan)
 *    -> Workspace bersidebar kiri dengan filter 3 pintu pemohon & indikator SLA.
 */
(function () {
  const NS = 'simhumas:v22:';
  const GAS_URL = (window.SIMHUMAS_CONFIG && window.SIMHUMAS_CONFIG.GAS_URL || '').trim();
  const IS_LIVE_GAS = /^https:\/\/.+/i.test(GAS_URL);

  const ROLES_LIST = [
    'Kepala Unit',
    'Pimpinan',
    'Koordinator Media',
    'Staf Media',
    'Staf Sarpras',
    'Driver',
    'Petugas Kebersihan',
    'Dosen & Tendik',
    'Mahasiswa',
    'Eksternal'
  ];

  const INTERNAL_ROLES = [
    'Super Admin',
    'Kepala Unit',
    'Pimpinan',
    'Pimpinan Kampus',
    'Koordinator Media',
    'Staf Media',
    'Staf Sarpras'
  ];

  const ADMIN_SHELL_ROUTES = [
    'admin-dashboard', 'dasbor', 'tiket',
    'media', 'media-kalender', 'media-toolkit', 'ai-assistant', 'media-campaign', 'media-ideas', 'dam', 'analytics', 'humas',
    'inventaris', 'kelola-fasilitas', 'booking', 'maintenance', 'procurement', 'kebersihan',
    'manajemen', 'arsip', 'laporan', 'admin', 'verifikasi'
  ];

  // Rute yang diizinkan: publik/mahasiswa/dosen HANYA 4 halaman layanan + login!
  const PUBLIC_FOUR_ROUTES = ['servicedesk', 'ajukan', 'lacak-tiket', 'masukan', 'booking', 'login', 'beranda', 'pengajuan-saya', 'profil', 'verifikasi', 'kir', 'nota-ac'];

  const MEDIA_ONLY_ROUTES = ['media', 'media-kalender', 'media-toolkit', 'ai-assistant', 'media-campaign', 'media-ideas', 'dam', 'analytics', 'humas'];

  const ROLE_ACCESS = {
    'Eksternal':         PUBLIC_FOUR_ROUTES,
    'Tamu':              PUBLIC_FOUR_ROUTES,
    'Mahasiswa':         PUBLIC_FOUR_ROUTES,
    'Dosen & Tendik':    PUBLIC_FOUR_ROUTES,
    'Super Admin':       ['*'],
    'Kepala Unit':       ['*'],
    'Pimpinan':          ['*'],
    'Pimpinan Kampus':   ['*'],
    'Koordinator Media': PUBLIC_FOUR_ROUTES.concat(MEDIA_ONLY_ROUTES, ['dasbor', 'tiket', 'surat-tugas']),
    'Staf Media':        PUBLIC_FOUR_ROUTES.concat(MEDIA_ONLY_ROUTES, ['tiket']),
    'Staf Sarpras':      PUBLIC_FOUR_ROUTES.concat(['inventaris', 'kelola-fasilitas', 'maintenance', 'procurement', 'kebersihan', 'tiket', 'verifikasi']),
    'Driver':            ['booking', 'profil', 'login'],
    'Petugas Kebersihan':['kebersihan', 'profil', 'login']
  };

  // Katalog layanan: SATU daftar yang sama untuk semua pemohon.
  // Status pemohon (Mahasiswa / Dosen & Tendik / Eksternal) dikenali dari profil akun, bukan dari pilihan menu.
  const SERVICES_ALL = [
    'Peminjaman Ruangan',
    'Peminjaman Barang',
    'Pengajuan Barang',
    'Laporan Kerusakan',
    'Publikasi Berita',
    'Dokumentasi/Kerjasama Kegiatan'
  ];
  const APPLICANT_STATUSES = ['Mahasiswa', 'Dosen & Tendik', 'Eksternal'];
  const SERVICES_BY_APPLICANT = {
    'Mahasiswa': SERVICES_ALL,
    'Dosen & Tendik': SERVICES_ALL,
    'Eksternal': SERVICES_ALL
  };

  // Katalog modul internal untuk Sidebar Kepala Unit, Staf, & Admin
  const MODULE_CATALOG = [
    { route: 'admin-dashboard', group: 'Pusat Pantau', ico: 'grid', bg: 'bg-navy-soft', title: 'Dashboard Pantau 3-in-1', sub: 'Ringkasan tiket Mahasiswa, Dosen & Eksternal' },
    { route: 'dasbor', group: 'Pusat Pantau', ico: 'shield-check', bg: 'bg-gold-soft', title: 'Keputusan Kepala Unit', sub: 'Persetujuan & resolusi konflik jadwal', badgeFn: s => s.tiket.filter(t => ['Menunggu', 'Ditinjau', 'Diproses', 'Revisi'].includes(t.status)).length },
    { route: 'tiket', group: 'Pusat Pantau', ico: 'ticket', bg: 'bg-blue-soft', title: 'Semua Tiket Masuk', sub: 'Triage 3 pintu, SLA & penugasan PIC', badgeFn: s => s.tiket.filter(t => ['Menunggu', 'Ditinjau', 'Diproses', 'Revisi'].includes(t.status)).length },
    { route: 'verifikasi', group: 'Pusat Pantau', ico: 'qr', bg: 'bg-teal-soft', title: 'Verifikasi Kartu (Scan QR)', sub: 'Validasi E-SimHumas Card pemohon' },
    { route: 'lacak-tiket', group: 'Pusat Pantau', ico: 'ticket', bg: 'bg-blue-soft', title: 'Pelacakan Tiket', sub: 'Pantau status tiket pengajuan saya' },

    { route: 'media', group: 'Media & Humas', ico: 'grid', bg: 'bg-blue-soft', title: 'Dashboard Media', sub: 'Ringkasan, prioritas kerja & performa' },
    { route: 'media-kalender', group: 'Media & Humas', ico: 'calendar-check', bg: 'bg-navy-soft', title: 'Kalender Konten', sub: 'Planner drag & drop, daftar & export', badgeFn: s => (s.mediaData && s.mediaData.contents ? s.mediaData.contents.filter(c => c.status === 'revision' || c.status === 'content_done').length : 0) },
    { route: 'media-toolkit', group: 'Media & Humas', ico: 'palette', bg: 'bg-gold-soft', title: 'Content Toolkit', sub: 'Brand voice, rencana bulanan & AI' },
    { route: 'ai-assistant', group: 'Media & Humas', ico: 'sparkles', bg: 'bg-navy-soft', title: 'AI Asisten', sub: 'Room chat asisten konten & ide media' },
    { route: 'media-campaign', group: 'Media & Humas', ico: 'flag', bg: 'bg-green-soft', title: 'Campaign', sub: 'Kelola campaign, budget & target' },
    { route: 'media-ideas', group: 'Media & Humas', ico: 'sparkles', bg: 'bg-rose-soft', title: 'Bank Ideas', sub: 'Ide konten, acak ide & konversi' },
    { route: 'dam', group: 'Media & Humas', ico: 'images', bg: 'bg-teal-soft', title: 'Resources & DAM', sub: 'Notes, prompt, template & aset digital' },
    { route: 'analytics', group: 'Media & Humas', ico: 'trending-up', bg: 'bg-gold-soft', title: 'Media Analytics', sub: 'Metrik ER, tren, top 5 & laporan PDF' },
    { route: 'humas', group: 'Media & Humas', ico: 'megaphone', bg: 'bg-teal-soft', title: 'Humas Center', sub: 'Press release, mitra & relasi media', badgeFn: s => s.berita.filter(b => b.status !== 'Terbit').length },
    { route: 'surat-tugas', group: 'Media & Humas', ico: 'file-text', bg: 'bg-gold-soft', title: 'Layanan Surat (ST & Undangan)', sub: 'Terbitkan Surat Tugas & Undangan Rapat ber-QR' },

    { route: 'inventaris', group: 'Sarana & Prasarana', ico: 'box', bg: 'bg-green-soft', title: 'Inventaris & QR Aset', sub: '250+ aset, kondisi & cetak label QR' },
    { route: 'booking', group: 'Sarana & Prasarana', ico: 'calendar-check', bg: 'bg-blue-soft', title: 'Kalender Jadwal Ruangan', sub: 'Kalender bulanan pemakaian ruangan' },
    { route: 'kelola-fasilitas', group: 'Sarana & Prasarana', ico: 'building', bg: 'bg-navy-soft', title: 'Kelola Fasilitas & Stok', sub: 'Blokir pemeliharaan & stok unit AV' },
    { route: 'maintenance', group: 'Sarana & Prasarana', ico: 'wrench', bg: 'bg-rose-soft', title: 'Papan Pemeliharaan', sub: 'Kanban perbaikan & penugasan teknisi', badgeFn: s => s.perbaikan.filter(p => p.status !== 'Selesai').length },
    { route: 'procurement', group: 'Sarana & Prasarana', ico: 'shopping-cart', bg: 'bg-gold-soft', title: 'Procurement Barang', sub: 'Alur 6 tahap & komparasi vendor', badgeFn: s => (s.pengadaan || []).filter(p => p.status !== 'Selesai' && p.status !== 'Disetujui' && p.status !== 'Ditolak' && String(p.tahap || '').indexOf('06') !== 0).length },
    { route: 'kebersihan', group: 'Sarana & Prasarana', ico: 'sparkles', bg: 'bg-teal-soft', title: 'Kebersihan Kampus', sub: 'Kontrol 3 sesi, tugas berkala & audit' },

    { route: 'manajemen', group: 'Manajerial & Sistem', ico: 'check-square', bg: 'bg-green-soft', title: 'Tugas, Anggaran & KPI', sub: 'Distribusi tugas staf & serapan RKA' },
    { route: 'arsip', group: 'Manajerial & Sistem', ico: 'folder-archive', bg: 'bg-teal-soft', title: 'E-Arsip & Surat Keluar', sub: 'Distribusi surat & hash konfirmasi' },
    { route: 'laporan', group: 'Manajerial & Sistem', ico: 'bar-chart', bg: 'bg-blue-soft', title: 'Laporan & Ekspor', sub: 'Rekap statistik, CSV/Excel & PDF' },
    { route: 'admin', group: 'Manajerial & Sistem', ico: 'settings', bg: 'bg-gold-soft', title: 'Pengaturan Super Admin', sub: 'Pengguna, Script Properties & Migrasi' }
  ];

  function defaultSeed() {
    return {
      settings: {
        NAMA_KAMPUS: 'Institut Agama Islam KH. Ahmad Hasyim Muzadi',
        NAMA_UNIT: 'Unit Media, Humas & Sarana Prasarana',
        JAM_LAYANAN: 'Senin - Sabtu, 08.00 - 14.00 WIB',
        EMAIL_DUKUNGAN: 'simhumas@kampus.ac.id',
        WA_DUKUNGAN: '0812-3456-7890',
        NOTIF_EMAIL_AKTIF: 'true',
        NOTIF_WA_AKTIF: 'false',
        LAYANAN_DESAIN_AKTIF: 'true'
      },
      tiket: [
        {
          no_tiket: 'SH-2026-0128', no_agenda: 'AG-0128', jenis_layanan: 'Peminjaman Ruangan',
          kategori: 'Sarpras', kategori_pemohon: 'Mahasiswa',
          pemohon: 'Raka Pratama', email_pemohon: 'raka.mhs@student.kampus.ac.id', hp_pemohon: '081200008845',
          unit: '[Mahasiswa] BEM Fakultas Teknik', judul: 'Seminar Karier Mahasiswa',
          deskripsi: 'Permohonan penggunaan Ruang Sidang B-101 beserta 2 mikrofon nirkabel untuk Seminar Karier Mahasiswa. (WA: 081200008845)',
          lokasi: 'Ruang Sidang B-101 • Besok, 08:00 - 12:00 WIB', urgensi: 'Tinggi',
          target_selesai: 'Hari ini, 16:00 WIB', pic: 'Rina Kusuma (Staf Sarpras)',
          status: 'Menunggu',
          perlu_konfirmasi_user: 'Unit Sarana Prasarana menunggu konfirmasi kesediaan menggunakan 1 mikrofon nirkabel sebelum surat izin ruang diterbitkan.',
          konflik_info: 'Hanya 1 dari 2 mikrofon tersedia pada rentang waktu yang diminta karena unit kedua sedang pemeliharaan rutin.',
          catatan_keputusan: '', created_at: '2026-12-05T04:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0136', no_agenda: 'AG-0136', jenis_layanan: 'Layanan Lainnya',
          kategori: 'Humas', kategori_pemohon: 'Eksternal',
          pemohon: 'Drs. Hendarto, M.Pd.', email_pemohon: 'humas@sman1kota.sch.id', hp_pemohon: '081299887766',
          unit: '[Eksternal] SMA Negeri 1 Kota', judul: 'Kunjungan Edukasi & Pengenalan Kampus (120 Siswa)',
          deskripsi: 'Permohonan audiensi dan kunjungan kampus bagi 120 siswa kelas XII beserta 8 guru pendamping. (WA: 081299887766)',
          lokasi: 'Aula Utama • 15 Des 2026', urgensi: 'Urgent',
          target_selesai: 'Hari ini, 15:00 WIB', pic: 'Ahmad Fauzi (Staf Humas)',
          status: 'Menunggu', konflik_info: '', catatan_keputusan: '', created_at: '2026-12-05T02:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0121', no_agenda: 'AG-0121', jenis_layanan: 'Permintaan Desain',
          kategori: 'Media', kategori_pemohon: 'Dosen & Tendik',
          pemohon: 'Budi Santoso, S.Kom', email_pemohon: 'budi.dosen@kampus.ac.id', hp_pemohon: '081200000007',
          unit: '[Dosen & Tendik] Fakultas Teknik', judul: 'Poster & Banner Kuliah Umum AI Nasional',
          deskripsi: 'Desain poster feed Instagram, backdrop panggung 4x2m, dan template sertifikat narasumber.',
          lokasi: 'Studio Media', urgensi: 'Sedang',
          target_selesai: '2026-12-09', pic: 'Rina Setiawati (Staf Media)',
          status: 'Diproses', konflik_info: '', catatan_keputusan: 'Brief disetujui, sedang proses layout.', created_at: '2026-12-06T08:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0139', no_agenda: 'AG-0139', jenis_layanan: 'Dokumentasi/Kerjasama Kegiatan',
          kategori: 'Humas', kategori_pemohon: 'Eksternal',
          pemohon: 'Ir. Bambang Wibowo', email_pemohon: 'bambang@energinusantara.co.id', hp_pemohon: '081190234411',
          unit: '[Eksternal] PT Energi Nusantara', judul: 'Penjajakan MoU Beasiswa & Magang Industri',
          deskripsi: 'Permohonan jadwal pertemuan pimpinan terkait program CSR beasiswa riset energi bersih. (WA: 081190234411)',
          lokasi: 'Ruang Rapat Senat', urgensi: 'Tinggi',
          target_selesai: '2026-12-08', pic: 'Ahmad Fauzi (Staf Humas)',
          status: 'Disetujui', konflik_info: '', catatan_keputusan: 'Disetujui Kepala Unit. Jadwal audiensi ditetapkan di Ruang Rapat Senat pukul 10.00 WIB.', created_at: '2026-12-04T06:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0105', no_agenda: 'AG-0105', jenis_layanan: 'Layanan Lainnya',
          kategori: 'Humas', kategori_pemohon: 'Mahasiswa',
          pemohon: 'Raka Pratama', email_pemohon: 'raka.mhs@student.kampus.ac.id', hp_pemohon: '081200008845',
          unit: '[Mahasiswa] BEM Fakultas Teknik', judul: 'Surat Izin Kegiatan Pekan Inovasi Mahasiswa',
          deskripsi: 'Surat rekomendasi & izin penyelenggaraan pameran karya inovasi mahasiswa.',
          lokasi: 'Aula Utama', urgensi: 'Sedang',
          target_selesai: '2026-12-02', pic: 'Siti Aminah (Admin Surat)',
          status: 'Disetujui', konflik_info: '', catatan_keputusan: 'Surat resmi telah diterbitkan (No: 042/UN.12/KM/2026). Silakan unduh bukti persetujuan ber-QR.', created_at: '2026-12-01T03:00:00Z'
        }
      ],
      fasilitas: [],
      booking: [
        { id: 'BKG-001', no_agenda: 'AG-0101', fasilitas: 'Aula Utama', peralatan: 'Sound System', hari: 'Senin', tanggal: '2026-12-07', slot_jam: '08:00 - 10:00', pemohon: 'Fakultas Teknik', unit: 'Fakultas Teknik', keperluan: 'Kuliah Umum Fakultas Teknik', status: 'Disetujui' },
        { id: 'BKG-002', no_agenda: 'AG-0104', fasilitas: 'Aula Utama', peralatan: 'Mikrofon Nirkabel', hari: 'Rabu', tanggal: '2026-12-09', slot_jam: '08:00 - 10:00', pemohon: 'Rektorat', unit: 'Rektorat', keperluan: 'Kegiatan Internal Pimpinan', status: 'Kegiatan Internal' },
        { id: 'BKG-003', no_agenda: 'AG-0128', fasilitas: 'Aula Utama', peralatan: 'Mikrofon Nirkabel', hari: 'Jumat', tanggal: '2026-12-11', slot_jam: '08:00 - 10:00', pemohon: 'Raka Pratama', unit: 'BEM Fakultas Teknik', keperluan: 'Seminar Karier', status: 'Menunggu' },
        { id: 'BKG-004', no_agenda: 'AG-0108', fasilitas: 'Aula Utama', peralatan: '-', hari: 'Kamis', tanggal: '2026-12-10', slot_jam: '10:30 - 12:30', pemohon: 'Tim Sarpras', unit: 'Sarpras', keperluan: 'Sterilisasi & Cek Audio', status: 'Pemeliharaan' },
        { id: 'BKG-005', no_agenda: 'AG-0112', fasilitas: 'Aula Utama', peralatan: 'Proyektor', hari: 'Rabu', tanggal: '2026-12-09', slot_jam: '10:30 - 12:30', pemohon: 'UKM Expo', unit: 'Kemahasiswaan', keperluan: 'Expo Inovasi Mahasiswa', status: 'Disetujui' },
        { id: 'BKG-006', no_agenda: 'AG-0119', fasilitas: 'Aula Utama', peralatan: 'Sound System', hari: 'Selasa', tanggal: '2026-12-08', slot_jam: '13:30 - 15:30', pemohon: 'Fakultas Ekonomi', unit: 'Fakultas Ekonomi', keperluan: 'Simposium Ekonomi Digital', status: 'Disetujui' },
        { id: 'BKG-007', no_agenda: 'AG-0122', fasilitas: 'Ruang Sidang B-101', peralatan: 'Mikrofon Nirkabel', hari: 'Senin', tanggal: '2026-12-07', slot_jam: '08:00 - 10:00', pemohon: 'Raka Pratama', unit: 'BEM Fakultas Teknik', keperluan: 'Seminar Karier (BEM)', status: 'Menunggu' }
      ],
      konten: [
        { id: 'KNT-001', judul: 'Highlight Wisuda Periode II 2026', jenis: 'Instagram Reels', kanal: 'Instagram', hari: 14, tgl_publikasi: '14 Des 2026', jam_publikasi: '14:00 WIB', pic: 'Rina Setiawati', status_alur: 'Siap Publikasi', brief: 'Video recap 60 detik momen prosesi wisuda.', caption: 'Selamat kepada seluruh wisudawan dan wisudawati Periode II!', hashtag: '#Wisuda2026 #KampusUnggul #SIMHUMAS', reach: 342800, engagement: 31420 },
        { id: 'KNT-002', judul: 'Tips Lolos Beasiswa Unggulan', jenis: 'TikTok Short', kanal: 'TikTok', hari: 13, tgl_publikasi: '13 Des 2026', jam_publikasi: '16:30 WIB', pic: 'Dimas Aditya', status_alur: 'Siap Publikasi', brief: 'Video edukasi syarat beasiswa pascasarjana.', caption: 'Cek 5 berkas wajib dan tips wawancara langsung dari penerima beasiswa!', hashtag: '#BeasiswaUnggulan #SIMHUMAS', reach: 218500, engagement: 17910 },
        { id: 'KNT-003', judul: 'Rilis Berita Inovasi Energi Surya', jenis: 'Artikel Portal', kanal: 'Website', hari: 14, tgl_publikasi: '14 Des 2026', jam_publikasi: '19:00 WIB', pic: 'Bagus Pratama', status_alur: 'Menunggu Persetujuan', brief: 'Liputan tim riset Fakultas Teknik.', caption: 'Tim peneliti Fakultas Teknik meluncurkan purwarupa panel surya efisiensi tinggi.', hashtag: '#RisetKampus #EnergiHijau', reach: 94200, engagement: 4850 }
      ],
      berita: [
        { id: 'BRT-001', judul: 'Inovasi Panel Surya Kampus Raih Penghargaan Riset Nasional', kategori: 'Press Release', ringkasan: 'Tim peneliti Fakultas Teknik meluncurkan purwarupa panel surya efisiensi tinggi untuk gedung perkuliahan ramah lingkungan.', penulis: 'Ahmad Fauzi', unit: 'Humas', media_mengutip: 14, status: 'Terbit', tgl_terbit: '12 Des 2026' },
        { id: 'BRT-002', judul: 'Penandatanganan MoU Pertukaran Mahasiswa dengan 5 Universitas Asia', kategori: 'Kerja Sama', ringkasan: 'Program mobilitas akademik semester ganjil membuka kuota 120 mahasiswa lintas fakultas.', penulis: 'Siti Aminah', unit: 'Humas', media_mengutip: 8, status: 'Terbit', tgl_terbit: '14 Des 2026' },
        { id: 'BRT-003', judul: 'Pembukaan Pendaftaran Beasiswa Unggulan Pascasarjana Gelombang II', kategori: 'Pengumuman', ringkasan: 'Menunggu verifikasi data kuota dari Biro Akademik sebelum didistribusikan ke media.', penulis: 'Biro Akademik', unit: 'Biro Akademik', media_mengutip: 0, status: 'Menunggu', tgl_terbit: '15 Des 2026' }
      ],
      kontak: [
        { id: 'KTK-01', nama: 'Hendra Kusuma', instansi: 'Kompas Edukasi', kategori: 'Media', jabatan: 'Redaktur Pendidikan', hp: '0812-8801-2233', email: 'hendra@kompas.example.com' },
        { id: 'KTK-02', nama: 'Ir. Bambang Wibowo', instansi: 'PT Energi Nusantara', kategori: 'Mitra', jabatan: 'VP CSR & Kemitraan', hp: '0811-9023-4411', email: 'bambang@energi.example.com' }
      ],
      masukan: [],
      inventaris: [
        { kode_aset: 'INV-2026-001', nama: 'Laptop Dell Latitude 5440', kategori: 'Elektronik & IT', lokasi: 'Gedung Rektorat Lt. 2', tahun: 2025, harga: 18500000, kondisi: 'Baik', penanggung_jawab: 'Budi Santoso, S.Kom', qr_aktif: true },
        { kode_aset: 'INV-2026-002', nama: 'Proyektor Laser Epson EB-L630U', kategori: 'Audio Visual', lokasi: 'Aula Utama Kampus', tahun: 2024, harga: 32000000, kondisi: 'Baik', penanggung_jawab: 'Rina Kusuma, M.M.', qr_aktif: true },
        { kode_aset: 'INV-2026-003', nama: 'Kamera Mirrorless Sony A7 IV', kategori: 'Audio Visual', lokasi: 'Studio Humas & Media', tahun: 2023, harga: 36500000, kondisi: 'Rusak Ringan', penanggung_jawab: 'Dimas Pratama', qr_aktif: true },
        { kode_aset: 'INV-2026-004', nama: 'AC Split Daikin Inverter 2 PK', kategori: 'Pendingin Ruangan', lokasi: 'Lab Komputer Terpadu', tahun: 2022, harga: 9200000, kondisi: 'Rusak Ringan', penanggung_jawab: 'Hendra Wijaya', qr_aktif: true },
        { kode_aset: 'INV-2026-005', nama: 'Kursi Kerja Ergonomis Stramm', kategori: 'Furnitur Kantor', lokasi: 'Gedung Kuliah Bersama', tahun: 2020, harga: 2750000, kondisi: 'Rusak Berat', penanggung_jawab: 'Siti Aminah, S.E.', qr_aktif: true },
        { kode_aset: 'INV-2026-006', nama: 'PC All-in-One HP ProOne 440', kategori: 'Elektronik & IT', lokasi: 'Lab Komputer Terpadu', tahun: 2025, harga: 14800000, kondisi: 'Baik', penanggung_jawab: 'Budi Santoso, S.Kom', qr_aktif: true }
      ],
      perbaikan: [
        { id: 'MNT-204', no_tiket: 'SH-2026-0140', judul: 'AC Ruang 203 Tidak Dingin', lokasi: 'Gedung A', kategori: 'AC', urgensi: 'Urgent', teknisi: '', status: 'Laporan Masuk', estimasi_biaya: 450000, estimasi_selesai: 'Hari ini' },
        { id: 'MNT-205', no_tiket: 'SH-2026-0141', judul: 'Proyektor Tidak Menyala', lokasi: 'Ruang 105', kategori: 'Proyektor', urgensi: 'Sedang', teknisi: '', status: 'Laporan Masuk', estimasi_biaya: 250000, estimasi_selesai: 'Besok' },
        { id: 'MNT-198', no_tiket: 'SH-2026-0132', judul: 'Perbaikan Jaringan WiFi', lokasi: 'Perpustakaan', kategori: 'Jaringan', urgensi: 'Tinggi', teknisi: 'Andi Saputra', status: 'Dalam Pengerjaan', estimasi_biaya: 300000, estimasi_selesai: 'Hari ini' },
        { id: 'MNT-192', no_tiket: 'SH-2026-0118', judul: 'Perbaikan Keran Air', lokasi: 'Toilet Lantai 2', kategori: 'Sanitasi', urgensi: 'Rendah', teknisi: 'Andi Saputra', status: 'Selesai', estimasi_biaya: 120000, verifikasi_oleh: 'Kepala Unit Sarpras' }
      ],
      dam: [
        { id: 'DAM-01', kode: 'AST-F01', judul: 'Dokumentasi Prosesi Wisuda Sarjana Periode I', kategori: 'Bank Foto Kegiatan', kegiatan: 'Wisuda & Pengukuhan', tahun: 2026, format: 'JPG / RAW', ukuran: '42.8 MB', jumlah_item: '24 Foto Resolusi Tinggi', warna: '#0B2945' },
        { id: 'DAM-02', kode: 'AST-V02', judul: 'Aftermovie Dies Natalis Kampus ke-42 (4K)', kategori: 'Bank Video', kegiatan: 'Dies Natalis', tahun: 2026, format: 'MP4 (4K)', ukuran: '318.5 MB', jumlah_item: 'Durasi 03:45', warna: '#087E85' },
        { id: 'DAM-03', kode: 'AST-L03', judul: 'Paket Logo Resmi Kampus & Varian Monokrom', kategori: 'Logo Resmi Kampus', kegiatan: 'Identitas Institusi', tahun: 2025, format: 'SVG / EPS', ukuran: '14.2 MB', jumlah_item: 'Vektor & Transparan', warna: '#1E3A5F' },
        { id: 'DAM-04', kode: 'AST-T04', judul: 'Template Presentasi & Sertifikat Seminar Nasional', kategori: 'Template Desain', kegiatan: 'Seminar Nasional', tahun: 2026, format: 'PPTX / FIG', ukuran: '26.0 MB', jumlah_item: '18 Slide Master', warna: '#2E7D5B' }
      ],
      arsip: [
        { no_agenda: 'AG-0128', no_surat: '042/UN.12/KM/2026', jenis_surat: 'Balasan Tertaut', tiket_terkait: 'SH-2026-0128', perihal: 'Persetujuan Peminjaman Auditorium Utama untuk Seminar Nasional AI', organisasi: 'BEM Fakultas Teknik', penerima: 'Ketua BEM Fakultas Teknik (Raka Pratama)', kanal: 'Portal', status: 'Diterima', konfirmasi_hash: '#8F2A9C', tgl_terbit: '14 Des 2026, 10:24 WIB', tgl_konfirmasi: '14 Des 2026, 10:26 WIB' },
        { no_agenda: 'AG-0127', no_surat: '041/UN.12/PR/2026', jenis_surat: 'Surat Mandiri', tiket_terkait: '', perihal: 'Pemberitahuan Jadwal Pemeliharaan Jaringan Listrik Gedung A & B', organisasi: 'Seluruh Unit & Fakultas', penerima: 'Kepala Bagian Umum & Tata Usaha', kanal: 'Email', status: 'Diterima', konfirmasi_hash: '#3C71E0', tgl_terbit: '13 Des 2026, 15:10 WIB', tgl_konfirmasi: '13 Des 2026, 15:42 WIB' }
      ],
      pengadaan: [
        { id: 'PR-2026-084', kebutuhan: 'Proyektor Laser 4K Aula', unit: 'Unit Humas & Protokoler', jumlah: '2 Unit', estimasi_harga: 48000000, harga_terendah: 46500000, tahap: 'Verifikasi Kebutuhan', status: 'Menunggu', vendor_terpilih: 'PT Visi Kampus', rating: '4.9 • Garansi 2 Thn', faktur_no: '' },
        { id: 'PR-2026-083', kebutuhan: 'Kursi Ergonomis Ruang Rapat', unit: 'Biro Sarpras', jumlah: '25 Unit', estimasi_harga: 62500000, harga_terendah: 60000000, tahap: 'Persetujuan Pengadaan', status: 'Ditinjau', vendor_terpilih: 'CV Karya Furnitura', rating: '4.8 • Lead 7 Hari', faktur_no: '' }
      ],
      vendor: [
        { id: 'VND-01', nama: 'PT Visi Kampus', bidang: 'Elektronik, Proyektor & Audio Visual Kampus', rating: 4.9, po_selesai: 14, status_kontrak: 'Aktif 2026' },
        { id: 'VND-02', nama: 'CV Karya Furnitura', bidang: 'Perabotan Ruang Kelas, Rapat & Kantor', rating: 4.8, po_selesai: 9, status_kontrak: 'Aktif 2026' }
      ],
      tugas: [
        { id: 'TGS-01', judul: 'Perbaikan AC ruang perkuliahan', bidang: 'Sarana & Prasarana', pic: 'Budi Santoso', deadline: 'Hari ini, 14:00', prioritas: 'Urgent', progres: 35, status: 'Dalam Proses' },
        { id: 'TGS-02', judul: 'Publikasi kegiatan wisuda', bidang: 'Media & Humas', pic: 'Rina Wijaya', deadline: 'Hari ini, 17:00', prioritas: 'Hari ini', progres: 80, status: 'Dalam Proses' },
        { id: 'TGS-03', judul: 'Finalisasi surat balasan kunjungan SMA Negeri 1', bidang: 'Humas', pic: 'Ahmad Fauzi', deadline: 'Besok, 10:00', prioritas: 'Urgent', progres: 60, status: 'Dalam Proses' }
      ],
      anggaran: [
        { id: 'ANG-01', tahun: 2026, bidang: 'Bidang Media', rka: 120000000, realisasi: 91200000 },
        { id: 'ANG-02', tahun: 2026, bidang: 'Bidang Humas', rka: 150000000, realisasi: 102000000 },
        { id: 'ANG-03', tahun: 2026, bidang: 'Bidang Sarpras', rka: 250000000, realisasi: 220000000 }
      ],
      kpi: [
        { id: 'KPI-01', bidang: 'Bidang Media', deskripsi: 'Produksi Konten & Publikasi', capaian: 85, target: 80, warna: '#0B2945' },
        { id: 'KPI-02', bidang: 'Bidang Humas', deskripsi: 'Protokoler & Relasi Eksternal', capaian: 78, target: 80, warna: '#1D4ED8' },
        { id: 'KPI-03', bidang: 'Bidang Sarana & Prasarana', deskripsi: 'Pemeliharaan & Peminjaman Ruang', capaian: 72, target: 80, warna: '#15803D' }
      ],
      kegiatan: [
        { id: 'KEG-01', nama: 'Kuliah Umum Fakultas Teknik', kategori: 'Akademik', tanggal: 'Hari ini, 13:00 - 16:00', lokasi: 'Auditorium Utama', status: 'Disetujui' },
        { id: 'KEG-02', nama: 'Seminar Karier (BEM) — AG-0128', kategori: 'Humas', tanggal: 'Besok, 08:00 - 12:00', lokasi: 'Ruang Sidang B-101', status: 'Menunggu' },
        { id: 'KEG-03', nama: 'Kunjungan SMA Negeri 1 Kota — AG-0136', kategori: 'Eksternal', tanggal: '15 Des 2026, 09:00', lokasi: 'Aula Utama', status: 'Menunggu' }
      ],
      pengumuman: [],
      users: [
        { id: 'USR-01', email: 'admin@kampus.ac.id', nim_nip: '19880101', nama: 'Super Admin SIM-HUMAS', peran: 'Super Admin', unit: 'Pusat Sistem', hp: '081200000001', status_aktif: true, last_login: 'Hari ini' },
        { id: 'USR-02', email: 'kepala.unit@kampus.ac.id', nim_nip: '19790512', nama: 'Dr. Arif Wibowo', peran: 'Kepala Unit', unit: 'Unit Media, Humas & Sarpras', hp: '081200000002', status_aktif: true, last_login: 'Hari ini' },
        { id: 'USR-03', email: 'rina.media@kampus.ac.id', nim_nip: '19940320', nama: 'Rina Setiawati', peran: 'Staf Media', unit: 'Media Center', hp: '081200000003', status_aktif: true, last_login: 'Hari ini' },
        { id: 'USR-04', email: 'ahmad.humas@kampus.ac.id', nim_nip: '19910815', nama: 'Ahmad Fauzi', peran: 'Staf Humas', unit: 'Humas Center', hp: '081200000004', status_aktif: true, last_login: 'Kemarin' },
        { id: 'USR-05', email: 'rina.sarpras@kampus.ac.id', nim_nip: '19901105', nama: 'Rina Kusuma', peran: 'Staf Sarpras', unit: 'Sarpras', hp: '081200000005', status_aktif: true, last_login: 'Hari ini' },
        { id: 'USR-06', email: 'andi.teknisi@kampus.ac.id', nim_nip: '19950214', nama: 'Andi Saputra', peran: 'Teknisi', unit: 'Pemeliharaan', hp: '081200000006', status_aktif: true, last_login: 'Hari ini' },
        { id: 'USR-07', email: 'budi.dosen@kampus.ac.id', nim_nip: '19840710', nama: 'Budi Santoso, S.Kom', peran: 'Dosen & Tendik', unit: 'Fakultas Teknik', hp: '081200000007', status_aktif: true, last_login: 'Kemarin' },
        { id: 'USR-08', email: 'raka.mhs@student.kampus.ac.id', nim_nip: '2023101045', nama: 'Raka Pratama', peran: 'Mahasiswa', unit: 'BEM Fakultas Teknik', hp: '081200008845', status_aktif: true, last_login: 'Hari ini' },
        { id: 'USR-09', email: 'warek2@kampus.ac.id', nim_nip: '19680901', nama: 'Prof. Dr. Rahmat Hidayat', peran: 'Pimpinan Kampus', unit: 'Rektorat', hp: '081200000009', status_aktif: true, last_login: '2 hari lalu' }
      ],
      logs: [
        { timestamp: 'Hari ini, 09:45', email: 'humas@sman1kota.sch.id', peran: 'Eksternal', aksi: 'CREATE_PUBLIC', modul: 'TIKET', target_id: 'SH-2026-0136', detail: 'Kunjungan Studi Banding SMA Negeri 1' },
        { timestamp: 'Hari ini, 09:15', email: 'raka.mhs@student.kampus.ac.id', peran: 'Mahasiswa', aksi: 'CREATE', modul: 'TIKET', target_id: 'SH-2026-0128', detail: 'Peminjaman Ruang Sidang B-101' },
        { timestamp: 'Kemarin, 16:10', email: 'kepala.unit@kampus.ac.id', peran: 'Kepala Unit', aksi: 'APPROVE', modul: 'DASBOR', target_id: 'SH-2026-0139', detail: 'Penjajakan MoU PT Energi Nusantara' }
      ],
      secretsMeta: [
        { key: 'FONNTE_TOKEN', ada: false, tersamar: '' },
        { key: 'GOOGLE_CLIENT_ID', ada: false, tersamar: '' },
        { key: 'WEBHOOK_SECRET', ada: true, tersamar: 'whsc••••••9a1' },
        { key: 'AI_API_KEY', ada: false, tersamar: '' },
        { key: 'YOUTUBE_API_KEY', ada: false, tersamar: '' },
        { key: 'META_GRAPH_TOKEN', ada: false, tersamar: '' }
      ],
      mediaData: {
        campaigns: [
          { id: 'CMP-01', name: 'PMB Gelombang 1 — Kampus Unggul', brand: 'Kampus Official', client: 'Panitia PMB 2026', pic: 'Rina Setiawati', color: '#0B2945', start: '2026-12-01', end: '2026-12-31', budget: 15000000, target: 12, status: 'active', platforms: ['Instagram', 'TikTok', 'YouTube'], notes: 'Fokus testimoni alumni, beasiswa unggulan, dan tur fasilitas kampus.' },
          { id: 'CMP-02', name: 'Highlight Wisuda Periode II 2026', brand: 'Kampus Official', client: 'Biro Akademik', pic: 'Dimas Aditya', color: '#087E85', start: '2026-12-05', end: '2026-12-20', budget: 8000000, target: 8, status: 'active', platforms: ['Instagram', 'TikTok'], notes: 'Liputan prosesi, wawancara wisudawan terbaik, dan aftermovie 4K.' }
        ],
        contents: [
          { id: 'KNT-101', title: 'Aftermovie Prosesi Wisuda Periode II', campaignId: 'CMP-02', account: '@kampus.official', platform: 'Instagram', type: 'Reels', pillar: 'Kehidupan Kampus', date: '2026-12-14', time: '14:00', deadline: '2026-12-13', status: 'scheduled', pic: 'Rina Setiawati', assign: 'Dimas Aditya', brief: 'Scene 1: Persiapan pagi, Scene 2: Prosesi senat, Scene 3: Selebrasi toga.', hasil: 'https://drive.google.com/drive/folders/demo', caption: 'Selamat kepada seluruh wisudawan & wisudawati Periode II 2026! 🎓', hashtags: '#Wisuda2026 #KampusUnggul #SIMHUMAS', publishedUrl: '', reach: 342800, likes: 24100, comments: 1420, shares: 3100, saves: 2800 },
          { id: 'KNT-102', title: '5 Syarat Lolos Beasiswa Unggulan 2026', campaignId: 'CMP-01', account: '@pmb.kampus', platform: 'TikTok', type: 'Reels', pillar: 'Edukasi & Info', date: '2026-12-13', time: '16:30', deadline: '2026-12-12', status: 'published', pic: 'Dimas Aditya', assign: 'Rina Setiawati', brief: 'Hook 3 detik: Mau kuliah gratis? Cek 5 berkas wajib ini!', hasil: 'https://drive.google.com/drive/folders/demo', caption: 'Simpan video ini biar nggak ketinggalan jadwal pendaftaran beasiswa!', hashtags: '#BeasiswaUnggulan #PMB2026', publishedUrl: 'https://tiktok.com/@pmb.kampus/video/1', reach: 218500, likes: 13200, comments: 890, shares: 2410, saves: 1410 },
          { id: 'KNT-103', title: 'Rilis Inovasi Panel Surya Fakultas Teknik', campaignId: 'CMP-01', account: '@kampus.official', platform: 'Instagram', type: 'Carousel', pillar: 'Prestasi & Karya', date: '2026-12-15', time: '10:00', deadline: '2026-12-14', status: 'content_done', pic: 'Bagus Pratama', assign: 'Rina Setiawati', brief: 'Slide 1 cover judul, Slide 2-4 data efisiensi panel, Slide 5 CTA baca berita lengkap.', hasil: 'https://figma.com/file/demo', caption: 'Karya mahasiswa & dosen Teknik yang siap mendukung kampus hijau.', hashtags: '#RisetKampus #EnergiHijau', publishedUrl: '', reach: 94200, likes: 3800, comments: 210, shares: 440, saves: 400 },
          { id: 'KNT-104', title: 'Tur Fasilitas Lab Komputer & Auditorium', campaignId: 'CMP-01', account: '@pmb.kampus', platform: 'YouTube', type: 'Video', pillar: 'Kehidupan Kampus', date: '2026-12-16', time: '19:00', deadline: '2026-12-15', status: 'in_progress', pic: 'Rina Setiawati', assign: 'Andi Editor', brief: 'Video tour 3 menit dengan voiceover mahasiswa berprestasi.', hasil: '', caption: 'Intip fasilitas modern yang mendukung kegiatan belajar di kampus!', hashtags: '#KampusTour #FasilitasKampus', publishedUrl: '', reach: 0, likes: 0, comments: 0, shares: 0, saves: 0 },
          { id: 'KNT-105', title: 'Q&A Jalur Prestasi & Nilai Rapor', campaignId: 'CMP-01', account: '@pmb.kampus', platform: 'Instagram', type: 'Story', pillar: 'Interaksi & Promosi', date: '', time: '', deadline: '2026-12-18', status: 'draft', pic: 'Rina Setiawati', assign: '', brief: 'Stiker question box di IG Story untuk tanya jawab jalur prestasi.', hasil: '', caption: '', hashtags: '#PMB2026', publishedUrl: '', reach: 0, likes: 0, comments: 0, shares: 0, saves: 0 },
          { id: 'KNT-106', title: 'Testimoni Alumni Kerja di Perusahaan Multinasional', campaignId: 'CMP-01', account: '@kampus.official', platform: 'Instagram', type: 'Reels', pillar: 'Cerita & Inspirasi', date: '2026-12-10', time: '12:00', deadline: '2026-12-09', status: 'published', pic: 'Rina Setiawati', assign: 'Dimas Aditya', brief: 'Wawancara singkat 45 detik alumni angkatan 2022.', hasil: 'https://drive.google.com', caption: 'Dari ruang kuliah menuju karier global.', hashtags: '#AlumniBerprestasi', publishedUrl: 'https://instagram.com/p/demo', reach: 145000, likes: 8200, comments: 410, shares: 920, saves: 1150 }
        ],
        ideas: [
          { id: 'IDE-01', title: 'POV Mahasiswa Baru Pertama Kali Masuk Aula Utama', brand: '@pmb.kampus', pillar: 'Kehidupan Kampus', platform: 'TikTok', format: 'Reels', source: 'https://tiktok.com', notes: 'Pakai audio trending yang hangat & relatable.', adaptation: 'Tampilkan transisi dari gerbang kampus ke Aula Utama.', status: 'New', contentId: '', favorite: true, created_at: '2026-12-10T08:00:00Z' },
          { id: 'IDE-02', title: 'Infografis 7 Organisasi & UKM Paling Aktif', brand: '@kampus.official', pillar: 'Edukasi & Info', platform: 'Instagram', format: 'Carousel', source: '', notes: 'Cocok untuk calon mahasiswa yang ingin aktif berorganisasi.', adaptation: 'Gunakan warna navy-gold resmi kampus.', status: 'Selected', contentId: '', favorite: false, created_at: '2026-12-11T09:00:00Z' },
          { id: 'IDE-03', title: 'Sehari di Balik Layar Tim Humas & Media Kampus', brand: '@kampus.official', pillar: 'Kehidupan Kampus', platform: 'Instagram', format: 'Reels', source: '', notes: 'Tunjukkan proses liputan acara besar dari pagi sampai edit.', adaptation: 'Sertakan timelapse setup kamera dan audio.', status: 'New', contentId: '', favorite: true, created_at: '2026-12-12T10:00:00Z' }
        ],
        resources: [
          { id: 'RES-01', title: 'Brand Profile: Kampus Official (Niche & Audiens)', type: 'Resources', resourceType: 'Brand Profile', content: 'Niche: Pendidikan Tinggi & Riset Kampus.\nAudiens: Calon mahasiswa (17-20 th), mahasiswa aktif, orang tua, dan mitra industri.\nNilai utama: Unggul, Inovatif, Ramah.', url: '', tags: 'niche, @kampus.official, Aktif', favorite: true, createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z' },
          { id: 'RES-02', title: 'Formula Hook 3 Detik untuk Reels Kampus', type: 'Notes', resourceType: 'Hook & CTA', content: '1. "Jangan daftar kuliah sebelum tahu info ini..."\n2. "Ini alasan kenapa 85% alumni kami langsung kerja..."\n3. "POV: Kamu baru tahu fasilitas ini gratis buat mahasiswa!"', url: '', tags: 'hook, reels, copywriting', favorite: true, createdAt: '2026-12-03T08:00:00Z', updatedAt: '2026-12-03T08:00:00Z' },
          { id: 'RES-03', title: 'Template Checklist Produksi Liputan Acara', type: 'Resources', resourceType: 'Template & Checklist', content: '- Cek baterai kamera & SD card\n- Siapkan mikrofon nirkabel 2 unit\n- Ambil B-roll audiens, narasumber & spanduk acara\n- Minta kutipan singkat 20 detik dari panitia', url: '', tags: 'checklist, liputan, produksi', favorite: false, createdAt: '2026-12-05T08:00:00Z', updatedAt: '2026-12-05T08:00:00Z' }
        ],
        notes: [
          { id: 'N-01', contentId: 'KNT-103', userId: 'kepala.unit@kampus.ac.id', name: 'Dr. Arif Wibowo', role: 'Kepala Unit', text: 'Slide 3 tambahkan logo fakultas di pojok kanan atas ya, selebihnya sudah oke untuk dijadwalkan.', time: '2026-12-12T14:20:00Z' }
        ],
        extra: {
          targets: {
            '@kampus.official': { account: '@kampus.official', posts: 16, reach: 500000, er: 4.5 },
            '@pmb.kampus': { account: '@pmb.kampus', posts: 12, reach: 300000, er: 5.0 }
          },
          manual: [],
          voice: {
            '@kampus.official': { account: '@kampus.official', tones: ['profesional', 'hangat', 'edukatif'], address: 'Sobat Kampus', words: 'unggul, kolaborasi, berdampak', avoid: 'bahasa terlalu kaku atau slang berlebihan', emoji: 'few', length: 'medium', lang: 'id', cta: 'Simpan & bagikan ke temanmu yang membutuhkan!', samples: '' }
          },
          settings: {
            accounts: ['@kampus.official', '@pmb.kampus', '@bem.kampus'],
            platforms: ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'Threads'],
            formats: ['Reels', 'Feed', 'Carousel', 'Story', 'Video'],
            pillars: ['Edukasi & Info', 'Prestasi & Karya', 'Kehidupan Kampus', 'Cerita & Inspirasi', 'Interaksi & Promosi'],
            colors: ['#0B2945', '#087E85', '#D97706', '#15803D', '#B42318', '#6D28D9'],
            teams: ['Rina Setiawati', 'Dimas Aditya', 'Bagus Pratama', 'Andi Editor']
          }
        },
        profiles: [
          { id: 'PRF-01', platform: 'Instagram', handle: '@kampus.official', url: 'https://instagram.com/kampus.official', nama_akun: 'Kampus Official IG', auto_mode: 'Rekap Konten + CSV/AI (Tgl 1)', followers: 28400, total_views: 582000, last_sync: '2026-12-01T08:00:00Z', status: 'Aktif' },
          { id: 'PRF-02', platform: 'TikTok', handle: '@pmb.kampus', url: 'https://tiktok.com/@pmb.kampus', nama_akun: 'PMB Kampus TikTok', auto_mode: 'Rekap Konten + CSV/AI (Tgl 1)', followers: 19200, total_views: 310000, last_sync: '2026-12-01T08:00:00Z', status: 'Aktif' }
        ],
        snapshots: [
          { id: 'SNP-202611-PRF01', bulan: '2026-11', profile_id: 'PRF-01', platform: 'Instagram', handle: '@kampus.official', followers: 27100, reach: 495000, engagement: 28400, er_persen: 5.74, total_posts: 14, top_content: 'Aftermovie Pengukuhan Maba', catatan: 'Rekap otomatis tgl 1', sumber: 'Otomatis Tgl 1' },
          { id: 'SNP-202612-PRF01', bulan: '2026-12', profile_id: 'PRF-01', platform: 'Instagram', handle: '@kampus.official', followers: 28400, reach: 582000, engagement: 46950, er_persen: 8.07, total_posts: 3, top_content: 'Aftermovie Prosesi Wisuda Periode II', catatan: 'Pertumbuhan +4.8% followers', sumber: 'Sinkronisasi Manual' }
        ]
      }
    };
  }

  function loadJSON(key, fallback) {
    try {
      // Baca juga sesi dari simhumas:v1: atau simhumas:v2: agar user yang sudah login tidak ter-logout!
      const raw = localStorage.getItem(NS + key) || (key === 'session' ? (localStorage.getItem('simhumas:v21:session') || localStorage.getItem('simhumas:v2:session') || localStorage.getItem('simhumas:v1:session')) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try { localStorage.setItem(NS + key, JSON.stringify(val)); } catch (e) {}
  }

  let _state = loadJSON('data', null);
  if (!_state) {
    _state = defaultSeed();
    saveJSON('data', _state);
  }
  if (_state && _state.settings && (!_state.settings.NAMA_KAMPUS || _state.settings.NAMA_KAMPUS === 'Universitas Negeri Nusantara')) {
    _state.settings.NAMA_KAMPUS = 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
    saveJSON('data', _state);
  }

  // PENTING: Jika terhubung GAS Live, jangan pernah memaksa user masuk ke akun demo!
  // Mulai sebagai pengunjung publik (null) kecuali memang sudah login di browser ini.
  let _session = loadJSON('session', null);
  if (_session && IS_LIVE_GAS && /^demo-/i.test(String(_session.token || ''))) {
    _session = null;
  }

  const _listeners = [];

  window.Store = {
    ROLES_LIST: ROLES_LIST,
    MODULE_CATALOG: MODULE_CATALOG,
    SERVICES_BY_APPLICANT: SERVICES_BY_APPLICANT,

    get data() { return _state; },
    get session() { return _session; },
    get user() { return _session ? _session.user : null; },
    get role() { return _session && _session.user ? _session.user.role : 'Eksternal'; },
    get token() { return _session ? _session.token : ''; },

    isInternal: function () {
      return INTERNAL_ROLES.indexOf(this.role) > -1;
    },

    isPimpinan: function () {
      return this.role === 'Pimpinan' || this.role === 'Pimpinan Kampus';
    },

    isReadOnlyPimpinan: function () {
      return this.isPimpinan() && String((_state.settings && _state.settings.PIMPINAN_FULL_ACCESS) || 'false') !== 'true';
    },

    usesAdminShell: function (route) {
      return this.isInternal() && ADMIN_SHELL_ROUTES.indexOf(route) > -1;
    },

    getHomeRoute: function () {
      if (this.role === 'Driver') return 'booking';
      if (this.role === 'Petugas Kebersihan') return 'kebersihan';
      if (this.isInternal()) {
        if (this.role === 'Super Admin' || this.role === 'Kepala Unit' || this.isPimpinan()) return 'admin-dashboard';
        if (this.role === 'Koordinator Media' || this.role === 'Staf Media') return 'media';
        if (this.role === 'Staf Sarpras') return 'inventaris';
        return 'admin-dashboard';
      }
      return 'servicedesk';
    },

    syncBookingWithTicket: function (state, ticket, isDelete) {
      if (!state || !ticket || !Array.isArray(state.booking)) return;
      const ag = String(ticket.no_agenda || '').trim();
      const nt = String(ticket.no_tiket || '').trim();
      if (!ag && !nt) return;
      if (isDelete) {
        state.booking = state.booking.filter(function (b) {
          const bag = String(b.no_agenda || '').trim();
          return !(ag && bag === ag);
        });
        return;
      }
      state.booking.forEach(function (b) {
        const bag = String(b.no_agenda || '').trim();
        if (ag && bag === ag) {
          b.status = ticket.status;
        }
      });
    },

    sortRoomList: function (list) {
      return (list || []).slice().sort(function (a, b) {
        const na = String(typeof a === 'string' ? a : (a && a.nama) || '').trim();
        const nb = String(typeof b === 'string' ? b : (b && b.nama) || '').trim();
        const ka = /^kelas\b/i.test(na) ? 1 : 0;
        const kb = /^kelas\b/i.test(nb) ? 1 : 0;
        if (ka !== kb) return ka - kb;
        return na.localeCompare(nb, 'id', { numeric: true, sensitivity: 'base' });
      });
    },

    canDelete: function () {
      if (this.isReadOnlyPimpinan()) return false;
      if (this.role === 'Koordinator Media') return false;
      return this.role === 'Super Admin' || this.role === 'Kepala Unit' || this.isPimpinan() || this.role === 'Staf Sarpras';
    },

    canAccess: function (route) {
      if (route === 'booking') return Boolean(this.user);
      const r = this.role;
      const list = ROLE_ACCESS[r] || PUBLIC_FOUR_ROUTES;
      return list.indexOf('*') > -1 || list.indexOf(route) > -1;
    },

    getServicesForApplicant: function () {
      return this.getServices();
    },

    getServices: function () {
      const r = this.user ? String(this.user.role || '') : '';
      const isEksternal = (r === 'Eksternal' || r === 'Tamu');
      const canPengajuanBarang = (r === 'Dosen & Tendik' || this.isInternal());
      return SERVICES_ALL.filter(s => {
        if (isEksternal && (s === 'Laporan Kerusakan' || s === 'Publikasi Berita')) return false;
        if (s === 'Pengajuan Barang' && !canPengajuanBarang) return false;
        return true;
      });
    },

    APPLICANT_STATUSES: APPLICANT_STATUSES,

    // Layanan dirutekan otomatis ke bidang yang menangani
    kategoriForService: function (jenis) {
      if (/Kerusakan|Peminjaman|Pengajuan Barang/.test(jenis)) return 'Sarpras';
      if (/Desain/.test(jenis)) return 'Media';
      return 'Humas';
    },

    // Akun publik baru wajib melengkapi identitas (status, unit/instansi, WhatsApp) sebelum mengajukan layanan
    isProfileIncomplete: function () {
      const u = this.user;
      if (!u || this.isInternal()) return false;
      const unitClean = String(u.unit || '').trim();
      const hpClean = String(u.hp || '').trim();
      const hasCompleteFields = Boolean(unitClean && unitClean !== '-' && unitClean !== 'Belum Diisi' && hpClean && hpClean !== '-');
      if (hasCompleteFields || u.profil_lengkap === true) return false;
      return true;
    },

    updateProfileLocal: function (patch) {
      if (!_session || !_session.user) return;
      _session.user = Object.assign({}, _session.user, patch);
      saveJSON('session', _session);
      if (_session.user.email) {
        const extra = {
          foto_profil: _session.user.foto_profil || '',
          jabatan: _session.user.jabatan || '',
          alamat: _session.user.alamat || '',
          ttl: _session.user.ttl || '',
          keanggotaan: _session.user.keanggotaan || '',
          hp: _session.user.hp || '',
          unit: _session.user.unit || '',
          profil_lengkap: Boolean(_session.user.profil_lengkap)
        };
        try { localStorage.setItem('simhumas:profile_extra:' + _session.user.email.toLowerCase(), JSON.stringify(extra)); } catch (e) {}
      }
      this.emit('auth');
    },

    getProfileExtra: function (email) {
      if (!email) return {};
      try {
        const raw = localStorage.getItem('simhumas:profile_extra:' + String(email).toLowerCase());
        return raw ? JSON.parse(raw) : {};
      } catch (e) { return {}; }
    },

    // Kode kartu unik (dipakai pada E-SimHumas Card & verifikasi QR admin)
    getCardCode: function (u) {
      const usr = u || this.user;
      if (!usr) return '';
      const base = usr.nim_nip || usr.id || String(usr.email || 'USER').split('@')[0];
      return ('SH-' + base).toUpperCase().replace(/[^0-9A-Z\-]/g, '').slice(0, 16);
    },

    getAvatar: function (u) {
      const usr = u || this.user;
      if (!usr) return '';
      if (usr.foto_profil) return usr.foto_profil;
      const ex = this.getProfileExtra(usr.email);
      return ex.foto_profil || '';
    },

    getDefaultApplicantType: function () {
      if (this.role === 'Mahasiswa') return 'Mahasiswa';
      if (this.role === 'Dosen & Tendik') return 'Dosen & Tendik';
      if (this.isInternal()) return 'Dosen & Tendik';
      return 'Eksternal';
    },

    // Asal pemohon dibaca dari status akun yang tercatat di tiket (awalan [Status] pada kolom unit)
    getTicketOrigin: function (t) {
      if (!t) return 'Mahasiswa';
      if (t.kategori_pemohon) return t.kategori_pemohon;
      const u = String(t.unit || '');
      const m = u.match(/^\[(Mahasiswa|Dosen & Tendik|Eksternal|Staf Media|Koordinator Media|Staf Sarpras|Staf Humas|Kepala Unit|Super Admin)\]/i);
      if (m) {
        const v = m[1];
        const vl = v.toLowerCase();
        if (vl.indexOf('dosen') === 0) return 'Dosen & Tendik';
        if (vl === 'eksternal') return 'Eksternal';
        if (vl === 'mahasiswa') return 'Mahasiswa';
        return v;
      }
      const ul = u.toLowerCase();
      const em = String(t.email_pemohon || '').toLowerCase();
      if (ul.indexOf('pt ') > -1 || ul.indexOf('sma') > -1 || ul.indexOf('mitra') > -1) return 'Eksternal';
      if (ul.indexOf('fakultas') > -1 || ul.indexOf('lppm') > -1 || ul.indexOf('prodi') > -1 || em.indexOf('dosen') > -1) return 'Dosen & Tendik';
      if (em && em.indexOf('kampus.ac.id') === -1) return 'Eksternal';
      return 'Mahasiswa';
    },

    // Deteksi peringatan SLA (> 24 jam atau Urgent / tenggat Hari ini yang masih belum selesai)
    isSlaAlert: function (t) {
      if (!t || (t.status !== 'Menunggu' && t.status !== 'Ditinjau')) return false;
      if (t.urgensi === 'Urgent' || /hari ini/i.test(String(t.target_selesai || ''))) return true;
      if (t.created_at) {
        const ageHours = (Date.now() - new Date(t.created_at).getTime()) / 3600000;
        if (ageHours >= 24) return true;
      }
      return false;
    },

    // Cek ketersediaan ruangan real-time (untuk indikator langsung di form Ajukan Layanan)
    checkRoomConflict: function (ruang, hariOrDate, slotJam) {
      if (!ruang || !slotJam) return null;
      const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      let hari = hariOrDate || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(hari)) {
        const dt = new Date(hari + 'T08:00:00');
        if (!isNaN(dt.getTime())) hari = dayNames[dt.getDay()];
      }
      return _state.booking.find(function (b) {
        const sameRoom = String(b.fasilitas).toLowerCase() === String(ruang).toLowerCase();
        const sameDay = (b.tanggal && b.tanggal === hariOrDate) || (b.hari && b.hari === hari);
        const sameSlot = b.slot_jam === slotJam;
        const active = b.status !== 'Ditolak';
        return sameRoom && sameDay && sameSlot && active;
      }) || null;
    },

    getAllowedAdminModules: function () {
      const self = this;
      return MODULE_CATALOG.filter(function (m) { return self.canAccess(m.route); });
    },

    getMyTickets: function () {
      const u = this.user;
      if (!u) return [];
      const em = String(u.email || '').trim().toLowerCase();
      const nm = String(u.nama || '').trim().toLowerCase();
      return _state.tiket.filter(function (t) {
        const te = String(t.email_pemohon || '').trim().toLowerCase();
        const tn = String(t.pemohon || '').trim().toLowerCase();
        return (em && te === em) || (nm && tn === nm);
      });
    },

    getScopedAdminTickets: function () {
      const r = this.role;
      const myName = (_state.user && _state.user.nama) ? String(_state.user.nama).trim().toLowerCase() : '';
      if (r === 'Koordinator Media' || r === 'Staf Media') {
        return _state.tiket.filter(t => t.kategori === 'Media' || t.kategori === 'Humas' || /Publikasi Berita|Permintaan Desain|Dokumentasi/i.test(t.jenis_layanan || '') || (myName && String(t.pic || '').toLowerCase().indexOf(myName) > -1));
      }
      if (r === 'Staf Sarpras') return _state.tiket.filter(t => t.kategori === 'Sarpras' || (myName && String(t.pic || '').toLowerCase().indexOf(myName) > -1));
      return _state.tiket;
    },

    setSession: function (sess) {
      if (sess && sess.user && sess.user.email) {
        const extra = this.getProfileExtra(sess.user.email);
        const mergedUnit = (sess.user.unit && sess.user.unit !== 'Belum Diisi') ? sess.user.unit : (extra.unit || sess.user.unit || '');
        const mergedHp = sess.user.hp || extra.hp || '';
        const hasFields = Boolean(String(mergedUnit || '').trim() && mergedUnit !== '-' && mergedUnit !== 'Belum Diisi' && String(mergedHp || '').trim() && mergedHp !== '-');
        const resolvedComplete = sess.user.profil_lengkap === false && !hasFields
          ? false
          : Boolean(sess.user.profil_lengkap || extra.profil_lengkap || hasFields);
        sess.user = Object.assign({}, extra, sess.user, {
          unit: mergedUnit,
          hp: mergedHp,
          foto_profil: sess.user.foto_profil || extra.foto_profil || '',
          jabatan: sess.user.jabatan || extra.jabatan || '',
          alamat: sess.user.alamat || extra.alamat || '',
          ttl: sess.user.ttl || extra.ttl || '',
          keanggotaan: sess.user.keanggotaan || extra.keanggotaan || '',
          profil_lengkap: resolvedComplete
        });
      }
      _session = sess;
      saveJSON('session', sess);
      try { localStorage.setItem('simhumas:last_activity_at', String(Date.now())); } catch (e) {}
      this.emit('auth');
    },

    logout: function () {
      _session = null;
      localStorage.removeItem(NS + 'session');
      localStorage.removeItem('simhumas:v2:session');
      localStorage.removeItem('simhumas:v1:session');
      try { localStorage.removeItem('simhumas:last_activity_at'); } catch (e) {}
      if (window.API) {
        window.API._lastVer = '';
        window.API._lastVersionCheckAt = 0;
      }
      this.emit('auth');
    },

    switchRoleDemo: function (role) {
      if (!role || role === 'Eksternal' || role === 'Tamu') {
        this.logout();
        return;
      }
      const found = _state.users.find(function (u) { return u.peran === role; }) || {
        id: 'USR-DEMO',
        email: role.toLowerCase().replace(/\s+/g, '.') + '@simhumas.local',
        nim_nip: '-',
        nama: 'Simulasi ' + role,
        peran: role,
        unit: 'Unit Media & Humas'
      };
      this.setSession({
        token: 'demo-' + Date.now(),
        user: {
          id: found.id,
          email: found.email,
          nim_nip: found.nim_nip,
          nama: found.nama,
          role: found.peran,
          unit: found.unit,
          hp: found.hp || '0812000000',
          profil_lengkap: true
        }
      });
    },

    mergeBootstrap: function (boot) {
      if (!boot || typeof boot !== 'object') return false;
      const normD = function (v) {
        if (!v || typeof v !== 'string') return v;
        if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
        if (/^\d{4}-\d{2}-\d{2}T/.test(v)) {
          const dt = new Date(v);
          if (!isNaN(dt.getTime())) {
            const y = dt.getFullYear(), m = String(dt.getMonth() + 1).padStart(2, '0'), d = String(dt.getDate()).padStart(2, '0');
            return y + '-' + m + '-' + d;
          }
        }
        return v;
      };
      const normT = function (v) {
        if (!v || typeof v !== 'string') return v;
        if (/^\d{2}:\d{2}$/.test(v)) return v;
        if (/^1899-12-30T/.test(v)) {
          const dt = new Date(v);
          if (!isNaN(dt.getTime())) {
            return String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
          }
        }
        return v;
      };
      if (Array.isArray(boot.tiket)) boot.tiket.forEach(t => { if (t.target_selesai) t.target_selesai = normD(t.target_selesai); });
      if (Array.isArray(boot.users) && boot.users.length > 1) {
        const uDedup = {};
        const uOrder = [];
        boot.users.forEach(function (u) {
          if (!u) return;
          const k = String(u.email || u.id || '').toLowerCase().trim();
          if (!k) return;
          const isAct = u.status_aktif !== false && String(u.status_aktif).toLowerCase() !== 'false';
          if (!uDedup[k]) {
            uDedup[k] = Object.assign({}, u);
            uOrder.push(k);
          } else {
            const prev = uDedup[k];
            const prevAct = prev.status_aktif !== false && String(prev.status_aktif).toLowerCase() !== 'false';
            const base = (isAct && !prevAct) ? Object.assign({}, prev, u) : ((!isAct && prevAct) ? Object.assign({}, u, prev) : Object.assign({}, prev, u));
            base.foto_profil = base.foto_profil || prev.foto_profil || u.foto_profil || '';
            base.nim_nip = base.nim_nip || prev.nim_nip || u.nim_nip || '';
            base.hp = base.hp || prev.hp || u.hp || '';
            uDedup[k] = base;
          }
        });
        boot.users = uOrder.map(function (k) { return uDedup[k]; });
      }
      if (Array.isArray(boot.booking)) boot.booking.forEach(b => { if (b.tanggal) b.tanggal = normD(b.tanggal); });
      if (Array.isArray(boot.berita)) boot.berita.forEach(b => { if (b.tgl_terbit) b.tgl_terbit = normD(b.tgl_terbit); });
      if (boot.mediaData && Array.isArray(boot.mediaData.contents)) {
        boot.mediaData.contents.forEach(c => {
          if (c.date) c.date = normD(c.date);
          if (c.deadline) c.deadline = normD(c.deadline);
          if (c.time) c.time = normT(c.time);
        });
      }
      if (boot.mediaData && Array.isArray(boot.mediaData.campaigns)) {
        boot.mediaData.campaigns.forEach(c => {
          if (c.start) c.start = normD(c.start);
          if (c.end) c.end = normD(c.end);
        });
      }
      const before = JSON.stringify(_state);
      Object.keys(boot).forEach(function (k) {
        if (boot[k] !== undefined && boot[k] !== null) {
          if (Array.isArray(boot[k]) && boot[k].length === 0 && Array.isArray(_state[k]) && _state[k].length > 0 && !IS_LIVE_GAS) {
            return;
          }
          if (k === 'mediaData' && _state.mediaData && _state.mediaData.extra && boot.mediaData && boot.mediaData.extra) {
            const locEx = _state.mediaData.extra;
            const remEx = boot.mediaData.extra;
            boot.mediaData.extra = Object.assign({}, locEx, remEx, {
              voice: Object.assign({}, locEx.voice || {}, remEx.voice || {}),
              niche: Object.assign({}, locEx.niche || {}, remEx.niche || {}),
              audience: Object.assign({}, locEx.audience || {}, remEx.audience || {}),
              targets: Object.assign({}, locEx.targets || {}, remEx.targets || {})
            });
          }
          _state[k] = boot[k];
        }
      });
      if (_state.settings && (!_state.settings.NAMA_KAMPUS || _state.settings.NAMA_KAMPUS === 'Universitas Negeri Nusantara')) {
        _state.settings.NAMA_KAMPUS = 'Institut Agama Islam KH. Ahmad Hasyim Muzadi';
      }
      if (_session && _session.user && _session.user.email && Array.isArray(_state.users)) {
        const curEm = String(_session.user.email || '').trim().toLowerCase();
        const freshU = _state.users.find(u => String(u.email || '').trim().toLowerCase() === curEm);
        if (freshU && ((freshU.nama && freshU.nama !== _session.user.nama) || (freshU.foto_profil && freshU.foto_profil !== _session.user.foto_profil))) {
          _session.user = Object.assign({}, _session.user, {
            nama: freshU.nama || _session.user.nama,
            foto_profil: freshU.foto_profil || _session.user.foto_profil
          });
          saveJSON('session', _session);
        }
      }
      const after = JSON.stringify(_state);
      if (before !== after) {
        saveJSON('data', _state);
        this.emit('data');
        return true;
      }
      return false;
    },

    mutate: function (fn) {
      fn(_state);
      saveJSON('data', _state);
      this.emit('data');
    },

    resetDemoData: function () {
      _state = defaultSeed();
      saveJSON('data', _state);
      this.emit('data');
    },

    subscribe: function (fn) { _listeners.push(fn); },
    emit: function (reason) {
      _listeners.forEach(function (fn) { try { fn(reason); } catch (e) { console.error(e); } });
    }
  };
})();
