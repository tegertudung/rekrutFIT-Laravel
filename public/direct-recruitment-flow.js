/* Shared recruitment: submissions enter SDM and Kaprodi together. SDM approves
   administration, Kaprodi reviews it, runs microteaching, and sends results to SDM. */
(() => {
  'use strict';
  const previousFactory = window.createStaffApplicantFlow;
  const previousPolicy = window.FIT_APPLICANT_POLICY;
  if (!previousFactory || !previousPolicy) return;
  const clean = value => String(value ?? '').trim();
  const validInstant = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
  const ordered = (value, after) => validInstant(value) && validInstant(after) && Date.parse(value) >= Date.parse(after);
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + 'T12:00:00Z')) && new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
  const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const atWib = (date, time) => Date.parse(date + 'T' + time + ':00+07:00');
  const isDirect = a => a?.processVersion === 3;
  const confirmed = value => value === true || value === 'on' || value === 'true' || value === '1';
  const published = a => validInstant(a.resultPublishedAt) && ['approved', 'held', 'rejected', 'referred'].includes(a.selectionOutcome);
  const passed = a => administrationApproved(a) && published(a) && a.selectionOutcome === 'approved' && a.approvals?.selection?.status === 'approved' && !['rejected', 'revision', 'waitlisted', 'offer-declined'].includes(a.stage);
  const administrationReceivedAt = a => a.administrationForwardedAt || a.submittedAt;
  const administrationForwarded = a => validInstant(administrationReceivedAt(a));
  const administrationApproved = a => !!(administrationForwarded(a) &&
    a.sdmReview?.status === 'approved' && ordered(a.sdmReview.at, administrationReceivedAt(a)) &&
    a.approvals?.documents?.status === 'approved' && ordered(a.approvals.documents.at, administrationReceivedAt(a)));
  const kaprodiReviewed = a => !!(administrationApproved(a) && a.kaprodiReview?.status === 'approved' && ordered(a.kaprodiReview.at, a.sdmReview.at) && a.approvals?.qualification?.status === 'approved' && ordered(a.approvals.qualification.at, a.sdmReview.at));
  const evaluatorRoles = Object.freeze({kaprodi: 'Kaprodi', dekan: 'Dekan', 'dosen-pengampu': 'Dosen Pengampu'});
  const validLecturerCode = value => /^[A-Za-z0-9][A-Za-z0-9._/\-]{2,49}$/.test(clean(value));
  const hasAppointmentDetails = packet => ['date', 'time', 'location'].some(key => Object.hasOwn(packet, key));
  function appointmentFrom(packet) {
    if (!packet || !validDate(packet.date) || !validTime(packet.time)) return null;
    const location = clean(packet.location);
    return location.length >= 5 && location.length <= 180 ? {date: packet.date, time: packet.time, location} : null;
  }
  function followUpDetails(c) {
    const a = c?.workflow || {};
    const pksAppointment = appointmentFrom(a.pksNotification) || appointmentFrom(a.pksAppointment);
    const lecturerCode = [a.lecturerCodeNotification?.lecturerCode, a.assignedLecturerCode, a.lecturerCode].find(validLecturerCode);
    return {pksAppointment, lecturerCode: clean(lecturerCode)};
  }
  const rubricVersion = 'fit-microteaching-2026';
  const rubricSections = [
    {label: 'A. Mengajar', criteria: [
      'Penguasaan materi', 'Penguasaan audiens', 'Sistematika (kemudahan dipahami)',
      'Kejelasan suara', 'Kejelasan tulisan', 'Penggunaan alat bantu/media ajar'
    ]},
    {label: 'B. Wawancara', criteria: [
      'Visi/misi/wawasan', 'Motivasi & minat sebagai dosen', 'Bidang peminatan/bidang keahlian/bidang ilmu',
      'Keterampilan khusus (bidang keahlian lain yang relevan)',
      'DIKJAR (pengajaran, asistensi, bimbingan TA/PA/thesis, perwalian, penguji, mentor/coach/detasering, program pengembangan pengajaran)'
    ]}
  ];
  const criteria = rubricSections.flatMap(section => section.criteria);
  const scale = ['Sangat Kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat Baik'];
  const conclusions = {approved: 'Direkomendasikan', rejected: 'Tidak direkomendasikan', referred: 'Direkomendasikan ke prodi lain'};
  const legacyWeights = [35, 30, 20, 15];
  const legacyTotal = values => Math.round(values.reduce((sum, value, index) => sum + value * legacyWeights[index], 0) / 10) / 10;
  const validMarks = values => Array.isArray(values) && values.length === criteria.length &&
    criteria.every((_, index) => Number.isInteger(values[index]) && values[index] >= 1 && values[index] <= scale.length);
  const averageText = value => Number.isFinite(value) ? value.toLocaleString('id-ID', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—';
  function scoreSummary(values) {
    const sum = values.reduce((total, value) => total + value, 0);
    return {sum, total: sum / criteria.length};
  }
  function scoreText(record) {
    if (!Number.isFinite(record?.total)) return '—';
    return record.rubricVersion === rubricVersion ? averageText(record.total) + ' / 5' :
      record.total.toLocaleString('id-ID', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' / 100';
  }
  const microRubric = Object.freeze({version: rubricVersion, sections: rubricSections, criteria, scale, conclusions, validMarks, scoreSummary, scoreText, averageText});
  function summarizeSheets(evaluations) {
    if (!evaluations.length) return {received: false, values: [], total: null, evaluations: []};
    const official = evaluations[0].rubricVersion === rubricVersion;
    const values = evaluations[0].values.map((_, i) => evaluations.reduce((sum, entry) => sum + entry.values[i], 0) / evaluations.length);
    if (official) return {received: true, rubricVersion, values, ...scoreSummary(values), evaluations};
    return {received: true, values: values.map(value => Math.round(value * 10) / 10), total: legacyTotal(values), evaluations};
  }
  function microEvaluation(a = {}) {
    if (!kaprodiReviewed(a) || a.microCompleted !== true || !validInstant(a.microCompletedAt)) return summarizeSheets([]);
    const current = [], legacy = [];
    for (const entry of Array.isArray(a.microEvaluations) ? a.microEvaluations : []) {
      if (!entry || !Object.hasOwn(evaluatorRoles, entry.role) || clean(entry.evaluatorName).length < 3 ||
          clean(entry.evaluatorName).length > 100 || !ordered(entry.at, a.microCompletedAt)) continue;
      if (entry.rubricVersion === rubricVersion) {
        if (![1, 2].includes(entry.slot) || current.some(sheet => sheet.slot === entry.slot) || !validMarks(entry.values)) continue;
        current.push({...entry, ...scoreSummary(entry.values)});
      } else if (!entry.rubricVersion && Array.isArray(entry.values) && entry.values.length === 4 &&
          legacyWeights.every((_, i) => Number.isInteger(entry.values[i]) && entry.values[i] >= 0 && entry.values[i] <= 100) &&
          !legacy.some(sheet => sheet.role === entry.role)) {
        legacy.push({...entry, total: legacyTotal(entry.values)});
      }
    }
    return summarizeSheets(current.length ? current.sort((left, right) => left.slot - right.slot) : legacy);
  }
  function validateConclusion(outcome, target, mean, job, allowHeld = false) {
    if (allowHeld && outcome === 'held') return '';
    if (!Object.hasOwn(conclusions, outcome)) return 'Pilih kesimpulan penilai.';
    if (outcome === 'approved' && mean < 3) return 'Direkomendasikan memerlukan nilai rata-rata minimal 3,00.';
    if (outcome === 'referred') {
      const program = window.FIT_DATA?.programs?.find(item => item.id === job.programId);
      const aliases = [job.programId, job.officialName, program?.name, program?.officialName, program?.shortLabel, program?.displayLabel].filter(Boolean);
      if (!target || target.length > 150 || aliases.some(name => clean(name).toLowerCase() === target.toLowerCase()))
        return 'Isi nama program studi tujuan yang berbeda dari prodi lamaran (maksimal 150 karakter).';
    }
    return '';
  }
  function prepareSheet(values, actor, entries, job, at) {
    const role = actor === 'kaprodi' ? 'kaprodi' : clean(values.evaluatorRole);
    const evaluatorName = clean(values.evaluatorName ?? (actor === 'kaprodi' ? 'Kaprodi' : ''));
    const slot = Number(values.slot ?? (actor === 'kaprodi' ? 1 : entries.length + 1));
    if (!Object.hasOwn(evaluatorRoles, role)) return {error: 'Pilih peran penilai yang valid.'};
    if (evaluatorName.length < 3 || evaluatorName.length > 100) return {error: 'Isi nama penilai 3–100 karakter.'};
    if (slot !== entries.length + 1 || slot > 2 || actor === 'evaluator' && entries.some(entry => entry.role === role))
      return {error: 'Lembar penilai ini sudah dikirim atau belum tersedia.'};
    const marks = criteria.map((_, i) => {
      const raw = values['s' + i];
      return (typeof raw === 'number' || typeof raw === 'string') && /^[1-5]$/.test(clean(raw)) ? Number(raw) : NaN;
    });
    if (!validMarks(marks)) return {error: 'Lengkapi seluruh 11 kriteria dengan nilai bulat 1–5.'};
    const summary = scoreSummary(marks), outcome = clean(values.outcome);
    const targetProgram = outcome === 'referred' ? clean(values.targetProgram) : '';
    const error = validateConclusion(outcome, targetProgram, summary.total, job);
    if (error) return {error};
    return {sheet: {id: 'micro-' + slot + '-' + at, rubricVersion, slot, role, evaluatorName, values: marks,
      ...summary, outcome, targetProgram, note: clean(values.note), at, internal: true}};
  }
  const steps = Object.freeze([
    {id: 'submitted', title: 'Kirim lamaran', detail: 'Pelamar mengirim lamaran. Data langsung tersedia bagi SDM dan Kaprodi sesuai Program Studi.'},
    {id: 'administration', title: 'Pemeriksaan administrasi SDM', detail: 'SDM memeriksa kelengkapan dan kesesuaian berkas. Kaprodi dapat melihat lamaran selama pemeriksaan berlangsung.'},
    {id: 'administration-result', title: 'Tinjauan Kaprodi & jadwal microteaching', detail: 'Kaprodi meninjau administrasi yang disetujui SDM, lalu menjadwalkan microteaching.'},
    {id: 'interview', title: 'Pelaksanaan microteaching', detail: 'Pelamar mengikuti jadwal dan Kaprodi mencatat pelaksanaan microteaching.'},
    {id: 'result', title: 'Hasil penilaian microteaching', detail: 'Kaprodi mengisi penilaian dan mengirimkan hasil microteaching kepada SDM untuk ditindaklanjuti.'},
    {id: 'contract', title: 'Informasi tanda tangan PKS', detail: 'Setelah pelamar lolos microteaching, SDM langsung menyampaikan informasi tanda tangan PKS kepada pelamar.'},
    {id: 'activation', title: 'Pemberitahuan kode dosen', detail: 'Setelah informasi tanda tangan PKS dikirim, SDM menyampaikan kode dosen kepada pelamar.'}
  ].map(Object.freeze));
  function onboarding(a = {}) {
    if (!isDirect(a)) return previousPolicy.onboarding(a);
    const pks = a.pksNotification, code = a.lecturerCodeNotification;
    const signingInfo = pks && (hasAppointmentDetails(pks)
      ? appointmentFrom(pks) && atWib(pks.date, pks.time) > Date.parse(pks.at)
      : pks.format === 'instructions' && clean(pks.note));
    const issued = !!(passed(a) && signingInfo && ordered(pks.at, a.resultPublishedAt));
    const requested = !!(issued && code && validLecturerCode(code.lecturerCode) && ordered(code.at, pks.at));
    return {issued, submitted: false, verified: false, requested, active: false, pksNotified: issued, lecturerCodeNotified: requested, activationNotified: requested};
  }
  function currentPhase(a = {}, programId) {
    if (!isDirect(a)) return previousPolicy.currentPhase(a, programId);
    if (a.stage === 'rejected' || published(a) && a.selectionOutcome === 'rejected') return 'rejected';
    if (a.stage === 'revision') return 'revision';
    if (!administrationApproved(a)) return 'administration';
    if (!kaprodiReviewed(a)) return 'review';
    if (passed(a)) return 'accepted';
    if (published(a) && ['held', 'referred'].includes(a.selectionOutcome) || a.stage === 'waitlisted') return 'held';
    if (a.microCompleted === true && validInstant(a.microCompletedAt)) return 'assessment';
    return a.schedule ? 'interview' : 'schedule';
  }
  function microteachingResultPhase(a, programId) {
    if (!isDirect(a) || a.status !== 'submitted') return '';
    const phase = currentPhase(a, programId);
    if (phase === 'rejected' && (a.rejectionStage === 'administration' || a.microCompleted !== true)) return '';
    return ['assessment', 'accepted', 'held', 'rejected'].includes(phase) ? phase : '';
  }
  function projection(a = {}, programId) {
    if (!isDirect(a)) return previousPolicy.projection(a, programId);
    if (a.stage === 'rejected' && (a.rejectionStage === 'administration' || a.administrationReview?.outcome === 'rejected')) return {
      index: 1, label: 'Tidak lolos administrasi', tone: 'neutral', terminal: true, rejected: true,
      next: a.rejectionNote || a.sdmReview?.note || a.administrationReview?.note || 'Pemeriksaan administrasi SDM selesai. Lamaran ini tidak dilanjutkan ke microteaching.'
    };
    const phase = currentPhase(a, programId), proof = onboarding(a);
    const index = phase === 'accepted' ? proof.requested ? 6 : proof.issued ? 5 : 4 : ({forwarding: 0, administration: 1, review: 2, schedule: 2, interview: 3, assessment: 4, held: 4, rejected: 4, revision: 1})[phase];
    const label = {
      forwarding: 'Menunggu pemeriksaan administrasi SDM',
      administration: 'Berkas sedang diperiksa SDM',
      review: 'Administrasi ditinjau Kaprodi setelah pemeriksaan SDM',
      schedule: 'Menunggu jadwal microteaching Kaprodi',
      interview: 'Jadwal ' + (a.schedule?.kind === 'interview' ? 'wawancara' : 'microteaching'),
      assessment: microEvaluation(a).received ? 'Menunggu hasil microteaching Kaprodi' : 'Menunggu penilaian microteaching Kaprodi', held: a.selectionOutcome === 'referred' ? 'Direkomendasikan ke prodi lain' : 'Menunggu tindak lanjut Kaprodi', rejected: 'Tidak lolos microteaching', revision: 'Berkas perlu dilengkapi',
      accepted: proof.requested ? 'Kode dosen telah dikirim' : proof.issued ? 'Informasi tanda tangan PKS telah dikirim' : 'Lolos microteaching · menunggu informasi PKS'
    }[phase];
    const pendingRequest = a.scheduleRequest && !a.scheduleRequest.status;
    const next = {
      forwarding: 'Lamaran tersedia bagi SDM dan Kaprodi. SDM memeriksa berkas administrasi.',
      administration: 'Lamaran tersedia bagi SDM dan Kaprodi. SDM memeriksa administrasi. Setelah disetujui, Kaprodi meninjau berkas sebelum menjadwalkan microteaching.',
      review: 'Administrasi telah disetujui SDM dan sedang ditinjau Kaprodi. Tunggu undangan microteaching setelah tinjauan selesai.',
      schedule: 'Administrasi dinyatakan lolos oleh SDM dan telah ditinjau Kaprodi. Tunggu tanggal, jam, dan lokasi microteaching yang ditentukan Kaprodi.',
      interview: pendingRequest ? 'Usulan perubahan sedang ditinjau Kaprodi. Undangan terakhir tetap berlaku.' : 'Lihat kalender, konfirmasikan kehadiran, dan siapkan materi sesuai arahan Kaprodi.',
      assessment: 'Microteaching telah selesai. Kaprodi mencatat penilaian dan mengirimkan hasil microteaching kepada SDM.',
      held: 'Tunggu pembaruan hasil penilaian dari Kaprodi.', rejected: a.selectionNote || 'Hasil seleksi microteaching telah diumumkan oleh Kaprodi.', revision: a.revisionNote || 'Lengkapi data sesuai catatan petugas.',
      accepted: proof.requested ? 'SDM telah mengirim kode dosen Anda. Lihat kodenya pada pemberitahuan di halaman ini.' : proof.issued ? 'Lihat informasi tanda tangan PKS dari SDM. Kode dosen akan dikirim melalui halaman ini.' : 'Anda lolos microteaching. SDM akan menyampaikan informasi tanda tangan PKS, lalu mengirim kode dosen.'
    }[phase];
    return {index, label, tone: phase === 'rejected' ? 'neutral' : ['held', 'revision'].includes(phase) ? 'gold' : 'blue', terminal: phase === 'rejected' || phase === 'accepted' && proof.lecturerCodeNotified, rejected: phase === 'rejected', next};
  }
  const policy = Object.freeze({...previousPolicy, steps, onboarding, currentPhase, microteachingResultPhase, projection, administrationForwarded, administrationApproved, kaprodiReviewed, evaluatorRoles, microEvaluation, microRubric});
  window.FIT_APPLICANT_POLICY = policy;
  window.createStaffApplicantFlow = api => {
    const previous = previousFactory(api);
    const phases = Object.freeze({...previous.phases,
      forwarding: Object.freeze(['Menunggu pemeriksaan administrasi SDM', 'blue']),
      administration: Object.freeze(['Pemeriksaan administrasi SDM', 'amber']),
      review: Object.freeze(['Tinjauan administrasi Kaprodi', 'amber']),
      schedule: Object.freeze(['Menunggu jadwal microteaching Kaprodi', 'blue']),
      assessment: Object.freeze(['Penilaian microteaching', 'amber'])
    });
    const now = () => api.now ? new Date(api.now()) : new Date();
    const jobFor = c => (api.jobs?.() || []).find(job => job.id === c?.jobId);
    const phase = c => isDirect(c?.workflow) ? currentPhase(c.workflow, jobFor(c)?.programId) : previous.phase(c);
    function info(c) {
      if (!isDirect(c?.workflow)) return previous.info(c);
      const a = c.workflow, p = phase(c), state = projection(a, jobFor(c)?.programId), proof = onboarding(a);
      let owner = {forwarding: 'SDM FIT', administration: 'SDM FIT', review: 'Kaprodi', schedule: 'Kaprodi', interview: a.scheduleRequest && !a.scheduleRequest.status ? 'Kaprodi' : !a.microConfirmed || a.schedule?.requiresMaterial !== false && !a.material ? 'Pelamar' : 'Kaprodi', assessment: 'Kaprodi', held: a.selectionOutcome === 'referred' ? 'SDM FIT' : 'Kaprodi', accepted: proof.requested ? 'Proses selesai' : 'SDM FIT', rejected: 'Proses selesai', revision: 'Pelamar'}[p];
      const resultLabel=a.microteachingResult?.status==='received'&&!proof.issued?({accepted:'Hasil lolos diterima SDM',held:a.selectionOutcome==='referred'?'Rekomendasi ke prodi lain diterima SDM':'Hasil cadangan dikirim ke SDM',rejected:'Hasil tidak lolos diterima SDM'})[p]:null;
      const staffInstructions={review:'Periksa berkas dan hasil administrasi SDM, lalu konfirmasikan tinjauan sebelum menjadwalkan microteaching.',assessment:'Lengkapi rubrik, pilih hasil, dan kirim laporan penilaian microteaching kepada SDM.',accepted:proof.requested?'Pemberitahuan kode dosen telah dikirim SDM.':proof.issued?'Informasi tanda tangan PKS sudah dikirim. SDM selanjutnya menyampaikan kode dosen.':'Pelamar dinyatakan lolos microteaching oleh Kaprodi. SDM dapat langsung menyampaikan informasi tanda tangan PKS.'}[p];
      return {phase: p, label: resultLabel||state.label, owner, instructions: staffInstructions||state.next, publicIndex: state.index};
    }
    const fileRecord = value => value?.file ? value : value && typeof value.size === 'number' ? {name: value.name, file: value, demo: false} : value;
    function validDocument(value, c) {
      const doc = fileRecord(value), name = clean(doc?.name).toLowerCase();
      if (!doc || !['.pdf', '.pptx'].some(extension => name.endsWith(extension))) return false;
      if (doc.demo === true) return !!(c.demo || c.sample);
      const file = doc.file, mime = clean(file?.type).toLowerCase();
      return !!file && Number.isFinite(file.size) && file.size > 0 && file.size <= 10 * 1024 * 1024 && (!mime || mime === 'application/pdf' || mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    }
    function validAdministrativePdf(value, c) {
      const doc = fileRecord(value);
      if (!doc || !clean(doc.name).toLowerCase().endsWith('.pdf')) return false;
      if (doc.demo === true) return !!(c.demo || c.sample || c.workflow?.sample);
      return !!doc.file && Number.isFinite(doc.file.size) && doc.file.size > 0 && doc.file.size <= 5 * 1024 * 1024 &&
        (!doc.file.type || doc.file.type === 'application/pdf');
    }
    function validRevisionDocument(value, c, index) {
      if (index !== 10) return validAdministrativePdf(value, c);
      const doc = fileRecord(value), name = clean(doc?.name).toLowerCase();
      if (!doc || !['.jpg', '.jpeg', '.png', '.webp'].some(extension => name.endsWith(extension))) return false;
      if (doc.demo === true) return !!(c.demo || c.sample || c.workflow?.sample);
      return !!doc.file && Number.isFinite(doc.file.size) && doc.file.size > 0 && doc.file.size <= 5 * 1024 * 1024 &&
        ['image/jpeg', 'image/png', 'image/webp'].includes(doc.file.type);
    }
    function sessionIssue(c, boundary = 'endTime') {
      const a = c.workflow, s = a.schedule;
      if (!s || !validDate(s.date) || !validTime(s.time) || !validTime(s.endTime) || s.endTime <= s.time) return 'Jadwal microteaching belum lengkap.';
      if (a.scheduleRequest && !a.scheduleRequest.status) return 'Tanggapi usulan perubahan jadwal terlebih dahulu.';
      if (atWib(s.date, s[boundary]) > now().getTime()) {
        if (boundary === 'endTime') return 'Penilaian dapat dikirim setelah sesi berakhir pukul ' + s.endTime + ' WIB.';
        const day = new Intl.DateTimeFormat('id-ID', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta'}).format(atWib(s.date, s.time));
        return 'Penilaian dibuka saat microteaching dimulai pada ' + day + ' pukul ' + s.time + ' WIB.';
      }
      if (!a.microConfirmed || s.requiresMaterial !== false && !validDocument(a.material, c)) return 'Pelamar perlu mengonfirmasi kehadiran dan melengkapi materi wajib.';
      return '';
    }
    function run(actor, id, operation, values = {}, validateOnly = false) {
      const c = (api.candidates?.() || []).find(item => item.id === id);
      const fail = error => ({ok: false, error});
      if (!isDirect(c?.workflow)) {
        if (actor === 'sdm' && operation !== 'review-administration') return fail('Tindakan ini bukan kewenangan SDM pada arsip alur sebelumnya.');
        if (validateOnly) return previous.validate?.(actor, id, operation, values) || {ok: true, candidate: c};
        return previous.act(actor, id, operation, values);
      }
      const sending=operation==='send-result';
      if(sending)operation='publish-result';
      if (c.workflow.status !== 'submitted') return fail('Lamaran yang sudah dikirim tidak ditemukan.');
      if (!['kaprodi', 'sdm', 'pelamar', 'evaluator'].includes(actor) || !api.canAct?.(actor, c)) return fail('Tindakan hanya tersedia bagi pengguna sesuai perannya.');
      const job = jobFor(c), a = c.workflow;
      if (!job?.programId) return fail('Lowongan dan Program Studi tujuan tidak ditemukan.');
      if (['kaprodi', 'evaluator'].includes(actor) && api.currentProgram?.() !== job.programId) return fail('Kaprodi dan penilai hanya dapat memproses pelamar Program Studinya.');
      const operations = {kaprodi: ['review-qualification', 'schedule', 'resolve-schedule-request', 'complete-interview', 'submit-evaluation', 'publish-result'], pelamar: ['submit-revision', 'confirm-attendance', 'submit-material', 'request-schedule'], sdm: ['review-administration', 'notify-pks', 'notify-activation'], evaluator: ['submit-evaluation']};
      if (!operations[actor].includes(operation)) return fail('Tindakan ini bukan kewenangan peran yang sedang digunakan.');
      const p = phase(c), note = clean(values.note), reference = clean(values.reference), at = now().toISOString();
      if (note.length > 1500) return fail('Catatan maksimal 1.500 karakter.');
      if (p === 'rejected' || p === 'accepted' && actor !== 'sdm') return fail('Hasil penilaian sudah diterbitkan; tindak lanjut notifikasi menjadi tugas SDM.');
      if (p === 'revision' && operation !== 'submit-revision') return fail('Tunggu pelamar melengkapi data sebelum melanjutkan.');
      let apply, title, eventNote = note;
      if (operation === 'review-administration') {
        if (p !== 'administration' || !administrationForwarded(a)) return fail('Pemeriksaan administrasi tersedia setelah pelamar mengirim lamaran.');
        if (!ordered(at, administrationReceivedAt(a))) return fail('Pemeriksaan administrasi dicatat setelah lamaran diterima.');
        if (!confirmed(values.confirmed)) return fail('Konfirmasikan bahwa seluruh berkas telah ditinjau.');
        const profile = a.applicant || c, documents = a.applicant?.docs || c.documents || [];
        const documentChecks = [['cv', 0], ['ijazah', 1], ['transkrip', 2], ['ktp', 5], ['suratLamaran', 8], ['toefl', 9], ['pasFoto', 10]];
        const additionalKeys = new Set(['ktp', 'suratLamaran', 'toefl', 'pasFoto']);
        const outcome = clean(values.outcome), checks = Object.fromEntries([...documentChecks, ['qualification', null]].map(([key, index]) => {
          const supplied = values[key] ?? values.checks?.[key];
          const status = supplied === undefined && additionalKeys.has(key) ? validRevisionDocument(documents[index], c, index) ? 'valid' : 'missing' : supplied;
          return [key, clean(status)];
        }));
        if (!['approved', 'revision', 'rejected'].includes(outcome) || Object.values(checks).some(value => !['valid', 'revision', 'missing'].includes(value))) return fail('Lengkapi checklist dan keputusan administrasi.');
        if (['revision', 'rejected'].includes(outcome) && note.length < 8) return fail('Tuliskan alasan minimal 8 karakter untuk perbaikan atau penolakan.');
        if (reference && (reference.length < 4 || reference.length > 120)) return fail('Referensi administrasi harus 4–120 karakter jika diisi.');
        if (outcome === 'approved') {
          if (Object.values(checks).some(value => value !== 'valid')) return fail('Semua checklist harus sesuai sebelum administrasi dinyatakan lolos.');
          if ([0, 1, 2].some(index => !validAdministrativePdf(documents[index], c))) return fail('CV, ijazah, dan transkrip PDF wajib tersedia dan dapat dibaca.');
          if (documentChecks.some(([, index]) => !validRevisionDocument(documents[index], c, index))) return fail('Lengkapi tujuh berkas wajib dengan format yang sesuai, maksimal 5 MB per berkas. KTP, surat lamaran, dan TOEFL berupa PDF; pas foto berupa JPG, PNG, atau WebP.');
          if (!window.FIT_EDUCATION.eligible(profile.education || c.education, job)) return fail(window.FIT_EDUCATION.message(job));
          const jad = profile.jad || c.jad || 'Belum Memiliki JAD (NJAD)';
          if (!policy.jadOptions.includes(policy.jadLabel(jad))) return fail('Pilihan Jabatan Akademik Dosen belum valid.');
          if ((profile.jadDocumentChoice === 'yes' || !['yes', 'no'].includes(profile.jadDocumentChoice) && policy.requiresJad(jad)) && !validAdministrativePdf(documents[4], c)) return fail('SK JAD wajib tersedia untuk jabatan akademik yang dipilih.');
        }
        if (outcome === 'revision' && values.deadline && (!validDate(clean(values.deadline)) || clean(values.deadline) < new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jakarta'}).format(now()))) return fail('Batas perbaikan harus berupa tanggal yang valid dan belum lewat.');
        eventNote = note || 'Berkas administrasi telah diperiksa SDM dan dinyatakan lolos.';
        title = {approved: 'Administrasi disetujui SDM dan diteruskan ke Kaprodi', revision: 'Perbaikan administrasi diminta SDM', rejected: 'Hasil tidak lolos administrasi diumumkan SDM'}[outcome];
        apply = () => {
          a.sdmReview = {status: outcome, checks, note: eventNote, at};
          a.administrationReview = {outcome, at, reference: reference || 'ADM-' + job.programId.toUpperCase(), note: eventNote};
          (a.approvals ||= {}).documents = {status: outcome, at, note: eventNote};
          if (outcome === 'approved') {
            a.stage = 'kaprodi'; a.publicStage = 'administration-result';
            a.administrationApprovedAt = at;
            delete a.kaprodiReview; delete a.approvals.qualification;
            a.routing = {...a.routing, version: 1, toKaprodi: {programId: job.programId, at, note: eventNote}};
            delete a.revisionDeadline;
          } else if (outcome === 'revision') {
            a.stage = 'revision'; delete a.publicStage;
            a.revisionOwner = 'sdm'; a.revisionKey = 'documents'; a.revisionNote = eventNote;
            a.revisionSubmitted = false; delete a.revisionFile; a.revisionDocuments = {};
            a.revisionDocumentIndices = documentChecks.filter(([key]) => checks[key] !== 'valid').map(([, index]) => index);
            if ((profile.jadDocumentChoice === 'yes' || !['yes', 'no'].includes(profile.jadDocumentChoice) && policy.requiresJad(profile.jad || c.jad || 'Belum Memiliki JAD (NJAD)')) && !validAdministrativePdf(documents[4], c)) a.revisionDocumentIndices.push(4);
            if (values.deadline) a.revisionDeadline = clean(values.deadline); else delete a.revisionDeadline;
          } else {
            a.stage = 'rejected'; a.publicStage = 'administration'; a.rejectionStage = 'administration'; a.rejectionNote = eventNote;
          }
        };
      } else if (operation === 'submit-revision') {
        if (p !== 'revision' || a.revisionOwner !== 'sdm' || !administrationForwarded(a)) return fail('Tidak ada perbaikan administrasi SDM yang perlu dikirim.');
        if (a.revisionDeadline && (!validDate(a.revisionDeadline) || a.revisionDeadline < new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jakarta'}).format(now()))) return fail('Batas perbaikan telah berakhir. Hubungi SDM FIT.');
        const allowedIndices = [0, 1, 2, 4, 5, 6, 8, 9, 10];
        const requestedIndices = [...new Set(a.revisionDocumentIndices || [])];
        if (requestedIndices.some(index => !allowedIndices.includes(index))) return fail('Daftar dokumen perbaikan tidak valid. Hubungi SDM FIT.');
        // Preserve legacy document slot 6, but an earlier NPWP request is no longer required.
        const indices = requestedIndices.filter(index => index !== 6);
        const onlyOptionalRevision = requestedIndices.length > 0 && indices.length === 0;
        const replacements = {}, documents = values.documents || {};
        if (indices.length) {
          for (const index of indices) {
            const document = fileRecord(documents[index]);
            if (!validRevisionDocument(document, c, index)) return fail('Lengkapi seluruh dokumen perbaikan dengan format yang sesuai, maksimal 5 MB per berkas.');
            replacements[index] = document;
          }
        } else if (!onlyOptionalRevision && !validAdministrativePdf(values.document, c)) return fail('Pilih PDF perbaikan yang valid, maksimal 5 MB.');
        if (!a.applicant && !(c.demo || c.sample || a.sample)) return fail('Data lamaran untuk menerima dokumen perbaikan tidak ditemukan.');
        title = 'Berkas perbaikan dikirim kepada SDM';
        eventNote = 'Pelamar mengirim perbaikan administrasi untuk ditinjau kembali oleh SDM FIT.';
        apply = () => {
          const profile = a.applicant || (a.applicant = {...c, workflow: undefined, docs: [...(c.documents || [])]});
          profile.docs = [...(profile.docs || [])];
          for (const index of indices) profile.docs[index] = replacements[index];
          if (!indices.length && !onlyOptionalRevision) a.revisionAttachment = fileRecord(values.document);
          a.revisionDocumentIndices = indices;
          a.sdmReview = {...a.sdmReview, status: 'pending', at: null};
          a.administrationReview = {...a.administrationReview, outcome: 'pending'};
          (a.approvals ||= {}).documents = {status: 'pending', at: null, note: ''};
          a.stage = 'sdm'; a.publicStage = 'administration'; a.revisionSubmitted = true;
          a.revisionDocuments = {}; delete a.revisionFile;
        };
      } else if (actor === 'sdm') {
        if (p !== 'accepted' || !passed(a)) return fail('Notifikasi SDM tersedia setelah hasil lolos microteaching diterbitkan Kaprodi.');
        const proof = onboarding(a);
        const details = followUpDetails(c);
        if (operation === 'notify-pks') {
          if (proof.issued) return fail('Informasi tanda tangan PKS sudah dikirim.');
          if (!ordered(at, a.resultPublishedAt)) return fail('Informasi PKS dikirim setelah hasil microteaching diterima.');
          const supplied = hasAppointmentDetails(values);
          const entered = supplied ? appointmentFrom(values) : null;
          if (supplied && !entered) return fail('Periksa tanggal, jam WIB, dan lokasi pada informasi tanda tangan PKS.');
          if (entered && details.pksAppointment && ['date', 'time', 'location'].some(key => entered[key] !== details.pksAppointment[key])) return fail('Gunakan rincian tanda tangan PKS yang sudah tercatat.');
          const appointment = details.pksAppointment || entered;
          if (appointment && atWib(appointment.date, appointment.time) <= Date.parse(at)) return fail('Waktu pada undangan tanda tangan PKS sudah lewat.');
          if (!appointment && !note) return fail('Isi informasi tanda tangan PKS yang akan disampaikan kepada pelamar.');
          title = 'Informasi tanda tangan PKS dikirim SDM';
          eventNote = appointment ? `${appointment.date} · ${appointment.time} WIB · ${appointment.location}${note ? '. ' + note : ''}` : note;
          apply = () => {
            const notice = {id: 'pks-' + at, kind: 'pks', title: 'Informasi tanda tangan PKS', ...(appointment || {format: 'instructions'}), note, at, read: false};
            a.pksNotification = notice; a.publicStage = 'contract'; (a.notifications ||= []).push(notice);
          };
        } else {
          if (!proof.issued) return fail('Kirim informasi tanda tangan PKS terlebih dahulu.');
          if (proof.requested) return fail('Pemberitahuan kode dosen sudah dikirim.');
          const entered = clean(values.lecturerCode);
          if (entered && details.lecturerCode && entered !== details.lecturerCode) return fail('Gunakan kode dosen yang sudah tercatat untuk pelamar ini.');
          const lecturerCode = details.lecturerCode || entered;
          if (!validLecturerCode(lecturerCode)) return fail('Masukkan kode dosen yang telah diterbitkan, 3–50 karakter.');
          if (!ordered(at, a.pksNotification.at)) return fail('Kode dosen dikirim setelah informasi tanda tangan PKS disampaikan.');
          title = 'Pemberitahuan kode dosen dikirim SDM';
          eventNote = note || 'Kode dosen telah tersedia pada notifikasi pelamar.';
          apply = () => {
            const notice = {id: 'lecturer-code-' + at, kind: 'lecturer-code', title: 'Kode dosen Anda', lecturerCode, note, at, read: false};
            a.lecturerCodeNotification = notice; a.lecturerCode = lecturerCode; a.publicStage = 'activation'; (a.notifications ||= []).push(notice);
          };
        }
      } else if (operation === 'review-qualification') {
        if (p !== 'review' || !administrationApproved(a) || !ordered(at,a.sdmReview.at)) return fail('Tinjauan Kaprodi tersedia setelah administrasi disetujui SDM.');
        if (!confirmed(values.confirmed) || values.outcome !== 'approved' || values.qualification !== 'valid') return fail('Konfirmasikan tinjauan administrasi dan kesesuaian kandidat sebelum melanjutkan.');
        title='Administrasi SDM telah ditinjau Kaprodi';
        eventNote='Kaprodi telah meninjau berkas yang diperiksa SDM. Pelamar dapat dijadwalkan microteaching.';
        apply=()=>{
          a.kaprodiReview={status:'approved',checks:{qualification:'valid'},note,at};
          (a.approvals ||= {}).qualification={status:'approved',at,note};
          a.stage='kaprodi';a.publicStage='administration-result';
        };
      } else if (operation === 'schedule') {
        if (!kaprodiReviewed(a) || !['schedule', 'interview'].includes(p) || a.microCompleted) return fail('Tinjau dahulu administrasi SDM, lalu jadwalkan microteaching sebelum pelaksanaan selesai dicatat.');
        const date = clean(values.date), time = clean(values.time), endTime = clean(values.endTime), location = clean(values.location), kind = clean(values.kind) || 'microteaching';
        if (!validDate(date) || !validTime(time) || !validTime(endTime) || endTime <= time || atWib(date, time) <= now().getTime()) return fail('Pilih tanggal dan waktu WIB yang valid di masa mendatang; waktu selesai harus setelah waktu mulai.');
        if (location.length < 5 || location.length > 180 || kind !== 'microteaching') return fail('Isi lokasi 5–180 karakter; alur ini menggunakan microteaching.');
        const changed = !!a.schedule && ['date', 'time', 'endTime', 'location', 'kind'].some(key => a.schedule[key] !== ({date, time, endTime, location, kind})[key]);
        if (a.schedule && !changed && a.schedule.note === note) return fail('Jadwal tersebut sudah diterbitkan.');
        title = a.schedule ? 'Jadwal microteaching diperbarui Kaprodi' : 'Jadwal microteaching diterbitkan Kaprodi';
        eventNote = `${date} · ${time}–${endTime} WIB · ${location}${note ? '. ' + note : ''}`;
        apply = () => {
          if (changed) a.previousSchedule = {...a.schedule};
          a.schedule = {date, time, endTime, location, kind, requiresMaterial: kind === 'microteaching', note, at};
          if (changed) {a.microConfirmed = false; delete a.microConfirmedAt;}
          if (changed && a.scheduleRequest && !a.scheduleRequest.status) a.scheduleRequest = {...a.scheduleRequest, status: 'approved', resolvedAt: at, decisionNote: note || 'Jadwal diperbarui Kaprodi.'};
          a.stage = 'microteaching'; a.publicStage = 'interview';
        };
      } else if (actor === 'pelamar') {
        if (p !== 'interview' || !a.schedule || a.microCompleted) return fail('Tindakan pelamar dibuka setelah jadwal diterbitkan dan sebelum sesi selesai.');
        if (operation === 'confirm-attendance') {
          if (a.microConfirmed) return fail('Kehadiran untuk jadwal ini sudah dikonfirmasi.');
          title = 'Kehadiran microteaching dikonfirmasi pelamar';
          apply = () => {a.microConfirmed = true; a.microConfirmedAt = at;};
        } else if (operation === 'submit-material') {
          if (a.schedule.requiresMaterial === false) return fail('Materi tidak diwajibkan pada undangan wawancara ini.');
          const document = fileRecord(values.document);
          if (!validDocument(document, c)) return fail('Pilih materi PDF atau PPTX yang valid, maksimal 10 MB.');
          title = 'Materi microteaching diunggah pelamar'; eventNote = document.name;
          apply = () => {a.material = document; a.materialSubmittedAt = at;};
        } else {
          if (a.scheduleRequest && !a.scheduleRequest.status) return fail('Usulan sebelumnya masih ditinjau Kaprodi.');
          const time = clean(values.time), reason = clean(values.reason), [date, start] = time.split('T');
          if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time) || !validDate(date) || !validTime(start) || atWib(date, start) <= now().getTime()) return fail('Pilih waktu usulan yang valid di masa mendatang dalam WIB.');
          if (time === a.schedule.date + 'T' + a.schedule.time) return fail('Usulkan waktu yang berbeda dari jadwal yang berlaku.');
          if (reason.length < 8 || reason.length > 1500) return fail('Tuliskan alasan perubahan 8–1.500 karakter.');
          title = 'Perubahan jadwal diajukan pelamar'; eventNote = reason;
          apply = () => {a.scheduleRequest = {stage: 'microteaching', time, reason, requestedAt: at, originalSchedule: {...a.schedule}};};
        }
      } else if (operation === 'resolve-schedule-request') {
        if (p !== 'interview' || !a.scheduleRequest || a.scheduleRequest.status) return fail('Tidak ada usulan jadwal yang menunggu tanggapan.');
        if (values.outcome !== 'declined' || note.length < 8) return fail('Tuliskan alasan minimal 8 karakter untuk mempertahankan jadwal.');
        title = 'Usulan perubahan jadwal ditanggapi Kaprodi';
        apply = () => {a.scheduleRequest = {...a.scheduleRequest, status: 'declined', resolvedAt: at, decisionNote: note};};
      } else if (operation === 'complete-interview') {
        if (p !== 'interview' || !a.schedule) return fail('Sesi microteaching belum dijadwalkan atau sudah selesai.');
        if (!confirmed(values.confirmed)) return fail('Konfirmasikan bahwa microteaching sudah dilaksanakan.');
        const issue = sessionIssue(c);
        if (issue) return fail(issue);
        title = 'Pelaksanaan microteaching dicatat Kaprodi';
        apply = () => {a.microCompleted = true; a.microCompletedAt = at; a.stage = 'assessment'; a.publicStage = 'result';};
      } else if (operation === 'submit-evaluation') {
        const finishSession = actor === 'kaprodi' && p === 'interview';
        if (finishSession) {
          const issue = sessionIssue(c);
          if (issue) return fail(issue);
        } else if (p !== 'assessment' || !a.microCompleted || !ordered(at, a.microCompletedAt) || published(a)) {
          return fail('Penilaian tersedia setelah microteaching selesai dan sebelum hasil seleksi diterbitkan.');
        }
        const existing = microEvaluation(a).evaluations.filter(entry => entry.rubricVersion === rubricVersion);
        const {sheet, error} = prepareSheet(values, actor, existing, job, at);
        if (error) return fail(error);
        title = actor === 'kaprodi' ? 'Penilaian microteaching dicatat Kaprodi' : 'Penilaian microteaching diterima Kaprodi';
        eventNote = 'Lembar penilaian telah dicatat untuk ditinjau Kaprodi.';
        apply = () => {
          if (finishSession) {a.microCompleted = true; a.microCompletedAt = at; a.stage = 'assessment'; a.publicStage = 'result';}
          (a.microEvaluations ||= []).push(sheet);
          a.evaluationReceivedAt = at;
        };
      } else if (operation === 'publish-result') {
        const finishSession = sending && p === 'interview';
        if (finishSession) {
          const issue = sessionIssue(c);
          if (issue) return fail(issue);
        } else if (!['assessment', 'held'].includes(p) || !a.microCompleted || !ordered(at, a.microCompletedAt)) {
          return fail('Hasil seleksi diterbitkan setelah pelaksanaan microteaching selesai dicatat.');
        }
        const existing = microEvaluation(a).evaluations.filter(entry => entry.rubricVersion === rubricVersion);
        const hasScores = criteria.some((_, i) => Object.hasOwn(values, 's' + i));
        const {sheet, error} = hasScores ? prepareSheet(values, actor, existing, job, at) : {};
        if (error) return fail(error);
        const assessment = summarizeSheets(sheet ? [...existing, sheet] : existing);
        if (!assessment.received) return fail('Lengkapi penilaian microteaching sebelum mengirim hasil ke SDM.');
        const outcome = clean(values.outcome), targetProgram = outcome === 'referred' ? clean(values.targetProgram) : '';
        const invalid = validateConclusion(outcome, targetProgram, assessment.total, job, !sending);
        if (invalid) return fail(invalid);
        if (reference && (reference.length < 4 || reference.length > 120)) return fail('Referensi penilaian harus 4–120 karakter jika diisi.');
        if (['held', 'rejected'].includes(outcome) && note.length < 8) return fail('Tuliskan alasan minimal 8 karakter untuk cadangan atau tidak lolos.');
        if (published(a) && (a.selectionOutcome === outcome || a.selectionOutcome === 'referred')) return fail('Hasil penilaian tersebut sudah diterbitkan.');
        title = 'Hasil penilaian microteaching dikirim ke SDM';
        const applicantNote=clean(values.applicantNote);
        if(applicantNote.length>1500)return fail('Pesan untuk pelamar maksimal 1.500 karakter.');
        eventNote = finishSession ? 'Kaprodi mencatat microteaching selesai dan mengirim hasilnya kepada SDM.' : 'Hasil microteaching telah dikirim Kaprodi dan diterima SDM untuk ditindaklanjuti.';
        apply = () => {
          if (finishSession) {a.microCompleted = true; a.microCompletedAt = at;}
          if (sheet) {(a.microEvaluations ||= []).push(sheet); a.evaluationReceivedAt = at;}
          const scores = {rubricVersion, values: [...assessment.values], sum: assessment.sum, total: assessment.total, evaluatorCount: assessment.evaluations.length};
          a.kaprodiAssessment = {...scores, outcome, targetProgram, note, at, internal: true, source: 'microEvaluations'};
          a.selectionEvaluationIds = assessment.evaluations.map(entry => entry.id);
          a.selectionOutcome = outcome; a.selectionReference = reference; a.selectionNote = applicantNote; a.resultPublishedAt = at;
          a.microteachingResult={recipient:'SDM FIT',programId:job.programId,sentBy:'Kaprodi',sentAt:at,receivedAt:at,status:'received',...scores,outcome,targetProgram,note,reference,evaluationIds:[...a.selectionEvaluationIds]};
          (a.approvals ||= {}).selection = {status: outcome, at, note: eventNote};
          a.publicStage = 'result';
          a.stage = outcome === 'approved' ? 'accepted' : ['held', 'referred'].includes(outcome) ? 'waitlisted' : 'rejected';
          if (outcome === 'rejected') {a.rejectionStage = 'interview'; a.rejectionNote = applicantNote||'Hasil microteaching belum memenuhi kebutuhan Program Studi.';}
        };
      }
      if (!apply) return fail('Tindakan alur langsung tidak dikenal.');
      // The confirmation dialog checks the same rules again at the time of submission.
      if (validateOnly) return {ok: true, candidate: c, job};
      apply();
      const actorLabel = actor === 'kaprodi' ? 'Kaprodi' : actor === 'pelamar' ? 'Pelamar' : actor === 'evaluator' ? evaluatorRoles[clean(values.evaluatorRole)] + ' · ' + clean(values.evaluatorName) : 'SDM FIT';
      if (api.historyEvent) api.historyEvent(a, title, actorLabel, eventNote, at);
      else (a.history ||= []).push({title, actor: actorLabel, note: eventNote, at});
      return {ok: true, title, candidate: c};
    }
    const validate = (actor, id, operation, values) => run(actor, id, operation, values, true);
    // The first confirmation release used a fifth argument for the same dry run.
    const act = (actor, id, operation, values, options) => run(actor, id, operation, values, options?.validateOnly === true);
    return {...previous, isCurrent: c => isDirect(c?.workflow) || previous.isCurrent(c), phase, info, act, validate, phases, followUpDetails, sessionIssue};
  };
  window.FIT_DIRECT_RECRUITMENT = true;
})();
