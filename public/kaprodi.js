/* Kaprodi review and approval preview. Decisions use the existing isolated
   in-memory workflow; no real applicant records or assessor scores are changed. */
(() => {
  'use strict';
  window.createKaprodiPortal = api => {
    const {icon, esc, data, approved, approvalStatus, approvals, historyEvent, syncWorkflowStage} = api;
    const selectionCalendar = window.createApplicantScheduleCalendar?.({icon, esc, refreshIcons: api.refreshIcons});
    let prodi = data.programs.find(p => p.id === 'rpla');
    let jobs = (api.openings||data.openings).filter(j => j.programId === prodi.id);
    const rubric = [['Penguasaan bidang',35],['Kemampuan mengajar',30],['Komunikasi',20],['Profesionalisme',15]];
    const formRubric = window.FIT_APPLICANT_POLICY.microRubric;
    const reviewers = [
      {name:'Dr. Raka Wibawa',role:'Dekan',at:'2026-10-10T02:45:00Z'},
      {name:'Prof. Dian Kartikasari',role:'Profesor',at:'2026-10-10T03:15:00Z'}
    ];
    const phaseLabels = {
      sdm:['Menunggu SDM','slate'], qualification:['Diteruskan SDM · perlu tinjauan','amber'],
      'sent-to-sdm':['Hasil dikirim · menunggu SDM','amber'],
      psychology:['Menunggu microteaching','slate'], microteaching:['Menunggu microteaching','slate'],
      assessment:['Menunggu nilai SDM','slate'], recommendation:['Siap dikirim ke SDM','amber'],
      faculty:['Rekomendasi diterima SDM','green'], approved:['Disetujui fakultas','green'],
      assigned:['Penugasan terbit','green'], revision:['Perlu perbaikan','amber'],
      rejected:['Tidak disetujui','red'], held:['Cadangan fakultas','amber'], declined:['Tawaran ditolak','slate']
    };
    const view = {route:'kaprodi',filter:'all',query:'',job:'all',mobile:false,collapsed:false,pending:null,sdmProgram:'all'};
    const drafts = new Map();

    function seedWorkflow(stage) {
      if(window.FIT_DIRECT_RECRUITMENT){
        const at=new Date(Date.now()-4*86400000).toISOString(),reviewAt=new Date(Date.now()-2*86400000).toISOString();
        const a={status:'submitted',sample:true,processVersion:3,stage:'sdm',publicStage:'administration',submittedAt:at,administrationForwardedAt:at,administrationForwardedBy:'Pelamar',approvals:{},history:[],routing:{version:1,toKaprodi:null,qualification:null,recommendation:null}};
        historyEvent(a,'Lamaran diterima SDM dan Kaprodi','Pelamar','SDM memeriksa administrasi. Kaprodi dapat melihat data pelamar sejak lamaran dikirim.',at);
        a.sdmReview={status:'pending',at,note:'Lamaran masuk dan menunggu pemeriksaan administrasi SDM.'};
        if(['sdm','forwarding','qualification'].includes(stage))return a;
        if(stage==='revision'||stage==='administration-rejected'){
          const rejected=stage==='administration-rejected',note=rejected?'Berkas pendidikan belum memenuhi persyaratan administrasi lowongan.':'Unggah transkrip S2 yang terbaca jelas.';
          a.sdmReview={status:rejected?'rejected':'revision',checks:{cv:'valid',ijazah:'valid',transkrip:rejected?'missing':'revision',qualification:'valid'},note,at:reviewAt};
          a.approvals.documents={status:a.sdmReview.status,at:reviewAt,note};
          if(rejected){a.stage='rejected';a.rejectionStage='administration';a.rejectionNote=note;}
          else {a.stage='revision';a.revisionOwner='sdm';a.revisionKey='documents';a.revisionNote=note;a.revisionDocumentIndices=[2];}
          historyEvent(a,rejected?'Tidak lolos administrasi':'Perbaikan administrasi diminta SDM','SDM FIT',note,reviewAt);return a;
        }
        a.sdmReview={status:'approved',checks:{cv:'valid',ijazah:'valid',transkrip:'valid',qualification:'valid'},note:'Berkas administrasi sesuai persyaratan lowongan.',at:reviewAt};
        a.approvals.documents={status:'approved',at:reviewAt,note:a.sdmReview.note};a.stage='kaprodi';a.publicStage='administration-result';
        historyEvent(a,'Administrasi disetujui SDM','SDM FIT','Administrasi sesuai; Kaprodi meninjau berkas sebelum microteaching.',reviewAt);
        if(stage==='psychology')return a;
        a.kaprodiReview={status:'approved',at:reviewAt,note:'Berkas administrasi SDM sudah ditinjau Kaprodi.'};a.approvals.qualification={status:'approved',at:reviewAt};
        const date=new Date(Date.now()+(stage==='microteaching'?1:-1)*86400000).toISOString().slice(0,10);
        a.schedule={date,time:'09:00',endTime:'09:30',location:'Ruang microteaching FIT · Bandung',kind:'microteaching',requiresMaterial:true,note:'Siapkan materi singkat sesuai bidang.',at:reviewAt};a.stage='microteaching';a.publicStage='interview';
        historyEvent(a,'Jadwal microteaching diterbitkan Kaprodi','Kaprodi',date+' · 09:00–09:30 WIB',reviewAt);
        if(stage==='microteaching')return a;
        a.microConfirmed=true;a.material={name:'Materi_microteaching_contoh.pdf',demo:true};a.microCompleted=true;a.microCompletedAt=new Date(date+'T09:31:00+07:00').toISOString();a.stage='assessment';a.publicStage='result';
        if(stage==='recommendation'||stage==='faculty'){
          const evaluatedAt=new Date(date+'T09:45:00+07:00').toISOString();
          const marks = [4,4,4,5,4,4,4,5,4,4,4];
          a.microEvaluations = [{id:'evaluation-kaprodi-'+evaluatedAt, rubricVersion:formRubric.version, slot:1,
            role:'kaprodi', evaluatorName:'Kaprodi Program Studi', values:marks, ...formRubric.scoreSummary(marks),
            outcome:'approved', targetProgram:'', note:'Penguasaan materi dan penyampaian sesuai kebutuhan mengajar.', at:evaluatedAt, internal:true}];
          a.evaluationReceivedAt=evaluatedAt;
          historyEvent(a,'Nilai microteaching dicatat Kaprodi','Kaprodi','Rubrik telah diisi dan siap dikirim bersama hasil microteaching ke SDM.',evaluatedAt);
        }
        if(stage==='faculty'){
          const resultAt=new Date(date+'T10:00:00+07:00').toISOString();
          a.selectionOutcome='approved';a.selectionNote='Hasil microteaching sesuai kebutuhan Program Studi.';a.resultPublishedAt=resultAt;a.approvals.selection={status:'approved',at:resultAt,note:a.selectionNote};a.stage='accepted';
          const sheet = a.microEvaluations[0];
          const result = {rubricVersion:sheet.rubricVersion,values:[...sheet.values],sum:sheet.sum,total:sheet.total,evaluatorCount:1,outcome:sheet.outcome,targetProgram:''};
          a.kaprodiAssessment={...result,note:a.selectionNote,at:resultAt,internal:true,source:'microEvaluations'};
          a.microteachingResult={...result,recipient:'SDM FIT',sentBy:'Kaprodi',sentAt:resultAt,receivedAt:resultAt,status:'received',note:a.selectionNote,evaluationIds:[sheet.id]};
          historyEvent(a,'Hasil microteaching dikirim ke SDM','Kaprodi',a.selectionNote,resultAt);
        }
        return a;
      }
      const at=new Date().toISOString(),a={status:'submitted',processVersion:window.FIT_DIRECT_RECRUITMENT?3:2,stage:'kaprodi',publicStage:'submitted',submittedAt:at,approvals:{},history:[],routing:{version:1,toKaprodi:null,qualification:null,recommendation:null}};
      approvals.forEach(d=>a.approvals[d.id]={status:'pending',at:null,note:''});
      historyEvent(a,'Lamaran diterima SDM FIT','Pelamar','Berkas menunggu pemeriksaan administrasi SDM sebelum diteruskan ke Program Studi.',at);
      if(stage==='sdm')return a;
      if(stage==='revision'){
        a.stage='revision';delete a.publicStage;a.revisionOwner='sdm';a.revisionKey='documents';a.revisionNote='Unggah transkrip S2 yang terbaca jelas.';a.revisionDocumentIndices=[2];
        a.approvals.documents={status:'revision',at,note:a.revisionNote};
        a.sdmReview={status:'revision',checks:{cv:'valid',ijazah:'valid',transkrip:'revision',qualification:'valid'},note:a.revisionNote,at};
        historyEvent(a,'Perbaikan administrasi diminta SDM','Admin SDM',a.revisionNote,at);return a;
      }
      a.approvals.documents={status:'approved',at,note:'Administrasi diverifikasi SDM dan diteruskan ke Kaprodi.'};
      a.sdmReview={status:'approved',checks:{cv:'valid',ijazah:'valid',transkrip:'valid',qualification:'valid'},note:'Dokumen administrasi sesuai.',at};
      a.routing.toKaprodi={programId:null,at,note:'Administrasi disetujui SDM FIT; kandidat diteruskan ke Program Studi.'};a.publicStage='administration-result';
      historyEvent(a,'Administrasi disetujui dan diteruskan SDM','Admin SDM','Kaprodi menerima kandidat untuk review dan seleksi.',at);
      if(stage==='qualification')return a;
      a.approvals.qualification={status:'approved',at,note:'Pendidikan dan keahlian sesuai kebutuhan Program Studi.'};
      a.routing.qualification={outcome:'approved',note:a.approvals.qualification.note,at,status:'received',receivedAt:at};
      a.kaprodiReview={status:'approved',checks:{qualification:'valid'},note:a.approvals.qualification.note,at};a.stage='microteaching';a.publicStage='interview';
      historyEvent(a,'Review kandidat disetujui Kaprodi','Kaprodi',a.approvals.qualification.note,at);
      if(stage==='psychology')return a;
      const date=new Date(Date.now()+(stage==='microteaching'?1:-1)*86400000).toISOString().slice(0,10);
      a.schedule={date,time:'09:00',endTime:'09:30',location:'Ruang seleksi FIT · Bandung',kind:'microteaching',requiresMaterial:true,note:'Siapkan materi singkat sesuai bidang.',at};a.publicStage='interview';
      if(stage==='microteaching')return a;
      a.microConfirmed=true;a.material={name:'Materi_microteaching_contoh.pdf',demo:true};a.microCompleted=true;a.microCompletedAt=at;a.stage='assessment';a.publicStage='result';
      if(stage==='faculty'){
        a.selectionOutcome='approved';a.selectionReference='PRODI-CONTOH-2026';a.selectionNote='Kandidat memenuhi hasil seleksi Program Studi.';a.resultPublishedAt=at;a.approvals.selection={status:'approved',at,note:a.selectionNote};a.stage='accepted';
        a.kaprodiAssessment={values:[88,87,86,90],total:87.6,note:'Hasil penilaian akademik Prodi.',at,internal:true};
        historyEvent(a,'Hasil akhir seleksi diumumkan Kaprodi','Kaprodi',a.selectionNote,at);
      }
      return a;
    }
    const seeds = [
      ['ayu','Ayu Pratama','rpla-web','sdm','S2','Sistem Informasi',5],
      ['nadia','Nadia Putri','rpla-web','qualification','S2','Teknik Informatika',6],
      ['rizky','Rizky Pradana','rpla-web','qualification','S2','Rekayasa Perangkat Lunak',4],
      ['fajar','Fajar Ramadhan','rpla-web','recommendation','S3','Ilmu Komputer',8],
      ['indah','Indah Permata','rpla-web','assessment','S2','Teknik Informatika',5],
      ['bima','Bima Saputra','rpla-web','microteaching','S2','Teknik Informatika',7],
      ['siti','Siti Nuraini','rpla-web','revision','S2','Sistem Informasi',4],
      ['yoga','Yoga Prasetyo','rpla-web','administration-rejected','S2','Ilmu Komputer',6],
      ['nabila','Nabila Zahra','rpla-web','faculty','S3','Ilmu Komputer',9],
      ['arif','Arif Wicaksono','rpla-web','psychology','S2','Teknik Informatika',5],
      ['dimas','Dimas Mahendra','rpla-mobile','qualification','S2','Teknik Informatika',6],
      ['tiara','Tiara Anjani','rpla-mobile','recommendation','S2','Rekayasa Perangkat Lunak',7],
      ['reza','Reza Maulana','rpla-mobile','assessment','S2','Sistem Informasi',4],
      ['putri','Putri Amelia','rpla-mobile','microteaching','S2','Ilmu Komputer',5],
      ['aditya','Aditya Nugraha','rpla-mobile','sdm','S2','Teknik Informatika',3],
      ['dewi','Dewi Kartika','rpla-mobile','faculty','S2','Teknik Informatika',8]
    ];
    const candidates = seeds.map(([id,name,jobId,stage,education,major,experience],i) => ({
      id,name,jobId,education,major,experience,
      email:name.toLowerCase().replaceAll(' ','.')+'@example.com',
      institution:['Universitas Contoh Nusantara','Institut Teknologi Contoh','Universitas Contoh Indonesia'][i%3],
      ratings:[[86+i%5,87+i%3,84+i%4,89],[84+i%4,86+i%3,87,88]],
      workflow:seedWorkflow(stage)
    }));
    const demoPassed=candidates.find(c=>c.id==='nabila'&&c.workflow.processVersion===3);
    if(demoPassed){
      const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+7*86400000));
      demoPassed.workflow.pksAppointment={date:day,time:'10:00',location:'Ruang SDM FIT, Gedung Selaru'};
      demoPassed.workflow.assignedLecturerCode='LB-FIT-2026-002';
    }
    data.programs.filter(p=>p.id!=='rpla').forEach((program,index)=>{
      const programJobs=(api.openings||data.openings).filter(j=>j.programId===program.id);
      programJobs.slice(0,2).forEach((job,n)=>candidates.push({
        id:'demo-'+program.id+'-'+n,name:['Nanda Putra','Laras Permata','Dwi Anggita','Rafi Nugraha','Citra Ayuning','Kevin Mahendra','Salsa Anjani','Yoga Pradana','Tasya Kartika','Naufal Rizki','Nadia Amelia','Budi Santoso','Zahra Putri','Iqbal Ramadhan','Dea Maharani','Andra Pratama','Rania Safira','Fauzan Akbar'][index*2+n],jobId:job.id,
        education:window.FIT_EDUCATION.minimum(program).split(' —')[0],major:program.displayLabel,experience:4+n,institution:'Universitas Contoh Nusantara',
        email:'dosen.'+program.id+'.'+n+'@example.com',ratings:[[85,86,84,88],[87,85,89,86]],
        workflow:seedWorkflow(n===0?'qualification':'recommendation')
      }));
    });
    candidates.forEach(c=>{c.demo=true;c.jadDocumentChoice='no';c.documents=['CV_contoh.pdf','Ijazah_contoh.pdf','Transkrip_contoh.pdf',null,null,'KTP_contoh.pdf','NPWP_contoh.pdf',null,'Surat_lamaran_contoh.pdf','TOEFL_contoh.pdf','Pas_foto_merah_contoh.png'].map(name=>name?{name,demo:true}:null);if(c.workflow.routing.toKaprodi)c.workflow.routing.toKaprodi.programId=(api.openings||data.openings).find(j=>j.id===c.jobId)?.programId;});
    const graduateAt=new Date().toISOString();
    const graduateWorkflow=seedWorkflow('sdm');
    Object.assign(graduateWorkflow,{processVersion:window.FIT_DIRECT_RECRUITMENT?3:2,publicStage:window.FIT_DIRECT_RECRUITMENT?'administration':'submitted',stage:window.FIT_DIRECT_RECRUITMENT?'sdm':'kaprodi',submittedAt:graduateAt,...(window.FIT_DIRECT_RECRUITMENT?{administrationForwardedAt:graduateAt,administrationForwardedBy:'Pelamar',sdmReview:{status:'pending',at:graduateAt,note:'Menunggu pemeriksaan administrasi SDM.'}}:{}),history:[],routing:{version:1,toKaprodi:null,qualification:null,recommendation:null}});
    historyEvent(graduateWorkflow,'Lamaran lulusan baru diterima SDM dan Kaprodi','Pelamar','SDM memeriksa administrasi pelamar S2. Kaprodi dapat melihat data pelamar, termasuk yang belum memiliki pengalaman mengajar atau JAD.',graduateAt);
    candidates.push({id:'lulusan-baru-s2',name:'Dina Lulusan Baru',jobId:'rpla-mobile',education:'S2',major:'Teknik Informatika',experience:'',experienceStatus:'Belum memiliki pengalaman mengajar',jad:'Belum memiliki JAD',jadDocumentChoice:'no',institution:'Universitas Contoh Nusantara',email:'dina.lulusan.baru@example.com',phone:'081234567890',city:'Bandung',expertise:'Pengembangan aplikasi mobile, Pemrograman',ratings:[[],[]],demo:true,documents:['CV_Dina_contoh.pdf','Ijazah_S2_contoh.pdf','Transkrip_S2_contoh.pdf',null,null,'KTP_Dina_contoh.pdf','NPWP_Dina_contoh.pdf',null,'Surat_lamaran_Dina_contoh.pdf','TOEFL_Dina_contoh.pdf','Pas_foto_merah_Dina_contoh.png'].map(name=>name?{name,demo:true}:null),workflow:graduateWorkflow});
    const sdmAll = () => {
      const live=api.sharedCandidates?api.sharedCandidates():[];
      const source=candidates.filter(c=>!(c.id==='ayu'&&live.some(a=>a.jobId==='rpla-web')));
      const merged=[...source,...live];
      return merged.filter(c=>(api.openings||data.openings).some(j=>j.id===c.jobId)).map(c=>
        c.id==='ayu'&&!api.sharedCandidates?{...c,workflow:api.sharedApplication()}:c);
    };
    const isSDMRoute=()=>view.route==='sdm'||view.route.startsWith('sdm/');
    const forwarded=c=>c.workflow.processVersion===3?(api.openings||data.openings).find(job=>job.id===c.jobId)?.programId===prodi.id&&c.workflow.status==='submitted':approved(c.workflow,'documents')&&(c.workflow.processVersion!==2||c.workflow.sdmReview?.status==='approved'&&Number.isFinite(Date.parse(c.workflow.sdmReview.at)))&&c.workflow.routing?.version===1&&c.workflow.routing?.toKaprodi?.programId===prodi.id&&Number.isFinite(Date.parse(c.workflow.routing.toKaprodi.at));
    const all = () => isSDMRoute()?sdmAll().filter(c=>view.sdmProgram==='all'||(api.openings||data.openings).find(job=>job.id===c.jobId)?.programId===view.sdmProgram):sdmAll().filter(forwarded);
    const canKaprodiAct=()=>view.route.startsWith('kaprodi')&&(api.hasKaprodiAccess?!!api.hasKaprodiAccess():true);
    const qualificationReceived=c=>{const r=c.workflow.routing;return r?.version===1&&r.toKaprodi?.programId===(api.openings||data.openings).find(j=>j.id===c.jobId)?.programId&&Number.isFinite(Date.parse(r.toKaprodi?.at))&&r.qualification?.status==='received'&&r.qualification.outcome==='approved'&&Number.isFinite(Date.parse(r.qualification.at))&&Number.isFinite(Date.parse(r.qualification.receivedAt))&&approved(c.workflow,'qualification');};
    const find = id => all().find(c => c.id === id);
    const jobOf = c => (api.openings||data.openings).find(j => j.id === c.jobId);
    const shortJob = c => (jobOf(c)?.title||'Lowongan dosen').replace(/^Dosen /,'');
    const programIdentity=(id,large=false)=>{const p=data.programs.find(p=>p.id===id),src=data.assets['logo-'+id];return '<span class="k-program-logo'+(large?' large':'')+'" data-program="'+esc(id)+'">'+(src?'<img src="'+esc(src)+'" alt="Logo '+esc(p?.officialName||'Program Studi')+'" loading="lazy">':icon('graduation-cap',24))+'</span>';};
    const avatar = (c,large=false) => '<span class="k-avatar'+(large?' large':'')+'" aria-hidden="true">'+esc(c.name.split(' ').map(n=>n[0]).slice(0,2).join(''))+'</span>';
    const badge = (label,tone='slate') => '<span class="k-badge '+tone+'">'+esc(label)+'</span>';
    const button = (label,action,extra='',secondary=false) => '<button type="button" class="k-btn'+(secondary?' secondary':'')+'" data-k-action="'+action+'" '+extra+'>'+label+'</button>';
    const panel = (title,sub,body,extra='',cls='') => '<section class="k-panel '+cls+'"><header class="k-panel-head"><div><h2>'+title+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+extra+'</header>'+body+'</section>';
    const totalScore = values => rubric.reduce((sum,[,weight],i) => sum+values[i]*weight/100,0);
    const completeRatings = c => approved(c.workflow,'reviewer-1') && approved(c.workflow,'reviewer-2');
    const score = c => ((totalScore(c.ratings[0])+totalScore(c.ratings[1]))/2).toFixed(1);

    function phase(c) {
      if(currentFlow.isCurrent(c))return currentFlow.phase(c);
      const a = c.workflow;
      if(a.stage==='rejected'||['documents','qualification','selection'].some(key=>a.approvals[key]?.status==='rejected'))return 'rejected';
      if(a.stage==='offer-declined'||a.offerResponse==='decline')return 'declined';
      if(a.stage==='waitlisted'||a.approvals.selection?.status==='held')return 'held';
      if(a.stage==='revision'||['documents','qualification','administrative'].some(key=>a.approvals[key]?.status==='revision'))return 'revision';
      if(a.assignmentIssued) return 'assigned';
      if(approved(a,'selection')) return 'approved';
      if(a.routing?.qualification?.status==='sent'||a.routing?.recommendation?.status==='sent')return 'sent-to-sdm';
      if(a.approvals.qualification.status === 'revision') return 'revision';
      if(a.approvals.qualification.status === 'rejected') return 'rejected';
      if(a.processVersion!==2&&!approved(a,'documents')) return 'sdm';
      if(!qualificationReceived(c)) return 'qualification';
      if(approved(a,'recommendation')) return 'faculty';
      if(a.microCompleted) return completeRatings(c) ? 'recommendation' : 'assessment';
      return 'microteaching';
    }
    const ready = c => currentFlow.isCurrent(c)?currentFlow.info(c).owner==='Kaprodi':['qualification','recommendation'].includes(phase(c));
    const done = c => currentFlow.isCurrent(c)?['accepted','rejected'].includes(phase(c)):['faculty','approved','assigned','rejected','held','declined'].includes(phase(c));
    const phaseBadge = c => currentFlow.isCurrent(c)?badge(currentFlow.info(c).label,currentFlow.phases[currentFlow.phase(c)]?.[1]||'slate'):badge(...phaseLabels[phase(c)]);
    const nav = [
      ['kaprodi','layout-dashboard','Beranda'],['kaprodi/lowongan','briefcase-business','Lowongan'],
      ['kaprodi/pelamar','users-round','Pelamar'],['kaprodi/administrasi','files','Administrasi'],
      ['kaprodi/jadwal','calendar-days','Microteaching'],['kaprodi/penilaian','clipboard-check','Penilaian'],['kaprodi/aktivitas','history','Riwayat']
    ];
    const sdmNav = [
      ['sdm/dashboard','layout-dashboard','Beranda'], ['sdm/administrasi','briefcase-business','Administrasi'],
      ['sdm/pelamar','file-text','Status Pelamar'], ['sdm/dari-kaprodi','mail','Hasil dari Kaprodi'],
      ['sdm/aktivitas','history','Riwayat']
    ];
    function sdmMenu(route){
      if(route==='sdm'||route==='sdm/dashboard')return 'sdm/dashboard';
      if(route==='sdm/filosofi-logo')return route;
      if(['sdm/dari-kaprodi','sdm/keputusan','sdm/tawaran','sdm/penugasan'].includes(route)||sdm.isReceivedDetail?.(route))return 'sdm/dari-kaprodi';
      if(route==='sdm/administrasi'||route==='sdm/aktivitas')return route;
      return 'sdm/pelamar';
    }
    function titleFor(route) {
      if(route==='sdm'||route.startsWith('sdm/')){
        if(route.startsWith('sdm/detail/'))return sdm.isReceivedDetail?.(route)?'Hasil microteaching':'Detail pelamar';
        if(route==='sdm/tawaran')return 'Informasi tanda tangan PKS';
        if(route==='sdm/penugasan')return 'Informasi kode dosen';
        if(route==='sdm/arsip')return 'Arsip pelamar';
        if(route==='sdm/filosofi-logo')return 'Filosofi Logo';
        return sdmNav.find(([url])=>url===sdmMenu(route))[2];
      }
      if(route.includes('/administrasi/'))return 'Tinjauan administrasi';
      if(route.startsWith('kaprodi/simulasi-penilaian'))return 'Hasil microteaching';
      if(route.includes('/penilaian/'))return 'Penilaian pelamar';
      if(route.includes('/jadwal/'))return 'Detail microteaching';
      if(route.includes('/detail/')||route.includes('/progres/'))return 'Tinjau pelamar';
      if(route.includes('/lowongan/baru'))return 'Buka lowongan dosen LB';
      if(route.includes('/lowongan/edit/'))return 'Edit draf lowongan';
      if(route.includes('/lowongan/'))return 'Detail lowongan dosen LB';
      return (nav.find(([url])=>url===route)||[])[2]||'Dashboard Kaprodi';
    }
    function kaprodiShell(body,active) {
      const name='Kaprodi '+(prodi.shortLabel||prodi.displayLabel),email=api.accountEmail?.()||'Akun pratinjau';
      const notifications=all().filter(c=>currentFlow.isCurrent(c)&&currentFlow.info(c).owner==='Kaprodi');
      return '<div class="k-app k-kaprodi '+(view.mobile?'menu-open':'')+'">'+
        '<button type="button" class="k-scrim" data-k-action="menu" tabindex="-1" aria-label="Tutup navigasi"></button>'+
        '<header class="kp-header"><div class="kp-header-inner"><div class="kp-brand"><a class="kp-department-brand" href="#/kaprodi" aria-label="Kaprodi FIT — Dashboard Kaprodi"><img class="kp-department-logo" src="assets/kaprodi-fit-academic-logo.png" width="2172" height="724" alt="Kaprodi FIT — Ketua Program Studi, Fakultas Ilmu Terapan" decoding="async"></a></div>'+
        '<button type="button" class="kp-menu-toggle" data-k-action="menu" aria-controls="kaprodi-nav" aria-label="'+(view.mobile?'Tutup':'Buka')+' navigasi" aria-expanded="'+view.mobile+'">'+icon(view.mobile?'x':'menu',21)+'</button>'+
        '<nav class="kp-nav" id="kaprodi-nav" aria-label="Navigasi Kaprodi">'+nav.map(([url,i,label])=>'<a href="#/'+url+'" class="'+(url===active?'active':'')+'" '+(url===active?'aria-current="page"':'')+'>'+icon(i,18)+'<span>'+label+'</span>'+(url==='kaprodi/administrasi'?'<b>'+all().filter(c=>currentFlow.isCurrent(c)&&currentFlow.phase(c)==='review').length+'</b>':'')+'</a>').join('')+'</nav>'+
        '<div class="kp-tools"><button type="button" class="kp-home-tool" data-k-action="home-help" aria-label="Panduan Portal Kaprodi">'+icon('circle-help',20)+'</button><details class="kp-home-notifications account-dropdown"><summary class="kp-home-tool" aria-label="Notifikasi rekrutmen: '+notifications.length+' tindak lanjut">'+icon('bell',20)+(notifications.length?'<span class="kp-home-notification-dot" aria-hidden="true"></span>':'')+'</summary><div class="kp-home-notification-panel"><header><strong>Notifikasi rekrutmen</strong><span>'+notifications.length+' tindak lanjut</span></header>'+(notifications.length?notifications.slice(0,3).map(c=>'<a href="#/kaprodi/detail/'+esc(c.id)+'"><span>'+icon('user-round',17)+'</span><div><strong>'+esc(c.name)+'</strong><small>'+esc(currentFlow.info(c).label)+'</small></div>'+icon('chevron-right',14)+'</a>').join(''):'<p>Belum ada tindak lanjut untuk Program Studi ini.</p>')+'<a class="kp-home-notification-all" href="#/kaprodi/pelamar">Lihat semua pelamar '+icon('arrow-right',14)+'</a></div></details><label class="k-prodi-switch"><span class="sr-only">Program Studi pratinjau</span><select data-k-program aria-label="Program Studi pratinjau">'+data.programs.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===prodi.id?'selected':'')+'>'+esc(p.shortLabel||p.displayLabel)+'</option>').join('')+'</select></label>'+
        '<details class="kp-account account-dropdown"><summary aria-label="Menu akun '+esc(name)+'"><span class="kp-account-avatar" aria-hidden="true">'+icon('user-round',19)+'</span><span class="kp-account-name">'+esc(name)+'</span>'+icon('chevron-down',14)+'</summary><div class="kp-account-panel"><div class="kp-account-identity"><strong>'+esc(name)+'</strong><small>'+esc(email)+'</small></div><a href="#/lowongan">'+icon('external-link',16)+'Portal pelamar</a><a href="#/sdm/dashboard">'+icon('building-2',16)+'Portal SDM FIT</a><button type="button" data-action="logout">'+icon('log-out',16)+'Keluar dari portal</button></div></details></div></div></header>'+
        '<div class="k-workspace-main"><main class="k-main kp-main" id="main"><div class="kp-contextbar"><nav aria-label="Breadcrumb"><a href="#/kaprodi">Portal Kaprodi</a>'+icon('chevron-right',13)+'<span>'+esc(titleFor(view.route))+'</span></nav><span class="k-demo-tag">Data simulasi</span></div>'+body+'<footer class="k-page-footer"><span>rekrutFIT · Fakultas Ilmu Terapan</span><span>Pratinjau · Perubahan tersimpan selama sesi ini.</span></footer></main></div>'+
        '<dialog class="k-dialog" id="kaprodi-dialog" aria-labelledby="k-dialog-title"></dialog></div>';
    }
    function shell(body) {
      if (isSDMRoute()) return sdm.layout(body, sdmMenu(view.route), sdmNav);
      const active=view.route==='kaprodi/dashboard'?'kaprodi':view.route.startsWith('kaprodi/lowongan/')?'kaprodi/lowongan':view.route.startsWith('kaprodi/administrasi/')?'kaprodi/administrasi':view.route.startsWith('kaprodi/penilaian/')?'kaprodi/penilaian':view.route.startsWith('kaprodi/jadwal/')?'kaprodi/jadwal':view.route.startsWith('kaprodi/detail/')?'kaprodi/pelamar':view.route;
      return kaprodiShell(body,view.route.startsWith('kaprodi/progres/')?'kaprodi/pelamar':active);
    }
    function heading(title,desc) {
      return '<header class="k-heading"><h1 tabindex="-1">'+title+'</h1><p>'+desc+'</p></header>';
    }
    function matches(c) {
      return (view.filter==='all'||view.filter==='action'&&ready(c)||view.filter==='done'&&done(c)) &&
        (view.job==='all'||c.jobId===view.job) &&
        (!view.query||[c.name,c.major,shortJob(c)].join(' ').toLowerCase().includes(view.query.toLowerCase()));
    }
    function candidateScore(c) {
      const evaluated = evaluationOf(c);
      const record = c.workflow.microteachingResult || (evaluated.received ? evaluated : c.workflow.kaprodiAssessment);
      if (!record) return '—';
      return formRubric ? formRubric.scoreText(record) : Number(record.total).toFixed(1) + ' / 100';
    }
    function candidateTable(list) {
      if(!list.length) return '<div class="k-empty">'+icon('clipboard-check',30)+'<h3>'+((view.query||view.job!=='all')?'Pelamar tidak ditemukan':view.filter==='action'?'Semua peninjauan sudah selesai':'Belum ada pelamar')+'</h3><p>'+((view.query||view.job!=='all')?'Coba nama atau bidang lainnya.':'Pilih Semua pelamar untuk melihat status lainnya.')+'</p>'+button('Lihat semua pelamar','reset-filters','',true)+'</div>';
      return '<div class="k-table-wrap"><table class="k-table"><thead><tr><th>Pelamar</th><th>Bidang mengajar</th><th>Status</th><th>Nilai seleksi</th><th><span class="sr-only">Tindakan</span></th></tr></thead><tbody>'+
        list.map(c=>'<tr><td><a class="k-person" href="#/kaprodi/detail/'+c.id+'">'+avatar(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+c.education+' · '+esc(c.major)+'</small></span></a></td>'+
          '<td>'+esc(shortJob(c))+'</td><td>'+phaseBadge(c)+'</td><td><span class="k-row-score">'+(currentFlow.isCurrent(c)?esc(candidateScore(c)):(completeRatings(c)?score(c)+'<small>/100</small>':'<span class="k-muted">—</span>'))+'</span></td>'+
          '<td><a class="k-row-action '+(ready(c)?'primary':'')+'" href="#/kaprodi/detail/'+c.id+'">'+(ready(c)?'Tinjau':currentFlow.isCurrent(c)&&phase(c)==='accepted'&&!window.FIT_APPLICANT_POLICY.projection(c.workflow,jobOf(c)?.programId).terminal?'Pantau progres':'Lihat')+icon('arrow-right',14)+'</a></td></tr>').join('')+'</tbody></table></div>';
    }
    function applicants() {
      const candidates = all();
      const list = candidates.filter(matches).sort((a,b)=>Number(ready(b))-Number(ready(a)));
      const tabs = [['action','Perlu ditinjau',candidates.filter(ready).length],['all','Semua pelamar',candidates.length],['done','Seleksi selesai',candidates.filter(done).length]];
      return shell(heading('Pelamar Program Studi',window.FIT_DIRECT_RECRUITMENT?'Lamaran terlihat sejak dikirim. Tunggu persetujuan administrasi SDM sebelum menjadwalkan microteaching dan menerbitkan hasil.':'Review kandidat yang administrasinya telah disetujui SDM, kelola microteaching, dan umumkan hasil akhir seleksi.')+
        '<section class="k-panel k-list-panel"><div class="k-list-tabs" aria-label="Filter pelamar">'+tabs.map(([v,label,count])=>'<button type="button" data-k-action="filter" data-filter="'+v+'" aria-pressed="'+(view.filter===v)+'" class="'+(view.filter===v?'active':'')+'">'+label+'<span>'+count+'</span></button>').join('')+'</div>'+
        '<form class="k-search-toolbar" data-k-form="search"><label>'+icon('search',18)+'<input type="search" name="query" placeholder="Cari nama pelamar..." aria-label="Cari pelamar" value="'+esc(view.query)+'"></label>'+
        '<select name="job" aria-label="Filter bidang mengajar"><option value="all">Semua bidang</option>'+jobs.map(j=>'<option value="'+j.id+'" '+(view.job===j.id?'selected':'')+'>'+esc(j.title.replace(/^Dosen /,''))+'</option>').join('')+'</select><button type="submit" class="k-btn secondary">Cari</button></form>'+
        candidateTable(list)+'<div class="k-list-footer">'+list.length+' pelamar ditampilkan<span>'+esc(prodi.officialName)+'</span></div></section>');
    }
    function candidateProfile(c) {
      const verified = approved(c.workflow,'documents');
      const jadChoice=c.workflow.applicant?.jadDocumentChoice??c.jadDocumentChoice;
      const requiredJad=jadChoice==='yes'||jadChoice!=='no'&&window.FIT_APPLICANT_POLICY.requiresJad(c.workflow.applicant?.jad||c.jad);
      const absentJad=jadChoice==='no'?'Tidak dilampirkan · pelamar memilih Tidak':requiredJad?'Belum diunggah · wajib':'Tidak diperlukan · belum memiliki JAD';
      const submittedDocuments=c.workflow.applicant?.docs||c.documents||[];
      const documents=[['cv','CV & pengalaman',0],['ijazah','Ijazah terakhir',1],['transkrip','Transkrip nilai',2],...(submittedDocuments[3]?[['support','Sertifikat / portofolio',3]]:[]),['jad','SK Jabatan Akademik Dosen',4],['ktp','KTP',5],['npwp','NPWP',6],['bank','Buku tabungan',7],['applicationLetter','Surat lamaran',8],['toefl','Sertifikat TOEFL',9],['photo','Pas foto berlatar merah',10],...(c.workflow.revisionFile?[['revision','Berkas perbaikan',null]]:[]),...(c.workflow.revisionAttachment?[['revisionAttachment','Dokumen pendukung perbaikan',null]]:[])];
      const portfolio=/^https?:\/\//i.test(c.portfolio||'')?'<a href="'+esc(c.portfolio)+'" target="_blank" rel="noopener noreferrer">'+esc(c.portfolio)+'</a>':esc(c.portfolio||'Belum diisi');
      return panel('Profil & berkas','Data dan dokumen yang dikirim pada lamaran ini.',
        '<div class="k-panel-body"><dl class="k-profile-grid">'+[
          ['Email',c.email],['Nomor telepon',c.phone],['Domisili',c.city],
          ['Pendidikan terakhir',c.education+' · '+c.major],['Jabatan Akademik Dosen (JAD)',window.FIT_APPLICANT_POLICY.jadLabel(c.jad||c.workflow.applicant?.jad)],['Kepemilikan berkas JAD',jadChoice==='yes'?'Ya · memiliki berkas':jadChoice==='no'?'Tidak · tanpa berkas':'Belum dicatat'],['Status pengalaman mengajar',c.experienceStatus||c.workflow.applicant?.experienceStatus||(typeof c.experience==='number'?'Memiliki pengalaman mengajar':'Belum memiliki pengalaman mengajar')],['Pengalaman / proyek',typeof c.experience==='number'?c.experience+' tahun':c.experience||'Belum memiliki pengalaman mengajar'],
          ['Institusi pendidikan',c.institution],['Keahlian pelamar',c.expertise],['Lowongan yang dilamar',jobOf(c)?.title||shortJob(c)]
        ].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value||'Belum diisi')+'</dd></div>').join('')+'<div><dt>Portofolio</dt><dd>'+portfolio+'</dd></div></dl>'+
        '<div class="k-document-list">'+documents.map(([id,title,index])=>{
          const file=id==='revision'?c.workflow.revisionFile:id==='revisionAttachment'?c.workflow.revisionAttachment:submittedDocuments[index];
          return '<div><span class="k-file-icon">'+icon('file-text',19)+'</span><strong>'+esc(title)+'<small>'+esc(file?.name||(id==='jad'?absentJad:[3,7].includes(index)?'Belum diunggah · opsional':'Belum diunggah · wajib'))+'</small></strong>'+(file?'<button type="button" data-k-action="document" data-id="'+esc(c.id)+'" data-document="'+id+'" class="k-document-action" aria-label="Lihat '+esc(title)+'">Lihat '+icon('arrow-up-right',14)+'</button>':'')+'</div>';
        }).join('')+'</div></div>',
        badge(currentFlow.isCurrent(c)?(verified?'Administrasi disetujui SDM':c.workflow.sdmReview?.status==='rejected'?'Tidak lolos administrasi SDM':c.workflow.sdmReview?.status==='revision'?'Perlu perbaikan berkas':'Menunggu pemeriksaan SDM'):(verified?'Terverifikasi SDM':'Menunggu SDM'),verified?'green':c.workflow.sdmReview?.status==='rejected'?'red':'slate'));
    }
    function assessmentContent(c) {
      const complete = completeRatings(c);
      return panel('Nilai penilai SDM','Penilaian dekan/profesor dicatat oleh Admin SDM.',
        '<div class="k-panel-body"><div class="k-reviewer-cards">'+reviewers.map((r,i)=>{
          const submitted = approved(c.workflow,'reviewer-'+(i+1));
          return '<div><span class="k-reviewer-label">Penilai '+(i+1)+' · '+esc(c.workflow.assessorRoles?.[i]||r.role)+'</span><strong>'+esc(c.workflow.assessorNames?.[i]||r.name)+'</strong><b>'+(
            submitted?totalScore(c.ratings[i]).toFixed(1):'—')+'<small>/100</small></b><small class="k-score-provenance">'+
            (submitted?'Diinput: Admin SDM · '+api.formatTime(c.workflow.approvals['reviewer-'+(i+1)].at):'Menunggu input SDM')+'</small></div>';
        }).join('')+'</div><div class="k-score-total"><span>Nilai akhir kedua penilai</span><strong>'+(complete?score(c):'—')+'<small>/100</small></strong></div>'+
        '<details class="k-score-details"><summary>Lihat rincian nilai '+icon('chevron-down',15)+'</summary><div class="k-table-wrap"><table class="k-table k-score-table"><thead><tr><th>Aspek</th><th>Bobot</th><th>Penilai 1</th><th>Penilai 2</th></tr></thead><tbody>'+
        rubric.map(([label,weight],idx)=>'<tr><td>'+label+'</td><td>'+weight+'%</td>'+[0,1].map(i=>'<td>'+(approved(c.workflow,'reviewer-'+(i+1))?c.ratings[i][idx]:'—')+'</td>').join('')+'</tr>').join('')+
        '</tbody></table></div></details></div>',badge(complete?'Nilai lengkap':'Belum lengkap',complete?'green':'amber'));
    }
    function savedDecision(c) {
      const a = c.workflow;
      if(approved(a,'recommendation')) return a.approvals.recommendation;
      if(['revision','rejected'].includes(a.approvals.qualification.status)) return a.approvals.qualification;
      if(approved(a,'qualification')) return a.approvals.qualification;
      return null;
    }
    function decisionCard(c){
      if(currentFlow.isCurrent(c))return currentActions(c);
      return panel('Arsip keputusan','', '<div class="k-panel-body">'+currentNote('Rekaman hanya untuk ditinjau','Gunakan alur aktif pemeriksaan administrasi SDM, review kandidat, microteaching, dan hasil akhir Kaprodi.')+'</div>');
    }
    function currentNote(title,text,tone=''){
      return '<div class="sdm-note '+tone+'"><span>'+icon(tone==='success'?'circle-check':'info',19)+'</span><div><strong>'+esc(title)+'</strong><p>'+esc(text)+'</p></div></div>';
    }
    function currentField(label,name,value='',opts={}){
      return '<label class="k-field"><span>'+esc(label)+'</span>'+(opts.textarea?'<textarea name="'+esc(name)+'" rows="3" maxlength="1500" '+(opts.required?'required':'')+'>'+esc(value)+'</textarea>':opts.options?'<select name="'+esc(name)+'" '+(opts.required?'required':'')+'>'+opts.options.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(value)===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input name="'+esc(name)+'" type="'+(opts.type||'text')+'" value="'+esc(value)+'" '+(opts.required?'required':'')+' '+(opts.extra||'')+'>')+(opts.hint?'<small>'+esc(opts.hint)+'</small>':'')+'</label>';
    }
    function currentForm(c,operation,title,body,label){
      return panel(title,'Tindakan ini memperbarui rekaman lamaran yang sama pada ketiga portal.','<form class="k-panel-body k-management-review" data-k-form="current-workflow" data-operation="'+operation+'" data-id="'+esc(c.id)+'">'+body+'<p class="k-form-error" data-k-error role="alert"></p><button type="submit" class="k-btn full">'+esc(label)+'</button></form>');
    }
    const currentConfirm=text=>'<label class="k-review-confirm"><input type="checkbox" name="confirmed" required><span>'+esc(text)+'</span></label>';
    function currentTimeline(c){
      const info=currentFlow.info(c),publicState=window.FIT_APPLICANT_POLICY.projection(c.workflow,jobOf(c)?.programId),complete=publicState.terminal&&!publicState.rejected,stopped=publicState.rejected;
      return panel('Alur rekrutmen bersama','Tahap pelamar mengikuti tindakan Prodi, pelamar, dan SDM FIT.','<div class="k-panel-body"><ol class="cf-timeline">'+window.FIT_APPLICANT_POLICY.steps.map((step,i)=>'<li class="'+(complete||i<info.publicIndex?'done':i===info.publicIndex?(stopped?'stopped':'current'):'')+'"><span>'+(complete||i<info.publicIndex?icon('check',14):i+1)+'</span><div><strong>'+esc(step.title)+'</strong><p>'+(i===info.publicIndex?esc(info.label):complete||i<info.publicIndex?'Selesai':stopped?'Tidak dijalankan':esc(step.detail))+'</p></div></li>').join('')+'</ol></div>');
    }
    function currentSelectionSummary(c){
      const a=c.workflow,s=a.schedule;
      if(!s)return currentFlow.phase(c)==='schedule'?panel('Jadwal seleksi Kaprodi','','<div class="k-panel-body">'+currentNote('Administrasi disetujui SDM','Kaprodi dapat menetapkan jadwal microteaching. Undangan tampil pada kalender pelamar.')+'</div>'):'';
      const request=a.scheduleRequest;
      const facts=[['Jenis seleksi',s.kind==='interview'?'Wawancara':'Microteaching'],['Tanggal',s.date],['Waktu',s.time+'–'+s.endTime+' WIB'],['Lokasi / tautan',s.location],['Arahan Kaprodi',s.note||'Ikuti undangan seleksi.'],['Kehadiran pelamar',a.microConfirmed?'Sudah dikonfirmasi':'Menunggu konfirmasi'],['Materi seleksi',s.requiresMaterial===false?'Tidak diwajibkan untuk wawancara':a.material?.name||'Belum diunggah'],['Pelaksanaan',a.microCompleted?'Sudah dicatat selesai oleh Kaprodi':'Menunggu pelaksanaan dan pencatatan Kaprodi']];
      if(request)facts.push(['Usulan perubahan',request.time?.replace('T',' ')+' WIB'],['Alasan pelamar',request.reason||request.note||'Belum tersedia'],['Tanggapan Kaprodi',request.status==='approved'?'Disetujui · undangan terbaru sudah diterbitkan':request.status==='declined'?'Belum disetujui · jadwal semula tetap berlaku':'Menunggu tinjauan Kaprodi']);
      if(request?.decisionNote)facts.push(['Catatan tanggapan',request.decisionNote]);
      const calendarPreview=selectionCalendar?'<div class="cf-shared-calendar" data-k-applicant-calendar="'+esc(c.id)+'"><div class="cf-calendar-sync">'+icon('calendar-check',19)+'<div><strong>Kalender pelamar sudah diperbarui</strong><p>Tanggal, waktu, lokasi, dan arahan berikut otomatis tampil pada kalender pelamar ini.</p></div></div>'+selectionCalendar.render({id:'staff-'+c.id,schedule:s,confirmed:!!a.microConfirmed,completed:!!a.microCompleted,isDemo:!!c.demo||!!c.sample})+'</div>':'';
      return panel('Jadwal & kesiapan seleksi','Mengikuti undangan dan tanggapan pelamar pada rekaman yang sama.','<div class="k-panel-body">'+calendarPreview+'<dl class="cf-selection-summary">'+facts.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl></div>');
    }
    const sheetTitle = slot => slot === 2 ? 'Penilai II' : 'Penilai I';
    const conclusionText = entry => entry.outcome === 'referred' ? 'Direkomendasikan ke prodi ' + entry.targetProgram :
      formRubric.conclusions[entry.outcome] || ({held:'Cadangan'}[entry.outcome] || '—');
    function candidateEducation(c) {
      return [c.workflow.applicant?.education || c.education, c.workflow.applicant?.major || c.major].filter(Boolean).join(' · ') || 'Belum diisi';
    }
    function candidateProgram(c) {
      const job = jobOf(c);
      return data.programs.find(p => p.id === job?.programId)?.officialName || job?.officialName || 'Belum diisi';
    }
    function rubricTable(cell, name) {
      let index = 0;
      const groups = formRubric.sections.map(section => {
        const rows = section.criteria.map((label, i) => {
          const control = cell(index++, label);
          return '<tr><th scope="row"><span class="kp-rubric-number">' + (i + 1) + '.</span>' + esc(label) + '</th><td>' + control + '</td></tr>';
        }).join('');
        return '<tbody><tr class="kp-rubric-section"><th scope="rowgroup" colspan="2">' + esc(section.label) + '</th></tr>' + rows + '</tbody>';
      }).join('');
      return '<table class="kp-rubric-table"><caption class="sr-only">' + esc(name) + '</caption><thead><tr><th scope="col">Kriteria penilaian</th><th scope="col">Nilai</th></tr></thead>' + groups + '</table>';
    }
    function assessmentTotal(record, count = 1) {
      const multi = count > 1;
      if (record && record.rubricVersion !== formRubric.version)
        return '<div class="kp-assessment-total"><span>Nilai akhir berbobot · rubrik sebelumnya</span><strong>' + esc(formRubric.scoreText(record)) + '</strong></div>';
      const sum = Number.isFinite(record?.sum) ? record.sum.toLocaleString('id-ID') : '—';
      return '<div class="kp-rubric-totals" aria-live="polite"><div><span>' + (multi ? 'Rata-rata jumlah nilai' : 'Jumlah nilai') +
        '</span><strong><output data-k-score-sum>' + esc(sum) + '</output><small> / 55</small></strong></div><div><span>' +
        (multi ? 'Rata-rata kedua penilai' : 'Nilai rata-rata') + '</span><strong><output data-k-score-total>' +
        esc(formRubric.averageText(record?.total)) + '</output><small> / 5</small></strong></div></div>';
    }
    function sheetDetails(evaluations) {
      return evaluations.filter(item => item.rubricVersion === formRubric.version).map(item =>
        '<details class="kp-rubric-sheet"><summary><span><strong>' + sheetTitle(item.slot) + '</strong> · ' + esc(item.evaluatorName) +
        '</span> <span>' + esc(formRubric.scoreText(item)) + '</span></summary><div>' +
        rubricTable(i => esc(item.values[i]), 'Matriks ' + sheetTitle(item.slot)) + assessmentTotal(item) +
        '<p><strong>Kesimpulan penilai</strong><br>' + esc(conclusionText(item)) + '</p>' +
        (item.note ? '<p><strong>Catatan penilai (nilai tambah)</strong><br>' + esc(item.note) + '</p>' : '') +
        '<small>Bandung, ' + esc(api.formatTime(item.at)) + '</small></div></details>').join('');
    }
    function conclusionFields(c, legend, record) {
      const choices = Object.entries(formRubric.conclusions).map(([value, label]) => {
        const blocked = value === 'approved' && (!record || record.total < 3);
        return '<label><input type="radio" name="outcome" value="' + value + '" data-k-conclusion required' +
          (blocked ? ' disabled' : '') + (!blocked && record?.outcome === value ? ' checked' : '') + '> ' + esc(label) + '</label>';
      }).join('');
      const target = record?.outcome === 'referred', otherPrograms = data.programs.filter(p => p.id !== jobOf(c)?.programId);
      const listId = 'refer-' + esc(c.id) + '-' + (legend === 'Kesimpulan penilai' ? 'sheet' : 'final');
      return '<fieldset class="kp-assessment-outcome"><legend>' + esc(legend) + '</legend>' + choices + '</fieldset>' +
        '<p class="kp-rubric-rule">Pilihan Direkomendasikan memerlukan rata-rata minimal 3,00.</p>' +
        '<label class="k-field" data-k-target-field' + (target ? '' : ' hidden') + '><span>Program studi tujuan rekomendasi</span>' +
        '<input name="targetProgram" maxlength="150" list="' + listId + '" value="' + esc(target ? record.targetProgram : '') +
        '"' + (target ? ' required' : ' disabled') + '></label><datalist id="' + listId + '">' +
        otherPrograms.map(p => '<option value="' + esc(p.officialName || p.displayLabel) + '"></option>').join('') + '</datalist>';
    }
    function scoringSections() {
      let index = 0;
      return formRubric.sections.map((section, sectionIndex) => {
        const rows = section.criteria.map(label => {
          const name = 's' + index++;
          const [title, detail] = label.split(' (');
          const choices = formRubric.scale.map((description, i) => {
            const score = i + 1;
            return `<label class="kp-score-choice" title="${esc(description)}">
              <input type="radio" name="${name}" value="${score}" data-k-score${i === 0 ? ' required' : ''} aria-label="${score} · ${esc(description)}">
              <span aria-hidden="true">${score}</span></label>`;
          }).join('');
          return `<fieldset class="kp-mark-row"><legend class="sr-only">${esc(label)}</legend>
            <div class="kp-mark-layout"><div class="kp-mark-title" aria-hidden="true">${esc(title)}${detail ? '<small>' + esc(detail.slice(0, -1)) + '</small>' : ''}</div>
            <div class="kp-mark-choices">${choices}</div></div></fieldset>`;
        }).join('');
        return `<section class="kp-mark-section"><header><span aria-hidden="true">${icon(sectionIndex === 0 ? 'presentation' : 'messages-square',21)}</span>
          <h3>${esc(section.label)}</h3><small>${section.criteria.length} kriteria</small></header>${rows}</section>`;
      }).join('');
    }
    function scoreForm(c, slot) {
      const first = slot === 1, operation = first ? 'send-result' : 'submit-evaluation';
      const count = formRubric.criteria.length;
      const legend = formRubric.scale.map((label, i) => '<li><b>' + (i + 1) + '</b><span>' + esc(label) + '</span></li>').join('');
      return `<form class="kp-assessment-form kp-score-workbench" data-k-form="current-workflow" data-operation="${operation}" data-id="${esc(c.id)}">
        <input type="hidden" name="slot" value="${slot}">
        <div class="kp-score-layout">
          <div class="kp-sheet-intro"><h2>Lembar ${sheetTitle(slot)}</h2>
            ${currentField('Nama penilai','evaluatorName','',{required:true,extra:'minlength="3" maxlength="100" autocomplete="off"'})}</div>
          <aside class="kp-score-summary" aria-label="Ringkasan penilaian">
            <header>${icon('list-checks',20)}<h3>Ringkasan penilaian</h3></header>
            <div class="kp-progress-line"><span>Kriteria terisi</span><strong><span data-k-score-count>0</span> / ${count}</strong></div>
            <progress value="0" max="${count}" data-k-score-progress aria-label="Kriteria terisi"></progress>
            ${assessmentTotal(null)}
            <p class="kp-summary-hint">Nilai akhir muncul setelah seluruh kriteria terisi.</p>
            <div class="kp-scale-key"><h3>Skala penilaian</h3><ol class="kp-rubric-scale">${legend}</ol></div>
          </aside>
          <div class="kp-score-criteria">${scoringSections()}</div>
          <div class="kp-sheet-decision">
            ${currentField('Catatan penilai (nilai tambah)','note','',{textarea:true})}
            ${conclusionFields(c,'Kesimpulan penilai',null)}
            ${first ? '<p class="kp-rejection-hint">Untuk mengirim hasil tidak direkomendasikan ke SDM, isi alasan minimal 8 karakter pada catatan penilai.</p>' : ''}
            ${!c.workflow.microCompleted && c.workflow.schedule ? '<small>Pengiriman dibuka setelah sesi berakhir pukul ' + esc(c.workflow.schedule.endTime) + ' WIB.</small>' : ''}
            <p class="k-form-error" data-k-error role="alert"></p><div class="kp-rubric-actions">
            ${first ? '<button type="submit" class="k-btn secondary" data-mode="save-sheet">Simpan &amp; lanjut ke Penilai II</button><button type="submit" class="k-btn">' + icon('send',17) + 'Kirim ke SDM</button>'
              : '<button type="submit" class="k-btn">Simpan lembar Penilai II</button>'}</div>
          </div>
        </div></form>`;
    }
    function assessmentForm(c) {
      const evaluated = evaluationOf(c);
      if (!evaluated.received || evaluated.rubricVersion !== formRubric.version) return scoreForm(c, 1);
      const sheets = evaluated.evaluations, a = c.workflow;
      const agreed = sheets.every(item => item.outcome === sheets[0].outcome && item.targetProgram === sheets[0].targetProgram);
      const selected = {...evaluated, outcome:agreed ? sheets[0].outcome : '', targetProgram:agreed ? sheets[0].targetProgram : ''};
      return '<div class="kp-rubric-saved">' + sheetDetails(sheets) + '</div>' +
        (sheets.length === 1 && !a.resultPublishedAt ? '<details class="kp-add-reviewer"><summary>Isi lembar Penilai II</summary>' + scoreForm(c, 2) + '</details>' : '') +
        '<form class="kp-assessment-form kp-final-result" data-k-form="current-workflow" data-operation="send-result" data-id="' + esc(c.id) + '">' +
        assessmentTotal(evaluated, sheets.length) + conclusionFields(c, 'Kesimpulan Kaprodi untuk SDM', selected) +
        currentField('Catatan untuk SDM', 'note', a.kaprodiAssessment?.note ?? (sheets.length === 1 ? sheets[0].note : ''), {textarea:true}) +
        '<p class="kp-rejection-hint">Untuk hasil tidak direkomendasikan, isi alasan minimal 8 karakter.</p>' +
        '<p class="k-form-error" data-k-error role="alert"></p><button type="submit" class="k-btn">Kirim ke SDM</button></form>';
    }
    function assessmentDetail(c, area, phase) {
      const a = c.workflow, result = a.microteachingResult;
      const listName = {administrasi: 'administrasi', penilaian: 'daftar penilaian', jadwal: 'microteaching'}[area];
      const waiting = phase === 'interview' ? currentFlow.sessionIssue(c, 'time') : '';
      let body;
      if (waiting) {
        body = '<div class="kp-assessment-summary"><p>' + esc(waiting) + '</p><a href="#/kaprodi/jadwal/' + esc(c.id) + '">Lihat jadwal microteaching</a></div>';
      } else if (result?.status === 'received' && (phase !== 'held' || result.outcome === 'referred')) {
        const outcome = result.rubricVersion === formRubric.version ? conclusionText(result) : ({approved: 'Lolos', rejected: 'Tidak lolos', held: 'Cadangan'}[result.outcome]);
        body = '<div class="kp-assessment-summary"><p class="kp-assessment-received">' + icon('circle-check', 18) +
          '<strong>Diterima SDM</strong><span>' + esc(api.formatTime(result.receivedAt)) + '</span></p>' + assessmentTotal(result, result.evaluatorCount) + sheetDetails(evaluationOf(c).evaluations) +
          '<dl><dt>Hasil microteaching</dt><dd>' + esc(outcome) + '</dd>' +
          (result.note ? '<dt>Catatan untuk SDM</dt><dd>' + esc(result.note) + '</dd>' : '') + '</dl>' +
          button(icon('download',16) + 'Unduh hasil penilaian','download-assessment','data-id="' + esc(c.id) + '"',true) + '</div>';
      } else {
        body = assessmentForm(c);
      }
      return shell(`<div class="kp-assessment"><a class="k-back-link" href="#/kaprodi/${area}">Kembali ke ${listName}</a>
        <section class="k-panel"><header class="kp-assessment-head"><div class="kp-assessment-title">
          <span class="kp-heading-icon" aria-hidden="true">${icon('clipboard-pen-line',26)}</span><h1 tabindex="-1">Penilaian microteaching</h1></div>
          <dl class="kp-rubric-identity"><div><dt>Calon dosen</dt><dd>${esc(c.name)}</dd></div>
          <div><dt>Bidang mengajar</dt><dd>${esc(shortJob(c))}</dd></div>
          <div><dt>Pendidikan S2/S3</dt><dd>${esc(candidateEducation(c))}</dd></div>
          <div><dt>Prodi</dt><dd>${esc(candidateProgram(c))}</dd></div></dl></header>${body}</section></div>`);
    }
    function currentActions(c){
      const info=currentFlow.info(c),a=c.workflow,p=info.phase;
      if(a.processVersion===3&&['forwarding','administration'].includes(p))return panel('Pemeriksaan administrasi SDM','Kaprodi dapat melihat profil dan berkas pelamar sejak lamaran masuk.','<div class="k-panel-body">'+currentNote('Menunggu persetujuan SDM','Jadwal microteaching baru dapat dibuat setelah SDM menyetujui administrasi. Tidak ada tindakan penerusan berkas yang perlu dilakukan Kaprodi.')+(a.sdmReview?.note?currentNote('Catatan SDM',a.sdmReview.note):'')+'</div>');
      if(p==='review'){
        const names={cv:'CV',ijazah:'Ijazah',transkrip:'Transkrip nilai',ktp:'KTP',suratLamaran:'Surat lamaran',toefl:'Sertifikat TOEFL',pasFoto:'Pas foto',qualification:'Persyaratan administrasi'};
        const checks='<dl class="cf-selection-summary">'+Object.entries(a.sdmReview?.checks||{}).map(([key,value])=>'<div><dt>'+esc(names[key]||key)+'</dt><dd>'+esc(value==='valid'?'Sesuai · diperiksa SDM':value)+'</dd></div>').join('')+'</dl>';
        return currentForm(c,'review-qualification','Tinjau administrasi dari SDM',currentNote('Administrasi telah disetujui SDM','Periksa berkas pelamar dan hasil pemeriksaan SDM di bawah. Konfirmasikan tinjauan sebelum menjadwalkan microteaching.')+currentNote('Catatan pemeriksaan SDM',a.sdmReview?.note||'Administrasi lengkap dan sesuai persyaratan.')+checks+'<input type="hidden" name="outcome" value="approved"><input type="hidden" name="qualification" value="valid">'+currentField('Catatan tinjauan Kaprodi','note','',{textarea:true,hint:'Catatan internal untuk tindak lanjut seleksi Program Studi.'})+currentConfirm('Saya telah mengecek berkas dan administrasi yang sudah diperiksa SDM serta memastikan kandidat sesuai kebutuhan Prodi.'),'Konfirmasi tinjauan & lanjutkan');
      }
      if(p==='schedule'||p==='interview'){
        const s=a.schedule||{},today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
        const form=currentForm(c,'schedule',a.schedule?'Perbarui jadwal microteaching':'Tentukan jadwal microteaching',currentNote('Otomatis masuk ke kalender pelamar','Satu kali generate akan menerbitkan undangan dan mengisi kalender pelamar ini. Perubahan jadwal juga langsung memperbarui kalender yang sama.')+(a.processVersion===3?'<input type="hidden" name="kind" value="microteaching">':currentField('Jenis seleksi','kind',s.kind||'microteaching',{required:true,options:[['microteaching','Microteaching'],['interview','Wawancara']]}))+'<div class="k-field-grid">'+currentField('Tanggal','date',s.date||'',{type:'date',required:true,extra:'min="'+today+'"'})+currentField('Mulai · WIB','time',s.time||'',{type:'time',required:true})+currentField('Selesai · WIB','endTime',s.endTime||'',{type:'time',required:true})+'</div>'+currentField('Ruang / tautan pertemuan','location',s.location||'',{required:true,extra:'minlength="5" maxlength="180"'})+currentField('Arahan seleksi','note',s.note||'',{textarea:true,hint:a.processVersion===3?'Tuliskan topik atau arahan materi microteaching.':'Materi diwajibkan untuk microteaching. Wawancara tidak mewajibkan materi.'}),a.schedule?'Perbarui jadwal pelamar':'Terbitkan jadwal microteaching');
        if(p==='schedule')return form;
        const status=currentNote(a.microConfirmed?'Pelamar mengonfirmasi hadir':'Menunggu konfirmasi pelamar',a.schedule.requiresMaterial===false?'Seleksi berupa wawancara; materi tidak diwajibkan.':a.material?'Materi microteaching: '+a.material.name:'Pelamar perlu mengunggah materi microteaching.');
        const request=a.scheduleRequest&&!a.scheduleRequest.status?currentForm(c,'resolve-schedule-request','Tanggapi permohonan perubahan jadwal',currentNote('Permohonan pelamar','Usulan: '+(a.scheduleRequest.time?.replace('T',' ')||'Belum tersedia')+' WIB. Alasan: '+(a.scheduleRequest.reason||a.scheduleRequest.note||'Belum tersedia')+'. Terbitkan perubahan tanggal atau waktu pada formulir jadwal untuk menyetujui, atau kirim tanggapan untuk mempertahankan undangan semula.')+'<input type="hidden" name="outcome" value="declined">'+currentField('Tanggapan untuk pelamar','note','',{textarea:true,required:true,hint:'Minimal 8 karakter. Jadwal awal tetap berlaku setelah tanggapan dikirim.'}),'Pertahankan jadwal & kirim tanggapan'):'';
        return status+request+form+currentForm(c,'complete-interview','Catat pelaksanaan seleksi',currentNote('Setelah sesi berakhir','Selesaikan pencatatan hanya setelah sesi berlangsung, kehadiran dikonfirmasi, dan materi wajib tersedia.')+currentField('Catatan pelaksanaan','note','',{textarea:true})+currentConfirm(a.processVersion===3?'Saya memastikan microteaching telah selesai dilaksanakan.':'Saya memastikan wawancara / microteaching telah selesai dilaksanakan.'),'Catat seleksi selesai');
      }
      if(a.processVersion===3&&(p==='assessment'||p==='held')){
        return a.microteachingResult?.outcome === 'referred' ? '' : panel('Penilaian microteaching', '', assessmentForm(c));
      }
      if(p==='assessment'||p==='held'){
        const saved=a.kaprodiAssessment;
        return currentForm(c,'publish-result',p==='held'?'Tindak lanjut pelamar cadangan':'Umumkan hasil seleksi',currentNote('Hasil seleksi Program Studi','Hasil seleksi ditetapkan Kaprodi. Pelamar yang lolos dilanjutkan ke administrasi SDM untuk PKS dan pemberitahuan kode dosen. Nilai dan pertimbangan internal tetap berada pada portal staf.')+currentField('Hasil seleksi','outcome','',{required:true,options:[['','Pilih hasil'],['approved','Lolos seleksi → lanjut administrasi SDM'],['held','Cadangan / menunggu keputusan lanjutan'],['rejected','Tidak lolos seleksi']]})+currentField('Referensi keputusan','reference',a.selectionReference||'',{required:true,extra:'minlength="4" maxlength="120"'})+'<details class="sdm-edit-details"><summary>Nilai rubrik internal (opsional)</summary><div class="sdm-rubric">'+rubric.map(([label,weight],i)=>currentField(label+' · '+weight+'%','s'+i,saved?.values?.[i]??'',{type:'number',extra:'min="0" max="100" step="1"'})).join('')+'</div><p class="cf-form-help">Jika menggunakan rubrik, lengkapi keempat nilai 0–100.</p></details>'+currentField('Catatan hasil','note','',{textarea:true,hint:'Wajib minimal 8 karakter untuk cadangan atau penolakan.'}),'Terbitkan hasil seleksi');
      }
      return panel('Tindak lanjut berikutnya','', '<div class="k-panel-body">'+currentNote(info.owner==='SDM FIT'?'Diteruskan ke SDM FIT':info.owner==='Pelamar'?'Menunggu pelamar':window.FIT_APPLICANT_POLICY.projection(a).terminal?'Proses selesai':'Status proses',info.instructions,info.phase==='accepted'?'success':'')+(a.revisionNote?currentNote('Catatan perbaikan',a.revisionNote):'')+(a.rejectionStage==='administration'&&a.rejectionNote?currentNote('Alasan tidak lolos administrasi SDM',a.rejectionNote):'')+(a.selectionNote?currentNote('Catatan hasil seleksi',a.selectionNote):'')+'</div>');
    }
    function currentDetail(c){
      const info = currentFlow.info(c), a = c.workflow, area = view.route.split('/')[1];
      const sent = ['accepted', 'rejected'].includes(info.phase) && a.rejectionStage !== 'administration' && a.microteachingResult?.status === 'received';
      if (a.processVersion === 3 && ['administrasi', 'penilaian', 'jadwal'].includes(area) &&
        (['assessment', 'held'].includes(info.phase) || sent || area === 'administrasi' && info.phase === 'interview')) {
        return assessmentDetail(c, area, info.phase);
      }
      const events=(a.history||[]).map(h=>({...h,name:c.name,id:c.id}));
      return shell('<a class="k-back-link" href="#/kaprodi/pelamar">'+icon('arrow-left',16)+'Kembali ke pelamar</a><section class="k-candidate-hero">'+avatar(c,true)+'<div><h1 tabindex="-1">'+esc(c.name)+'</h1><p>'+esc(shortJob(c))+' · '+esc(c.email)+'</p><small>'+(c.demo||c.sample?'Data contoh · ':'')+'Lamaran baru dosen LB</small></div>'+phaseBadge(c)+'</section><section class="sdm-case-context"><div><small>TAHAP LAMARAN</small><strong>'+esc(info.label)+'</strong><p class="cf-stage-count">Tahap '+(info.publicIndex+1)+' dari '+window.FIT_APPLICANT_POLICY.steps.length+'</p></div><div><small>PENANGGUNG JAWAB</small><strong>'+esc(info.owner)+'</strong><p>'+esc(info.instructions)+'</p></div></section><div class="cf-role-grid"><div><strong>Program Studi</strong><p>Buka lowongan, tinjau administrasi dari SDM, laksanakan microteaching, lalu kirim hasil penilaian kepada SDM.</p></div><div><strong>Pelamar</strong><p>Kirim lamaran, ikuti microteaching, lalu lihat hasil, jadwal tanda tangan PKS, dan kode dosen.</p></div><div><strong>SDM FIT</strong><p>Periksa dan setujui administrasi. Siapkan tanda tangan PKS bagi pelamar yang lolos, lalu beritahukan kode dosen.</p></div></div><div class="k-detail-grid"><div class="k-stack">'+candidateProfile(c)+(a.microteachingResult?.status==='received'?panel('Hasil penilaian telah dikirim ke SDM','Laporan penilaian diterima pada portal SDM.','<div class="k-panel-body">'+currentNote('Diterima SDM FIT',api.formatTime(a.microteachingResult.receivedAt),'success')+'</div>'):'')+currentTimeline(c)+currentSelectionSummary(c)+(a.processVersion===3&&(evaluationOf(c).received||a.kaprodiAssessment)?assessmentReport(c):a.kaprodiAssessment?panel('Penilaian internal Prodi','Nilai ini tidak ditampilkan kepada pelamar.','<div class="k-panel-body"><strong>'+esc(Number(a.kaprodiAssessment.total||0).toFixed(1))+' / 100</strong><p>'+esc(a.kaprodiAssessment.note||'')+'</p></div>'):'')+(events.length?panel('Riwayat proses bersama','',activityList(events)):'')+'</div><aside class="k-stack">'+currentActions(c)+'</aside></div>');
    }
    function evaluationOf(c){
      return window.FIT_APPLICANT_POLICY.microEvaluation?.(c.workflow)||{received:false,evaluations:[],values:[],total:0};
    }
    function assessmentReport(c){
      const a=c.workflow,e=evaluationOf(c),r=e.received?e:a.kaprodiAssessment;
      if(!r)return '';
      if (r.rubricVersion === formRubric.version) {
        const final = a.microteachingResult;
        return panel('Hasil penilaian microteaching', '', '<div class="k-panel-body">' + sheetDetails(e.evaluations) +
          assessmentTotal(r, e.evaluations.length) + (final ? '<p><strong>Kesimpulan Kaprodi</strong><br>' + esc(conclusionText(final)) + '</p>' : '') +
          button(icon('download',16)+'Unduh hasil penilaian','download-assessment','data-id="'+esc(c.id)+'"',true) + '</div>');
      }
      const contributors=e.evaluations.map(item=>'<article class="k-evaluation-person"><span class="k-reviewer-label">'+esc(window.FIT_APPLICANT_POLICY.evaluatorRoles?.[item.role]||'Kaprodi')+'</span><strong>'+esc(item.evaluatorName)+'</strong><b>'+Number(item.total).toFixed(1)+'<small>/100</small></b><small>'+esc(api.formatTime(item.at))+'</small><p>'+esc(item.note||'Tidak ada catatan tambahan.')+'</p></article>').join('');
      return panel('Hasil penilaian microteaching','Rubrik dan hasil microteaching yang dicatat oleh Kaprodi.','<div class="k-panel-body">'+(contributors?'<div class="k-evaluation-people">'+contributors+'</div>':'')+'<div class="k-table-wrap"><table class="k-table"><thead><tr><th>Aspek</th><th>Bobot</th><th>Nilai'+(e.evaluations.length>1?' rata-rata':'')+'</th></tr></thead><tbody>'+rubric.map(([label,weight],i)=>'<tr><td>'+esc(label)+'</td><td>'+weight+'%</td><td>'+esc(Number(r.values[i]).toFixed(1))+'</td></tr>').join('')+'</tbody></table></div><div class="k-score-total"><span>'+ (e.evaluations.length>1?'Rata-rata nilai akhir':'Nilai akhir')+'</span><strong>'+Number(r.total).toFixed(1)+'<small>/100</small></strong></div>'+(a.selectionNote?'<p><strong>Catatan Kaprodi:</strong> '+esc(a.selectionNote)+'</p>':'')+button(icon('download',16)+'Unduh hasil penilaian','download-assessment','data-id="'+esc(c.id)+'"',true)+'</div>');
    }
    function downloadAssessment(c){
      if(!c)return;
      const a=c.workflow,e=evaluationOf(c),r=e.received?e:a.kaprodiAssessment;
      if(!r)return;
      const cell = value => {
        let text = String(value ?? '');
        if (typeof value === 'string' && /^[\s]*[=+@-]/.test(text)) text = "'" + text;
        return '"' + text.replaceAll('"', '""') + '"';
      };
      let rows;
      if (r.rubricVersion === formRubric.version) {
        rows = [['Form Penilaian Microteaching Calon Dosen LB Universitas Telkom'], ['Nama calon dosen',c.name],
          ['Pendidikan S2/S3',candidateEducation(c)], ['Prodi',candidateProgram(c)], ['Lowongan',shortJob(c)]];
        for (const item of e.evaluations) {
          rows.push([], [sheetTitle(item.slot),item.evaluatorName], ['Tanggal penilaian',api.formatTime(item.at)], ['No.', 'Kriteria penilaian', 'Nilai']);
          let index = 0;
          for (const section of formRubric.sections) {
            rows.push([section.label]);
            section.criteria.forEach((label,i) => rows.push([i+1,label,item.values[index++]]));
          }
          rows.push(['Jumlah nilai',item.sum], ['Nilai rata-rata',formRubric.averageText(item.total)],
            ['Catatan penilai (nilai tambah)',item.note], ['Kesimpulan penilai',conclusionText(item)]);
        }
        if (e.evaluations.length > 1) rows.push([], ['Rata-rata kedua penilai',formRubric.averageText(r.total)]);
        if (a.microteachingResult) rows.push(['Kesimpulan Kaprodi',conclusionText(a.microteachingResult)], ['Catatan untuk SDM',a.microteachingResult.note]);
      } else rows=[['Penilaian microteaching rekrutFIT'],['Pelamar',c.name],['Lowongan',shortJob(c)],['Jadwal',a.schedule?.date||'',a.schedule?.time||''],...e.evaluations.flatMap(item=>[['Penilai',window.FIT_APPLICANT_POLICY.evaluatorRoles?.[item.role]||'Kaprodi',item.evaluatorName],['Dikirim',item.at],['Catatan penilai',item.note]]),['Aspek','Bobot (%)','Nilai'],...rubric.map(([label,weight],i)=>[label,weight,r.values[i]]),['Nilai akhir','',r.total],['Hasil',{approved:'Lolos',held:'Cadangan',rejected:'Tidak lolos'}[a.selectionOutcome]||'Menunggu keputusan Kaprodi'],['Catatan Kaprodi',a.selectionNote||'']];
      const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),anchor=document.createElement('a');
      anchor.href=url;anchor.download='Penilaian_microteaching_'+c.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'.csv';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    function evaluationSimulation(id){
      return id?detail(id):management.render('kaprodi/penilaian');
    }
    function archivedDetail(c){
      return shell('<a class="k-back-link" href="#/kaprodi/pelamar">'+icon('arrow-left',16)+'Kembali ke pelamar</a>'+heading(esc(c.name),'Arsip pratinjau alur sebelumnya')+currentNote('Arsip hanya untuk ditinjau','Rekaman ini tidak memakai alur administrasi SDM dan seleksi Kaprodi yang aktif. Tidak ada keputusan atau tindakan penerimaan dari arsip ini.')+candidateProfile(c));
    }
    function detail(id) {
      const c=find(id);if(!c)return notFound();
      return currentFlow.isCurrent(c)?currentDetail(c):archivedDetail(c);
    }
    function activityList(events) {
      return '<ul class="k-activity-list">'+[...events].sort((a,b)=>b.at.localeCompare(a.at)).map(h=>
        '<li><span class="k-activity-dot">'+icon('check',13)+'</span><div><a href="#/kaprodi/detail/'+h.id+'">'+esc(h.name)+'</a><strong>'+esc(h.title)+'</strong><p>'+esc(h.note)+'</p><small>'+api.formatTime(h.at)+'</small></div></li>').join('')+'</ul>';
    }
    function historyPage() {
      const events = all().flatMap(c=>c.workflow.history.filter(h=>h.actor==='Kaprodi').map(h=>({...h,name:c.name,id:c.id})));
      return shell(heading('Riwayat keputusan','Telaah dan persetujuan yang sudah Anda berikan.')+
        panel('Keputusan Kaprodi','',events.length?activityList(events):'<div class="k-empty">'+icon('history',30)+'<h3>Belum ada keputusan</h3><p>Keputusan yang disimpan akan muncul di sini.</p></div>',badge(events.length+' keputusan')));
    }
    function notFound() {
      return shell('<div class="k-empty"><h1>Pelamar tidak ditemukan</h1><p>Kembali ke daftar untuk memilih pelamar.</p><a class="k-btn secondary" href="#/kaprodi">Lihat pelamar</a></div>');
    }
    function render(route) {
      view.route = route;
      jobs=(api.openings||data.openings).filter(j=>route.startsWith('sdm/')||route==='sdm'?view.sdmProgram==='all'||j.programId===view.sdmProgram:j.programId===prodi.id);
      if(route.startsWith('kaprodi/simulasi-penilaian')){const parts=route.split('/');return evaluationSimulation(parts[2],parts[3]==='penilai');}
      if(isSDMRoute())return sdm.render(sdm.handles(route)?route:'sdm/pelamar');
      if(management.handles(route))return management.render(route);
      const parts = route.split('/');
      if(parts[1]==='detail'||parts[1]==='progres') return detail(parts[2]);
      if(route==='kaprodi/aktivitas') return historyPage();
      // Previous navigation links remain usable, with management views retired.
      if(route==='kaprodi/pelamar') return applicants();
      return notFound();
    }
    function decisionNote(values,kind) {
      const defaults = {
        qualification:'Kualifikasi akademik dan keahlian dinilai sesuai kebutuhan Prodi.',
        recommendation:'Profil dan hasil kedua penilai mendukung rekomendasi mengajar.'
      };
      return String(values.note||'').trim()||defaults[kind];
    }
    function validateDecision(id,values,kind) {
      if(!canKaprodiAct())return 'Keputusan Kaprodi dilakukan dari akun Portal Kaprodi.';
      const c = find(id);
      if(!c) return 'Pelamar tidak ditemukan.';
      return 'Gunakan alur aktif administrasi SDM dan seleksi Kaprodi. Rekaman lama hanya dapat ditinjau.';
      if(kind==='qualification')return 'Gunakan checklist administrasi, simpan draf, lalu kirim hasil ke SDM.';
      if(!qualificationReceived(c))return 'Hasil kualifikasi harus diterima SDM sebelum rekomendasi dikirim.';
      if(phase(c)!==kind||!ready(c)) return 'Prasyarat belum lengkap atau keputusan sudah tersimpan.';
      if(kind==='recommendation'&&!c.workflow.kaprodiAssessment)return 'Simpan penilaian Kaprodi sebelum mengirim rekomendasi.';
      const definition = approvals.find(d=>d.id===kind);
      if(!definition||approvalStatus(c.workflow,definition)!=='pending') return 'Persetujuan sebelumnya belum lengkap.';
      const allowed = kind==='qualification'?['approve','revision','reject']:['recommend','reserve','decline'];
      if(!allowed.includes(values.outcome)) return 'Pilih keputusan terlebih dahulu.';
      const note = String(values.note||'').trim();
      if(note.length>1500) return 'Catatan maksimal 1.500 karakter.';
      if(!['approve','recommend'].includes(values.outcome)&&note.length<8) return 'Tuliskan alasan minimal 8 karakter untuk keputusan ini.';
      return null;
    }
    function commitDecision(id,values,kind) {
      const error = validateDecision(id,values,kind);
      if(error) return {ok:false,error};
      const c = find(id),a = c.workflow,at = new Date().toISOString(),note = decisionNote(values,kind);
      const title='Rekomendasi pelamar dikirim ke SDM';
      a.recommendationOutcome=values.outcome;
      a.approvals.recommendation={status:'approved',at,note};
      a.routing.recommendation={outcome:values.outcome,note,at,status:'sent',receivedAt:null};
      historyEvent(a,title,'Kaprodi','Menunggu SDM menerima dan menindaklanjuti hasil Program Studi.',at);
      syncWorkflowStage(a);
      drafts.delete(id);
      return {ok:true,candidate:c,title};
    }
    function showModal(title,body,wide=false) {
      const d = document.getElementById('kaprodi-dialog');
      if(!d) return;
      d.innerHTML = '<header class="k-dialog-head"><h2 id="k-dialog-title">'+title+'</h2><button type="button" class="k-icon-button" data-k-action="close-dialog" aria-label="Tutup dialog">'+icon('x',20)+'</button></header>'+body;
      d.classList.toggle('wide',wide);
      api.refreshIcons();
      d.showModal();
      // Native Escape and the cancel button clear pending approvals.
      d.addEventListener('cancel',()=>{view.pending=null;},{once:true});
    }
    function closeModal() {
      if(documentPreviewUrl){URL.revokeObjectURL(documentPreviewUrl);documentPreviewUrl=null;}
      document.getElementById('kaprodi-dialog')?.close();
      view.pending = null;
    }
    let documentPreviewUrl=null;
    function documentModal(c,kind) {
      const titles = {cv:'CV & pengalaman',ijazah:'Ijazah terakhir',transkrip:'Transkrip nilai',support:'Sertifikat / portofolio',jad:'Jabatan Akademik Dosen (JAD)',ktp:'KTP',npwp:'NPWP',bank:'Buku tabungan',applicationLetter:'Surat lamaran',toefl:'Sertifikat TOEFL',photo:'Pas foto berlatar merah',material:'Materi microteaching',contract:'Perjanjian mengajar',contractTemplate:'Dokumen PKS dari SDM',revision:'Berkas perbaikan',revisionAttachment:'Dokumen pendukung perbaikan',assignment:'Surat penugasan'};
      const extra={material:c.workflow.material,contract:c.workflow.contract,contractTemplate:c.workflow.contractTemplate,revision:c.workflow.revisionFile,revisionAttachment:c.workflow.revisionAttachment,assignment:c.workflow.assignmentFile};
      const uploaded=extra[kind]||(c.workflow.applicant?.docs||c.documents)?.[{cv:0,ijazah:1,transkrip:2,support:3,jad:4,ktp:5,npwp:6,bank:7,applicationLetter:8,toefl:9,photo:10}[kind]];
      if(kind==='jad'&&!uploaded){toast('Pelamar belum mengunggah berkas JAD.');return;}
      if(titles[kind]&&uploaded?.file){if(!/\.pdf$/i.test(uploaded.name)){const url=URL.createObjectURL(uploaded.file);const anchor=document.createElement('a');anchor.href=url;anchor.download=uploaded.name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}if(documentPreviewUrl)URL.revokeObjectURL(documentPreviewUrl);documentPreviewUrl=URL.createObjectURL(uploaded.file);showModal(titles[kind],'<div class="k-dialog-body"><p>'+esc(uploaded.name)+'</p><iframe class="k-pdf-preview" src="'+esc(documentPreviewUrl)+'" title="'+titles[kind]+'"></iframe><a class="k-btn secondary" href="'+esc(documentPreviewUrl)+'" download="'+esc(uploaded.name)+'">Unduh PDF</a></div>',true);return;}
      if(!titles[kind]) return;
      showModal(titles[kind],'<div class="k-dialog-body"><div class="k-document-preview"><span class="k-document-watermark">DOKUMEN CONTOH</span>'+icon('file-text',32)+'<h3>'+esc(c.name)+'</h3><p>'+titles[kind]+'</p><dl class="k-profile-grid"><div><dt>Pendidikan</dt><dd>'+c.education+' · '+esc(c.major)+'</dd></div><div><dt>Institusi</dt><dd>'+esc(c.institution)+'</dd></div><div><dt>Pengalaman</dt><dd>'+c.experience+' tahun</dd></div><div><dt>Bidang</dt><dd>'+esc(shortJob(c))+'</dd></div></dl></div><p class="k-field-hint">Ringkasan data contoh. Berkas asli belum diunggah.</p></div>',true);
    }
    function click(el) {
      if(sdm.click(el))return;
      if(!isSDMRoute()&&management.click(el))return;
      const id = el.dataset.id,c = id?find(id):null;
      switch(el.dataset.kAction) {
        case 'menu': view.mobile=!view.mobile;api.render();break;
        case 'collapse': if(window.innerWidth<=900)view.mobile=false;else view.collapsed=!view.collapsed;api.render();break;
        case 'filter': if(['action','all','done'].includes(el.dataset.filter))view.filter=el.dataset.filter;api.render();break;
        case 'reset-filters': view.filter='all';view.query='';view.job='all';api.render();break;
        case 'download-assessment': if(c)downloadAssessment(c);break;
        case 'document': if(c)documentModal(c,el.dataset.document);break;
        case 'close-dialog': closeModal();break;
        case 'confirm-decision': {
          const pending = view.pending;
          if(!pending) return;
          const result = commitDecision(pending.id,pending.values,pending.kind);
          if(!result.ok) {
            const error = document.querySelector('#kaprodi-dialog [data-k-error]');
            if(error)error.textContent=result.error;
            return;
          }
          closeModal();
          api.render();
          api.toast(result.title+' · pratinjau.');
          break;
        }
      }
    }
    function submit(form,values) {
      if(form.dataset.kForm==='evaluator-workflow'){
        const result=currentFlow.act('evaluator',form.dataset.id,'submit-evaluation',values);
        if(!result.ok){const error=form.querySelector('[data-k-error]');if(error)error.textContent=result.error;else api.toast(result.error);return;}
        api.go('kaprodi/simulasi-penilaian/'+form.dataset.id);api.toast('Penilaian terkirim dan otomatis diterima Kaprodi.');return;
      }
      if(form.dataset.kForm==='current-workflow'&&!isSDMRoute()){
        const op = form.dataset.operation === 'send-result' && values.mode === 'save-sheet' ? 'submit-evaluation' : form.dataset.operation;
        const result=currentFlow.act('kaprodi',form.dataset.id,op,values);
        if(!result.ok){const error=form.querySelector('[data-k-error]');if(error)error.textContent=result.error;else api.toast(result.error);return;}
        api.render();
        if (op === 'submit-evaluation' && values.mode === 'save-sheet') {
          const next = document.querySelector('.kp-add-reviewer');
          if (next) {
            next.open = true;
            next.querySelector('[name="evaluatorName"]')?.focus();
          }
        }
        api.toast(form.dataset.operation==='schedule'?'Jadwal diterbitkan dan kalender pelamar otomatis diperbarui.':result.title+' · pratinjau diperbarui.');return;
      }
      if(sdm.submit(form,values))return;
      if(isSDMRoute()){
        const error=form.querySelector('[data-k-error]'),message='Tindakan ini tidak tersedia untuk peran SDM.';
        if(error)error.textContent=message;else api.toast(message);
        return;
      }
      if(management.submit(form,values))return;
      if(form.dataset.kForm==='search') {
        view.query=String(values.query||'').trim();
        view.job=jobs.some(j=>j.id===values.job)?values.job:'all';
        api.render();
        return;
      }
      if(form.dataset.kForm!=='decision') return;
      const copy = {...values};
      drafts.set(form.dataset.id,copy);
      const invalid = validateDecision(form.dataset.id,copy,form.dataset.kind);
      if(invalid) {form.querySelector('[data-k-error]').textContent=invalid;return;}
      const c = find(form.dataset.id);
      const labels = {approve:'Setujui kualifikasi',revision:'Minta perbaikan',reject:'Tidak disetujui',recommend:'Direkomendasikan',reserve:'Usulkan cadangan',decline:'Tidak direkomendasikan'};
      view.pending = {id:c.id,kind:form.dataset.kind,values:copy};
      showModal('Konfirmasi keputusan','<div class="k-dialog-body"><div class="k-person">'+avatar(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+esc(shortJob(c))+'</small></span></div>'+
        '<dl class="k-confirm-summary"><div><dt>Keputusan</dt><dd>'+labels[copy.outcome]+'</dd></div><div><dt>Catatan</dt><dd>'+esc(decisionNote(copy,form.dataset.kind))+'</dd></div></dl>'+
        '<p class="k-field-hint">Rekomendasi masuk ke antrean hasil Kaprodi di Portal SDM. SDM menerima dan menindaklanjuti sebelum hasil disampaikan kepada pelamar.</p>'+
        '<p class="k-form-error" data-k-error role="alert"></p><div class="k-dialog-actions">'+button('Batal','close-dialog','',true)+button(icon('send',16)+'Kirim ke SDM','confirm-decision')+'</div></div>');
    }
    function capture(form) {
      if(form?.dataset.kForm==='decision') drafts.set(form.dataset.id,Object.fromEntries(new FormData(form)));
    }
    const changeProgram=id=>{
      if(view.route==='sdm'||view.route.startsWith('sdm/')){
        if(id!=='all'&&!data.programs.some(p=>p.id===id))return;
        view.sdmProgram=id;view.sdmSlide=undefined;if(id!=='all')prodi=data.programs.find(p=>p.id===id);
        api.go(view.route.startsWith('sdm/detail/')?'sdm/pelamar':sdm.handles(view.route)?view.route:'sdm/pelamar');return;
      }
      const p=data.programs.find(p=>p.id===id);if(!p)return;
      prodi=p;jobs=(api.openings||data.openings).filter(j=>j.programId===id);view.job='all';view.query='';view.filter='all';api.go('kaprodi');
    };
    const currentFlow=window.createStaffApplicantFlow({candidates:sdmAll,jobs:()=>api.openings||data.openings,currentProgram:()=>prodi.id,historyEvent,canAct:(actor,c)=>{
      const target=(api.openings||data.openings).find(job=>job.id===c?.jobId);
      if(actor==='kaprodi')return canKaprodiAct()&&target?.programId===prodi.id;
      if(actor==='evaluator')return canKaprodiAct()&&target?.programId===prodi.id&&view.route==='kaprodi/simulasi-penilaian/'+c.id+'/penilai';
      if(actor==='sdm')return isSDMRoute()&&!!api.hasSDMAccess?.()&&(view.sdmProgram==='all'||target?.programId===view.sdmProgram);
      return false;
    }});
    const management=window.createKaprodiManagement({...api,currentFlow,currentDetail,archivedDetail,programIdentity,view,shell,panel,heading,button,badge,avatar,all,find,jobOf,shortJob,prodi:()=>prodi,jobs:()=>jobs,phase,candidateProfile,assessmentContent,decisionCard,showModal,closeModal,rubric,candidateScore,canKaprodiAct,qualificationReceived});
    const domain=window.createSDMWorkflow({candidates:sdmAll,jobs:()=>jobs,approved,historyEvent,syncWorkflowStage,canAct:()=>false});
    const sdm=window.createSDMPortal({...api,currentFlow,currentSelectionSummary,programIdentity,view,shell,panel,heading,button,badge,avatar,all,find,jobOf,shortJob,prodi:()=>prodi,jobs:()=>jobs,candidateProfile,assessmentContent,showModal,closeModal,rubric,sheetDetails,management,domain});
    return {render,titleFor,click,submit,capture,changeProgram,updateScore:form=>{management.updateScore(form);sdm.updateScore?.(form);},management,sdm:{...sdm,domain},sdmWorkflow:domain,closeMenu:()=>{view.mobile=false;},
      candidate:find,phase,currentFlow,validateDecision,commitDecision};
  };
})();
