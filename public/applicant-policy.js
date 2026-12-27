/* Applicant progress follows Prodi selection, SDM document checks and PKS, then Directorate activation via NDE. */
(() => {
  'use strict';
  const jadOptions = Object.freeze(['Belum Memiliki JAD (NJAD)', 'Asisten Ahli', 'Lektor', 'Lektor Kepala', 'Guru Besar']);
  // Normalize stored labels from earlier portal versions to the reviewed choices.
  const jadLabel = value => {
    const selected = String(value ?? '').trim();
    if (!selected || /^belum memiliki jad(?: \(njad\))?$/i.test(selected)) return jadOptions[0];
    return selected === 'Guru Besar / Profesor' ? jadOptions[4] : selected;
  };
  const requiresJad = value => {const selected = String(value ?? '').trim(); return selected !== '' && jadLabel(selected) !== jadLabel(jadOptions[0]);};
  const steps = Object.freeze([
    {id:'submitted',title:'Kirim lamaran',detail:'Pelamar mengirim data dan dokumen kepada Program Studi. SDM Fakultas memeriksa kelengkapan berkas.'},
    {id:'administration',title:'Pemeriksaan administrasi (Prodi)',detail:'Prodi memeriksa administrasi dan kesesuaian kualifikasi pelamar. SDM membantu mengecek kelengkapan dokumen berkas.'},
    {id:'administration-result',title:'Hasil administrasi (Prodi)',detail:'Prodi menetapkan hasil administrasi. Pelamar melihat hasil pemeriksaan dan melengkapi berkas jika diminta.'},
    {id:'interview',title:'Wawancara/microteaching (Prodi)',detail:'Prodi melalui Kaprodi menentukan jadwal, mencatat pelaksanaan, dan menilai wawancara atau microteaching.'},
    {id:'result',title:'Hasil seleksi (Prodi)',detail:'Prodi melalui Kaprodi menentukan lolos atau tidaknya pelamar dan menerbitkan hasil seleksi. Pelamar yang lolos melanjutkan PKS melalui SDM Fakultas.'},
    {id:'contract',title:'Tanda tangan PKS (SDM)',detail:'SDM Fakultas menyiapkan PKS. Pelamar mengirim PKS yang telah ditandatangani untuk diperiksa SDM.'},
    {id:'activation',title:'Pengajuan/aktivasi SSO dan kode dosen',detail:'SDM Fakultas meneruskan pengajuan melalui NDE kepada Direktorat SDM dan Akademik untuk pengajuan/aktivasi SSO dan kode dosen. Proses selesai setelah keduanya aktif.'}
  ].map(step=>Object.freeze(step)));
  const legacyStages = Object.freeze({kaprodi:'administration',microteaching:'interview',assessment:'result',result:'result',offer:'result',administration:'contract',accepted:'result',contract:'contract',activation:'activation'});
  const validInstant = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
  const ordered = (value, after) => validInstant(value) && validInstant(after) && Date.parse(value) >= Date.parse(after);
  function validPdf(document,a) {
    if(!document||!String(document.name||'').toLowerCase().endsWith('.pdf'))return false;
    if(document.demo===true)return a.sample===true||a.demo===true;
    const file=document.file;
    return !!file&&Number.isFinite(file.size)&&file.size>0&&file.size<=5*1024*1024&&(!file.type||file.type==='application/pdf');
  }
  function onboarding(a={}) {
    const passed=validInstant(a.resultPublishedAt)&&a.selectionOutcome==='approved'&&a.approvals?.selection?.status==='approved'&&!['rejected','revision','waitlisted','offer-declined'].includes(a.stage);
    const issued=passed&&validPdf(a.contractTemplate,a)&&ordered(a.contractIssuedAt||a.contractTemplate?.issuedAt,a.resultPublishedAt);
    const submitted=issued&&a.adminSubmitted===true&&validPdf(a.contract,a)&&ordered(a.contractSubmittedAt,a.contractIssuedAt||a.contractTemplate.issuedAt);
    const verified=submitted&&a.adminVerified===true&&ordered(a.contractVerifiedAt,a.contractSubmittedAt);
    const requested=verified&&['requested','active'].includes(a.activationStatus)&&ordered(a.activationRequestedAt,a.contractVerifiedAt);
    const active=requested&&a.activationStatus==='active'&&!!String(a.ssoAccount||'').trim()&&!!String(a.lecturerCode||'').trim()&&ordered(a.activatedAt,a.activationRequestedAt);
    return {issued,submitted,verified,requested,active};
  }
  function currentPhase(a={},programId) {
    const approved = key => a.approvals?.[key]?.status === 'approved';
    const published = validInstant(a.resultPublishedAt) && ['approved','held','rejected'].includes(a.selectionOutcome);
    if(a.stage==='rejected'||published&&a.selectionOutcome==='rejected')return 'rejected';
    if(a.stage==='revision')return 'revision';
    if(published&&a.selectionOutcome==='approved'&&approved('selection'))return 'accepted';
    if(published&&a.selectionOutcome==='held'||a.stage==='waitlisted')return 'held';
    const route=a.routing?.toKaprodi;
    const forwarded=a.routing?.version===1&&!!route?.programId&&(!programId||route.programId===programId)&&validInstant(route.at);
    if(!approved('documents')||a.sdmReview?.status!=='approved'||!validInstant(a.sdmReview.at)||!forwarded)return 'administration';
    const qualification=a.routing.qualification;
    if(!approved('qualification')||a.kaprodiReview?.status!=='approved'||!validInstant(a.kaprodiReview.at)||qualification?.outcome!=='approved'||qualification.status!=='received')return 'review';
    if(a.microCompleted)return 'assessment';
    return a.schedule?'interview':'schedule';
  }
  function passedProjection(a) {
    const o=onboarding(a),index=o.requested?6:o.issued?5:4;
    const label=o.active?'SSO dan kode dosen aktif':o.requested?'Pengajuan SSO dan kode dosen diproses':o.verified?'PKS terverifikasi · menunggu pengajuan SSO':o.submitted?'PKS menunggu verifikasi SDM':o.issued?'Menunggu tanda tangan PKS':'Lolos seleksi · menunggu PKS dari SDM';
    const next=o.active?'SSO dan kode dosen telah diaktifkan Direktorat SDM dan Akademik. Ikuti arahan penggunaan akun dari SDM Fakultas melalui kanal resmi.':o.requested?'SDM Fakultas meneruskan pengajuan melalui NDE kepada Direktorat SDM dan Akademik. Tunggu konfirmasi aktivasi SSO dan kode dosen.':o.verified?'PKS telah diperiksa SDM Fakultas. Pengajuan SSO dan kode dosen diteruskan melalui NDE kepada Direktorat SDM dan Akademik.':o.submitted?'PKS yang ditandatangani telah dikirim. Tunggu pemeriksaan SDM FIT sebelum pengajuan akun.':o.issued?'Unduh PKS dari SDM, tandatangani, lalu unggah PDF yang telah ditandatangani untuk diverifikasi.':'Prodi melalui Kaprodi telah mengumumkan Anda lolos seleksi. Tunggu SDM Fakultas menyiapkan PKS untuk tahap berikutnya.';
    return {index,label,tone:o.active?'':'blue',terminal:o.active,rejected:false,next};
  }
  function currentProjection(a,programId) {
    const phase=currentPhase(a,programId),rejected=phase==='rejected';
    if(phase==='accepted')return passedProjection(a);
    const sdmRevision=a.revisionOwner==='sdm'||a.revisionKey==='documents';
    const rejectionIndex=a.rejectionStage==='administration'?1:['qualification','kaprodi-review','administration-result'].includes(a.rejectionStage)?2:4;
    const index={administration:a.publicStage==='submitted'?0:1,review:1,schedule:2,interview:3,assessment:4,held:4,rejected:rejectionIndex,revision:sdmRevision?1:2}[phase];
    const label={administration:index===0?'Lamaran terkirim':'Pemeriksaan administrasi Prodi · cek kelengkapan SDM',review:'Administrasi sedang diperiksa Prodi',schedule:'Lolos administrasi (Prodi) · menunggu jadwal',interview:'Jadwal '+(a.schedule?.kind==='interview'?'wawancara':'microteaching'),assessment:'Menunggu hasil seleksi Kaprodi',held:'Menunggu keputusan lanjutan Kaprodi',rejected:a.rejectionStage==='administration'?'Berkas administrasi tidak lengkap (SDM)':rejectionIndex===2?'Tidak lolos administrasi (Prodi)':'Tidak lolos wawancara / microteaching',revision:'Berkas perlu dilengkapi'}[phase];
    const pendingRequest=a.scheduleRequest&&!a.scheduleRequest.status;
    const ready=a.microConfirmed&&(a.schedule?.requiresMaterial===false||a.material);
    const next={administration:'SDM Fakultas mengecek kelengkapan dokumen berkas. Prodi memeriksa administrasi dan menetapkan hasilnya.',review:'SDM telah memeriksa kelengkapan berkas. Prodi melalui Kaprodi meninjau kesesuaian kualifikasi dan menetapkan hasil administrasi.',schedule:'Kaprodi akan menerbitkan tanggal, waktu, dan lokasi seleksi. Konfirmasi dan unggah materi dibuka setelah undangan terbit.',interview:pendingRequest?'Kaprodi sedang meninjau usulan perubahan jadwal Anda. Jadwal pada undangan terakhir tetap berlaku.':ready?'Persiapan tercatat. Hadiri sesi sesuai jadwal Kaprodi dan tunggu pencatatan pelaksanaan.':'Lihat kalender dan konfirmasikan kehadiran'+(a.schedule?.requiresMaterial!==false?' serta unggah materi microteaching.':'.'),assessment:'Pelaksanaan sudah dicatat Kaprodi. Hasil tampil setelah Kaprodi menerbitkan keputusan seleksi.',held:'Tunggu pembaruan Kaprodi mengenai kebutuhan atau ketersediaan kuota.',rejected:a.rejectionStage==='administration'?'Pemeriksaan kelengkapan berkas oleh SDM menyatakan berkas belum lengkap. Lihat catatan pemeriksaan; Prodi berwenang menetapkan hasil administrasi dan hasil seleksi.':'Proses seleksi lamaran ini telah selesai. Periksa hasil administrasi atau seleksi dari Prodi melalui Kaprodi pada halaman progres.',revision:'Periksa catatan '+(sdmRevision?'SDM FIT':'Kaprodi')+' dan kirim perbaikan kepada pemeriksa yang meminta.'}[phase];
    return {index,label,tone:rejected?'neutral':['revision','held'].includes(phase)?'gold':'blue',terminal:rejected,rejected,next};
  }
  function projection(application={},programId) {
    const a=application||{}, legacy=a.stage;
    if(a.processVersion===2)return currentProjection(a,programId);
    if(legacy==='rejected') {
      const administrative=a.rejectionStage==='administration'||!a.rejectionStage&&a.approvals?.documents?.status!=='approved'&&a.approvals?.qualification?.status!=='approved';
      const review=['qualification','kaprodi-review','administration-result'].includes(a.rejectionStage);
      return {index:administrative?1:review?2:4,label:administrative?'Berkas administrasi tidak lengkap (SDM)':review?'Tidak lolos administrasi (Prodi)':'Tidak lolos wawancara / microteaching',tone:'neutral',terminal:true,rejected:true,next:administrative?'Pemeriksaan kelengkapan berkas oleh SDM menyatakan berkas belum lengkap. Lihat catatan pemeriksaan; Prodi berwenang menetapkan hasil administrasi dan hasil seleksi.':'Proses seleksi lamaran ini telah selesai berdasarkan hasil pemeriksaan Prodi. Anda dapat melihat lowongan lain yang sesuai.'};
    }
    if(legacy==='offer-declined')return {index:4,label:'Lamaran ditutup',tone:'neutral',terminal:true,rejected:false,next:'Proses lamaran ini telah ditutup. Anda dapat melihat lowongan lainnya.'};
    if(legacy==='waitlisted')return {index:4,label:'Menunggu keputusan lanjutan',tone:'gold',terminal:false,rejected:false,next:'Tunggu pembaruan Kaprodi mengenai kebutuhan atau ketersediaan kuota.'};
    if(legacy==='revision') {
      const sdm=a.revisionOwner==='sdm'||a.revisionKey==='documents';
      return {index:sdm?1:2,label:'Berkas perlu dilengkapi',tone:'gold',terminal:false,rejected:false,next:'Periksa catatan '+(sdm?'SDM FIT':'Kaprodi')+' mengenai data atau dokumen yang perlu dilengkapi.'};
    }
    let stage=steps.some(step=>step.id===a.publicStage)?a.publicStage:({'kaprodi-review':'administration-result'}[a.publicStage]||legacyStages[legacy]||'submitted');
    if(legacy==='kaprodi'&&a.routing?.toKaprodi&&a.approvals?.documents?.status==='approved')stage=a.approvals?.qualification?.status==='approved'?'administration-result':'administration';
    if(legacy==='microteaching'&&!a.schedule)stage=a.approvals?.qualification?.status==='approved'?'administration-result':a.routing?.toKaprodi||a.sdmReview?'administration':'administration-result';
    if(['result','contract','activation'].includes(stage)) {
      const passed=a.selectionOutcome==='approved'||['result','offer','administration','accepted','contract','activation'].includes(legacy);
      if(passed)return passedProjection(a);
      // Explicit preview stages are descriptive only until their prerequisites exist.
      if(stage!=='result')stage='result';
    }
    const index=steps.findIndex(step=>step.id===stage);
    const result={index,label:steps[index].title,tone:'blue',terminal:false,rejected:false,next:steps[index].detail};
    if(stage==='submitted') {result.label='Lamaran terkirim';result.next='SDM Fakultas akan mengecek kelengkapan berkas. Pemeriksaan dan hasil administrasi menjadi kewenangan Prodi.';}
    if(stage==='administration') {const complete=a.approvals?.documents?.status==='approved'&&a.routing?.toKaprodi;result.label=complete?'Administrasi sedang diperiksa Prodi':'Pemeriksaan administrasi Prodi · cek kelengkapan SDM';result.next=complete?'SDM telah memeriksa kelengkapan berkas. Prodi melalui Kaprodi meninjau kesesuaian kualifikasi dan menetapkan hasil administrasi.':steps[1].detail;}
    if(stage==='administration-result') {
      const reviewed=a.approvals?.qualification?.status==='approved';
      result.label=reviewed?'Lolos administrasi (Prodi) · menunggu jadwal':'Hasil administrasi (Prodi)';
      result.next=reviewed?'Kaprodi akan menyampaikan jadwal wawancara atau microteaching.':'SDM telah memeriksa kelengkapan berkas. Prodi melalui Kaprodi meninjau kesesuaian kualifikasi dan menetapkan hasil administrasi.';
    }
    if(stage==='interview')result.label=a.schedule?'Jadwal wawancara / microteaching':'Menunggu jadwal dari Kaprodi';
    if(stage==='result') {result.label='Menunggu hasil seleksi';result.next='Kaprodi sedang menilai wawancara atau microteaching. Pantau halaman ini untuk status hasil seleksi.';}
    return result;
  }
  window.FIT_APPLICANT_POLICY=Object.freeze({jadOptions,jadLabel,requiresJad,steps,projection,currentPhase,onboarding});
})();
