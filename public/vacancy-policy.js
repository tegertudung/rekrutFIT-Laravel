/* One applicant-facing availability rule for cards, detail pages and submission. */
(() => {
  'use strict';
  const WIB_OFFSET = 7 * 60 * 60 * 1000;
  const DAY = 24 * 60 * 60 * 1000;
  const closedStates = new Set(['closed', 'ditutup', 'tutup', 'inactive', 'expired', 'filled', 'cancelled', 'canceled', 'archived']);
  const unpublishedStates = new Set(['draft', 'draf', 'unpublished', 'pending', 'scheduled', 'belum dibuka']);
  const normalized = value => String(value ?? '').trim().toLowerCase();

  function wibDay(value) {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const [, yearText, monthText, dayText] = match;
    const year = Number(yearText), month = Number(monthText), day = Number(dayText);
    if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const utc = Date.UTC(year, month - 1, day), date = new Date(utc);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return utc - WIB_OFFSET;
  }

  function publishedInstant(value) {
    const day = wibDay(value);
    if (day !== null) return day;
    if (typeof value !== 'string') return null;
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
    if (!match || wibDay(match[1]) === null || Number(match[2]) > 23 || Number(match[3]) > 59 || Number(match[4]) > 59) return null;
    if (match[6] !== 'Z') {
      const [hour, minute] = match[6].slice(1).split(':').map(Number);
      if (hour > 23 || minute > 59) return null;
    }
    const instant = Date.parse(value);
    return Number.isFinite(instant) ? instant : null;
  }

  function status(job, now = new Date()) {
    const closed = reason => ({open: false, label: 'Closed', reason});
    const waiting = reason => ({open: false, label: 'Belum dibuka', reason});
    if (!job || typeof job !== 'object') return closed('Informasi lowongan tidak tersedia.');
    const states = [job.status, job.vacancyStatus, job.publicationStatus].map(normalized);
    if (job.closed === true || job.isClosed === true || job.isOpen === false || job.acceptingApplications === false || states.some(value => closedStates.has(value))) {
      return closed('Pendaftaran lowongan ini telah ditutup.');
    }
    const time = now && typeof now.getTime === 'function' ? now.getTime() : NaN;
    if (!Number.isFinite(time)) return closed('Waktu pemeriksaan lowongan belum valid.');
    const deadline = wibDay(job.deadline);
    if (deadline === null) return closed('Batas lamaran belum valid. Pendaftaran belum dapat dilanjutkan.');
    if (time >= deadline + DAY) return closed('Batas lamaran telah berakhir pada pukul 23.59 WIB.');
    if (states.some(value => unpublishedStates.has(value)) || job.published === false) return waiting('Lowongan ini belum dibuka untuk pendaftaran.');
    if (job.publishedAt !== undefined && job.publishedAt !== null && job.publishedAt !== '') {
      const publishedAt = publishedInstant(job.publishedAt);
      if (publishedAt === null) return closed('Tanggal pembukaan lowongan belum valid. Pendaftaran belum dapat dilanjutkan.');
      if (time < publishedAt) return waiting('Pendaftaran lowongan ini belum dimulai.');
    }
    return {open: true, label: 'Dibuka', reason: 'Pendaftaran tersedia sampai pukul 23.59 WIB pada batas lamaran.'};
  }

  // Published vacancies are public within the preview. Keep each publication in
  // its own key so independent tabs can publish without replacing a shared list.
  function createCatalog(programs) {
    const prefix = 'rekrutfit.published-vacancy.v1.';
    const programIds = new Set(programs.map(program => program.id));
    let storage;
    try { storage = window.localStorage; } catch { /* Private storage may be disabled. */ }

    function publicRecord(request) {
      if (!request || request.status !== 'published' || !programIds.has(request.programId) ||
        !/^REQ-\d{4}-[A-Z0-9-]{3,40}$/.test(request.id) ||
        !Number.isInteger(request.quota) || request.quota < 1 || request.quota > 20 ||
        wibDay(request.publishedAt) === null || wibDay(request.deadline) === null ||
        publishedInstant(request.generatedAt) === null || publishedInstant(request.createdAt) === null) return null;

      const fields = {title: 120, semester: 60, location: 120, description: 2000, requirements: 1500, minimumEducation: 60};
      const details = {};
      for (const [name, limit] of Object.entries(fields)) {
        const value = request[name];
        if (typeof value !== 'string' || !value.trim() || value.length > limit) return null;
        details[name] = value;
      }
      if (typeof request.expertise !== 'string') return null;
      const skills = request.expertise.split(',').map(value => value.trim()).filter(Boolean);
      if (!skills.length || skills.length > 6 || skills.some(value => value.length > 60)) return null;
      return {
        ...details, expertise: skills.join(', '), id: request.id, openingId: request.id.toLowerCase(), programId: request.programId,
        quota: request.quota, status: 'published', publishedAt: request.publishedAt, deadline: request.deadline,
        createdAt: request.createdAt, generatedAt: request.generatedAt, updatedAt: request.generatedAt, generatedBy: 'Kaprodi',
        teachingSchedule: window.FIT_TEACHING_SCHEDULE.slots(request),
        history: [{title: 'Lowongan dipublikasikan Kaprodi', actor: 'Kaprodi', at: request.generatedAt, note: 'Lowongan tersedia di Portal Pelamar.'}]
      };
    }

    function read(key, value) {
      if (!key?.startsWith(prefix) || !value) return null;
      try {
        const record = publicRecord(JSON.parse(value));
        return record && key === prefix + record.id ? record : null;
      } catch { return null; }
    }

    function all() {
      const records = [];
      try {
        for (let i = 0; i < (storage?.length || 0); i++) {
          const key = storage.key(i);
          if (!key?.startsWith(prefix)) continue;
          const record = read(key, storage.getItem(key));
          if (record) records.push(record);
        }
      } catch { /* Already-loaded entries still work for this session. */ }
      return records;
    }

    function save(request) {
      const record = publicRecord(request);
      if (!record) return {request: null, persistent: false};
      // Keep draft history for the author in the active session; only the public
      // publication event belongs in the catalog returned to another window.
      const original = {...record, history: request.history};
      const key = prefix + record.id;
      try {
        const existing = read(key, storage.getItem(key));
        if (existing) return {request: existing, persistent: true};
        storage.setItem(key, JSON.stringify(record));
        return {request: original, persistent: true};
      } catch { return {request: original, persistent: false}; }
    }

    function subscribe(receive) {
      if (!storage) return;
      window.addEventListener?.('storage', event => {
        if (event.storageArea && event.storageArea !== storage) return;
        const record = read(event.key, event.newValue);
        if (record) receive(record);
      });
    }

    function newId() {
      const token = window.crypto?.randomUUID?.().replaceAll('-', '') ||
        Date.now().toString(36) + Math.random().toString(36).slice(2);
      const year = new Intl.DateTimeFormat('en', {timeZone: 'Asia/Jakarta', year: 'numeric'}).format(new Date());
      return 'REQ-' + year + '-' + token.toUpperCase();
    }

    return {all, save, subscribe, newId};
  }

  window.FIT_VACANCY_POLICY = Object.freeze({status, isOpen: (job, now) => status(job, now).open, createCatalog});
})();
