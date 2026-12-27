/* Guided feature tour for the applicant portal. No route changes or data writes. */
((root) => {
  'use strict';

  root.createFeatureTour = function createFeatureTour(options = {}) {
    const doc = typeof document === 'undefined' ? root.document : document;
    const dialog = doc && typeof doc.getElementById === 'function' ? doc.getElementById('feature-tour-dialog') : null;
    const noop = { start: () => false, close: () => {}, maybeShow: () => false, beforeRender: () => {} };
    if (!dialog || typeof dialog.showModal !== 'function') return noop;

    const escape = options.esc || (value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character])));
    const icon = options.icon || (() => '');
    const seenThisPage = new Set();
    let running = false;
    let steps = [];
    let current = 0;
    let previousFocus = null;
    let previousScroll = null;
    let positionFrame = 0;

    const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(value, Math.max(minimum, maximum)));
    const query = selector => doc.querySelector(selector);
    const visible = element => {
      if (!element || !element.isConnected || !element.getClientRects().length) return false;
      const rect = element.getBoundingClientRect();
      const style = root.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
    };
    const audience = () => query('.account-dropdown .career-user') ? 'applicant' : 'guest';
    const storageKey = () => `fit-recruitment:feature-tour:v1:${audience()}`;
    const wasSeen = key => {
      if (seenThisPage.has(key)) return true;
      try { return root.localStorage.getItem(key) === 'seen'; } catch (_) { return false; }
    };
    const markSeen = () => {
      const key = storageKey();
      seenThisPage.add(key);
      try { root.localStorage.setItem(key, 'seen'); } catch (_) { /* A blocked storage setting must not stop the tour. */ }
    };

    function availableSteps() {
      const candidates = [
        ['.career-nav a[href="#/dashboard"]', 'Dashboard', 'Lihat ringkasan akun, progres lamaran, dan informasi rekrutmen terbaru di halaman utama.'],
        ['.career-nav a[href="#/lowongan"]', 'Lowongan Dosen', 'Lihat lowongan yang dibuka Kaprodi dan periksa persyaratannya sebelum melamar.'],
        ['.career-nav a[href="#/applications"]', 'Lamaran Saya', 'Lanjutkan draf dan pantau pemeriksaan administrasi SDM, microteaching serta hasil dari Kaprodi, informasi tanda tangan PKS, dan pemberitahuan kode dosen.'],
        ['.career-nav a[href="#/faq"]', 'Bantuan', 'Temukan jawaban tentang akun, persyaratan dokumen, dan alur seleksi dosen.'],
        ['.career-menu', 'Menu utama', 'Buka menu ini untuk berpindah antara lowongan, bantuan, dan menu pelamar setelah masuk.'],
        ['.job-search-panel', 'Cari lowongan yang sesuai', 'Gunakan kata kunci, kategori, dan filter lanjutan untuk menemukan kebutuhan mengajar sesuai keahlian Anda.'],
        ['#job-results .vacancy-card', 'Kenali setiap lowongan', 'Periksa Program Studi, penempatan, kebutuhan dosen, dan periode pendaftaran. Pilih Lihat detail untuk membaca persyaratan lengkap.'],
        ['#job-pagination', 'Halaman lowongan', 'Gunakan nomor halaman atau tombol sebelumnya dan berikutnya untuk melihat lowongan lainnya.'],
        ['[data-action="news-open"]', 'Informasi terbaru', 'Buka pengumuman rekrutmen, jadwal penting, dan pembaruan terbaru dari portal ini.'],
        ['.account-dropdown .career-user', 'Akun dan profil', 'Buka menu akun untuk melengkapi profil, memperbarui data diri, atau keluar dari portal.'],
        ['.guest-login[href="#/login"]', 'Masuk sebagai pelamar', 'Masuk atau buat akun untuk melengkapi profil, mengirim lamaran, dan memantau proses seleksi.'],
        ['.feature-tour-trigger', 'Panduan fitur', 'Ingin melihat penjelasan ini lagi? Pilih Panduan fitur kapan saja dari halaman portal pelamar.']
      ];
      const result = candidates.map(([selector, title, description]) => ({ selector, title, description, target: query(selector) })).filter(step => visible(step.target));
      if (result.length < 5) {
        const target = query('.career-main .heading') || query('.career-main h1') || query('.career-brand');
        if (visible(target)) result.unshift({ target, title: 'Kenali portal pelamar', description: 'Portal ini membantu Anda menemukan lowongan dosen dan mengikuti proses lamaran. Mari kenali fitur yang tersedia di halaman ini.' });
      }
      return result.slice(0, 8);
    }

    function setRectangle(element, left, top, width, height) {
      element.style.left = `${left}px`;
      element.style.top = `${top}px`;
      element.style.width = `${Math.max(0, width)}px`;
      element.style.height = `${Math.max(0, height)}px`;
    }

    function position() {
      positionFrame = 0;
      if (!running || !dialog.open) return;
      const step = steps[current];
      if (!visible(step.target)) {
        steps = steps.filter(item => visible(item.target));
        if (!steps.length) { close(); return; }
        current = Math.min(current, steps.length - 1);
        renderStep();
        return;
      }
      const viewportWidth = doc.documentElement.clientWidth || root.innerWidth;
      const viewportHeight = root.innerHeight || doc.documentElement.clientHeight;
      const rect = step.target.getBoundingClientRect();
      const padding = 6;
      const left = clamp(rect.left - padding, 4, viewportWidth - 4);
      const top = clamp(rect.top - padding, 4, viewportHeight - 4);
      const right = clamp(rect.right + padding, left, viewportWidth - 4);
      const bottom = clamp(rect.bottom + padding, top, viewportHeight - 4);
      const spotlight = dialog.querySelector('.feature-tour-spotlight');
      const panels = dialog.querySelectorAll('.feature-tour-dim');
      setRectangle(spotlight, left, top, right - left, bottom - top);
      setRectangle(panels[0], 0, 0, viewportWidth, top);
      setRectangle(panels[1], 0, bottom, viewportWidth, viewportHeight - bottom);
      setRectangle(panels[2], 0, top, left, bottom - top);
      setRectangle(panels[3], right, top, viewportWidth - right, bottom - top);

      const card = dialog.querySelector('.feature-tour-card');
      const margin = 16;
      const gap = 18;
      card.style.maxWidth = `${Math.max(0, viewportWidth - margin * 2)}px`;
      const cardRect = card.getBoundingClientRect();
      const width = cardRect.width;
      const height = cardRect.height;
      const centerX = (left + right) / 2;
      const centerY = (top + bottom) / 2;
      let x, y, side;
      if (viewportWidth > 760 && right + gap + width <= viewportWidth - margin) {
        side = 'right'; x = right + gap; y = clamp(centerY - height / 2, margin, viewportHeight - height - margin);
      } else if (viewportWidth > 760 && left - gap - width >= margin) {
        side = 'left'; x = left - gap - width; y = clamp(centerY - height / 2, margin, viewportHeight - height - margin);
      } else if (bottom + gap + height <= viewportHeight - margin) {
        side = 'bottom'; x = clamp(centerX - width / 2, margin, viewportWidth - width - margin); y = bottom + gap;
      } else if (top - gap - height >= margin) {
        side = 'top'; x = clamp(centerX - width / 2, margin, viewportWidth - width - margin); y = top - gap - height;
      } else {
        // A tall target can fill a small viewport; keep the instructions usable.
        side = bottom < viewportHeight / 2 ? 'bottom' : 'top';
        x = clamp(centerX - width / 2, margin, viewportWidth - width - margin);
        y = side === 'bottom' ? viewportHeight - height - margin : margin;
        card.dataset.overlap = 'true';
      }
      if ((side === 'bottom' && y >= bottom + gap) || (side === 'top' && y + height <= top - gap) || side === 'left' || side === 'right') delete card.dataset.overlap;
      card.style.left = `${x}px`;
      card.style.top = `${Math.max(margin, y)}px`;
      card.dataset.side = side;
      const arrowOffset = side === 'left' || side === 'right' ? clamp(centerY - y, 25, height - 25) : clamp(centerX - x, 25, width - 25);
      card.style.setProperty('--feature-tour-arrow-offset', `${arrowOffset}px`);
    }

    function requestPosition() {
      if (!positionFrame && running) positionFrame = root.requestAnimationFrame(position);
    }

    function renderStep() {
      const step = steps[current];
      dialog.innerHTML = `<div class="feature-tour-dim" aria-hidden="true"></div><div class="feature-tour-dim" aria-hidden="true"></div><div class="feature-tour-dim" aria-hidden="true"></div><div class="feature-tour-dim" aria-hidden="true"></div><div class="feature-tour-spotlight" aria-hidden="true"></div><section class="feature-tour-card"><button type="button" class="feature-tour-close" data-tour-close aria-label="Tutup panduan fitur">${icon('x', 21) || '<span aria-hidden="true">×</span>'}</button><h2 id="feature-tour-title" tabindex="-1">${escape(step.title)}</h2><p id="feature-tour-description">${escape(step.description)}</p><div class="feature-tour-footer"><span class="feature-tour-progress" role="status" aria-live="polite">Langkah ${current + 1} dari ${steps.length}</span><div class="feature-tour-actions"><button type="button" data-tour-back ${current === 0 ? 'disabled' : ''}>Kembali</button><button type="button" data-tour-next>${current === steps.length - 1 ? 'Selesai' : 'Lanjut'}</button></div></div></section>`;
      if (typeof options.refreshIcons === 'function') options.refreshIcons();
      const rect = step.target.getBoundingClientRect();
      const viewportHeight = root.innerHeight || doc.documentElement.clientHeight;
      if (rect.top < 8 || rect.bottom > viewportHeight - 8) step.target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      position();
      dialog.querySelector('#feature-tour-title').focus({ preventScroll: true });
      requestPosition();
    }

    function start() {
      if (running) return true;
      if (!query('.career-shell')) return false;
      if (typeof options.closeOtherDialogs === 'function') options.closeOtherDialogs();
      steps = availableSteps();
      if (!steps.length) return false;
      previousFocus = doc.activeElement;
      previousScroll = { left: root.scrollX || 0, top: root.scrollY || 0 };
      current = 0;
      dialog.classList.add('feature-tour-dialog');
      dialog.setAttribute('aria-labelledby', 'feature-tour-title');
      dialog.setAttribute('aria-describedby', 'feature-tour-description');
      try { dialog.showModal(); } catch (_) { return false; }
      running = true;
      markSeen();
      root.addEventListener('resize', requestPosition);
      root.addEventListener('scroll', requestPosition, true);
      if (root.visualViewport) {
        root.visualViewport.addEventListener('resize', requestPosition);
        root.visualViewport.addEventListener('scroll', requestPosition);
      }
      renderStep();
      return true;
    }

    function finish(restore) {
      if (!running) return;
      running = false;
      if (positionFrame) root.cancelAnimationFrame(positionFrame);
      positionFrame = 0;
      root.removeEventListener('resize', requestPosition);
      root.removeEventListener('scroll', requestPosition, true);
      if (root.visualViewport) {
        root.visualViewport.removeEventListener('resize', requestPosition);
        root.visualViewport.removeEventListener('scroll', requestPosition);
      }
      if (dialog.open) dialog.close();
      if (restore) {
        if (previousScroll && typeof root.scrollTo === 'function') root.scrollTo({ ...previousScroll, behavior: 'instant' });
        const focusTarget = visible(previousFocus) && typeof previousFocus.focus === 'function' && previousFocus !== doc.body ? previousFocus : query('.feature-tour-trigger');
        if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus({ preventScroll: true });
      }
      previousFocus = null;
      previousScroll = null;
      steps = [];
    }

    function close() { finish(true); }

    function maybeShow(route) {
      if (running) return true;
      const routeName = String(route || '').replace(/^#?\//, '');
      if (/^(?:kaprodi|sdm|login|register)(?:\/|$)/.test(routeName) || !query('.career-shell') || wasSeen(storageKey())) return false;
      if (Array.from(doc.querySelectorAll('dialog[open]')).some(item => item !== dialog)) return false;
      return start();
    }

    dialog.addEventListener('click', event => {
      if (!running || !(event.target instanceof root.Element)) return;
      if (event.target.closest('[data-tour-close]')) close();
      else if (event.target.closest('[data-tour-back]') && current > 0) { current -= 1; renderStep(); }
      else if (event.target.closest('[data-tour-next]')) {
        if (current === steps.length - 1) close();
        else { current += 1; renderStep(); }
      }
    });
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', () => { if (running && !dialog.open) finish(true); });
    return { start, close, maybeShow, beforeRender: () => finish(false) };
  };
})(typeof window === 'undefined' ? globalThis : window);
