/**
 * ============================================================================
 * SIM-HUMAS v2.0 — Router Portal 3-in-1 (4 Menu Bersih) & Backoffice Internal
 * ============================================================================
 * - Web Publik / Mahasiswa / Dosen / Eksternal: MURNI 4 MENU SAJA:
 *   1. SIM-HUMAS Servicedesk (#/servicedesk)
 *   2. Ajukan Layanan (#/ajukan)
 *   3. Pelacakan Tiket (#/lacak-tiket)
 *   4. Jadwal & Booking (#/booking)
 * - Kepala Unit / Super Admin / Staf / Teknisi: Workspace Internal Bersidebar.
 */
(function () {
  const ROUTES = [
    'servicedesk', 'ajukan', 'lacak-tiket', 'masukan', 'booking', 'login', 'profil',
    'beranda', 'portal', 'pengajuan-saya',
    'admin-dashboard', 'dasbor', 'tiket',
    'media', 'media-kalender', 'media-toolkit', 'ai-assistant', 'media-campaign', 'media-ideas', 'dam', 'analytics', 'humas',
    'inventaris', 'kelola-fasilitas', 'maintenance', 'procurement',
    'manajemen', 'arsip', 'laporan', 'admin', 'verifikasi', 'kir'
  ];

  const I18N = {
    id: { topStripLeft: 'Portal Resmi Layanan Media, Humas & Sarana Prasarana Kampus' },
    en: { topStripLeft: 'Official Campus Media, PR & Facilities Service Portal' }
  };

  let _activeRoute = '';
  let _activeParams = {};
  let _sbScrollTop = 0;
  let _lastSidebarSig = '';
  let _hasAnimatedInitial = false;
  const _viewNodes = {};

  function parseHash() {
    const fallback = Store.getHomeRoute();
    const raw = (location.hash || ('#/' + fallback)).replace(/^#\/?/, '');
    const parts = raw.split('?');
    const segs = (parts[0] || fallback).split('/');
    let route = (segs[0] || fallback).toLowerCase();
    const subArg = segs.slice(1).join('/');
    // Alias kompatibilitas rute lama ke 4 menu baru
    if (route === 'beranda') route = 'servicedesk';
    if (route === 'pengajuan-saya') route = 'lacak-tiket';
    if (route === 'portal') route = Store.getHomeRoute();
    if (ROUTES.indexOf(route) === -1) route = fallback;
    const params = {};
    if (subArg) {
      try { params.sub = decodeURIComponent(subArg); } catch (e) { params.sub = subArg; }
    }
    if (parts[1]) {
      new URLSearchParams(parts[1]).forEach(function (v, k) { params[k] = v; });
    }
    return { route: route, params: params };
  }

  function initLenisAndGsap() {
    try {
      if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);
      }
      // Mobile / layar sentuh gunakan native hardware momentum scrolling (paling mulus 60-120fps)
      const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (isCoarsePointer || prefersReduced) return;

      if (typeof Lenis !== 'undefined' && !window.__lenis) {
        const lenis = new Lenis({
          lerp: 0.11,
          smoothWheel: true,
          wheelMultiplier: 1.0,
          syncTouch: false,
          prevent: function (node) {
            // Cek cepat O(1) tanpa getComputedStyle/scrollHeight agar tidak memicu reflow tiap putaran wheel
            let el = node;
            while (el && el !== document.body && el !== document.documentElement) {
              if (el.hasAttribute && el.hasAttribute('data-lenis-prevent')) return true;
              if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
              if (el.classList && (
                el.classList.contains('dropdown-menu') ||
                el.classList.contains('modal-backdrop') ||
                el.classList.contains('modal-card') ||
                el.classList.contains('modal-body') ||
                el.classList.contains('admin-sidebar') ||
                el.classList.contains('sb-nav-scroll') ||
                el.classList.contains('mobile-drawer') ||
                el.classList.contains('drawer-body') ||
                el.classList.contains('pv-chat-box')
              )) return true;
              if (el.style && (el.style.overflowY === 'auto' || el.style.overflowY === 'scroll')) return true;
              el = el.parentElement;
            }
            return false;
          }
        });
        window.__lenis = lenis;
        (function raf(time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        })(performance.now());
      }
    } catch (e) {}
  }

  let _pageAnimObserver = null;

  function animateTextNodeCountUp(textNode, duration) {
    if (!textNode || !textNode.nodeValue) return;
    const orig = textNode.nodeValue;
    const trimmed = orig.trim();
    if (!trimmed) return;
    // Skip dates, times, ticket IDs, phones
    if (/\d{4}-\d{2}-\d{2}|\d{2}:\d{2}|\/SH-|^08\d{6,}/i.test(trimmed)) return;
    // Match optional prefix (e.g. "Rp "), number (with . thousand sep or decimal), optional suffix (%, /100, Terisi, etc.)
    const m = orig.match(/^(\s*(?:Rp\.?\s*)?)(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)([\s\S]*)$/);
    if (!m) return;
    const prefix = m[1] || '';
    const numStr = m[2] || '';
    const suffix = m[3] || '';
    // Determine if dots are thousand separators (e.g. 16.496 or 1.546.346.334) or decimal (3.38)
    const isThousandDots = /^\d{1,3}(?:\.\d{3})+$/.test(numStr);
    let decimals = 0;
    let decChar = '.';
    let target = 0;
    if (isThousandDots) {
      target = Number(numStr.replace(/\./g, ''));
    } else if (/[.,]/.test(numStr)) {
      decChar = numStr.indexOf(',') > -1 ? ',' : '.';
      const pts = numStr.split(decChar);
      decimals = pts[1] ? pts[1].length : 0;
      target = Number(pts[0] + '.' + (pts[1] || '0'));
    } else {
      target = Number(numStr);
    }
    if (!isFinite(target) || target <= 0) return;
    const dur = duration || 1050;
    const t0 = performance.now();
    const fmtVal = function (val) {
      if (isThousandDots) {
        return Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      }
      if (decimals > 0) {
        return val.toFixed(decimals).replace('.', decChar);
      }
      return String(Math.round(val));
    };
    textNode.nodeValue = prefix + fmtVal(0) + suffix;
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 4);
      if (p < 1) {
        textNode.nodeValue = prefix + fmtVal(target * eased) + suffix;
        requestAnimationFrame(step);
      } else {
        textNode.nodeValue = orig;
      }
    }
    requestAnimationFrame(step);
  }

  function animateContainerDataViz(el) {
    if (!el || el.dataset.simVizDone === '1') return;
    el.dataset.simVizDone = '1';

    // 1. Count-up numbers & percentages (KPI values, pills, SVG numbers, ratios, ER%)
    const numTargets = el.querySelectorAll('.stat-val, .pv-stat-val, .stat-top .pill, .card-navy div[style*="font-size:22px"], svg text, [data-countup]');
    numTargets.forEach(function (nt) {
      if (nt.dataset.simCounted === '1') return;
      nt.dataset.simCounted = '1';
      for (let i = 0; i < nt.childNodes.length; i++) {
        const cn = nt.childNodes[i];
        if (cn.nodeType === 3 && /\d/.test(cn.nodeValue || '')) {
          animateTextNodeCountUp(cn, 880);
          break;
        }
      }
    });
    // Also animate campaign progress ratios (e.g., 4/100) & ER% cells in tables
    el.querySelectorAll('strong, td, span.tabular').forEach(function (tEl) {
      if (tEl.dataset.simCounted === '1' || tEl.children.length > 0) return;
      const txt = (tEl.textContent || '').trim();
      if (/^\d+\s*\/\s*\d+$/.test(txt) || /^\d+(?:[.,]\d+)?%$/.test(txt) || /^Rp\s*[\d.]+$/.test(txt)) {
        tEl.dataset.simCounted = '1';
        if (tEl.firstChild && tEl.firstChild.nodeType === 3) {
          animateTextNodeCountUp(tEl.firstChild, 820);
        }
      }
    });

    // 2. Horizontal & vertical bars (0 -> target)
    const bars = el.querySelectorAll('[data-sim-bar-target]');
    bars.forEach(function (bar, idx) {
      const targetW = bar.dataset.simBarTarget;
      if (!targetW) return;
      setTimeout(function () {
        bar.classList.add('sim-bar-anim');
        bar.style.width = targetW;
      }, 45 + Math.min(idx, 12) * 45);
    });
    const vbars = el.querySelectorAll('[data-sim-vbar-target]');
    vbars.forEach(function (bar, idx) {
      const targetH = bar.dataset.simVbarTarget;
      if (!targetH) return;
      setTimeout(function () {
        bar.classList.add('sim-bar-anim');
        bar.style.height = targetH;
      }, 65 + Math.min(idx, 12) * 70);
    });

    // 3. SVG Donut / Ring circles (stroke-dasharray)
    const rings = el.querySelectorAll('circle[data-sim-dash]');
    rings.forEach(function (c, idx) {
      const targetLen = parseFloat(c.dataset.simDashLen || '0');
      const circ = parseFloat(c.dataset.simDashCirc || '151');
      const targetOff = parseFloat(c.dataset.simDashOff || '0');
      const dur = 1150;
      const delay = idx * 100;
      setTimeout(function () {
        const t0 = performance.now();
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 4);
          c.setAttribute('stroke-dasharray', (targetLen * eased).toFixed(2) + ' ' + circ);
          if (targetOff) c.setAttribute('stroke-dashoffset', (targetOff * eased).toFixed(2));
          if (p < 1) requestAnimationFrame(step);
          else {
            c.setAttribute('stroke-dasharray', c.dataset.simDash);
            if (c.dataset.simDashOffOrig !== undefined && c.dataset.simDashOffOrig !== '') {
              c.setAttribute('stroke-dashoffset', c.dataset.simDashOffOrig);
            }
          }
        }
        requestAnimationFrame(step);
      }, delay);
    });

    // 4. SVG Line chart paths (draw from left to right) & data-point dots
    const paths = el.querySelectorAll('path[data-sim-pathlen]');
    paths.forEach(function (pth) {
      const len = parseFloat(pth.dataset.simPathlen || '0');
      if (!len) return;
      pth.style.transition = 'stroke-dashoffset 1.18s cubic-bezier(0.16, 1, 0.3, 1)';
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          pth.style.strokeDashoffset = '0';
        });
      });
    });
    const dots = el.querySelectorAll('.sim-svg-dot');
    dots.forEach(function (d, idx) {
      setTimeout(function () { d.classList.add('sim-dot-in'); }, 180 + Math.min(idx, 15) * 65);
    });
  }

  function prepareDataVizInitialState(el) {
    // Prepare horizontal & vertical bars at 0 before reveal
    const barSelectors = '.prog-fill, .pv-prog-bar > i, div[style*="height:100%"][style*="width:"]';
    el.querySelectorAll(barSelectors).forEach(function (bar) {
      const w = bar.style.width;
      if (w && /%$/.test(w.trim()) && parseFloat(w) > 0) {
        bar.dataset.simBarTarget = w;
        bar.style.transition = 'none';
        bar.style.width = '0%';
      }
    });
    el.querySelectorAll('[data-sim-vbar-target]').forEach(function (bar) {
      bar.style.transition = 'none';
      bar.style.height = '0px';
    });
    // Prepare SVG donut/ring circles at 0 length
    el.querySelectorAll('svg circle[stroke-dasharray]').forEach(function (c) {
      const raw = String(c.getAttribute('stroke-dasharray') || '').trim();
      const pts = raw.split(/[\s,]+/).map(Number);
      if (pts.length >= 2 && isFinite(pts[0]) && isFinite(pts[1]) && pts[0] > 0) {
        c.dataset.simDash = raw;
        c.dataset.simDashLen = String(pts[0]);
        c.dataset.simDashCirc = String(pts[1]);
        const off = c.getAttribute('stroke-dashoffset');
        c.dataset.simDashOffOrig = off !== null ? String(off) : '';
        c.dataset.simDashOff = off !== null ? String(parseFloat(off) || 0) : '0';
        c.setAttribute('stroke-dasharray', '0 ' + pts[1]);
        if (off !== null) c.setAttribute('stroke-dashoffset', '0');
      }
    });
    // Prepare SVG line chart paths & dots
    el.querySelectorAll('svg path[fill="none"][stroke]').forEach(function (pth) {
      try {
        const len = pth.getTotalLength();
        if (len && len > 24) {
          pth.dataset.simPathlen = String(len);
          pth.style.strokeDasharray = String(len);
          pth.style.strokeDashoffset = String(len);
        }
      } catch (_) {}
    });
    el.querySelectorAll('svg circle[r]').forEach(function (c) {
      if (c.hasAttribute('stroke-dasharray') || c.dataset.simDash) return;
      const r = parseFloat(c.getAttribute('r') || '0');
      if (r > 0 && r <= 8) {
        c.classList.add('sim-svg-dot');
      }
    });
  }

  function runPageMotion(node, vizOnly) {
    if (!node) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      if (_pageAnimObserver) {
        _pageAnimObserver.disconnect();
        _pageAnimObserver = null;
      }
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.getAll().forEach(function (st) { st.kill(); });
      }
      const blocks = Array.from(node.querySelectorAll('.page-header, .hero-card, .ecard, .card, .kpi-card, .service-card, .pv-stat'));
      // Filter out nested cards inside already-tracked cards so stagger stays crisp
      const topBlocks = blocks.filter(function (el) {
        let p = el.parentElement;
        while (p && p !== node) {
          if (blocks.indexOf(p) > -1) return false;
          p = p.parentElement;
        }
        return true;
      });
      if (!topBlocks.length) return;

      topBlocks.forEach(function (el) {
        if (!vizOnly) el.classList.add('sim-reveal');
        prepareDataVizInitialState(el);
      });

      const revealEl = function (el, idx) {
        const delay = vizOnly ? Math.min(idx, 6) * 28 : Math.min(idx, 8) * 52;
        setTimeout(function () {
          if (!vizOnly) el.classList.add('sim-revealed');
          animateContainerDataViz(el);
        }, delay);
      };

      if (typeof IntersectionObserver !== 'undefined') {
        let batchIdx = 0;
        let batchTimer = null;
        _pageAnimObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            const target = entry.target;
            _pageAnimObserver.unobserve(target);
            revealEl(target, batchIdx++);
            clearTimeout(batchTimer);
            batchTimer = setTimeout(function () { batchIdx = 0; }, 120);
          });
        }, { threshold: 0.05, rootMargin: '0px 0px -15px 0px' });

        topBlocks.forEach(function (el) {
          _pageAnimObserver.observe(el);
        });
      } else {
        topBlocks.forEach(function (el, i) { revealEl(el, i); });
      }
    } catch (e) {}
  }

  let _pendingRestoreScrollRoute = '';
  let _scrollSaveTimer = null;
  function saveRouteScroll(route) {
    if (!route) return;
    try {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      sessionStorage.setItem('simhumas:scroll:' + route, String(Math.round(y)));
    } catch (e) {}
  }
  function restoreRouteScrollIfPending(route) {
    if (!_pendingRestoreScrollRoute || _pendingRestoreScrollRoute !== route) return;
    _pendingRestoreScrollRoute = '';
    try {
      const y = Number(sessionStorage.getItem('simhumas:scroll:' + route) || '0');
      if (y > 10) {
        setTimeout(function () {
          if (window.__lenis && typeof window.__lenis.scrollTo === 'function') {
            window.__lenis.scrollTo(y, { immediate: true });
          } else {
            window.scrollTo(0, y);
          }
        }, 60);
      }
    } catch (e) {}
  }

  function postRenderHook(route) {
    if (window.__lenis && typeof window.__lenis.resize === 'function') {
      try { window.__lenis.resize(); } catch (e) {}
    }
    restoreRouteScrollIfPending(route);
    if ((route === 'servicedesk' || route === 'beranda') && Views.initNewsAutoSlide) Views.initNewsAutoSlide();
    if ((route === 'servicedesk' || route === 'beranda') && _activeParams && _activeParams.scroll === 'layanan' && Views.scrollToServices) {
      setTimeout(function () { Views.scrollToServices(); }, 120);
    }
    if (route === 'humas' && Views.autoSyncBeritaDatesIfNeeded) Views.autoSyncBeritaDatesIfNeeded();
    if (route === 'login' && Views.initGoogleSignIn) Views.initGoogleSignIn();
    if (route === 'ajukan' && Views.onFormJenisChange) Views.onFormJenisChange();
    if (route === 'tiket' && Views.renderTiketRows) Views.renderTiketRows();
    if (route === 'inventaris' && Views.renderAsetRows) Views.renderAsetRows();
    if (route === 'dam' && Views.renderDamGrid) Views.renderDamGrid();
    if (route === 'arsip' && Views.renderArsipRows) Views.renderArsipRows();
    if (route === 'laporan' && Views.renderLaporanRows) Views.renderLaporanRows();
    if (route === 'verifikasi' && Views.runVerifikasi) Views.runVerifikasi();
  }

  // ==========================================================================
  // RENDER NAVIGASI: 4 MENU BERSIH (PUBLIK/USER) VS WORKSPACE INTERNAL (ADMIN)
  // ==========================================================================
  function renderNavigationForRole() {
    const u = Store.user;
    const isInternal = Store.isInternal();
    const desktopNav = document.getElementById('desktopNav');
    const sidebar = document.getElementById('adminSidebar');
    const drawer = document.getElementById('mobileDrawerLinks');
    const bottomNav = document.getElementById('mobileBottomNav');
    const ctaSlot = document.getElementById('primaryCtaSlot');
    const roleInd = document.getElementById('topRoleIndicator');
    const brandLink = document.getElementById('brandHomeLink');
    const brandText = document.getElementById('brandTitleText');

    if (roleInd) {
      roleInd.textContent = u
        ? (isInternal ? ('🛡️ Workspace Internal: ' + u.role + (Store.isPimpinan && Store.isPimpinan() ? (Store.isReadOnlyPimpinan() ? ' (Mode Baca-Saja)' : ' (Akses Penuh)') : '')) : '👤 Akun ' + u.role)
        : 'Portal Layanan 3-in-1 (Mahasiswa • Dosen • Eksternal)';
    }
    if (brandLink) brandLink.setAttribute('href', '#/' + ((isInternal || (u && u.role === 'Driver')) ? Store.getHomeRoute() : 'servicedesk'));
    if (brandText) {
      brandText.innerHTML = isInternal
        ? 'SIM-HUMAS <small class="brand-int-badge" style="font-size:10.5px;background:var(--gold);color:var(--navy-deep);padding:2px 6px;border-radius:5px;margin-left:4px;vertical-align:middle;">INTERNAL</small>'
        : 'SIM-HUMAS';
    }

    // 1. DESKTOP NAVBAR
    if (desktopNav) {
      if (u && u.role === 'Driver') {
        desktopNav.innerHTML = `
          <a href="#/booking" class="nav-item" data-nav="booking">${icon('calendar-check')} Kalender Jadwal &amp; Kendaraan</a>
          <a href="#/profil" class="nav-item" data-nav="profil">${icon('user')} Profil Akun</a>
        `;
      } else if (!isInternal) {
        const myCount = u ? Store.getMyTickets().filter(function (t) {
          return ['Disetujui', 'Selesai', 'Dibatalkan', 'Ditolak'].indexOf(t.status) === -1;
        }).length : 0;
        const svcItems = Store.getServices();
        const svcIcons = {
          'Peminjaman Ruangan': 'building',
          'Peminjaman Barang': 'box',
          'Pengajuan Barang': 'shopping-bag',
          'Laporan Kerusakan': 'wrench',
          'Publikasi Berita': 'megaphone',
          'Dokumentasi/Kerjasama Kegiatan': 'video',
          'Permintaan Desain': 'palette'
        };
        desktopNav.innerHTML = `
          <a href="#/servicedesk" class="nav-item" data-nav="servicedesk">${icon('headset')} Servicedesk</a>
          <div class="nav-dropdown">
            <button type="button" class="nav-item nav-drop-btn" data-nav="ajukan" onclick="this.parentElement.classList.toggle('open')">
              ${icon('file-plus')} Ajukan Layanan ${icon('chevron-down')}
            </button>
            <div class="dropdown-menu" data-lenis-prevent>
              ${svcItems.map(sv => `
                <a href="#/ajukan?jenis=${encodeURIComponent(sv)}" class="drop-item" data-nav="ajukan">
                  <span class="drop-ico bg-navy-soft">${icon(svcIcons[sv] || 'file-plus')}</span>
                  <div><strong>${UIHelpers.esc(sv)}</strong></div>
                </a>
              `).join('')}
            </div>
          </div>
          <a href="#/lacak-tiket" class="nav-item" data-nav="lacak-tiket">${icon('ticket')} Lacak Tiket ${myCount ? `<span class="pill pill-warn" style="padding:1px 7px;font-size:11px;">${myCount}</span>` : ''}</a>
          ${u ? `<a href="#/booking" class="nav-item" data-nav="booking">${icon('calendar-check')} Kalender</a>` : ''}
          <a href="#/masukan" class="nav-item" data-nav="masukan">${icon('mail')} Masukan</a>
          <button type="button" class="nav-item" style="background:none;border:none;cursor:pointer;" onclick="if(window.SimTour)SimTour.start('public')" title="Tur Panduan">${icon('sparkles')} Panduan</button>
        `;
      } else {
        const allowed = Store.getAllowedAdminModules();
        const groups = {};
        allowed.forEach(m => {
          if (m.route === 'admin-dashboard') return;
          if (!groups[m.group]) groups[m.group] = [];
          groups[m.group].push(m);
        });

        // Navbar atas dibuat ringkas: Dashboard + satu menu "Semua Modul" (mega menu) + Portal Publik.
        // Seluruh modul tetap tersedia lengkap di sidebar kiri.
        desktopNav.innerHTML = `
          <a href="#/admin-dashboard" class="nav-item" data-nav="admin-dashboard">${icon('grid')} Dashboard</a>
          <div class="nav-dropdown" data-group="mega">
            <button type="button" class="nav-item nav-drop-btn" aria-expanded="false">
              <span>Semua Modul</span>
              <span class="chev">${icon('chevron-down')}</span>
            </button>
            <div class="dropdown-menu dropdown-mega" data-lenis-prevent>
              ${Object.keys(groups).map(gName => `
                <div class="mega-col">
                  <div class="mega-title">${UIHelpers.esc(gName)}</div>
                  ${groups[gName].map(m => `
                    <a href="#/${m.route}" class="drop-item" data-nav="${m.route}">
                      <span class="drop-ico ${m.bg}">${icon(m.ico)}</span>
                      <div><strong>${UIHelpers.esc(m.title)}</strong><small>${UIHelpers.esc(m.sub)}</small></div>
                    </a>
                  `).join('')}
                </div>
              `).join('')}
            </div>
          </div>
          <a href="#/servicedesk" class="nav-item" data-nav="servicedesk" title="Lihat tampilan Portal 3-in-1 Publik">${icon('eye')} Portal Publik</a>
        `;

        desktopNav.querySelectorAll('.nav-drop-btn').forEach(btn => {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const wrap = btn.parentElement;
            const wasOpen = wrap.classList.contains('open');
            closeAllDropdowns();
            if (!wasOpen) wrap.classList.add('open');
          });
        });
      }
    }

    // 2. PRIMARY CTA DI KANAN ATAS
    if (ctaSlot) {
      if (!isInternal) {
        ctaSlot.innerHTML = ''; // Sudah ada menu "Ajukan Layanan" yang jelas di 4 menu utama agar navbar makin lega & bersih!
      } else {
        ctaSlot.innerHTML = Store.usesAdminShell(_activeRoute)
          ? `<a href="#/ajukan" class="btn btn-navy btn-sm" data-nav="ajukan">${icon('plus')} Input Tiket</a>`
          : `<a href="#/${Store.getHomeRoute()}" class="btn btn-gold btn-sm">${icon('shield-check')} Kembali ke Dashboard</a>`;
      }
    }

    // 3. SIDEBAR KIRI PERMANEN KHUSUS KEPALA UNIT, STAF & ADMIN
    if (sidebar) {
      if (!isInternal) {
        if (_lastSidebarSig !== '') {
          sidebar.innerHTML = '';
          _lastSidebarSig = '';
          _sbScrollTop = 0;
        }
      } else {
        const curScrollEl = sidebar.querySelector('.sb-nav-scroll');
        if (curScrollEl) _sbScrollTop = curScrollEl.scrollTop;
        const allowed = Store.getAllowedAdminModules();
        const sigParts = [
          u.email || '', u.role || '', u.nama || '', u.unit || '',
          allowed.map(m => m.route + ':' + (m.badgeFn ? m.badgeFn(Store.data) : 0)).join(',')
        ].join('|');

        if (_lastSidebarSig !== sigParts) {
          _lastSidebarSig = sigParts;
          const grouped = {};
          allowed.forEach(m => {
            if (!grouped[m.group]) grouped[m.group] = [];
            grouped[m.group].push(m);
          });
          sidebar.innerHTML = `
            <div class="sb-top-pinned">
              <div class="sb-role-box">
                <span class="sb-role-tag">${UIHelpers.esc(u.role)}</span>
                <strong style="display:block;font-size:13.5px;color:#fff;">${UIHelpers.esc(u.nama)}</strong>
                <small style="color:rgba(255,255,255,0.68);font-size:11.5px;">${UIHelpers.esc(u.unit)}</small>
              </div>
            </div>
            <div class="sb-nav-scroll" data-lenis-prevent>
              ${Object.keys(grouped).map(g => `
                <div class="sb-group-label">${UIHelpers.esc(g)}</div>
                ${grouped[g].map(m => {
                  const badge = m.badgeFn ? m.badgeFn(Store.data) : 0;
                  return `
                    <a href="#/${m.route}" class="sb-link" data-nav="${m.route}">
                      <span class="sb-link-left">${icon(m.ico)} <span>${UIHelpers.esc(m.title)}</span></span>
                      ${badge ? `<span class="sb-badge">${badge}</span>` : ''}
                    </a>
                  `;
                }).join('')}
              `).join('')}
            </div>
            <div class="sb-bottom-pinned">
              <button type="button" class="sb-link" style="width:100%;background:rgba(245,196,67,0.12);border:1px solid rgba(245,196,67,0.28);cursor:pointer;justify-content:space-between;" onclick="if(window.SimTour)SimTour.start(Store.isPimpinan&&Store.isPimpinan()?'pimpinan':undefined)">
                <span class="sb-link-left">${icon('sparkles')} <span>Tur Panduan</span></span>
                <span style="font-size:10px;background:#F5C443;color:#0B2945;padding:2px 7px;border-radius:999px;font-weight:800;">Mulai</span>
              </button>
              <button type="button" class="sb-link" style="width:100%;background:none;border:none;cursor:pointer;" onclick="if(window.SimTour)SimTour.installPwa()">
                <span class="sb-link-left">${icon('download')} <span>Pasang Aplikasi di HP</span></span>
              </button>
              <a href="#/servicedesk" class="sb-link" data-nav="servicedesk">
                <span class="sb-link-left">${icon('eye')} <span>Lihat Web Publik</span></span>
              </a>
            </div>
          `;
          const newScrollEl = sidebar.querySelector('.sb-nav-scroll');
          if (newScrollEl) {
            newScrollEl.scrollTop = _sbScrollTop;
            newScrollEl.addEventListener('scroll', function () {
              _sbScrollTop = newScrollEl.scrollTop;
            }, { passive: true });
          }
        }
      }
    }

    // 4. MOBILE DRAWER & BOTTOM NAV (4 Menu Bersih untuk Publik/Mahasiswa/Dosen!)
    if (drawer) {
      if (!isInternal) {
        const items = [
          ['servicedesk', 'SIM-HUMAS Servicedesk', 'headset'],
          ['ajukan', 'Ajukan Layanan (3-in-1)', 'file-plus'],
          ...(u ? [['booking', 'Kalender Jadwal Ruangan', 'calendar-check']] : []),
          ['lacak-tiket', 'Pelacakan Tiket', 'ticket'],
          ['masukan', 'Masukan Layanan', 'mail'],
          ...(!u ? [['login', 'Masuk Akun Kampus', 'log-in']] : [])
        ];
        drawer.innerHTML = `
          <div style="padding:8px 10px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Portal Layanan SIM-HUMAS</div>
          ${items.map(it => `<a href="#/${it[0]}" class="drop-item" data-nav="${it[0]}">${icon(it[2])} <strong>${it[1]}</strong></a>`).join('')}
          <hr style="border:none;border-top:1px solid var(--border-light);margin:8px 0;"/>
          <button type="button" class="drop-item" style="width:100%;background:none;border:none;text-align:left;cursor:pointer;" onclick="document.getElementById('mobileDrawer')?.classList.remove('open');document.getElementById('mobileDrawerBackdrop')?.classList.remove('open');if(window.SimTour)SimTour.start('public')">${icon('sparkles')} <strong>Tur Panduan</strong></button>
          <button type="button" class="drop-item" style="width:100%;background:none;border:none;text-align:left;cursor:pointer;" onclick="document.getElementById('mobileDrawer')?.classList.remove('open');document.getElementById('mobileDrawerBackdrop')?.classList.remove('open');if(window.SimTour)SimTour.installPwa()">${icon('download')} <strong>Pasang Aplikasi di HP</strong></button>
        `;
      } else {
        const allowed = Store.getAllowedAdminModules();
        drawer.innerHTML = `
          <div style="padding:8px 10px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Workspace ${UIHelpers.esc(u.role)}</div>
          ${allowed.map(m => `<a href="#/${m.route}" class="drop-item" data-nav="${m.route}">${icon(m.ico)} <strong>${UIHelpers.esc(m.title)}</strong></a>`).join('')}
          <hr style="border:none;border-top:1px solid var(--border-light);margin:8px 0;"/>
          <button type="button" class="drop-item" style="width:100%;background:none;border:none;text-align:left;cursor:pointer;" onclick="document.getElementById('mobileDrawer')?.classList.remove('open');document.getElementById('mobileDrawerBackdrop')?.classList.remove('open');if(window.SimTour)SimTour.start(Store.isPimpinan&&Store.isPimpinan()?'pimpinan':undefined)">${icon('sparkles')} <strong>Tur Panduan</strong></button>
          <button type="button" class="drop-item" style="width:100%;background:none;border:none;text-align:left;cursor:pointer;" onclick="document.getElementById('mobileDrawer')?.classList.remove('open');document.getElementById('mobileDrawerBackdrop')?.classList.remove('open');if(window.SimTour)SimTour.installPwa()">${icon('download')} <strong>Pasang Aplikasi di HP</strong></button>
          <a href="#/servicedesk" class="drop-item" data-nav="servicedesk">${icon('eye')} <strong>Lihat Web Publik</strong></a>
        `;
      }
    }

    if (bottomNav) {
      if (u && u.role === 'Driver') {
        bottomNav.innerHTML = `
          <a href="#/booking" class="mb-item" data-nav="booking">${icon('calendar-check')}<span>Kalender</span></a>
          <a href="#/profil" class="mb-item" data-nav="profil">${icon('user')}<span>Profil</span></a>
        `;
      } else if (!isInternal) {
        bottomNav.innerHTML = u ? `
          <a href="#/servicedesk" class="mb-item" data-nav="servicedesk">${icon('headset')}<span>Servicedesk</span></a>
          <a href="#/ajukan" class="mb-item" data-nav="ajukan">${icon('file-plus')}<span>Ajukan</span></a>
          <a href="#/booking" class="mb-item" data-nav="booking">${icon('calendar-check')}<span>Kalender</span></a>
          <a href="#/lacak-tiket" class="mb-item" data-nav="lacak-tiket">${icon('ticket')}<span>Tiket</span></a>
          <a href="#/profil" class="mb-item" data-nav="profil">${icon('user')}<span>Akun</span></a>
        ` : `
          <a href="#/servicedesk" class="mb-item" data-nav="servicedesk">${icon('headset')}<span>Servicedesk</span></a>
          <a href="#/ajukan" class="mb-item" data-nav="ajukan">${icon('file-plus')}<span>Ajukan</span></a>
          <a href="#/lacak-tiket" class="mb-item" data-nav="lacak-tiket">${icon('ticket')}<span>Lacak Tiket</span></a>
          <a href="#/masukan" class="mb-item" data-nav="masukan">${icon('mail')}<span>Masukan</span></a>
          <a href="#/login" class="mb-item" data-nav="login">${icon('user')}<span>Masuk</span></a>
        `;
      } else if (u && (u.role === 'Koordinator Media' || u.role === 'Staf Media')) {
        bottomNav.innerHTML = `
          <a href="#/media" class="mb-item" data-nav="media">${icon('grid')}<span>Dashboard</span></a>
          <a href="#/media-kalender" class="mb-item" data-nav="media-kalender">${icon('calendar-check')}<span>Kalender</span></a>
          <a href="#/media-toolkit" class="mb-item" data-nav="media-toolkit">${icon('palette')}<span>Toolkit</span></a>
          <a href="#/analytics" class="mb-item" data-nav="analytics">${icon('trending-up')}<span>Analytics</span></a>
          <a href="#/servicedesk" class="mb-item" data-nav="servicedesk">${icon('eye')}<span>Publik</span></a>
        `;
      } else if (u && u.role === 'Staf Sarpras') {
        bottomNav.innerHTML = `
          <a href="#/inventaris" class="mb-item" data-nav="inventaris">${icon('box')}<span>Inventaris</span></a>
          <a href="#/kelola-fasilitas" class="mb-item" data-nav="kelola-fasilitas">${icon('building')}<span>Fasilitas</span></a>
          <a href="#/maintenance" class="mb-item" data-nav="maintenance">${icon('wrench')}<span>Perbaikan</span></a>
          <a href="#/tiket" class="mb-item" data-nav="tiket">${icon('ticket')}<span>Tiket</span></a>
          <a href="#/servicedesk" class="mb-item" data-nav="servicedesk">${icon('eye')}<span>Publik</span></a>
        `;
      } else {
        const firstMod = (Store.getAllowedAdminModules()[1] || { route: 'tiket', ico: 'ticket' });
        bottomNav.innerHTML = `
          <a href="#/admin-dashboard" class="mb-item" data-nav="admin-dashboard">${icon('grid')}<span>Pantau</span></a>
          <a href="#/${Store.canAccess('dasbor') ? 'dasbor' : firstMod.route}" class="mb-item" data-nav="${Store.canAccess('dasbor') ? 'dasbor' : firstMod.route}">${icon('shield-check')}<span>Keputusan</span></a>
          <a href="#/${Store.canAccess('tiket') ? 'tiket' : firstMod.route}" class="mb-item" data-nav="${Store.canAccess('tiket') ? 'tiket' : firstMod.route}">${icon('ticket')}<span>Tiket</span></a>
          <a href="#/booking" class="mb-item" data-nav="booking">${icon('calendar-check')}<span>Jadwal</span></a>
          <a href="#/servicedesk" class="mb-item" data-nav="servicedesk">${icon('eye')}<span>Publik</span></a>
        `;
      }
    }
  }

  function mountAndShow(route, params, skipAnim) {
    const t0 = performance.now();
    const root = document.getElementById('appRoot');
    if (!root) return;

    if (route === 'beranda') route = 'servicedesk';
    if (route === 'pengajuan-saya') route = 'lacak-tiket';
    if (route === 'portal') route = Store.getHomeRoute();

    if (route !== 'login' && !Store.canAccess(route)) {
      if (route === 'booking' && !Store.user) {
        App.toast('Kalender jadwal ruangan khusus pengguna terdaftar. Silakan masuk akun terlebih dahulu.', 'warn');
        route = 'login';
      } else {
        App.toast('Halaman tersebut khusus internal pengelola.', 'err');
        route = Store.getHomeRoute();
      }
    }

    if (Store.user && !Store.isInternal() && Store.isProfileIncomplete() && route !== 'profil' && route !== 'login') {
      App.toast('Lengkapi identitas Anda terlebih dahulu sebelum mengajukan layanan.', 'warn');
      route = 'profil';
    }

    _activeRoute = route;
    _activeParams = params || {};

    const useShell = Store.usesAdminShell(route);
    document.body.classList.toggle('mode-admin-shell', useShell);
    document.body.classList.toggle('pimpinan-readonly', !!(Store.isReadOnlyPimpinan && Store.isReadOnlyPimpinan()));

    renderNavigationForRole();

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
    if (!skipAnim) {
      _hasAnimatedInitial = true;
      runPageMotion(node);
    }

    updateNavHighlight(route);
    if (window.SimI18n) window.SimI18n.refresh();
    closeAllDropdowns();
    if (window.SimTour && route !== 'login' && route !== 'kir' && route !== 'verifikasi') {
      SimTour.autoCheck();
    }
    closeMobileDrawer();
    if (window.__lenis) {
      window.__lenis.resize();
      if (!skipAnim) window.__lenis.scrollTo(0, { immediate: true, force: true });
    }
    if (!skipAnim) window.scrollTo(0, 0);

    const elapsed = Math.max(1, Math.round(performance.now() - t0));
    if (!API.isLive) {
      const pf = document.getElementById('perfFooter');
      if (pf) pf.textContent = '⚡ Render ' + elapsed + 'ms';
    }

    API.revalidateIfStale(false);
  }

  function updateNavHighlight(route) {
    document.querySelectorAll('.nav-item, .drop-item, .mb-item, .sb-link').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('[data-nav="' + route + '"]').forEach(el => el.classList.add('active'));
    document.querySelectorAll('.nav-dropdown').forEach(dd => {
      if (dd.querySelector('.drop-item.active')) {
        dd.querySelector('.nav-drop-btn')?.classList.add('active');
      }
    });
  }

  function renderAuthArea() {
    const area = document.getElementById('authArea');
    if (!area) return;
    const u = Store.user;
    if (!u) {
      area.innerHTML = `<a href="#/login" class="btn btn-gold btn-sm" data-nav="login">${icon('log-in')} Masuk</a>`;
      return;
    }
    const initials = String(u.nama || 'U').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const avatarUrl = Store.getAvatar(u);
    const isInternal = Store.isInternal();
    // Di produksi GAS Live, switcher simulasi HANYA tampil jika login sebagai Super Admin (agar akun Mahasiswa asli bersih 100%)
    const showUatSwitcher = !API.isLive || u.role === 'Super Admin';

    area.innerHTML = `
      <div class="user-menu-wrap" id="userMenuWrap">
        <button type="button" class="user-pill" onclick="document.getElementById('userMenuWrap').classList.toggle('open')">
          <span class="user-avatar" style="${isInternal ? 'background:var(--navy);color:var(--gold);' : 'background:#087E85;color:#fff;'}overflow:hidden;">
            ${avatarUrl ? `<img src="${avatarUrl}" alt="Foto" style="width:100%;height:100%;object-fit:cover;"/>` : initials}
          </span>
          <span class="user-meta hide-sm">
            <strong>${UIHelpers.esc(u.nama)}</strong>
            <small>${UIHelpers.esc(u.role)}</small>
          </span>
        </button>
        <div class="user-dropdown">
          <div style="padding:8px;border-bottom:1px solid var(--border-light);margin-bottom:8px;">
            <span class="pill ${isInternal ? 'pill-navy' : 'pill-ok'}" style="margin-bottom:4px;">${isInternal ? 'Pengelola Internal' : 'Pemohon Terdaftar'}</span>
            <strong style="display:block;font-size:13.5px;">${UIHelpers.esc(u.nama)}</strong>
            <small style="color:var(--text-muted);">${UIHelpers.esc(u.email)} • ${UIHelpers.esc(u.unit)}</small>
          </div>

          ${showUatSwitcher ? `
            <div style="padding:4px 8px 8px;border-bottom:1px solid var(--border-light);margin-bottom:6px;">
              <small style="color:var(--text-muted);display:block;margin-bottom:6px;font-weight:700;">Simulasi Peran (UAT):</small>
              <select class="select" style="height:34px;font-size:12.5px;" onchange="Views.quickDemoRole(this.value)">
                <optgroup label="🌐 Portal 3-in-1 (4 Menu Bersih)">
                  <option value="Mahasiswa" ${u.role === 'Mahasiswa' ? 'selected' : ''}>Mahasiswa</option>
                  <option value="Dosen & Tendik" ${u.role === 'Dosen & Tendik' ? 'selected' : ''}>Dosen &amp; Tendik</option>
                  <option value="Eksternal">Tamu Eksternal (Tanpa Login)</option>
                </optgroup>
                <optgroup label="🛡️ Backoffice Kepala Unit &amp; Admin">
                  ${['Kepala Unit','Super Admin','Staf Media','Staf Humas','Staf Sarpras','Teknisi','Pimpinan Kampus'].map(r => `
                    <option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>
                  `).join('')}
                </optgroup>
              </select>
            </div>
          ` : ''}

          <a href="#/profil" class="drop-item" style="padding:8px;">${icon('user')} <span>Profil &amp; E-SimHumas Card</span></a>
          ${isInternal
            ? `<a href="#/${Store.getHomeRoute()}" class="drop-item" style="padding:8px;">${icon('grid')} <span>Buka Dashboard Internal</span></a>`
            : `<a href="#/lacak-tiket" class="drop-item" style="padding:8px;">${icon('ticket')} <span>Tiket Pengajuan Saya</span></a>`}
          ${Store.canAccess('admin')
            ? `<a href="#/admin" class="drop-item" style="padding:8px;">${icon('settings')} <span>Pengaturan Super Admin</span></a>`
            : ''}
          <button type="button" class="drop-item" style="width:100%;border:none;background:transparent;color:var(--danger);padding:8px;" onclick="App.doLogout()">${icon('log-out')} <span>Keluar Akun</span></button>
        </div>
      </div>
    `;
  }

  function closeAllDropdowns() {
    document.querySelectorAll('.nav-dropdown.open, .user-menu-wrap.open').forEach(el => el.classList.remove('open'));
  }

  function closeMobileDrawer() {
    document.getElementById('mobileDrawer')?.classList.remove('open');
    document.getElementById('mobileDrawerBackdrop')?.classList.remove('open');
  }

  function openGlobalSearch() {
    const label = Store.isInternal() ? 'Pencarian Workspace ' + Store.role : 'Pencarian Cepat Layanan';
    App.openModal(label + ' (Ctrl + K)', `
      <input type="search" class="input mb-16" id="gsInput" placeholder="${Store.isInternal() ? 'Cari modul kerja, nomor tiket, atau kode aset...' : 'Cari jenis layanan atau jadwal ruangan...'}" autofocus oninput="App.runGlobalSearch(this.value)" />
      <div id="gsResults" style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto;"></div>
    `, `<button class="btn btn-outline btn-sm" onclick="App.closeModal()">Tutup (Esc)</button>`);
    App.runGlobalSearch('');
    setTimeout(() => document.getElementById('gsInput')?.focus(), 40);
  }

  function applyLang(lang, isUserClick) {
    const dict = I18N[lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === lang));
    if (window.SimI18n) window.SimI18n.apply(lang, !!isUserClick);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const ico = document.getElementById('themeIcon');
    if (ico) ico.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    localStorage.setItem('simhumas:theme', theme);
  }

  function instantScrollTo(x, y) {
    try {
      window.scrollTo({ left: x, top: y, behavior: 'instant' });
    } catch (e) {
      window.scrollTo(x, y);
    }
  }

  window.App = {
    go: function (route, query) {
      const target = '#/' + route + (query ? '?' + query : '');
      if (location.hash === target) {
        mountAndShow(route, {});
      } else {
        location.hash = target;
      }
    },

    rerenderActive: function () {
      const sx = window.scrollX || window.pageXOffset || 0;
      const sy = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      const curNode = _activeRoute ? _viewNodes[_activeRoute] : null;
      const prevH = curNode ? curNode.offsetHeight : 0;
      if (curNode && prevH > 0) curNode.style.minHeight = prevH + 'px';
      // Simpan fokus & posisi kursor kolom ketik agar pengguna bisa mengetik berkelanjutan
      let snap = null;
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.closest && ae.closest('#appRoot')) {
        let st = null, en = null;
        try { st = ae.selectionStart; en = ae.selectionEnd; } catch (e) {}
        snap = {
          id: ae.id || '', tag: ae.tagName, type: ae.getAttribute('type') || '',
          ph: ae.getAttribute('placeholder') || '', st: st, en: en
        };
      }
      mountAndShow(_activeRoute, _activeParams, true);
      if (snap) {
        let el = snap.id ? document.getElementById(snap.id) : null;
        if (!el) {
          const root = document.getElementById('appRoot');
          const cands = root ? root.querySelectorAll(snap.tag.toLowerCase()) : [];
          for (let i = 0; i < cands.length; i++) {
            const c = cands[i];
            if ((c.getAttribute('type') || '') === snap.type && (c.getAttribute('placeholder') || '') === snap.ph && snap.ph) { el = c; break; }
          }
        }
        if (el && el !== document.activeElement) {
          try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
        }
        if (el && snap.st !== null) {
          try { el.setSelectionRange(snap.st, snap.en); } catch (e) {}
        }
      }
      if (window.__lenis) window.__lenis.scrollTo(sy, { immediate: true, force: true });
      instantScrollTo(sx, sy);
      requestAnimationFrame(function () {
        if (sy > 0) {
          if (window.__lenis) window.__lenis.scrollTo(sy, { immediate: true, force: true });
          instantScrollTo(sx, sy);
        }
        if (curNode) curNode.style.minHeight = '';
      });
      const isTypingInput = !!(snap && (snap.tag === 'TEXTAREA' || ['button', 'submit', 'checkbox', 'radio', 'date'].indexOf((snap.type || '').toLowerCase()) === -1));
      if (!isTypingInput && _activeRoute && _viewNodes[_activeRoute]) {
        runPageMotion(_viewNodes[_activeRoute], true);
      }
    },

    doLogout: function () {
      try {
        ['pimpinan', 'media', 'sarpras'].forEach(function (k) {
          sessionStorage.removeItem('simhumas_tour_seen_sess_' + k);
        });
      } catch (e) {}
      Store.logout();
      App.toast('Anda telah keluar dari sesi.', 'ok');
      App.go('servicedesk');
    },

    openModal: function (title, bodyHtml, footHtml) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = bodyHtml;
      document.getElementById('modalFoot').innerHTML = footHtml || '';
      const bd = document.getElementById('modalBackdrop');
      bd.classList.add('open');
      bd.setAttribute('aria-hidden', 'false');
      if (window.__lenis) { try { window.__lenis.stop(); } catch (e) {} }
    },

    closeModal: function () {
      const bd = document.getElementById('modalBackdrop');
      bd.classList.remove('open');
      bd.setAttribute('aria-hidden', 'true');
      if (window.__lenis) { try { window.__lenis.start(); } catch (e) {} }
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

      if (!Store.isInternal()) {
        // Hanya 4 menu publik — nol kebocoran modul admin!
        const publicMenus = [
          ['servicedesk', 'SIM-HUMAS Servicedesk & FAQ', 'Menu Utama'],
          ['ajukan', 'Ajukan Layanan (Mahasiswa / Dosen / Eksternal)', 'Formulir'],
          ['lacak-tiket', 'Pelacakan Status Tiket & Unduh Surat', 'Pelacakan'],
          ['masukan', 'Masukan & Saran Layanan', 'Evaluasi']
        ];
        publicMenus.forEach(m => { if (!s || m[1].toLowerCase().includes(s)) hits.push({ label: m[1], sub: m[2], route: m[0] }); });
        Store.getMyTickets().forEach(t => {
          if (s && (t.no_tiket + ' ' + t.no_agenda + ' ' + t.judul).toLowerCase().includes(s)) {
            hits.push({ label: t.no_tiket + ' — ' + t.judul, sub: 'Tiket Saya • ' + t.status, route: 'lacak-tiket' });
          }
        });
      } else {
        Store.getAllowedAdminModules().forEach(m => {
          if (!s || (m.title + ' ' + m.sub).toLowerCase().includes(s)) {
            hits.push({ label: m.title, sub: 'Modul ' + m.group, route: m.route });
          }
        });
        Store.getScopedAdminTickets().forEach(t => {
          if (s && (t.no_tiket + ' ' + t.no_agenda + ' ' + t.judul + ' ' + t.pemohon).toLowerCase().includes(s)) {
            hits.push({ label: t.no_tiket + ' — ' + t.judul, sub: Store.getTicketOrigin(t) + ' • ' + t.status, route: Store.canAccess('tiket') ? 'tiket' : 'dasbor' });
          }
        });
      }

      box.innerHTML = hits.slice(0, 10).map(h => `
        <button type="button" class="decision-row" style="text-align:left;width:100%;display:flex;justify-content:space-between;align-items:center;" onclick="App.closeModal();App.go('${h.route}')">
          <div><strong style="display:block;font-size:13.5px;">${UIHelpers.esc(h.label)}</strong><small style="color:var(--text-muted);">${UIHelpers.esc(h.sub)}</small></div>
          ${icon('arrow-right')}
        </button>
      `).join('') || '<div style="text-align:center;padding:20px;color:var(--text-muted);">Tidak ditemukan hasil.</div>';
    }
  };

  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });

  document.addEventListener('DOMContentLoaded', function () {
    hydrateIcons();
    API.initStatus();
    renderAuthArea();

    applyTheme(localStorage.getItem('simhumas:theme') || 'light');
    applyLang(window.SimI18n ? window.SimI18n.getLang() : 'en', false);

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-dropdown') && !e.target.closest('.user-menu-wrap')) closeAllDropdowns();
    });

    document.getElementById('btnMobileMenu')?.addEventListener('click', function () {
      document.getElementById('mobileDrawer').classList.add('open');
      document.getElementById('mobileDrawerBackdrop').classList.add('open');
    });
    document.getElementById('btnCloseMobileMenu')?.addEventListener('click', closeMobileDrawer);
    document.getElementById('mobileDrawerBackdrop')?.addEventListener('click', closeMobileDrawer);

    document.getElementById('btnThemeToggle')?.addEventListener('click', function () {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => applyLang(b.getAttribute('data-lang'), true)));
    document.getElementById('btnGlobalSearch')?.addEventListener('click', openGlobalSearch);
    document.getElementById('btnManualRefresh')?.addEventListener('click', async function () {
      const btn = this;
      const ico = btn.querySelector('svg');
      if (btn.disabled) return;
      btn.disabled = true;
      if (ico) {
        ico.style.transition = 'transform 0.6s ease';
        ico.style.transform = 'rotate(360deg)';
      }
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update().catch(function () {});
            if (reg.waiting) {
              App.toast('Pembaruan aplikasi ditemukan, memuat versi terbaru...', 'info');
              setTimeout(function () { window.location.reload(); }, 450);
              return;
            }
          }
        }
        if (API.isLive) {
          await API.revalidateIfStale(true);
        }
        App.rerenderActive();
        App.toast('Tampilan & data terbaru berhasil disegarkan.', 'ok');
      } catch (e) {
        App.rerenderActive();
        App.toast('Gagal menyegarkan dari server, silakan coba lagi.', 'warn');
      } finally {
        setTimeout(function () {
          if (ico) { ico.style.transition = ''; ico.style.transform = ''; }
          btn.disabled = false;
        }, 650);
      }
    });
    document.getElementById('modalCloseBtn')?.addEventListener('click', App.closeModal);
    document.getElementById('modalBackdrop')?.addEventListener('click', function (e) {
      if (e.target.id === 'modalBackdrop') App.closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openGlobalSearch(); }
      if (e.key === 'Escape') { App.closeModal(); closeAllDropdowns(); closeMobileDrawer(); }
    });

    Store.subscribe(function (reason) {
      if (reason === 'data' && window.SimMoments && typeof window.SimMoments.applyActiveMoment === 'function') {
        try { window.SimMoments.applyActiveMoment(); } catch (e) {}
      }
      if (reason === 'auth') {
        renderAuthArea();
        renderNavigationForRole();
      }
      if (reason === 'data' && _activeRoute) {
        // Segarkan tampilan aktif secara real-time tanpa mengganggu input yang sedang diketik
        const node = _viewNodes[_activeRoute];
        const renderer = window.Views && window.Views[_activeRoute];
        const ae = document.activeElement;
        const isTyping = ae && node && node.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
        if (node && renderer && !isTyping && !document.querySelector('.modal-backdrop.open')) {
          const sx = window.scrollX, sy = window.scrollY;
          const prevH = node.offsetHeight;
          if (prevH > 0) node.style.minHeight = prevH + 'px';
          node.innerHTML = renderer(_activeParams);
          postRenderHook(_activeRoute);
          try { window.scrollTo({ left: sx, top: sy, behavior: 'instant' }); } catch (_) { window.scrollTo(sx, sy); }
          if (window.__lenis && typeof window.__lenis.scrollTo === 'function') {
            try { window.__lenis.scrollTo(sy, { immediate: true }); } catch (_) {}
          }
          requestAnimationFrame(function () { node.style.minHeight = ''; });
        }
      }
    });

    // Sinkronisasi instan antar-tab browser (misal Admin & User di 2 tab)
    window.addEventListener('storage', function (e) {
      if (e.key && e.key.indexOf('SIMHUMAS') !== -1) {
        App.rerenderActive();
      }
    });

    window.addEventListener('hashchange', function () {
      const h = parseHash();
      mountAndShow(h.route, h.params);
    });

    initLenisAndGsap();

    // Auto-logout setelah 15 menit tidak ada aktivitas (kecuali Admin Darurat)
    const IDLE_LIMIT_MS = 15 * 60 * 1000;
    const IDLE_KEY = 'simhumas:last_activity_at';
    let _lastTouchSave = 0;

    function isEmergencyAdmin() {
      const u = Store.user;
      if (!u) return false;
      return !!(u.darurat || u.id === 'DARURAT' || String(u.email || '').toLowerCase() === 'darurat@simhumas.local' || Store.role === 'Super Admin');
    }

    let _idleChecking = false;
    function recordActivity(force) {
      if (!Store.user || isEmergencyAdmin()) return;
      const now = Date.now();
      if (!force && (now - _lastTouchSave) < 5000) return;
      if (!force && !_idleChecking && checkIdleLogout()) return;
      _lastTouchSave = now;
      try { localStorage.setItem(IDLE_KEY, String(now)); } catch (e) {}
    }

    function checkIdleLogout() {
      if (_idleChecking || !Store.user || isEmergencyAdmin()) return false;
      _idleChecking = true;
      try {
        let lastAt = 0;
        try { lastAt = Number(localStorage.getItem(IDLE_KEY) || '0'); } catch (e) {}
        if (!lastAt) {
          recordActivity(true);
          return false;
        }
        if ((Date.now() - lastAt) >= IDLE_LIMIT_MS) {
          Store.logout();
          if (window.App && App.closeModal) App.closeModal();
          App.go('servicedesk');
          App.toast('Sesi Anda berakhir otomatis karena tidak ada aktivitas selama 15 menit.', 'warn');
          return true;
        }
        return false;
      } finally {
        _idleChecking = false;
      }
    }

    const didIdleLogout = checkIdleLogout();
    if (!window.__numLeadingZeroFix) {
      window.__numLeadingZeroFix = true;
      document.addEventListener('focusin', function (ev) {
        const el = ev.target;
        if (el && el.tagName === 'INPUT' && el.type === 'number' && el.value === '0') {
          el.value = '';
        }
      });
      document.addEventListener('input', function (ev) {
        const el = ev.target;
        if (el && el.tagName === 'INPUT' && el.type === 'number' && /^0+\d/.test(el.value)) {
          el.value = el.value.replace(/^0+(?=\d)/, '');
        }
      });
    }
    ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove', 'click'].forEach(function (evName) {
      window.addEventListener(evName, function () { recordActivity(false); }, { passive: true });
    });
    setInterval(checkIdleLogout, 20000);
    window.addEventListener('focus', checkIdleLogout);
    window.addEventListener('pageshow', checkIdleLogout);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkIdleLogout();
        if (window.API && API.isLive) API.checkRealtimeSync();
      }
    });

    const init = didIdleLogout ? { route: 'servicedesk', params: {} } : parseHash();
    _pendingRestoreScrollRoute = init.route;
    window.addEventListener('scroll', function () {
      clearTimeout(_scrollSaveTimer);
      _scrollSaveTimer = setTimeout(function () {
        _scrollSaveTimer = null;
        saveRouteScroll(_activeRoute);
      }, 250);
    }, { passive: true });
    window.addEventListener('beforeunload', function () { saveRouteScroll(_activeRoute); });

    // Gesture geser horizontal 1:1 dengan pratinjau halaman/kalender sebelah & auto-trigger di 95%
    (function initHorizontalSwipeNav() {
      let sx = 0, sy = 0, sTarget = null, isMouseDown = false, isTouchSwiping = false, isAnimating = false, isScrollLocked = false;
      let gestureStartAt = 0, swipeCooldownUntil = 0, dragRaf = 0, pendingDragBox = null, pendingDragDx = 0;
      let wheelBox = null, wheelDx = 0, wheelSettleTimer = null;
      const setVerticalScrollLock = function (locked) {
        if (locked === isScrollLocked) return;
        isScrollLocked = locked;
        try {
          if (locked) {
            document.documentElement.style.overflowY = 'hidden';
            if (window.__lenis && typeof window.__lenis.stop === 'function') window.__lenis.stop();
          } else {
            document.documentElement.style.overflowY = '';
            if (window.__lenis && typeof window.__lenis.start === 'function') window.__lenis.start();
          }
        } catch (_) {}
      };
      const MONTHS_ID = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
      const MONTHS_CAP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

      const inferSiblingLabel = function (box, isNext) {
        const txt = String((box && box.textContent) || '').slice(0, 260);
        const mMonth = txt.match(/\b(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})\b/i);
        if (mMonth) {
          let mi = MONTHS_ID.indexOf(mMonth[1].toLowerCase());
          let yr = Number(mMonth[2]);
          if (mi >= 0 && yr) {
            mi += isNext ? 1 : -1;
            if (mi < 0) { mi = 11; yr--; }
            if (mi > 11) { mi = 0; yr++; }
            return MONTHS_CAP[mi] + ' ' + yr;
          }
        }
        const mSlide = txt.match(/\b(Slide|Halaman)\s+(\d+)\s+dari\s+(\d+)\b/i);
        if (mSlide) {
          const cur = Number(mSlide[2]), tot = Number(mSlide[3]);
          const nxt = isNext ? Math.min(tot, cur + 1) : Math.max(1, cur - 1);
          return mSlide[1] + ' ' + nxt + ' dari ' + tot;
        }
        return isNext ? 'Halaman Berikutnya' : 'Halaman Sebelumnya';
      };

      const evalPeekHtml = function (box, peekAttr) {
        const expr = box.getAttribute(peekAttr);
        if (!expr) return '';
        try {
          const m = expr.match(/^Views\.([A-Za-z0-9_]+)\(([^)]*)\)$/);
          if (m && window.Views && typeof window.Views[m[1]] === 'function') {
            const arg = m[2].trim();
            return String(window.Views[m[1]](arg === '' ? undefined : Number(arg)) || '');
          }
        } catch (_) {}
        return '';
      };

      const ensureSwipePeekSide = function (box, isNextSide) {
        if (!box) return;
        if (box.parentElement && box.parentElement.style.overflowX !== 'clip') {
          box.parentElement.style.overflowX = 'clip';
        }
        const cls = isNextSide ? 'sim-swipe-peek-next' : 'sim-swipe-peek-prev';
        const attr = isNextSide ? 'data-swipe-next' : 'data-swipe-prev';
        const peekAttr = isNextSide ? 'data-swipe-next-peek' : 'data-swipe-prev-peek';
        if (!box.getAttribute(attr) || box.querySelector('.' + cls)) return;
        const el = document.createElement('div');
        const realHtml = evalPeekHtml(box, peekAttr);
        el.className = 'sim-swipe-peek ' + cls + (realHtml ? ' sim-swipe-peek-real' : '');
        el.innerHTML = realHtml || ('<div class="sim-swipe-peek-badge">' + (isNextSide ? inferSiblingLabel(box, true) + ' ›' : '‹ ' + inferSiblingLabel(box, false)) + '</div><div class="sim-swipe-peek-grid"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>');
        box.appendChild(el);
      };

      const clearSwipePeeks = function (box) {
        if (!box) return;
        box.querySelectorAll('.sim-swipe-peek').forEach(function (el) { el.remove(); });
        if (box.parentElement) box.parentElement.style.overflowX = '';
      };

      const runSwipe = function (box, attr) {
        if (!box || isAnimating) return false;
        const expr = box.getAttribute(attr);
        if (!expr) return false;
        try {
          const m = expr.match(/^Views\.([A-Za-z0-9_]+)\(([^)]*)\)$/);
          if (m && window.Views && typeof window.Views[m[1]] === 'function') {
            isAnimating = true;
            swipeCooldownUntil = Date.now() + 750;
            const isNext = attr === 'data-swipe-next';
            const dirCls = isNext ? 'sim-swipe-enter-next' : 'sim-swipe-enter-prev';
            const hadRealPeek = !!box.querySelector('.sim-swipe-peek-real');
            const arg = m[2].trim();
            box.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
            box.style.transform = 'translateX(' + (isNext ? '-100%' : '100%') + ')';
            setTimeout(function () {
              clearSwipePeeks(box);
              box.style.transition = '';
              box.style.transform = '';
              setVerticalScrollLock(false);
              window.Views[m[1]](arg === '' ? undefined : Number(arg));
              if (!hadRealPeek) {
                requestAnimationFrame(function () {
                  const newBoxes = document.querySelectorAll('[data-swipe-prev],[data-swipe-next]');
                  newBoxes.forEach(function (el) {
                    if (el.id === box.id || el.className === box.className) {
                      el.classList.remove('sim-swipe-enter-next', 'sim-swipe-enter-prev');
                      void el.offsetWidth;
                      el.classList.add(dirCls);
                    }
                  });
                });
              }
              isAnimating = false;
            }, 220);
            return true;
          }
        } catch (_) {
          isAnimating = false;
        }
        return false;
      };

      const isScrollableTable = function (el) {
        const tw = el && el.closest ? el.closest('.table-wrap') : null;
        return !!(tw && tw.scrollWidth > tw.clientWidth + 4);
      };

      const resetDragVisual = function (box) {
        setVerticalScrollLock(false);
        if (!box) return;
        box.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
        box.style.transform = 'translateX(0px)';
        setTimeout(function () {
          if (box) {
            box.style.transition = '';
            box.style.transform = '';
            clearSwipePeeks(box);
          }
        }, 290);
      };

      // Menggeser kartu secara 1:1 halus (GPU translate3d via rAF). Auto-pindah hanya jika > 97% lebar kartu.
      const applyDragVisual = function (box, dx) {
        if (!box || isAnimating) return false;
        setVerticalScrollLock(true);
        if (dx < -4) ensureSwipePeekSide(box, true);
        else if (dx > 4) ensureSwipePeekSide(box, false);
        const w = box.offsetWidth || 400;
        const canNext = !!box.getAttribute('data-swipe-next');
        const canPrev = !!box.getAttribute('data-swipe-prev');
        let effectiveDx = dx;
        if (dx < 0 && !canNext) effectiveDx = dx * 0.22;
        if (dx > 0 && !canPrev) effectiveDx = dx * 0.22;
        pendingDragBox = box;
        pendingDragDx = effectiveDx;
        if (!dragRaf) {
          dragRaf = requestAnimationFrame(function () {
            dragRaf = 0;
            if (!pendingDragBox || isAnimating) return;
            pendingDragBox.style.transition = 'none';
            pendingDragBox.style.transform = 'translate3d(' + pendingDragDx.toFixed(1) + 'px, 0, 0)';
          });
        }
        if ((dx < 0 && canNext && Math.abs(dx) > w * 0.97) || (dx > 0 && canPrev && Math.abs(dx) > w * 0.97)) {
          if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
          const attr = dx < 0 ? 'data-swipe-next' : 'data-swipe-prev';
          runSwipe(box, attr);
          return true;
        }
        return false;
      };

      const finishGesture = function (box, dx, dy, elapsedMs) {
        if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
        if (!box || isAnimating) { setVerticalScrollLock(false); return; }
        const w = box.offsetWidth || 400;
        const dt = Math.max(16, (typeof elapsedMs === 'number' && !isNaN(elapsedMs)) ? elapsedMs : 300);
        const velocity = Math.abs(dx) / dt;
        const isQuickFlick = velocity >= 0.45 && Math.abs(dx) >= 55 && dt <= 360;
        const isHalfOrMore = Math.abs(dx) >= Math.round(w * 0.50);
        if ((isHalfOrMore || isQuickFlick) && Math.abs(dx) > Math.abs(dy) * 1.1) {
          const ok = runSwipe(box, dx < 0 ? 'data-swipe-next' : 'data-swipe-prev');
          if (!ok) resetDragVisual(box);
        } else {
          resetDragVisual(box);
        }
      };

      document.addEventListener('touchstart', function (e) {
        if (isAnimating || !e.touches || e.touches.length !== 1) return;
        const t = e.touches[0];
        const box = e.target && e.target.closest ? e.target.closest('[data-swipe-prev],[data-swipe-next]') : null;
        if (!box || isScrollableTable(e.target)) { sTarget = null; return; }
        sx = t.clientX; sy = t.clientY; sTarget = box; isTouchSwiping = false; gestureStartAt = Date.now();
      }, { passive: true });

      document.addEventListener('touchmove', function (e) {
        if (isAnimating || !sTarget || !e.touches || e.touches.length !== 1) return;
        const t = e.touches[0];
        const dx = t.clientX - sx;
        const dy = t.clientY - sy;
        if (!isTouchSwiping && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          isTouchSwiping = true;
        }
        if (isTouchSwiping) {
          if (e.cancelable) e.preventDefault();
          if (applyDragVisual(sTarget, dx)) {
            sTarget = null;
            isTouchSwiping = false;
          }
        }
      }, { passive: false });

      document.addEventListener('touchend', function (e) {
        if (!sTarget || !e.changedTouches || !e.changedTouches.length) { sTarget = null; isTouchSwiping = false; return; }
        const t = e.changedTouches[0];
        const dx = t.clientX - sx;
        const dy = t.clientY - sy;
        const box = sTarget;
        sTarget = null;
        isTouchSwiping = false;
        finishGesture(box, dx, dy, Date.now() - gestureStartAt);
      }, { passive: true });

      document.addEventListener('wheel', function (e) {
        const box = e.target && e.target.closest ? e.target.closest('[data-swipe-prev],[data-swipe-next]') : null;
        if (!box || isScrollableTable(e.target)) return;
        const alreadySwipingHoriz = !!(wheelBox && Math.abs(wheelDx) > 8);
        if (alreadySwipingHoriz || (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15 && Math.abs(e.deltaX) >= 1)) {
          if (e.cancelable) e.preventDefault();
          if (isAnimating || Date.now() < swipeCooldownUntil) return;
          if (!wheelBox) gestureStartAt = Date.now();
          if (wheelBox && wheelBox !== box) {
            resetDragVisual(wheelBox);
            wheelDx = 0;
          }
          wheelBox = box;
          wheelDx -= e.deltaX;
          clearTimeout(wheelSettleTimer);
          if (applyDragVisual(wheelBox, wheelDx)) {
            wheelBox = null;
            wheelDx = 0;
            return;
          }
          wheelSettleTimer = setTimeout(function () {
            const b = wheelBox;
            const finalDx = wheelDx;
            const elapsed = Date.now() - gestureStartAt;
            wheelBox = null;
            wheelDx = 0;
            finishGesture(b, finalDx, 0, elapsed);
          }, 280);
        }
      }, { passive: false });

      document.addEventListener('mousedown', function (e) {
        if (isAnimating || e.button !== 0) return;
        const el = e.target;
        if (!el || !el.closest) return;
        if (el.closest('button, a, input, select, textarea, [draggable="true"], .pv-chip')) return;
        const box = el.closest('[data-swipe-prev],[data-swipe-next]');
        if (!box || isScrollableTable(el)) return;
        isMouseDown = true; sx = e.clientX; sy = e.clientY; sTarget = box; gestureStartAt = Date.now();
      });

      document.addEventListener('mousemove', function (e) {
        if (isAnimating || !isMouseDown || !sTarget) return;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (applyDragVisual(sTarget, dx)) {
            isMouseDown = false;
            sTarget = null;
          }
        }
      });

      document.addEventListener('mouseup', function (e) {
        if (!isMouseDown || !sTarget) { isMouseDown = false; sTarget = null; return; }
        isMouseDown = false;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        const box = sTarget;
        sTarget = null;
        finishGesture(box, dx, dy, Date.now() - gestureStartAt);
      });
    })();
    mountAndShow(init.route, init.params);

    // Segera tarik bootstrap terbaru dari GAS saat halaman pertama dimuat
    API.revalidateIfStale(true);

    if (API.isLive) {
      setInterval(function () {
        if (document.visibilityState === 'visible') {
          API.checkRealtimeSync();
        }
      }, 45000);
      window.addEventListener('focus', function () { API.checkRealtimeSync(); });
      window.addEventListener('online', function () { API.checkRealtimeSync(); });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') API.checkRealtimeSync();
      });
    }
  });
})();
