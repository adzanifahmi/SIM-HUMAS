/**
 * ============================================================================
 * SIM-HUMAS — Store, SWR LocalStorage Cache, RBAC & Seed Data Lengkap
 * ============================================================================
 * - Namespace cache berversi (`simhumas:v1:`)
 * - Optimistic UI mutation (perubahan langsung tampil < 5ms)
 * - Data awal realistis sesuai seluruh referensi Stitch & PRD agar aplikasi
 *   langsung siap digunakan & di-UAT bahkan sebelum GAS_URL diisi.
 */
(function () {
  const NS = 'simhumas:v1:';

  const ROLES_LIST = [
    'Super Admin',
    'Kepala Unit',
    'Staf Media',
    'Staf Humas',
    'Staf Sarpras',
    'Teknisi',
    'Dosen & Tendik',
    'Mahasiswa',
    'Pimpinan Kampus'
  ];

  // Matriks RBAC modul sesuai PRD Bab 3
  const ROLE_ACCESS = {
    'Super Admin':     ['*'],
    'Kepala Unit':     ['beranda','portal','servicedesk','ajukan','tiket','media','dam','analytics','humas','inventaris','maintenance','booking','procurement','dasbor','manajemen','arsip','laporan'],
    'Staf Media':      ['beranda','portal','servicedesk','ajukan','tiket','media','dam','analytics','manajemen'],
    'Staf Humas':      ['beranda','portal','servicedesk','ajukan','tiket','humas','dam','arsip','manajemen'],
    'Staf Sarpras':    ['beranda','portal','servicedesk','ajukan','tiket','inventaris','maintenance','booking','procurement','manajemen'],
    'Teknisi':         ['beranda','portal','servicedesk','tiket','maintenance','manajemen'],
    'Dosen & Tendik':  ['beranda','portal','servicedesk','ajukan','tiket','booking','humas'],
    'Mahasiswa':       ['beranda','servicedesk','ajukan','tiket','booking'],
    'Pimpinan Kampus': ['beranda','portal','dasbor','manajemen','analytics','laporan','arsip']
  };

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
          kategori: 'Sarpras', pemohon: 'Raka Pratama', email_pemohon: 'bem@kampus.ac.id',
          unit: 'BEM', judul: 'Seminar Karier',
          deskripsi: 'Permohonan penggunaan Ruang Sidang B-101 beserta 2 mikrofon nirkabel untuk Seminar Karier Mahasiswa.',
          lokasi: 'Ruang Sidang B-101 • Besok, 08:00 - 12:00 WIB', urgensi: 'Tinggi',
          target_selesai: 'Hari ini, 16:00 WIB', pic: 'Rina Kusuma (Staf Sarpras)',
          status: 'Menunggu', konflik_info: 'Hanya 1 dari 2 mikrofon tersedia pada rentang waktu yang diminta karena unit kedua sedang dalam pemeliharaan rutin.',
          catatan_keputusan: '', created_at: '2026-12-03T04:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0131', no_agenda: 'AG-0131', jenis_layanan: 'Peminjaman Barang',
          kategori: 'Sarpras', pemohon: 'Nadia Putri', email_pemohon: 'hmm@kampus.ac.id',
          unit: 'Himpunan Mahasiswa Manajemen', judul: 'Lokakarya Kewirausahaan',
          deskripsi: 'Peminjaman proyektor laser dan audio portable untuk lokakarya kewirausahaan.',
          lokasi: 'Ruang A-204 • Besok, 10:00 WIB', urgensi: 'Tinggi',
          target_selesai: 'Besok, 10:00 WIB', pic: 'Dedi Pratama (Teknisi AV)',
          status: 'Menunggu', konflik_info: 'Bentrok jadwal proyektor Ruang A-204 dengan kuliah umum.',
          catatan_keputusan: '', created_at: '2026-12-03T06:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0134', no_agenda: 'AG-0134', jenis_layanan: 'Surat dan Undangan',
          kategori: 'Humas', pemohon: 'Arief Rahman', email_pemohon: 'pramuka@kampus.ac.id',
          unit: 'UKM Pramuka', judul: 'Rapat Koordinasi Wilayah',
          deskripsi: 'Surat izin kegiatan dan peminjaman ruang rapat untuk rapat koordinasi wilayah.',
          lokasi: 'Ruang Rapat Senat • Besok, 15:00 WIB', urgensi: 'Sedang',
          target_selesai: 'Besok, 15:00 WIB', pic: 'Siti Aminah (Admin Surat)',
          status: 'Ditinjau', konflik_info: '',
          catatan_keputusan: '', created_at: '2026-12-03T09:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0121', no_agenda: 'AG-0121', jenis_layanan: 'Permintaan Desain',
          kategori: 'Media', pemohon: 'Dr. Hendra Wijaya', email_pemohon: 'ft@kampus.ac.id',
          unit: 'Fakultas Teknik', judul: 'Poster & Banner Kuliah Umum AI',
          deskripsi: 'Desain poster feed Instagram, banner panggung 4x2m, dan sertifikat digital.',
          lokasi: 'Studio Media', urgensi: 'Sedang',
          target_selesai: '2026-12-06', pic: 'Rina Setiawati (Staf Media)',
          status: 'Diproses', konflik_info: '', catatan_keputusan: 'Brief disetujui.', created_at: '2026-12-02T08:00:00Z'
        },
        {
          no_tiket: 'SH-2026-0115', no_agenda: 'AG-0115', jenis_layanan: 'Publikasi Berita',
          kategori: 'Humas', pemohon: 'Prof. Budi Santoso', email_pemohon: 'lppm@kampus.ac.id',
          unit: 'LPPM', judul: 'Rilis Prestasi Panel Surya Riset Nasional',
          deskripsi: 'Publikasi press release ke media nasional dan portal kampus.',
          lokasi: 'Portal Kampus', urgensi: 'Rendah',
          target_selesai: '2026-12-01', pic: 'Ahmad Fauzi (Staf Humas)',
          status: 'Disetujui', konflik_info: '', catatan_keputusan: 'Sudah terbit & dikutip 14 media.', created_at: '2026-11-30T07:00:00Z'
        }
      ],
      fasilitas: [
        { id: 'FAS-01', nama: 'Aula Utama', jenis: 'Ruangan', kapasitas: 500, jumlah_unit: 1, lokasi: 'Gedung Utama Lt. 1', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-02', nama: 'Ruang Sidang B-101', jenis: 'Ruangan', kapasitas: 60, jumlah_unit: 1, lokasi: 'Gedung B Lt. 1', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-03', nama: 'Ruang Rapat Senat', jenis: 'Ruangan', kapasitas: 40, jumlah_unit: 1, lokasi: 'Gedung Rektorat Lt. 2', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-04', nama: 'Lab Komputer Terpadu', jenis: 'Ruangan', kapasitas: 80, jumlah_unit: 1, lokasi: 'Gedung C Lt. 2', status: 'Tersedia', jeda_menit: 30 },
        { id: 'FAS-05', nama: 'Mikrofon Nirkabel', jenis: 'Peralatan', kapasitas: 0, jumlah_unit: 2, lokasi: 'Gudang AV', status: '1/2 Tersedia', jeda_menit: 15 },
        { id: 'FAS-06', nama: 'Proyektor Laser 4K', jenis: 'Peralatan', kapasitas: 0, jumlah_unit: 3, lokasi: 'Gudang AV', status: 'Tersedia', jeda_menit: 15 }
      ],
      booking: [
        { id: 'BKG-001', no_agenda: 'AG-0101', fasilitas: 'Aula Utama', peralatan: 'Sound System', hari: 'Senin', tanggal: '2026-12-07', slot_jam: '08:00 - 10:00', pemohon: 'Fakultas Teknik', unit: 'Fakultas Teknik', keperluan: 'Kuliah Umum Fakultas Teknik', status: 'Disetujui' },
        { id: 'BKG-002', no_agenda: 'AG-0104', fasilitas: 'Aula Utama', peralatan: 'Mikrofon Nirkabel', hari: 'Rabu', tanggal: '2026-12-09', slot_jam: '08:00 - 10:00', pemohon: 'Rektorat', unit: 'Rektorat', keperluan: 'Kegiatan Internal Pimpinan', status: 'Kegiatan Internal' },
        { id: 'BKG-003', no_agenda: 'AG-0128', fasilitas: 'Aula Utama', peralatan: 'Mikrofon Nirkabel', hari: 'Jumat', tanggal: '2026-12-11', slot_jam: '08:00 - 10:00', pemohon: 'Raka Pratama', unit: 'BEM', keperluan: 'Seminar Karier', status: 'Menunggu' },
        { id: 'BKG-004', no_agenda: 'AG-0108', fasilitas: 'Aula Utama', peralatan: '-', hari: 'Kamis', tanggal: '2026-12-10', slot_jam: '10:30 - 12:30', pemohon: 'Tim Sarpras', unit: 'Sarpras', keperluan: 'Sterilisasi & Cek Audio', status: 'Pemeliharaan' },
        { id: 'BKG-005', no_agenda: 'AG-0112', fasilitas: 'Aula Utama', peralatan: 'Proyektor', hari: 'Rabu', tanggal: '2026-12-09', slot_jam: '10:30 - 12:30', pemohon: 'UKM Expo', unit: 'Kemahasiswaan', keperluan: 'Expo Inovasi Mahasiswa', status: 'Disetujui' },
        { id: 'BKG-006', no_agenda: 'AG-0119', fasilitas: 'Aula Utama', peralatan: 'Sound System', hari: 'Selasa', tanggal: '2026-12-08', slot_jam: '13:30 - 15:30', pemohon: 'Fakultas Ekonomi', unit: 'Fakultas Ekonomi', keperluan: 'Simposium Ekonomi Digital', status: 'Disetujui' },
        { id: 'BKG-007', no_agenda: 'AG-0122', fasilitas: 'Ruang Sidang B-101', peralatan: 'Mikrofon Nirkabel', hari: 'Senin', tanggal: '2026-12-07', slot_jam: '13:30 - 15:30', pemohon: 'BEM', unit: 'BEM', keperluan: 'Seminar Karier (BEM)', status: 'Menunggu' }
      ],
      konten: [
        { id: 'KNT-001', judul: 'Highlight Wisuda Periode II 2026', jenis: 'Instagram Reels', kanal: 'Instagram', hari: 14, tgl_publikasi: '14 Des 2026', jam_publikasi: '14:00 WIB', pic: 'Rina Setiawati', status_alur: 'Siap Publikasi', brief: 'Video recap 60 detik momen prosesi wisuda dan wawancara lulusan terbaik.', caption: 'Selamat kepada seluruh wisudawan dan wisudawati Periode II! Langkah baru dimulai hari ini untuk terus berkarya dan membawa perubahan positif bagi bangsa.', hashtag: '#Wisuda2026 #KampusUnggul #SIMHUMAS #BanggaAlmamater', reach: 342800, engagement: 31420 },
        { id: 'KNT-002', judul: 'Tips Lolos Beasiswa Unggulan', jenis: 'TikTok Short', kanal: 'TikTok', hari: 13, tgl_publikasi: '13 Des 2026', jam_publikasi: '16:30 WIB', pic: 'Dimas Aditya', status_alur: 'Siap Publikasi', brief: 'Carousel & video edukasi syarat beasiswa pascasarjana gelombang II.', caption: 'Mau daftar Beasiswa Unggulan? Cek 5 berkas wajib dan tips wawancara langsung dari penerima beasiswa!', hashtag: '#BeasiswaUnggulan #InfoKampus #SIMHUMAS', reach: 218500, engagement: 17910 },
        { id: 'KNT-003', judul: 'Rilis Berita Inovasi Energi Surya', jenis: 'Artikel Portal', kanal: 'Website', hari: 14, tgl_publikasi: '14 Des 2026', jam_publikasi: '19:00 WIB', pic: 'Bagus Pratama', status_alur: 'Menunggu Persetujuan', brief: 'Liputan mendalam tim riset Fakultas Teknik peraih penghargaan nasional.', caption: 'Tim peneliti Fakultas Teknik meluncurkan purwarupa panel surya efisiensi tinggi untuk gedung kampus hijau.', hashtag: '#RisetKampus #EnergiHijau #SIMHUMAS', reach: 94200, engagement: 4850 },
        { id: 'KNT-004', judul: 'Profil Fakultas & Sarana Riset', jenis: 'YouTube Video', kanal: 'YouTube', hari: 15, tgl_publikasi: '15 Des 2026', jam_publikasi: '10:00 WIB', pic: 'Nadia Kusuma', status_alur: 'Dalam Pengerjaan', brief: 'Video profil berdurasi 5 menit menampilkan laboratorium terpadu dan perpustakaan.', caption: 'Kenali lebih dekat fasilitas pembelajaran modern dan laboratorium riset unggulan di kampus kita.', hashtag: '#ProfilKampus #TransformasiDigital', reach: 164300, engagement: 11830 },
        { id: 'KNT-005', judul: 'Info Pendaftaran Mahasiswa Baru', jenis: 'Carousel Grafis', kanal: 'Facebook', hari: 16, tgl_publikasi: '16 Des 2026', jam_publikasi: '11:00 WIB', pic: 'Rina Setiawati', status_alur: 'Siap Publikasi', brief: 'Jadwal seleksi jalur prestasi & reguler TA 2027.', caption: 'Pendaftaran Mahasiswa Baru resmi dibuka! Segera lengkapi berkas melalui portal admisi resmi kampus.', hashtag: '#PMB2027 #KampusUnggul', reach: 97000, engagement: 3104 }
      ],
      berita: [
        { id: 'BRT-001', judul: 'Inovasi Panel Surya Kampus Raih Penghargaan Riset Nasional', kategori: 'Press Release', ringkasan: 'Tim peneliti Fakultas Teknik meluncurkan purwarupa panel surya efisiensi tinggi untuk gedung perkuliahan ramah lingkungan.', penulis: 'Ahmad Fauzi', unit: 'Humas', media_mengutip: 14, status: 'Terbit', tgl_terbit: '12 Des 2026' },
        { id: 'BRT-002', judul: 'Penandatanganan MoU Pertukaran Mahasiswa dengan 5 Universitas Asia', kategori: 'Kerja Sama', ringkasan: 'Program mobilitas akademik semester ganjil membuka kuota 120 mahasiswa lintas fakultas.', penulis: 'Siti Aminah', unit: 'Humas', media_mengutip: 0, status: 'Ditinjau', tgl_terbit: '14 Des 2026' },
        { id: 'BRT-003', judul: 'Pembukaan Pendaftaran Beasiswa Unggulan Pascasarjana Gelombang II', kategori: 'Pengumuman', ringkasan: 'Menunggu verifikasi data kuota dari Biro Akademik sebelum didistribusikan ke media.', penulis: 'Biro Akademik', unit: 'Biro Akademik', media_mengutip: 0, status: 'Menunggu', tgl_terbit: '15 Des 2026' }
      ],
      kontak: [
        { id: 'KTK-01', nama: 'Hendra Kusuma', instansi: 'Kompas Edukasi', kategori: 'Media', jabatan: 'Redaktur Pendidikan', hp: '0812-8801-2233', email: 'hendra@kompas.example.com' },
        { id: 'KTK-02', nama: 'Dian Maharani', instansi: 'Tempo Kampus', kategori: 'Media', jabatan: 'Jurnalis Senior', hp: '0813-7721-9044', email: 'dian@tempo.example.com' },
        { id: 'KTK-03', nama: 'Ir. Bambang Wibowo', instansi: 'PT Energi Nusantara', kategori: 'Mitra', jabatan: 'VP CSR & Kemitraan', hp: '0811-9023-4411', email: 'bambang@energi.example.com' },
        { id: 'KTK-04', nama: 'Dr. Kartika Dewi', instansi: 'LLDIKTI Wilayah', kategori: 'Stakeholder', jabatan: 'Koordinator Humas', hp: '0812-3309-8871', email: 'kartika@lldikti.example.go.id' }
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
        { id: 'MNT-198', no_tiket: 'SH-2026-0132', judul: 'Perbaikan Jaringan WiFi', lokasi: 'Perpustakaan', kategori: 'Jaringan', urgensi: 'Tinggi', teknisi: 'Andi', status: 'Dalam Pengerjaan', estimasi_biaya: 300000, estimasi_selesai: 'Hari ini' },
        { id: 'MNT-201', no_tiket: 'SH-2026-0135', judul: 'Penggantian Lampu Panggung', lokasi: 'Aula Kampus', kategori: 'Listrik', urgensi: 'Sedang', teknisi: 'Budi', status: 'Dalam Pengerjaan', estimasi_biaya: 520000, estimasi_selesai: 'Besok' },
        { id: 'MNT-192', no_tiket: 'SH-2026-0118', judul: 'Perbaikan Keran Air', lokasi: 'Toilet Lantai 2', kategori: 'Sanitasi', urgensi: 'Rendah', teknisi: 'Andi', status: 'Selesai', estimasi_biaya: 120000, verifikasi_oleh: 'Kepala Unit Sarpras' }
      ],
      dam: [
        { id: 'DAM-01', kode: 'AST-F01', judul: 'Dokumentasi Prosesi Wisuda Sarjana Periode I', kategori: 'Bank Foto Kegiatan', kegiatan: 'Wisuda & Pengukuhan', tahun: 2026, format: 'JPG / RAW', ukuran: '42.8 MB', jumlah_item: '24 Foto Resolusi Tinggi', warna: '#0B2945' },
        { id: 'DAM-02', kode: 'AST-V02', judul: 'Aftermovie Dies Natalis Kampus ke-42 (4K)', kategori: 'Bank Video', kegiatan: 'Dies Natalis', tahun: 2026, format: 'MP4 (4K)', ukuran: '318.5 MB', jumlah_item: 'Durasi 03:45', warna: '#087E85' },
        { id: 'DAM-03', kode: 'AST-L03', judul: 'Paket Logo Resmi Kampus & Varian Monokrom', kategori: 'Logo Resmi Kampus', kegiatan: 'Identitas Institusi', tahun: 2025, format: 'SVG / EPS', ukuran: '14.2 MB', jumlah_item: 'Vektor & Transparan', warna: '#1E3A5F' },
        { id: 'DAM-04', kode: 'AST-T04', judul: 'Template Presentasi & Sertifikat Seminar Nasional', kategori: 'Template Desain', kegiatan: 'Seminar Nasional', tahun: 2026, format: 'PPTX / FIG', ukuran: '26.0 MB', jumlah_item: '18 Slide Master', warna: '#2E7D5B' },
        { id: 'DAM-05', kode: 'AST-B05', judul: 'Buku Panduan Identitas Visual (Brand Guidelines)', kategori: 'Brand Guidelines', kegiatan: 'Identitas Institusi', tahun: 2025, format: 'PDF', ukuran: '18.7 MB', jumlah_item: '64 Halaman', warna: '#5C6B7A' },
        { id: 'DAM-06', kode: 'AST-P06', judul: 'Arsip Poster & X-Banner Penerimaan Mahasiswa Baru', kategori: 'Arsip Poster & Banner', kegiatan: 'PMB 2026', tahun: 2026, format: 'AI / PDF', ukuran: '64.1 MB', jumlah_item: 'Siap Cetak CMYK', warna: '#775A00' }
      ],
      arsip: [
        { no_agenda: 'AG-0128', no_surat: '042/UN.12/KM/2026', jenis_surat: 'Balasan Tertaut', tiket_terkait: 'SH-2026-0128', perihal: 'Persetujuan Peminjaman Auditorium Utama untuk Seminar Nasional AI', organisasi: 'BEM Fakultas Teknik', penerima: 'Ketua BEM Fakultas Teknik (Raka Pratama)', kanal: 'Portal', status: 'Diterima', konfirmasi_hash: '#8F2A9C', tgl_terbit: '14 Des 2026, 10:24 WIB', tgl_konfirmasi: '14 Des 2026, 10:26 WIB' },
        { no_agenda: 'AG-0127', no_surat: '041/UN.12/PR/2026', jenis_surat: 'Surat Mandiri', tiket_terkait: '', perihal: 'Pemberitahuan Jadwal Pemeliharaan Jaringan Listrik Gedung A & B', organisasi: 'Seluruh Unit & Fakultas', penerima: 'Kepala Bagian Umum & Tata Usaha', kanal: 'Email', status: 'Diterima', konfirmasi_hash: '#3C71E0', tgl_terbit: '13 Des 2026, 15:10 WIB', tgl_konfirmasi: '13 Des 2026, 15:42 WIB' },
        { no_agenda: 'AG-0126', no_surat: '040/UN.12/KM/2026', jenis_surat: 'Balasan Tertaut', tiket_terkait: 'SH-2026-0110', perihal: 'Surat Tugas Pendampingan Lomba Karya Tulis Ilmiah Nasional', organisasi: 'UKM Penalaran & Riset', penerima: 'Pembina UKM Penalaran (Dr. Siti Aminah)', kanal: 'WhatsApp', status: 'Terkirim', konfirmasi_hash: '', tgl_terbit: '12 Des 2026, 09:05 WIB', tgl_konfirmasi: '' },
        { no_agenda: 'AG-0125', no_surat: '039/UN.12/TU/2026', jenis_surat: 'Surat Mandiri', tiket_terkait: '', perihal: 'Undangan Rapat Koordinasi Evaluasi Layanan Sarpras Triwulan IV', organisasi: 'Pimpinan Unit Kerja', penerima: 'Para Kepala Unit & Koordinator Lab', kanal: 'Portal', status: 'Diterima', konfirmasi_hash: '#9D14B2', tgl_terbit: '10 Des 2026, 14:00 WIB', tgl_konfirmasi: '10 Des 2026, 14:15 WIB' }
      ],
      pengadaan: [
        { id: 'PR-2026-084', kebutuhan: 'Proyektor Laser 4K Aula', unit: 'Unit Humas & Protokoler', jumlah: '2 Unit', estimasi_harga: 48000000, harga_terendah: 46500000, tahap: 'Verifikasi Kebutuhan', status: 'Menunggu', vendor_terpilih: 'PT Visi Kampus', rating: '4.9 • Garansi 2 Thn', faktur_no: '' },
        { id: 'PR-2026-083', kebutuhan: 'Kursi Ergonomis Ruang Rapat', unit: 'Biro Sarpras', jumlah: '25 Unit', estimasi_harga: 62500000, harga_terendah: 60000000, tahap: 'Persetujuan Pengadaan', status: 'Ditinjau', vendor_terpilih: 'CV Karya Furnitura', rating: '4.8 • Lead 7 Hari', faktur_no: '' },
        { id: 'PR-2026-081', kebutuhan: 'Kamera Mirrorless Liputan', unit: 'Media Center', jumlah: '3 Paket', estimasi_harga: 84000000, harga_terendah: 82500000, tahap: 'Status Pembelian', status: 'Disetujui', vendor_terpilih: 'PT Lensa Nusantara', rating: 'PO #PO-081 • Pengiriman', faktur_no: '' },
        { id: 'PR-2026-078', kebutuhan: 'Kertas A4 & Toner Printer', unit: 'Layanan Administrasi', jumlah: '150 Rim', estimasi_harga: 18750000, harga_terendah: 18750000, tahap: 'Arsip Nota & Faktur', status: 'Disetujui', vendor_terpilih: 'UD Sinar ATK', rating: 'Diterima & Diarsipkan', faktur_no: 'INV-2026-078' }
      ],
      vendor: [
        { id: 'VND-01', nama: 'PT Visi Kampus', bidang: 'Elektronik, Proyektor & Audio Visual Kampus', rating: 4.9, po_selesai: 14, status_kontrak: 'Aktif 2026' },
        { id: 'VND-02', nama: 'CV Karya Furnitura', bidang: 'Perabotan Ruang Kelas, Rapat & Kantor', rating: 4.8, po_selesai: 9, status_kontrak: 'Aktif 2026' },
        { id: 'VND-03', nama: 'PT Lensa Nusantara', bidang: 'Kamera, Lighting & Studio Produksi', rating: 4.9, po_selesai: 6, status_kontrak: 'Aktif 2026' }
      ],
      tugas: [
        { id: 'TGS-01', judul: 'Perbaikan AC ruang perkuliahan', bidang: 'Sarana & Prasarana', pic: 'Budi Santoso', deadline: 'Hari ini, 14:00', prioritas: 'Urgent', progres: 35, status: 'Dalam Proses' },
        { id: 'TGS-02', judul: 'Publikasi kegiatan wisuda', bidang: 'Media & Humas', pic: 'Rina Wijaya', deadline: 'Hari ini, 17:00', prioritas: 'Hari ini', progres: 80, status: 'Dalam Proses' },
        { id: 'TGS-03', judul: 'Finalisasi surat undangan Rektorat & Mitra', bidang: 'Humas', pic: 'Ahmad Fauzi', deadline: 'Besok, 10:00', prioritas: 'Urgent', progres: 60, status: 'Dalam Proses' },
        { id: 'TGS-04', judul: 'Editing video profil fakultas & sarpras', bidang: 'Media', pic: 'Dimas Pratama', deadline: '18 Des 2026', prioritas: 'Ditinjau', progres: 90, status: 'Ditinjau' },
        { id: 'TGS-05', judul: 'Stock opname aset Gedung Rektorat', bidang: 'Sarana & Prasarana', pic: 'Rina Kusuma', deadline: '10 Des 2026', prioritas: 'Normal', progres: 100, status: 'Selesai' }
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
        { id: 'KEG-03', nama: 'Expo Inovasi Mahasiswa', kategori: 'Media', tanggal: 'Kamis, 09:00 - 15:00', lokasi: 'Aula Serbaguna', status: 'Disetujui' }
      ],
      pengumuman: [
        { id: 'ANN-01', judul: 'Apresiasi Tim Sarpras & Media — Wisuda Periode II', penulis: 'Kepala Unit SIM-HUMAS', tanggal: '02 Des 2026', isi: 'Terima kasih atas koordinasi cepat tim Sarpras dan Media dalam menyiapkan panggung, dokumentasi 4K, dan publikasi serentak wisuda tanpa kendala teknis.', praise: 18 }
      ],
      users: [
        { id: 'USR-01', email: 'admin@kampus.ac.id', nim_nip: '19880101', nama: 'Super Admin SIM-HUMAS', peran: 'Super Admin', unit: 'Pusat Sistem', hp: '081200000001', status_aktif: true, last_login: 'Hari ini, 09:40' },
        { id: 'USR-02', email: 'kepala.unit@kampus.ac.id', nim_nip: '19790512', nama: 'Dr. Arif Wibowo', peran: 'Kepala Unit', unit: 'Unit Media, Humas & Sarpras', hp: '081200000002', status_aktif: true, last_login: 'Hari ini, 10:15' },
        { id: 'USR-03', email: 'rina.media@kampus.ac.id', nim_nip: '19940320', nama: 'Rina Setiawati', peran: 'Staf Media', unit: 'Media Center', hp: '081200000003', status_aktif: true, last_login: 'Hari ini, 08:50' },
        { id: 'USR-04', email: 'ahmad.humas@kampus.ac.id', nim_nip: '19910815', nama: 'Ahmad Fauzi', peran: 'Staf Humas', unit: 'Humas Center', hp: '081200000004', status_aktif: true, last_login: 'Kemarin' },
        { id: 'USR-05', email: 'rina.sarpras@kampus.ac.id', nim_nip: '19901105', nama: 'Rina Kusuma', peran: 'Staf Sarpras', unit: 'Sarpras', hp: '081200000005', status_aktif: true, last_login: 'Hari ini, 09:05' },
        { id: 'USR-06', email: 'andi.teknisi@kampus.ac.id', nim_nip: '19950214', nama: 'Andi Saputra', peran: 'Teknisi', unit: 'Pemeliharaan', hp: '081200000006', status_aktif: true, last_login: 'Hari ini, 07:45' },
        { id: 'USR-07', email: 'budi.dosen@kampus.ac.id', nim_nip: '19840710', nama: 'Budi Santoso, S.Kom', peran: 'Dosen & Tendik', unit: 'Fakultas Teknik', hp: '081200000007', status_aktif: true, last_login: 'Kemarin' },
        { id: 'USR-08', email: 'raka.mhs@student.kampus.ac.id', nim_nip: '2023101045', nama: 'Raka Pratama', peran: 'Mahasiswa', unit: 'BEM Fakultas Teknik', hp: '081200000008', status_aktif: true, last_login: 'Hari ini, 10:02' },
        { id: 'USR-09', email: 'warek2@kampus.ac.id', nim_nip: '19680901', nama: 'Prof. Dr. Rahmat Hidayat', peran: 'Pimpinan Kampus', unit: 'Rektorat', hp: '081200000009', status_aktif: true, last_login: '2 hari lalu' }
      ],
      logs: [
        { timestamp: '2026-12-03 10:15', email: 'kepala.unit@kampus.ac.id', peran: 'Kepala Unit', aksi: 'LOGIN', modul: 'AUTH', target_id: 'USR-02', detail: 'Masuk portal' },
        { timestamp: '2026-12-03 09:50', email: 'raka.mhs@student.kampus.ac.id', peran: 'Mahasiswa', aksi: 'CREATE', modul: 'TIKET', target_id: 'SH-2026-0128', detail: 'Peminjaman Ruang Sidang B-101' },
        { timestamp: '2026-12-03 09:12', email: 'rina.sarpras@kampus.ac.id', peran: 'Staf Sarpras', aksi: 'UPDATE', modul: 'INVENTARIS', target_id: 'INV-2026-004', detail: 'Status kondisi -> Rusak Sedang' }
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
      const raw = localStorage.getItem(NS + key);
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

  let _session = loadJSON('session', {
    token: 'demo-local-token',
    user: {
      id: 'USR-02',
      email: 'kepala.unit@kampus.ac.id',
      nim_nip: '19790512',
      nama: 'Kepala Unit',
      role: 'Kepala Unit',
      unit: 'Unit Media, Humas & Sarpras'
    }
  });

  const _listeners = [];

  window.Store = {
    ROLES_LIST: ROLES_LIST,
    get data() { return _state; },
    get session() { return _session; },
    get user() { return _session ? _session.user : null; },
    get token() { return _session ? _session.token : ''; },

    setSession: function (sess) {
      _session = sess;
      saveJSON('session', sess);
      this.emit('auth');
    },

    logout: function () {
      _session = null;
      localStorage.removeItem(NS + 'session');
      this.emit('auth');
    },

    switchRoleDemo: function (role) {
      const found = _state.users.find(function (u) { return u.peran === role; }) || _state.users[0];
      this.setSession({
        token: 'demo-' + Date.now(),
        user: {
          id: found.id,
          email: found.email,
          nim_nip: found.nim_nip,
          nama: found.nama,
          role: found.peran,
          unit: found.unit
        }
      });
    },

    canAccess: function (route) {
      const u = this.user;
      if (!u) return ['beranda', 'servicedesk', 'login', 'booking'].indexOf(route) > -1;
      const list = ROLE_ACCESS[u.role] || [];
      return list.indexOf('*') > -1 || list.indexOf(route) > -1;
    },

    // Merge server bootstrap tanpa merusak UI jika hash sama (Prinsip 2 SWR)
    mergeBootstrap: function (boot) {
      if (!boot || typeof boot !== 'object') return false;
      const before = JSON.stringify(_state);
      Object.keys(boot).forEach(function (k) {
        if (boot[k] !== undefined && boot[k] !== null) {
          if (Array.isArray(boot[k]) && boot[k].length === 0 && Array.isArray(_state[k]) && _state[k].length > 0 && !window.API.isLive) {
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

    // Optimistic mutation instan (< 2ms)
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
