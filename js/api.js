/**
 * ============================================================================
 * SIM-HUMAS — REST API Client (GAS-PRO-API + GAS-SCALE-TURBO)
 * ============================================================================
 * - WAJIB Content-Type: text/plain;charset=utf-8 (anti-CORS preflight GAS)
 * - Deduplikasi request in-flight + _writeEpoch
 * - SWR freshness TTL (60 detik) + hash diffing
 * - Idempotency reqId untuk semua aksi tulis
 * - AbortController timeout + auto-retry (Prinsip 8 Mobile Resilient)
 * - Telemetri Perf (server ms vs network ms)
 * - Fallback lokal interaktif penuh bila GAS_URL belum diisi
 */
(function () {
  const GAS_URL = (window.SIMHUMAS_CONFIG && window.SIMHUMAS_CONFIG.GAS_URL || '').trim();
  const isLive = /^https:\/\/.+/i.test(GAS_URL);
  const isEdge = /workers\.dev/i.test(GAS_URL);

  const _inflight = {};
  let _writeEpoch = 0;
  let _lastSyncAt = 0;
  const FRESH_TTL_MS = 60000;

  const Perf = {
    lastTotalMs: 0,
    lastServerMs: 0,
    calls: 0,
    record: function (total, server) {
      this.lastTotalMs = Math.round(total);
      this.lastServerMs = Math.round(server || 0);
      this.calls++;
      const el = document.getElementById('perfFooter');
      if (el) {
        const isDarurat = Boolean(window.Store && Store.user && Store.user.darurat);
        el.style.display = isDarurat ? '' : 'none';
        el.textContent = isLive
          ? '⚡ ' + this.lastTotalMs + 'ms (server ' + this.lastServerMs + 'ms)'
          : '⚡ Instan (<2ms lokal)';
      }
    }
  };

  let _syncOverlayTimer = null;
  function setConnUI(state, text, showOverlay) {
    const pill = document.getElementById('connStatusPill');
    const lbl = document.getElementById('connStatusText');
    if (pill && lbl) {
      pill.className = 'conn-pill' + (state ? ' ' + state : '');
      lbl.textContent = text;
    }
    let loader = document.getElementById('syncLogoLoader');
    if (state === 'syncing' && showOverlay) {
      if (!loader) {
        loader = document.createElement('div');
        loader.id = 'syncLogoLoader';
        loader.className = 'sync-logo-backdrop';
        loader.innerHTML = '<div class="sync-logo-pill"><div class="sync-logo-ring"><img src="assets/logo-simhumas.png" alt="SIM-HUMAS" class="sync-logo-img"/></div><span>Menyinkronkan...</span></div>';
        document.body.appendChild(loader);
      }
      loader.classList.add('active');
      if (_syncOverlayTimer) clearTimeout(_syncOverlayTimer);
      _syncOverlayTimer = setTimeout(function () {
        const el = document.getElementById('syncLogoLoader');
        if (el) el.classList.remove('active');
      }, 4500);
    } else if (loader) {
      if (_syncOverlayTimer) { clearTimeout(_syncOverlayTimer); _syncOverlayTimer = null; }
      loader.classList.remove('active');
    }
  }

  function makeReqId() {
    return 'rq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  async function fetchGAS(payload, isWrite, silentBg) {
    const isBulkSync = payload && (payload.action === 'berita.syncDates' || payload.action === 'auth.pingVisit');
    const timeoutMs = isBulkSync ? 25000 : (isWrite ? 45000 : 25000);
    const maxRetry = (isBulkSync || silentBg) ? 0 : 2;
    let lastErr = null;

    for (let attempt = 0; attempt <= maxRetry; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);
      const t0 = performance.now();
      try {
        setConnUI('syncing', 'Menyinkronkan...', !silentBg && !isBulkSync);
        const res = await fetch(GAS_URL, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // ATURAN KRUSIAL CORS GAS
          body: JSON.stringify(payload),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!res.ok) {
          if (res.status === 401 && window.Store && Store.token) {
            Store.clearSession();
            if (window.App && typeof App.toast === 'function') {
              App.toast('Sesi login telah berakhir. Silakan masuk kembali.', 'warn');
            }
            if (window.App && typeof App.closeModal === 'function') App.closeModal(true);
            if (window.App && typeof App.go === 'function') App.go('login');
          }
          throw new Error('HTTP ' + res.status);
        }
        const json = await res.json();
        Perf.record(performance.now() - t0, json.ms || 0);
        setConnUI('', isEdge ? 'Terhubung Edge' : 'Terhubung GAS', false);

        // Jika server melaporkan antrean notifikasi (res.nq > 0), drain di background tanpa blokir UI
        if (json.nq > 0) {
          setTimeout(function () {
            fetch(GAS_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({ action: 'notif.drain' })
            }).catch(function () {});
          }, 200);
        }
        return json;
      } catch (err) {
        clearTimeout(timer);
        const isAbort = err && (err.name === 'AbortError' || String(err.message || '').indexOf('aborted') !== -1);
        lastErr = isAbort ? new Error(isEdge ? 'Server sedang sibuk, silakan coba sesaat lagi.' : 'Server GAS sedang sibuk, silakan coba sesaat lagi.') : err;
        if (attempt < maxRetry) {
          const jitter = Math.floor(Math.random() * 500);
          await new Promise(function (r) { setTimeout(r, 900 * (attempt + 1) + jitter); });
        }
      }
    }
    if (!silentBg && !isBulkSync) {
      setConnUI('offline', navigator.onLine ? (isEdge ? 'Gangguan Edge' : 'Gangguan GAS') : 'Offline', false);
    }
    throw lastErr || new Error('Gagal menghubungi server GAS.');
  }

  // Handler lokal instan ketika GAS_URL belum diisi (Mode Demo / UAT Offline)
  function localHandler(action, data) {
    Perf.record(1, 0);
    if (action === 'auth.login' || action === 'auth.loginEmergency') {
      const id = String(data.identifier || data.username || '').toLowerCase().trim();
      let u = Store.data.users.find(function (x) {
        return x.email.toLowerCase() === id || String(x.nim_nip) === id;
      });
      if (!u) u = Store.data.users[action === 'auth.loginEmergency' ? 0 : 1];
      return {
        success: true,
        message: 'Selamat datang, ' + u.nama + '!',
        data: {
          token: 'demo-hmac-' + Date.now(),
          user: { id: u.id, email: u.email, nim_nip: u.nim_nip, nama: u.nama, role: u.peran, unit: u.unit },
          bootstrap: Store.data
        }
      };
    }
    if (action === 'auth.register') {
      const u = {
        id: 'USR-' + Date.now().toString().slice(-4),
        email: data.email,
        nim_nip: data.nim_nip || '',
        nama: data.nama,
        peran: 'Mahasiswa',
        unit: data.unit || 'Mahasiswa',
        hp: data.hp || '',
        status_aktif: true,
        last_login: 'Baru saja'
      };
      Store.mutate(function (s) { s.users.push(u); });
      return {
        success: true,
        message: 'Akun mahasiswa berhasil didaftarkan!',
        data: {
          token: 'demo-hmac-' + Date.now(),
          user: { id: u.id, email: u.email, nim_nip: u.nim_nip, nama: u.nama, role: u.peran, unit: u.unit },
          bootstrap: Store.data
        }
      };
    }
    if (action === 'public.trackTiket') {
      const kode = String(data.kode || '').trim().toUpperCase();
      const verif = String(data.verif || '').trim().toLowerCase();
      const found = Store.data.tiket.find(function (t) {
        const m = String(t.no_tiket || '').toUpperCase() === kode || String(t.no_agenda || '').toUpperCase() === kode;
        if (!m) return false;
        const em = String(t.email_pemohon || '').toLowerCase().trim();
        const hp = String(t.hp_pemohon || '').replace(/\D/g, '');
        return verif.length === 4 && (em.slice(-4) === verif || (/^\d{4}$/.test(verif) && hp.slice(-4) === verif));
      });
      if (!found) return { success: false, message: 'Tiket tidak ditemukan atau 4 digit WA / Email tidak cocok.' };
      return { success: true, data: found };
    }
    if (action === 'public.cekTiket') {
      const k = String(data.kode || '').trim().toUpperCase();
      const ada = Store.data.tiket.some(function (t) {
        return String(t.no_tiket || '').toUpperCase() === k || String(t.no_agenda || '').toUpperCase() === k;
      });
      return ada ? { success: true, data: { ada: true, kode: k } }
                 : { success: false, message: 'Nomor tiket tidak ditemukan. Periksa kembali kode pada bukti tiket Anda.' };
    }
    if (action === 'admin.verifyKartu') {
      const kode = String(data.kode || '').trim().toUpperCase();
      const u = Store.data.users.find(function (x) { return Store.getCardCode(x) === kode; });
      if (!u) return { success: false, message: 'Kartu tidak dikenali / belum terdaftar di sistem.' };
      const hp = String(u.hp || '');
      return { success: true, data: { kode: kode, nama: u.nama, peran: u.peran, unit: u.unit, nim_nip: u.nim_nip, hp_tersamar: hp ? hp.slice(0, 4) + '••••' + hp.slice(-3) : '-', aktif: u.status_aktif !== false } };
    }
    if (action === 'media.aiGenerate') {
      const p = String(data.prompt || '').slice(0, 140);
      return {
        success: true,
        data: {
          text: '✨ [Simulasi Lokal AI]\nBerdasarkan permintaan: "' + p + '"\n\n1. Hook: "Tahukah kamu fakta menarik seputar kampus kita minggu ini?"\n2. Isi Utama: Sajikan 3 poin ringkas dengan visual dinamis (15–30 detik).\n3. CTA: "Simpan & bagikan ke temanmu! Cek info lengkap di bio."\n4. Hashtag: #SIMHUMAS #KampusUnggul #InfoKampus\n\n(Aktifkan AI_API_KEY di Pengaturan Super Admin untuk respons AI Gemini live.)'
        }
      };
    }
    if (action === 'migrasi.scan' || action === 'migrasi.execute') {
      const dry = action === 'migrasi.scan';
      return {
        success: true,
        message: dry ? 'Pindai Dry-Run selesai (simulasi).' : 'Migrasi Delta-Sync selesai (simulasi).',
        data: {
          mode: dry ? 'DRY_RUN' : 'EXECUTED',
          sourceName: 'Database SIM-HUMAS v0 (Sumber Lama)',
          timestamp: new Date().toISOString(),
          sheets: [
            { sheet: 'Users', sourceCount: 42, inserted: dry ? 12 : 12, updated: 3, skipped: 27 },
            { sheet: 'Tiket', sourceCount: 128, inserted: 18, updated: 4, skipped: 106 },
            { sheet: 'Inventaris', sourceCount: 250, inserted: 24, updated: 6, skipped: 220 },
            { sheet: 'Arsip', sourceCount: 148, inserted: 9, updated: 0, skipped: 139 }
          ]
        }
      };
    }
    return { success: true, data: data, message: 'Tersimpan secara lokal (instan).' };
  }

  window.API = {
    isLive: isLive,
    Perf: Perf,

    initStatus: function () {
      if (isLive) setConnUI('', 'Siap (GAS Live)');
      else setConnUI('', 'Mode Lokal Cepat');
      window.addEventListener('offline', function () { setConnUI('offline', 'Offline (Cache Lokal)'); });
      window.addEventListener('online', function () {
        setConnUI('', isLive ? 'Online (GAS)' : 'Mode Lokal Cepat');
      });
    },

    call: async function (action, data, opts) {
      const isRead = /^(public\.bootstrap|public\.version|public\.trackTiket|public\.cekTiket|auth\.config|app\.|get|list|read|push\.list|push\.publicKey|security\.events|admin\.secrets|admin\.logs|admin\.verifyKartu|migrasi\.scan)/i.test(action);
      const silentBg = Boolean((opts && opts.silent) || action === 'media.aiGenerate');
      if (!isRead && action !== 'auth.pingVisit' && !/^auth\./i.test(action) && window.Store && Store.isReadOnlyPimpinan && Store.isReadOnlyPimpinan()) {
        if (window.App && typeof window.App.toast === 'function') {
          window.App.toast('Mode Pimpinan (Baca-Saja): Perubahan tidak dapat disimpan. Hubungi Admin Darurat untuk mengaktifkan hak akses penuh.', 'warn');
        }
        return { success: false, message: 'Mode Baca-Saja (Pimpinan).' };
      }
      if (!isLive) return localHandler(action, data || {});

      if (!isRead) {
        const isBgNonBlocking = (action === 'berita.syncDates' || action === 'auth.pingVisit');
        if (!isBgNonBlocking) {
          _writeEpoch++;
          window.__pendingWrites = (window.__pendingWrites || 0) + 1;
          this._lastWriteAt = Date.now();
        }
        try {
          const writeRes = await fetchGAS({
            action: action,
            data: data || {},
            token: Store.token,
            reqId: makeReqId()
          }, true, silentBg || isBgNonBlocking);
          if (writeRes && writeRes.success && action !== 'media.aiGenerate' && !isBgNonBlocking) {
            _lastSyncAt = Date.now();
            this._lastWriteAt = Date.now();
            if (writeRes.edgeVer) this._lastVer = String(writeRes.edgeVer);
          }
          return writeRes;
        } catch (err) {
          if (window.App && typeof window.App.toast === 'function' && !/^auth\./i.test(action) && !silentBg && !isBgNonBlocking) {
            window.App.toast('Gagal menyimpan ke server: ' + (err && err.message ? err.message : 'Koneksi terputus'), 'err');
          }
          throw err;
        } finally {
          if (!isBgNonBlocking) {
            this._lastWriteAt = Date.now();
            window.__pendingWrites = Math.max(0, (window.__pendingWrites || 1) - 1);
          }
        }
      }

      const key = _writeEpoch + '|' + action + '|' + JSON.stringify(data || {});
      if (_inflight[key]) return _inflight[key];

      const p = fetchGAS({
        action: action,
        data: data || {},
        token: Store.token
      }, false, silentBg);
      _inflight[key] = p;
      p.then(function () { delete _inflight[key]; }, function () { delete _inflight[key]; });
      return p;
    },

    // Real-time version check + SWR Background Sync (dengan dedup & cooldown 10 detik anti-banjir GAS)
    checkRealtimeSync: async function () {
      if (!isLive || !navigator.onLine) return;
      if (this._checkingSync) return;
      if ((window.__pendingWrites || 0) > 0) return;
      const now = Date.now();
      if (this._lastWriteAt && (now - this._lastWriteAt) < 6000) return;
      const syncCooldown = isEdge ? 2000 : 8000;
      if (this._lastVersionCheckAt && (now - this._lastVersionCheckAt) < syncCooldown) return;
      this._checkingSync = true;
      this._lastVersionCheckAt = now;
      const epochAtStart = _writeEpoch;
      const ctrl = new AbortController();
      const timer = setTimeout(function () { ctrl.abort(); }, 10000);
      try {
        const resp = await fetch(GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'public.version', data: {}, token: Store.token }),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (epochAtStart !== _writeEpoch) return;
        const res = await resp.json();
        if (res && res.success && res.data && res.data.v) {
          if (this._lastVer && this._lastVer !== String(res.data.v)) {
            this._lastVer = String(res.data.v);
            await this.revalidateIfStale(true);
          } else {
            this._lastVer = String(res.data.v);
          }
        }
      } catch (e) {
        clearTimeout(timer);
      } finally {
        this._checkingSync = false;
      }
    },

    // SWR Background Sync: tidak pernah memblokir tampilan
    revalidateIfStale: async function (force) {
      if (!isLive || !navigator.onLine) return;
      if ((window.__pendingWrites || 0) > 0) return;
      const bypassEdge = (force === 'bypassEdge');
      if (!bypassEdge && this._lastWriteAt && (Date.now() - this._lastWriteAt) < 4000) return;
      const now = Date.now();
      if (!force && (now - _lastSyncAt) < 3000) return;
      _lastSyncAt = now;
      const epochAtStart = _writeEpoch;
      try {
        const act = Store.token ? 'app.bootstrap' : 'public.bootstrap';
        const res = await this.call(act, bypassEdge ? { fresh: true } : {}, { silent: true });
        if (epochAtStart !== _writeEpoch || (window.__pendingWrites || 0) > 0) return;
        if (res && res.success && res.data) {
          if (Store.token && !Store.isInternal()) {
            try {
              const pubRes = await this.call('public.bootstrap', {}, { silent: true });
              if (pubRes && pubRes.success && pubRes.data && Array.isArray(pubRes.data.booking)) {
                const curB = Array.isArray(res.data.booking) ? res.data.booking.slice() : [];
                const seenIds = {};
                const seenSlots = {};
                curB.forEach(function (b) {
                  if (b.id) seenIds[String(b.id)] = true;
                  seenSlots[String(b.fasilitas || '').toLowerCase() + '|' + String(b.tanggal || '').slice(0, 10) + '|' + String(b.slot_jam || '')] = true;
                });
                pubRes.data.booking.forEach(function (pb) {
                  const sk = String(pb.fasilitas || '').toLowerCase() + '|' + String(pb.tanggal || '').slice(0, 10) + '|' + String(pb.slot_jam || '');
                  if ((pb.id && seenIds[String(pb.id)]) || seenSlots[sk]) return;
                  if (pb.id) seenIds[String(pb.id)] = true;
                  seenSlots[sk] = true;
                  curB.push(pb);
                });
                res.data.booking = curB;
              }
            } catch (_) {}
          }
          if (res.data.ver) this._lastVer = String(res.data.ver);
          if (res.data.refreshedSession && res.data.refreshedSession.token && res.data.refreshedSession.user) {
            const oldRole = Store.role;
            Store.setSession(res.data.refreshedSession);
            Store.mergeBootstrap(res.data);
            if (window.App && res.data.refreshedSession.user.role !== oldRole) {
              App.toast('Peran akun diperbarui menjadi ' + res.data.refreshedSession.user.role + '.', 'ok');
              App.go(Store.getHomeRoute());
            } else if (window.App) {
              App.rerenderActive();
            }
            return;
          }
          const changed = Store.mergeBootstrap(res.data);
          if (changed && window.App && typeof App.rerenderActive === 'function') {
            const ae = document.activeElement;
            const isTyping = ae && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName);
            const modalOpen = Boolean(document.getElementById('modalBackdrop') && document.getElementById('modalBackdrop').classList.contains('open'));
            if (!isTyping && !modalOpen) {
              App.rerenderActive();
            }
          }
        }
      } catch (e) {
        // Diam di background; cache lokal tetap aktif
      }
    }
  };
})();
