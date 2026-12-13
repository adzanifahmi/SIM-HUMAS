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
  const IS_LIVE_GAS = /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(GAS_URL);

  const ROLES_LIST = [
    'Super Admin',
    'Kepala Unit',
    'Staf Media',
    'Staf Humas',
    'Staf Sarpras',
    'Teknisi',
    'Dosen & Tendik',
    'Mahasiswa',
    'Eksternal',
    'Pimpinan Kampus'
  ];

  const INTERNAL_ROLES = [
    'Super Admin',
    'Kepala Unit',
    'Staf Media',
    'Staf Humas',
    'Staf Sarpras',
    'Teknisi',
    'Pimpinan Kampus'
  ];

  const ADMIN_SHELL_ROUTES = [
    'admin-dashboard', 'dasbor', 'tiket',
    'media', 'dam', 'analytics', 'humas',
    'inventaris', 'kelola-fasilitas', 'maintenance', 'procurement',
    'manajemen', 'arsip', 'laporan', 'admin', 'verifikasi'
  ];

  // Rute yang diizinkan: publik/mahasiswa/dosen HANYA 4 halaman layanan + login!
  const PUBLIC_FOUR_ROUTES = ['servicedesk', 'ajukan', 'lacak-tiket', 'booking', 'login', 'beranda', 'pengajuan-saya', 'profil', 'verifikasi'];

  const ROLE_ACCESS = {
    'Eksternal':       PUBLIC_FOUR_ROUTES,
    'Tamu':            PUBLIC_FOUR_ROUTES,
    'Mahasiswa':       PUBLIC_FOUR_ROUTES,
    'Dosen & Tendik':  PUBLIC_FOUR_ROUTES,
    'Super Admin':     ['*'],
    'Kepala Unit':     PUBLIC_FOUR_ROUTES.concat(['admin-dashboard', 'dasbor', 'tiket', 'media', 'dam', 'analytics', 'humas', 'inventaris', 'kelola-fasilitas', 'maintenance', 'procurement', 'manajemen', 'arsip', 'laporan']),
    'Staf Media':      PUBLIC_FOUR_ROUTES.concat(['admin-dashboard', 'tiket', 'media', 'dam', 'analytics', 'manajemen']),
    'Staf Humas':      PUBLIC_FOUR_ROUTES.concat(['admin-dashboard', 'tiket', 'humas', 'dam', 'arsip', 'manajemen']),
    'Staf Sarpras':    PUBLIC_FOUR_ROUTES.concat(['admin-dashboard', 'tiket', 'inventaris', 'kelola-fasilitas', 'maintenance', 'procurement', 'manajemen']),
    'Teknisi':         PUBLIC_FOUR_ROUTES.concat(['admin-dashboard', 'tiket', 'maintenance', 'manajemen']),
    'Pimpinan Kampus': PUBLIC_FOUR_ROUTES.concat(['admin-dashboard', 'dasbor', 'manajemen', 'analytics', 'laporan', 'arsip'])
  };

  // Katalog layanan: SATU daftar yang sama untuk semua pemohon.
  // Status pemohon (Mahasiswa / Dosen & Tendik / Eksternal) dikenali dari profil akun, bukan dari pilihan menu.
  const SERVICES_ALL = [
    'Peminjaman Ruangan',
    'Peminjaman Barang',
    'Laporan Kerusakan',
    'Permintaan Desain',
    'Publikasi Berita',
    'Dokumentasi/Kerjasama Kegiatan',
    'Layanan Lainnya'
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
    { route: 'dasbor', group: 'Pusat Pantau', ico: 'shield-check', bg: 'bg-gold-soft', title: 'Keputusan Kepala Unit', sub: 'Persetujuan & resolusi konflik jadwal', badgeFn: s => s.tiket.filter(t => t.status === 'Menunggu' || t.status === 'Ditinjau').length },
    { route: 'tiket', group: 'Pusat Pantau', ico: 'ticket', bg: 'bg-blue-soft', title: 'Semua Tiket Masuk', sub: 'Triage 3 pintu, SLA & penugasan PIC', badgeFn: s => s.tiket.filter(t => t.status === 'Menunggu').length },
    { route: 'verifikasi', group: 'Pusat Pantau', ico: 'qr', bg: 'bg-teal-soft', title: 'Verifikasi Kartu (Scan QR)', sub: 'Validasi E-SimHumas Card pemohon' },

    { route: 'media', group: 'Media & Humas', ico: 'clapperboard', bg: 'bg-blue-soft', title: 'Media Center & Planner', sub: 'Kalender editorial & produksi konten', badgeFn: s => s.konten.filter(k => k.status_alur === 'Menunggu Persetujuan').length },
    { route: 'dam', group: 'Media & Humas', ico: 'images', bg: 'bg-rose-soft', title: 'Digital Asset (DAM)', sub: 'Repositori foto, video, logo & template' },
    { route: 'analytics', group: 'Media & Humas', ico: 'trending-up', bg: 'bg-gold-soft', title: 'Media Analytics', sub: 'Jangkauan & engagement kanal' },
    { route: 'humas', group: 'Media & Humas', ico: 'megaphone', bg: 'bg-teal-soft', title: 'Humas Center', sub: 'Press release, mitra & relasi media', badgeFn: s => s.berita.filter(b => b.status !== 'Terbit').length },

    { route: 'inventaris', group: 'Sarana & Prasarana', ico: 'box', bg: 'bg-green-soft', title: 'Inventaris & QR Aset', sub: '250+ aset, kondisi & cetak label QR' },
    { route: 'kelola-fasilitas', group: 'Sarana & Prasarana', ico: 'building', bg: 'bg-navy-soft', title: 'Kelola Fasilitas & Stok', sub: 'Blokir pemeliharaan & stok unit AV' },
    { route: 'maintenance', group: 'Sarana & Prasarana', ico: 'wrench', bg: 'bg-rose-soft', title: 'Papan Pemeliharaan', sub: 'Kanban perbaikan & penugasan teknisi', badgeFn: s => s.perbaikan.filter(p => p.status !== 'Selesai').length },
    { route: 'procurement', group: 'Sarana & Prasarana', ico: 'shopping-cart', bg: 'bg-gold-soft', title: 'Procurement Barang', sub: 'Alur 6 tahap & komparasi vendor', badgeFn: s => s.pengadaan.filter(p => p.status !== 'Disetujui').length },

    { route: 'manajemen', group: 'Manajerial & Sistem', ico: 'check-square', bg: 'bg-green-soft', title: 'Tugas, Anggaran & KPI', sub: 'Distribusi tugas staf & serapan RKA' },
    { route: 'arsip', group: 'Manajerial & Sistem', ico: 'folder-archive', bg: 'bg-teal-soft', title: 'E-Arsip & Surat Keluar', sub: 'Distribusi surat & hash konfirmasi' },
    { route: 'laporan', group: 'Manajerial & Sistem', ico: 'bar-chart', bg: 'bg-blue-soft', title: 'Laporan & Ekspor', sub: 'Rekap statistik, CSV/Excel & PDF' },
    { route: 'admin', group: 'Manajerial & Sistem', ico: 'settings', bg: 'bg-gold-soft', title: 'Pengaturan Super Admin', sub: 'Pengguna, Script Properties & Migrasi' }
  ];

  function defaultSeed() {
    return {
      settings: {
        NAMA_KAMPUS: 'Universitas Negeri Nusantara',
        NAMA_UNIT: 'Unit Media, Humas & Sarana Prasarana',
        JAM_LAYANAN: 'Senin - Jumat, pukul 08.00 - 15.00 WIB',
        EMAIL_DUKUNGAN: 'simhumas@kampus.ac.id',
        WA_DUKUNGAN: '0812-3456-7890',
        NOTIF_EMAIL_AKTIF: 'true',
        NOTIF_WA_AKTIF: 'false'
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
      fasilitas: [
        { id: 'FAS-01', nama: 'Aula Utama', jenis: 'Ruangan', kapasitas: 500, jumlah_unit: 1, layak_pakai: 1, lokasi: 'Gedung Utama Lt. 1', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-02', nama: 'Ruang Sidang B-101', jenis: 'Ruangan', kapasitas: 60, jumlah_unit: 1, layak_pakai: 1, lokasi: 'Gedung B Lt. 1', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-03', nama: 'Ruang Rapat Senat', jenis: 'Ruangan', kapasitas: 40, jumlah_unit: 1, layak_pakai: 1, lokasi: 'Gedung Rektorat Lt. 2', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-04', nama: 'Lab Komputer Terpadu', jenis: 'Ruangan', kapasitas: 80, jumlah_unit: 1, layak_pakai: 1, lokasi: 'Gedung C Lt. 2', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-05', nama: 'Mikrofon Nirkabel', jenis: 'Peralatan', kapasitas: 4, jumlah_unit: 4, layak_pakai: 3, lokasi: 'Auditorium Utama', status: 'Aktif', jeda_menit: 15 },
        { id: 'FAS-06', nama: 'Proyektor Laser HD', jenis: 'Peralatan', kapasitas: 6, jumlah_unit: 6, layak_pakai: 5, lokasi: 'Ruang Seminar A', status: 'Aktif', jeda_menit: 15 },
        { id: 'FAS-07', nama: 'Kursi Lipat Tambahan', jenis: 'Peralatan', kapasitas: 120, jumlah_unit: 120, layak_pakai: 115, lokasi: 'Gudang Sarpras', status: 'Aktif', jeda_menit: 15 }
      ],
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
      inventaris: [
        { kode_aset: 'INV-2026-001', nama: 'Laptop Dell Latitude 5440', kategori: 'Elektronik & IT', lokasi: 'Gedung Rektorat Lt. 2', tahun: 2025, harga: 18500000, kondisi: 'Baik', penanggung_jawab: 'Budi Santoso, S.Kom', qr_aktif: true },
        { kode_aset: 'INV-2026-002', nama: 'Proyektor Laser Epson EB-L630U', kategori: 'Audio Visual', lokasi: 'Aula Utama Kampus', tahun: 2024, harga: 32000000, kondisi: 'Baik', penanggung_jawab: 'Rina Kusuma, M.M.', qr_aktif: true },
        { kode_aset: 'INV-2026-003', nama: 'Kamera Mirrorless Sony A7 IV', kategori: 'Audio Visual', lokasi: 'Studio Humas & Media', tahun: 2023, harga: 36500000, kondisi: 'Rusak Ringan', penanggung_jawab: 'Dimas Pratama', qr_aktif: true },
        { kode_aset: 'INV-2026-004', nama: 'AC Split Daikin Inverter 2 PK', kategori: 'Pendingin Ruangan', lokasi: 'Lab Komputer Terpadu', tahun: 2022, harga: 9200000, kondisi: 'Rusak Sedang', penanggung_jawab: 'Hendra Wijaya', qr_aktif: true },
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
        { key: 'AI_API_KEY', ada: false, tersamar: '' }
      ]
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

    usesAdminShell: function (route) {
      return this.isInternal() && ADMIN_SHELL_ROUTES.indexOf(route) > -1;
    },

    getHomeRoute: function () {
      if (this.isInternal()) {
        if (this.role === 'Kepala Unit') return 'dasbor';
        return 'admin-dashboard';
      }
      return 'servicedesk';
    },

    canAccess: function (route) {
      const r = this.role;
      const list = ROLE_ACCESS[r] || PUBLIC_FOUR_ROUTES;
      return list.indexOf('*') > -1 || list.indexOf(route) > -1;
    },

    getServicesForApplicant: function () {
      return SERVICES_ALL;
    },

    getServices: function () {
      return SERVICES_ALL;
    },

    APPLICANT_STATUSES: APPLICANT_STATUSES,

    // Layanan dirutekan otomatis ke bidang yang menangani
    kategoriForService: function (jenis) {
      if (/Kerusakan|Peminjaman/.test(jenis)) return 'Sarpras';
      if (/Desain/.test(jenis)) return 'Media';
      return 'Humas';
    },

    // Akun publik baru wajib melengkapi identitas (status, unit/instansi, WhatsApp) sebelum mengajukan layanan
    isProfileIncomplete: function () {
      const u = this.user;
      if (!u || this.isInternal()) return false;
      return !u.unit || !u.hp || !u.profil_lengkap;
    },

    updateProfileLocal: function (patch) {
      if (!_session || !_session.user) return;
      _session.user = Object.assign({}, _session.user, patch);
      saveJSON('session', _session);
      if (_session.user.email) {
        const extra = {
          foto_profil: _session.user.foto_profil || '',
          jabatan: _session.user.jabatan || '',
          alamat: _session.user.alamat || ''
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
      const m = u.match(/^\[(Mahasiswa|Dosen & Tendik|Eksternal)\]/i);
      if (m) {
        const v = m[1].toLowerCase();
        return v.indexOf('dosen') === 0 ? 'Dosen & Tendik' : (v === 'eksternal' ? 'Eksternal' : 'Mahasiswa');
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
      const em = String(u.email || '').toLowerCase();
      return _state.tiket.filter(function (t) {
        return String(t.email_pemohon || '').toLowerCase() === em;
      });
    },

    getScopedAdminTickets: function () {
      const r = this.role;
      if (r === 'Staf Media') return _state.tiket.filter(t => t.kategori === 'Media');
      if (r === 'Staf Humas') return _state.tiket.filter(t => t.kategori === 'Humas');
      if (r === 'Staf Sarpras' || r === 'Teknisi') return _state.tiket.filter(t => t.kategori === 'Sarpras');
      return _state.tiket;
    },

    setSession: function (sess) {
      if (sess && sess.user && sess.user.email) {
        const extra = this.getProfileExtra(sess.user.email);
        sess.user = Object.assign({}, extra, sess.user, {
          foto_profil: sess.user.foto_profil || extra.foto_profil || '',
          jabatan: sess.user.jabatan || extra.jabatan || '',
          alamat: sess.user.alamat || extra.alamat || ''
        });
      }
      _session = sess;
      saveJSON('session', sess);
      this.emit('auth');
    },

    logout: function () {
      _session = null;
      localStorage.removeItem(NS + 'session');
      localStorage.removeItem('simhumas:v2:session');
      localStorage.removeItem('simhumas:v1:session');
      this.emit('auth');
    },

    switchRoleDemo: function (role) {
      if (!role || role === 'Eksternal' || role === 'Tamu') {
        this.logout();
        return;
      }
      const found = _state.users.find(function (u) { return u.peran === role; }) || _state.users[0];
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
      const before = JSON.stringify(_state);
      Object.keys(boot).forEach(function (k) {
        if (boot[k] !== undefined && boot[k] !== null) {
          if (Array.isArray(boot[k]) && boot[k].length === 0 && Array.isArray(_state[k]) && _state[k].length > 0 && !IS_LIVE_GAS) {
            return;
          }
          _state[k] = boot[k];
        }
      });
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
