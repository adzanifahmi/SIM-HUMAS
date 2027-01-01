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
    'media', 'media-kalender', 'media-toolkit', 'ai-assistant', 'media-campaign', 'media-ideas', 'dam', 'analytics', 'humas', 'surat-tugas',
    'inventaris', 'kelola-fasilitas', 'maintenance', 'procurement', 'kebersihan',
    'manajemen', 'arsip', 'laporan', 'admin', 'verifikasi', 'kir', 'nota-ac'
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
      const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (isCoarsePointer || prefersReduced) {
        window.__lenis = null;
        return;
      }
      if (typeof Lenis !== 'undefined' && !window.__lenis) {
        const lenis = new Lenis({
          lerp: 0.1,
          smoothWheel: true,
          wheelMultiplier: 1.0,
          syncTouch: false,
          prevent: function (node) {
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
              if (el.style && (el.style.overflowY === 'auto' || el.style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) return true;
              el = el.parentElement;
            }
            return false;
          }
        });
        window.__lenis = lenis;
        if (typeof ResizeObserver !== 'undefined') {
          let resizeRaf = 0;
          const ro = new ResizeObserver(function () {
            if (resizeRaf) return;
            resizeRaf = requestAnimationFrame(function () {
              resizeRaf = 0;
              if (window.__lenis) window.__lenis.resize();
            });
          });
          const appMain = document.getElementById('appRoot');
          if (appMain) ro.observe(appMain);
        }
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
      const topBlocks = blocks.filter(function (el) {
        let p = el.parentElement;
        while (p && p !== node) {
          if (blocks.indexOf(p) > -1) return false;
          p = p.parentElement;
        }
        return true;
      });
      if (!topBlocks.length) return;
      const skipReveal = vizOnly || topBlocks.length > 16;

      topBlocks.forEach(function (el) {
        if (!skipReveal) el.classList.add('sim-reveal');
        prepareDataVizInitialState(el);
      });

      const revealEl = function (el, idx) {
        const delay = skipReveal ? Math.min(idx, 4) * 18 : Math.min(idx, 4) * 24;
        setTimeout(function () {
          if (!skipReveal) el.classList.add('sim-revealed');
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
            batchTimer = setTimeout(function () { batchIdx = 0; }, 80);
          });
        }, { threshold: 0.01, rootMargin: '120px 0px 120px 0px' });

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
    if (route === 'tiket' && Views.renderTiketRows) {
      Views.renderTiketRows();
      if (_activeParams && _activeParams.no && Views.openTiketDetail) {
        setTimeout(function () { Views.openTiketDetail(_activeParams.no); }, 120);
      }
    }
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
    if (brandLink) brandLink.setAttribute('href', '#/' + ((isInternal || (u && (u.role === 'Driver' || u.role === 'Petugas Kebersihan'))) ? Store.getHomeRoute() : 'servicedesk'));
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
      } else if (u && u.role === 'Petugas Kebersihan') {
        desktopNav.innerHTML = `
          <a href="#/kebersihan" class="nav-item" data-nav="kebersihan">${icon('sparkles')} Kebersihan Kampus</a>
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
              <button type="button" class="sb-link" style="width:100%;background:none;border:none;cursor:pointer;" onclick="if(window.SimTour)SimTour.installPwa('desktop')">
                <span class="sb-link-left">${icon('download')} <span>Pasang di Desktop / HP</span></span>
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
      } else if (u && u.role === 'Petugas Kebersihan') {
        bottomNav.innerHTML = `
          <a href="#/kebersihan" class="mb-item" data-nav="kebersihan">${icon('sparkles')}<span>Kebersihan</span></a>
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

    if (Store.user && !Store.isInternal() && Store.isProfileIncomplete() && route !== 'profil' && route !== 'login' && route !== 'nota-ac' && route !== 'verifikasi') {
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
    try {
      node.innerHTML = renderer ? renderer(_activeParams) : `
        <div class="container">
          <div class="card" style="max-width:520px;margin:24px auto;padding:20px;">
            <strong style="display:block;font-size:15.5px;color:var(--navy);margin-bottom:6px;">Halaman sedang disinkronkan / belum termuat</strong>
            <p style="font-size:13px;color:var(--text-muted);margin:0 0 14px;">Skrip modul <code>${String(route || '').replace(/[<>&"]/g, '')}</code> belum termuat sempurna. Tekan tombol di bawah untuk memuat ulang versi terbaru.</p>
            <button type="button" class="btn btn-gold btn-sm" onclick="location.replace(location.pathname+'?_upd='+Date.now()+(location.hash||''))">🔄 Muat Ulang Sekarang</button>
          </div>
        </div>
      `;
    } catch (renderErr) {
      console.error('[SIM-HUMAS] Render error on route:', route, renderErr);
      node.innerHTML = `
        <div class="container">
          <div class="card" style="max-width:560px;margin:24px auto;padding:22px;">
            <strong style="display:block;font-size:16px;color:var(--navy);margin-bottom:6px;">Tampilan gagal dimuat</strong>
            <p style="font-size:13px;color:var(--text-muted);margin:0 0 14px;">Terjadi kendala saat merender halaman <code>${String(route || '').replace(/[<>&"]/g, '')}</code>. Silakan muat ulang agar data dan skrip terbaru tersinkron.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-gold btn-sm" onclick="location.reload()">Muat Ulang</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="App.rerenderActive()">Coba Lagi</button>
            </div>
          </div>
        </div>
      `;
    }
    node.classList.add('active');
    try { postRenderHook(route); } catch (hookErr) { console.warn('[SIM-HUMAS] postRenderHook warning:', hookErr); }
    if (!skipAnim) {
      _hasAnimatedInitial = true;
      runPageMotion(node);
    }

    updateNavHighlight(route);
    if (window.SimI18n) {
      try { window.SimI18n.refresh(); } catch (i18nErr) {}
    }
    closeAllDropdowns();
    if (window.SimTour && route !== 'login' && route !== 'kir' && route !== 'verifikasi' && route !== 'nota-ac') {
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

    openModal: function (title, bodyHtml, footHtml, opts) {
      window.__modalLocked = (opts === 'locked');
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = bodyHtml;
      document.getElementById('modalFoot').innerHTML = footHtml || '';
      const bd = document.getElementById('modalBackdrop');
      const closeBtn = document.getElementById('modalCloseBtn');
      if (closeBtn) closeBtn.style.display = window.__modalLocked ? 'none' : '';
      bd.classList.add('open');
      bd.setAttribute('aria-hidden', 'false');
      if (window.__lenis) { try { window.__lenis.stop(); } catch (e) {} }
    },

    closeModal: function (force) {
      if (window.__modalLocked && !force) return;
      window.__modalLocked = false;
      const bd = document.getElementById('modalBackdrop');
      const closeBtn = document.getElementById('modalCloseBtn');
      if (closeBtn) closeBtn.style.display = '';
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
    applyLang(window.SimI18n ? window.SimI18n.getLang() : 'id', false);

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
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              if (window.caches && caches.keys) {
                const ks = await caches.keys();
                await Promise.all(ks.map(k => caches.delete(k)));
              }
              App.toast('Pembaruan aplikasi ditemukan, memuat versi terbaru...', 'info');
              setTimeout(function () { location.replace(location.pathname + '?_upd=' + Date.now() + (location.hash || '')); }, 450);
              return;
            }
          }
        }
        if (window.caches && caches.keys) {
          const ks = await caches.keys();
          await Promise.all(ks.map(k => caches.delete(k)));
        }
        if (API.isLive) {
          await API.revalidateIfStale('bypassEdge');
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
      const persistentRoles = ['Super Admin', 'Kepala Unit', 'Koordinator Media', 'Staf Media', 'Staf Humas', 'Staf Sarpras', 'Teknisi', 'Petugas Kebersihan', 'Driver', 'Pimpinan', 'Pimpinan Kampus'];
      return !!(u.darurat || u.id === 'DARURAT' || String(u.email || '').toLowerCase() === 'darurat@simhumas.local' || Store.isInternal() || persistentRoles.indexOf(Store.role) !== -1);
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

    // Gesture geser horizontal ringan & smooth (Touchscreen, Touchpad/Trackpad, & Mouse Drag) dengan animasi slide + fade
    (function initHorizontalSwipeNav() {
      let sx = 0, sy = 0, sTarget = null, isMouseDown = false, swipeCooldownUntil = 0;
      const runSwipe = function (box, attr) {
        if (!box) return false;
        const expr = box.getAttribute(attr);
        if (!expr) return false;
        try {
          const m = expr.match(/^Views\.([A-Za-z0-9_]+)\(([^)]*)\)$/);
          if (m && window.Views && typeof window.Views[m[1]] === 'function') {
            swipeCooldownUntil = Date.now() + 550;
            const dirCls = attr === 'data-swipe-next' ? 'sim-swipe-enter-next' : 'sim-swipe-enter-prev';
            const arg = m[2].trim();
            window.Views[m[1]](arg === '' ? undefined : Number(arg));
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
            return true;
          }
        } catch (_) {}
        return false;
      };
      const isScrollableTable = function (el) {
        const tw = el && el.closest ? el.closest('.table-wrap') : null;
        return !!(tw && tw.scrollWidth > tw.clientWidth + 4);
      };
      document.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        const t = e.touches[0];
        const box = e.target && e.target.closest ? e.target.closest('[data-swipe-prev],[data-swipe-next]') : null;
        if (!box || isScrollableTable(e.target)) { sTarget = null; return; }
        sx = t.clientX; sy = t.clientY; sTarget = box;
      }, { passive: true });
      document.addEventListener('touchend', function (e) {
        if (!sTarget || !e.changedTouches || !e.changedTouches.length) { sTarget = null; return; }
        const t = e.changedTouches[0];
        const dx = t.clientX - sx;
        const dy = t.clientY - sy;
        const box = sTarget;
        sTarget = null;
        if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          runSwipe(box, dx < 0 ? 'data-swipe-next' : 'data-swipe-prev');
        }
      }, { passive: true });
      document.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaX) < 32 || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
        if (Date.now() < swipeCooldownUntil) return;
        const box = e.target && e.target.closest ? e.target.closest('[data-swipe-prev],[data-swipe-next]') : null;
        if (!box || isScrollableTable(e.target)) return;
        runSwipe(box, e.deltaX > 0 ? 'data-swipe-next' : 'data-swipe-prev');
      }, { passive: true });
      document.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        const el = e.target;
        if (!el || !el.closest) return;
        if (el.closest('button, a, input, select, textarea, [draggable="true"], .pv-chip')) return;
        const box = el.closest('[data-swipe-prev],[data-swipe-next]');
        if (!box || isScrollableTable(el)) return;
        isMouseDown = true; sx = e.clientX; sy = e.clientY; sTarget = box;
      });
      document.addEventListener('mouseup', function (e) {
        if (!isMouseDown || !sTarget) { isMouseDown = false; sTarget = null; return; }
        isMouseDown = false;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        const box = sTarget;
        sTarget = null;
        if (Math.abs(dx) >= 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          runSwipe(box, dx < 0 ? 'data-swipe-next' : 'data-swipe-prev');
        }
      });
    })();
    mountAndShow(init.route, init.params);

    // Pop-up pesan motivasi / pengumuman saat staf mengetuk notifikasi push
    function showPushMessagePopup(title, body) {
      if (!body) return;
      const safeEsc = (window.UIHelpers && window.UIHelpers.esc) ? window.UIHelpers.esc : (s => String(s == null ? '' : s));
      App.openModal(title || '✨ Pesan Tim SIM-HUMAS', `
        <div style="padding:16px 18px;border-radius:12px;background:linear-gradient(135deg,rgba(11,41,69,0.05),rgba(245,196,67,0.14));border:1px solid rgba(245,196,67,0.45);text-align:center;">
          <div style="font-size:28px;margin-bottom:8px;">✨</div>
          <p style="margin:0;font-size:15px;line-height:1.65;font-weight:600;color:var(--navy);">${safeEsc(body)}</p>
        </div>
      `, `<button type="button" class="btn btn-gold btn-sm" onclick="App.closeModal()">Siap, Terima Kasih!</button>`);
    }
    if (init.params && init.params.notif_body) {
      setTimeout(function () {
        showPushMessagePopup(init.params.notif_title || '✨ Pesan Tim SIM-HUMAS', init.params.notif_body);
      }, 300);
    }
    function ingestPushedItem(itemOrWrap, typeHint) {
      if (!itemOrWrap || typeof itemOrWrap !== 'object') return false;
      const itemType = itemOrWrap.itemType || typeHint || 'arsip';
      const item = itemOrWrap.item && typeof itemOrWrap.item === 'object' ? itemOrWrap.item : itemOrWrap;
      let changed = false;
      if (itemType === 'content') {
        const cid = String(item.id || '').trim();
        if (!cid) return false;
        Store.mutate(function (s) {
          if (!s.mediaData) s.mediaData = {};
          if (!Array.isArray(s.mediaData.contents)) s.mediaData.contents = [];
          const idx = s.mediaData.contents.findIndex(x => String(x.id || '') === cid);
          if (idx >= 0) s.mediaData.contents[idx] = Object.assign({}, s.mediaData.contents[idx], item);
          else s.mediaData.contents.unshift(item);
          changed = true;
        });
      } else if (itemType === 'tiket') {
        const tk = String(item.no_tiket || item.id || '').trim();
        if (!tk) return false;
        Store.mutate(function (s) {
          if (!Array.isArray(s.tiket)) s.tiket = [];
          const idx = s.tiket.findIndex(x => String(x.no_tiket || '') === tk || String(x.id || '') === tk);
          if (idx >= 0) s.tiket[idx] = Object.assign({}, s.tiket[idx], item);
          else s.tiket.unshift(item);
          changed = true;
        });
      } else {
        const key = String(item.no_agenda || item.no_surat || '').trim();
        if (!key) return false;
        Store.mutate(function (s) {
          if (!Array.isArray(s.arsip)) s.arsip = [];
          const idx = s.arsip.findIndex(x => String(x.no_agenda || '') === key || String(x.no_surat || '') === key);
          if (idx >= 0) s.arsip[idx] = Object.assign({}, s.arsip[idx], item);
          else s.arsip.unshift(item);
          changed = true;
        });
      }
      if (changed) App.rerenderActive();
      return changed;
    }

    if ('caches' in window) {
      caches.open('simhumas-push-cache').then(function (cache) {
        return cache.match('/_push_pending_items.json').then(function (r) {
          if (!r) return;
          return r.json().then(function (arr) {
            if (Array.isArray(arr) && arr.length) {
              arr.slice().reverse().forEach(ingestPushedItem);
            }
            cache.delete('/_push_pending_items.json').catch(function () {});
          });
        });
      }).catch(function () {});
    }

    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', function (ev) {
        const d = ev.data || {};
        if (d.type === 'PUSH_CLICK_POPUP' && d.body) {
          showPushMessagePopup(d.title, d.body);
          return;
        }
        if (d.type === 'PUSH_RECEIVED') {
          if (d.item) ingestPushedItem(d.item, d.itemType);
          if (API.isLive && typeof API.revalidateIfStale === 'function') {
            API.revalidateIfStale('bypassEdge').catch(function () {});
          }
          return;
        }
        if (d.type === 'PUSH_CLICK_ACTION') {
          if (d.item) ingestPushedItem(d.item, d.itemType);
          if (d.isPopup && d.body) {
            showPushMessagePopup(d.title, d.body);
            return;
          }
          const rawUrl = String(d.url || '/#/');
          const hashIdx = rawUrl.indexOf('#/');
          const hashPart = hashIdx >= 0 ? rawUrl.slice(hashIdx + 1) : '/';
          const qIdx = hashPart.indexOf('?');
          const routePart = (qIdx >= 0 ? hashPart.slice(0, qIdx) : hashPart).replace(/^\/+/, '');
          const qStr = qIdx >= 0 ? hashPart.slice(qIdx + 1) : '';
          const pObj = {};
          if (qStr) {
            qStr.split('&').forEach(function (kv) {
              const eq = kv.indexOf('=');
              if (eq > 0) pObj[decodeURIComponent(kv.slice(0, eq))] = decodeURIComponent(kv.slice(eq + 1));
            });
          }
          if (routePart) {
            location.hash = '#' + hashPart;
            App.go(routePart, pObj);
            if (API.isLive && typeof API.revalidateIfStale === 'function') {
              API.revalidateIfStale('bypassEdge').then(function () {
                if (routePart === 'tiket' && pObj.no && window.Views && Views.openTiketDetail) {
                  Views.openTiketDetail(pObj.no);
                } else if (routePart === 'media' && pObj.surat && window.Views && Views.openSuratTugasPreview) {
                  const f = (Store.data.arsip || []).find(x => x.no_agenda === pObj.surat || x.no_surat === pObj.surat);
                  if (f) Views.openSuratTugasPreview(pObj.surat);
                } else if ((routePart === 'media' || routePart === 'konten') && pObj.konten && window.Views && Views.openContentModal) {
                  Views.openContentModal(pObj.konten);
                }
              }).catch(function () {});
            }
            if (routePart === 'tiket' && pObj.no && window.Views && Views.openTiketDetail) {
              setTimeout(function () { Views.openTiketDetail(pObj.no); }, 180);
            } else if (d.body) {
              App.toast((d.title ? d.title + ' — ' : '') + d.body, 'info');
            }
          } else if (d.body) {
            showPushMessagePopup(d.title, d.body);
          }
        }
      });
    }

    // Web Push Notification Manager (Desktop & Mobile PWA)
    (function setupWebPush() {
      function urlB64ToUint8Array(base64String) {
        const pad = '='.repeat((4 - (base64String.length % 4)) % 4);
        const b64 = (base64String + pad).replace(/-/g, '+').replace(/_/g, '/');
        const raw = atob(b64);
        const out = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
        return out;
      }
      async function getRegAndSub() {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { reg: null, sub: null };
        try {
          let reg = await navigator.serviceWorker.getRegistration();
          if (!reg) {
            reg = await Promise.race([
              navigator.serviceWorker.ready,
              new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 1500); })
            ]);
          }
          const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
          return { reg, sub };
        } catch (_) {
          return { reg: null, sub: null };
        }
      }
      function getReadSuratKey() {
        const u = Store.user || {};
        const id = String(u.email || u.nama || 'user').toLowerCase().trim();
        return 'simhumas:read_surat:' + id;
      }
      function getReadSuratSet() {
        try {
          const raw = localStorage.getItem(getReadSuratKey());
          const arr = raw ? JSON.parse(raw) : [];
          return new Set(Array.isArray(arr) ? arr : []);
        } catch (_) { return new Set(); }
      }
      function markSuratAsRead(keyId) {
        if (!keyId) return;
        try {
          const set = getReadSuratSet();
          set.add(String(keyId));
          localStorage.setItem(getReadSuratKey(), JSON.stringify(Array.from(set).slice(-300)));
        } catch (_) {}
      }

      function computePersonalBadgeDetail() {
        const out = { total: 0, konten: 0, tiket: 0, pengadaan: 0, kebersihan: 0, surat: 0, items: [] };
        try {
          if (!Store.user || Store.role === 'Eksternal') return out;
          const u = Store.user || {};
          const role = Store.role || u.role || '';
          const meNm = String(u.nama || '').toLowerCase().trim();
          const meEm = String(u.email || '').toLowerCase().trim();
          const cleanTokens = (nm) => String(nm || '')
            .toLowerCase()
            .replace(/[.,]/g, ' ')
            .replace(/\b(s\s*pd|s\s*kom|m\s*pd|s\s*sos|s\s*ag|s\s*e|s\s*h|m\s*m|m\s*ag|dr|hj|h)\b/g, ' ')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
          const meTok = cleanTokens(meNm);
          const isMeToken = (cand) => {
            const c = String(cand || '').toLowerCase().trim();
            if (!c) return false;
            if (meEm && c === meEm) return true;
            if (!meNm) return false;
            if (c === meNm || c.indexOf(meNm) !== -1 || (c.length >= 4 && meNm.indexOf(c) !== -1 && meNm.split(/\s+/).length === 1)) return true;
            const cTok = cleanTokens(c);
            if (!cTok.length || !meTok.length) return false;
            if (cTok.join(' ') === meTok.join(' ')) return true;
            const minL = Math.min(cTok.length, meTok.length);
            if (minL >= 2 && cTok[0] === meTok[0] && cTok[1] === meTok[1]) return true;
            if (cTok.length >= 2 && meTok.length >= 2 && cTok.every(t => meTok.indexOf(t) !== -1)) return true;
            if (meTok.length >= 2 && cTok.length >= 2 && meTok.every(t => cTok.indexOf(t) !== -1)) return true;
            return false;
          };
          const hasMe = (val) => {
            if (!val) return false;
            if (Array.isArray(val)) return val.some(v => isMeToken(v));
            return String(val).split(',').some(v => isMeToken(v));
          };

          if (role === 'Petugas Kebersihan') {
            const zones = (function () {
              try { return JSON.parse((Store.data.settings && Store.data.settings.KEBERSIHAN_ZONA_JSON) || '[]'); } catch (_) { return []; }
            })();
            const myZoneNames = new Set();
            zones.forEach(z => {
              const pjs = Array.isArray(z.pjs) ? z.pjs : [];
              const inPjs = pjs.some(p => hasMe(p.email) || hasMe(p.nama));
              if (inPjs || hasMe(z.petugas_email) || hasMe(z.petugas_nama)) {
                myZoneNames.add(String(z.nama || '').toLowerCase().trim());
              }
            });
            const keb = Array.isArray(Store.data.kebersihan) ? Store.data.kebersihan : [];
            keb.filter(l => l.status === 'Perlu Perbaikan' && (hasMe(l.petugas_email) || hasMe(l.petugas_nama) || myZoneNames.has(String(l.zona || '').toLowerCase().trim()))).forEach(l => {
              out.kebersihan++;
              out.items.push({ label: '🧹 ' + (l.ruang || l.zona || 'Area'), status: 'Perlu Tindaklanjut', route: 'kebersihan' });
            });
            out.total = out.kebersihan;
            return out;
          }

          // Tiket yang terkait langsung (PIC / Kolaborator) dan masih butuh tindakan
          const tikets = Array.isArray(Store.data.tiket) ? Store.data.tiket : [];
          tikets.forEach(t => {
            const st = String(t.status || '');
            if (/selesai|ditolak|closed|dibatalkan|arsip/i.test(st)) return;
            const match = hasMe(t.pic) || hasMe(t.kolaborator) || ((role === 'Kepala Unit' || role === 'Super Admin') && /menunggu/i.test(st));
            if (match) {
              out.tiket++;
              out.items.push({ label: '🎫 ' + (t.no_tiket ? t.no_tiket + ' — ' : '') + (t.judul || 'Tiket'), status: st || 'Aktif', route: 'tiket', noTiket: t.no_tiket || '' });
            }
          });

          // Konten media yang masih dalam proses (Draft / In Progress / Revisi / Content Done — termasuk kolaborator)
          const contents = (Store.data.mediaData && Array.isArray(Store.data.mediaData.contents)) ? Store.data.mediaData.contents : [];
          const isReviewer = (role === 'Koordinator Media' || role === 'Kepala Unit' || role === 'Super Admin');
          const statusLblMap = { draft: 'Draft', in_progress: 'In Progress', content_done: 'Siap Review', revision: 'Revisi' };
          contents.forEach(c => {
            const st = String(c.status || '').toLowerCase().trim();
            if (/^(scheduled|published|selesai)$/i.test(st)) return;
            const isMine = hasMe(c.pic) || hasMe(c.assign) || hasMe(c.collaborators) || hasMe(c.collab) || hasMe(c.kolaborator);
            const match = isMine || (isReviewer && /content_done|siap review|revision/i.test(st));
            if (match) {
              out.konten++;
              out.items.push({ label: '🎬 ' + (c.title || c.judul || 'Konten'), status: statusLblMap[st] || c.status || 'Draft', route: 'konten', contentId: c.id || '' });
            }
          });

          // Pengadaan barang (khusus Staf Sarpras / Kepala Unit / Admin saat perlu tindakan)
          if (role === 'Staf Sarpras' || role === 'Kepala Unit' || role === 'Super Admin') {
            const procs = Array.isArray(Store.data.pengadaan) ? Store.data.pengadaan : [];
            procs.forEach(p => {
              const st = String(p.status || '');
              if (/selesai|ditolak/i.test(st)) return;
              const match = (role === 'Staf Sarpras') ? /menunggu|verifikasi|disetujui|barang diterima/i.test(st) : /menunggu persetujuan/i.test(st);
              if (match) {
                out.pengadaan++;
                out.items.push({ label: '📦 ' + (p.id ? p.id + ' — ' : '') + (p.kebutuhan || 'Pengadaan'), status: st, route: 'procurement' });
              }
            });
          }
          // Surat Tugas & Undangan Rapat yang ditujukan kepadanya dan belum ditandai sudah dibaca
          const readSuratSet = getReadSuratSet();
          const arsipAll = Array.isArray(Store.data.arsip) ? Store.data.arsip : [];
          arsipAll.forEach(a => {
            if (!/(surat tugas|undangan)/i.test(String(a.jenis_surat || a.jenis || ''))) return;
            if (!hasMe(a.penerima || a.tujuan)) return;
            const stKey = String(a.no_agenda || a.no_surat || '').trim();
            if (!stKey || readSuratSet.has(stKey)) return;
            const isUnd = /undangan/i.test(String(a.jenis_surat || a.jenis || '')) || /\/UND\//i.test(String(a.no_surat || ''));
            out.surat++;
            out.items.push({
              label: (isUnd ? '📩 Undangan: ' : '📄 Surat Tugas: ') + (a.perihal || a.no_surat || stKey),
              status: isUnd ? 'Undangan Baru' : 'Surat Tugas',
              route: 'media',
              suratKey: stKey
            });
          });

          out.total = out.tiket + out.konten + out.pengadaan + out.kebersihan + out.surat;
          return out;
        } catch (_) {
          return out;
        }
      }

      function computePersonalBadgeCount() {
        return computePersonalBadgeDetail().total;
      }

      let _lastFaviconBadgeText = null;
      let _faviconBaseImg = null;
      let _faviconBaseLoading = false;

      function updateTabFaviconBadge(n) {
        try {
          const linkFav = document.querySelector('link[rel="icon"]');
          if (!linkFav) return;
          const label = n > 0 ? (n > 99 ? '99+' : String(n)) : '';
          if (label === _lastFaviconBadgeText && (!label || linkFav.dataset.badged === '1')) return;

          if (!label) {
            _lastFaviconBadgeText = '';
            delete linkFav.dataset.badged;
            if (linkFav.getAttribute('href') !== 'assets/logo-simhumas.png') {
              linkFav.href = 'assets/logo-simhumas.png';
            }
            return;
          }

          const renderBadge = function (img) {
            try {
              const size = 64;
              const canvas = document.createElement('canvas');
              canvas.width = size;
              canvas.height = size;
              const ctx = canvas.getContext('2d');
              if (!ctx) return;
              ctx.clearRect(0, 0, size, size);
              ctx.drawImage(img, 0, 0, size, size);

              const cx = 46;
              const cy = 46;
              const r = label.length >= 3 ? 18 : 16;

              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, cy, r, 0, Math.PI * 2);
              ctx.fillStyle = '#ffffff';
              ctx.fill();
              ctx.lineWidth = 2;
              ctx.strokeStyle = '#374151';
              ctx.stroke();

              ctx.fillStyle = '#374151';
              ctx.font = '800 ' + (label.length >= 3 ? '17px' : (label.length === 2 ? '21px' : '24px')) + ' system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, cx, cy + 1);
              ctx.restore();

              _lastFaviconBadgeText = label;
              linkFav.dataset.badged = '1';
              linkFav.href = canvas.toDataURL('image/png');
            } catch (_) {}
          };

          if (_faviconBaseImg && _faviconBaseImg.complete && _faviconBaseImg.naturalWidth > 0) {
            renderBadge(_faviconBaseImg);
            return;
          }
          if (_faviconBaseLoading) return;
          _faviconBaseLoading = true;
          const img = new Image();
          img.onload = function () {
            _faviconBaseLoading = false;
            _faviconBaseImg = img;
            updateTabFaviconBadge(computePersonalBadgeCount());
          };
          img.onerror = function () {
            _faviconBaseLoading = false;
          };
          img.src = 'assets/logo-simhumas.png';
        } catch (_) {}
      }

      function updatePersonalAppBadge() {
        try {
          const n = computePersonalBadgeCount();
          const cntEl = document.getElementById('webPushCount');
          if (cntEl) {
            if (n > 0) {
              cntEl.textContent = n > 99 ? '99+' : String(n);
              cntEl.style.display = 'inline-block';
            } else {
              cntEl.style.display = 'none';
            }
          }
          updateTabFaviconBadge(n);
          if (navigator.setAppBadge) {
            if (n > 0) navigator.setAppBadge(n).catch(function () {});
            else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
          }
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'SET_BADGE', count: n });
          }
        } catch (_) {}
      }

      const MOTIVASI_OPENINGS = [
        'Bismillah, semangat berkarya hari ini!',
        'Assalamu’alaikum tim hebat IAIHM,',
        'Kerja ikhlas, kerja cerdas, kerja tuntas!',
        'Setiap amanah kecil yang kita kerjakan rapi adalah amal jariyah.',
        'Kolaborasi yang solid selalu melahirkan karya terbaik.',
        'Jangan tunggu sempurna untuk mulai, sempurnakan sambil berjalan.',
        'Pelayanan terbaik lahir dari hati yang tulus dan tim yang kompak.',
        'Hari baru, energi baru untuk memberi dampak positif bagi kampus.',
        'Tetap konsisten meski lelah, karena hasil terbaik butuh ketekunan.',
        'Satu langkah kecil hari ini menentukan kualitas layanan kita esok.',
        'Amanah yang dijalankan dengan sepenuh hati tak pernah mengkhianati hasil.',
        'Kekuatan tim Media, Humas & Sarpras ada pada saling dukung satu sama lain.',
        'Kreativitas tumbuh saat kita berani mencoba dan saling menguatkan.',
        'Jaga niat, jaga kualitas, dan jaga kekompakan tim selalu.',
        'Setiap konten, surat, dan fasilitas yang terawat adalah wajah baik kampus kita.'
      ];
      const MOTIVASI_CORES = [
        'Mari tuntaskan agenda hari ini dengan penuh tanggung jawab dan ketelitian.',
        'Cek kembali daftar tugas masing-masing agar tidak ada amanah yang terlewat.',
        'Pastikan setiap layanan yang masuk kita respon cepat, ramah, dan solutif.',
        'Saling ingatkan dalam kebaikan dan bantu rekan yang sedang butuh dukungan.',
        'Fokus pada kualitas hasil kerja, bukan sekadar cepat selesai.',
        'Jadikan setiap pekerjaan sebagai bukti profesionalitas dan dedikasi kita.',
        'Tetap jaga komunikasi yang hangat antar-anggota tim di setiap lini.',
        'Berikan sentuhan terbaik di setiap detail tugas yang sedang kita pegang.',
        'Terus bertumbuh, belajar hal baru, dan hadirkan standar kerja yang membanggakan.',
        'Luangkan fokus terbaik untuk menyelesaikan prioritas utama hari ini.',
        'Kerja sama yang rapi hari ini akan meringankan langkah tim di hari berikutnya.',
        'Mari hadirkan energi positif yang menular bagi seluruh civitas kampus.'
      ];
      const MOTIVASI_CLOSINGS = [
        'Barakallahu fiikum, selamat bertugas!',
        'Semangat terus, tim hebat!',
        'Semoga Allah mudahkan setiap urusan kita hari ini.',
        'Terus menyala dan menginspirasi!',
        'Satu visi, satu aksi, satu prestasi untuk IAIHM!',
        'Jazakumullahu khairan atas dedikasi terbaiknya!',
        'Keep solid & stay productive!',
        'Semoga hari ini penuh keberkahan dan kelancaran.'
      ];
      function getUsedMotivasiSet() {
        try {
          const raw = localStorage.getItem('simhumas:motivasi_used');
          const arr = raw ? JSON.parse(raw) : [];
          return new Set(Array.isArray(arr) ? arr : []);
        } catch (_) { return new Set(); }
      }
      function markMotivasiUsed(text) {
        try {
          const set = getUsedMotivasiSet();
          set.add(String(text || '').trim());
          localStorage.setItem('simhumas:motivasi_used', JSON.stringify(Array.from(set).slice(-2000)));
        } catch (_) {}
      }
      function generateUniqueMotivasi() {
        const used = getUsedMotivasiSet();
        for (let attempt = 0; attempt < 80; attempt++) {
          const o = MOTIVASI_OPENINGS[Math.floor(Math.random() * MOTIVASI_OPENINGS.length)];
          const c = MOTIVASI_CORES[Math.floor(Math.random() * MOTIVASI_CORES.length)];
          const e = MOTIVASI_CLOSINGS[Math.floor(Math.random() * MOTIVASI_CLOSINGS.length)];
          const candidate = o + ' ' + c + ' ' + e;
          if (!used.has(candidate)) {
            used.add(candidate);
            try { localStorage.setItem('simhumas:motivasi_used', JSON.stringify(Array.from(used).slice(-2000))); } catch (_) {}
            return candidate;
          }
        }
        const fallback = MOTIVASI_OPENINGS[0] + ' ' + MOTIVASI_CORES[0] + ' (' + new Date().toLocaleDateString('id-ID') + ' #' + Math.floor(100 + Math.random() * 899) + ')';
        markMotivasiUsed(fallback);
        return fallback;
      }

      async function refreshBtnState() {
        const btn = document.getElementById('btnWebPush');
        const dot = document.getElementById('webPushDot');
        if (!btn) return;
        const isLoggedIn = Store.user && Store.role !== 'Eksternal';
        if (!isLoggedIn || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
          btn.style.display = 'none';
          return;
        }
        btn.style.display = 'inline-flex';
        try {
          const { sub } = await getRegAndSub();
          const active = Boolean(sub && Notification.permission === 'granted');
          if (dot) dot.style.background = active ? '#15803D' : (Notification.permission === 'denied' ? '#DC2626' : '#D97706');
          btn.title = active ? 'Notifikasi Push Aktif (Klik untuk kelola / tes)' : 'Aktifkan Notifikasi Push di Perangkat Ini';
        } catch (_) {}
      }
      window.App.WebPush = {
        refresh: refreshBtnState,
        enable: async function (btnEl) {
          const btn = btnEl || document.querySelector('#modalFoot .btn-gold');
          const origBtnHtml = btn ? btn.innerHTML : '';
          if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Mengaktifkan...'; }
          try {
            if (!('Notification' in window) || !('PushManager' in window)) {
              return App.toast('Browser/perangkat ini belum mendukung Web Push.', 'warn');
            }
            const perm = await Notification.requestPermission();
            if (perm !== 'granted') {
              refreshBtnState();
              App.toast('Izin notifikasi belum diberikan (' + perm + '). Pastikan notifikasi Chrome & aplikasi HUMAS IAIHM diizinkan.', 'warn');
              if (window.App && App.WebPush && typeof App.WebPush.openModal === 'function') {
                App.WebPush.openModal();
              }
              return;
            }
            if (!('serviceWorker' in navigator)) {
              return App.toast('Service Worker tidak tersedia di browser ini.', 'err');
            }
            let reg = await navigator.serviceWorker.getRegistration('./').catch(function () { return null; });
            if (!reg) reg = await navigator.serviceWorker.getRegistration().catch(function () { return null; });
            if (!reg || !reg.active) {
              try { await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }); } catch (_) {}
              reg = await Promise.race([
                navigator.serviceWorker.ready,
                new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 4000); })
              ]);
            }
            if (!reg || !reg.pushManager) {
              return App.toast('Layanan aplikasi (Service Worker) belum siap. Tutup aplikasi lalu buka ulang sekali lagi.', 'warn');
            }
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
              const pkRes = await API.call('push.publicKey', {});
              const pubKey = pkRes && pkRes.data && pkRes.data.publicKey;
              if (!pubKey) return App.toast('Gagal mengambil kunci VAPID dari server Edge.', 'err');
              try {
                sub = await reg.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: urlB64ToUint8Array(pubKey)
                });
              } catch (subErr) {
                const oldSub = await reg.pushManager.getSubscription().catch(function () { return null; });
                if (oldSub) await oldSub.unsubscribe().catch(function () {});
                sub = await reg.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: urlB64ToUint8Array(pubKey)
                });
              }
            }
            const u = Store.user || {};
            const subRes = await API.call('push.subscribe', {
              subscription: sub.toJSON ? sub.toJSON() : sub,
              email: u.email || '',
              nama: u.nama || '',
              role: Store.role || u.role || '',
              unit: u.unit || ''
            });
            if (!subRes || !subRes.success) {
              return App.toast((subRes && subRes.message) || 'Gagal mendaftarkan perangkat ke server notifikasi.', 'err');
            }
            await refreshBtnState();
            App.toast('Notifikasi Push aktif di perangkat ini!', 'ok');
            App.closeModal(true);
            setTimeout(function () {
              if (window.SimTour && typeof SimTour.autoCheck === 'function') SimTour.autoCheck();
            }, 450);
          } catch (err) {
            App.toast('Gagal mengaktifkan notifikasi: ' + ((err && err.message) || 'Silakan coba tekan lagi'), 'err');
          } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = origBtnHtml || '🔔 Aktifkan Notifikasi Sekarang'; }
          }
        },
        disable: async function () {
          const { sub } = await getRegAndSub();
          if (sub) {
            await API.call('push.unsubscribe', { endpoint: sub.endpoint }).catch(function () {});
            await sub.unsubscribe().catch(function () {});
          }
          await refreshBtnState();
          App.toast('Notifikasi Push dinonaktifkan di perangkat ini.', 'info');
          App.closeModal();
        },
        sendTest: async function () {
          const { sub } = await getRegAndSub();
          const u = Store.user || {};
          const res = await API.call('push.test', { endpoint: sub ? sub.endpoint : '', email: u.email || '' });
          App.toast((res && res.message) || 'Tes notifikasi dikirim.', res && res.success ? 'ok' : 'err');
        },
        broadcastTestAll: async function () {
          App.toast('Mengirim tes notifikasi ke semua perangkat staf...', 'info');
          const res = await API.call('push.test', { broadcastAll: true });
          const d = (res && res.data) || {};
          const details = Array.isArray(d.details) ? d.details : [];
          const el = document.getElementById('wpDevicesList');
          if (el && details.length) {
            const safeEsc = (window.UIHelpers && window.UIHelpers.esc) ? window.UIHelpers.esc : (s => String(s == null ? '' : s));
            el.insertAdjacentHTML('afterbegin',
              '<div style="margin-bottom:8px;padding:6px 8px;border-radius:6px;background:var(--bg-subtle);border:1px solid var(--border-light);">' +
              '<strong>Hasil Tes Kirim (' + (d.sent || 0) + '/' + details.length + '):</strong><br/>' +
              details.map(x => (x.ok ? '✅ ' : '❌ ') + safeEsc(x.nama) + ' <small>(' + safeEsc(x.host) + ' • HTTP ' + x.status + (x.err ? ': ' + safeEsc(x.err) : '') + ')</small>').join('<br/>') +
              '</div>'
            );
          }
          App.toast((res && res.message) || 'Tes broadcast selesai.', res && res.success ? 'ok' : 'err');
        },
        generateMotivasi: function () {
          const box = document.getElementById('wpMotivasiBody');
          if (box) box.value = generateUniqueMotivasi();
        },
        sendMotivasiAll: async function () {
          const title = (document.getElementById('wpMotivasiTitle')?.value || '').trim() || '✨ Semangat Tim SIM-HUMAS IAIHM';
          const msg = (document.getElementById('wpMotivasiBody')?.value || '').trim();
          if (!msg) return App.toast('Isi pesan motivasi terlebih dahulu atau klik Generate.', 'warn');
          markMotivasiUsed(msg);
          App.toast('Mengirim pesan motivasi ke semua tim/staf...', 'info');
          const res = await API.call('push.test', { broadcastAll: true, title: title, message: msg });
          const d = (res && res.data) || {};
          const details = Array.isArray(d.details) ? d.details : [];
          const el = document.getElementById('wpDevicesList');
          if (el && details.length) {
            const safeEsc = (window.UIHelpers && window.UIHelpers.esc) ? window.UIHelpers.esc : (s => String(s == null ? '' : s));
            el.insertAdjacentHTML('afterbegin',
              '<div style="margin-bottom:8px;padding:6px 8px;border-radius:6px;background:rgba(22,163,74,0.08);border:1px solid rgba(22,163,74,0.28);">' +
              '<strong>📤 Motivasi Terkirim (' + (d.sent || 0) + '/' + details.length + ' perangkat)</strong>' +
              '</div>'
            );
          }
          App.toast((res && res.message) || 'Pesan motivasi terkirim ke semua staf!', res && res.success ? 'ok' : 'err');
        },
        markSuratRead: function (stKey) {
          markSuratAsRead(stKey);
          updatePersonalAppBadge();
          if (App.WebPush && typeof App.WebPush.openModal === 'function') {
            App.WebPush.openModal();
          }
          App.toast('Surat ditandai sudah dibaca.', 'ok');
        },
        openSecurityReport: async function () {
          const safeEsc = (window.UIHelpers && window.UIHelpers.esc) ? window.UIHelpers.esc : (s => String(s == null ? '' : s));
          App.openModal('🛡️ Laporan Keamanan & Percobaan Retas (Edge)', '<div style="padding:16px;text-align:center;color:var(--text-muted);">Memeriksa log keamanan Cloudflare Edge...</div>', '<button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>', 'modal-lg');
          try {
            const res = await API.call('security.events', {});
            const events = (res && res.data && Array.isArray(res.data.events)) ? res.data.events : [];
            const typeBadge = function (t) {
              if (t === 'PROBE') return '<span class="pill pill-err" style="font-size:10px;">🚨 PROBE / SCAN</span>';
              if (t === 'FORBIDDEN_403') return '<span class="pill pill-err" style="font-size:10px;">⛔ AKSES DILARANG (403)</span>';
              if (t === 'UNAUTHORIZED_401') return '<span class="pill pill-warn" style="font-size:10px;">🔒 TANPA IZIN (401)</span>';
              if (t === 'LOGIN_FAIL') return '<span class="pill pill-warn" style="font-size:10px;">🔑 GAGAL LOGIN</span>';
              return '<span class="pill pill-muted" style="font-size:10px;">' + safeEsc(t) + '</span>';
            };
            const html = events.length ? `
              <div style="margin-bottom:10px;font-size:12.5px;color:var(--text-secondary);">
                Tercatat <strong>${events.length}</strong> aktivitas mencurigakan / percobaan akses tidak sah dalam 7 hari terakhir (otomatis diblokir oleh Cloudflare Edge):
              </div>
              <div style="max-height:380px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
                ${events.map(ev => `
                  <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-subtle);font-size:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                      <div>${typeBadge(ev.type)} <strong style="margin-left:4px;">${safeEsc(ev.action || '-')}</strong></div>
                      <small style="color:var(--text-muted);">${ev.ts ? new Date(ev.ts).toLocaleString('id-ID') : '-'}</small>
                    </div>
                    <div style="color:var(--text-primary);margin-bottom:4px;">${safeEsc(ev.reason || '-')}</div>
                    <div style="font-size:11px;color:var(--text-muted);line-height:1.5;">
                      🌐 <strong>IP:</strong> <code>${safeEsc(ev.ip || '-')}</code> • <strong>Lokasi:</strong> ${safeEsc(ev.loc || '-')} • <strong>ISP/ASN:</strong> ${safeEsc(ev.isp || '-')}<br/>
                      💻 <strong>Perangkat / Browser:</strong> ${safeEsc(ev.ua || '-')}<br/>
                      🔗 <strong>Asal (Origin):</strong> ${safeEsc(ev.origin || '-')}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div style="padding:24px 16px;text-align:center;border-radius:10px;background:var(--ok-bg,#ECFDF5);color:var(--ok-text,#065F46);">
                <div style="font-size:28px;margin-bottom:6px;">🛡️</div>
                <strong>Aman! Tidak Ada Percobaan Peretasan</strong>
                <div style="font-size:12px;margin-top:4px;">Belum ada aktivitas 401/403, probe, atau gagal login mencurigakan dalam 7 hari terakhir.</div>
              </div>
            `;
            App.openModal('🛡️ Laporan Keamanan & Percobaan Retas (Edge)', html, '<button type="button" class="btn btn-outline btn-sm" onclick="App.WebPush.openModal()">← Kembali</button><button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>', 'modal-lg');
          } catch (err) {
            App.openModal('🛡️ Laporan Keamanan & Percobaan Retas (Edge)', '<div style="padding:16px;color:var(--err-text,#DC2626);">Gagal memuat log keamanan: ' + safeEsc((err && err.message) || 'Koneksi sibuk') + '</div>', '<button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal()">Tutup</button>');
          }
        },
        openModal: async function () {
          try {
            const perm = ('Notification' in window) ? Notification.permission : 'default';
            const u = Store.user || {};
            const isAdminDarurat = Boolean(u.darurat || Store.role === 'Super Admin');
            const safeEsc = (window.UIHelpers && window.UIHelpers.esc) ? window.UIHelpers.esc : (s => String(s == null ? '' : s));
            const { sub } = await getRegAndSub();
            const active = Boolean(sub && perm === 'granted');
            const bd = computePersonalBadgeDetail();
            const bdParts = [];
            if (bd.konten) bdParts.push(bd.konten + ' Konten');
            if (bd.tiket) bdParts.push(bd.tiket + ' Tiket');
            if (bd.surat) bdParts.push(bd.surat + ' Surat');
            if (bd.pengadaan) bdParts.push(bd.pengadaan + ' Pengadaan');
            if (bd.kebersihan) bdParts.push(bd.kebersihan + ' Audit Kebersihan');
            App.openModal('Notifikasi Push Desktop & HP', `
              <div style="padding:12px 14px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);margin-bottom:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <strong>Status Perangkat Ini</strong>
                  <span class="pill ${active ? 'pill-ok' : (perm === 'denied' ? 'pill-err' : 'pill-warn')}">${active ? '🟢 Aktif' : (perm === 'denied' ? '🔴 Diblokir Browser' : '🟡 Belum Aktif')}</span>
                </div>
                <small style="color:var(--text-muted);display:block;line-height:1.5;">
                  Akun: <strong>${safeEsc(u.nama || '-')}</strong> (${safeEsc(Store.role || '-')})<br/>
                  Angka Badge Ikon App Anda: <strong>${bd.total}</strong>${bdParts.length ? ' (' + bdParts.join(', ') + ')' : ' (tidak ada tugas tertunda)'}<br/>
                  Jika aktif, Anda akan langsung menerima notifikasi di layar HP/Desktop ketika ada tiket baru, penugasan, konten siap review, atau audit kebersihan — meskipun aplikasi sedang ditutup.
                </small>
                ${perm === 'denied' ? (() => {
                  const isIosDev = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
                  return `<div style="margin-top:8px;padding:9px 11px;border-radius:8px;background:rgba(220,38,38,0.1);border:1px solid rgba(220,38,38,0.3);font-size:11.5px;line-height:1.55;color:var(--err-text,#991B1B);">
                    <strong>⚠️ Izin Notifikasi Sempat Ditolak (Diblokir Sistem)</strong><br/>
                    Browser/HP tidak memunculkan pop-up ulang otomatis setelah ditolak. Cara mengaktifkan kembali:<br/>
                    ${isIosDev
                      ? '1. Buka <strong>Pengaturan (Settings) HP</strong> → <strong>Pemberitahuan (Notifications)</strong>.<br/>2. Pilih aplikasi <strong>HUMAS IAIHM</strong> → nyalakan <strong>Izinkan Pemberitahuan (Allow Notifications)</strong>.<br/>3. Kembali ke aplikasi ini lalu klik tombol di bawah.'
                      : '1. Ketuk ikon <strong>Gembok / Setelan (ⓘ)</strong> di sebelah alamat situs atau di <strong>Info Aplikasi HUMAS IAIHM</strong>.<br/>2. Pilih <strong>Izin / Notifikasi</strong> → ubah ke <strong>Izinkan (Allow)</strong>.<br/>3. Klik tombol di bawah untuk mengecek ulang.'}
                  </div>`;
                })() : ''}
                ${bd.items.length ? ((!active && !isAdminDarurat) ? `
                  <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(245,196,67,0.14);border:1px solid rgba(217,119,6,0.3);font-size:11.5px;color:var(--warn-text,#92400E);font-weight:600;">
                    🔒 Anda memiliki <strong>${bd.items.length}</strong> info/tugas baru. Aktifkan notifikasi terlebih dahulu di bawah ini untuk melihat dan membuka rinciannya.
                  </div>
                ` : `
                  <div style="margin-top:8px;max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
                    ${bd.items.map(it => {
                      const clickAct = it.noTiket
                        ? `App.closeModal(true); if(window.Views && Views.openTiketDetail){ Views.openTiketDetail('${safeEsc(it.noTiket)}'); } else { location.hash='#/tiket'; }`
                        : (it.contentId
                          ? `App.closeModal(true); location.hash='#/konten'; setTimeout(function(){ if(window.Views && Views.openContentModal) Views.openContentModal('${safeEsc(it.contentId)}'); }, 180);`
                          : (it.suratKey
                            ? `App.closeModal(true); location.hash='#/media?surat=${encodeURIComponent(it.suratKey)}'; setTimeout(function(){ if(window.Views && Views.openSuratTugasPreview) Views.openSuratTugasPreview('${safeEsc(it.suratKey)}'); }, 180);`
                            : `App.closeModal(true); location.hash='#/${it.route}';`));
                      return `<div style="display:flex;align-items:center;gap:4px;"><button type="button" onclick="${clickAct}" style="flex:1;min-width:0;text-align:left;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;background:var(--bg-card,#fff);border:1px solid var(--border-light);font-size:11.5px;color:var(--text-primary);"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${safeEsc(it.label)}</span><span class="pill pill-warn" style="font-size:10px;flex-shrink:0;">${safeEsc(it.status)} ↗</span></button>${it.suratKey ? `<button type="button" class="btn btn-outline btn-xs" style="flex-shrink:0;padding:5px 7px;font-size:10.5px;white-space:nowrap;" onclick="App.WebPush.markSuratRead('${safeEsc(it.suratKey)}')" title="Tandai surat ini sudah dibaca">✓ Sudah Dibaca</button>` : ''}</div>`;
                    }).join('')}
                  </div>
                `) : ''}
              </div>
              ${isAdminDarurat ? `
                <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-light);background:var(--bg-card,#fff);margin-bottom:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                    <strong style="font-size:12.5px;">🛡️ Kontrol Admin Darurat</strong>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-outline btn-xs" onclick="App.WebPush.openSecurityReport()">🚨 Laporan Keamanan</button>
                      <button type="button" class="btn btn-navy btn-xs" onclick="App.WebPush.broadcastTestAll()">📢 Tes Notif ke Semua Staf</button>
                    </div>
                  </div>
                  <div style="padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-light);margin-bottom:8px;">
                    <strong style="display:block;font-size:12px;color:var(--navy);margin-bottom:6px;">✨ Kirim Kata Motivasi / Pesan ke Semua Tim</strong>
                    <input type="text" class="input" id="wpMotivasiTitle" value="✨ Semangat Tim HUMAS IAIHM!" placeholder="Judul notifikasi..." style="padding:6px 9px;font-size:12px;margin-bottom:6px;" />
                    <textarea class="textarea" id="wpMotivasiBody" rows="3" placeholder="Tulis kata-kata sendiri atau klik Generate untuk membuat kata motivasi unik..." style="font-size:12px;padding:7px 9px;margin-bottom:6px;">${safeEsc(generateUniqueMotivasi())}</textarea>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-outline btn-xs" onclick="App.WebPush.generateMotivasi()">🎲 Generate Kata Lain</button>
                      <button type="button" class="btn btn-gold btn-xs" onclick="App.WebPush.sendMotivasiAll()">📤 Kirim ke Semua Staf</button>
                    </div>
                  </div>
                  <div id="wpDevicesList" style="font-size:11.5px;color:var(--text-muted);">Memuat daftar perangkat staf terdaftar...</div>
                </div>
              ` : ''}
              <small style="color:var(--text-muted);display:block;">💡 Untuk HP (Android/iOS), disarankan pasang aplikasi lewat menu <strong>Pasang di Desktop / HP</strong> agar notifikasi berjalan optimal seperti aplikasi native.</small>
            `, active
              ? `<div style="display:flex;gap:8px;width:100%;justify-content:flex-end;"><button type="button" class="btn btn-outline btn-sm" onclick="App.WebPush.sendTest()">🔔 Tes Perangkat Ini</button><button type="button" class="btn btn-navy btn-sm" onclick="App.closeModal(true)">Tutup</button></div>`
              : `<button type="button" class="btn btn-gold btn-sm" style="width:100%;justify-content:center;" onclick="App.WebPush.enable()">🔔 Aktifkan Notifikasi Sekarang</button>`,
              (!active && !isAdminDarurat) ? 'locked' : ''
            );
            if (isAdminDarurat) {
              API.call('push.list', {}).then(function (r) {
                const el = document.getElementById('wpDevicesList');
                if (!el) return;
                const devs = (r && r.data && r.data.devices) || [];
                const activeEmails = new Set(devs.map(d => String(d.email || '').toLowerCase().trim()).filter(Boolean));
                const activeNames = new Set(devs.map(d => String(d.nama || '').toLowerCase().trim()).filter(Boolean));
                const staffList = (Store.data.users || []).filter(st => st.status_aktif !== false && st.peran !== 'Eksternal');
                if (!staffList.length) {
                  el.innerHTML = devs.length
                    ? ('<strong>' + devs.length + ' perangkat aktif:</strong> ' + devs.map(d => safeEsc(d.nama) + ' (' + safeEsc(d.role) + ')').join(', '))
                    : 'Belum ada perangkat staf yang mengaktifkan Web Push.';
                  return;
                }
                const groups = [
                  { title: '🛠️ Staf, Koordinator & Tim Internal', roles: ['Super Admin', 'Kepala Unit', 'Koordinator Media', 'Staf Media', 'Staf Humas', 'Staf Sarpras', 'Teknisi', 'Petugas Kebersihan', 'Driver'] },
                  { title: '🏛️ Pimpinan', roles: ['Pimpinan', 'Pimpinan Kampus'] },
                  { title: '🎓 Dosen & Tendik', roles: ['Dosen & Tendik'] },
                  { title: '🧑‍🎓 Mahasiswa', roles: ['Mahasiswa'] }
                ];
                const renderRow = (st) => {
                  const em = String(st.email || '').toLowerCase().trim();
                  const nm = String(st.nama || '').toLowerCase().trim();
                  const isOn = (em && activeEmails.has(em)) || (nm && activeNames.has(nm));
                  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 8px;border-radius:6px;background:var(--bg-subtle);">
                    <span><strong>${safeEsc(st.nama || st.email)}</strong> <small style="color:var(--text-muted);">(${safeEsc(st.peran || '-')})</small></span>
                    <span class="pill ${isOn ? 'pill-ok' : 'pill-muted'}" style="font-size:10.5px;">${isOn ? '🟢 Aktif' : '⚪ Belum Aktif'}</span>
                  </div>`;
                };
                const usedSet = new Set();
                const groupBlocks = groups.map(g => {
                  const members = staffList.filter(st => g.roles.indexOf(st.peran) !== -1);
                  if (!members.length) return '';
                  members.forEach(st => usedSet.add(st));
                  const onCount = members.filter(st => {
                    const em = String(st.email || '').toLowerCase().trim();
                    const nm = String(st.nama || '').toLowerCase().trim();
                    return (em && activeEmails.has(em)) || (nm && activeNames.has(nm));
                  }).length;
                  return `<div style="margin-top:6px;">
                    <div style="font-size:11px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;display:flex;justify-content:space-between;">
                      <span>${g.title}</span><span>${onCount}/${members.length} aktif</span>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:3px;">${members.map(renderRow).join('')}</div>
                  </div>`;
                }).filter(Boolean);
                const others = staffList.filter(st => !usedSet.has(st));
                if (others.length) {
                  groupBlocks.push(`<div style="margin-top:6px;"><div style="font-size:11px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">📋 Lainnya (${others.length})</div><div style="display:flex;flex-direction:column;gap:3px;">${others.map(renderRow).join('')}</div></div>`);
                }
                el.innerHTML = `
                  <div style="margin-bottom:4px;"><strong>${devs.length} perangkat aktif</strong> • Status per Kategori:</div>
                  <div style="max-height:190px;overflow-y:auto;padding-right:2px;">
                    ${groupBlocks.join('')}
                  </div>
                `;
              }).catch(function (err) {
                const el = document.getElementById('wpDevicesList');
                if (el) el.innerHTML = '<small style="color:var(--err-text,#DC2626);">Gagal memuat daftar perangkat: ' + safeEsc((err && err.message) || 'Koneksi sibuk') + '</small>';
              });
            }
          } catch (err) {
            App.toast((err && err.message) || 'Gagal membuka pengaturan notifikasi.', 'err');
          }
        }
      };
      const perfEl = document.getElementById('perfFooter');
      if (perfEl) perfEl.style.display = (Store.user && Store.user.darurat) ? '' : 'none';
      const maybePromptPushAfterLogin = async function (delayMs) {
        setTimeout(async function () {
          try {
            if (!Store.user || Store.role === 'Eksternal') return;
            if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) return;
            const isMobileStandalone = /android|iphone|ipad|ipod/i.test(navigator.userAgent || '') && ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true);
            if (!isMobileStandalone && Notification.permission === 'denied') return;
            const { sub } = await getRegAndSub();
            if (sub && Notification.permission === 'granted') {
              if (sessionStorage.getItem('sim_push_synced') !== '1' && API.isLive) {
                sessionStorage.setItem('sim_push_synced', '1');
                const u = Store.user || {};
                API.call('push.subscribe', {
                  subscription: sub.toJSON ? sub.toJSON() : sub,
                  email: u.email || '',
                  nama: u.nama || '',
                  role: Store.role || u.role || '',
                  unit: u.unit || ''
                }, { silent: true }).catch(function () {});
              }
              return;
            }
            if (!isMobileStandalone && (Store.user.darurat || Store.role === 'Super Admin')) return;
            if (sessionStorage.getItem('sim_push_prompted') === '1') return;
            if (document.getElementById('modalBackdrop')?.classList.contains('open')) return;
            sessionStorage.setItem('sim_push_prompted', '1');
            window.App.WebPush.openModal();
          } catch (_) {}
        }, delayMs || 1200);
      };
      let _wasLoggedIn = Boolean(Store.user && Store.role !== 'Eksternal');
      Store.subscribe(function () {
        const pf = document.getElementById('perfFooter');
        if (pf) pf.style.display = (Store.user && Store.user.darurat) ? '' : 'none';
        refreshBtnState();
        updatePersonalAppBadge();
        const isNowLoggedIn = Boolean(Store.user && Store.role !== 'Eksternal');
        if (isNowLoggedIn && !_wasLoggedIn) {
          _wasLoggedIn = true;
          maybePromptPushAfterLogin(700);
        } else if (!isNowLoggedIn) {
          _wasLoggedIn = false;
        }
      });
      setTimeout(function () {
        refreshBtnState();
        updatePersonalAppBadge();
        maybePromptPushAfterLogin(900);
      }, 600);
    })();

    // Segera tarik bootstrap terbaru (via Cloudflare Edge KV cache terlebih dahulu agar super cepat)
    API.revalidateIfStale(false);

    if (API.isLive) {
      setInterval(function () {
        if (document.visibilityState === 'visible') {
          API.checkRealtimeSync();
        }
      }, 5000);
      window.addEventListener('focus', function () { API.checkRealtimeSync(); });
      window.addEventListener('online', function () { API.checkRealtimeSync(); });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') API.checkRealtimeSync();
      });
    }
  });
})();
