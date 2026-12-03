/**
 * ============================================================================
 * SIM-HUMAS — SPA Router Instan, Navbar, Global Search (Ctrl+K),
 *             Dark Mode, ID/EN i18n, Modal/Toast, & Adaptive Polling
 * ============================================================================
 */
(function () {
  const ROUTES = [
    'beranda', 'portal', 'login', 'servicedesk', 'ajukan', 'tiket',
    'media', 'dam', 'analytics', 'humas',
    'inventaris', 'maintenance', 'booking', 'procurement',
    'dasbor', 'manajemen', 'arsip', 'laporan', 'admin'
  ];

  const NAV_GROUP = {
    portal: 'layanan', servicedesk: 'layanan', ajukan: 'layanan', tiket: 'layanan',
    media: 'media-humas', dam: 'media-humas', analytics: 'media-humas', humas: 'media-humas',
    inventaris: 'sarpras', maintenance: 'sarpras', booking: 'sarpras', procurement: 'sarpras',
    dasbor: 'manajerial', manajemen: 'manajerial', arsip: 'manajerial', laporan: 'manajerial', admin: 'manajerial'
  };

  const I18N = {
    id: {
      topStripLeft: 'Portal Resmi Layanan Administrasi & Sarana Prasarana Kampus',
      topStripRight: 'Sistem Informasi Terpadu',
      navHome: 'Beranda', navServices: 'Layanan', navMediaHumas: 'Media & Humas',
      navSarpras: 'Sarpras', navManagerial: 'Manajerial',
      btnSubmitTicket: 'Ajukan Tiket', btnLogin: 'Masuk'
    },
    en: {
      topStripLeft: 'Official Campus Administration, Media & Facilities Portal',
      topStripRight: 'Integrated Information System',
      navHome: 'Home', navServices: 'Services', navMediaHumas: 'Media & PR',
      navSarpras: 'Facilities', navManagerial: 'Management',
      btnSubmitTicket: 'New Ticket', btnLogin: 'Sign In'
    }
  };

  let _activeRoute = 'portal';
  let _activeParams = {};
  const _viewNodes = {};

  function parseHash() {
    const raw = (location.hash || '#/portal').replace(/^#\/?/, '');
    const parts = raw.split('?');
    let route = (parts[0] || 'portal').toLowerCase();
    if (ROUTES.indexOf(route) === -1) route = 'portal';
    const params = {};
    if (parts[1]) {
      new URLSearchParams(parts[1]).forEach(function (v, k) { params[k] = v; });
    }
    return { route: route, params: params };
  }

  function postRenderHook(route) {
    if (route === 'tiket') Views.renderTiketRows();
    if (route === 'inventaris') Views.renderAsetRows();
    if (route === 'dam') Views.renderDamGrid();
    if (route === 'arsip') Views.renderArsipRows();
    if (route === 'laporan') Views.renderLaporanRows();
  }

  function mountAndShow(route, params) {
    const t0 = performance.now();
    const root = document.getElementById('appRoot');
    if (!root) return;

    // RBAC Check lembut di client (validasi ketat tetap di server GAS)
    if (route !== 'login' && !Store.canAccess(route)) {
      App.toast('Peran "' + (Store.user ? Store.user.role : 'Tamu') + '" diarahkan ke halaman yang diizinkan.', 'err');
      route = Store.user ? 'servicedesk' : 'login';
    }

    _activeRoute = route;
    _activeParams = params || {};

    Object.keys(_viewNodes).forEach(function (k) {
      _viewNodes[k].classList.remove('active');
    });

    let node = _viewNodes[route];
    if (!node) {
      node = document.createElement('section');
      node.className = 'spa-view';
      node.id = 'view-' + route;
      root.appendChild(node);
      _viewNodes[route] = node;
    }

    const renderer = window.Views && window.Views[route];
    node.innerHTML = renderer ? renderer(_activeParams) : '<div class="container"><div class="card">Halaman belum tersedia.</div></div>';
    node.classList.add('active');
    postRenderHook(route);

    updateNavHighlight(route);
    closeAllDropdowns();
    closeMobileDrawer();
    window.scrollTo({ top: 0, behavior: 'instant' });

    const elapsed = Math.max(1, Math.round(performance.now() - t0));
    if (!API.isLive) {
      const pf = document.getElementById('perfFooter');
      if (pf) pf.textContent = '⚡ Render ' + elapsed + 'ms (Instan)';
    }

    // Revalidasi SWR senyap di background (tidak pernah memblokir render)
    API.revalidateIfStale(false);
  }

  function updateNavHighlight(route) {
    document.querySelectorAll('.nav-item, .drop-item, .mb-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('[data-nav="' + route + '"]').forEach(el => el.classList.add('active'));
    const grp = NAV_GROUP[route];
    if (grp) {
      const btn = document.querySelector('.nav-dropdown[data-group="' + grp + '"] .nav-drop-btn');
      if (btn) btn.classList.add('active');
    }
  }

  function renderAuthArea() {
    const area = document.getElementById('authArea');
    if (!area) return;
    const u = Store.user;
    if (!u) {
      area.innerHTML = '<a href="#/login" class="btn btn-gold btn-sm" data-nav="login">Masuk</a>';
      return;
    }
    const initials = String(u.nama || 'U').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    area.innerHTML = `
      <div class="user-menu-wrap" id="userMenuWrap">
        <button type="button" class="user-pill" onclick="document.getElementById('userMenuWrap').classList.toggle('open')">
          <span class="user-avatar">${initials}</span>
          <span class="user-meta hide-sm"><strong>${UIHelpers.esc(u.nama)}</strong><small>${UIHelpers.esc(u.role)}</small></span>
        </button>
        <div class="user-dropdown">
          <div style="padding:8px;border-bottom:1px solid var(--border-light);margin-bottom:8px;">
            <strong style="display:block;font-size:13.5px;">${UIHelpers.esc(u.nama)}</strong>
            <small style="color:var(--text-muted);">${UIHelpers.esc(u.email)} • ${UIHelpers.esc(u.role)}</small>
          </div>
          <div style="padding:4px 8px 8px;">
            <small style="color:var(--text-muted);display:block;margin-bottom:6px;font-weight:700;">Ganti Peran Cepat (UAT):</small>
            <select class="select" style="height:34px;font-size:12.5px;" onchange="Views.quickDemoRole(this.value)">
              ${Store.ROLES_LIST.map(r => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <a href="#/admin" class="drop-item" style="padding:8px;">${icon('settings')} <span>Pengaturan &amp; Super Admin</span></a>
          <button type="button" class="drop-item" style="width:100%;border:none;background:transparent;color:var(--danger);padding:8px;" onclick="App.doLogout()">${icon('log-out')} <span>Keluar</span></button>
        </div>
      </div>
    `;
  }

  function buildMobileDrawer() {
    const box = document.getElementById('mobileDrawerLinks');
    if (!box) return;
    const items = [
      ['beranda', 'Beranda', 'home'],
      ['portal', 'Portal Utama (12 Modul)', 'grid'],
      ['servicedesk', 'Servicedesk & FAQ', 'headset'],
      ['ajukan', 'Ajukan Tiket / Surat', 'file-plus'],
      ['tiket', 'Daftar & Lacak Tiket', 'ticket'],
      ['media', 'Media Center', 'clapperboard'],
      ['dam', 'Digital Asset Management', 'images'],
      ['analytics', 'Media Analytics', 'trending-up'],
      ['humas', 'Humas Center', 'megaphone'],
      ['inventaris', 'Inventaris & QR Aset', 'box'],
      ['maintenance', 'Papan Pemeliharaan', 'wrench'],
      ['booking', 'Jadwal & Booking Fasilitas', 'calendar-check'],
      ['procurement', 'Procurement Management', 'shopping-cart'],
      ['dasbor', 'Dasbor Kepala Unit', 'shield-check'],
      ['manajemen', 'Tugas, Anggaran & KPI', 'check-square'],
      ['arsip', 'E-Arsip & Surat Keluar', 'folder-archive'],
      ['laporan', 'Laporan & Ekspor', 'bar-chart'],
      ['admin', 'Pengaturan & Super Admin', 'settings']
    ];
    box.innerHTML = items.map(it => `
      <a href="#/${it[0]}" class="drop-item" data-nav="${it[0]}">${icon(it[2])} <strong>${it[1]}</strong></a>
    `).join('');
  }

  function closeAllDropdowns() {
    document.querySelectorAll('.nav-dropdown.open, .user-menu-wrap.open').forEach(el => el.classList.remove('open'));
  }

  function closeMobileDrawer() {
    document.getElementById('mobileDrawer')?.classList.remove('open');
    document.getElementById('mobileDrawerBackdrop')?.classList.remove('open');
  }

  function openGlobalSearch() {
    App.openModal('Pencarian Cepat SIM-HUMAS (Ctrl + K)', `
      <input type="search" class="input mb-16" id="gsInput" placeholder="Ketik nama modul, nomor tiket (AG-0128), atau nama aset..." autofocus oninput="App.runGlobalSearch(this.value)" />
      <div id="gsResults" style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto;"></div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup (Esc)</button>`);
    App.runGlobalSearch('');
    setTimeout(() => document.getElementById('gsInput')?.focus(), 40);
  }

  function applyLang(lang) {
    const dict = I18N[lang] || I18N.id;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === lang));
    localStorage.setItem('simhumas:lang', lang);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const ico = document.getElementById('themeIcon');
    if (ico) ico.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    localStorage.setItem('simhumas:theme', theme);
  }

  window.App = {
    go: function (route, query) {
      location.hash = '#/' + route + (query ? '?' + query : '');
    },

    rerenderActive: function () {
      mountAndShow(_activeRoute, _activeParams);
    },

    doLogout: function () {
      Store.logout();
      App.toast('Anda telah keluar dari sesi.', 'ok');
      App.go('login');
    },

    openModal: function (title, bodyHtml, footHtml) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = bodyHtml;
      document.getElementById('modalFoot').innerHTML = footHtml || '';
      const bd = document.getElementById('modalBackdrop');
      bd.classList.add('open');
      bd.setAttribute('aria-hidden', 'false');
    },

    closeModal: function () {
      const bd = document.getElementById('modalBackdrop');
      bd.classList.remove('open');
      bd.setAttribute('aria-hidden', 'true');
    },

    toast: function (msg, type) {
      const stack = document.getElementById('toastStack');
      if (!stack) return;
      const t = document.createElement('div');
      t.className = 'toast ' + (type || 'ok');
      t.innerHTML = '<span>' + UIHelpers.esc(msg) + '</span>';
      stack.appendChild(t);
      setTimeout(function () { t.remove(); }, 3200);
    },

    exportCSV: function (filename, rows) {
      if (!rows || !rows.length) { App.toast('Tidak ada data untuk diekspor.', 'err'); return; }
      const keys = Object.keys(rows[0]);
      const csv = [keys.join(',')].concat(rows.map(r => keys.map(k => '"' + String(r[k] == null ? '' : r[k]).replace(/"/g, '""') + '"').join(','))).join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      App.toast('Berkas ' + filename + ' berhasil diunduh!', 'ok');
    },

    runGlobalSearch: function (q) {
      const box = document.getElementById('gsResults');
      if (!box) return;
      const s = String(q || '').toLowerCase().trim();
      const hits = [];
      const modList = [
        ['portal', 'Portal Utama (App Launcher)', 'Modul'],
        ['dasbor', 'Dasbor Kepala Unit & Keputusan', 'Modul'],
        ['servicedesk', 'SIM-HUMAS Servicedesk', 'Modul'],
        ['media', 'Media Center & Content Planner', 'Modul'],
        ['humas', 'Humas Center & Press Release', 'Modul'],
        ['inventaris', 'Inventaris & QR Aset Kampus', 'Modul'],
        ['maintenance', 'Papan Pemeliharaan & Perbaikan', 'Modul'],
        ['booking', 'Jadwal & Booking Fasilitas', 'Modul'],
        ['procurement', 'Procurement Management', 'Modul'],
        ['arsip', 'E-Arsip & Surat Keluar', 'Modul'],
        ['laporan', 'Laporan & Reporting Center', 'Modul'],
        ['admin', 'Pengaturan, Script Properties & Migrasi', 'Modul']
      ];
      modList.forEach(m => { if (!s || m[1].toLowerCase().includes(s)) hits.push({ label: m[1], sub: m[2], route: m[0] }); });
      Store.data.tiket.forEach(t => { if (s && (t.no_tiket + ' ' + t.no_agenda + ' ' + t.judul).toLowerCase().includes(s)) hits.push({ label: t.no_agenda + ' — ' + t.judul, sub: 'Tiket • ' + t.status, route: 'tiket' }); });
      Store.data.inventaris.forEach(a => { if (s && (a.kode_aset + ' ' + a.nama + ' ' + a.lokasi).toLowerCase().includes(s)) hits.push({ label: a.kode_aset + ' — ' + a.nama, sub: 'Aset • ' + a.lokasi, route: 'inventaris' }); });

      box.innerHTML = hits.slice(0, 10).map(h => `
        <button type="button" class="decision-row" style="text-align:left;width:100%;display:flex;justify-content:space-between;align-items:center;" onclick="App.closeModal();App.go('${h.route}')">
          <div><strong style="display:block;font-size:13.5px;">${UIHelpers.esc(h.label)}</strong><small style="color:var(--text-muted);">${UIHelpers.esc(h.sub)}</small></div>
          ${icon('arrow-right')}
        </button>
      `).join('') || '<div style="text-align:center;padding:20px;color:var(--text-muted);">Tidak ditemukan hasil.</div>';
    }
  };

  // --- BOOTSTRAP INIT ---
  document.addEventListener('DOMContentLoaded', function () {
    hydrateIcons();
    buildMobileDrawer();
    API.initStatus();
    renderAuthArea();

    applyTheme(localStorage.getItem('simhumas:theme') || 'light');
    applyLang(localStorage.getItem('simhumas:lang') || 'id');

    // Dropdown click toggle (untuk layar sentuh & klik cepat)
    document.querySelectorAll('.nav-drop-btn').forEach(btn => {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const wrap = btn.parentElement;
        const wasOpen = wrap.classList.contains('open');
        closeAllDropdowns();
        if (!wasOpen) wrap.classList.add('open');
      });
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-dropdown') && !e.target.closest('.user-menu-wrap')) closeAllDropdowns();
    });

    // Mobile drawer
    document.getElementById('btnMobileMenu')?.addEventListener('click', function () {
      document.getElementById('mobileDrawer').classList.add('open');
      document.getElementById('mobileDrawerBackdrop').classList.add('open');
    });
    document.getElementById('btnCloseMobileMenu')?.addEventListener('click', closeMobileDrawer);
    document.getElementById('mobileDrawerBackdrop')?.addEventListener('click', closeMobileDrawer);

    // Theme, Language, Global Search & Modal close
    document.getElementById('btnThemeToggle')?.addEventListener('click', function () {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => applyLang(b.getAttribute('data-lang'))));
    document.getElementById('btnGlobalSearch')?.addEventListener('click', openGlobalSearch);
    document.getElementById('modalCloseBtn')?.addEventListener('click', App.closeModal);
    document.getElementById('modalBackdrop')?.addEventListener('click', function (e) {
      if (e.target.id === 'modalBackdrop') App.closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openGlobalSearch(); }
      if (e.key === 'Escape') { App.closeModal(); closeAllDropdowns(); closeMobileDrawer(); }
    });

    Store.subscribe(function (reason) {
      if (reason === 'auth') renderAuthArea();
    });

    // Hash routing instan
    window.addEventListener('hashchange', function () {
      const h = parseHash();
      mountAndShow(h.route, h.params);
    });

    const init = parseHash();
    mountAndShow(init.route, init.params);

    // Adaptive Polling (Prinsip 4.3 Scale Turbo — hanya aktif saat tab visible & GAS Live)
    if (API.isLive) {
      let idleMs = 20000;
      document.addEventListener('mousemove', () => { idleMs = 20000; }, { passive: true });
      setInterval(function () {
        if (document.visibilityState === 'visible') {
          API.revalidateIfStale(false);
          idleMs = Math.min(60000, idleMs + 10000);
        }
      }, idleMs);
    }
  });
})();
