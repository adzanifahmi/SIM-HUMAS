/**
 * SIM-HUMAS — Pengelola Ikon Aplikasi (Logo Normal & Logo Kustom Admin Darurat)
 */
(function () {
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
    return custom.indexOf('data:image/') === 0 ? 'custom' : 'normal';
  }

  function getActiveMoment() {
    return null;
  }

  function getActiveIconUrl(size) {
    const sz = size === 512 ? 512 : (size === 180 ? 180 : 192);
    const custom = getCustomIconSetting();
    if (custom.indexOf('data:image/') === 0) return custom;
    return 'assets/app-icon-' + sz + '.png';
  }

  function applyActiveMoment() {
    const custom = getCustomIconSetting();
    const icon192 = getActiveIconUrl(192);
    const icon180 = getActiveIconUrl(180);
    const linkFav = document.querySelector('link[rel="icon"]');
    const linkApple = document.querySelector('link[rel="apple-touch-icon"]');
    // Tab browser tetap memakai logo PNG transparan agar rapi di tab gelap/terang (kecuali sedang menampilkan badge angka)
    if (linkFav && linkFav.dataset.badged !== '1' && linkFav.getAttribute('href') !== 'assets/logo-simhumas.png') {
      linkFav.href = 'assets/logo-simhumas.png';
    }
    if (linkApple) linkApple.href = icon180;

    syncCustomIconToSW(custom);

    // Picu Chrome Android agar segera mengecek ulang manifest.json saat logo berubah
    try {
      const linkManifest = document.querySelector('link[rel="manifest"]');
      if (linkManifest) {
        let h = 0;
        for (let i = 0; i < custom.length; i++) h = ((h << 5) - h + custom.charCodeAt(i)) | 0;
        const targetHref = 'manifest.json?v=' + (custom ? ('c' + (h >>> 0).toString(36)) : 'normal');
        if (linkManifest.getAttribute('href') !== targetHref) {
          linkManifest.setAttribute('href', targetHref);
        }
      }
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && reg.update) reg.update().catch(function () {});
        }).catch(function () {});
      }
    } catch (e) {}

    // Logo pojok navbar tetap memakai aset transparan logo-simhumas.png agar tidak tertimpa filter CSS
    const navImg = document.querySelector('.brand-logo-img');
    if (navImg && navImg.getAttribute('src') !== 'assets/logo-simhumas.png') {
      navImg.src = 'assets/logo-simhumas.png';
      navImg.style.borderRadius = '';
      navImg.title = 'SIM-HUMAS';
    }
    return null;
  }

  window.SimMoments = {
    list: [],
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
