/* Shared, session-only flow: SDM administration followed by Kaprodi selection. */
(() => {
  'use strict';
  window.createStaffApplicantFlow = api => {
    const education = window.FIT_EDUCATION;
    const applicantPolicy = window.FIT_APPLICANT_POLICY;
    const phases = Object.freeze({
      administration: ['Pemeriksaan administrasi SDM', 'amber'],
      review: ['Tinjauan Kaprodi', 'blue'],
      schedule: ['Lolos tinjauan Kaprodi · perlu jadwal', 'blue'],
      interview: ['Wawancara / microteaching', 'blue'],
      assessment: ['Hasil seleksi belum diumumkan', 'amber'],
      held: ['Menunggu keputusan lanjutan Kaprodi', 'amber'],
      accepted: ['Lolos seleksi dosen LB', 'green'],
      rejected: ['Tidak lolos seleksi', 'red'],
      revision: ['Berkas perlu dilengkapi', 'amber']
    });
    Object.values(phases).forEach(Object.freeze);
    const clean = value => String(value ?? '').trim();
    const now = () => api.now ? new Date(api.now()) : new Date();
    const isCurrent = c => c?.workflow?.processVersion === 2;
    const approved = (a, key) => a.approvals?.[key]?.status === 'approved';
    const jobFor = c => (api.jobs?.() || []).find(job => job.id === c?.jobId);
    const profileFor = c => c.workflow.applicant || c;
    const docsFor = c => c.workflow.applicant?.docs || c.documents || [];
    const confirmed = value => value === true || value === 'on' || value === 'true' || value === '1';
    const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + 'T12:00:00Z')) && new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
    const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    const atWib = (date, time) => Date.parse(date + 'T' + time + ':00+07:00');
    const validInstant = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
    const hasResult = a => validInstant(a.resultPublishedAt) && ['approved', 'held', 'rejected'].includes(a.selectionOutcome);
    const forwarded = (a, job) => a.routing?.version === 1 && !!job?.programId && a.routing.toKaprodi?.programId === job.programId && validInstant(a.routing.toKaprodi.at);
    const sdmApproved = (a, job) => approved(a, 'documents') && a.sdmReview?.status === 'approved' && validInstant(a.sdmReview.at) && forwarded(a, job);
    const qualificationApproved = a => approved(a, 'qualification') && a.kaprodiReview?.status === 'approved' && validInstant(a.kaprodiReview.at) && a.routing?.qualification?.outcome === 'approved' && a.routing.qualification.status === 'received';
    const fileRecord = value => value?.file ? value : value && typeof value.size === 'number' ? {name: value.name, file: value, demo: false} : value;
    function validDocument(value, c, maxMb = 5, extensions = ['pdf']) {
      const doc = fileRecord(value);
      if (!doc || !extensions.some(extension => clean(doc.name).toLowerCase().endsWith('.' + extension))) return false;
      if (doc.demo === true) return !!(c.demo || c.sample);
      const file = doc.file;
      if (!file || typeof file.size !== 'number' || !Number.isFinite(file.size) || file.size <= 0 || file.size > maxMb * 1024 * 1024) return false;
      const mime = clean(file.type).toLowerCase();
      return !mime || mime === 'application/pdf' || extensions.includes('pptx') && mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    }
    function resetSelection(a) {
      // Reopened administration/qualification must run selection again. Keep
      // the applicant's uploaded files and the SDM verification snapshot.
      for (const key of ['schedule', 'previousSchedule', 'scheduleRequest', 'microConfirmedAt', 'materialSubmittedAt', 'microCompletedAt', 'kaprodiAssessment', 'assessorRatings', 'assessorNames', 'assessorRoles', 'assessorTotals', 'assessorNote', 'selectionOutcome', 'selectionReference', 'selectionNote', 'resultPublishedAt', 'facultyDecision', 'recommendationOutcome', 'rejectionStage', 'rejectionNote', 'contractTemplate', 'contractIssuedAt', 'contract', 'contractSubmittedAt', 'adminSubmitted', 'adminVerified', 'contractVerifiedAt', 'contractReference', 'activationStatus', 'activationRequestedAt', 'activationRequest', 'activationReference', 'ssoAccount', 'lecturerCode', 'activatedAt']) delete a[key];
      a.microCompleted = false; a.microConfirmed = false;
      a.approvals ||= {};
      for (const key of ['reviewer-1', 'reviewer-2', 'recommendation', 'selection']) a.approvals[key] = {status: 'pending', at: null, note: ''};
      if (a.routing) a.routing.recommendation = null;
    }
    function phase(c) {
      if (!isCurrent(c)) return null;
      return applicantPolicy.currentPhase(c.workflow,jobFor(c)?.programId);
    }
    function info(c) {
      const p = phase(c);
      if (!p) return {phase: null, label: 'Alur sebelumnya', owner: 'SDM FIT', instructions: 'Rekaman alur sebelumnya dapat ditinjau sebagai arsip.', publicIndex: 0};
      const a = c.workflow, materialRequired = a.schedule?.requiresMaterial !== false;
      const needsApplicant = !a.microConfirmed || materialRequired && !a.material;
      const owners = {
        administration: 'SDM FIT', review: 'Kaprodi', schedule: 'Kaprodi',
        interview: a.scheduleRequest && !a.scheduleRequest.status ? 'Kaprodi' : needsApplicant ? 'Pelamar' : 'Kaprodi',
        assessment: 'Kaprodi', held: 'Kaprodi', accepted: 'Proses selesai', rejected: 'Proses selesai', revision: 'Pelamar'
      };
      const instructions = {
        administration: 'SDM memeriksa CV, ijazah, transkrip, dan kelengkapan administrasi; berkas yang disetujui diteruskan ke Kaprodi sesuai Prodi lowongan.',
        review: 'Kaprodi meninjau kesesuaian pendidikan dan bidang pelamar setelah berkas disetujui serta diteruskan SDM.',
        schedule: 'Kaprodi menerbitkan jadwal wawancara atau microteaching untuk pelamar yang lolos tinjauan.',
        interview: a.scheduleRequest && !a.scheduleRequest.status ? 'Kaprodi menindaklanjuti usulan perubahan jadwal pelamar.' : needsApplicant ? 'Menunggu konfirmasi hadir' + (materialRequired ? ' dan materi microteaching pelamar.' : ' dari pelamar.') : 'Kaprodi mencatat pelaksanaan setelah sesi seleksi berakhir.',
        assessment: 'Kaprodi menilai pelaksanaan dan mengumumkan hasil seleksi. Nilai internal tidak ditampilkan kepada pelamar.',
        held: 'Kaprodi menindaklanjuti status cadangan dan mengumumkan keputusan berikutnya.',
        accepted: 'Kaprodi telah mengumumkan hasil lolos seleksi kepada pelamar.',
        rejected: a.rejectionNote || a.selectionNote || 'Hasil tidak lolos telah diumumkan kepada pelamar.',
        revision: a.revisionNote || 'Tunggu pelamar mengirim perbaikan sesuai catatan petugas.'
      };
      const publicState=applicantPolicy.projection(a,jobFor(c)?.programId);
      if(p==='accepted'){
        const o=applicantPolicy.onboarding(a);
        owners.accepted=o.active?'Proses selesai':o.issued&&!o.submitted?'Pelamar':'SDM FIT';
        instructions.accepted=publicState.next;
      }
      return {phase: p, label: publicState.label, owner: owners[p], instructions: instructions[p], publicIndex: publicState.index};
    }
    function run(actor, id, operation, values = {}, validateOnly = false) {
      const fail = error => ({ok: false, error});
      const c = (api.candidates?.() || []).find(item => item.id === id);
      if (!c || !isCurrent(c) || c.workflow.status !== 'submitted') return fail('Lamaran pada alur baru tidak ditemukan.');
      if (!['kaprodi', 'sdm', 'pelamar'].includes(actor) || !api.canAct?.(actor, c)) return fail('Tindakan hanya tersedia bagi pengguna sesuai perannya.');
      const job = jobFor(c), a = c.workflow;
      if (!job?.programId) return fail('Lowongan dan Program Studi tujuan tidak ditemukan.');
      const kaprodiActions = ['review-qualification', 'schedule', 'resolve-schedule-request', 'complete-interview', 'publish-result'];
      const applicantActions = ['confirm-attendance', 'submit-material', 'request-schedule', 'submit-contract'];
      const sdmActions = ['review-administration', 'issue-contract', 'verify-contract', 'update-activation'];
      const onboardingActions = ['issue-contract', 'submit-contract', 'verify-contract', 'update-activation'];
      if (!(actor === 'kaprodi' ? kaprodiActions : actor === 'pelamar' ? applicantActions : sdmActions).includes(operation)) return fail('Tindakan ini bukan kewenangan peran yang sedang digunakan.');
      if (actor === 'kaprodi') {
        if (api.currentProgram?.() !== job.programId) return fail('Kaprodi hanya dapat memproses lamaran Program Studinya.');
        if (!sdmApproved(a, job)) return fail('Kaprodi menunggu persetujuan administrasi dan penerusan lamaran oleh SDM.');
      }
      const p = phase(c), note = clean(values.note), reference = clean(values.reference), at = now().toISOString();
      if (note.length > 1500) return fail('Catatan maksimal 1.500 karakter.');
      if(p==='rejected'||p==='accepted'&&(!onboardingActions.includes(operation)||applicantPolicy.onboarding(a).active))return fail('Keputusan seleksi telah diterbitkan; hanya tindak lanjut PKS dan aktivasi yang masih tersedia sebelum proses selesai.');
      if(onboardingActions.includes(operation)&& (p!=='accepted'||!hasResult(a)||a.selectionOutcome!=='approved'||!approved(a,'selection')||!sdmApproved(a,job)||!qualificationApproved(a)))return fail('PKS dan aktivasi hanya tersedia setelah Kaprodi menerbitkan hasil lolos seleksi yang sah.');
      if (p === 'revision') return fail('Tunggu pelamar mengirim perbaikan sebelum melanjutkan proses.');
      const hasReference = () => reference.length >= 4 && reference.length <= 120;
      const negativeNote = () => note.length >= 8;
      const record = (key, status, message) => {a.approvals ||= {}; a.approvals[key] = {status, at, note: message};};
      let apply, title, eventNote = note;
      if(operation==='issue-contract'){
        if(actor!=='sdm'||a.adminSubmitted)return fail('PKS hanya disiapkan SDM sebelum berkas ditandatangani dikirim pelamar.');
        const document=fileRecord(values.document);
        if(!validDocument(document,c))return fail('Pilih dokumen PKS PDF yang valid, maksimal 5 MB.');
        if(Date.parse(at)<Date.parse(a.resultPublishedAt))return fail('PKS disiapkan setelah hasil seleksi diterbitkan.');
        title='PKS diterbitkan SDM FIT';eventNote=document.name;
        apply=()=>{
          if(c.demo||c.sample)a.sample=true;
          for(const key of ['contract','contractSubmittedAt','contractVerifiedAt','contractReference','activationStatus','activationRequestedAt','activationRequest','activationReference','ssoAccount','lecturerCode','activatedAt'])delete a[key];
          a.adminSubmitted=false;a.adminVerified=false;a.contractTemplate={...document,issuedAt:at};a.contractIssuedAt=at;a.publicStage='contract';
        };
      }else if(operation==='submit-contract'){
        const o=applicantPolicy.onboarding(a),document=fileRecord(values.document);
        if(actor!=='pelamar'||!o.issued||a.adminSubmitted)return fail('Unggah PKS setelah dokumen diterbitkan SDM dan sebelum berkas dikirim untuk verifikasi.');
        if(!confirmed(values.confirmed))return fail('Konfirmasikan bahwa PKS telah ditandatangani dan diperiksa.');
        if(!validDocument(document,c))return fail('Pilih PKS yang ditandatangani dalam PDF, maksimal 5 MB.');
        if(Date.parse(at)<Date.parse(a.contractIssuedAt||a.contractTemplate.issuedAt))return fail('PKS ditandatangani setelah dokumen diterbitkan SDM.');
        title='PKS ditandatangani dikirim pelamar';eventNote=document.name;
        apply=()=>{a.contract=document;a.adminSubmitted=true;a.contractSubmittedAt=at;a.adminVerified=false;a.publicStage='contract';for(const key of ['contractVerifiedAt','contractReference','activationStatus','activationRequestedAt','activationRequest','activationReference','ssoAccount','lecturerCode','activatedAt'])delete a[key];};
      }else if(operation==='verify-contract'){
        const o=applicantPolicy.onboarding(a);
        if(actor!=='sdm'||!o.submitted||o.verified)return fail('Verifikasi SDM menunggu PKS yang ditandatangani dan dikirim pelamar.');
        if(!confirmed(values.confirmed))return fail('Konfirmasikan pemeriksaan PKS yang telah ditandatangani.');
        if(reference&&!hasReference())return fail('Referensi verifikasi harus 4–120 karakter jika diisi.');
        if(Date.parse(at)<Date.parse(a.contractSubmittedAt))return fail('Verifikasi dilakukan setelah PKS dikirim pelamar.');
        title='PKS diverifikasi SDM FIT';eventNote=(reference?'Referensi '+reference+'. ':'')+(note||'PKS ditandatangani telah diperiksa dan sesuai.');
        apply=()=>{a.adminVerified=true;a.contractVerifiedAt=at;a.contractReference=reference;a.publicStage='contract';};
      }else if(operation==='update-activation'){
        const o=applicantPolicy.onboarding(a),status=clean(values.status),account=clean(values.ssoAccount),code=clean(values.lecturerCode);
        if(actor!=='sdm'||!o.verified||!['requested','active'].includes(status))return fail('Pengajuan akun diproses SDM setelah PKS terverifikasi.');
        if(reference&&!hasReference())return fail('Referensi pengajuan harus 4–120 karakter jika diisi.');
        if(status==='requested'&&o.requested)return fail('Pengajuan SSO dan kode dosen sudah dicatat.');
        if(status==='active'&&(!o.requested||a.activationStatus!=='requested'))return fail('Catat pengajuan SSO dan kode dosen sebelum mengonfirmasi aktivasi.');
        if(status==='active'&&(!account||account.length>160||!code||code.length>60))return fail('Isi akun SSO dan kode dosen yang telah aktif.');
        if(Date.parse(at)<Date.parse(status==='active'?a.activationRequestedAt:a.contractVerifiedAt))return fail('Urutan pengajuan dan aktivasi harus mengikuti verifikasi PKS.');
        title=status==='active'?'SSO dan kode dosen diaktifkan SDM FIT':'Pengajuan SSO dan kode dosen dicatat SDM FIT';
        eventNote=(reference?'Referensi '+reference+'. ':'')+(note||(status==='active'?'SDM mengonfirmasi akun SSO dan kode dosen sudah aktif.':'SDM memproses pengajuan melalui kanal resmi.'));
        apply=()=>{
          a.activationStatus=status;a.activationReference=reference;a.publicStage='activation';
          if(status==='requested'){a.activationRequestedAt=at;a.activationRequest={reference,at,note};delete a.ssoAccount;delete a.lecturerCode;delete a.activatedAt;}
          else{a.ssoAccount=account;a.lecturerCode=code;a.activatedAt=at;}
        };
      }else if (actor === 'pelamar') {
        if(p!=='interview'||!a.schedule||a.microCompleted)return fail('Tindakan pelamar dibuka setelah Kaprodi menerbitkan jadwal dan sebelum sesi selesai dicatat.');
        if(operation==='confirm-attendance'){
          if(a.microConfirmed)return fail('Kehadiran untuk jadwal ini sudah dikonfirmasi.');
          title='Kehadiran seleksi dikonfirmasi pelamar';
          eventNote=`${a.schedule.date} · ${a.schedule.time}–${a.schedule.endTime} WIB. Jadwal mengikuti undangan Kaprodi.`;
          apply=()=>{a.microConfirmed=true;a.microConfirmedAt=at;};
        }else if(operation==='submit-material'){
          if(a.schedule.requiresMaterial===false)return fail('Undangan wawancara ini tidak mewajibkan materi microteaching.');
          const document=fileRecord(values.document);
          if(!validDocument(document,c,10,['pdf','pptx']))return fail('Pilih materi PDF atau PPTX yang valid, maksimal 10 MB.');
          title='Materi microteaching diunggah pelamar';eventNote=document.name;
          apply=()=>{a.material=document;a.materialSubmittedAt=at;};
        }else{
          if(a.scheduleRequest&&!a.scheduleRequest.status)return fail('Usulan sebelumnya masih ditinjau Kaprodi. Jadwal terakhir tetap berlaku.');
          const time=clean(values.time),reason=clean(values.reason),[date,start]=time.split('T');
          if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)||!validDate(date)||!validTime(start)||atWib(date,start)<=now().getTime())return fail('Pilih tanggal dan waktu usulan yang valid di masa mendatang dalam WIB.');
          if(time===a.schedule.date+'T'+a.schedule.time)return fail('Usulkan waktu yang berbeda dari undangan yang berlaku.');
          if(reason.length<8||reason.length>1500)return fail('Tuliskan alasan perubahan 8–1.500 karakter.');
          title='Perubahan jadwal seleksi diajukan pelamar';eventNote=`Usulan: ${date} · ${start} WIB. ${reason}`;
          apply=()=>{a.scheduleRequest={stage:'microteaching',time,reason,requestedAt:at,originalSchedule:{...a.schedule}};};
        }
      } else if (operation === 'review-administration') {
        if (p !== 'administration') return fail('Pemeriksaan administrasi telah selesai atau belum tersedia.');
        if (!confirmed(values.confirmed)) return fail('Konfirmasikan bahwa seluruh berkas telah ditinjau.');
        const checks = Object.fromEntries(['cv', 'ijazah', 'transkrip', 'qualification'].map(key => [key, values[key]]));
        if (!['approved', 'revision', 'rejected'].includes(values.outcome) || Object.values(checks).some(value => !['valid', 'revision', 'missing'].includes(value))) return fail('Lengkapi checklist dan keputusan administrasi.');
        if (values.outcome !== 'approved' && !negativeNote()) return fail('Tuliskan alasan minimal 8 karakter untuk perbaikan atau penolakan.');
        if (values.outcome === 'approved') {
          if (Object.values(checks).some(value => value !== 'valid')) return fail('Semua checklist harus sesuai sebelum administrasi dinyatakan lolos.');
          const docs = docsFor(c), profile = profileFor(c);
          if ([0, 1, 2].some(index => !validDocument(docs[index], c))) return fail('CV, ijazah, dan transkrip PDF wajib tersedia.');
          if (!education.eligible(profile.education || c.education, job)) return fail(education.message(job));
          const jad = profile.jad || c.jad || 'Belum memiliki JAD';
          if (!applicantPolicy.jadOptions.includes(applicantPolicy.jadLabel(jad))) return fail('Pilihan Jabatan Akademik Dosen belum valid.');
          if ((profile.jadDocumentChoice === 'yes' || !['yes','no'].includes(profile.jadDocumentChoice) && applicantPolicy.requiresJad(jad)) && !validDocument(docs[4], c)) return fail('SK JAD wajib tersedia untuk jabatan akademik yang dipilih.');
        }
        eventNote = note || 'CV, ijazah, transkrip, dan kelengkapan administrasi telah diperiksa SDM.';
        title = {approved: 'Administrasi disetujui SDM dan diteruskan ke Kaprodi', revision: 'Perbaikan administrasi diminta SDM', rejected: 'Hasil tidak lolos administrasi diumumkan SDM'}[values.outcome];
        apply = () => {
          resetSelection(a);
          a.sdmReview = {status: values.outcome, checks, note: eventNote, at};
          record('documents', values.outcome, eventNote);
          a.routing = {version: 1, toKaprodi: null, qualification: null, recommendation: null};
          a.approvals.qualification = {status: 'pending', at: null, note: ''};
          delete a.kaprodiReview;
          if (values.outcome === 'approved') {
            a.routing.toKaprodi = {programId: job.programId, at, note: eventNote};
            a.stage = 'kaprodi'; a.publicStage = 'administration-result';
          } else if (values.outcome === 'revision') {
            a.stage = 'revision'; delete a.publicStage; a.revisionOwner = 'sdm'; a.revisionKey = 'documents';
            a.revisionNote = eventNote; a.revisionSubmitted = false; delete a.revisionFile;
            a.revisionDocumentIndices = [['cv', 0], ['ijazah', 1], ['transkrip', 2]].filter(([key]) => checks[key] !== 'valid').map(([, index]) => index);
            const profile = profileFor(c), jad = profile.jad || c.jad || 'Belum memiliki JAD';
            if ((profile.jadDocumentChoice === 'yes' || !['yes','no'].includes(profile.jadDocumentChoice) && applicantPolicy.requiresJad(jad)) && !validDocument(docsFor(c)[4], c)) a.revisionDocumentIndices.push(4);
          } else {a.stage = 'rejected'; delete a.publicStage; a.rejectionStage = 'administration'; a.rejectionNote = eventNote;}
        };
      } else if (operation === 'review-qualification') {
        if (p !== 'review') return fail('Tinjauan Kaprodi hanya tersedia setelah administrasi disetujui SDM dan sebelum jadwal seleksi.');
        if (!confirmed(values.confirmed) || !['approved', 'revision', 'rejected'].includes(values.outcome) || !['valid', 'revision', 'missing'].includes(values.qualification)) return fail('Lengkapi hasil kesesuaian bidang dan keputusan tinjauan Kaprodi.');
        if (values.outcome !== 'approved' && !negativeNote()) return fail('Tuliskan alasan minimal 8 karakter untuk perbaikan atau penolakan.');
        if (values.outcome === 'approved') {
          if (values.qualification !== 'valid') return fail('Kesesuaian pendidikan dan bidang harus dinyatakan sesuai sebelum seleksi dilanjutkan.');
          if (!education.eligible(profileFor(c).education || c.education, job)) return fail(education.message(job));
        }
        eventNote = note || 'Pendidikan dan bidang keahlian sesuai kebutuhan Program Studi.';
        title = {approved: 'Tinjauan Kaprodi disetujui', revision: 'Perbaikan kualifikasi diminta Kaprodi', rejected: 'Hasil tidak lolos tinjauan Kaprodi diumumkan'}[values.outcome];
        apply = () => {
          resetSelection(a);
          a.kaprodiReview = {status: values.outcome, checks: {qualification: values.qualification}, note: eventNote, at, draft: false, sentAt: at};
          a.routing.qualification = {outcome: values.outcome, note: eventNote, at, status: 'received', receivedAt: at};
          record('qualification', values.outcome, eventNote);
          if (values.outcome === 'approved') {a.stage = 'microteaching'; a.publicStage = 'interview';}
          else if (values.outcome === 'revision') {
            a.stage = 'revision'; delete a.publicStage; a.revisionOwner = 'kaprodi'; a.revisionKey = 'qualification';
            a.revisionNote = eventNote; a.revisionSubmitted = false; a.revisionDocumentIndices = []; delete a.revisionFile;
          } else {a.stage = 'rejected'; delete a.publicStage; a.rejectionStage = 'kaprodi-review'; a.rejectionNote = eventNote;}
        };
      } else if (operation === 'schedule') {
        if (!['schedule', 'interview'].includes(p) || !qualificationApproved(a) || a.microCompleted) return fail('Penjadwalan dibuka setelah tinjauan Kaprodi disetujui dan sebelum sesi seleksi selesai.');
        const date = clean(values.date), time = clean(values.time), endTime = clean(values.endTime), location = clean(values.location), kind = values.kind || 'microteaching';
        if (!validDate(date) || !validTime(time) || !validTime(endTime) || endTime <= time || atWib(date, time) <= now().getTime()) return fail('Pilih tanggal dan waktu WIB yang valid di masa mendatang; waktu selesai harus setelah waktu mulai.');
        if (location.length < 5 || location.length > 180 || !['microteaching', 'interview'].includes(kind)) return fail('Isi lokasi 5–180 karakter dan jenis seleksi yang valid.');
        const changed = !!a.schedule && ['date', 'time', 'endTime', 'location', 'kind'].some(key => a.schedule[key] !== ({date, time, endTime, location, kind})[key]);
        if (a.schedule && !changed && a.schedule.note === note) return fail('Jadwal tersebut sudah diterbitkan.');
        title = a.schedule ? 'Jadwal seleksi diperbarui Kaprodi' : 'Jadwal seleksi diterbitkan Kaprodi';
        eventNote = `${date} · ${time}–${endTime} WIB · ${location}${note ? '. ' + note : ''}`;
        apply = () => {
          if(changed)a.previousSchedule={...a.schedule};
          a.schedule = {date, time, endTime, location, kind, requiresMaterial: kind === 'microteaching', note, at};
          if (changed) {a.microConfirmed = false;delete a.microConfirmedAt;}
          if (changed && a.scheduleRequest && !a.scheduleRequest.status) a.scheduleRequest = {...a.scheduleRequest, status: 'approved', resolvedAt: at, decisionNote: note || 'Jadwal seleksi diperbarui oleh Program Studi.'};
          a.stage = 'microteaching'; a.publicStage = 'interview';
        };
      } else if (operation === 'resolve-schedule-request') {
        if (p !== 'interview' || !a.schedule || !a.scheduleRequest || a.scheduleRequest.status) return fail('Tidak ada usulan perubahan jadwal yang menunggu tindak lanjut.');
        if (values.outcome !== 'declined' || !negativeNote()) return fail('Pilih penolakan usulan dan tuliskan alasannya minimal 8 karakter.');
        title = 'Usulan perubahan jadwal ditolak Kaprodi'; eventNote = note;
        apply = () => {a.scheduleRequest = {...a.scheduleRequest, status: 'declined', resolvedAt: at, decisionNote: note};};
      } else if (operation === 'complete-interview') {
        if (p !== 'interview' || !qualificationApproved(a) || !a.schedule) return fail('Sesi seleksi belum dijadwalkan atau sudah diselesaikan.');
        if (!confirmed(values.confirmed)) return fail('Konfirmasikan bahwa sesi seleksi sudah dilaksanakan.');
        const s = a.schedule;
        if (!validDate(s.date) || !validTime(s.time) || !validTime(s.endTime) || s.endTime <= s.time || atWib(s.date, s.endTime) > now().getTime()) return fail('Sesi seleksi baru dapat diselesaikan setelah waktu berakhir dalam WIB.');
        if (a.scheduleRequest && !a.scheduleRequest.status) return fail('Tindak lanjuti usulan perubahan jadwal pelamar terlebih dahulu.');
        if (!a.microConfirmed || s.requiresMaterial !== false && !validDocument(a.material, c, 10, ['pdf', 'pptx'])) return fail('Pelamar perlu mengonfirmasi hadir dan melengkapi materi jika diwajibkan.');
        title = 'Pelaksanaan seleksi dicatat Kaprodi'; eventNote = note || 'Sesi seleksi telah dilaksanakan; hasil menunggu pengumuman Program Studi.';
        apply = () => {a.microCompleted = true; a.microCompletedAt = at; a.stage = 'assessment'; a.publicStage = 'result';};
      } else if (operation === 'publish-result') {
        if (!['assessment', 'held'].includes(p) || !a.microCompleted || !qualificationApproved(a)) return fail('Hasil seleksi diumumkan setelah tinjauan Kaprodi dan pelaksanaan seleksi selesai.');
        const outcome = values.outcome;
        if (!['approved', 'held', 'rejected'].includes(outcome) || !hasReference()) return fail('Pilih hasil seleksi dan isi referensi keputusan 4–120 karakter.');
        if (outcome !== 'approved' && !negativeNote()) return fail('Tuliskan alasan minimal 8 karakter untuk cadangan atau penolakan.');
        if (hasResult(a) && a.selectionOutcome === outcome) return fail('Hasil seleksi tersebut sudah diterbitkan.');
        const rawScores = [0, 1, 2, 3].map(index => values['s' + index]);
        const hasScores = rawScores.some(value => value !== '' && value !== undefined && value !== null);
        const scores = hasScores ? rawScores.map(value => value === '' || value === undefined || value === null ? NaN : Number(value)) : null;
        if (scores?.some(value => !Number.isInteger(value) || value < 0 || value > 100)) return fail('Isi keempat nilai internal dengan angka bulat 0–100.');
        title = {approved: 'Hasil lolos seleksi diumumkan Kaprodi', held: 'Status cadangan diumumkan Kaprodi', rejected: 'Hasil tidak lolos seleksi diumumkan Kaprodi'}[outcome];
        eventNote = 'Referensi ' + reference + '. ' + (note || 'Pelamar dinyatakan lolos seleksi Program Studi.');
        apply = () => {
          a.selectionOutcome = outcome; a.selectionReference = reference; a.selectionNote = note; a.resultPublishedAt = at;
          record('selection', outcome, eventNote);
          if (scores) a.kaprodiAssessment = {values: scores, total: Math.round(scores.reduce((sum, value, index) => sum + value * [35, 30, 20, 15][index] / 100, 0) * 10) / 10, note, at, internal: true};
          delete a.publicStage;
          if (outcome === 'approved') {a.stage = 'accepted'; a.publicStage = 'result';}
          else if (outcome === 'held') {a.stage = 'waitlisted'; a.publicStage = 'result';}
          else {a.stage = 'rejected'; a.rejectionStage = 'interview'; a.rejectionNote = note; a.publicStage = 'result';}
        };
      }
      if (!apply) return fail('Tindakan alur rekrutmen tidak dikenal.');
      // The confirmation dialog checks the same rules again at the time of submission.
      if (validateOnly) return {ok: true, candidate: c, job};
      apply();
      const actorLabel = actor === 'kaprodi' ? 'Kaprodi' : actor === 'pelamar' ? 'Pelamar' : 'SDM FIT';
      if (api.historyEvent) api.historyEvent(a, title, actorLabel, eventNote, at);
      else (a.history ||= []).push({title, actor: actorLabel, note: eventNote, at});
      return {ok: true, title, candidate: c};
    }
    const validate = (actor, id, operation, values) => run(actor, id, operation, values, true);
    // The first confirmation release used a fifth argument for the same dry run.
    const act = (actor, id, operation, values, options) => run(actor, id, operation, values, options?.validateOnly === true);
    return {isCurrent, phase, info, act, validate, phases};
  };
})();
