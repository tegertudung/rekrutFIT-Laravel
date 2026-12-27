/* JAD attachments follow the portal's existing, in-memory preview lifecycle. */
(() => {
  'use strict';
  window.createJadDocuments = api => {
    const index = 4;
    const esc = api.esc;
    const dialog = document.getElementById('jad-document-dialog');
    let previewUrl = null;
    const pending = new Map();
    const application = p => api.application(p);
    const data = p => application(p)?.applicant || api.draft(p);
    const file = p => data(p).docs?.[index] || null;
    const submitted = p => application(p)?.status === 'submitted';
    function canEdit(p) {
      if (!p || !api.hasApplicantAccess() && !api.canRegister?.(p)) return false;
      const a = application(p);
      if (!submitted(p)) return true;
      if (['accepted', 'rejected', 'offer-declined', 'waitlisted'].includes(api.stageOf(a))) return false;
      return !file(p) || !api.approved(a, 'documents') || api.stageOf(a) === 'revision';
    }
    function close() {
      if (dialog?.open) dialog.close();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    dialog?.addEventListener('close', close);
    dialog?.addEventListener('cancel', close);
    function view(p) {
      const selected = p && file(p);
      if (!api.hasApplicantAccess() && !api.canRegister?.(p) || !selected?.file || !dialog) return;
      close();
      previewUrl = URL.createObjectURL(selected.file);
      dialog.innerHTML = `<div class="between"><h2 id="jad-document-title">Berkas JAD</h2><button type="button" class="icon-btn" data-action="close-jad" aria-label="Tutup berkas JAD">${api.icon('x', 20)}</button></div><p class="jad-preview-name">${esc(selected.name)}</p><iframe class="k-pdf-preview" src="${esc(previewUrl)}" title="Pratinjau PDF Jabatan Akademik Dosen"></iframe><a class="btn secondary" href="${esc(previewUrl)}" download="${esc(selected.name)}">${api.icon('download', 16)}Unduh PDF</a>`;
      dialog.showModal();
      api.refreshIcons();
    }
    const selection = p => ['yes','no'].includes(data(p).jadDocumentChoice) ? data(p).jadDocumentChoice : submitted(p) && file(p) ? 'yes' : '';
    const validFile = selected => !!selected?.file && !selected.demo && /\.pdf$/i.test(selected.name || '') && selected.file.size > 0 && selected.file.size <= 5 * 1024 * 1024 && (!selected.file.type || selected.file.type === 'application/pdf');
    function validate(p) {
      const choice = selection(p);
      if (!choice) return 'Pilih Ya atau Tidak pada pertanyaan jabatan fungsional.';
      if (choice === 'yes' && !String(data(p).jafungProdi || '').trim()) return 'Lengkapi Program Studi untuk jabatan fungsional Anda.';
      if (choice === 'yes' && !String(data(p).jafungHomebase || '').trim()) return 'Lengkapi Homebase untuk jabatan fungsional Anda.';
      if (choice === 'yes' && (!String(data(p).jad || '').trim() || /^belum memiliki jad/i.test(data(p).jad))) return 'Pilih jabatan fungsional Anda.';
      if (choice === 'yes' && !validFile(file(p))) return 'Anda memilih Ya. Unggah berkas JAD berupa PDF maksimal 5 MB sebelum mengirim lamaran.';
      return '';
    }
    function setChoice(p, value) {
      if (!canEdit(p) || !['yes','no'].includes(value)) return false;
      const owner = data(p), previous = selection(p);
      if (previous === value && !(value === 'no' && file(p))) return true;
      pending.delete(p.id);
      close();
      owner.jadDocumentChoice = value;
      if (value === 'no') { owner.docs ||= []; owner.docs[index] = null; owner.jad = 'Belum Memiliki JAD (NJAD)'; owner.jafungProdi = ''; owner.jafungHomebase = ''; }
      if (submitted(p)) api.historyEvent(application(p), 'Pilihan berkas JAD diperbarui', 'Pelamar', value === 'yes' ? 'Pelamar memiliki berkas JAD dan akan melampirkannya.' : 'Pelamar menyatakan tidak memiliki berkas JAD.');
      const scroll = window.scrollY;
      api.render();
      window.scrollTo(0, scroll);
      return true;
    }
    function card(p, {compact = false, readonly = false} = {}) {
      const selected = file(p), editable = canEdit(p) && !readonly, sent = submitted(p), choice = selection(p);
      const attrs = `data-program="${esc(p.id)}"`;
      const choiceBadge = choice === 'yes' ? 'Ya · Memiliki jafung' : choice === 'no' ? 'Tidak memiliki jafung' : 'Pilih Ya / Tidak';
      const choices = editable ? `<fieldset class="jad-choice-fieldset"><legend>Apakah Anda memiliki jabatan fungsional (jafung)?</legend><div class="jad-choices">${[['yes','Ya','Saya memiliki jabatan fungsional','check'],['no','Tidak','Belum memiliki jabatan fungsional','minus']].map(([value,label,caption,symbol])=>`<button type="button" class="jad-choice" data-action="jad-choice" ${attrs} data-choice="${value}" aria-pressed="${choice===value}"><span class="jad-choice-light" aria-hidden="true"></span><span class="jad-choice-copy"><strong>${label}</strong><small>${caption}</small></span><span class="jad-choice-check" aria-hidden="true">${api.icon(symbol,16)}</span></button>`).join('')}</div></fieldset>` : '';
      const upload = choice === 'yes' ? `<div class="jad-upload-panel"><div class="jad-file ${selected ? 'has-file' : ''}"><span>${api.icon(selected ? 'file-check-2' : 'upload', 22)}</span><div><strong>${selected ? esc(selected.name) : 'Unggah SK JAD Anda'}</strong><small>${selected ? 'PDF · ' + (selected.file ? Math.max(1, Math.ceil(selected.file.size / 1024)).toLocaleString('id-ID') + ' KB' : 'berkas contoh') : 'PDF · Maksimal 5 MB · Wajib jika memilih Ya'}</small></div>${selected ? '<span class="jad-file-status">Tersedia</span>' : ''}</div><div class="row wrap jad-actions">${editable ? `<label class="btn ${selected ? 'secondary' : 'primary'} upload-label">${api.icon('upload', 16)}${selected ? 'Ganti SK JAD' : 'Unggah SK JAD'}<input type="file" data-jad-file ${attrs} accept=".pdf,application/pdf" aria-label="${selected ? 'Ganti' : 'Unggah'} berkas JAD"></label>` : ''}${selected?.file ? api.action(api.icon('eye', 16) + 'Lihat PDF', 'view-jad', 'secondary', attrs) : ''}${selected && editable ? api.action(api.icon('trash-2', 16) + 'Hapus', 'remove-jad', 'text-button', attrs + ' aria-label="Hapus berkas JAD"') : ''}</div></div>` : '';
      return `<section class="${compact ? '' : 'card '}jad-card" data-jad-choice="${choice || 'unset'}" aria-labelledby="jad-heading-${esc(p.id)}"><div class="jad-heading"><span class="jad-symbol">${api.icon('file-badge', 22)}</span><div><h2 id="jad-heading-${esc(p.id)}">Jabatan fungsional</h2><p>Jafung / Jabatan Akademik Dosen</p></div><span class="jad-choice-status"><span class="jad-status-light" aria-hidden="true"></span>${choiceBadge}</span></div>${choices}${choice === 'yes' ? api.jafungFields?.(data(p), editable) || '' : ''}${upload}<p class="jad-access">${api.icon('users-round', 16)}<span>${sent ? 'SDM mengecek kelengkapan berkas. Prodi memeriksa administrasi dan menetapkan hasil seleksi.' : 'SDM mengecek kelengkapan dokumen, lalu Prodi meninjau administrasi dan kualifikasi Anda.'}</span></p>${!editable ? '<p class="jad-locked">' + (['accepted', 'rejected', 'offer-declined', 'waitlisted'].includes(api.stageOf(application(p))) ? 'Pilihan dan berkas telah dicatat untuk lamaran ini.' : 'Berkas telah masuk tinjauan. Penggantian dapat dilakukan saat SDM atau Prodi meminta perbaikan.') + '</p>' : ''}<p class="jad-session-note">Pratinjau: simpan perubahan profil atau lanjutkan ke Tinjau lamaran untuk memakai pilihan dan berkas ini pada lamaran berikutnya di browser yang sama.</p><p class="jad-error" data-jad-error role="alert" aria-live="polite"></p></section>`;
    }
    function error(message, input) {
      const node = input?.closest?.('.jad-card')?.querySelector('[data-jad-error]');
      if (node) node.textContent = message;
      api.toast(message);
    }
    async function choose(p, selected, input) {
      if (!selected || !canEdit(p) || selection(p) !== 'yes') return false;
      const request = Symbol();
      pending.set(p.id, request);
      const reject = message => {
        if (pending.get(p.id) !== request) return false;
        pending.delete(p.id);
        if (input) input.value = '';
        error(message, input);
        return false;
      };
      if (!/\.pdf$/i.test(selected.name) || selected.type && selected.type !== 'application/pdf') return reject('Berkas JAD harus berupa PDF.');
      if (!selected.size || selected.size > 5 * 1024 * 1024) return reject('Ukuran PDF JAD harus antara 1 byte dan 5 MB.');
      let signature;
      try { signature = await selected.slice(0, 5).text(); }
      catch { return reject('Berkas JAD tidak dapat dibaca. Silakan pilih ulang.'); }
      if (pending.get(p.id) !== request || !canEdit(p) || selection(p) !== 'yes') return false;
      if (signature !== '%PDF-') return reject('Isi berkas JAD tidak valid. Pilih dokumen PDF asli.');
      pending.delete(p.id);
      const replaced = !!file(p), owner = data(p);
      owner.docs ||= [];
      owner.docs[index] = {name: selected.name, file: selected, demo: false, kind: 'JAD', uploadedAt: new Date().toISOString()};
      if (submitted(p)) api.historyEvent(application(p), replaced ? 'Berkas JAD diganti' : 'Berkas JAD ditambahkan', 'Pelamar', 'Lampiran JAD tersedia untuk SDM dan Kaprodi pada lamaran ini.');
      const scroll = window.scrollY;
      api.render();
      window.scrollTo(0, scroll);
      api.toast('Berkas JAD ditambahkan untuk sesi pratinjau.');
      return true;
    }
    function remove(p) {
      if (!canEdit(p) || !file(p)) return false;
      pending.delete(p.id);
      close();
      data(p).docs[index] = null;
      if (submitted(p)) api.historyEvent(application(p), 'Berkas JAD dihapus', 'Pelamar', 'Lampiran JAD dihapus. Pilihan Ya tetap memerlukan unggahan pengganti sebelum pengiriman.');
      const scroll = window.scrollY;
      api.render();
      window.scrollTo(0, scroll);
      api.toast('Berkas JAD dihapus dari sesi pratinjau.');
      return true;
    }
    return {card, choose, remove, view, close, selection, setChoice, validate};
  };
})();
