/**
 * ============================================================================
 * SIM-HUMAS — Interactive Spotlight Onboarding Tour & PWA Installer (HUMAS IAIHM)
 * ============================================================================
 * - Tour Publik: tampil otomatis saat pertama kali membuka web SIM-HUMAS.
 * - Tour Staf Media & Humas: tampil terus setiap buka web sampai mencentang "Saya sudah paham".
 * - Tour Staf Sarpras: tampil terus setiap buka web sampai mencentang "Saya sudah paham".
 */
(function () {
  let _activeTour = null;
  let _stepIdx = 0;
  let _deferredPrompt = null;

  // Tangkap event install PWA (Chrome / Edge / Android)
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    _deferredPrompt = e;
    const btn = document.getElementById('btnInstallPwaNav');
    if (btn) btn.style.display = 'inline-flex';
    if (window.SimTour && typeof SimTour.checkMobilePwaGate === 'function' && document.getElementById('mobilePwaGate')) {
      SimTour.checkMobilePwaGate();
    }
  });

  window.addEventListener('appinstalled', function () {
    _deferredPrompt = null;
    try { localStorage.setItem('simhumas:pwa_installed', '1'); } catch (_) {}
    if (window.SimTour && typeof SimTour.checkMobilePwaGate === 'function') {
      SimTour.checkMobilePwaGate();
    }
  });

  // Bersihkan parameter _upd dari URL setelah reload update PWA
  try {
    if (location.search && /[?&]_upd=/.test(location.search) && window.history && history.replaceState) {
      history.replaceState(null, '', location.pathname + (location.hash || ''));
    }
  } catch (_) {}

  const CLIENT_SW_VER = 'humas-iaihm-v203';

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    const hadController = !!navigator.serviceWorker.controller;
    let _swReloading = false;
    const triggerSwReload = function () {
      if (_swReloading) return;
      try {
        const lastReload = Number(sessionStorage.getItem('simhumas_sw_reloaded_at') || 0);
        if (Date.now() - lastReload < 10000) return;
        sessionStorage.setItem('simhumas_sw_reloaded_at', String(Date.now()));
      } catch (_) {}
      _swReloading = true;
      const doReload = async function () {
        if (window.App && App.toast) App.toast('Pembaruan aplikasi tersedia, memuat versi terbaru...', 'info');
        try {
          if (window.caches && caches.keys) {
            const ks = await caches.keys();
            await Promise.all(ks.map(function (k) { return caches.delete(k); }));
          }
        } catch (_) {}
        setTimeout(function () {
          location.replace(location.pathname + '?_upd=' + Date.now() + (location.hash || ''));
        }, 350);
      };
      if (document.querySelector('.modal-backdrop.open')) {
        const waitModal = setInterval(function () {
          if (!document.querySelector('.modal-backdrop.open')) {
            clearInterval(waitModal);
            doReload();
          }
        }, 600);
      } else {
        doReload();
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) triggerSwReload();
    });
    navigator.serviceWorker.addEventListener('message', function (ev) {
      if (ev.data && ev.data.type === 'SW_UPDATED' && hadController) triggerSwReload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        window.__swReg = reg;
        let lastChk = 0;
        const activateWaiting = function () {
          if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        };
        const checkUpdateNow = function () {
          const now = Date.now();
          if (now - lastChk < 10000) return;
          lastChk = now;
          reg.update().catch(function () {});
          activateWaiting();
          fetch('./sw.js?t=' + now, { cache: 'no-store' }).then(function (r) {
            return r && r.ok ? r.text() : '';
          }).then(function (txt) {
            const m = txt && txt.match(/SW_VERSION\s*=\s*['"]([^'"]+)['"]/);
            if (m && m[1] && m[1] !== CLIENT_SW_VER) {
              try {
                if (sessionStorage.getItem('simhumas_sw_ver_reloaded') === m[1]) return;
                sessionStorage.setItem('simhumas_sw_ver_reloaded', m[1]);
              } catch (_) {}
              triggerSwReload();
            }
          }).catch(function () {});
        };
        activateWaiting();
        reg.addEventListener('updatefound', function () {
          const nw = reg.installing;
          if (nw) {
            nw.addEventListener('statechange', function () {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                activateWaiting();
              }
            });
          }
        });
        checkUpdateNow();
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible') checkUpdateNow();
        });
        window.addEventListener('pageshow', checkUpdateNow);
        window.addEventListener('focus', checkUpdateNow);
        window.addEventListener('hashchange', checkUpdateNow);
        setInterval(function () {
          if (document.visibilityState === 'visible') checkUpdateNow();
        }, 25000);
      }).catch(function () {});
    });
  }

  const TOURS = {
    public: {
      id: 'public',
      requireUnderstandCheck: false,
      steps: [
        {
          selector: null,
          title: 'Selamat datang di SIM-HUMAS! 👋',
          body: 'Ikuti tur singkat (±1 menit) untuk mengenal letak & fungsi menu di Portal HUMAS IAIHM. Kami akan menyorot tiap bagiannya langsung di layar Anda.'
        },
        {
          selector: '#serviceCardsGrid, #layananTersediaSec, .hero-actions',
          title: 'Layanan Utama Kampus 🏛️',
          body: 'Pilih langsung layanan yang Anda butuhkan: Peminjaman Ruangan, Peminjaman Barang, Pengajuan Barang (Dosen/Tendik), Laporan Kerusakan, Publikasi Berita, atau Dokumentasi/Kerjasama.'
        },
        {
          selector: '#desktopNav .nav-drop-btn, .mb-item[data-nav="ajukan"], .hero-actions a[href="#/ajukan"]',
          title: 'Ajukan Layanan Online 📝',
          body: 'Isi formulir pengajuan dengan cepat. Untuk peminjaman ruangan, sistem otomatis mengecek ketersediaan ruangan agar tidak terjadi jadwal bentrok.'
        },
        {
          selector: '#desktopNav a[href="#/lacak-tiket"], .mb-item[data-nav="lacak-tiket"], .hero-actions a[href="#/lacak-tiket"]',
          title: 'Lacak Tiket & QR Resmi 🔍',
          body: 'Pantau status pengajuan Anda secara real-time (Diproses, Revisi, Disetujui). Setelah disetujui, QR Tiket resmi siap diunduh & notifikasi otomatis masuk ke WhatsApp Anda.'
        },
        {
          selector: '#authArea a, #authArea button, .mb-item[data-nav="login"], .mb-item[data-nav="profil"]',
          title: 'Masuk / Daftar Akun Civitas 👤',
          body: 'Login menggunakan Email atau Google untuk menyimpan riwayat pengajuan Anda. Dosen/Tendik diverifikasi admin, sedangkan Mahasiswa & Eksternal langsung aktif.'
        },
        {
          selector: '#btnPedomanPublikHero',
          title: 'Baca Pedoman Publik Sebelum Menggunakan Layanan 📖',
          body: 'Klik tombol "Pedoman Publik (PDF)" untuk membaca alur lengkap, syarat berkas, hak akses (Mahasiswa/ORMAWA, Dosen/Tendik, Eksternal), dan cara pemasangan di HP sebelum mengajukan layanan.'
        },
        {
          selector: null,
          title: 'Pasang Aplikasi HUMAS IAIHM di HP 📱',
          body: 'Anda bisa memasang web ini di layar beranda HP dengan ikon biru-putih "HUMAS IAIHM" agar lebih cepat diakses seperti aplikasi resmi.',
          showInstallBtn: true
        }
      ]
    },

    media: {
      id: 'media',
      requireUnderstandCheck: true,
      steps: [
        {
          selector: null,
          title: 'Selamat Datang, Tim Media & Humas! 🎬',
          body: 'Anda telah diangkat menjadi bagian dari Tim Media & Humas IAIHM. Kami akan mengenalkan seluruh menu sidebar Anda satu per satu. Tur ini akan terus muncul hingga Anda mencentang "Saya sudah paham".'
        },
        {
          selector: '#adminSidebar a[href="#/media"], #mobileDrawerLinks a[href="#/media"], .mb-item[data-nav="media"]',
          openDrawerOnMobile: true,
          title: '1. Dashboard Media & Progres Tim 📊',
          body: 'Pantau ringkasan progres konten, deadline terdekat, prioritas kerja, serta tabel perkembangan seluruh anggota tim (Sumbang Ide, Kehadiran, hingga frekuensi masuk web).'
        },
        {
          selector: '#adminSidebar a[href="#/media-kalender"], #mobileDrawerLinks a[href="#/media-kalender"], .mb-item[data-nav="media-kalender"]',
          openDrawerOnMobile: true,
          title: '2. Kalender Konten & Produksi 📅',
          body: 'Buat draf konten, pilih kolaborator (Project Bersama), unggah preview desain/gambar, dan ubah status menjadi "Siap Review" agar Koordinator & Admin mendapat notifikasi WA otomatis.'
        },
        {
          selector: '#adminSidebar a[href="#/media-toolkit"], #mobileDrawerLinks a[href="#/media-toolkit"], .mb-item[data-nav="media-toolkit"]',
          openDrawerOnMobile: true,
          title: '3. Content Toolkit 🎨',
          body: 'Panduan brand voice resmi kampus, rencana konten bulanan, serta alat bantu produksi konten agar konsisten dengan identitas IAIHM.'
        },
        {
          selector: '#adminSidebar a[href="#/ai-assistant"], #mobileDrawerLinks a[href="#/ai-assistant"]',
          openDrawerOnMobile: true,
          title: '4. AI Asisten Media ✨',
          body: 'Room chat AI khusus untuk membantu riset caption, naskah reels, dan ide berita. Bisa kirim foto, file, atau paste screenshot, dan riwayat chat tersimpan khusus per akun.'
        },
        {
          selector: '#adminSidebar a[href="#/media-campaign"], #mobileDrawerLinks a[href="#/media-campaign"]',
          openDrawerOnMobile: true,
          title: '5. Manajemen Campaign 🚩',
          body: 'Kelola program kampanye tematik (seperti PMB, Wisuda, Event Besar), lengkap dengan target konten, brand/akun, dan pembagian tim PIC.'
        },
        {
          selector: '#adminSidebar a[href="#/media-ideas"], #mobileDrawerLinks a[href="#/media-ideas"]',
          openDrawerOnMobile: true,
          title: '6. Bank Ideas (Sumbang Ide) 💡',
          body: 'Kumpulkan ide konten kreatif Anda di sini. Setiap ide yang dipilih & dijadikan konten otomatis memberi poin kolaborasi kepada Anda sebagai pengusul ide!'
        },
        {
          selector: '#adminSidebar a[href="#/dam"], #mobileDrawerLinks a[href="#/dam"]',
          openDrawerOnMobile: true,
          title: '7. Resources & Digital Asset (DAM) 📂',
          body: 'Simpan AI prompt, catatan copywriting, serta link Google Drive Bank Foto Kampus/Mahasiswa, Bank Video, Bank Logo, dan Template Desain per Prodi/Ormawa.'
        },
        {
          selector: '#adminSidebar a[href="#/analytics"], #mobileDrawerLinks a[href="#/analytics"], .mb-item[data-nav="analytics"]',
          openDrawerOnMobile: true,
          title: '8. Media Analytics 📈',
          body: 'Catat dan pantau metrik performa konten (Reach, Likes, Engagement Rate), tren bulanan, serta ekspor laporan evaluasi media.'
        },
        {
          selector: '#adminSidebar a[href="#/humas"], #mobileDrawerLinks a[href="#/humas"]',
          openDrawerOnMobile: true,
          title: '9. Humas Center & Berita Kampus 📣',
          body: 'Kelola publikasi berita resmi kampus, database kontak media/mitra, dan agenda kegiatan kehumasan (otomatis mengirim pengingat WA H-1 pukul 12.00 WIB).'
        }
      ]
    },

    sarpras: {
      id: 'sarpras',
      requireUnderstandCheck: true,
      steps: [
        {
          selector: null,
          title: 'Selamat Datang, Tim Sarana & Prasarana! 🏛️',
          body: 'Anda telah diberikan akses Workspace Sarpras. Kami akan mengenalkan seluruh menu sidebar Sarpras satu per satu. Tur ini akan terus muncul hingga Anda mencentang "Saya sudah paham".'
        },
        {
          selector: '#adminSidebar a[href="#/inventaris"], #mobileDrawerLinks a[href="#/inventaris"], .mb-item[data-nav="inventaris"]',
          openDrawerOnMobile: true,
          title: '1. Inventaris, Kamera AI & Stock Opname 📦',
          body: 'Catat aset tiap ruangan/kelas (bisa pakai Kamera AI otomatis + isi Jumlah Unit/Qty). Gunakan "+ Ruang" untuk barang sejenis di ruangan lain, dan lakukan Stock Opname per ruangan.'
        },
        {
          selector: '#adminSidebar a[href="#/booking"], #mobileDrawerLinks a[href="#/booking"], .mb-item[data-nav="booking"]',
          openDrawerOnMobile: true,
          title: '2. Kalender Jadwal Ruangan Bulanan 📆',
          body: 'Pantau seluruh jadwal pemakaian ruangan selama 1 bulan penuh dalam kotak kalender rapi. Sistem otomatis mencegah pengajuan ganda di jam & ruangan yang sama.'
        },
        {
          selector: '#adminSidebar a[href="#/kelola-fasilitas"], #mobileDrawerLinks a[href="#/kelola-fasilitas"], .mb-item[data-nav="kelola-fasilitas"]',
          openDrawerOnMobile: true,
          title: '3. Kelola Fasilitas, Lantai & QR KIR 🚪',
          body: 'Kelola master ruangan per Lantai 1/2/3, pantau Nilai Aset Ruangan, atur Stok Unit Layak Pakai (+ / -) untuk peralatan pinjaman, serta cetak QR KIR resmi (1 lembar A4) untuk pintu kelas.'
        },
        {
          selector: '#adminSidebar a[href="#/maintenance"], #mobileDrawerLinks a[href="#/maintenance"], .mb-item[data-nav="maintenance"]',
          openDrawerOnMobile: true,
          title: '4. Papan Pemeliharaan & Perbaikan 🔧',
          body: 'Tindak lanjuti laporan kerusakan fasilitas kampus dari tahap Laporan Masuk, Dalam Pengerjaan, hingga Selesai.'
        },
        {
          selector: '#adminSidebar a[href="#/procurement"], #mobileDrawerLinks a[href="#/procurement"]',
          openDrawerOnMobile: true,
          title: '5. Pengadaan Barang (6 Tahap) 🛒',
          body: 'Kelola pengajuan pengadaan barang secara transparan: unggah surat pengajuan di Tahap 3 dan nota pembelian di Tahap 5 untuk divalidasi Kepala Unit.'
        },
        {
          selector: '#adminSidebar a[href="#/tiket"], #mobileDrawerLinks a[href="#/tiket"], .mb-item[data-nav="tiket"]',
          openDrawerOnMobile: true,
          title: '6. Verifikasi Tiket Peminjaman 🎫',
          body: 'Proses pengajuan peminjaman ruangan & barang. Saat disetujui/revisi/dibatalkan, pemohon otomatis menerima notifikasi WhatsApp & QR Tiket.'
        },
        {
          selector: '#adminSidebar a[href="#/verifikasi"], #mobileDrawerLinks a[href="#/verifikasi"]',
          openDrawerOnMobile: true,
          title: '7. Verifikasi Kartu & QR Scanner 📷',
          body: 'Scan QR Tiket peminjaman, QR Kartu Civitas, maupun QR KIR pintu ruangan langsung menggunakan kamera HP Anda.'
        }
      ]
    },
    pimpinan: {
      id: 'pimpinan',
      requireUnderstandCheck: true,
      steps: [
        {
          selector: null,
          title: 'Selamat Datang di Dashboard Pimpinan! 🏛️',
          body: 'Anda memiliki akses penuh memantau seluruh layanan, media, aset, dan laporan SIM-HUMAS (default Mode Baca-Saja agar data aman, dan dapat dibuka penuh oleh Admin Darurat). Mari kenali fitur Dashboard dan seluruh menu Sidebar.'
        },
        {
          selector: '#admPintuGrid',
          openDrawerOnMobile: false,
          title: '1. Kartu Pantau 3-in-1 & SLA 📊',
          body: 'Pantau jumlah permohonan aktif dari 3 pintu (Mahasiswa, Dosen/Tendik, Tamu Eksternal) beserta Peringatan SLA secara real-time. Klik kartu mana saja untuk memfilter antrean.'
        },
        {
          selector: '#admHeroActions',
          openDrawerOnMobile: false,
          title: '2. Tombol Aksi Cepat Dashboard ⚡',
          body: 'Buka Ruang Keputusan untuk melihat antrean persetujuan, Pengaturan Sistem, atau tombol Tur Panduan ini kapan saja.'
        },
        {
          selector: '#admModulGrid',
          openDrawerOnMobile: false,
          title: '3. Pintasan Semua Modul Wewenang 🧩',
          body: 'Akses cepat ke seluruh modul kerja unit (Tiket, Media Center, Humas, Inventaris, Kalender Ruangan, Laporan PDF, hingga KPI Staf) langsung dari halaman utama.'
        },
        {
          selector: '#adminSidebar a[href="#/admin-dashboard"], #mobileDrawerLinks a[href="#/admin-dashboard"]',
          openDrawerOnMobile: true,
          title: '4. Sidebar: Pusat Pantau Eksekutif 📌',
          body: 'Menu sidebar di kiri (atau ikon menu di HP) selalu tersedia untuk berpindah antar modul dengan cepat.'
        },
        {
          selector: '#adminSidebar a[href="#/dasbor"], #mobileDrawerLinks a[href="#/dasbor"]',
          openDrawerOnMobile: true,
          title: '5. Sidebar: Ruang Keputusan & Tiket 🎫',
          body: 'Pantau seluruh pengajuan peminjaman ruangan, persetujuan kegiatan, status verifikasi tiket, dan progres tindak lanjut staf.'
        },
        {
          selector: '#adminSidebar a[href="#/media"], #mobileDrawerLinks a[href="#/media"]',
          openDrawerOnMobile: true,
          title: '6. Sidebar: Media Center & Humas 📣',
          body: 'Awasi progres produksi konten media, jadwal kalender editorial, bank ide kreatif, rilis berita resmi kampus, dan analitik performa media.'
        },
        {
          selector: '#adminSidebar a[href="#/inventaris"], #mobileDrawerLinks a[href="#/inventaris"]',
          openDrawerOnMobile: true,
          title: '7. Sidebar: Inventaris, Kalender & Fasilitas 🏢',
          body: 'Pantau nilai aset kampus, kondisi barang (Baik/Rusak), daftar ruangan per lantai (1/2/3), QR KIR tiap kelas, pemeliharaan, dan kalender pemakaian ruangan.'
        },
        {
          selector: '#adminSidebar a[href="#/manajemen"], #mobileDrawerLinks a[href="#/manajemen"]',
          openDrawerOnMobile: true,
          title: '8. Sidebar: Tugas, KPI & E-Arsip ✅',
          body: 'Tinjau capaian KPI seluruh staf, daftar pekerjaan mendesak, anggaran unit, serta arsip dokumen resmi.'
        },
        {
          selector: '#adminSidebar a[href="#/laporan"], #mobileDrawerLinks a[href="#/laporan"]',
          openDrawerOnMobile: true,
          title: '9. Sidebar: Laporan Eksekutif PDF 📄',
          body: 'Unduh laporan eksekutif lengkap dalam format PDF profesional atau Excel kapan saja untuk bahan rapat pimpinan dan audit lembaga.'
        }
      ]
    }
  };

  function getStaffStorageKey(tourId) {
    const email = (window.Store && Store.user && Store.user.email) ? String(Store.user.email).toLowerCase() : 'anon';
    return 'simhumas_tour_' + tourId + '_understood_' + email;
  }

  function ensureDom() {
    let root = document.getElementById('simTourOverlay');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'simTourOverlay';
    root.innerHTML = `
      <div id="simTourBackdrop"></div>
      <div id="simTourSpotlight"></div>
      <div id="simTourCard" role="dialog" aria-modal="true">
        <div class="sim-tour-top">
          <span id="simTourStepLbl">LANGKAH 1 DARI 6</span>
          <div id="simTourDots" class="sim-tour-dots"></div>
        </div>
        <h3 id="simTourTitle"></h3>
        <p id="simTourBody"></p>
        <div id="simTourInstallWrap" style="display:none;margin-bottom:12px;">
          <button type="button" class="btn btn-gold btn-sm" style="width:100%;" onclick="SimTour.installPwa()">📲 Pasang Aplikasi HUMAS IAIHM Sekarang</button>
        </div>
        <label id="simTourUnderstandWrap" class="sim-tour-check" style="display:none;">
          <input type="checkbox" id="simTourUnderstandChk" />
          <span>Saya sudah paham, jangan tampilkan tur ini lagi</span>
        </label>
        <div class="sim-tour-foot">
          <button type="button" class="sim-tour-skip" onclick="SimTour.close(false)">Lewati</button>
          <div style="display:flex;gap:8px;">
            <button type="button" id="simTourPrevBtn" class="sim-tour-btn-sec" onclick="SimTour.prev()">← Kembali</button>
            <button type="button" id="simTourNextBtn" class="sim-tour-btn-pri" onclick="SimTour.next()">Mulai Tur</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    window.addEventListener('resize', positionCurrentStep);
    window.addEventListener('scroll', positionCurrentStep, true);
    return root;
  }

  function isElementReallyVisible(el) {
    if (!el) return false;
    if (el.closest('.mobile-drawer:not(.open), .drawer:not(.open), .dropdown-menu')) return false;
    let cur = el;
    while (cur && cur !== document.body) {
      const st = window.getComputedStyle(cur);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      cur = cur.parentElement;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return false;
    if (r.right <= 0 || r.left >= window.innerWidth) return false;
    return true;
  }

  function findVisibleTarget(selector) {
    if (!selector) return null;
    const sels = selector.split(',').map(s => s.trim()).filter(Boolean);
    for (let i = 0; i < sels.length; i++) {
      const els = document.querySelectorAll(sels[i]);
      for (let j = 0; j < els.length; j++) {
        if (isElementReallyVisible(els[j])) return els[j];
      }
    }
    return null;
  }

  function positionCurrentStep() {
    if (!_activeTour) return;
    const step = _activeTour.steps[_stepIdx];
    const spot = document.getElementById('simTourSpotlight');
    const card = document.getElementById('simTourCard');
    const backdrop = document.getElementById('simTourBackdrop');
    if (!spot || !card || !backdrop) return;

    const target = findVisibleTarget(step.selector);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = Math.min(360, vw - 28);
    card.style.width = cw + 'px';

    if (target) {
      const r = target.getBoundingClientRect();
      const pad = 6;
      spot.style.display = 'block';
      spot.style.top = Math.max(4, r.top - pad) + 'px';
      spot.style.left = Math.max(4, r.left - pad) + 'px';
      spot.style.width = Math.min(vw - 8, r.width + pad * 2) + 'px';
      spot.style.height = (r.height + pad * 2) + 'px';
      backdrop.style.background = 'transparent';

      const ch = card.offsetHeight || 220;
      let top = r.bottom + 14;
      if (top + ch > vh - 14) top = r.top - ch - 14;
      if (top < 14) top = Math.max(14, (vh - ch) / 2);
      let left = r.left;
      if (left + cw > vw - 14) left = vw - cw - 14;
      if (left < 14) left = 14;

      card.style.top = top + 'px';
      card.style.left = left + 'px';
      card.style.transform = 'none';
    } else {
      spot.style.display = 'none';
      backdrop.style.background = 'rgba(7, 21, 38, 0.74)';
      card.style.top = '50%';
      card.style.left = '50%';
      card.style.transform = 'translate(-50%, -50%)';
    }
  }

  function syncMobileDrawerForStep(step) {
    const drawer = document.getElementById('mobileDrawer');
    if (!drawer) return;
    if (window.innerWidth <= 1024 && step && step.openDrawerOnMobile) {
      drawer.classList.add('tour-instant');
      drawer.classList.add('open');
    } else {
      drawer.classList.remove('open');
      drawer.classList.remove('tour-instant');
    }
  }

  function renderStep() {
    if (!_activeTour) return;
    const root = ensureDom();
    root.classList.add('open');
    const steps = _activeTour.steps;
    const step = steps[_stepIdx];
    syncMobileDrawerForStep(step);

    const scrollToTarget = function () {
      const target = findVisibleTarget(step.selector);
      if (target && typeof target.scrollIntoView === 'function') {
        try { target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' }); } catch (e) {}
      }
      positionCurrentStep();
    };
    scrollToTarget();

    document.getElementById('simTourStepLbl').textContent = 'LANGKAH ' + (_stepIdx + 1) + ' DARI ' + steps.length;
    document.getElementById('simTourDots').innerHTML = steps.map((_, idx) =>
      `<span class="${idx === _stepIdx ? 'active' : ''}"></span>`
    ).join('');
    document.getElementById('simTourTitle').textContent = step.title;
    document.getElementById('simTourBody').textContent = step.body;

    document.getElementById('simTourInstallWrap').style.display = step.showInstallBtn ? 'block' : 'none';
    const chkWrap = document.getElementById('simTourUnderstandWrap');
    chkWrap.style.display = _activeTour.requireUnderstandCheck ? 'flex' : 'none';

    const prevBtn = document.getElementById('simTourPrevBtn');
    const nextBtn = document.getElementById('simTourNextBtn');
    prevBtn.style.display = _stepIdx === 0 ? 'none' : 'inline-flex';
    nextBtn.textContent = _stepIdx === 0 ? 'Mulai Tur' : (_stepIdx === steps.length - 1 ? 'Selesai ✓' : 'Lanjut →');

    setTimeout(scrollToTarget, 50);
    setTimeout(positionCurrentStep, 260);
  }

  window.SimTour = {
    start: function (tourKey) {
      const key = tourKey || this.detectRoleTour();
      if (!TOURS[key]) return;
      _activeTour = TOURS[key];
      _stepIdx = 0;
      const root = ensureDom();
      const chk = document.getElementById('simTourUnderstandChk');
      if (chk) chk.checked = false;
      root.classList.add('open');
      renderStep();
    },

    detectRoleTour: function () {
      if (window.Store && typeof Store.isPimpinan === 'function' && Store.isPimpinan()) return 'pimpinan';
      const role = String((window.Store && Store.role) || '').trim().toLowerCase();
      if (role.indexOf('pimpinan') > -1) return 'pimpinan';
      if (role === 'staf media' || role === 'staf humas' || role === 'koordinator media') return 'media';
      if (role === 'staf sarpras') return 'sarpras';
      return 'public';
    },

    next: function () {
      if (!_activeTour) return;
      if (_stepIdx < _activeTour.steps.length - 1) {
        _stepIdx++;
        renderStep();
      } else {
        this.close(true);
      }
    },

    prev: function () {
      if (!_activeTour || _stepIdx <= 0) return;
      _stepIdx--;
      renderStep();
    },

    close: function (completed) {
      const tour = _activeTour;
      const chk = document.getElementById('simTourUnderstandChk');
      const understood = !!(chk && chk.checked);
      if (tour) {
        if (tour.requireUnderstandCheck) {
          sessionStorage.setItem('simhumas_tour_seen_sess_' + tour.id, '1');
          if (understood) {
            localStorage.setItem(getStaffStorageKey(tour.id), '1');
          }
        } else {
          localStorage.setItem('simhumas_tour_public_done', '1');
        }
      }
      _activeTour = null;
      const drawer = document.getElementById('mobileDrawer');
      if (drawer) {
        drawer.classList.remove('open');
        drawer.classList.remove('tour-instant');
      }
      const drawerBd = document.getElementById('mobileDrawerBackdrop');
      if (drawerBd) drawerBd.classList.remove('open');
      const root = document.getElementById('simTourOverlay');
      if (root) root.classList.remove('open');
      if (window.__lenis && typeof window.__lenis.start === 'function') {
        try { window.__lenis.start(); } catch (e) {}
      }
    },

    autoCheck: function () {
      if (!window.Store) return;
      if (/^#\/(verifikasi|kir|login)/i.test(String(location.hash || ''))) return;
      if (document.getElementById('mobilePwaGate')) return;
      if (window.__modalLocked || document.getElementById('modalBackdrop')?.classList.contains('open')) return;
      const pushSupported = ('Notification' in window) && ('PushManager' in window) && ('serviceWorker' in navigator);
      if (pushSupported && Store.user && Store.role !== 'Eksternal' && !(Store.user.darurat || Store.role === 'Super Admin') && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        return;
      }
      if (_activeTour && _activeTour.id === 'public' && Store.isInternal()) {
        this.close(false);
      }
      if (_activeTour) return;
      if (this._autoTimer) { clearTimeout(this._autoTimer); this._autoTimer = null; }
      const role = String(Store.role || '').trim().toLowerCase();
      if (role === 'staf media' || role === 'staf humas' || role === 'koordinator media') {
        if (localStorage.getItem(getStaffStorageKey('media')) === '1') return;
        if (sessionStorage.getItem('simhumas_tour_seen_sess_media') === '1') return;
        this._autoTimer = setTimeout(() => { if (!_activeTour) this.start('media'); }, 650);
        return;
      }
      if (role === 'staf sarpras') {
        if (localStorage.getItem(getStaffStorageKey('sarpras')) === '1') return;
        if (sessionStorage.getItem('simhumas_tour_seen_sess_sarpras') === '1') return;
        this._autoTimer = setTimeout(() => { if (!_activeTour) this.start('sarpras'); }, 650);
        return;
      }
      if ((typeof Store.isPimpinan === 'function' && Store.isPimpinan()) || role.indexOf('pimpinan') > -1) {
        if (localStorage.getItem(getStaffStorageKey('pimpinan')) === '1') return;
        if (sessionStorage.getItem('simhumas_tour_seen_sess_pimpinan') === '1') return;
        this._autoTimer = setTimeout(() => { if (!_activeTour) this.start('pimpinan'); }, 650);
        return;
      }
      if (!Store.isInternal()) {
        if (localStorage.getItem('simhumas_tour_public_done') === '1') return;
        this._autoTimer = setTimeout(() => {
          if (!_activeTour && window.Store && !Store.isInternal()) this.start('public');
        }, 700);
      }
    },

    installPwa: async function (mode) {
      const promptEvt = _deferredPrompt || window.__deferredPwaPrompt;
      if (promptEvt) {
        promptEvt.prompt();
        try {
          const ch = await promptEvt.userChoice;
          if (ch && ch.outcome === 'accepted') {
            try { localStorage.setItem('simhumas:pwa_installed', '1'); } catch (_) {}
          }
        } catch (e) {}
        _deferredPrompt = null;
        window.__deferredPwaPrompt = null;
        if (window.SimTour && typeof SimTour.checkMobilePwaGate === 'function') {
          SimTour.checkMobilePwaGate();
        }
        return;
      }
      const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const isMobileUa = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
      const isDesktop = mode === 'desktop' || !isMobileUa;
      if (window.App && App.openModal) {
        App.openModal(isDesktop ? 'Pasang Aplikasi HUMAS IAIHM di Desktop' : 'Pasang Aplikasi HUMAS IAIHM di HP', `
          <div style="text-align:center;margin-bottom:14px;">
            <img src="${(window.SimMoments && SimMoments.getActiveIconUrl(192)) || 'assets/app-icon-192.png'}" alt="HUMAS IAIHM" style="width:68px;height:68px;border-radius:16px;box-shadow:0 6px 18px rgba(11,41,69,0.2);background:#0A0C10;"/>
            <h3 style="margin:8px 0 2px;">HUMAS IAIHM</h3>
            <small style="color:var(--text-muted);">${isDesktop ? 'Akses cepat langsung dari Desktop &amp; Start Menu Laptop/PC Anda' : 'Akses cepat langsung dari layar beranda HP Anda'}</small>
          </div>
          ${isStandalone ? `
            <div style="padding:12px 14px;border-radius:10px;background:rgba(21,128,61,0.10);border:1px solid #86efac;color:#15803D;font-size:13px;text-align:center;font-weight:600;">
              ✓ Aplikasi HUMAS IAIHM sudah terpasang dan sedang berjalan dalam mode aplikasi!
            </div>
          ` : (isIos ? `
            <ol style="font-size:13.5px;line-height:1.7;padding-left:18px;margin:0;">
              <li>Buka web ini di browser <strong>Safari</strong>.</li>
              <li>Ketuk tombol <strong>Bagikan (ikon kotak panah ke atas ⬆️)</strong> di bagian bawah layar.</li>
              <li>Pilih menu <strong>"Tambahkan ke Layar Utama" (Add to Home Screen)</strong>.</li>
              <li>Pastikan nama aplikasi <strong>HUMAS IAIHM</strong>, lalu ketuk <strong>Tambah</strong>.</li>
            </ol>
          ` : (isDesktop ? `
            <ol style="font-size:13.5px;line-height:1.7;padding-left:18px;margin:0;">
              <li>Buka <strong>simhumas.iaikahm.ac.id</strong> di <strong>Google Chrome / Microsoft Edge / Brave</strong>.</li>
              <li>Klik ikon <strong>Install (layar dengan tanda + / panah bawah)</strong> di ujung kanan kolom alamat (address bar), <em>atau</em> klik menu <strong>⋮ / ⋯</strong> di pojok kanan atas → <strong>Cast, save, and share / Apps → Install HUMAS IAIHM</strong>.</li>
              <li>Klik <strong>Install</strong> — shortcut aplikasi langsung muncul di <strong>Desktop &amp; Start Menu</strong>!</li>
            </ol>
          ` : `
            <ol style="font-size:13.5px;line-height:1.7;padding-left:18px;margin:0;">
              <li>Buka web ini di <strong>Google Chrome / Edge</strong>.</li>
              <li>Ketuk ikon <strong>titik tiga (⋮)</strong> di pojok kanan atas browser.</li>
              <li>Pilih <strong>"Tambahkan ke layar utama" / "Instal aplikasi"</strong>.</li>
              <li>Konfirmasi <strong>Instal</strong> — ikon biru-putih <strong>HUMAS IAIHM</strong> langsung muncul di layar HP Anda!</li>
            </ol>
          `))}
        `, `<button type="button" class="btn btn-gold btn-sm" onclick="App.closeModal()">Mengerti</button>`);
      }
    },

    markMobilePwaInstalled: function (val) {
      try {
        if (val) localStorage.setItem('simhumas:pwa_installed', '1');
        else localStorage.removeItem('simhumas:pwa_installed');
      } catch (_) {}
      this.checkMobilePwaGate();
    },

    checkMobilePwaGate: function () {
      try {
        if (!/^https?:/i.test(location.protocol)) return;
        const isMobileUa = /android|iphone|ipad|ipod/i.test(navigator.userAgent || '');
        const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
        const isVerif = /^#\/verifikasi/i.test(location.hash || '');
        const oldGate = document.getElementById('mobilePwaGate');
        if (!isMobileUa || isStandalone || isVerif) {
          if (oldGate) oldGate.remove();
          return;
        }
        let installed = false;
        try { installed = localStorage.getItem('simhumas:pwa_installed') === '1'; } catch (_) {}
        const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
        const isIosNonSafari = isIos && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(navigator.userAgent || '');
        const hasPrompt = Boolean(_deferredPrompt || window.__deferredPwaPrompt);
        const iconUrl = (window.SimMoments && SimMoments.getActiveIconUrl(192)) || 'assets/app-icon-192.png';
        const gate = oldGate || document.createElement('div');
        gate.id = 'mobilePwaGate';
        gate.style.cssText = 'position:fixed;inset:0;z-index:999998;background:linear-gradient(160deg,#07182B 0%,#0B2945 100%);color:#F8FAFC;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;font-family:Inter,system-ui,sans-serif;';
        gate.innerHTML = `
          <div style="width:100%;max-width:410px;background:#112031;border:1px solid rgba(255,255,255,0.14);border-radius:18px;padding:24px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.45);text-align:center;">
            <img src="${iconUrl}" alt="HUMAS IAIHM" style="width:72px;height:72px;border-radius:18px;box-shadow:0 8px 24px rgba(0,0,0,0.35);background:#0A0C10;margin-bottom:12px;" />
            ${installed ? `
              <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(22,163,74,0.2);color:#86EFAC;font-size:11px;font-weight:700;margin-bottom:8px;">✓ APLIKASI SUDAH TERPASANG</div>
              <h2 style="margin:0 0 8px;font-size:19px;color:#FFFFFF;">Buka Lewat Aplikasi HUMAS IAIHM</h2>
              <p style="margin:0 0 16px;font-size:13.5px;line-height:1.6;color:#CBD5E1;">
                Untuk memastikan notifikasi tugas, surat, dan pembaruan berjalan real-time, akses melalui browser web di HP dinonaktifkan.<br/><br/>
                Silakan tutup browser ini dan buka ikon aplikasi <strong>HUMAS IAIHM</strong> di Layar Utama (Home Screen) HP Anda.
              </p>
              <button type="button" onclick="SimTour.markMobilePwaInstalled(false)" style="background:none;border:none;color:#94A3B8;font-size:12px;text-decoration:underline;cursor:pointer;">Belum terpasang / Terhapus? Tampilkan panduan pasang</button>
            ` : `
              <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(245,196,67,0.18);color:#F5C443;font-size:11px;font-weight:700;margin-bottom:8px;">WAJIB PASANG APLIKASI (MOBILE)</div>
              <h2 style="margin:0 0 6px;font-size:19px;color:#FFFFFF;">Pasang Aplikasi HUMAS IAIHM</h2>
              <p style="margin:0 0 14px;font-size:13px;line-height:1.55;color:#CBD5E1;">
                Pasang aplikasi ke Layar Utama HP Anda agar notifikasi push langsung masuk dan akses lebih cepat.
              </p>
              ${isIos ? `
                ${isIosNonSafari ? `<div style="margin-bottom:10px;padding:10px 12px;border-radius:10px;background:rgba(220,38,38,0.22);border:1px solid rgba(248,113,113,0.45);color:#FECACA;font-size:12px;text-align:left;line-height:1.5;"><strong>⚠️ Terdeteksi Chrome / Browser Lain di iPhone:</strong><br/>Di iPhone/iPad, jika dipasang dari Chrome, ikonnya akan kembali membuka Chrome. Salin alamat <strong>simhumas.iaikahm.ac.id</strong> lalu pasang lewat <strong>Safari</strong>.</div>` : ''}
                <div style="text-align:left;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.65;color:#E2E8F0;margin-bottom:14px;">
                  <strong>Cara Pasang di iPhone / iPad (Wajib Safari):</strong>
                  <ol style="margin:6px 0 0;padding-left:18px;">
                    <li>Pastikan membuka halaman ini di browser <strong>Safari</strong>.</li>
                    <li>Ketuk ikon <strong>Bagikan (□↑)</strong> di bagian bawah/atas layar.</li>
                    <li>Pilih <strong>"Tambahkan ke Layar Utama" (Add to Home Screen)</strong>.</li>
                    <li>Ketuk <strong>Tambah</strong>, lalu buka aplikasi dari Layar Utama.</li>
                  </ol>
                </div>
                <button type="button" class="btn btn-gold" style="width:100%;justify-content:center;font-weight:800;" onclick="SimTour.markMobilePwaInstalled(true)">✓ Saya Sudah Tambah ke Layar Utama</button>
              ` : `
                ${hasPrompt ? `<button type="button" class="btn btn-gold" style="width:100%;justify-content:center;font-weight:800;margin-bottom:12px;" onclick="SimTour.installPwa('mobile')">📲 Install Aplikasi Sekarang</button>` : ''}
                <div style="text-align:left;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:12px 14px;font-size:12.5px;line-height:1.6;color:#E2E8F0;margin-bottom:12px;">
                  <strong>Cara Pasang di Android (Wajib "Install app", Bukan Pintasan):</strong>
                  <ol style="margin:6px 0 0;padding-left:18px;">
                    <li>${hasPrompt ? 'Klik tombol <strong>Install Aplikasi Sekarang</strong> di atas, atau' : 'Buka di <strong>Google Chrome</strong> (bukan browser dalam WA/IG), lalu ketuk titik tiga <strong>(⋮)</strong> di pojok kanan atas.'}</li>
                    <li>Pilih <strong>"Install app" / "Instal aplikasi"</strong> (jika muncul pilihan <em>Buat pintasan / Create shortcut</em>, pilih <strong>Instal aplikasi</strong> agar tidak membuka Chrome lagi).</li>
                    <li>Ketuk <strong>Install</strong>, tunggu 5 detik hingga ikon muncul, lalu buka aplikasinya dari menu HP Anda.</li>
                  </ol>
                </div>
                <button type="button" class="btn btn-outline" style="width:100%;justify-content:center;color:#F8FAFC;border-color:rgba(255,255,255,0.25);" onclick="SimTour.markMobilePwaInstalled(true)">✓ Saya Sudah Install Aplikasi</button>
              `}
            `}
          </div>
        `;
        if (!oldGate) document.body.appendChild(gate);
      } catch (_) {}
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (window.SimTour && typeof SimTour.checkMobilePwaGate === 'function') {
        SimTour.checkMobilePwaGate();
      }
    }, 350);
  });
  window.addEventListener('hashchange', function () {
    if (window.SimTour && typeof SimTour.checkMobilePwaGate === 'function') {
      SimTour.checkMobilePwaGate();
    }
  });
})();
