/* Keep the original form mounted. Only an explicit choice may run its action. */
(() => {
  'use strict';
  const get = id => document.getElementById('submit-' + id);
  const dialog = get('confirmation'), summary = get('summary'), back = get('back'), accept = get('accept');
  const portals = {sdm: 'Portal SDM', kaprodi: 'Portal Kaprodi', pelamar: 'Portal Pelamar'};
  const administration = {
    approved: 'Lolos administrasi', revision: 'Minta perbaikan berkas', rejected: 'Tidak lolos administrasi'
  };
  const conclusions = {
    approved: 'Direkomendasikan', rejected: 'Tidak direkomendasikan',
    held: 'Cadangan', referred: 'Direkomendasikan ke prodi lain'
  };
  const timeLabel = (date, time, endTime) => {
    if (!date) return '';
    const day = new Date(date + 'T12:00:00Z').toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta'
    });
    return time ? day + ' · ' + time + (endTime ? '–' + endTime : '') + ' WIB' : day;
  };

  // Use a small, explicit set of fields. Passwords and bank details never enter this view.
  function describe({action, role, values = {}, candidate, job, details, rows = []}) {
    const v = values, outcome = v.outcome;
    const person = ['Pelamar', candidate?.name], vacancy = ['Lowongan', job?.title];
    const program = ['Program studi', job?.officialName || v.program];
    const note = ['Catatan', v.note];
    const result = ['Kesimpulan', conclusions[outcome]];
    const target = ['Prodi tujuan', outcome === 'referred' ? v.targetProgram : ''];
    const save = 'Ya, simpan', send = 'Ya, kirim', publish = 'Ya, terbitkan';
    switch (action) {
      case 'review-administration': {
        const next = {
          approved: 'Kaprodi akan menerima hasil ini untuk ditinjau.',
          revision: 'Pelamar akan menerima permintaan perbaikan berkas.',
          rejected: 'Pelamar akan menerima hasil tidak lolos administrasi.'
        };
        const checked = Object.values(v.checks || {});
        return ['Simpan hasil pemeriksaan?', 'Sudahkah Anda memeriksa kembali dokumen dan keputusan untuk pelamar ini? ' + next[outcome], save,
          [person, program, ['Checklist', checked.length ? checked.filter(item => item === 'valid').length + ' dari ' + checked.length + ' poin dicentang' : ''],
           ['Batas perbaikan', outcome === 'revision' && v.deadline ? timeLabel(v.deadline) : ''], note, ['Keputusan', administration[outcome]]]];
      }
      case 'notify-pks': {
        const pks = details?.pksAppointment;
        return ['Kirim informasi tanda tangan PKS?', 'Pastikan nama penerima, waktu, dan tempat penandatanganan sudah benar.', send,
          [person, ['Jadwal', pks && timeLabel(pks.date, pks.time)], ['Lokasi', pks?.location], ['Pesan', v.note]]];
      }
      case 'notify-activation':
        return ['Kirim kode dosen?', 'Pastikan kode dosen sesuai dengan nama penerima sebelum dikirim.', send,
          [person, ['Pesan', v.note], ['Kode dosen', details?.lecturerCode || v.lecturerCode]]];
      case 'request':
      case 'generate-vacancy':
        return ['Terbitkan lowongan?', 'Periksa kembali rincian lowongan. Setelah terbit, lowongan langsung terlihat di Portal Pelamar.', publish,
          [program, ['Mata kuliah', v.title], ['Kuota', v.quota && v.quota + ' dosen'], ['Batas lamaran', timeLabel(v.deadline)]]];
      case 'review-qualification':
        return ['Konfirmasi tinjauan administrasi?', 'Pastikan berkas pelamar dan hasil pemeriksaan SDM sudah sesuai sebelum melanjutkan.', 'Ya, konfirmasi',
          [person, vacancy, note, ['Hasil', administration[outcome]]]];
      case 'schedule':
        return ['Terbitkan jadwal microteaching?', 'Pastikan waktu dan lokasi sudah benar. Jadwal akan tampil di kalender pelamar.', publish,
          [person, ['Jadwal', timeLabel(v.date, v.time, v.endTime)], ['Lokasi', v.location]]];
      case 'resolve-schedule-request':
        return ['Pertahankan jadwal semula?', 'Pelamar akan menerima tanggapan bahwa usulan perubahan jadwal ditolak.', 'Ya, pertahankan', [person, ['Alasan', v.note]]];
      case 'complete-interview':
        return ['Catat microteaching selesai?', 'Pastikan pelamar sudah mengikuti sesi microteaching sebelum melanjutkan ke penilaian.', 'Ya, catat', [person, vacancy]];
      case 'submit-evaluation':
        return role === 'evaluator'
          ? ['Kirim penilaian ke Kaprodi?', 'Periksa kembali setiap nilai dan kesimpulan penilaian.', send, [person, result, target]]
          : ['Simpan lembar penilaian?', 'Periksa kembali nilai dan kesimpulan. Hasil belum dikirim ke SDM.', save,
              [person, ['Penilai', v.evaluatorName], result, target]];
      case 'send-result':
      case 'publish-result':
        return ['Kirim hasil seleksi ke SDM?', 'Pastikan nilai, kesimpulan, dan catatan sudah sesuai dengan pelamar yang Anda nilai.', send,
          [person, vacancy, result, target]];
      case 'submit-application':
        return ['Kirim lamaran?', 'Sudahkah Anda memeriksa kembali data diri dan semua dokumen? Lamaran akan diterima SDM dan dapat dilihat Kaprodi.', send,
          [...rows, vacancy, program]];
      case 'submit-revision':
      case 'revision-submit':
        return ['Kirim berkas perbaikan?', 'Pastikan dokumen yang dipilih sudah sesuai dengan catatan pemeriksa.', send,
          [vacancy, ['Berkas', Object.values(v.documents || {}).map(doc => doc?.name).filter(Boolean).join('\n') || v.document?.name]]];
      case 'confirm-attendance': {
        const schedule = candidate?.workflow?.schedule;
        return ['Konfirmasi kehadiran?', 'Pastikan Anda dapat mengikuti microteaching sesuai jadwal berikut.', 'Ya, konfirmasi',
          [vacancy, ['Jadwal', schedule && timeLabel(schedule.date, schedule.time, schedule.endTime)], ['Lokasi', schedule?.location]]];
      }
      case 'submit-material':
        return ['Kirim materi microteaching?', 'Pastikan Anda memilih berkas yang benar untuk sesi ini.', send, [vacancy, ['Berkas', v.document?.name]]];
      case 'request-schedule':
      case 'selection-schedule':
        return ['Kirim usulan jadwal?', 'Periksa kembali waktu yang Anda usulkan dan alasannya sebelum dikirim ke Kaprodi.', send,
          [vacancy, ['Usulan', timeLabel(...String(v.time || '').split('T'))], ['Alasan', v.reason]]];
      case 'submit-contract':
      case 'final-administration':
        return ['Kirim dokumen PKS?', 'Pastikan perjanjian yang Anda lampirkan sudah benar dan ditandatangani.', send, [vacancy, ['Berkas', v.document?.name]]];
      case 'offer-response':
        return ['Kirim tanggapan?', 'Pastikan pilihan Anda sudah sesuai dengan tawaran yang diterima.', send,
          [vacancy, ['Tanggapan', {accept: 'Terima', discuss: 'Ajukan diskusi', decline: 'Tolak'}[v.response]]]];
      case 'profile':
        return ['Simpan perubahan profil?', 'Periksa kembali data diri dan dokumen. Profil ini akan digunakan untuk mengisi lamaran berikutnya.', save, rows];
      case 'register':
        return ['Buat akun pelamar?', 'Periksa kembali nama dan alamat email yang akan digunakan untuk mendaftar.', 'Ya, buat akun', rows];
      case 'forgot':
        return ['Kirim tautan pemulihan?', 'Pastikan alamat email tujuan sudah benar.', send, rows];
      case 'password-edit':
        return ['Simpan kata sandi baru?', 'Pastikan kata sandi baru yang Anda masukkan sudah sesuai.', save, []];
      default:
        return ['Lanjutkan pengiriman?', 'Sudahkah Anda memeriksa kembali data dan dokumen yang akan dikirim?', send, rows];
    }
  }

  let pending = null;
  function finish(approved) {
    if (!pending) return;
    const current = pending;
    pending = null;
    const valid = current.hash === location.hash && current.source?.isConnected !== false;
    accept.disabled = true;
    if (dialog.open) dialog.close();
    summary.replaceChildren();
    if (current.trigger?.isConnected) current.trigger.focus({preventScroll: true});
    if (approved && valid) current.commit();
  }
  const cancel = () => finish(false);
  function ask(request, commit) {
    if (pending || dialog.open) return;
    const [title, message, label, rows] = describe(request);
    const role = request.role === 'evaluator' ? 'kaprodi' : request.role || 'pelamar';
    dialog.dataset.role = role;
    get('portal').textContent = portals[role];
    get('title').textContent = title;
    get('message').textContent = message;
    get('label').textContent = label;
    summary.replaceChildren();
    for (const [key, value] of rows) {
      if (!String(value ?? '').trim()) continue;
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = key;
      dd.textContent = String(value).trim();
      summary.append(dt, dd);
    }
    pending = {commit, hash: location.hash, source: request.source, trigger: request.trigger || document.activeElement};
    accept.disabled = false;
    dialog.showModal();
    dialog.scrollTop = 0;
    back.focus({preventScroll: true});
  }
  accept.addEventListener('click', () => finish(true));
  back.addEventListener('click', cancel);
  get('close').addEventListener('click', cancel);
  dialog.addEventListener('cancel', event => { event.preventDefault(); cancel(); });
  dialog.addEventListener('close', () => { if (!dialog.open) cancel(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) cancel(); });
  window.confirmSubmission = Object.assign(ask, {cancel});
})();
