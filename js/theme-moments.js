/**
 * SIM-HUMAS — Penjadwalan Otomatis Ikon & Nuansa Momen Penting (H-15 s.d. H+2)
 * Berlaku otomatis setiap tahun (2026–2031) tanpa perlu ubah kode manual.
 */
(function () {
  const MOMENTS = [
    {
      key: 'tahun_baru',
      nama: 'Tahun Baru Masehi',
      fixed: '01-01',
      ket: 'Kilau kembang api emas & bintang tahun baru'
    },
    {
      key: 'isra_miraj',
      nama: "Isra Mi'raj Nabi Muhammad SAW",
      dates: ['2026-01-16', '2027-01-06', '2027-12-26', '2028-12-15', '2029-12-04', '2030-11-23', '2031-11-12'],
      ket: 'Bulan sabit & bintang langit malam Islami'
    },
    {
      key: 'ramadan',
      nama: 'Bulan Suci Ramadan',
      dates: ['2026-02-18', '2027-02-08', '2028-01-28', '2029-01-16', '2030-01-05', '2030-12-26', '2031-12-15'],
      ket: 'Lentera fanus emas & bulan sabit Ramadan'
    },
    {
      key: 'idul_fitri',
      nama: 'Hari Raya Idul Fitri',
      dates: ['2026-03-20', '2027-03-10', '2028-02-27', '2029-02-15', '2030-02-04', '2031-01-25'],
      ket: 'Bulan sabit & ketupat emas-zamrud Idul Fitri'
    },
    {
      key: 'hardiknas',
      nama: 'Hari Pendidikan Nasional',
      fixed: '05-02',
      ket: 'Toga pendidikan & bintang prestasi'
    },
    {
      key: 'idul_adha',
      nama: 'Hari Raya Idul Adha',
      dates: ['2026-05-27', '2027-05-17', '2028-05-05', '2029-04-24', '2030-04-13', '2031-04-03'],
      ket: 'Bulan sabit hangat & bintang Idul Adha'
    },
    {
      key: 'tahun_baru_islam',
      nama: 'Tahun Baru Islam (1 Muharam)',
      dates: ['2026-06-16', '2027-06-06', '2028-05-26', '2029-05-15', '2030-05-04', '2031-04-23'],
      ket: 'Sabit emas & bintang zamrud Tahun Baru Hijriah'
    },
    {
      key: 'kemerdekaan',
      nama: 'Hari Kemerdekaan RI (17 Agustus)',
      fixed: '08-17',
      ket: 'Pita Merah Putih & bintang kemerdekaan'
    },
    {
      key: 'maulid',
      nama: 'Maulid Nabi Muhammad SAW',
      dates: ['2026-08-25', '2027-08-15', '2028-08-03', '2029-07-24', '2030-07-13', '2031-07-02'],
      ket: 'Bintang delapan sudut (Rub el Hizb) emas-zamrud'
    },
    {
      key: 'hari_santri',
      nama: 'Hari Santri Nasional',
      fixed: '10-22',
      ket: 'Nuansa hijau-emas santri & bintang sembilan'
    }
  ];

  function toUtcDayMs(iso) {
    const p = String(iso || '').split('-').map(Number);
    if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return NaN;
    return Date.UTC(p[0], p[1] - 1, p[2]);
  }

  function getActiveMoment(dateObj) {
    const dt = dateObj instanceof Date ? dateObj : new Date();
    const todayMs = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
    const yr = dt.getFullYear();
    let best = null;

    MOMENTS.forEach(function (m) {
      const candidates = m.fixed
        ? [(yr - 1) + '-' + m.fixed, yr + '-' + m.fixed, (yr + 1) + '-' + m.fixed]
        : (m.dates || []);
      candidates.forEach(function (ds) {
        const targetMs = toUtcDayMs(ds);
        if (isNaN(targetMs)) return;
        const diffDays = Math.round((targetMs - todayMs) / 86400000); // >0: sebelum H, 0: Hari-H, <0: sesudah H
        if (diffDays <= 15 && diffDays >= -2) {
          if (!best || Math.abs(diffDays) < Math.abs(best.diffDays)) {
            best = { key: m.key, nama: m.nama, ket: m.ket, targetDate: ds, diffDays: diffDays };
          }
        }
      });
    });
    return best;
  }

  const CUSTOM_ICON_STORAGE_KEY = 'simhumas:custom_app_icon';

  function getCustomIconSetting() {
    try {
      if (window.Store && window.Store.data && window.Store.data.settings &&
          typeof window.Store.data.settings.CUSTOM_APP_ICON === 'string') {
        const val = window.Store.data.settings.CUSTOM_APP_ICON.trim();
        try { localStorage.setItem(CUSTOM_ICON_STORAGE_KEY, val); } catch (e) {}
        return val;
      }
    } catch (e) {}
    try {
      return String(localStorage.getItem(CUSTOM_ICON_STORAGE_KEY) || '').trim();
    } catch (e) {
      return '';
    }
  }

  function syncCustomIconToSW(val) {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'SET_CUSTOM_ICON', value: String(val || '') });
      } else if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          if (reg && reg.active) reg.active.postMessage({ type: 'SET_CUSTOM_ICON', value: String(val || '') });
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function getIconMode() {
    const custom = getCustomIconSetting();
    if (custom === 'normal') return 'normal';
    if (custom.indexOf('data:image/') === 0) return 'custom';
    return 'auto';
  }

  function getActiveIconUrl(size, dateObj) {
    const sz = size === 512 ? 512 : (size === 180 ? 180 : 192);
    const custom = getCustomIconSetting();
    if (custom === 'normal') return 'assets/app-icon-' + sz + '.png';
    if (custom.indexOf('data:image/') === 0) return custom;
    const active = getActiveMoment(dateObj);
    return active ? ('assets/moments/' + active.key + '-' + sz + '.png?v=20261222b') : ('assets/app-icon-' + sz + '.png');
  }

  function applyActiveMoment(dateObj) {
    const custom = getCustomIconSetting();
    const mode = getIconMode();
    const active = mode === 'auto' ? getActiveMoment(dateObj) : null;
    const icon192 = getActiveIconUrl(192, dateObj);
    const icon180 = getActiveIconUrl(180, dateObj);
    const linkFav = document.querySelector('link[rel="icon"]');
    const linkApple = document.querySelector('link[rel="apple-touch-icon"]');
    if (linkFav) linkFav.href = icon192;
    if (linkApple) linkApple.href = icon180;

    syncCustomIconToSW(custom);

    const navImg = document.querySelector('.brand-logo-img');
    if (navImg) {
      if (mode === 'custom') {
        navImg.src = icon192;
        navImg.style.borderRadius = '7px';
        navImg.title = 'SIM-HUMAS — Logo Kustom';
      } else if (mode === 'normal') {
        navImg.src = 'assets/logo-simhumas.png';
        navImg.style.borderRadius = '';
        navImg.title = 'SIM-HUMAS';
      } else if (active) {
        navImg.src = icon192;
        navImg.style.borderRadius = '7px';
        navImg.title = 'SIM-HUMAS — Edisi ' + active.nama;
      } else {
        navImg.src = 'assets/logo-simhumas.png';
        navImg.style.borderRadius = '';
        navImg.title = 'SIM-HUMAS';
      }
    }
    return active;
  }

  window.SimMoments = {
    list: MOMENTS,
    getActiveMoment: getActiveMoment,
    getIconMode: getIconMode,
    getCustomIconSetting: getCustomIconSetting,
    getActiveIconUrl: getActiveIconUrl,
    applyActiveMoment: applyActiveMoment
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { applyActiveMoment(); });
  } else {
    applyActiveMoment();
  }
})();
