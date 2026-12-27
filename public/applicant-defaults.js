/* Reusable applicant data for this design preview. No passwords or selection
   records are stored here; real account authentication remains server work. */
(() => {
  'use strict';
  const fields = ['name', 'email', 'phone', 'city', 'education', 'major', 'institution', 'expertise', 'experience', 'portfolio', 'jad', 'jadDocumentChoice', 'jafungProdi', 'jafungHomebase', 'experienceStatus', 'bankName', 'accountNumber'];
  const history = rows => (Array.isArray(rows) ? rows : []).map(row => Object.fromEntries(['level', 'institution', 'program', 'graduationYear'].map(key => [key, String(row[key] || '')])));
  const documents = docs => Array.from({length: 11}, (_, index) => {
    const doc = docs?.[index];
    return doc?.file && !doc.demo ? {name: String(doc.name || doc.file.name || 'Dokumen'), file: doc.file, demo: false, ...(doc.kind ? {kind: doc.kind} : {})} : null;
  });
  function copy(profile) {
    return {...Object.fromEntries(fields.map(key => [key, String(profile?.[key] || '')])), educationHistory: history(profile?.educationHistory), docs: documents(profile?.docs)};
  }
  function merge(profile, application) {
    const result = copy(profile);
    for (const key of fields) if (key !== 'email' && application[key] !== undefined) result[key] = String(application[key] || '');
    if (Array.isArray(application.educationHistory)) result.educationHistory = history(application.educationHistory);
    result.docs = documents(application.docs);
    if (result.jadDocumentChoice === 'no') {result.docs[4] = null; result.jad = 'Belum Memiliki JAD (NJAD)'; result.jafungProdi = ''; result.jafungHomebase = '';}
    return result;
  }
  function createStore(factory) {
    if (arguments.length === 0) {try {factory = window.indexedDB;} catch {factory = null;}}
    let database;
    const key = email => String(email || '').trim().toLowerCase();
    function open() {
      if (!factory) return Promise.reject(new Error('Penyimpanan browser tidak tersedia.'));
      if (!database) database = new Promise((resolve, reject) => {
        const request = factory.open('rekrutfit-applicant-defaults', 1);
        const timer = setTimeout(() => reject(new Error('Penyimpanan browser belum dapat dibuka.')), 4000);
        request.onupgradeneeded = () => {if (!request.result.objectStoreNames.contains('profiles')) request.result.createObjectStore('profiles');};
        request.onerror = () => {clearTimeout(timer); reject(request.error);};
        request.onblocked = () => {clearTimeout(timer); reject(new Error('Penyimpanan browser sedang digunakan.'));};
        request.onsuccess = () => {
          clearTimeout(timer);
          const db = request.result;
          db.onversionchange = () => {db.close(); database = null;};
          resolve(db);
        };
      }).catch(error => {database = null; throw error;});
      return database;
    }
    async function transaction(mode, operation) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('profiles', mode);
        const request = operation(tx.objectStore('profiles'));
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = tx.onabort = () => reject(tx.error || request.error || new Error('Data belum tersimpan.'));
      });
    }
    return {
      available: !!factory,
      async load(email) {
        if (!key(email)) return null;
        const record = await transaction('readonly', store => store.get(key(email)));
        return record?.version === 1 && record.profile ? copy(record.profile) : null;
      },
      async save(email, profile) {
        if (!key(email)) throw new Error('Email pelamar belum tersedia.');
        const record = {version: 1, profile: copy(profile)};
        await transaction('readwrite', store => store.put(record, key(email)));
      },
      async remove(email) {
        if (key(email)) await transaction('readwrite', store => store.delete(key(email)));
      }
    };
  }
  window.FIT_APPLICANT_DEFAULTS = {copy, merge, createStore};
})();
