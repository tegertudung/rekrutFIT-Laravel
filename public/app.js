/* Interactive implementation of the supplied rekrutFIT design. Selection
   records stay in memory; reusable applicant defaults may stay in this browser. */
(() => {
  'use strict';
  const D=window.FIT_DATA;
  const applicantPolicy=window.FIT_APPLICANT_POLICY;
  const currentProcessVersion=window.FIT_DIRECT_RECRUITMENT?3:2;
  const profileTarget={id:"profile"},registerTarget={id:"register"};
  const jadTarget=el=>el.dataset.program==="profile"?profileTarget:el.dataset.program==="register"?registerTarget:byId[el.dataset.program];
  const applicantDocs=[{index:1,label:'Ijazah',required:true},{index:2,label:'Transkrip Nilai',required:true},{index:0,label:'CV',required:true},{index:5,label:'KTP',required:true},{index:8,label:'Surat Lamaran',required:true},{index:9,label:'TOEFL',required:true},{index:10,label:'Pas Foto (Latar Merah)',required:true,image:true},{index:3,label:'Sertifikat Kompetensi',required:false}];
  const requiredApplicantDocs=applicantDocs.filter(doc=>doc.required);
  const documentAvailable=f=>!!f?.file&&!f.demo;
  const missingApplicationDocs = data => requiredApplicantDocs.filter(doc => !documentAvailable(data.docs?.[doc.index]));
  const bankDetailsComplete = data => !!String(data.bankName || '').trim() && /^[0-9]{5,30}$/.test(String(data.accountNumber || ''));
  const documentLabel=index=>index===4?'SK JAD':applicantDocs.find(doc=>doc.index===index)?.label||'Dokumen pendukung';
  function applicantDocumentList(owner,programId,{editable=false}={}){
    return `<div class="doc-list">${applicantDocs.map(doc=>{const selected=owner.docs?.[doc.index],ready=documentAvailable(selected);return `<${editable?'button type="button"':'div'} class="doc-row" ${editable?`data-action="pick-doc" data-doc="${doc.index}" data-program="${programId}"`:''}><span class="metric-icon">${icon(doc.image?'image':'file-text')}</span><span class="doc-copy"><strong>${doc.label} <span class="small${doc.required?'':' muted'}">· ${doc.required?'Wajib':'Bila ada'}</span></strong><small>${selected?esc(selected.name)+(selected.demo?' · contoh, ganti dengan berkas Anda':''):doc.image?'JPG / PNG / WebP · Latar merah · Maksimal 5 MB':'PDF · Maksimal 5 MB'}</small></span>${icon(ready?'circle-check':editable?'upload':'circle-minus')}</${editable?'button':'div'}>`;}).join('')}</div>${editable?`<input class="file-input" id="document-input" type="file" accept="application/pdf,.pdf" data-program="${programId}">`:''}`;
  }
  function profileDocuments(owner,{editable=false}={}){
    const complete=requiredApplicantDocs.filter(doc=>documentAvailable(owner.docs?.[doc.index])).length;
    return `<section class="card profile-required-documents"><div class="between"><div><h2>Dokumen persyaratan dosen LB</h2><p>${currentProcessVersion===3?'Lamaran diterima SDM dan dapat dilihat Kaprodi. Microteaching dijadwalkan setelah administrasi disetujui SDM.':'Lengkapi berkas untuk pemeriksaan administrasi Prodi. SDM mengecek kelengkapan dokumen.'}</p></div>${pill(complete+' / '+requiredApplicantDocs.length+' wajib','neutral')}</div>${applicantDocumentList(owner,'profile',{editable})}<p class="small muted">Pilih Ya atau Tidak untuk kepemilikan berkas JAD pada bagian Jabatan akademik. Sertifikat Kompetensi bersifat opsional. Berkas profil yang disimpan menjadi default untuk lamaran berikutnya pada browser ini. Periksa kembali surat lamaran sesuai lowongan tujuan.</p></section>`;
  }
  const educationPolicy=window.FIT_EDUCATION;
  const teachingSchedule=window.FIT_TEACHING_SCHEDULE;
  const requiredEducation=p=>educationPolicy.minimum(p);
  const educationBadge=p=>'Minimal S'+educationPolicy.requiredLevel(p);
  const programs=D.programs, programById=Object.fromEntries(programs.map(p=>[p.id,p]));
  const openings=D.openings.map(j=>({...programById[j.programId],...j})), byId=Object.fromEntries(openings.map(j=>[j.id,j]));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=(name,size=20)=>`<i data-lucide="${name}" class="icon" style="width:${size}px;height:${size}px" aria-hidden="true"></i>`;
  const link=(label,route,variant='primary',extra='')=>`<a class="btn ${variant}" href="#/${route}" ${extra}>${label}</a>`;
  const action=(label,name,variant='secondary',extra='')=>`<button type="button" class="btn ${variant}" data-action="${name}" ${extra}>${label}</button>`;
  const pill=(label,tone='')=>`<span class="pill ${tone}">${label}</span>`;
  const heading=(title,description,actions='')=>`<header class="heading ${actions?'between':''}"><div><h1 tabindex="-1">${title}</h1><p>${description}</p></div>${actions}</header>`;
  const field=(label,name,value='',opts={})=>`<label class="field"><span>${label}</span>${opts.options?`<select name="${name}" ${opts.required?'required':''}>${opts.options.map(x=>`<option value="${esc(x)}"${x===(name==='jad'?applicantPolicy.jadLabel(value):value)?' selected':''}>${esc(name==='jad'?applicantPolicy.jadLabel(x):x)}</option>`).join('')}</select>`:opts.textarea?`<textarea name="${name}" placeholder="${esc(opts.placeholder||'')}" ${opts.required?'required':''}>${esc(value)}</textarea>`:`<input name="${name}" type="${opts.type||'text'}" value="${esc(value)}" placeholder="${esc(opts.placeholder||'')}" ${opts.required?'required':''} ${opts.extra||''}>`}${opts.hint?`<small>${opts.hint}</small>`:''}</label>`;
  const profileFields=window.createApplicantProfileFields({field,esc,educationOptions:educationPolicy.options});
  const normalizeJafung=owner=>{if(owner.jadDocumentChoice==='no'){owner.jad='Belum Memiliki JAD (NJAD)';owner.jafungProdi='';owner.jafungHomebase='';owner.docs||=[];owner.docs[4]=null;}return owner;};
  const initialProfile={name:'Ayu Pratama',email:'ayu.pratama@example.com',phone:'',city:'Bandung',education:'S2 — Magister',major:'Sistem Informasi',institution:'',expertise:'Analisis sistem, Basis data',experience:'',portfolio:'',jad:'Belum Memiliki JAD (NJAD)',jadDocumentChoice:'',jafungProdi:'',jafungHomebase:'',educationHistory:[],bankName:'',accountNumber:'',experienceStatus:'Belum memiliki pengalaman mengajar',docs:[]};
  const state={registrationDraft:{name:'',email:'',jad:'Belum Memiliki JAD (NJAD)',jadDocumentChoice:'',jafungProdi:'',jafungHomebase:'',docs:[]},auth:{signedIn:false,role:null,email:'',nextRoute:null},applicantJourney:null,freshGraduateReturnRoute:null,profileDraft:null,profileSnapshot:null,profile:{...initialProfile},drafts:{},applications:{'rpla-web':{status:'submitted',processVersion:currentProcessVersion,publicStage:currentProcessVersion===3?'administration':'submitted',stage:currentProcessVersion===3?'sdm':'kaprodi',submittedAt:'2026-10-10T04:00:00Z'},'si-data':{status:'draft'}},recruitmentPreviews:{},photo:null,photoScale:1,photoX:0,photoY:0,appFilter:'all',faqFilter:'Semua',query:'',photoPending:null,latestPage:1,jobs:{query:'',category:'all',program:'all',minimum:'0',schedule:'all',education:'all',sort:'latest',page:1,expanded:false}};
  // Temporary role separation for the in-memory preview; no account is verified.
  const isKaprodiEmail=email=>/^[a-z0-9._%+-]+@kaprodi$/i.test(String(email).trim());
  const isSDMEmail=email=>/^[a-z0-9._%+-]+@sdm$/i.test(String(email).trim());
  const sdmRoute=id=>id==='sdm'||id.startsWith('sdm/');
  const staffRoute=id=>id==='kaprodi'||id.startsWith('kaprodi/')||sdmRoute(id);
  const protectedStaffRoute=id=>staffRoute(id)&&!['kaprodi/login','sdm/login'].includes(id);
  const hasKaprodiAccess=()=>state.auth.signedIn&&state.auth.role==='kaprodi'&&isKaprodiEmail(state.auth.email);
  const hasSDMAccess=()=>state.auth.signedIn&&state.auth.role==='sdm'&&isSDMEmail(state.auth.email);
  const hasStaffAccess=()=>sdmRoute(route)?hasSDMAccess():hasKaprodiAccess();
  const hasApplicantAccess=()=>state.auth.signedIn&&state.auth.role==='pelamar';
  let route='dashboard',toastTimer,photoObjectUrl,drag=null,photoBackup=null;
  const modal=document.getElementById('photo-modal');
  const initials=()=>state.profile.name.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()||'AP';
  const photoTransform=()=>`translate(${state.photoX}px,${state.photoY}px) scale(${state.photoScale})`;
  const avatar=(large=false)=>`<span class="avatar${large?' large':''}">${state.photo?`<img src="${esc(state.photo)}" alt="Foto profil" style="transform:translate(${state.photoX/230*100}%,${state.photoY/230*100}%) scale(${state.photoScale})">`:esc(initials())}</span>`;
  const institutionLogos=()=>`<span class="institution-brand-logos"><a class="institution-brand-link" href="https://telkomuniversity.ac.id/" target="_blank" rel="noopener noreferrer" aria-label="Buka situs resmi Telkom University di tab baru"><img class="institution-university-logo" src="${esc(D.assets.universityLogo)}" width="738" height="252" decoding="async" alt="Telkom University"></a><span class="institution-brand-divider" aria-hidden="true"></span><a class="institution-brand-link" href="https://sas.telkomuniversity.ac.id/" target="_blank" rel="noopener noreferrer" aria-label="Buka situs resmi Fakultas Ilmu Terapan di tab baru"><img class="institution-faculty-logo" src="${esc(D.assets.fitWordmark)}" width="2048" height="766" decoding="async" alt="Fakultas Ilmu Terapan, Telkom University"></a></span>`;
  const logo=()=>`<div class="career-brand"><span class="faculty-logo">${institutionLogos()}</span><span class="brand-caption">rekrutFIT<span>Portal Dosen Luar Biasa</span></span></div>`;
  const categoryKey=p=>p.category==='Komputasi & Data'?'computing':p.category==='Teknik & Kreatif'?'engineering':'business';
  const programLogo=p=>`<span class="program-logo" data-program-logo="${esc(p.programId||p.id)}">${D.assets['logo-'+(p.programId||p.id)]?`<img src="${D.assets['logo-'+(p.programId||p.id)]}" decoding="async" alt="Logo ${esc(p.officialName)}">`:'SIKC'}</span>`;
  const profileDraftFields=['name','email','phone','city','education','major','institution','expertise','experience','portfolio','jad','jadDocumentChoice','jafungProdi','jafungHomebase','educationHistory','experienceStatus','bankName','accountNumber'];
  const defaultData=window.FIT_APPLICANT_DEFAULTS,defaultsStore=defaultData.createStore();
  const cloneProfileField=value=>Array.isArray(value)?value.map(row=>({...row})):value||'';
  const sameProfileField=(a,b)=>Array.isArray(a)||Array.isArray(b)?JSON.stringify(a)===JSON.stringify(b):a===b;
  const sameDocument=(a,b)=>a===b||!!a&&!!b&&a.file===b.file&&a.name===b.name&&a.demo===b.demo;
  const applicantSessions=new Map();
  let activeApplicantEmail='',defaultsStatus='idle',defaultsWrites=Promise.resolve(),authLoadSequence=0;
  function defaultsStatusText(){return defaultsStatus==='saved'?'Data default tersimpan di browser ini. Masuk dengan email yang sama pada browser ini untuk memakainya kembali.':defaultsStatus==='saving'?'Menyimpan data default di browser ini…':defaultsStatus==='session'?'Penyimpanan browser belum tersedia. Data default dapat dipakai kembali selama sesi ini.':'Data default akan disimpan di browser ini saat Anda menyimpan profil atau melanjutkan lamaran.';}
  function updateDefaultsStatus(value){defaultsStatus=value;document.querySelectorAll('[data-defaults-status]').forEach(el=>el.textContent=defaultsStatusText());}
  function persistDefaults(){
    if(!hasApplicantAccess())return;
    if(!defaultsStore.available){updateDefaultsStatus('session');return;}
    const email=state.auth.email,profile=defaultData.copy(state.profile);
    updateDefaultsStatus('saving');
    defaultsWrites=defaultsWrites.catch(()=>{}).then(()=>defaultsStore.save(email,profile)).then(()=>{if(hasApplicantAccess()&&state.auth.email===email)updateDefaultsStatus('saved');}).catch(()=>{if(hasApplicantAccess()&&state.auth.email===email){updateDefaultsStatus('session');toast('Data tetap tersedia selama sesi ini, tetapi belum dapat disimpan di browser.');}});
  }
  function rememberApplication(p){
    if(!hasApplicantAccess()||state.applications[p.id]?.status==='submitted')return;
    Object.assign(state.profile,defaultData.merge(state.profile,draft(p)));
    syncDraftProfiles();persistDefaults();
  }
  function switchApplicant(email){
    if(activeApplicantEmail&&activeApplicantEmail!==email){
      const keys=['profile','drafts','applications','photo','photoScale','photoX','photoY','applicantJourney'];
      applicantSessions.set(activeApplicantEmail,Object.fromEntries(keys.map(key=>[key,state[key]])));
      const previous=applicantSessions.get(email);
      Object.assign(state,previous||{profile:{...initialProfile,email,educationHistory:[],docs:[]},drafts:{},applications:{},photo:null,photoScale:1,photoX:0,photoY:0,applicantJourney:null});
      state.profileDraft=null;state.profileSnapshot=null;defaultsStatus='idle';
    }
    activeApplicantEmail=email;
  }
  // Selection records remain session-scoped. Staff work on the same workflow
  // object the applicant sees, including after a different applicant signs in.
  const candidateIds = new WeakMap();
  const candidateCounts = new Map();
  function candidateId(applications, jobId) {
    let ids = candidateIds.get(applications);
    if (!ids) {
      ids = new Map();
      candidateIds.set(applications, ids);
    }
    if (!ids.has(jobId)) {
      const number = (candidateCounts.get(jobId) || 0) + 1;
      candidateCounts.set(jobId, number);
      ids.set(jobId, 'live-' + jobId + (number === 1 ? '' : '~' + number));
    }
    return ids.get(jobId);
  }
  function sharedCandidates() {
    const sessions = Array.from(applicantSessions, ([email, session]) => email === activeApplicantEmail ? null : session).filter(Boolean);
    return [...sessions, state].flatMap(session => Object.entries(session.applications)
      .filter(([jobId, application]) => byId[jobId] && application.status === 'submitted')
      .map(([jobId, application]) => {
        const job = byId[jobId];
        const info = application.applicant || {...session.profile, ...(session.drafts[jobId] || (session === state ? draft(job) : {}))};
        return {
          id: candidateId(session.applications, jobId), demo: false, sample: !!application.sample,
          jobId, name: info.name || session.profile.name, email: info.email || session.profile.email,
          phone: info.phone || '', city: info.city || '', expertise: info.expertise || '', portfolio: info.portfolio || '',
          education: String(info.education || 'S2').split(' —')[0], major: info.major || 'Belum diisi',
          institution: info.institution || 'Belum diisi', experience: info.experience || info.experienceStatus || 'Belum diisi',
          experienceStatus: info.experienceStatus || '', jad: info.jad || 'Belum memiliki JAD',
          ratings: application.assessorRatings || [[85,86,84,88],[87,85,89,86]],
          documents: info.docs || [], revisionFile: application.revisionFile,
          workflow: ensureWorkflow(application, job.programId)
        };
      }));
  }
  function defaultsNotice(){return `<aside class="applicant-defaults-note" aria-label="Data default lamaran">${icon('clipboard-check',22)}<div><strong>Data Anda terisi otomatis</strong><p>Profil, pendidikan, keahlian, pengalaman, rekening, dan berkas yang sudah disimpan digunakan sebagai isian awal. Anda tetap dapat mengubahnya. Periksa surat lamaran untuk lowongan ini.</p><p class="defaults-device-note" data-defaults-status>${defaultsStatusText()}</p></div></aside>`;}
  function defaultsProfileCard(){return `<section class="card defaults-profile-card"><h2>${icon('copy-check',19)} Data default untuk lamaran berikutnya</h2><p>Data profil dan berkas yang Anda simpan, serta isian saat melanjutkan lamaran, akan terisi otomatis saat memilih lowongan lain.</p><p class="small" data-defaults-status>${defaultsStatusText()}</p><p class="small muted">Pratinjau ini menyimpan data default pada browser yang sama. Gunakan data contoh. Draf dan status seleksi tetap mengikuti sesi pratinjau.</p>${action('Hapus salinan default dari browser','clear-applicant-defaults','secondary small')}</section>`;}
  function draft(p){
    const existing=state.drafts[p.id];
    if(existing){
      delete existing.availability;
      return existing;
    }
    const fields=Object.fromEntries(profileDraftFields.map(key=>[key,cloneProfileField(state.profile[key])]));
    const docs=Array.from({length:11},(_,index)=>state.profile.docs?.[index]?{...state.profile.docs[index]}:null);
    if(fields.jadDocumentChoice==='no'){docs[4]=null;fields.jad='Belum Memiliki JAD (NJAD)';fields.jafungProdi='';fields.jafungHomebase='';}
    if(p.id==='rpla-web'&&state.applicantJourney!=='fresh-graduate'&&!docs.some(Boolean)){docs[0]={name:'CV_contoh.pdf',demo:true};docs[1]={name:'Ijazah_contoh.pdf',demo:true};docs[2]={name:'Transkrip_contoh.pdf',demo:true};}
    return state.drafts[p.id]={...fields,docs,_profileBaseline:Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,cloneProfileField(value)])),_profileDocs:[...(state.profile.docs||[])]};
  }
  function syncDraftProfiles(){
    for(const [id,d] of Object.entries(state.drafts)){
      if(state.applications[id]?.status==='submitted')continue;
      for(const key of profileDraftFields){
        if(d[key]===undefined||sameProfileField(d[key],d._profileBaseline?.[key]))d[key]=cloneProfileField(state.profile[key]);
      }
      for(let index=0;index<11;index++){if(!d.docs[index]||sameDocument(d.docs[index],d._profileDocs?.[index]))d.docs[index]=state.profile.docs?.[index]?{...state.profile.docs[index]}:null;}
      normalizeJafung(d);
      d._profileBaseline=Object.fromEntries(profileDraftFields.map(key=>[key,cloneProfileField(state.profile[key])]));
      d._profileDocs=[...(state.profile.docs||[])];
    }
  }
  // The shared sample follows the same submitted snapshot contract as new applications.
  state.applications['rpla-web'].sample=true;
  state.applications['rpla-web'].applicant={...initialProfile,...draft(byId['rpla-web']),docs:[...draft(byId['rpla-web']).docs]};
  const navItems=[['dashboard','house','Dashboard'],['lowongan','briefcase-business','Lowongan Dosen'],['applications','file-text','Lamaran Saya'],['faq','circle-help','Bantuan']];
  const money=n=>'Rp '+Number(n).toLocaleString('id-ID');
  const honor=p=>money(p.salaryMin)+' – '+money(p.salaryMax);
  const dateLabel=s=>new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'}).format(new Date(s+'T12:00:00'));
  const selectionDemo={date:'2026-10-20',time:'09.00–09.25'};
  const selectionSchedule=a=>a.schedule?{...a.schedule,time:a.schedule.time+'–'+a.schedule.endTime}:null;
  const campusMapsUrl=label=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(/bandung|kampus fit/i.test(label||'')?'Gedung Selaru, Fakultas Ilmu Terapan, Telkom University, Jl. Telekomunikasi 1, Bandung':label||'Fakultas Ilmu Terapan Telkom University Bandung');
  const campusLink=(label,size=17)=>`<a class="campus-map-link" href="${esc(campusMapsUrl(label))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)} — buka Google Maps di tab baru">${icon('map-pin',size)}${esc(label)}</a>`;
  const news=window.createLatestNews({data:D,brandName:()=>D.brand.title,openings:()=>openings,icon,esc,formatDate:dateLabel,go:navigate,refreshIcons});
  const calendar=window.createRecruitmentCalendar({openings:()=>openings,icon,esc,refreshIcons,extraEvents:()=>hasApplicantAccess()?Object.entries(state.applications).filter(([id,a])=>byId[id]&&a.status==='submitted'&&stageOf(a)==='microteaching'&&a.schedule).map(([id,a])=>({date:a.schedule.date,time:a.schedule.time+'–'+a.schedule.endTime,jobId:id,title:byId[id].title,label:'Microteaching',kind:'selection',isDemo:true})):[]});
  const featureTour=window.createFeatureTour?.({icon,esc,refreshIcons,closeOtherDialogs:()=>{news.close();calendar.close();closeMenu();}});
  const applicantCalendar=window.createApplicantScheduleCalendar({icon,esc,refreshIcons});
  function activeNav(){if(['dashboard','home','lulusan-baru'].includes(route))return 'dashboard';if(['lowongan','programs'].includes(route)||route.startsWith('category-')||route.startsWith('detail-')||route.startsWith('lowongan-'))return 'lowongan';if(route.startsWith('profile')||route==='photo-edit')return 'profile';if(route.startsWith('faq'))return 'faq';return 'applications';}
  function accountMenu(){
    if(hasSDMAccess())return `<a class="btn secondary guest-login" href="#/sdm/dashboard">${icon('building-2',16)}Portal SDM FIT</a>`;
    if(hasKaprodiAccess())return `<a class="btn secondary guest-login" href="#/kaprodi">${icon('university',16)}Portal Kaprodi</a>`;
    if(!hasApplicantAccess())return `${news.button()}<a class="btn secondary guest-login" href="#/login">${icon('log-in',16)}Masuk</a>`;
    const accountAvatar=state.photo?avatar():`<span class="avatar account-avatar">${icon('user-round',22)}</span>`;
    return `${news.button()}<details class="account-dropdown">
      <summary class="career-user" aria-label="Menu akun ${esc(state.profile.name)}">${accountAvatar}<span class="account-summary-name"><span>${esc(state.profile.name)}</span>${icon('chevron-down',16)}</span></summary>
      <div class="account-dropdown-panel"><div class="account-menu-identity"><strong>${esc(state.profile.name)}</strong><small>Perorangan</small></div>
      <div class="account-menu-links"><a href="#/profile-edit">${icon('user-round',21)}Ubah profil</a><a href="#/password-edit">${icon('lock-keyhole',21)}Ubah kata sandi</a></div>
      <button type="button" class="account-logout" data-action="logout">${icon('log-out',21)}Keluar</button></div>
    </details>`;
  }
  function closeAccountMenu(restoreFocus=false){
    const menu=document.querySelector('.account-dropdown[open]');
    if(!menu)return;
    menu.open=false;
    if(restoreFocus)menu.querySelector('summary')?.focus();
  }
  function shell(content,crumb){const current=activeNav();return `<div class="career-shell"><header class="career-header"><div class="career-header-inner">${logo()}<nav class="career-nav" id="applicant-navigation" aria-label="Navigasi utama">${navItems.filter(([id])=>hasApplicantAccess()||['dashboard','lowongan','faq'].includes(id)).map(([id,i,t])=>`<a class="career-nav-link ${current===id?'active':''}" href="#/${id}" ${current===id?'aria-current="page"':''}>${icon(i,17)}${t}</a>`).join('')}</nav><div class="career-account"><button type="button" class="feature-tour-trigger" data-action="start-feature-tour" aria-haspopup="dialog" aria-controls="feature-tour-dialog">${icon('circle-help',18)}<span>Panduan fitur</span></button>${accountMenu()}<button class="icon-btn career-menu" type="button" data-action="toggle-menu" aria-controls="applicant-navigation" aria-label="Menu navigasi" aria-expanded="false">${icon('menu')}</button></div></div></header><main class="main career-main" id="main"><nav class="career-breadcrumb" aria-label="Lokasi halaman"><a href="#/dashboard">Portal Pelamar</a>${icon('chevron-right',12)}<span>${esc(crumb)}</span><span class="demo-label">Pratinjau · Data demo</span></nav>${content}<footer class="page-footer"><span>rekrutFIT · Fakultas Ilmu Terapan</span><div class="row"><a href="#/prototype-guide">Panduan pratinjau</a>${hasApplicantAccess()?'<button data-action="logout">Keluar</button>':'<a href="#/login">Masuk</a>'}</div></footer></main></div>`;}
  function recruitmentBanner(){
    const slides=[['megaphone','INFORMASI REKRUTMEN','Kesempatan mengajar, sesuai keahlian Anda.','Temukan lowongan dosen luar biasa dari Program Studi di Fakultas Ilmu Terapan.'],['graduation-cap','PERSIAPKAN LAMARAN','Tunjukkan keahlian dan pengalaman Anda.','Lengkapi profil, CV, ijazah, dan transkrip sebelum mengajukan lamaran.'],['users-round','PROSES SELEKSI','Pantau setiap langkah lamaran Anda.','Pantau pemeriksaan SDM, microteaching Kaprodi, informasi tanda tangan PKS, dan pemberitahuan kode dosen.']];
    return `<section class="recruitment-carousel" aria-label="Informasi rekrutmen" aria-roledescription="carousel"><div class="recruitment-banner-track" tabindex="0" aria-label="Geser untuk melihat informasi rekrutmen">${slides.map(([i,tag,title,description],n)=>`<article class="career-announcement" aria-roledescription="slide" aria-label="${n+1} dari ${slides.length}"><span class="announcement-icon">${icon(i,26)}</span><div><span class="announcement-tag">${tag}</span><h2>${title}</h2><p>${description}</p></div>${link('Lihat lowongan '+icon('arrow-right',16),'lowongan','announcement-cta')}<span class="announcement-art" aria-hidden="true">${icon(i,120)}</span></article>`).join('')}</div><div class="banner-controls"><button class="icon-btn" data-action="banner-move" data-direction="-1" aria-label="Banner sebelumnya">${icon('chevron-left',18)}</button><div class="banner-dots">${slides.map((_,i)=>`<button data-action="banner-select" data-slide="${i}" aria-label="Lihat banner ${i+1}" aria-pressed="${i===0}" class="${i===0?'active':''}"></button>`).join('')}</div><button class="icon-btn" data-action="banner-move" data-direction="1" aria-label="Banner berikutnya">${icon('chevron-right',18)}</button></div></section>`;
  }
  function selectBanner(index){const track=document.querySelector('.recruitment-banner-track');if(!track)return;const count=track.children.length,target=(index+count)%count;track.scrollTo({left:target*track.clientWidth,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  function setupBanner(){const track=document.querySelector('.recruitment-banner-track');if(!track)return;const update=()=>{const index=Math.round(track.scrollLeft/track.clientWidth);document.querySelectorAll('.banner-dots button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',String(i===index));});};track.addEventListener('scroll',update,{passive:true});track.addEventListener('keydown',e=>{if(e.target!==track||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();selectBanner(Math.round(track.scrollLeft/track.clientWidth)+(e.key==='ArrowRight'?1:-1));});}
  const registerMenus=[
    ['house','Dashboard & Profil','Semua kebutuhan pelamaran, dalam satu tempat.','Lengkapi profil, lihat ringkasan lamaran, dan akses menu utama dengan mudah.',['Profil','Ringkasan','Akses cepat']],
    ['briefcase-business','Lowongan Dosen','Temukan peluang yang sesuai keahlian.','Jelajahi Program Studi, kebutuhan mengajar, kuota, dan persyaratan sebelum melamar.',['Program Studi','Keahlian','Persyaratan']],
    ['file-check-2','Lamaran Saya','Ikuti setiap langkah perjalanan Anda.','Lanjutkan draf dan pantau administrasi SDM, microteaching Kaprodi, informasi tanda tangan PKS, dan kode dosen.',['Draf','Seleksi','Hasil lamaran']],
    ['circle-help','Bantuan','Pahami alur, siapkan langkah berikutnya.','Temukan jawaban seputar akun, dokumen, dan proses seleksi melalui panduan pelamar.',['FAQ','Dokumen','Alur seleksi']]
  ];
  function registerBanner(){
    return `<section class="register-banner" aria-label="Kenali menu portal pelamar" aria-roledescription="carousel">
      <div class="register-banner-track" id="register-banner-track" tabindex="0" aria-label="Banner menu portal pelamar" aria-describedby="register-banner-hint">
        ${registerMenus.map(([i,menu,title,description,features],n)=>`<article class="register-banner-slide" aria-roledescription="slide" aria-label="${n+1} dari ${registerMenus.length}: ${menu}">
          <div class="register-banner-top"><span>${icon(i,18)}${menu}</span><small>0${n+1} / 0${registerMenus.length}</small></div>
          <h2>${title}</h2><p>${description}</p>
          <div class="register-banner-features">${features.map(text=>`<span>${icon('check',13)}${text}</span>`).join('')}</div>
        </article>`).join('')}
      </div>
      <div class="register-banner-controls">
        <button type="button" data-action="register-banner-move" data-direction="-1" aria-label="Menu sebelumnya" aria-controls="register-banner-track">${icon('chevron-left',18)}</button>
        <div class="register-banner-dots">${registerMenus.map(([,menu],i)=>`<button type="button" data-action="register-banner-select" data-slide="${i}" aria-label="Lihat menu ${menu}" aria-controls="register-banner-track" aria-pressed="${i===0}" class="${i===0?'active':''}"></button>`).join('')}</div>
        <button type="button" data-action="register-banner-move" data-direction="1" aria-label="Menu berikutnya" aria-controls="register-banner-track">${icon('chevron-right',18)}</button>
      </div>
      <p class="register-banner-hint" id="register-banner-hint">Geser banner atau gunakan tombol panah untuk melihat menu.</p>
      <span class="sr-only" id="register-banner-status" role="status" aria-live="polite">1 dari ${registerMenus.length} · ${registerMenus[0][1]}</span>
    </section>`;
  }
  function selectRegisterBanner(index){
    const track=document.querySelector('.register-banner-track');
    if(!track||!track.clientWidth)return;
    const target=(index%registerMenus.length+registerMenus.length)%registerMenus.length;
    track.scrollTo({left:target*track.clientWidth,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  function setupRegisterBanner(){
    const track=document.querySelector('.register-banner-track');
    if(!track)return;
    const update=()=>{
      if(!track.clientWidth)return;
      const index=Math.max(0,Math.min(registerMenus.length-1,Math.round(track.scrollLeft/track.clientWidth)));
      document.querySelectorAll('.register-banner-dots button').forEach((button,i)=>{
        button.classList.toggle('active',i===index);button.setAttribute('aria-pressed',String(i===index));
      });
      const status=document.getElementById('register-banner-status');
      if(status)status.textContent=(index+1)+' dari '+registerMenus.length+' · '+registerMenus[index][1];
    };
    track.addEventListener('scroll',update,{passive:true});
    track.addEventListener('keydown',event=>{
      if(event.target!==track||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const index=Math.round(track.scrollLeft/track.clientWidth);
      selectRegisterBanner(event.key==='Home'?0:event.key==='End'?registerMenus.length-1:index+(event.key==='ArrowRight'?1:-1));
    });
    window.addEventListener('resize',update,{signal:registerBannerController.signal});
    update();
  }
  let registerBannerController=new AbortController();
  function registerPage(success=false){
    const input=(label,name,type,placeholder,i)=>`<label class="field" for="register-${name}"><span>${label}</span><span class="input-icon">${icon(i,18)}<input id="register-${name}" name="${name}" type="${type}" value="${type==='password'?'':esc(state.registrationDraft[name]||'')}" placeholder="${placeholder}" autocomplete="${type==='password'?'new-password':type==='email'?'email':'name'}" ${type==='password'?'minlength="8"':''} ${type==='email'?'inputmode="email" autocapitalize="none" spellcheck="false"':''} required>${type==='password'?`<button class="icon-btn" type="button" data-action="toggle-password" aria-label="Tampilkan ${name==='confirmPassword'?'konfirmasi kata sandi':'kata sandi'}" aria-controls="register-${name}">${icon('eye',18)}</button>`:''}</span></label>`;
    return `<div class="fit-register">
      <aside class="fit-register-visual" aria-label="Tentang portal pelamar rekrutFIT">
        <div class="fit-register-brand">${institutionLogos()}<span>rekrutFIT<small>Portal pelamar dosen</small></span></div>
        <div class="fit-register-guide-heading"><span>KENALI PORTAL PELAMAR</span><p>Langkah Anda menuju ruang mengajar.</p></div>
        ${registerBanner()}
        <figure class="fit-register-photo"><img src="${D.assets.deanBanner}" width="1024" height="343" alt="Banner penyambutan School of Applied Sciences, Telkom University"><figcaption>Berkarya bersama Fakultas Ilmu Terapan.</figcaption></figure>
        <footer class="fit-register-visual-footer"><span>Fakultas Ilmu Terapan</span><span>Telkom University · Bandung</span></footer>
      </aside>
      <main class="fit-register-main" id="main" aria-labelledby="register-title">
        <header class="fit-register-header"><div class="fit-register-mobile-brand">${institutionLogos()}</div><a class="fit-register-back" href="#/lowongan">${icon('arrow-up-right',16)}Jelajahi lowongan</a></header>
        <div class="fit-register-content">
          ${success?`<section class="fit-register-success"><span class="success-symbol">${icon('circle-check',38)}</span><h1 id="register-title" tabindex="-1">Akun Anda siap digunakan.</h1><p>Selamat datang di rekrutFIT. Lengkapi profil untuk memulai perjalanan mengajar Anda.</p>${link('Lengkapi profil '+icon('arrow-right',18),state.applicantJourney==='fresh-graduate'?'profile-edit':'profile')}<small>Pendaftaran ini merupakan simulasi untuk pratinjau.</small></section>`:`
            <header class="fit-register-intro"><span>PORTAL PELAMAR</span><h1 id="register-title" tabindex="-1">${D.auth.registerTitle}</h1><p>${D.auth.registerDescription}</p></header>
            <form data-form="register" class="fit-register-form" aria-describedby="register-preview-note">
              <div class="fit-register-fields">${input('Nama lengkap','name','text','Nama lengkap Anda','user-round')}${input('Email','email','email','nama@email.com','mail')}${input('Kata sandi','password','password','Minimal 8 karakter','lock-keyhole')}${input('Konfirmasi kata sandi','confirmPassword','password','Ulangi kata sandi','lock-keyhole')}</div>${jadDocuments.card(registerTarget,{compact:true})}
              <div class="form-error" data-form-error role="alert"></div>
              <button class="btn" type="submit">Buat akun ${icon('arrow-right',18)}</button>
            </form>
            <p class="fit-register-signin"><a href="#/lulusan-baru">Lihat alur untuk lulusan baru S2</a></p>
            <p class="fit-register-signin">Sudah memiliki akun? <a href="#/login">Kembali ke login</a></p>
            <p class="fit-register-note" id="register-preview-note">${icon('info',15)}Pratinjau pendaftaran. Gunakan data contoh.</p>
          `}
        </div>
        <footer class="fit-register-footer"><span>© 2026 Fakultas Ilmu Terapan</span>${news.button(true)}<a href="#/faq">${icon('circle-help',15)}Bantuan</a></footer>
      </main>
    </div>`;
  }
  const JOBS_PER_PAGE=7;
  function vacancyPagination(current,pages,name,controls){
    if(pages<=1)return '';
    const pageButton=(page,label,extra='')=>action(label,name,'secondary',`data-page="${page}" aria-controls="${controls}" ${extra}`);
    return `<nav class="job-pagination numbered-pagination" aria-label="Halaman lowongan${name==='latest-page'?' terbaru':''}">
      ${pageButton(current-1,icon('chevron-left',18),`aria-label="Halaman sebelumnya" ${current===1?'disabled':''}`)}
      <div class="job-page-numbers">${Array.from({length:pages},(_,i)=>pageButton(i+1,String(i+1),`aria-label="Halaman ${i+1}" ${i+1===current?'aria-current="page"':''}`)).join('')}</div>
      ${pageButton(current+1,icon('chevron-right',18),`aria-label="Halaman berikutnya" ${current===pages?'disabled':''}`)}
      <span class="pagination-summary" ${name==='latest-page'?'data-latest-page-current':''} tabindex="-1" role="status" aria-live="polite">Halaman ${current} dari ${pages}</span>
    </nav>`;
  }
  function latestVacancies(){
    const jobs=[...openings].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
    if(!jobs.length)return '<div class="card empty"><p>Belum ada lowongan terbaru.</p></div>';
    const pages=Math.ceil(jobs.length/JOBS_PER_PAGE);
    state.latestPage=Math.max(1,Math.min(state.latestPage,pages));
    const shown=jobs.slice((state.latestPage-1)*JOBS_PER_PAGE,state.latestPage*JOBS_PER_PAGE);
    return `<div class="vacancy-list">${shown.map(jobCard).join('')}</div>${vacancyPagination(state.latestPage,pages,'latest-page','latest-vacancies')}`;
  }
  function applicantWelcome(){
    if(!hasApplicantAccess()){
      return `<section class="applicant-welcome" aria-labelledby="applicant-welcome-name"><div class="applicant-welcome-content">
        <p class="welcome-eyebrow">Rekrutmen Dosen Luar Biasa</p><h1 id="applicant-welcome-name" tabindex="-1">Portal Pelamar</h1>
        <p class="welcome-role">Temukan lowongan mengajar di Fakultas Ilmu Terapan.</p>
        <div class="welcome-counts"><a href="#/lowongan">${icon('briefcase-business',21)}<span><strong>${openVacancyCount()}</strong> Lowongan Tersedia</span></a></div>
      </div><div class="welcome-art" aria-hidden="true">${icon('briefcase-business',190)}</div></section>`;
    }
    const applications=Object.values(state.applications);
    applications.forEach(a=>ensureWorkflow(a));
    const active=applications.filter(a=>a.status!=='draft'&&!applicantPolicy.projection(a).terminal).length;
    return `<section class="applicant-welcome" aria-labelledby="applicant-welcome-name"><div class="applicant-welcome-content">
      <p class="welcome-eyebrow">Selamat datang kembali</p><h1 id="applicant-welcome-name" tabindex="-1">${esc(state.profile.name)}</h1><p class="welcome-role">Pelamar Dosen Luar Biasa</p>
      <div class="welcome-counts"><a href="#/applications" data-action="view-active-applications">${icon('file-text',21)}<span><strong>${active}</strong> Lamaran Aktif</span></a><a href="#/lowongan">${icon('briefcase-business',21)}<span><strong>${openVacancyCount()}</strong> Lowongan Tersedia</span></a></div>
    </div><div class="welcome-art" aria-hidden="true">${icon('briefcase-business',190)}</div></section>`;
  }
  function freshGraduateProfileReady(profile=state.profile){
    const fields=['name','email','phone','city','education','major','institution','expertise','jad'];
    return fields.every(key=>String(profile[key]||'').trim())&&eligibleEducation(profile.education);
  }
  function prepareFreshGraduateJourney(){
    state.applicantJourney='fresh-graduate';
    for(const [id,d] of Object.entries(state.drafts)){
      if(state.applications[id]?.status==='submitted')continue;
      d.docs=d.docs.map(file=>file?.demo?null:file);
    }
  }
  function freshGraduateEntry(onDashboard = false){
    const [title, description, label] = onDashboard
      ? ['Baru lulus S2? Mulai perjalanan mengajar Anda.', 'Kenali alur melamar tanpa pengalaman mengajar dan tanpa JAD, sesuai persyaratan lowongan.', 'Lihat alur pendaftaran '+icon('arrow-right',16)]
      : ['Panduan untuk lulusan S2', 'Kenali tahapan pendaftaran, pemeriksaan berkas, dan microteaching.', 'Baca panduan'];
    return `<section class="fresh-graduate-entry" aria-labelledby="fg-entry-title"><span class="fg-entry-icon" aria-hidden="true">${icon('graduation-cap',26)}</span><div class="fg-entry-copy"><h2 id="fg-entry-title">${title}</h2><p>${description}</p></div>${link(label,'lulusan-baru','secondary')}</section>`;
  }
  function freshGraduateNote(context='profile',p){
    const text=context==='documents'
      ? 'Siapkan ijazah, transkrip nilai, CV, KTP, surat lamaran, TOEFL, dan pas foto berlatar merah. Isi nama bank serta nomor rekening. Pilih Ya/Tidak untuk berkas JAD. Jika Ya, unggah PDF; jika Tidak, lanjutkan tanpa berkas. Sertifikat Kompetensi dilampirkan bila ada.'
      : 'Isi pendidikan, jurusan, perguruan tinggi, kontak, dan keahlian Anda. Jika belum punya pengalaman mengajar atau JAD, pilih pilihan tersebut; pengalaman dan portofolio boleh kosong.';
    return `<aside class="fg-note"><strong>${icon('graduation-cap',18)} Alur lulusan baru S2</strong><p>${text}${p&&educationPolicy.requiredLevel(p)===3?' Lowongan S2 Terapan ini memerlukan lulusan S3 — Doktor.':''}</p><a class="text-link" href="#/lulusan-baru">Lihat alur dan persiapan ${icon('arrow-up-right',14)}</a></aside>`;
  }
  function freshGraduateGuide(){
    const signedIn=hasApplicantAccess(),ready=signedIn&&freshGraduateProfileReady();
    const stages=[
      ['user-round','Lengkapi profil','Pelamar'],
      ['briefcase-business','Pilih lowongan','Pelamar'],
      ['send','Unggah & kirim lamaran','Pelamar'],
      ['clipboard-check','Pemeriksaan administrasi','SDM FIT &amp; Kaprodi'],
      ['presentation','Microteaching & hasil','Kaprodi'],
      ['file-pen-line','Informasi tanda tangan PKS','SDM FIT'],
      ['badge-check','Pemberitahuan kode dosen','SDM FIT']
    ];
    return shell(`<section class="card fg-guide fg-flow-guide" aria-labelledby="fg-flow-title"><header class="fg-flow-header"><span class="fg-eyebrow">PENDAFTARAN LULUSAN BARU</span><h1 id="fg-flow-title" tabindex="-1">Alur pendaftaran dosen</h1><div class="fg-tags"><span>${icon('graduation-cap',16)}Minimal S2</span><span>${icon('user-round',16)}Pengalaman belum wajib</span><span>${icon('file-check',16)}JAD tidak wajib</span></div></header><h2 class="sr-only">Tahapan pendaftaran</h2><ol class="fg-registration-flow" aria-label="Alur pendaftaran sampai pemberitahuan kode dosen">${stages.map(([i,title,owner],index)=>`<li class="fg-flow-step${index===stages.length-1?' fg-flow-finish':''}"><span class="fg-flow-marker" aria-hidden="true">${icon(i,22)}<span>${index+1}</span></span><div class="fg-flow-copy"><h3>${title}</h3><span class="fg-flow-owner">${owner}</span></div>${index===3||index===4?'<span class="fg-flow-condition">Jika lolos '+icon('arrow-down',13)+'</span>':''}</li>`).join('')}</ol><section class="fg-note" aria-labelledby="fg-sso-title"><h2 id="fg-sso-title">Panduan aktivasi akun SSO dosen</h2><p>Tata cara aktivasi akun SSO pegawai/dosen tersedia di website PUTI Telkom University.</p><a class="btn secondary" href="https://servicedesk.telkomuniversity.ac.id/aktivasissopegawai/" target="_blank" rel="noopener noreferrer" aria-label="Buka web PUTI, buka tab baru">Buka web PUTI ${icon('external-link',16)}</a></section><footer class="fg-flow-actions">${action(ready?'Pilih lowongan '+icon('arrow-right',16):'Mulai lengkapi profil '+icon('arrow-right',16),ready?'fresh-graduate-jobs':'start-fresh-graduate','primary')}${signedIn?link('Profil saya','profile','secondary'):action('Buat akun','register-fresh-graduate','secondary')}</footer></section>`,'Alur lulusan baru S2');
  }
  function facultyOverview(){
    const artwork={
      building:'<path d="M14 6h36v50h4v4H10v-4h4V6Zm8 8v6h6v-6h-6Zm14 0v6h6v-6h-6ZM22 25v6h6v-6h-6Zm14 0v6h6v-6h-6ZM22 36v6h6v-6h-6Zm14 0v6h6v-6h-6ZM28 49v11h8V49h-8Z" fill-rule="evenodd"/>',
      people:'<circle cx="32" cy="19" r="11"/><circle cx="10" cy="22" r="6"/><circle cx="54" cy="22" r="6"/><path d="M32 33c-12 0-19 7-19 16v5c0 3 2 5 5 5h28c3 0 5-2 5-5v-5c0-9-7-16-19-16ZM9 32c-6 0-9 5-9 11v5h10c0-5 2-10 5-13-2-2-4-3-6-3Zm46 0c-2 0-4 1-6 3 3 3 5 8 5 13h10v-5c0-6-3-11-9-11Z"/>',
      atom:'<g fill="none" stroke="currentColor" stroke-width="2.5"><ellipse cx="32" cy="32" rx="29" ry="11"/><ellipse cx="32" cy="32" rx="29" ry="11" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="29" ry="11" transform="rotate(120 32 32)"/></g><circle cx="32" cy="32" r="5.5"/>',
      rocket:'<path d="M58 5C40 1 27 8 19 22H9c-2 0-3 1-4 3L0 36c-1 2 0 4 3 4h12l9 9v12c0 3 2 4 4 3l12-6c2-1 3-3 3-5V43C57 35 64 22 58 5ZM44 13a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM12 43l9 9-8 4-5-5 4-8Z" transform="translate(2 -1) scale(.94)" fill-rule="evenodd"/>',
      graduate:'<path d="m32 4 29 9c3 1 3 4 0 5l-29 8L3 18c-3-1-3-4 0-5l29-9Z"/><path d="M18 23v7a14 14 0 0 0 28 0v-7l-14 4-14-4ZM16 43C7 47 4 52 4 60h56c0-8-3-13-12-17l-16 12-16-12Z"/><path d="M6 17v14" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="6" cy="33" r="3"/><path d="m4 34-2 8h8l-2-8Z"/>'
    };
    const facts=[
      ['building','10','Program Studi','8 Terakreditasi Unggul'],
      ['people','150+','Dosen & Staf',''],
      ['atom','70+','Laboratorium','Praktikum, Riset & Industri'],
      ['rocket','8','Pusat Penelitian','CoE & Research Alliance'],
      ['graduate','13.000+','Alumni',''],
      ['graduate','3','Guru Besar','(Profesor)']
    ];
    return `<section class="faculty-overview" aria-labelledby="faculty-overview-title">
      <header class="faculty-overview-heading"><h2 id="faculty-overview-title">Tentang Fakultas Ilmu Terapan</h2><p>Kenali lingkungan mengajar Anda di Telkom University.</p></header>
      <dl class="faculty-facts">${facts.map(([art,value,label,description])=>`<div class="faculty-fact"><span class="faculty-fact-art" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false">${artwork[art]}</svg></span><dt>${label}</dt><dd class="faculty-fact-value">${value}</dd>${description?`<dd class="faculty-fact-description">${description}</dd>`:''}</div>`).join('')}</dl>
    </section>`;
  }
  function facultyPartners(){
    const partners=[
      ['kominfo','Kominfo','kominfo.png'],
      ['telkom','Telkom Indonesia','telkom-indonesia.png'],
      ['diskominfo','Diskominfo Kota Bandung','diskominfo-bandung.jpg'],
      ['icon-plus','ICON+','icon-plus.jpg'],
      ['kadin','KADIN Indonesia','kadin.png'],
      ['voksel','PT Voksel Electric Tbk','voksel.png'],
      ['kpknl','KPKNL Bandung','kpknl.png']
    ];
    return `<section class="faculty-partners" aria-labelledby="faculty-partners-title"><h2 id="faculty-partners-title">Mitra Kerja Sama</h2><ul class="faculty-partner-grid">${partners.map(([id,name,file])=>`<li class="faculty-partner faculty-partner-${id}"><img src="assets/partners/${file}" alt="${name}" loading="lazy" decoding="async" width="220" height="140"></li>`).join('')}</ul><a class="faculty-partners-link" href="https://magang-sas.telkomuniversity.ac.id/daftar-mitra/" target="_blank" rel="noopener noreferrer">Lihat semua mitra kerja sama${icon('arrow-up-right',16)}<span class="sr-only"> (buka di tab baru)</span></a></section>`;
  }
  function dashboard(){
    const personal=hasApplicantAccess(),applications=personal?Object.values(state.applications):[];
    const submitted=applications.filter(a=>a.status==='submitted').length;
    const drafts=applications.filter(a=>a.status==='draft').length;
    const shortcuts=[['profile','user-round','Lengkapi profil','Data diri, pendidikan & pengalaman','purple',personal?profileProgress()+'% lengkap':'Masuk untuk melengkapi profil'],['lowongan','briefcase-business','Lowongan dosen','Peluang mengajar dari Program Studi','blue',openVacancyCount()+' lowongan dibuka'],['applications','file-check-2','Lamaran saya','Pantau proses dan lanjutkan draf','green',personal?submitted+' terkirim · '+drafts+' draf':'Masuk untuk melihat lamaran'],['faq','messages-square','Panduan & bantuan','Informasi proses pelamaran','gold','Mulai dari sini']];
    const services=[['profile','user-round','Data diri & profil profesional','Lengkapi informasi agar Prodi mengenal keahlian Anda.','purple'],['lowongan','graduation-cap','Jelajahi lowongan Program Studi','Bandingkan bidang mengajar, kuota, dan kebutuhan Program Studi.','blue'],['applications','clipboard-check','Pantau proses seleksi','Lihat progres, hasil administrasi, dan undangan seleksi.','green']];
    return shell(`${applicantWelcome()}${facultyOverview()}${recruitmentBanner()}${freshGraduateEntry(true)}<div class="section-heading between"><h2 class="section-kicker">Dashboard</h2><span class="small muted">Semua kebutuhan pelamaran Anda</span></div><section class="quick-grid" aria-label="Akses cepat">${shortcuts.map(([url,i,t,d,tone,meta])=>`<a class="quick-card ${tone}" href="#/${url}"><span class="quick-icon">${icon(i,22)}</span><span class="quick-title">${t}${icon('arrow-up-right',17)}</span><p>${d}</p><span class="quick-meta">${meta}</span></a>`).join('')}</section><div class="section-heading between"><h2 class="section-kicker">Layanan pelamar</h2><span class="small muted">3 layanan tersedia</span></div><section class="career-services">${services.map(([url,i,t,d,tone])=>`<a href="#/${url}" class="service-row ${tone}"><span class="quick-icon">${icon(i,20)}</span><span class="grow"><strong>${t}</strong><small>${d}</small></span>${icon('chevron-right',18)}</a>`).join('')}</section><div class="section-heading between"><div><h2>Lowongan terbaru</h2><p class="small">Peluang mengajar yang dibuka oleh Program Studi.</p></div><div class="latest-vacancies-actions"><span class="vacancies-available-count compact"><strong>${openVacancyCount()}</strong> lowongan tersedia</span><a href="#/lowongan" class="text-link">Lihat semua ${icon('arrow-right',16)}</a></div></div><section class="latest-vacancies" id="latest-vacancies" aria-label="Lowongan terbaru">${latestVacancies()}</section>${facultyPartners()}`,'Dashboard');
  }
  function fact(i,label,value,tone='',jobId=''){
    const content=`<span class="fact-icon">${icon(i,18)}</span><div><small>${label}</small><strong>${value}</strong></div>`;
    if(i==='map-pin')return `<a class="job-fact fact-interactive ${tone}" href="${esc(campusMapsUrl(value))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(value)} — buka Google Maps di tab baru">${content}</a>`;
    if(i==='calendar-days')return `<button type="button" class="job-fact fact-interactive ${tone}" data-action="open-calendar" data-job="${esc(jobId)}" aria-label="Buka kalender rekrutmen${byId[jobId]?' · '+esc(byId[jobId].title):''}">${content}</button>`;
    return `<div class="job-fact ${tone}">${content}</div>`;
  }
  const vacancyState=p=>window.FIT_VACANCY_POLICY.status(p);
  const vacancyVisualState=p=>{const state=vacancyState(p);return state.open?'open':state.label==='Closed'?'closed':'upcoming';};
  const openVacancyCount=()=>openings.filter(p=>vacancyState(p).open).length;
  function vacancyBadge(p){const availability=vacancyState(p);return availability.open?'<span class="opening-status"><span></span>Dibuka · Contoh</span>':`<span class="vacancy-closed-badge" role="status">${icon('lock-keyhole',12)}${esc(availability.label)}</span>`;}
  function vacancyApplyCta(p,label,target,variant='primary'){const availability=vacancyState(p);return availability.open||(hasApplicantAccess()&&state.applications[p.id]?.status==='submitted')?link(label,target,variant):`<button type="button" class="btn ${variant} vacancy-apply" data-vacancy-closed disabled aria-disabled="true" title="${esc(availability.reason)}">${icon('lock-keyhole',16)}${esc(availability.label)}</button>`;}
  function closedApplication(p){const availability=vacancyState(p);return shell(`${heading(availability.label==='Closed'?'Pendaftaran ditutup':'Pendaftaran belum dibuka',esc(p.title))}<section class="card vacancy-closed-note" role="status">${icon('lock-keyhole',26)}<div><h2>${esc(availability.label)}</h2><p>${esc(availability.reason)}</p><p>Lowongan ini tidak menerima lamaran baru. Lamaran yang sudah terkirim tetap dapat dipantau.</p><div class="row wrap">${vacancyApplyCta(p,'Lamar lowongan ini','apply-'+p.id+'-professional')}${link('Lihat informasi lowongan','lowongan-'+p.id,'secondary')}${link('Cari lowongan lain','lowongan','secondary')}</div></div></section>`,'Lowongan / '+availability.label);}
  function jobCard(p){
    return `<article class="vacancy-card program-theme" data-vacancy-state="${vacancyVisualState(p)}" data-job-id="${esc(p.id)}" data-program-theme="${esc(p.cardTheme||'default')}">
      <div class="vacancy-top">${programLogo(p)}<div class="vacancy-heading">
        <span class="vacancy-program-label">${esc(p.shortLabel)} · ${esc(p.level)}</span>
        <h3><a href="#/lowongan-${esc(p.id)}">${esc(p.title)}</a></h3><p>${esc(p.officialName)}</p>
        <div class="job-tags">${pill(icon('clock',13)+'Dosen Luar Biasa','neutral')}${pill(p.category,'neutral')}${pill(educationBadge(p),'neutral')}</div>
      </div><div class="vacancy-actions">${vacancyBadge(p)}${link('Lihat detail '+icon('arrow-up-right',15),'lowongan-'+p.id,'primary')}</div></div>
      <div class="vacancy-facts">${fact('map-pin','Lokasi mengajar',esc(p.location))}${fact('users-round','Dibutuhkan',p.quota+' dosen')}${fact('calendar-days','Diposting',dateLabel(p.publishedAt),'',p.id)}${fact('calendar-days','Batas lamaran',`<time datetime="${esc(p.deadline)}">${dateLabel(p.deadline)}</time>`,'',p.id)}</div>
      ${teachingSchedule.render(p,{compact:true})}
      <div class="vacancy-skills"><span>${icon('sparkles',14)}Keahlian</span><div>${p.expertiseChips.map(x=>`<span class="skill-chip">${esc(x)}</span>`).join('')}</div><small>${esc(p.code)}</small></div>
    </article>`;
  }
  function filteredJobs(){const f=state.jobs,q=f.query.trim().toLocaleLowerCase('id-ID');const jobs=openings.filter(p=>(f.category==='all'||categoryKey(p)===f.category)&&(f.program==='all'||p.programId===f.program)&&(p.salaryMin>=Number(f.minimum))&&(f.schedule==='all'||teachingSchedule.slots(p).some(slot=>slot.day===f.schedule&&slot.available))&&(f.education==='all'||educationPolicy.requiredLevel(p)===(f.education==='s3'?3:2))&&(!q||[p.title,p.officialName,p.shortLabel,...p.expertiseChips].join(' ').toLocaleLowerCase('id-ID').includes(q)));return jobs.sort((a,b)=>f.sort==='salary'?b.salaryMax-a.salaryMax:f.sort==='deadline'?a.deadline.localeCompare(b.deadline):b.publishedAt.localeCompare(a.publishedAt));}
  function filterJobs(){const result=document.getElementById('job-results');if(!result)return;const educationSummary=document.querySelector('[data-education-filter-summary]');if(educationSummary){educationSummary.hidden=state.jobs.education==='all';educationSummary.querySelector('[data-education-filter-label]').textContent=state.jobs.education==='s3'?'S3 — Doktor':'S2 — Magister';}const panel=document.querySelector('.job-search-panel');if(panel)panel.dataset.programTheme=programById[state.jobs.program]?.cardTheme||'default';const jobs=filteredJobs(),perPage=JOBS_PER_PAGE,pages=Math.max(1,Math.ceil(jobs.length/perPage));state.jobs.page=Math.max(1,Math.min(state.jobs.page,pages));const start=(state.jobs.page-1)*perPage,shown=jobs.slice(start,start+perPage);result.innerHTML=shown.length?shown.map(jobCard).join(''):`<section class="card empty">${icon('search',38)}<h2>Lowongan belum ditemukan</h2><p>Coba kata kunci lain atau sesuaikan pilihan filter Anda.</p>${action('Reset pencarian & filter','reset-job-filters')}</section>`;document.getElementById('job-result-count').innerHTML=jobs.length?`Menampilkan <strong>${start+1}–${start+shown.length}</strong> dari <strong>${jobs.length}</strong> lowongan`:'Tidak ada lowongan yang sesuai';document.getElementById('job-pagination').innerHTML=vacancyPagination(state.jobs.page,pages,'job-page','job-results');refreshIcons();}
  function jobPage(){const f=state.jobs;const options=(items,value)=>items.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${t}</option>`).join('');return shell(`${heading('Lowongan dosen','Temukan peran mengajar yang sesuai dengan keahlian dan pengalaman Anda.',`<div class="vacancies-available-count" aria-label="${openVacancyCount()} lowongan tersedia"><strong>${openVacancyCount()}</strong><span>lowongan tersedia</span></div>`)}<section class="job-search-panel program-theme" data-program-theme="${esc(programById[f.program]?.cardTheme||'default')}"><div class="job-category-tabs" aria-label="Kategori lowongan">${D.categories.map(c=>`<button type="button" data-action="job-category" data-category="${c.id}" class="${f.category===c.id?'active':''}" aria-pressed="${f.category===c.id}">${icon(c.id==='all'?'briefcase-business':c.id==='computing'?'monitor':c.id==='engineering'?'cpu':'building-2',17)}${c.id==='all'?'Semua lowongan':c.label}</button>`).join('')}</div><div class="job-search-row"><form data-form="job-search" class="job-search-form"><label class="search-box">${icon('search',19)}<input data-job-search name="query" type="search" aria-label="Cari lowongan, Prodi, atau keahlian" placeholder="Cari lowongan, Prodi, atau keahlian..." value="${esc(f.query)}"></label><button type="submit" class="btn">Cari</button></form>${action(icon('sliders-horizontal',17)+'Filter lanjutan'+icon('chevron-down',15),'toggle-job-filters','secondary',`aria-expanded="${f.expanded}" aria-controls="job-filters"`)}</div><div class="job-filter-grid" id="job-filters" ${f.expanded?'':'hidden'}><label class="field"><span>Program Studi</span><select data-job-filter="program">${options([['all','Semua Program Studi'],...programs.map(p=>[p.id,p.officialName])],f.program)}</select></label><label class="field"><span>Jadwal mengajar</span><select data-job-filter="schedule">${options([['all','Semua hari'],...teachingSchedule.days.map(day=>[day,day])],f.schedule)}</select></label><label class="field fg-education-filter"><span>Kualifikasi pendidikan</span><select data-job-filter="education">${options([['all','Semua kualifikasi'],['s2','Minimal S2 — Magister'],['s3','Minimal S3 — Doktor']],f.education)}</select></label>${action('Reset filter','reset-job-filters','text-button')}</div></section><div class="fg-filter-summary" data-education-filter-summary ${f.education==='all'?'hidden':''}><p>Menampilkan lowongan minimal <strong data-education-filter-label>${f.education==='s3'?'S3 — Doktor':'S2 — Magister'}</strong>. Periksa persyaratan setiap Prodi.</p>${action('Tampilkan semua kualifikasi','clear-education-filter','text-button')}</div>${freshGraduateEntry()}<p class="job-demo-note">${icon('info',15)}Seluruh lowongan, kuota, dan tanggal merupakan contoh untuk pratinjau.</p><div class="job-result-toolbar"><p id="job-result-count" role="status" aria-live="polite"></p><label>Urutkan:<select data-job-filter="sort" aria-label="Urutkan lowongan">${options([['latest','Terbaru'],['deadline','Batas lamaran']],f.sort)}</select></label></div><section class="vacancy-list" id="job-results" aria-label="Daftar lowongan dosen"></section><div id="job-pagination"></div>`,'Lowongan Dosen');}
  function chosen(p){return `<aside class="card chosen-program chosen-vacancy program-theme" data-vacancy-state="${vacancyVisualState(p)}" data-program-theme="${esc(p.cardTheme||'default')}"><div class="eyebrow">Lowongan yang dilamar</div>${programLogo(p)}<h3>${esc(p.title)}</h3><p>${p.officialName}</p><div class="divider"></div><div class="row muted">${campusLink(p.location)}</div><p class="small">${esc(educationPolicy.message(p))}</p><p class="small">Kode lowongan: ${p.code}</p><p class="small muted">Formulir ini digunakan untuk lamaran baru dosen LB.</p><a href="#/lowongan-${p.id}" class="text-link">Lihat detail lowongan ${icon('arrow-up-right',14)}</a></aside>`;}
  function detail(p){const application=hasApplicantAccess()?state.applications[p.id]:null;const cta=application?.status==='submitted'?(application.sample?'Lihat contoh lamaran':'Lihat lamaran saya'):application?'Lanjutkan draf':'Lamar lowongan';const target=application?.status==='submitted'?'status-'+p.id:'apply-'+p.id+'-professional';const same=openings.filter(j=>j.programId===p.programId&&j.id!==p.id);return shell(`<a class="back-link" href="#/lowongan">${icon('arrow-left',16)}Kembali ke daftar lowongan</a>${hasApplicantAccess()&&(!state.profile.phone||!state.profile.institution)?`<div class="profile-reminder">${icon('circle-alert',20)}<p><strong>Lengkapi profil Anda.</strong> Lengkapi kontak, pendidikan, dan jabatan akademik untuk pemeriksaan administrasi SDM. <a href="#/profile">Lengkapi profil ${icon('arrow-up-right',13)}</a></p></div>`:''}<div class="vacancy-detail-layout program-theme" data-vacancy-state="${vacancyVisualState(p)}" data-program-theme="${esc(p.cardTheme||'default')}"><div class="detail-main-stack"><section class="card vacancy-title-card">${programLogo(p)}<div><span class="vacancy-program-label">${esc(p.shortLabel)} · ${esc(p.level)}</span>${vacancyBadge(p)}<h1 tabindex="-1">${esc(p.title)}</h1><p class="prodi-name">${p.officialName}</p><div class="job-tags">${pill('Dosen Luar Biasa','neutral')}${pill(p.category,'neutral')}</div></div>${action(icon('link',19),'copy-job-link','icon-btn',`data-job="${p.id}" aria-label="Salin tautan lowongan"`)}</section><section class="card vacancy-information"><h2>Informasi lowongan</h2><div class="detail-facts">${fact('map-pin','Lokasi mengajar',esc(p.location))}${fact('users-round','Kuota dosen',p.quota+' orang')}${fact('user-round','Total pelamar · contoh',p.applicants+' orang')}${fact('calendar-days','Periode lamaran',dateLabel(p.publishedAt)+' – '+dateLabel(p.deadline),'',p.id)}</div>${teachingSchedule.render(p)}</section><section class="card vacancy-description"><h2>${icon('file-text',20)}Deskripsi mengajar</h2><p>${p.description?esc(p.description):`Program Studi ${esc(p.displayLabel)} membuka contoh peluang dosen luar biasa untuk bidang ${esc(p.expertiseChips[0].toLowerCase())}. Berkontribusi dalam pembelajaran terapan yang menghubungkan teori dengan praktik.`}</p><h3>Tanggung jawab</h3><ul class="body-list"><li>Menyiapkan materi, rencana pengajaran, dan studi kasus sesuai bidang.</li><li>Melaksanakan pengajaran dan pendampingan praktik mahasiswa.</li><li>Mengevaluasi tugas dan hasil pembelajaran bersama tim Prodi.</li><li>Berkoordinasi mengenai jadwal dan pelaksanaan perkuliahan.</li></ul><h3>Informasi yang perlu disiapkan</h3><ul class="body-list"><li><strong>Pendidikan minimal ${esc(requiredEducation(p))}</strong> yang relevan dengan bidang yang dilamar.</li>${p.requirements?`<li>${esc(p.requirements)}</li>`:''}<li>Bidang keahlian dan pengalaman yang relevan. Fresh graduate dapat melamar sesuai persyaratan lowongan.</li><li>Portofolio, jika ada.</li></ul><h3>Dokumen lamaran</h3><div class="document-chips">${['CV','Ijazah terakhir','Transkrip nilai','Sertifikat Kompetensi (bila ada)','Berkas JAD (pilih Ya / Tidak)','KTP','Surat Lamaran','TOEFL','Pas Foto (Latar Merah)','Nama bank & nomor rekening'].map(s=>`<span>${icon('file-check',16)}${s}</span>`).join('')}</div><p class="small muted">Daftar dokumen ini merupakan contoh. Lihat persyaratan lengkap pada lowongan Program Studi.</p>${!vacancyState(p).open?`<div class="vacancy-closed-note" role="status">${icon('lock-keyhole',18)}<p><strong>${esc(vacancyState(p).label)}</strong> · ${esc(vacancyState(p).reason)}</p></div>`:''}<div class="vacancy-apply-bar"><div><strong>Siap mengajukan lamaran?</strong><p>Periksa informasi dan dokumen Anda sebelum mengirim.</p></div>${vacancyApplyCta(p,cta+' '+icon('arrow-right',17),target)}</div></section></div><aside class="detail-side-stack"><section class="card about-prodi"><h2>Tentang Program Studi</h2><div class="row">${programLogo(p)}<div><h3>${p.officialName}</h3><p>Fakultas Ilmu Terapan</p></div></div><p>${p.focus}</p><span class="small muted">Telkom University · Bandung</span></section><section class="card"><h2>Keahlian yang dibutuhkan</h2><div class="detail-skills">${p.expertiseChips.map(s=>`<span class="skill-chip">${esc(s)}</span>`).join('')}</div></section><section class="card share-vacancy"><h2>Bagikan lowongan</h2>${action(icon('link',16)+'Salin tautan','copy-job-link','secondary full',`data-job="${p.id}"`)}</section>${same.length?`<section class="card other-vacancies"><h2>Lowongan lain di Prodi ini</h2>${same.map(j=>`<a href="#/lowongan-${j.id}"><strong>${esc(j.title)}</strong>${icon('arrow-up-right',15)}</a>`).join('')}</section>`:''}</aside></div><p class="job-demo-note">${icon('info',15)}Lowongan, kuota, dan jumlah pelamar pada halaman ini adalah data contoh.</p>`,'Lowongan Dosen / '+p.title);}
  function steps(current){return `<ol class="steps" aria-label="Tahapan lamaran" style="list-style:none;padding-left:0">${['Data pelamar','Dokumen','Tinjau & kirim'].map((s,i)=>`<li class="step${i===current?' active':i<current?' done':''}" ${i===current?'aria-current="step"':''}><span class="step-number">${i<current?icon('check',16):i+1}</span><span>${s}</span></li>`).join('')}</ol>`;}
  function applicationRequirementIssue(p, data, missingDocs) {
    const personal = 'apply-' + p.id + '-professional';
    const documents = 'apply-' + p.id + '-documents';
    if (!String(data.name || '').trim()) return {route: personal, message: 'Lengkapi nama Anda pada data pelamar.'};
    if (!eligibleEducation(data.education, p)) return {route: personal, message: educationPolicy.message(p)};
    if (state.applicantJourney === 'fresh-graduate' && !freshGraduateProfileReady()) {
      return {route: 'profile-edit', message: 'Lengkapi profil lulusan baru sebelum mengirim lamaran.'};
    }
    const jadError = jadDocuments.validate(p);
    if (jadError) return {route: documents, message: jadError};
    if (!bankDetailsComplete(data)) return {route: personal, message: 'Lengkapi nama bank dan nomor rekening (5–30 digit).'};
    if (missingDocs.length) return {route: documents, message: 'Lengkapi berkas wajib yang masih kurang (' + missingDocs.map(doc => doc.label).join(', ') + ').'};
    return null;
  }

  function apply(p,step){
    if(state.applications[p.id]?.status==='submitted')return applicationReview(p);if(!vacancyState(p).open)return closedApplication(p);const d=draft(p);let body='';
    const missing = missingApplicationDocs(d);
    const ready = step !== 'professional' && !applicationRequirementIssue(p, d, missing);
    const readyMessage = ready ? noticeBox(
      'Terima kasih sudah melengkapi persyaratan lamaran.',
      step === 'documents'
        ? 'Data dan berkas wajib Anda sudah lengkap. Pilih <strong>Tinjau lamaran</strong> untuk memeriksanya kembali.'
        : 'Data dan berkas wajib Anda sudah lengkap. Periksa ringkasan di bawah, centang konfirmasi, lalu pilih <strong>Kirim lamaran</strong>.',
      'success'
    ) : '';
    if(step==='professional'){
      body=`<form id="application-form" data-form="professional" data-program="${p.id}"><div class="form-intro"><h2>Data pelamar</h2><p>Tunjukkan pendidikan dan keahlian yang relevan. Lulusan baru dapat mengisi pengalaman sesuai kondisi sebenarnya.</p></div><div class="form-stack"><div class="field-grid">${field('Nama lengkap','name',d.name,{required:true})}${field('Pendidikan terakhir','education',d.education,{options:EDUCATION_OPTIONS,required:true,hint:educationPolicy.message(p)})}</div>${field('Bidang keahlian','expertise',d.expertise,{placeholder:'Tulis bidang keahlian Anda',hint:'Isi sesuai keahlian Anda. Pisahkan beberapa bidang dengan koma.'})}${d.jadDocumentChoice==='yes'?jafungFields(d,true):''}${field('Pengalaman mengajar','experienceStatus',d.experienceStatus,{options:['Belum memiliki pengalaman mengajar','Memiliki pengalaman mengajar'],hint:'Belum pernah mengajar tetap dapat melamar sesuai persyaratan lowongan.'})}${field('Pengalaman profesional / mengajar (opsional)','experience',d.experience,{textarea:true,placeholder:'Ceritakan pengalaman, proyek, atau kegiatan yang relevan. Boleh kosong untuk fresh graduate.'})}${field('Tautan portofolio (opsional)','portfolio',d.portfolio,{type:'url',placeholder:'https://...'})}<section class="profile-section"><h3>Data rekening</h3><p class="small">Nama bank dan nomor rekening merupakan persyaratan dosen LB.</p><div class="field-grid">${field('Nama bank','bankName',d.bankName,{required:true,placeholder:'Contoh: Bank Mandiri'})}${field('Nomor rekening','accountNumber',d.accountNumber,{required:true,placeholder:'Nomor rekening Anda',extra:'inputmode="numeric" pattern="[0-9]{5,30}" maxlength="30"',hint:'5–30 digit angka, tanpa spasi.'})}</div></section></div><div class="form-actions">${action('Simpan draf','save-draft','secondary',`data-program="${p.id}"`)}<button class="btn primary" type="submit">Lanjut ke dokumen</button></div></form>`;
    }else if(step==='documents'){
      const documentCount = requiredApplicantDocs.length - missing.length;
      body=`<div class="form-intro"><h2>Dokumen lamaran</h2><p>Lengkapi tujuh berkas wajib untuk diperiksa oleh SDM.${educationPolicy.requiredLevel(p)===3?' Ijazah dan transkrip harus sesuai pendidikan S3 — Doktor untuk lowongan S2 Terapan.':''}</p>${pill(documentCount+' / '+requiredApplicantDocs.length+' berkas wajib siap','neutral')}</div><button type="button" class="drop-zone full" data-action="pick-doc" data-program="${p.id}" data-doc="0"><span class="metric-icon">${icon('upload')}</span><strong>Pilih berkas CV atau tarik ke sini</strong><small>PDF · Maksimal 5 MB per berkas</small></button>${applicantDocumentList(d,p.id,{editable:true})}${jadDocuments.card(p,{compact:true})}${readyMessage}<div class="form-actions">${link('Kembali','apply-'+p.id+'-professional','secondary')}${action('Tinjau lamaran','review-application','primary',`data-program="${p.id}"`)}</div><p class="demo-notice">Gunakan pas foto berlatar merah. Warna latar diperiksa oleh petugas. Berkas menjadi default untuk lamaran berikutnya saat Anda menekan Tinjau lamaran. Anda dapat mengganti setiap berkas sesuai kebutuhan lowongan.</p>`;
    }else{
      body=`<form data-form="submit-application" data-program="${p.id}"><div class="form-intro"><h2>Tinjau lamaran Anda</h2>${readyMessage || '<p>Periksa data dan dokumen sebelum mengirim.</p>'}</div><section class="review-person"><div class="row">${avatar()}<div><h3>${esc(d.name)}</h3><small class="muted">${esc(state.profile.email)}</small></div></div><div class="between small"><span class="muted">Pendidikan terakhir</span><strong>${esc(d.education)}</strong></div></section><div class="review-section"><h3>Lowongan yang dilamar</h3><strong>${esc(p.title)}</strong><p class="program-name">${p.officialName}</p>${d.expertise?`<p>${esc(d.expertise)}</p>`:''}</div><div class="review-section"><h3>Jabatan akademik & pengalaman</h3><p>${esc(applicantPolicy.jadLabel(d.jad))}</p><p>${esc(d.experienceStatus||'Belum memiliki pengalaman mengajar')}</p>${d.experience?`<p style="white-space:pre-wrap">${esc(d.experience)}</p>`:''}</div><div class="review-section"><h3>Data rekening</h3><p>${esc(d.bankName||'Nama bank belum diisi')} · ${esc(d.accountNumber||'Nomor rekening belum diisi')}</p></div><div class="review-section"><h3>Dokumen</h3><p class="jad-review-choice" data-choice="${d.jadDocumentChoice||'unset'}"><span class="jad-status-light" aria-hidden="true"></span>Berkas JAD: <strong>${d.jadDocumentChoice==='yes'?'Ya — unggah berkas':d.jadDocumentChoice==='no'?'Tidak — lanjut tanpa berkas':'Belum dipilih'}</strong></p><ul class="check-list small">${d.docs.map((f,index)=>f?`<li>${icon('circle-check',17)}${documentLabel(index)}: ${esc(f.name)}${f.demo?' · contoh':''}</li>`:'').join('')}</ul>${missing.length?noticeBox('Dokumen belum lengkap','Lengkapi '+missing.map(doc=>doc.label).join(', ')+'.'):''}</div>${noticeBox('Setelah lamaran dikirim',currentProcessVersion===3?'Lamaran langsung masuk ke SDM dan dapat dilihat Kaprodi. Setelah administrasi disetujui SDM, Kaprodi menjadwalkan microteaching dan mengumumkan hasilnya. Jika lolos, Anda akan menerima informasi tanda tangan PKS dari SDM, lalu kode dosen.':'Prodi memeriksa administrasi dan menetapkan hasilnya. SDM mengecek kelengkapan berkas. Kaprodi menentukan kelulusan wawancara/microteaching; tahap selanjutnya adalah PKS melalui SDM dan pengajuan kode dosen melalui NDE.')}<label class="checkbox-row"><input type="checkbox" name="confirm" required><span>Saya telah meninjau informasi dan dokumen lamaran ini.</span></label><div class="form-actions">${link('Kembali','apply-'+p.id+'-documents','secondary')}<button class="btn primary" type="submit">Kirim lamaran</button></div></form>`;
    }
    return shell(`${heading('Ajukan lamaran',esc(p.title)+' · '+p.officialName)}${state.applicantJourney==='fresh-graduate'?freshGraduateNote(step==='documents'?'documents':'profile',p):''}${defaultsNotice()}${steps(['professional','documents','review'].indexOf(step))}<div class="two-col"><section class="card form-card">${body}</section>${chosen(p)}</div>`,'Lamaran / '+p.officialName+' / '+({professional:'Data pelamar',documents:'Dokumen',review:'Tinjau & kirim'}[step]));
  }
  function submitted(p) {
    const a = record(p);
    if (!a || a.status !== 'submitted') return status(p);
    const name = String(a.applicant?.name || '').trim();
    const greeting = name ? 'Terima kasih, ' + esc(name) + '!' : 'Terima kasih sudah melamar!';
    return shell(`<section class="card success-card submission-receipt" aria-labelledby="submission-title">
      <span class="success-symbol">${icon('circle-check',40)}</span>
      ${pill('Lamaran terkirim')}
      <h1 id="submission-title" tabindex="-1">${greeting}</h1>
      <p>Kami menghargai waktu yang Anda luangkan untuk menyiapkan lamaran dan minat Anda untuk berbagi ilmu dengan mahasiswa Fakultas Ilmu Terapan.</p>
      <div class="success-summary"><h2>${esc(p.title)}</h2><p>${esc(p.officialName)}</p>${publicBadge(a)}</div>
      <p>SDM Fakultas akan memeriksa kelengkapan berkas Anda. Buka <strong>Lamaran Saya</strong> untuk memantau hasil pemeriksaan dan informasi tahap seleksi berikutnya.</p>
      <div class="row wrap">${link('Lihat progres lamaran','status-'+p.id)}${link('Lamaran Saya','applications','secondary')}</div>
      <p class="demo-notice">Lamaran contoh ini tercatat dalam sesi pratinjau rekrutFIT.</p>
    </section>`,'Lamaran terkirim');
  }
  const EDUCATION_OPTIONS=[...educationPolicy.options];
  const eligibleEducation=(value,p)=>educationPolicy.eligible(value,p);
  // The nine internal decisions are read-only in the applicant view. Only the
  // isolated in-memory simulator and Kaprodi preview can exercise committee actions.
  const APPROVALS=[
    {id:'documents',title:'Verifikasi berkas lamaran',owner:'Admin SDM',group:'Pemeriksaan awal',requires:[],detail:'CV, ijazah dan transkrip lengkap; pendidikan terakhir memenuhi persyaratan lowongan.',note:'Berkas lengkap dan pendidikan memenuhi persyaratan awal.'},
    {id:'qualification',title:'Persetujuan kualifikasi akademik',owner:'Kaprodi',group:'Pemeriksaan awal',requires:['documents'],detail:'Bidang pendidikan, pengalaman dan keahlian sesuai dengan lowongan Prodi.',note:'Kualifikasi relevan. Pelamar dapat mengikuti microteaching.'},
    {id:'reviewer-1',title:'Penilaian penguasaan materi',owner:'Penilai 1',group:'Tes & penilaian',requires:['qualification'],gate:'microCompleted',parallel:true,detail:'Meninjau keahlian bidang, ketepatan materi, dan penerapannya.',note:'Penilaian penguasaan materi selesai dan rekomendasi disampaikan.'},
    {id:'reviewer-2',title:'Penilaian kemampuan mengajar',owner:'Penilai 2',group:'Tes & penilaian',requires:['qualification'],gate:'microCompleted',parallel:true,detail:'Meninjau metode mengajar, komunikasi, interaksi dan profesionalisme.',note:'Penilaian kemampuan mengajar selesai dan rekomendasi disampaikan.'},
    {id:'recommendation',title:'Rekomendasi akhir Prodi',owner:'Kaprodi',group:'Tes & penilaian',requires:['reviewer-1','reviewer-2'],detail:'Kedua penilaian harus selesai sebelum rekomendasi akademik diteruskan.',note:'Kaprodi merekomendasikan pelamar berdasarkan hasil kedua penilai.'},
    {id:'selection',title:'Persetujuan hasil seleksi',owner:'Pimpinan fakultas',group:'Hasil & tawaran',requires:['recommendation'],detail:'Mengesahkan rekomendasi seleksi dan kesesuaian kebutuhan dosen LB.',note:'Hasil seleksi disetujui. Pelamar lolos ke tahap tawaran.'},
    {id:'honor',title:'Persetujuan beban mengajar',owner:'SDM / Keuangan',group:'Hasil & tawaran',requires:['selection'],detail:'Beban mengajar dan periode disetujui sebelum tawaran diterbitkan.',note:'Rincian beban mengajar disetujui untuk penerbitan tawaran.'},
    {id:'administrative',title:'Verifikasi perjanjian & administrasi',owner:'SDM',group:'Administrasi & penugasan',requires:['honor'],gate:'adminSubmitted',detail:'Pelamar menerima tawaran serta mengirim perjanjian dan administrasi yang lengkap.',note:'Perjanjian dan kelengkapan administrasi telah diverifikasi.'},
    {id:'assignment',title:'Pengesahan penugasan dosen LB',owner:'Pimpinan fakultas',group:'Administrasi & penugasan',requires:['administrative'],detail:'Mengesahkan penugasan setelah seluruh persetujuan dan administrasi selesai.',note:'Penugasan disahkan dan siap diterbitkan oleh SDM.'}
  ];
  const APPROVAL_STATE={
    approved:{label:'Disetujui',icon:'circle-check',tone:'approved'},
    pending:{label:'Menunggu persetujuan',icon:'clock',tone:'pending'},
    queued:{label:'Menunggu tahap sebelumnya',icon:'lock-keyhole',tone:'queued'},
    revision:{label:'Perlu perbaikan',icon:'file-warning',tone:'revision'},
    rejected:{label:'Tidak disetujui',icon:'circle-x',tone:'rejected'},
    held:{label:'Ditunda · cadangan',icon:'pause',tone:'revision'},
    stopped:{label:'Tidak dilanjutkan',icon:'circle-minus',tone:'queued'}
  };
  function historyEvent(a,title,actor,note='',at=new Date().toISOString()){
    (a.history||(a.history=[])).push({title,actor,note,at});
  }
  const emptyRouting=()=>({version:1,toKaprodi:null,qualification:null,recommendation:null});
  function ensureWorkflow(a,programId=null){
    if(!a||a.status!=='submitted')return a;
    if(a.processVersion>=2){
      a.routing||=emptyRouting();
      if(a.processVersion===3){
        a.administrationForwardedAt||=a.submittedAt||new Date().toISOString();
        a.administrationForwardedBy||='Pelamar';
        if(!a.sdmReview && !a.schedule && !a.resultPublishedAt && a.stage!=='revision' && a.stage!=='rejected'){a.stage='sdm';a.publicStage='administration';}
      }
      a.approvals||=Object.fromEntries(APPROVALS.map(d=>[d.id,{status:'pending',at:null,note:''}]));
      a.history||=[{title:'Lamaran dikirim',actor:'Pelamar',note:a.processVersion===3?'Lamaran diterima SDM dan Kaprodi. SDM memeriksa administrasi; Kaprodi dapat melihat data pelamar.':'Lamaran masuk antrean verifikasi administrasi SDM FIT.',at:a.submittedAt||new Date().toISOString()}];
      return a;
    }
    if(a.publicStage==='submitted'&&a.stage!=='kaprodi')delete a.publicStage;if(a.approvals){a.routing||=emptyRouting();if(programId&&a.routing.toKaprodi&&!a.routing.toKaprodi.programId)a.routing.toKaprodi.programId=programId;return a;}
    const s=stageOf(a),count={kaprodi:0,microteaching:2,assessment:2,result:6,offer:7,administration:7,accepted:9,revision:1,rejected:5,waitlisted:5,'offer-declined':7}[s]||0;
    a.approvals={};a.history=[];
    const start=Date.parse(a.submittedAt||'2026-10-10T04:00:00Z');
    const time=(days,hours=0)=>new Date(start+days*86400000+hours*3600000).toISOString();
    historyEvent(a,'Lamaran dikirim','Pelamar','Lamaran masuk antrean verifikasi berkas oleh Admin SDM.',time(0));
    const days=[0,1,10,10,11,12,13,21,22];
    APPROVALS.forEach((d,i)=>{
      a.approvals[d.id]={status:i<count?'approved':'pending',at:i<count?time(days[i],1):null,note:i<count?d.note:''};
      if(i<count)historyEvent(a,d.title+' disetujui',d.owner,d.note,time(days[i],1));
    });
    if(['assessment','result','offer','administration','accepted','rejected','waitlisted','offer-declined'].includes(s)){
      a.microConfirmed=true;a.microCompleted=true;a.material={name:'Materi_microteaching_contoh.pdf',demo:true};
      historyEvent(a,'Microteaching selesai','Panitia seleksi','Hasil sesi diteruskan kepada dua penilai.',time(10));
    }
    if(count>=7){a.offerIssued=true;historyEvent(a,'Tawaran mengajar diterbitkan','SDM','Rincian beban mengajar tersedia untuk ditinjau pelamar.',time(13,2));}
    if(['administration','accepted'].includes(s)){a.offerResponse='accept';historyEvent(a,'Tawaran diterima pelamar','Pelamar','Proses dilanjutkan ke administrasi akhir.',time(14));}
    if(s==='accepted'){
      Object.assign(a,{adminSubmitted:true,adminVerified:true,assignmentIssued:true,contract:{name:'Perjanjian_Dosen_LB_contoh.pdf',demo:true}});
      historyEvent(a,'Administrasi akhir dikirim','Pelamar','Perjanjian dan data administrasi disampaikan untuk verifikasi SDM.',time(20));
      historyEvent(a,'Penugasan dosen LB diterbitkan','SDM','Seluruh persetujuan lengkap. Pelamar resmi diterima pada contoh alur ini.',time(22,2));
    }
    if(s==='revision'){
      a.approvals.qualification={status:'revision',at:time(1),note:'Lengkapi ijazah dan transkrip S2 yang terbaca jelas serta pengalaman pada CV.'};
      historyEvent(a,'Perbaikan berkas diminta','Kaprodi',a.approvals.qualification.note,time(1));
    }
    if(s==='rejected'||s==='waitlisted'){
      a.approvals.selection={status:s==='rejected'?'rejected':'held',at:time(12),note:s==='rejected'?'Lamaran belum dapat dilanjutkan pada periode ini.':'Menunggu kebutuhan atau kuota tambahan.'};
      historyEvent(a,s==='rejected'?'Seleksi tidak dilanjutkan':'Pelamar masuk daftar cadangan','Pimpinan fakultas',a.approvals.selection.note,time(12));
    }
    if(s==='offer-declined'){a.offerResponse='decline';historyEvent(a,'Tawaran ditolak pelamar','Pelamar','Proses lamaran ditutup.',time(14));}
    a.routing=emptyRouting();
    if(a.approvals.documents.status==='approved')a.routing.toKaprodi={programId,at:time(0,2),note:'Contoh lamaran diteruskan SDM kepada Program Studi.'};
    if(['approved','revision','rejected'].includes(a.approvals.qualification.status)){
      const q=a.approvals.qualification;
      a.routing.qualification={outcome:q.status,note:q.note,at:q.at,status:'received',receivedAt:q.at};
    }
    if(a.approvals.recommendation.status==='approved')a.routing.recommendation={outcome:'recommend',note:a.approvals.recommendation.note,at:a.approvals.recommendation.at,status:'received',receivedAt:a.approvals.recommendation.at};
    if(s==='revision'){a.revisionOwner='kaprodi';a.revisionKey='qualification';a.revisionNote=a.approvals.qualification.note;}
    a.history.sort((x,y)=>x.at.localeCompare(y.at));
    return a;
  }
  const approved=(a,id)=>a.approvals?.[id]?.status==='approved';
  function approvalStatus(a,d){
    ensureWorkflow(a);
    const stored=a.approvals[d.id].status;
    if(stored!=='pending')return stored;
    if(['rejected','offer-declined'].includes(stageOf(a)))return 'stopped';
    if(['revision','waitlisted'].includes(stageOf(a)))return 'queued';
    if(!d.requires.every(id=>approved(a,id)))return 'queued';
    if(d.id==='qualification'&&(!a.routing?.toKaprodi||a.routing?.qualification?.status==='sent'))return 'queued';
    if(['reviewer-1','reviewer-2'].includes(d.id)&&a.routing?.qualification?.status!=='received')return 'queued';
    if(d.id==='selection'&&a.routing?.recommendation?.status!=='received')return 'queued';
    if(d.gate&&!a[d.gate])return 'queued';
    if(d.id==='administrative'&&a.offerResponse!=='accept')return 'queued';
    return 'pending';
  }
  const approvalCount=a=>{ensureWorkflow(a);return APPROVALS.filter(d=>approved(a,d.id)).length;};
  const pendingApprovals=a=>APPROVALS.filter(d=>approvalStatus(a,d)==='pending');
  function workflowWait(a){
    const pending=pendingApprovals(a);
    if(stageOf(a)==='accepted')return 'Seluruh persetujuan selesai · penugasan terbit';
    if(['rejected','offer-declined'].includes(stageOf(a)))return 'Proses lamaran ditutup';
    if(stageOf(a)==='waitlisted')return 'Menunggu ketersediaan kuota';
    if(stageOf(a)==='revision')return 'Menunggu perbaikan berkas Anda';
    if(approved(a,'documents')&&!a.routing?.toKaprodi)return 'Menunggu SDM meneruskan lamaran ke Kaprodi';
    if(a.routing?.qualification?.status==='sent')return 'Menunggu SDM menerima hasil tinjauan Kaprodi';
    if(a.routing?.recommendation?.status==='sent')return 'Menunggu SDM menerima rekomendasi Kaprodi';
    if(pending.length)return 'Menunggu '+[...new Set(pending.map(d=>d.owner))].join(' & ');
    if(requiresAction(a))return 'Menunggu tindakan Anda';
    if(a.offerResponse==='discuss')return 'Menunggu tanggapan diskusi dari SDM';
    if(approved(a,'assignment'))return 'Menunggu SDM menerbitkan penugasan';
    if(approved(a,'honor')&&!a.offerIssued)return 'Menunggu SDM menerbitkan tawaran';
    if(stageOf(a)==='microteaching')return 'Menunggu pelaksanaan microteaching';
    return 'Menunggu pembaruan panitia';
  }
  function syncWorkflowStage(a){
    if(['revision','rejected','waitlisted','offer-declined'].includes(stageOf(a)))return;
    if(a.assignmentIssued&&APPROVALS.every(d=>approved(a,d.id))&&a.adminVerified&&a.offerResponse==='accept')a.stage='accepted';
    else if(a.offerResponse==='accept')a.stage='administration';
    else if(a.offerIssued)a.stage='offer';
    else if(approved(a,'selection'))a.stage='result';
    else if(a.microCompleted)a.stage='assessment';
    else if(approved(a,'qualification')&&a.routing?.qualification?.status==='received')a.stage='microteaching';
    else a.stage='kaprodi';
  }
  const activityTime=value=>new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'}).format(new Date(value))+' WIB';
  function approvalOverview(a){
    const count=approvalCount(a);
    return `<section class="approval-overview" aria-label="Ringkasan persetujuan"><div class="approval-overview-icon">${icon('shield-check',25)}</div><div class="approval-overview-copy"><span>PERSETUJUAN BERLAPIS</span><strong>${esc(workflowWait(a))}</strong><p>Setiap keputusan tercatat beserta penanggung jawabnya.</p></div><div class="approval-overview-progress"><label for="approval-progress"><strong>${count}<small> / ${APPROVALS.length}</small></strong><span>persetujuan selesai</span></label><progress id="approval-progress" value="${count}" max="${APPROVALS.length}">${count} dari ${APPROVALS.length}</progress></div>${action('Lihat semua '+icon('arrow-down',14),'show-approvals','secondary')}</section>`;
  }
  function approvalLedger(a){
    const groups=[...new Set(APPROVALS.map(d=>d.group))];
    return `<section class="card approval-ledger" id="approval-ledger" tabindex="-1"><div class="approval-section-heading"><div><h2>Daftar persetujuan</h2><p>9 pemeriksaan internal dari lamaran masuk sampai penugasan disahkan.</p></div>${pill(approvalCount(a)+' / '+APPROVALS.length+' selesai','neutral')}</div><p class="approval-parallel-note">${icon('users-round',16)}Penilai 1 dan Penilai 2 bekerja paralel. Rekomendasi Kaprodi menunggu keduanya.</p>${groups.map(group=>`<section class="approval-group"><h3>${group}</h3>${APPROVALS.filter(d=>d.group===group).map(d=>{
      const status=approvalStatus(a,d),meta=APPROVAL_STATE[status],storedDecision=a.approvals[d.id],decision=d.id==='recommendation'&&!staffRoute(route)&&a.routing?.recommendation?.status==='sent'?{...storedDecision,note:'Rekomendasi dikirim Kaprodi. Menunggu penerimaan dan tindak lanjut SDM.'}:storedDecision,idx=APPROVALS.indexOf(d);
      const blocked=d.gate==='microCompleted'&&!a.microCompleted?'Menunggu pelaksanaan microteaching.':d.gate==='adminSubmitted'&&!a.adminSubmitted?'Menunggu penerimaan tawaran dan pengiriman administrasi akhir.':'Menunggu persetujuan yang menjadi prasyarat.';
      return `<details class="approval-row ${meta.tone}"><summary><span class="approval-number">${status==='approved'?icon('check',14):idx+1}</span><span class="approval-row-copy"><strong>${d.title}</strong><span>${d.owner}${d.parallel?' <em>Paralel</em>':''}</span></span><span class="approval-status ${meta.tone}">${icon(meta.icon,13)}${meta.label}</span>${icon('chevron-down',14)}</summary><div class="approval-row-detail"><p>${d.detail}</p><p><strong>Status:</strong> ${esc(decision.note||(status==='pending'?'Pemeriksaan siap diproses oleh '+d.owner+'.':status==='stopped'?'Proses lamaran telah ditutup.':blocked))}</p>${decision.at?`<small>${esc(d.owner)} · ${activityTime(decision.at)} · pratinjau</small>`:''}</div></details>`;
    }).join('')}</section>`).join('')}<p class="approval-policy-note">Rancangan alur persetujuan. Pembagian kewenangan final mengikuti ketentuan Prodi, fakultas, dan SDM.</p></section>`;
  }
  function activityHistory(a){
    ensureWorkflow(a);
    const internal=route==='kaprodi'||route.startsWith('kaprodi/'),received=a.routing?.recommendation?.status==='received',packetVisible=internal||sdmRoute(route)&&['sent','received'].includes(a.routing?.recommendation?.status)||received;
    const events=(a.history||[]).filter(h=>internal||(!h.internal||packetVisible)&&(!/Nilai Kaprodi disimpan/.test(h.title)||packetVisible)).map(h=>!internal&&!packetVisible&&/rekomendasi/i.test(h.title)&&h.actor==='Kaprodi'?{...h,note:'Kaprodi mengirim hasil kepada SDM. Menunggu penerimaan dan tindak lanjut SDM.'}:h);
    return `<details class="card approval-history"><summary><span>${icon('history',19)}Riwayat aktivitas</span><small>${events.length} aktivitas</small>${icon('chevron-down',16)}</summary><ol>${[...events].reverse().map(event=>`<li><span class="history-dot"></span><div><strong>${esc(event.title)}</strong><p>${esc(event.note)}</p><small>${esc(event.actor)} · <time datetime="${esc(event.at)}">${activityTime(event.at)}</time></small></div></li>`).join('')}</ol></details>`;
  }
  function routingOverview(a){
    const r=a.routing||emptyRouting(),latest=r.recommendation||r.qualification;
    const steps=[
      ['Pelamar → SDM',a.submittedAt,'Lamaran diterima SDM'],
      ['SDM → Kaprodi',r.toKaprodi?.at,r.toKaprodi?'Berkas diteruskan ke Program Studi':'Menunggu verifikasi dan pengiriman SDM'],
      ['Kaprodi → SDM',latest?.at,latest?(r.recommendation?'Rekomendasi dikirim ke SDM':'Hasil tinjauan dikirim ke SDM'):'Menunggu hasil tinjauan Kaprodi'],
      ['SDM menindaklanjuti',latest?.status==='received'?latest.receivedAt:null,latest?.status==='received'?'Hasil diterima dan ditindaklanjuti SDM':'Menunggu SDM menerima hasil Kaprodi']
    ];
    return `<section class="card applicant-routing"><div><span>${icon('send',20)}</span><div><h2>Perjalanan pengiriman lamaran</h2><p>SDM menghubungkan pelamar dan Kaprodi. Setiap pengiriman dan penerimaan tercatat.</p></div></div><ol>${steps.map(([title,at,description])=>`<li class="${at?'complete':''}"><span>${icon(at?'circle-check':'clock',18)}</span><div><strong>${title}</strong><p>${esc(description)}</p>${at?`<small>${activityTime(at)}</small>`:''}</div></li>`).join('')}</ol></section>`;
  }
  function simulationEvents(a){
    const result=[];
    if(approved(a,'documents')&&!a.routing?.toKaprodi)result.push({id:'forward-kaprodi',title:'Teruskan lamaran ke Kaprodi',owner:'SDM'});
    if(a.routing?.qualification?.status==='sent')result.push({id:'receive-qualification',title:'Terima hasil tinjauan Kaprodi',owner:'SDM'});
    if(a.routing?.recommendation?.status==='sent')result.push({id:'receive-recommendation',title:'Terima rekomendasi Kaprodi',owner:'SDM'});
    if(stageOf(a)==='microteaching'&&a.microConfirmed&&a.material&&!a.microCompleted)result.push({id:'micro-complete',title:'Catat microteaching selesai',owner:'Panitia seleksi'});
    if(stageOf(a)==='result'&&approved(a,'honor')&&!a.offerIssued)result.push({id:'issue-offer',title:'Terbitkan tawaran mengajar',owner:'SDM'});
    if(stageOf(a)==='offer'&&a.offerResponse==='discuss')result.push({id:'reply-offer',title:'Tanggapi diskusi tawaran',owner:'SDM'});
    if(stageOf(a)==='administration'&&approved(a,'assignment')&&a.adminVerified&&!a.assignmentIssued)result.push({id:'issue-assignment',title:'Terbitkan penugasan dosen LB',owner:'SDM'});
    return result;
  }
  function simulationPanel(p,a){
    const attrs=recruitmentAttrs(p,'flow'),pending=pendingApprovals(a),events=simulationEvents(a);
    return `<section class="approval-simulator"><div class="simulator-heading"><div><span class="simulator-label">${icon('layers',15)}SIMULASI ALUR LENGKAP</span><h2>Coba setiap persetujuan sampai diterima</h2><p>Gunakan aksi petugas di bawah. Tindakan pelamar tetap melalui formulir pada tahap yang aktif. Simulasi ini terpisah dari Lamaran Saya.</p></div>${action(icon('rotate-ccw',14)+'Ulangi','reset-approval-demo','text-button',attrs)}</div><div class="simulator-actions">${pending.map(d=>`<div class="simulator-action"><span>${d.owner}</span><strong>${d.title}</strong>${action(icon('check',14)+'Setujui · simulasi','demo-approval','primary',`${attrs} data-approval="${d.id}"`)}</div>`).join('')}${events.map(event=>`<div class="simulator-action"><span>${event.owner}</span><strong>${event.title}</strong>${action('Jalankan · simulasi '+icon('arrow-right',14),'demo-workflow-event','primary',`${attrs} data-event="${event.id}"`)}</div>`).join('')}${!pending.length&&!events.length?`<div class="simulator-wait">${icon(stageOf(a)==='accepted'?'badge-check':'info',20)}<div><strong>${stageOf(a)==='accepted'?'Alur selesai — dosen LB diterima':esc(workflowWait(a))}</strong><p>${stageOf(a)==='accepted'?'Sembilan persetujuan lengkap dan penugasan diterbitkan.':requiresAction(a)?'Selesaikan tindakan pelamar pada kartu tahap di bawah untuk membuka persetujuan berikutnya.':'Lihat status dan tindak lanjut pada kartu tahap di bawah.'}</p></div></div>`:''}</div><div class="row wrap"><a class="text-link" href="#/status-${p.id}">Kembali ke progres lamaran saya ${icon('arrow-up-right',13)}</a>${p.id==='rpla-web'?'<a class="text-link" href="#/kaprodi/detail/ayu">Buka ruang Kaprodi →</a>':''}</div></section>`;
  }
  function simulationEntry(p){return `<section class="approval-demo-entry"><span>${icon('route',24)}</span><div><h2>Ingin melihat alur sampai diterima?</h2><p>Coba alur dari lamaran terkirim melewati 9 persetujuan hingga penugasan terbit, dengan data contoh.</p></div>${link('Coba simulasi alur '+icon('arrow-right',15),'simulation-'+p.id,'secondary')}</section>`;}
  function handleWorkflowDemo(name,el){
    if(el.dataset.preview!=='flow'||!byId[el.dataset.program])return;
    const p=byId[el.dataset.program];
    if(name==='reset-approval-demo'){delete state.recruitmentPreviews[p.id+'__flow'];render();toast('Simulasi dimulai kembali dari lamaran terkirim.');return;}
    const a=record(p,'flow');
    if(name==='demo-approval'){
      const d=APPROVALS.find(item=>item.id===el.dataset.approval);
      if(!d||approvalStatus(a,d)!=='pending')return;
      const at=new Date().toISOString();a.approvals[d.id]={status:'approved',at,note:d.note};
      if(d.id==='qualification')a.routing.qualification={outcome:'approved',note:d.note,at,status:'sent'};
      if(d.id==='recommendation')a.routing.recommendation={outcome:'recommend',note:d.note,at,status:'sent'};
      if(d.id==='administrative')a.adminVerified=true;
      historyEvent(a,d.title+' disetujui',d.owner,d.note,at);
    }else if(name==='demo-workflow-event'){
      const event=simulationEvents(a).find(item=>item.id===el.dataset.event);if(!event)return;
      if(event.id==='forward-kaprodi')a.routing.toKaprodi={programId:p.programId,at:new Date().toISOString(),note:'Lamaran diteruskan SDM ke Kaprodi.'};
      if(event.id==='receive-qualification')a.routing.qualification={...a.routing.qualification,status:'received',receivedAt:new Date().toISOString()};
      if(event.id==='receive-recommendation')a.routing.recommendation={...a.routing.recommendation,status:'received',receivedAt:new Date().toISOString()};
      if(event.id==='micro-complete')a.microCompleted=true;
      if(event.id==='issue-offer')a.offerIssued=true;
      if(event.id==='reply-offer'){a.offerResponse=null;a.offerDiscussionResolved=true;}
      if(event.id==='issue-assignment')a.assignmentIssued=true;
      historyEvent(a,event.title,event.owner,event.id==='reply-offer'?'Contoh balasan: ketentuan tetap sesuai tawaran. Pelamar dapat meninjau dan memberi tanggapan kembali.':'Aktivitas petugas dicatat dalam simulasi.');
    }else return;
    syncWorkflowStage(a);render();toast('Simulasi diperbarui: '+workflowWait(a)+'.');
  }

  const SELECTION_STEPS=[
    {id:'kaprodi',title:'Pemeriksaan SDM & Kaprodi',owner:'Admin SDM → Kaprodi',detail:'Pelamar mengirim ke SDM. SDM memverifikasi dan meneruskan ke Kaprodi. Hasil tinjauan Kaprodi dikirim kembali melalui SDM.'},
    {id:'microteaching',title:'Microteaching',owner:'Pelamar & tim penilai',detail:'Unggah materi, praktik mengajar, dan tanya jawab.'},
    {id:'assessment',title:'Penilaian tim',owner:'Dua penilai → Kaprodi',detail:'Dua penilaian paralel, lalu Kaprodi mengirim rekomendasi kepada SDM untuk diterima dan ditindaklanjuti.'},
    {id:'result',title:'Hasil seleksi',owner:'Pimpinan fakultas',detail:'Keputusan hasil setelah persetujuan fakultas; dilanjutkan persetujuan beban mengajar.'},
    {id:'offer',title:'Tawaran mengajar',owner:'Prodi / SDM & pelamar',detail:'Tinjau mata kuliah, beban, jadwal, dan periode.'},
    {id:'administration',title:'Administrasi akhir',owner:'Pelamar & SDM',detail:'Lengkapi perjanjian dan tunggu verifikasi SDM.'},
    {id:'accepted',title:'Diterima sebagai Dosen LB',owner:'Pimpinan fakultas & SDM',detail:'Penugasan disahkan lalu diterbitkan; lanjut ke orientasi mengajar.'}
  ];
  const STAGE_INFO={kaprodi:['Sedang diperiksa Kaprodi','clock','blue'],microteaching:['Jadwal microteaching','presentation','blue'],assessment:['Sedang dinilai tim','users-round','blue'],result:['Lolos seleksi','circle-check',''],offer:['Tawaran mengajar','file-badge','gold'],administration:['Administrasi akhir','clipboard-check','blue'],accepted:['Diterima sebagai Dosen LB','badge-check',''],revision:['Perlu perbaikan berkas','file-warning','gold'],rejected:['Belum lolos seleksi','circle-x','neutral'],waitlisted:['Daftar cadangan','clock','gold'],'offer-declined':['Tawaran ditolak pelamar','circle-minus','neutral']};
  const FINISHED_STAGES=['accepted','rejected','offer-declined'];
  const PREVIEW_STAGES=[...SELECTION_STEPS.map(s=>[s.id,s.title]),['revision','Perlu perbaikan berkas'],['rejected','Belum lolos seleksi'],['waitlisted','Daftar cadangan'],['offer-declined','Tawaran ditolak']];
  const scenarioData={'needs-repair':'revision',interview:'microteaching',accepted:'accepted',rejected:'rejected'};
  const stageOf=a=>a?.stage||'kaprodi';
  const stageInfo=a=>{ensureWorkflow(a);if(a?.processVersion>=2){const f=applicantPolicy.projection(a);return [f.label,f.rejected?'circle-x':f.terminal?'circle-check':'clock',f.tone];}if(stageOf(a)==='kaprodi')return !approved(a,'documents')?['Lamaran diterima SDM','files','blue']:!a.routing?.toKaprodi?['Menunggu diteruskan SDM','send','blue']:a.routing?.qualification?.status==='sent'?['Hasil tinjauan menunggu SDM','inbox','blue']:['Sedang ditinjau Kaprodi','clipboard-check','blue'];return STAGE_INFO[stageOf(a)]||STAGE_INFO.kaprodi;};
  const stageIndex=a=>({revision:a.revisionKey==='administrative'?5:0,rejected:approved(a,'qualification')?3:0,waitlisted:3,'offer-declined':4}[stageOf(a)]??Math.max(0,SELECTION_STEPS.findIndex(s=>s.id===stageOf(a))));
  const stageBadge=a=>{const [t,i,c]=stageInfo(a);return pill(icon(i,14)+t,c);};
  function requiresAction(a){if(a.status==='draft')return false;const s=stageOf(a);return s==='revision'||s==='microteaching'&&!!a.schedule&&(!a.microConfirmed||!a.material)||s==='offer'&&!a.offerResponse||s==='administration'&&!a.adminSubmitted;}
  function record(p,preview=null){return preview?publicRecord(p,preview):ensureWorkflow(state.applications[p.id]||null,p.programId);}
  function recruitmentContext(el){const p=byId[el.dataset.program];const preview=el.dataset.preview||null;return {p,preview,a:p?record(p,preview):null};}
  const recruitmentAttrs=(p,preview)=>`data-program="${p.id}" data-preview="${preview||''}"`;
  const stageHeading=(title,description,i='clock',tone='')=>`<div class="stage-intro ${tone}"><span class="stage-symbol">${icon(i,26)}</span><div><h2>${title}</h2><p>${description}</p></div></div>`;
  const noticeBox=(title,text,tone='')=>`<div class="recruitment-notice ${tone}">${icon(tone==='success'?'circle-check':'info',18)}<div><strong>${title}</strong><p>${text}</p></div></div>`;
  function demoSelector(p,preview){return `<details class="recruitment-preview"><summary>${icon('layers',15)}Pratinjau tahapan seleksi<span>Data simulasi</span></summary><p>Pilih contoh tahap untuk meninjau desain. Pilihan ini tidak mengubah progres lamaran Anda.</p><label class="field"><span>Lihat contoh tahap</span><select data-recruitment-preview><option value="simulation-${p.id}" ${preview==='flow'?'selected':''}>Simulasi alur lengkap · 9 persetujuan</option><option value="status-${p.id}" ${!preview?'selected':''}>Kembali ke lamaran saya</option>${PREVIEW_STAGES.map(([id,t])=>`<option value="preview-${p.id}-${id}" ${id===preview?'selected':''}>${t}</option>`).join('')}</select></label></details>`;}
  function selectionTimeline(a){const idx=stageIndex(a),end=FINISHED_STAGES.includes(stageOf(a)),accepted=stageOf(a)==='accepted';return `<section class="card recruitment-timeline-card"><div class="between"><h2>Alur seleksi</h2><small>${accepted?'Selesai':`Tahap ${idx+1} dari ${SELECTION_STEPS.length}`}</small></div><p>Setiap tahap diperbarui oleh pihak yang bertanggung jawab.</p><ol class="recruitment-timeline">${SELECTION_STEPS.map((s,i)=>{const done=accepted||i<idx,current=!accepted&&i===idx;return `<li class="${done?'complete':current?'current':end?'stopped':''}" ${current?'aria-current="step"':''}><span class="selection-dot">${done?icon('check',14):i+1}</span><div><strong>${s.title}</strong><small>${done?'Selesai':current?stageInfo(a)[0]:end?'Tidak dilanjutkan':'Menunggu tahap sebelumnya'}</small><span>${s.owner}</span></div></li>`;}).join('')}</ol></section>`;}
  function selectionGuide(){return `<section class="card recruitment-guide"><h2>Alur pelamar dosen LB</h2><p>${currentProcessVersion===3?'Kirim lamaran, tunggu pemeriksaan SDM, lalu ikuti microteaching Kaprodi setelah administrasi disetujui. Jika lolos microteaching, SDM menyampaikan informasi tanda tangan PKS, lalu mengirim kode dosen.':'Tujuh tahap dari pengiriman lamaran, pemeriksaan administrasi dan seleksi, hingga tanda tangan PKS serta pemberitahuan kode dosen.'}</p><ol>${applicantPolicy.steps.map((s,i)=>`<li><span>${i+1}</span><div><strong>${s.title}</strong><p>${s.detail}</p></div></li>`).join('')}</ol></section>`;}
  function applications(empty=false){
    const entries=empty?[]:Object.entries(state.applications).filter(([id])=>byId[id]);entries.forEach(([,a])=>ensureWorkflow(a));
    const category=a=>a.status==='draft'?'draft':applicantPolicy.projection(a).terminal?'finished':publicActionNeeded(a)?'action':'active';
    const f=state.appFilter,shown=entries.filter(([,a])=>f==='all'||f==='active'&&a.status!=='draft'&&!applicantPolicy.projection(a).terminal||category(a)===f);
    const filters=[['all','Semua'],['active','Dalam proses'],['action','Perlu tindakan'],['draft','Draf'],['finished','Selesai']];
    return shell(`${heading('Lamaran Saya','Pantau pemeriksaan SDM, microteaching Kaprodi, informasi tanda tangan PKS, dan kode dosen.',link('Cari lowongan','lowongan'))}<nav class="application-filters" aria-label="Filter lamaran">${filters.map(([key,label])=>`<button data-action="filter-applications" data-filter="${key}" class="${f===key?'active':''}" aria-pressed="${f===key}">${label}</button>`).join('')}</nav><div class="applications-list">${shown.map(([id,a])=>{const p=byId[id],f=publicLampProjection(a),draft=a.status==='draft';
      const hasResult = a.resultPublishedAt && applicantPolicy.microteachingResultPhase?.(a, p.programId);
      const label = draft ? 'Lanjutkan draf' : hasResult ? 'Lihat hasil microteaching' : 'Lihat progres';
      return `<article class="card tracked-application"><div class="tracked-application-top">${programLogo(p)}<div class="grow"><h2>${esc(p.title)}</h2><p>${esc(p.officialName)}</p><small>${esc(p.code)}</small></div>${draft?pill('Draf','gold'):publicBadge(a)}</div>${draft?'<p>Lengkapi data profesional dan dokumen sebelum mengirim.</p>':`<div class="tracked-progress" aria-label="Tahap ${Math.min(f.index+(f.passedCurrent?2:1),applicantPolicy.steps.length)} dari ${applicantPolicy.steps.length}">${applicantPolicy.steps.map((_,i)=>`<span class="${publicLampStatus(f,i)==='passed'?'done':publicLampStatus(f,i)==='processing'?'current':''}" data-signal="${publicLampStatus(f,i)}"></span>`).join('')}</div><p class="tracked-next">${esc(f.next)}</p>`}<div class="tracked-application-footer"><span>${draft?'Belum dikirim':f.terminal?'Proses selesai':`Tahap ${Math.min(f.index+(f.passedCurrent?2:1),applicantPolicy.steps.length)} dari ${applicantPolicy.steps.length}`}</span>${link(label,draft?'apply-'+id+'-professional':'status-'+id,'primary')}</div></article>`;}).join('')||`<section class="card empty"><h2>Belum ada lamaran pada kategori ini</h2>${link('Jelajahi lowongan','lowongan')}</section>`}</div>${publicSelector(byId['rpla-web'],null)}`,'Lamaran Saya');
  }
  function applicationNext(a){switch(stageOf(a)){case 'kaprodi':return !approved(ensureWorkflow(a),'documents')?'Lamaran diterima SDM untuk pemeriksaan berkas.':!a.routing?.toKaprodi?'Berkas terverifikasi. Menunggu SDM meneruskan lamaran ke Kaprodi.':a.routing?.qualification?.status==='sent'?'Kaprodi telah mengirim hasil tinjauan. Menunggu SDM menerima dan menyampaikan tindak lanjut.':'SDM telah meneruskan lamaran. Kaprodi sedang meninjau kualifikasi Anda.';case 'microteaching':return !a.schedule?'Kualifikasi disetujui. Menunggu SDM menetapkan jadwal microteaching.':a.microConfirmed&&a.material?'Persiapan tercatat. Hadiri microteaching sesuai jadwal.':'Lihat jadwal, unggah materi, dan konfirmasikan kehadiran microteaching.';case 'assessment':return workflowWait(a)+'. Rekomendasi Kaprodi memerlukan hasil kedua penilai.';case 'result':return 'Hasil seleksi disetujui fakultas. '+workflowWait(a)+'.';case 'offer':return a.offerResponse==='discuss'?'Permintaan diskusi tawaran menunggu tanggapan SDM.':'Tinjau rincian tawaran mengajar dan sampaikan keputusan Anda.';case 'administration':return a.adminSubmitted?'Berkas terkirim. Menunggu verifikasi SDM dan penerbitan penugasan.':'Lengkapi perjanjian mengajar dan data administrasi akhir.';case 'accepted':return 'Penugasan dosen LB diterbitkan. Lihat orientasi dan rencana mengajar Anda.';case 'revision':return 'Perbaiki berkas sesuai catatan '+(a.revisionOwner==='sdm'?'SDM':'Kaprodi')+' sebelum batas waktu.';case 'waitlisted':return 'Anda masuk daftar cadangan. Tunggu kabar jika ada kebutuhan atau kuota tambahan.';case 'offer-declined':return 'Anda menolak tawaran mengajar. Proses lamaran ini telah ditutup.';case 'rejected':return 'Seleksi lamaran ini selesai. Anda dapat melihat peluang mengajar lainnya.';default:return '';}}
  function appointment(p,a,preview,type){const schedule=selectionSchedule(a)||(preview?{...selectionDemo,location:'Ruang seleksi FIT · Bandung (contoh)'}:null);if(!schedule)return `${stageHeading('Menunggu jadwal microteaching','Kualifikasi telah disetujui. SDM akan menentukan tanggal, waktu, dan lokasi seleksi.','calendar-clock')}${noticeBox('Jadwal belum diterbitkan','Konfirmasi kehadiran dan unggah materi dibuka setelah SDM menerbitkan jadwal.')}`;const confirmed=a.microConfirmed,attrs=recruitmentAttrs(p,preview);return `${stageHeading('Jadwal microteaching','Siapkan sesi praktik mengajar dan tanya jawab bersama tim penilai.','presentation')}<div class="selection-details">${fact('calendar-days',a.schedule?'Tanggal':'Tanggal · contoh',dateLabel(schedule.date),'',p.id)}${fact('clock','Waktu · WIB',esc(schedule.time))}${fact('map-pin','Pelaksanaan',esc(schedule.location))}${fact('user-round','Penanggung jawab','Tim dosen pengampu')}</div>${noticeBox('Materi microteaching','Contoh agenda: 15 menit mengajar dan 10 menit tanya jawab. Topik: '+esc(p.expertiseChips[0])+'. Siapkan tujuan pembelajaran, materi, dan contoh penerapannya.')}${`<section class="selection-upload"><h3>Materi mengajar</h3><p>PDF atau PPTX, maksimal 10 MB. Berkas digunakan untuk sesi pratinjau.</p><div class="uploaded-file">${icon(a.material?'file-check':'upload',20)}<span>${a.material?esc(a.material.name):'Belum ada materi yang dipilih'}</span></div><div class="row wrap"><label class="btn secondary upload-label">${icon('upload',16)}${a.material?'Ganti materi':'Pilih materi'}<input type="file" data-recruitment-file="material" ${attrs} accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"></label>${action('Gunakan materi contoh','recruitment-sample','text-button',`${attrs} data-kind="material"`)}</div></section>`}<div class="selection-cta">${confirmed?noticeBox('Kehadiran dikonfirmasi','Jadwal tetap berlaku sampai panitia menyetujui perubahan.','success'):action(icon('check',16)+'Konfirmasi hadir','confirm-selection','primary',`${attrs} data-stage="${type}"`)}<p>Konfirmasi kehadiran tidak mengubah hasil atau meluluskan tahap seleksi.</p></div>${a.scheduleRequest?.stage===type&&!a.scheduleRequest.status?noticeBox('Permintaan perubahan jadwal terkirim','Usulan: '+esc(a.scheduleRequest.time.replace('T',' '))+' WIB. Jadwal lama tetap berlaku hingga panitia menyetujui perubahan.'):`<details class="schedule-request"><summary>Berhalangan hadir? Ajukan perubahan jadwal</summary><form data-form="selection-schedule" ${attrs}><div class="form-stack">${field('Usulan waktu pengganti (WIB)','time','',{type:'datetime-local',required:true})}${field('Alasan perubahan','reason','',{textarea:true,required:true,placeholder:'Jelaskan kendala dan ketersediaan Anda.'})}<button class="btn secondary" type="submit">Kirim permintaan</button></div></form></details>`}`;}
  function offerTerms(p,a={}){
    const o=a.offer;
    return `<dl class="offer-terms"><div><dt>Peran</dt><dd>Dosen Luar Biasa</dd></div><div><dt>Program Studi</dt><dd>${esc(p.officialName)}</dd></div><div><dt>Mata kuliah / bidang</dt><dd>${esc(o?.subject||p.expertiseChips[0])}</dd></div><div><dt>Periode penugasan${o?'':' · contoh'}</dt><dd>${o?dateLabel(o.starts_on)+'–'+dateLabel(o.ends_on):'Semester Genap 2026/2027<br>1 Februari–30 Juni 2027'}</dd></div><div><dt>Beban mengajar${o?'':' · contoh'}</dt><dd>${o?esc(o.credits)+' SKS · '+esc(o.classes)+' kelas · '+esc(o.meetings)+' pertemuan':'2 SKS · 1 kelas · 14 pertemuan'}</dd></div><div><dt>Jadwal mengajar${o?'':' · contoh'}</dt><dd>${esc(o?.schedule||'Selasa, 10.00–11.40 WIB')}</dd></div></dl>`;
  }
  function recruitmentPanel(p,a,preview){const s=stageOf(a),attrs=recruitmentAttrs(p,preview);
    if(s==='kaprodi')return `${stageHeading(!approved(a,'documents')?'Berkas diterima SDM':!a.routing?.toKaprodi?'Menunggu diteruskan ke Kaprodi':a.routing?.qualification?.status==='sent'?'Hasil tinjauan dikirim ke SDM':'Lamaran sedang ditinjau Kaprodi',!approved(a,'documents')?'SDM memeriksa kelengkapan lamaran sebelum meneruskannya ke Program Studi.':!a.routing?.toKaprodi?'Berkas telah diverifikasi. SDM akan meneruskan lamaran kepada Kaprodi yang sesuai dengan lowongan.':a.routing?.qualification?.status==='sent'?'Kaprodi telah mengirim hasil tinjauan. SDM akan menerima dan menyampaikan tindak lanjut melalui halaman ini.':'SDM telah meneruskan lamaran. Kaprodi meninjau kesesuaian kualifikasi lalu mengirimkan hasilnya kembali ke SDM.','clipboard-list')}<ul class="selection-checklist"><li>${icon('graduation-cap',19)}Pendidikan minimal ${esc(requiredEducation(p))}.</li><li>${icon('badge-check',19)}Bidang pendidikan dan keahlian yang relevan.</li><li>${icon('briefcase-business',19)}Pengalaman profesional atau mengajar.</li><li>${icon('files',19)}Kelengkapan CV, ijazah, dan transkrip.</li></ul>${noticeBox('SDM sebagai penghubung','Seluruh pengiriman lamaran, hasil tinjauan, permintaan perbaikan, dan rekomendasi diteruskan melalui SDM.')}<a class="btn secondary" href="#/application-${p.id}">${icon('file-text',16)}Lihat berkas lamaran</a>`;
    if(s==='microteaching')return appointment(p,a,preview,s);
    if(s==='assessment')return `${stageHeading('Sedang dinilai oleh tim dosen pengampu','Microteaching telah selesai. Tim dosen pengampu sedang menilai lamaran Anda dan menyiapkan rekomendasi kepada Kaprodi.','users-round')}<div class="assessment-grid">${[['Keahlian bidang','Penguasaan materi dan kesesuaian pengalaman.'],['Kemampuan mengajar','Struktur materi, penjelasan, dan metode pembelajaran.'],['Komunikasi','Interaksi, tanya jawab, dan penyampaian gagasan.'],['Profesionalisme','Kesiapan, sikap, serta komitmen mengajar.']].map(([t,d])=>`<div>${icon('check',16)}<strong>${t}</strong><p>${d}</p></div>`).join('')}</div>${noticeBox('Persetujuan tim sedang diproses','Penilai 1 dan Penilai 2 memberikan penilaian masing-masing. Setelah keduanya selesai, Kaprodi mengirim rekomendasi kepada SDM. SDM menerima hasil tersebut dan menindaklanjuti persetujuan fakultas.')}`;
    if(s==='result')return `${stageHeading('Anda lolos seleksi','Selamat, Anda memenuhi hasil seleksi untuk posisi yang dilamar.','circle-check','success')}<div class="result-summary"><span>Hasil seleksi</span><strong>Lolos ke tahap tawaran mengajar</strong><p>${esc(p.title)}<br>${p.officialName}</p></div>${noticeBox('Tahap berikutnya: tawaran mengajar','SDM / Keuangan menyetujui beban mengajar, lalu SDM menerbitkan tawaran. Anda dapat melihat persetujuannya di bawah.')}<p class="selection-footnote">Status diterima sebagai dosen LB ditetapkan setelah tawaran disepakati, administrasi diverifikasi, dan penugasan diterbitkan.</p>`;
    if(s==='offer')return `${stageHeading('Tawaran mengajar untuk Anda','Pelajari seluruh rincian sebelum menyampaikan keputusan.','file-badge')}<div class="offer-deadline">${icon('calendar-clock',17)}${a.offer?.deadline?'Batas tanggapan: '+dateLabel(a.offer.deadline)+', 23.59 WIB':a.offer?'Batas tanggapan mengikuti arahan SDM':'Batas tanggapan: 30 Oktober 2026, 23.59 WIB · contoh'}</div>${offerTerms(p,a)}${noticeBox('Perjanjian mengajar dosen LB','Tawaran ini untuk penugasan dosen luar biasa pada periode yang tercantum. Ketentuan lengkap mengikuti perjanjian Prodi / SDM.')}${a.offerDiscussionResolved?noticeBox('Tanggapan SDM',esc(a.offerDiscussionReply?.note||'Ketentuan tetap sesuai tawaran. Tinjau kembali dan sampaikan pilihan Anda.')):''}${a.offerResponse==='discuss'?noticeBox('Permintaan diskusi tercatat','SDM akan menanggapi catatan Anda sebelum keputusan dilanjutkan. Catatan: '+esc(a.offerNote)):!a.offerResponse?`<form class="offer-response" data-form="offer-response" ${attrs}><h3>Tanggapan Anda</h3><fieldset><legend class="sr-only">Pilih tanggapan tawaran</legend>${[['accept','Terima tawaran','Saya menyetujui rincian dan siap melengkapi administrasi.'],['discuss','Ajukan diskusi','Saya ingin membahas jadwal, atau ketentuan lainnya.'],['decline','Tolak tawaran','Saya tidak melanjutkan tawaran ini.']].map(([v,t,d])=>`<label><input type="radio" name="response" value="${v}" required><span><strong>${t}</strong><small>${d}</small></span></label>`).join('')}</fieldset>${field('Catatan (wajib untuk diskusi)','note','',{textarea:true,placeholder:'Tuliskan bagian tawaran yang ingin dibahas atau alasan Anda.'})}<label class="checkbox-row"><input type="checkbox" name="acknowledge" required><span>Saya telah membaca tawaran dan memahami pilihan tanggapan saya.</span></label><button class="btn primary" type="submit">Kirim tanggapan</button></form>`:''}`;
    if(s==='administration')return `${stageHeading(a.adminVerified?(approved(a,'assignment')?'Penugasan siap diterbitkan':'Menunggu pengesahan penugasan'):a.adminSubmitted?'Berkas sedang diverifikasi SDM':'Lengkapi administrasi akhir',a.adminVerified?'SDM telah memverifikasi administrasi. '+workflowWait(a)+'.':a.adminSubmitted?'Tawaran telah Anda terima dan berkas telah disampaikan. Tunggu verifikasi serta penerbitan penugasan.':'Anda telah menerima tawaran. Lengkapi perjanjian mengajar dan konfirmasi informasi administrasi.','clipboard-check')}<ol class="final-admin-checklist"><li class="done">${icon('circle-check',19)}<div><strong>Tawaran mengajar diterima</strong><p>Ketentuan tawaran sudah disepakati pelamar.</p></div></li><li class="${a.contract?'done':''}">${icon(a.contract?'circle-check':'file-pen-line',19)}<div><strong>Perjanjian mengajar</strong><p>${a.contract?esc(a.contract.name):'Siapkan perjanjian dari SDM yang telah ditandatangani.'}</p></div></li><li class="${a.adminSubmitted?'done':''}">${icon(a.adminSubmitted?'circle-check':'user-round',19)}<div><strong>Konfirmasi data administrasi</strong><p>Lengkapi persyaratan yang diminta SDM melalui kanal resmi.</p></div></li><li class="${a.adminVerified?'done':''}">${icon(a.adminVerified?'circle-check':'clock',19)}<div><strong>Verifikasi administrasi oleh SDM</strong><p>${a.adminVerified?'Perjanjian dan data administrasi telah disetujui.':'Menunggu pemeriksaan berkas administrasi.'}</p></div></li><li class="${approved(a,'assignment')?'done':''}">${icon(approved(a,'assignment')?'circle-check':'clock',19)}<div><strong>Pengesahan penugasan oleh fakultas</strong><p>${approved(a,'assignment')?'Penugasan telah disahkan. SDM dapat menerbitkannya.':'Diproses setelah verifikasi administrasi SDM selesai.'}</p></div></li><li>${icon('clock',19)}<div><strong>Penerbitan penugasan oleh SDM</strong><p>Status diterima ditetapkan setelah penugasan terbit.</p></div></li></ol>${a.adminSubmitted?noticeBox(workflowWait(a),'Status diterima akan diperbarui setelah semua persetujuan lengkap dan penugasan diterbitkan.'): `<form data-form="final-administration" ${attrs} class="final-admin-form"><div class="selection-upload"><h3>Perjanjian yang telah ditandatangani</h3><p>PDF, maksimal 5 MB. Gunakan berkas contoh saat mencoba prototipe.</p><div class="row wrap"><label class="btn secondary upload-label">${icon('upload',16)}${a.contract?'Ganti berkas':'Pilih perjanjian'}<input type="file" data-recruitment-file="contract" ${attrs} accept=".pdf,application/pdf"></label>${action('Gunakan perjanjian contoh','recruitment-sample','text-button',`${attrs} data-kind="contract"`)}</div></div><label class="checkbox-row"><input type="checkbox" name="adminComplete" required><span>Saya telah melengkapi data administrasi sesuai arahan SDM dan memeriksa perjanjian yang dilampirkan.</span></label><button class="btn primary" type="submit">Kirim untuk verifikasi SDM</button></form>`}`;
    if(s==='accepted')return `${stageHeading('Anda diterima sebagai Dosen LB','Tawaran disetujui, administrasi diverifikasi, dan penugasan mengajar telah diterbitkan.','badge-check','success')}<div class="accepted-confirmation">${icon('graduation-cap',40)}<span>Penugasan mengajar · contoh</span><h3>${esc(p.title)}</h3><p>${p.officialName}</p><strong>${a.offer?dateLabel(a.offer.starts_on)+'–'+dateLabel(a.offer.ends_on):'Semester Genap 2026/2027'}</strong></div>${a.assignmentFile?`<div class="row wrap">${action(icon('download',16)+'Unduh surat penugasan','download-assignment','secondary',attrs)}<span>${esc(a.assignmentReference||'')}</span></div>`:''}<h3 class="selection-subheading">Ringkasan penugasan</h3>${offerTerms(p,a)}${noticeBox('Orientasi & persiapan perkuliahan',a.offer?'Koordinasikan RPS, materi, akses kelas/LMS, dan orientasi dengan Prodi sesuai surat penugasan.':'Contoh orientasi: 25 Januari 2027, 09.00 WIB di FIT. Koordinasikan RPS, materi, akses kelas/LMS, dan jadwal dengan Prodi.','success')}<p class="selection-footnote">Rincian jadwal dan penugasan ini merupakan contoh desain.</p>`;
    if(s==='revision')return `${stageHeading('Berkas perlu diperbaiki',(a.revisionOwner==='sdm'?'SDM meminta Anda melengkapi informasi':'SDM menyampaikan permintaan perbaikan dari Kaprodi')+' sebelum pemeriksaan dilanjutkan.','file-warning','warning')}<div class="revision-note"><strong>Catatan ${a.revisionOwner==='sdm'?'SDM':'Kaprodi'}</strong><p>${esc(a.revisionNote||a.kaprodiReview?.note||a.approvals.qualification?.note||'Lengkapi berkas sesuai arahan petugas.')}</p><small>${a.revisionDeadline?'Batas perbaikan: '+dateLabel(a.revisionDeadline)+', 23.59 WIB':'Batas perbaikan mengikuti arahan petugas.'}</small></div><form data-form="revision-submit" ${attrs}><div class="selection-upload"><h3>Berkas perbaikan</h3><p>Gabungkan berkas yang diminta dalam satu PDF, maksimal 5 MB.</p><div class="uploaded-file">${icon('file-text',19)}<span>${a.revisionFile?esc(a.revisionFile.name):'Belum ada berkas perbaikan'}</span></div><div class="row wrap"><label class="btn secondary upload-label">Pilih berkas<input type="file" data-recruitment-file="revisionFile" ${attrs} accept=".pdf,application/pdf"></label>${action('Gunakan berkas contoh','recruitment-sample','text-button',`${attrs} data-kind="revisionFile"`)}</div></div><button class="btn primary" type="submit">Kirim perbaikan ke SDM</button></form>`;
    if(s==='waitlisted')return `${stageHeading('Anda masuk daftar cadangan','Seleksi telah selesai. Pelamar dapat dihubungi kembali apabila ada kebutuhan atau kuota tambahan.','clock','warning')}${noticeBox('Belum ada tawaran mengajar','Pantau pembaruan dari panitia. Status cadangan belum merupakan penetapan sebagai dosen LB.')}<a href="#/lowongan" class="btn secondary">Lihat lowongan lain</a>`;
    if(s==='offer-declined')return `${stageHeading('Tawaran telah Anda tolak','Tanggapan tercatat dan proses lamaran ini telah ditutup.','circle-minus')}<p class="selection-body">Terima kasih sudah mengikuti proses seleksi. Anda dapat mempertimbangkan peluang lain yang sesuai.</p>${link('Lihat lowongan lain','lowongan','secondary')}`;
    return `${stageHeading('Anda belum lolos seleksi','Terima kasih atas waktu dan partisipasi Anda dalam proses seleksi.','circle-x')}<p class="selection-body">Lamaran untuk ${esc(p.title)} belum dapat dilanjutkan pada periode ini. Anda dapat melihat peluang mengajar lainnya.</p>${link('Lihat lowongan lain','lowongan','secondary')}`;
  }
  function kaprodiFeedback(a){
    const review=a.routing?.qualification?.status==='received'?a.kaprodiReview:null,assessment=a.routing?.recommendation?.status==='received'?a.kaprodiAssessment:null;
    if(!review&&!assessment)return '';
    const labels={approved:'Administrasi sesuai',revision:'Perbaikan berkas diminta',rejected:'Tidak memenuhi syarat',pending:'Berkas perbaikan menunggu tinjauan'};
    return `<section class="card applicant-kaprodi-feedback"><div class="between"><h2>${icon('graduation-cap',20)}Hasil Kaprodi melalui SDM</h2>${pill('Program Studi','blue')}</div>${review?`<div class="applicant-review-note"><strong>${labels[review.status]}</strong><p>${esc(review.note)}</p><small>${activityTime(review.at)}</small></div>`:''}${assessment?`<div class="applicant-score-note"><div><strong>Penilaian Kaprodi</strong><p>${esc(assessment.note)}</p><small>${activityTime(assessment.at)}</small></div><span>${assessment.total.toFixed(1)}<small>/100</small></span></div>`:''}</section>`;
  }
  const PUBLIC_PREVIEWS=currentProcessVersion===3?[
    ['submitted','Lamaran diterima SDM dan Kaprodi'],['administration','Pemeriksaan administrasi SDM'],['revision','Perbaikan berkas diminta SDM'],['schedule','Menunggu jadwal microteaching'],['interview','Jadwal microteaching'],['selection-pending','Menunggu hasil microteaching Kaprodi'],['evaluation-received','Penilaian microteaching dicatat'],['result','Hasil penilaian microteaching'],['contract','Informasi tanda tangan PKS'],['activation','Pemberitahuan kode dosen'],['rejected-administration','Tidak lolos administrasi'],['rejected-interview','Tidak lolos microteaching']
  ]:[...applicantPolicy.steps.slice(0,3).map(x=>[x.id,x.title]),['schedule','Menunggu jadwal Kaprodi'],['interview','Wawancara / microteaching'],['selection-pending','Menunggu hasil Kaprodi'],['result','Hasil seleksi'],['contract','Tanda tangan PKS'],['contract-submitted','PKS menunggu verifikasi SDM'],['activation','Pengajuan Kode dosen'],['activation-complete','Kode dosen aktif'],['rejected-administration','Tidak lolos administrasi'],['rejected-interview','Tidak lolos wawancara / microteaching']];
  function directPublicRecord(p,preview){
    const id=({flow:'submitted',kaprodi:'submitted','kaprodi-review':'administration','administration-result':'schedule',microteaching:'interview',assessment:'selection-pending',offer:'result',accepted:'result',rejected:'rejected-interview','offer-declined':'rejected-interview','contract-submitted':'contract','activation-complete':'activation'}[preview]||preview);
    const key=p.id+'__sdm_review__'+id;
    if(!state.recruitmentPreviews[key]){
      const at=new Date(Date.now()-6*86400000).toISOString(),forwardedAt=new Date(Date.parse(at)+3600000).toISOString(),reviewedAt=new Date(Date.parse(at)+86400000).toISOString();
      const failed=id==='rejected-interview',passed=['result','contract','activation'].includes(id);
      const a={status:'submitted',sample:true,processVersion:3,stage:'sdm',publicStage:'administration',submittedAt:at,administrationForwardedAt:at,administrationForwardedBy:'Pelamar',applicant:{docs:[]},approvals:{},history:[],routing:emptyRouting(),notifications:[]};
      historyEvent(a,'Lamaran diterima SDM dan Kaprodi','Pelamar','SDM memeriksa administrasi. Kaprodi dapat melihat data pelamar sejak lamaran dikirim.',at);
      if(id!=='submitted'){
        a.administrationForwardedAt=at;a.administrationForwardedBy='Pelamar';
        a.stage='sdm';a.publicStage='administration';a.sdmReview={status:'pending',at:forwardedAt,note:''};
        historyEvent(a,'Pemeriksaan administrasi SDM','SDM FIT','SDM memeriksa kelengkapan dan kesesuaian administrasi berkas.',forwardedAt);
      }
      if(id==='revision'){
        a.stage='revision';a.revisionOwner='sdm';a.revisionKey='documents';a.revisionDocumentIndices=[2];
        a.revisionNote='Unggah ulang transkrip nilai yang lengkap dan terbaca jelas.';a.revisionDeadline=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
        a.sdmReview={status:'revision',at:reviewedAt,note:a.revisionNote};a.approvals.documents={status:'revision',at:reviewedAt,note:a.revisionNote};
      }
      if(id==='rejected-administration'){
        a.stage='rejected';a.rejectionStage='administration';
        a.rejectionNote='Berkas transkrip belum dapat diverifikasi dan dokumen lamaran belum memenuhi persyaratan administrasi lowongan.';
        a.sdmReview={status:'rejected',at:reviewedAt,note:a.rejectionNote};a.approvals.documents={status:'rejected',at:reviewedAt,note:a.rejectionNote};
        a.administrationReview={outcome:'rejected',at:reviewedAt,reference:'ADM-CONTOH-2026',note:a.rejectionNote};
        historyEvent(a,'Tidak lolos administrasi','SDM FIT',a.rejectionNote,reviewedAt);
      }
      if(['schedule','interview','selection-pending','evaluation-received','result','contract','activation','rejected-interview'].includes(id)){
        a.sdmReview={status:'approved',at:reviewedAt,note:'Berkas administrasi lengkap dan dapat diverifikasi.'};a.approvals.documents={status:'approved',at:reviewedAt,note:a.sdmReview.note};
        a.stage='kaprodi';a.publicStage='administration-result';
        a.kaprodiReview={status:'approved',at:reviewedAt,note:'Hasil administrasi SDM telah ditinjau Kaprodi.'};a.approvals.qualification={status:'approved',at:reviewedAt};
        historyEvent(a,'Lolos administrasi SDM','SDM FIT','Berkas disetujui SDM dan diteruskan kepada Kaprodi untuk penjadwalan microteaching.',reviewedAt);
      }
      if(['interview','selection-pending','evaluation-received','result','contract','activation','rejected-interview'].includes(id)){
        const date=new Date(Date.now()+(id==='interview'?1:-2)*86400000).toISOString().slice(0,10);
        a.schedule={date,time:'09:00',endTime:'09:30',kind:'microteaching',requiresMaterial:true,location:'Ruang seleksi FIT, Bandung · contoh',note:'Siapkan materi praktik mengajar sesuai bidang yang dilamar. Hadir 15 menit sebelum sesi.',at:reviewedAt};
        a.stage='microteaching';a.publicStage='interview';
      }
      if(['selection-pending','evaluation-received','result','contract','activation','rejected-interview'].includes(id)){
        a.microConfirmed=true;a.material={name:'Materi_microteaching_contoh.pdf',demo:true};a.microCompleted=true;a.microCompletedAt=new Date(a.schedule.date+'T09:31:00+07:00').toISOString();a.stage='assessment';a.publicStage='result';
      }
      if(passed||failed||id==='evaluation-received'){
        const evaluatedAt=new Date(a.schedule.date+'T09:45:00+07:00').toISOString();
        const rubric = applicantPolicy.microRubric, marks = failed ? [2,2,3,2,3,2,2,3,3,2,2] : [4,4,4,5,4,4,4,5,4,4,4];
        a.microEvaluations=[{id:'contoh-dosen-pengampu',role:'kaprodi',evaluatorName:'Kaprodi · contoh',rubricVersion:rubric.version,slot:1,outcome:failed?'rejected':'approved',targetProgram:'',values:marks,...rubric.scoreSummary(marks),note:'Penguasaan materi dan penyampaian dinilai berdasarkan sesi microteaching.',at:evaluatedAt,internal:true}];a.evaluationReceivedAt=evaluatedAt;
        historyEvent(a,'Penilaian microteaching dicatat','Kaprodi','Hasil penilaian microteaching dicatat oleh Kaprodi.',evaluatedAt);
      }
      if(passed||failed){
        a.selectionOutcome=failed?'rejected':'approved';a.resultPublishedAt=new Date(a.schedule.date+'T10:00:00+07:00').toISOString();a.selectionReference='PRODI-CONTOH-2026';
        a.selectionNote=failed?'Hasil microteaching belum memenuhi kebutuhan Program Studi.':'';
        a.approvals.selection={status:a.selectionOutcome,at:a.resultPublishedAt,note:a.selectionNote};const sheet=a.microEvaluations[0], scores={rubricVersion:sheet.rubricVersion,values:[...sheet.values],sum:sheet.sum,total:sheet.total,evaluatorCount:1};a.kaprodiAssessment={...scores,note:'Penilaian berdasarkan sesi microteaching.',at:a.resultPublishedAt,internal:true};a.stage=failed?'rejected':'accepted';
        a.microteachingResult={recipient:'SDM FIT',programId:p.programId,sentBy:'Kaprodi',sentAt:a.resultPublishedAt,receivedAt:a.resultPublishedAt,status:'received',outcome:a.selectionOutcome,...scores,note:a.kaprodiAssessment.note};
        if(failed)a.rejectionStage='interview';
      }
      if(['contract','activation'].includes(id)){
        const date=new Date(Date.now()+(id==='activation'?-1:2)*86400000).toISOString().slice(0,10);
        a.pksNotification={type:'pks',date,time:'10:00',location:'Ruang SDM FIT, Gedung Selaru · contoh',note:'Hadir sesuai jadwal untuk tanda tangan PKS. Bawa dokumen identitas sesuai arahan SDM.',at:new Date(Date.parse(a.resultPublishedAt)+3600000).toISOString()};a.notifications.push(a.pksNotification);
      }
      if(id==='activation'){
        a.lecturerCodeNotification={kind:'lecturer-code',lecturerCode:'LB-FIT-2026-001',note:'Gunakan kode ini untuk berkoordinasi dengan Program Studi.',at:new Date().toISOString()};a.notifications.push(a.lecturerCodeNotification);
      }
      state.recruitmentPreviews[key]=a;
    }
    return state.recruitmentPreviews[key];
  }
  function publicRecord(p,preview=null){
    if(!preview)return record(p);
    if(currentProcessVersion===3)return directPublicRecord(p,preview);
    const id=({flow:'submitted',kaprodi:'administration-result','kaprodi-review':'administration-result',microteaching:'interview',assessment:'selection-pending',offer:'result',accepted:'result',rejected:'rejected-interview','offer-declined':'rejected-interview'}[preview]||preview);
    const key=p.id+'__public__'+id;
    if(!state.recruitmentPreviews[key]){
      const failed=id.startsWith('rejected-'),onboarding=['contract','contract-submitted','activation','activation-complete'].includes(id);
      const passed=id==='result'||onboarding;
      const legacy=failed?'rejected':passed?'accepted':({submitted:'kaprodi',administration:'kaprodi','administration-result':'kaprodi',schedule:'microteaching',interview:'microteaching','selection-pending':'assessment',revision:'revision'}[id]||'kaprodi');
      const a={status:'submitted',sample:true,stage:legacy,publicStage:failed?undefined:id==='selection-pending'?'result':id==='activation-complete'?'activation':id==='contract-submitted'?'contract':id,submittedAt:'2026-10-25T04:00:00Z',approvals:{},history:[],routing:emptyRouting(),processVersion:2};
      const at=a.submittedAt;
      if(['administration-result','schedule','interview','result','selection-pending','rejected-interview'].includes(id)||onboarding){
        a.approvals.documents={status:'approved',at};a.routing.toKaprodi={programId:p.programId,at};
        a.sdmReview={status:'approved',at,note:'Kelengkapan berkas diperiksa SDM dan diteruskan kepada Prodi.'};
      }
      if(['administration-result','schedule','interview','result','selection-pending','rejected-interview'].includes(id)||onboarding){
        a.approvals.qualification={status:'approved',at};a.kaprodiReview={status:'approved',at};
        a.routing.qualification={outcome:'approved',status:'received',at,receivedAt:at};
      }
      if(['result','selection-pending','rejected-interview'].includes(id)||onboarding)a.microCompleted=true;
      if(passed||failed){
        a.selectionOutcome=failed?'rejected':'approved';a.resultPublishedAt=at;
        a.selectionReference='PRODI-CONTOH-2026';
        a.selectionNote=failed?'Lamaran belum dapat dilanjutkan pada seleksi ini.':'Kaprodi menyatakan Anda lolos seleksi pada lowongan ini.';
        a.approvals.selection={status:a.selectionOutcome,at};
      }
      if(failed)a.rejectionStage=id==='rejected-administration'?'qualification':'interview';
      if(id==='interview')a.schedule={date:'2026-11-10',time:'09:00',endTime:'09:30',kind:'microteaching',requiresMaterial:true,location:'Ruang seleksi FIT, Bandung · contoh',note:'Siapkan materi praktik mengajar sesuai bidang yang dilamar. Hadir 15 menit sebelum sesi.',at};
      if(onboarding){a.contractTemplate={name:'PKS_Dosen_LB_contoh.pdf',demo:true,issuedAt:at};a.contractIssuedAt=at;}
      if(['contract-submitted','activation','activation-complete'].includes(id)){
        a.contract={name:'PKS_ditandatangani_contoh.pdf',demo:true};a.adminSubmitted=true;a.contractSubmittedAt=at;
      }
      if(['activation','activation-complete'].includes(id)){
        a.adminVerified=true;a.contractVerifiedAt=at;a.activationStatus='requested';a.activationRequestedAt=at;
      }
      if(id==='activation-complete'){a.activationStatus='active';a.ssoAccount='dosen.contoh@telkomuniversity.ac.id';a.lecturerCode='LB-CONTOH-001';a.activatedAt=at;}
      state.recruitmentPreviews[key]=a;
    }
    return state.recruitmentPreviews[key];
  }
  function publicLampProjection(a){const f=applicantPolicy.projection(a),phase=applicantPolicy.currentPhase(a),o=applicantPolicy.onboarding(a);return {...f,passedCurrent:!f.rejected&&!f.terminal&&(f.index===0&&a.status==='submitted'||a.processVersion!==3&&phase==='schedule'&&f.index===2||phase==='accepted'&&(f.index===4||f.index===5&&o.verified))};}
  function publicLampStatus(f,i){const finished=f.terminal&&!f.rejected&&f.index===applicantPolicy.steps.length-1,closed=f.terminal&&!finished,active=f.passedCurrent?Math.min(f.index+1,applicantPolicy.steps.length-1):f.index;return finished||i<f.index||i===f.index&&f.passedCurrent?'passed':closed&&i===f.index?'stopped':!closed&&i===active?'processing':'pending';}
  const publicBadge=a=>{const f=publicLampProjection(a),signal=f.rejected||f.terminal&&f.index!==6?'stopped':f.passedCurrent||f.terminal?'passed':'processing';return `<span class="pill fit-signal-badge" data-signal="${signal}"><span class="fit-badge-light" aria-hidden="true"></span>${esc(f.label)}</span>`;};
  const publicActionNeeded=a=>!applicantPolicy.projection(a).terminal&&(a.stage==='revision'||a.processVersion!==3&&applicantPolicy.projection(a).index===5&&!a.adminSubmitted||a.stage==='microteaching'&&a.schedule&&(!a.microConfirmed||a.schedule.requiresMaterial!==false&&!a.material));
  function publicSelector(p,preview){return `<details class="recruitment-preview"><summary>${icon('layers',15)}Lihat contoh tahapan<span>Pratinjau</span></summary><p>Pilih contoh untuk melihat setiap tahap. Progres lamaran Anda tetap mengikuti pembaruan petugas.</p><label class="field"><span>Contoh tampilan</span><select data-recruitment-preview><option value="status-${p.id}" ${!preview?'selected':''}>Lamaran saya</option>${PUBLIC_PREVIEWS.map(([id,label])=>`<option value="preview-${p.id}-${id}" ${preview===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label></details>`;}
  function publicTimeline(a){return window.renderApplicantSelectionTimeline({steps:applicantPolicy.steps,projection:publicLampProjection(a),icon,esc});}
  function currentAppointment(p,a,preview){
    const schedule=a.schedule,attrs=recruitmentAttrs(p,preview),interview=schedule?.kind==='interview';
    const label=interview?'Wawancara':'Microteaching',needsMaterial=schedule?.requiresMaterial!==false;
    const calendarMarkup=applicantCalendar.render({id:p.id+'__'+(preview||'application'),schedule,confirmed:a.microConfirmed,completed:a.microCompleted,isDemo:!!preview||!!a.sample});
    if(!schedule)return `${stageHeading('Menunggu jadwal dari Kaprodi',a.processVersion===3?'Berkas Anda telah lolos pemeriksaan administrasi SDM dan diteruskan kepada Kaprodi. Kalender akan diperbarui setelah jadwal microteaching ditentukan.':'Anda lolos tinjauan Kaprodi. Kalender akan diperbarui setelah undangan seleksi diterbitkan.','calendar-days')}${calendarMarkup}${noticeBox('Undangan belum diterbitkan','Tanggal, waktu, lokasi, konfirmasi hadir, dan materi seleksi tersedia setelah Kaprodi menetapkan jadwal.')}`;
    const request=a.scheduleRequest,pending=request&&!request.status;
    const requestCopy=request?(request.status==='approved'?'Perubahan disetujui Kaprodi. ':request.status==='declined'?'Jadwal pada undangan sebelumnya tetap berlaku. ':'Usulan '+esc(request.time?.replace('T',' ')||'')+' WIB. Alasan: '+esc(request.reason||request.note||'')+'. Jadwal pada kalender tetap berlaku sampai Kaprodi menyetujui perubahan. ')+esc(request.decisionNote||''):'';
    return `${stageHeading('Jadwal '+label.toLowerCase()+' Anda','Undangan diterbitkan Kaprodi. Pilih tanggal untuk melihat waktu, lokasi, dan arahan seleksi.','calendar-check')}${calendarMarkup}${a.previousSchedule&&!a.microConfirmed?noticeBox('Jadwal diperbarui Kaprodi','Periksa undangan terbaru pada kalender dan konfirmasikan kembali kehadiran Anda.'):''}${a.microConfirmed?noticeBox('Kehadiran dikonfirmasi','Konfirmasi Anda tercatat pada Portal Kaprodi dan pemantauan SDM. Hadiri '+label.toLowerCase()+' sesuai undangan.','success'):action('Konfirmasi kehadiran','confirm-selection','primary',`${attrs} data-stage="microteaching"`)}${needsMaterial?`<section class="selection-upload"><h3>Materi microteaching</h3><p>Unggah materi untuk ditinjau Kaprodi. PDF atau PPTX maksimal 10 MB.</p><div class="uploaded-file">${icon(a.material?'file-check':'file-text',19)}<span>${esc(a.material?.name||'Materi belum diunggah')}</span></div><label class="btn secondary upload-label">${icon('upload',16)}${a.material?'Ganti materi':'Pilih materi'}<input type="file" data-recruitment-file="material" ${attrs} accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"></label>${preview?action('Gunakan materi contoh','recruitment-sample','text-button',`${attrs} data-kind="material"`):''}</section>`:noticeBox('Persiapan wawancara','Undangan ini berupa wawancara sehingga materi microteaching tidak diwajibkan. Ikuti arahan Kaprodi.')}${request?noticeBox(pending?'Usulan sedang ditinjau Kaprodi':request.status==='declined'?'Usulan perubahan belum disetujui':'Tanggapan Kaprodi',requestCopy):''}${!pending?`<details class="selection-reschedule"><summary>Ajukan perubahan jadwal</summary><form data-form="selection-schedule" ${attrs}>${field('Waktu yang diusulkan · WIB','time','',{type:'datetime-local',required:true})}${field('Alasan perubahan','reason','',{textarea:true,required:true,hint:'Jelaskan kendala Anda, 8–1.500 karakter.'})}<p class="small muted">Kaprodi meninjau usulan ini. Jadwal berubah setelah undangan baru diterbitkan.</p><button class="btn secondary" type="submit">Kirim usulan ke Kaprodi</button></form></details>`:''}`;
  }
  function publicResultSummary(a){
    if(a.stage==='rejected'&&a.rejectionStage==='administration'){
      const review=a.administrationReview||a.sdmReview||{};
      return `<dl class="offer-terms"><div><dt>Hasil pemeriksaan</dt><dd>Tidak lolos administrasi</dd></div><div><dt>Diumumkan oleh</dt><dd>SDM FIT</dd></div>${review.at?`<div><dt>Waktu pengumuman</dt><dd>${esc(activityTime(review.at))}</dd></div>`:''}${review.reference?`<div><dt>Referensi hasil</dt><dd>${esc(review.reference)}</dd></div>`:''}</dl>${noticeBox('Alasan tidak lolos administrasi',esc(review.note||a.rejectionNote||'Berkas belum memenuhi persyaratan administrasi.'))}`;
    }
    if(!a.resultPublishedAt)return a.rejectionNote?noticeBox('Catatan hasil seleksi',esc(a.rejectionNote)):'';
    const owner=a.rejectionStage==='administration'?'SDM FIT · pemeriksaan kelengkapan':'Prodi melalui Kaprodi';
    return `<dl class="offer-terms"><div><dt>Diumumkan oleh</dt><dd>${owner}</dd></div><div><dt>Waktu pengumuman</dt><dd>${esc(activityTime(a.resultPublishedAt))}</dd></div>${a.selectionReference?`<div><dt>Referensi hasil</dt><dd>${esc(a.selectionReference)}</dd></div>`:''}</dl>${a.selectionNote||a.rejectionNote?noticeBox('Catatan hasil '+owner,esc(a.selectionNote||a.rejectionNote)):''}`;
  }
  function publicFlowContext(p,a){
    const f=applicantPolicy.projection(a,p.programId),phase=applicantPolicy.currentPhase(a,p.programId);
    const owner=a.processVersion===3?(phase==='administration'||a.rejectionStage==='administration'?'SDM FIT · pemeriksaan administrasi':phase==='revision'?'Pelamar · perbaikan berkas':phase==='assessment'?'Kaprodi · penilaian microteaching':f.index>=5||phase==='accepted'?'SDM FIT · PKS dan kode dosen':'Kaprodi'):f.index===6?'Direktorat SDM dan Akademik · melalui SDM Fakultas via NDE':f.index===5?'Pelamar & SDM Fakultas':phase==='administration'?'SDM Fakultas · cek kelengkapan berkas':a.rejectionStage==='administration'?'SDM Fakultas · cek kelengkapan berkas':'Prodi melalui Kaprodi';
    const completed=a.processVersion===3 && f.terminal && !f.rejected;
    return `<section class="applicant-flow-context" aria-label="Tindak lanjut lamaran"><div><small>${completed?'STATUS LAMARAN':'PENANGGUNG JAWAB SAAT INI'}</small><strong>${completed?'Selesai':esc(owner)}</strong></div><div><small>${completed?'INFORMASI TERAKHIR':'TINDAK LANJUT'}</small><p>${esc(f.next)}</p></div></section>`;
  }
  function currentRevisionPanel(p,a,preview){
    const attrs=recruitmentAttrs(p,preview),owner=a.revisionOwner==='sdm'?'SDM FIT':'Kaprodi';
    const labels={0:'CV',1:'Ijazah terakhir',2:'Transkrip nilai',4:'SK Jabatan Akademik Dosen',5:'KTP',8:'Surat lamaran',9:'TOEFL',10:'Pas foto latar merah'};
    const indices=(a.revisionDocumentIndices||[]).filter(index=>Object.hasOwn(labels,index));
    const uploads=indices.length?indices.map(index=>`<section class="selection-upload"><h3>${labels[index]}</h3><p>Unggah ${index===10?'JPG, PNG, atau WebP':'PDF'} pengganti sesuai catatan ${owner}. Maksimal 5 MB.</p><div class="uploaded-file">${icon(index===10?'image':'file-text',19)}<span>${esc(a.revisionDocuments?.[index]?.name||'Berkas pengganti belum dipilih')}</span></div><label class="btn secondary upload-label">${icon('upload',16)}Pilih ${labels[index]}<input type="file" data-recruitment-file="revision-document" data-doc-index="${index}" ${attrs} accept="${index===10?'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp':'.pdf,application/pdf'}"></label>${preview?action('Gunakan berkas contoh','recruitment-sample','text-button',`${attrs} data-kind="revision-document" data-doc-index="${index}"`):''}</section>`).join(''):`<section class="selection-upload"><h3>Dokumen pendukung perbaikan</h3><p>Unggah PDF sesuai catatan ${owner}, maksimal 5 MB.</p><div class="uploaded-file">${icon('file-text',19)}<span>${esc(a.revisionFile?.name||'Berkas perbaikan belum dipilih')}</span></div><label class="btn secondary upload-label">${icon('upload',16)}Pilih berkas perbaikan<input type="file" data-recruitment-file="revisionFile" ${attrs} accept=".pdf,application/pdf"></label>${preview?action('Gunakan berkas contoh','recruitment-sample','text-button',`${attrs} data-kind="revisionFile"`):''}</section>`;
    return `${stageHeading('Berkas lamaran perlu dilengkapi','Periksa catatan '+owner+' sebelum mengirim ulang.','file-pen-line')}${noticeBox('Catatan '+owner,esc(a.revisionNote||'Lengkapi berkas sesuai permintaan petugas.'))}${a.revisionDeadline?noticeBox('Batas perbaikan',esc(dateLabel(a.revisionDeadline))):''}<form data-form="revision-submit" ${attrs}>${uploads}<button class="btn primary" type="submit">Kirim perbaikan ke ${owner}</button></form>`;
  }
  function signatureNoticeFields(notice){
    const appointment = notice.date && new Date(notice.date+'T12:00:00+07:00');
    const day = appointment && Number.isFinite(appointment.getTime()) ? new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(appointment) : '';
    return [['Hari dan tanggal',day],['Jam',notice.time && notice.time+' WIB'],['Lokasi / tautan',notice.location]].filter(([,value])=>value);
  }
  function currentContract(p,a,preview){
    if(a.processVersion===3){
      const n=a.pksNotification;
      if(!n)return stageHeading('Menunggu informasi tanda tangan PKS','Informasi dari SDM akan tampil di sini.','calendar-clock');
      const details=signatureNoticeFields(n).map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('');
      return `${stageHeading('Informasi tanda tangan PKS','SDM FIT menyampaikan informasi berikut untuk Anda.','calendar-check')}<dl class="offer-terms">${details}<div><dt>Diterima</dt><dd>${esc(activityTime(n.at))}</dd></div></dl>${n.note?noticeBox('Pesan dari SDM FIT',esc(n.note)):''}`;
    }
    const attrs=recruitmentAttrs(p,preview),proof=applicantPolicy.onboarding(a),submitted=proof.submitted;
    const issued=noticeBox('PKS dari SDM FIT',esc(a.contractTemplate?.name||'Dokumen PKS')+(a.contractTemplate?.file?'':' · dokumen contoh'));
    if(submitted)return `${stageHeading('PKS menunggu verifikasi SDM','PKS yang telah Anda tandatangani sudah dikirim. SDM memeriksa dokumen sebelum menyiapkan kode dosen.','file-check')}${issued}<div class="uploaded-file">${icon('file-check',19)}<span>${esc(a.contract.name)}</span></div>${noticeBox(proof.verified?'PKS telah diverifikasi':'Menunggu pemeriksaan PKS',proof.verified?'SDM Fakultas menyiapkan pengajuan melalui NDE kepada Direktorat SDM dan Akademik untuk Kode dosen.':'Tunggu pembaruan SDM FIT pada halaman ini.')}`;
    return `${stageHeading('Tanda tangan PKS','Unduh PKS dari SDM, tanda tangani sesuai arahan, lalu unggah kembali PDF yang telah ditandatangani.','file-pen-line')}${issued}${a.contractTemplate?.file?action('Unduh PKS','download-contract-template','secondary',attrs):''}<form class="final-admin-form" data-form="final-administration" ${attrs}><section class="selection-upload"><h3>PKS yang telah ditandatangani</h3><p>Unggah PDF maksimal 5 MB. Penandatanganan dilakukan pada dokumen sesuai arahan SDM.</p><div class="uploaded-file">${icon('file-text',19)}<span>${esc(a.contract?.name||'Belum ada PKS yang dipilih')}</span></div><label class="btn secondary upload-label">${icon('upload',16)}Pilih PKS<input type="file" data-recruitment-file="contract" ${attrs} accept=".pdf,application/pdf"></label>${preview?action('Gunakan PKS contoh','recruitment-sample','text-button',`${attrs} data-kind="contract"`):''}</section><label class="checkbox-row"><input type="checkbox" name="adminComplete" required><span>Saya telah menandatangani PKS dan memeriksa dokumen yang diunggah.</span></label><button class="btn primary" type="submit">Kirim PKS ke SDM</button></form>`;
  }
  function currentActivation(a){
    const n=a.lecturerCodeNotification,code=a.processVersion===3?n?.lecturerCode:n?.lecturerCode||a.lecturerCode;
    return `${stageHeading(code?'Kode dosen Anda':'Menunggu kode dosen',code?'SDM FIT telah mengirim kode dosen untuk Anda.':'Pemberitahuan kode dosen akan tampil setelah dikirim SDM FIT.','badge-check',code?'success':'')}${code?`<div class="lecturer-code-card"><span>KODE DOSEN</span><strong>${esc(code)}</strong><p>${esc(n?.note||'Simpan kode ini untuk koordinasi dengan Program Studi.')}</p></div>`:''}${n?.at?`<p class="small muted">Dikirim SDM FIT · ${esc(activityTime(n.at))}</p>`:''}`;
  }
  function publicPanel(p,a,preview){
    const f=applicantPolicy.projection(a);
    if(f.rejected&&a.rejectionStage==='administration')return `${stageHeading('Tidak lolos administrasi','Pemeriksaan administrasi telah selesai. Lamaran ini belum memenuhi persyaratan lowongan.','circle-x')}${publicResultSummary(a)}${noticeBox('Proses lamaran berakhir pada tahap administrasi','Anda tidak melanjutkan ke penjadwalan dan pelaksanaan microteaching. Tahap PKS serta pemberitahuan kode dosen tidak dijalankan.')}<p>Terima kasih atas minat Anda untuk mengajar di ${esc(p.officialName)}. Anda dapat meninjau persyaratan dan melamar lowongan lain yang sesuai.</p><div class="row wrap">${link('Lihat persyaratan lowongan','lowongan-'+p.id,'secondary')}${link('Lihat lowongan lain','lowongan','primary')}</div>`;
    if(f.rejected||a.stage==='offer-declined')return `${stageHeading(esc(f.label),esc(f.next),'circle-x')}${publicResultSummary(a)}<p>Terima kasih atas minat Anda untuk mengajar di ${esc(p.officialName)}.</p>${link('Lihat lowongan lain','lowongan','secondary')}`;
    if(a.stage==='revision')return currentRevisionPanel(p,a,preview);
    if(f.index===0||f.index===1)return `${stageHeading(esc(f.label),esc(f.next),'clipboard-check')}${noticeBox(a.processVersion===3?'Pemeriksaan administrasi oleh SDM':'Pemeriksaan administrasi oleh Prodi',a.processVersion===3?'Lamaran langsung diterima SDM dan dapat dilihat Kaprodi. SDM memeriksa berkas dan menyetujui administrasi sebelum Kaprodi dapat menjadwalkan microteaching.':'SDM Fakultas mengecek kelengkapan dokumen berkas. Prodi melalui Kaprodi memeriksa administrasi dan kesesuaian kualifikasi, lalu menetapkan hasil administrasi.')}${link('Lihat data & dokumen','application-'+p.id,'secondary')}`;
    if(f.index===2&&a.processVersion===3&&applicantPolicy.currentPhase(a,p.programId)==='review')return stageHeading(esc(f.label),esc(f.next),'clipboard-check');
    if(f.index===2)return applicantPolicy.currentPhase(a,p.programId)==='schedule'?currentAppointment(p,a,preview):`${stageHeading(esc(f.label),esc(f.next),'clipboard-check')}${noticeBox(a.processVersion===3?'Tinjauan Kaprodi':'Hasil administrasi dari Prodi',a.processVersion===3?'SDM telah menyetujui administrasi Anda. Kaprodi meninjau kesesuaian kualifikasi dengan lowongan sebelum menjadwalkan microteaching.':'Prodi melalui Kaprodi menetapkan hasil administrasi dan menentukan jadwal wawancara atau microteaching. Pantau hasil pemeriksaan serta undangan pada halaman ini.')}`;
    if(f.index===3)return currentAppointment(p,a,preview);
    if(f.index===5)return currentContract(p,a,preview);
    if(f.index===6)return currentActivation(a);
    if(a.stage==='waitlisted')return `${stageHeading('Menunggu keputusan lanjutan','Kaprodi masih meninjau kebutuhan dan ketersediaan kuota.','clock')}${publicResultSummary(a)}${noticeBox('Status cadangan','Tunggu pembaruan status dari Kaprodi.')}`;
    const passed=applicantPolicy.currentPhase(a,p.programId)==='accepted';
    return `${stageHeading(esc(f.label),esc(f.next),passed?'circle-check':'clock',passed?'success':'')}${publicResultSummary(a)}${noticeBox(passed?'Tahap berikutnya: tanda tangan PKS':'Menunggu pengumuman Kaprodi',a.processVersion===3?(passed?'Anda lolos microteaching. Berikutnya, SDM akan menyampaikan informasi tanda tangan PKS, lalu kode dosen.':(applicantPolicy.microEvaluation?.(a).received?'Penilaian microteaching sudah dicatat. Tunggu hasil yang diumumkan Kaprodi.':'Microteaching telah selesai. Kaprodi sedang menilai dan menyiapkan pengumuman hasil.')):passed?'Anda lolos seleksi. Tunggu SDM menerbitkan PKS; setelah PKS diverifikasi, proses berlanjut ke pengajuan dan pemberitahuan kode dosen.':'Sesi seleksi telah dicatat selesai. Hasil akan tampil setelah Kaprodi menerbitkan keputusan.')}`;
  }

  function directNotificationList(a) {
    if (a.processVersion !== 3) return '';
    const proof = applicantPolicy.onboarding(a);
    if (!proof.pksNotified) return '';
    const pks = a.pksNotification;
    const details = signatureNoticeFields(pks).map(([label, value]) =>
      `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');
    const code = proof.lecturerCodeNotified ? a.lecturerCodeNotification : null;
    return `<div class="fit-result-notices" role="region" aria-label="Notifikasi SDM FIT">
      <h3>Informasi tanda tangan PKS</h3>
      ${details ? `<dl class="fit-result-facts">${details}</dl>` : ''}
      ${pks.note ? `<p class="fit-result-message">${esc(pks.note)}</p>` : ''}
      <small>SDM FIT · ${esc(activityTime(pks.at))}</small>
      ${code ? `<h3>Kode dosen Anda</h3><strong class="fit-result-code">${esc(code.lecturerCode)}</strong>
        ${code.note ? `<p class="fit-result-message">${esc(code.note)}</p>` : ''}
        <small>SDM FIT · ${esc(activityTime(code.at))}</small>` : '<p>Kode dosen akan tampil di sini setelah dikirim SDM.</p>'}
    </div>`;
  }

  function applicantMicroteachingStatus(p, a, preview, phase) {
    const proof = applicantPolicy.onboarding(a);
    const labels = {assessment: 'Menunggu hasil Kaprodi', held: a.selectionOutcome === 'referred' ? 'Direkomendasikan ke prodi lain' : 'Cadangan', rejected: 'Tidak lolos microteaching', accepted: 'Lolos microteaching'};
    const copy = {
      assessment: applicantPolicy.microEvaluation(a).received
        ? 'Kaprodi sudah mencatat penilaian Anda. Keputusan akan tampil di sini setelah dikirim ke SDM.'
        : 'Kaprodi sedang menilai microteaching Anda. Hasilnya akan tampil di sini.',
      held: a.selectionOutcome === 'referred' ? 'Kaprodi merekomendasikan Anda ke ' + (a.microteachingResult?.targetProgram || 'program studi lain') + '.' : 'Kaprodi akan memberi kabar setelah ada keputusan lanjutan.',
      rejected: 'Proses seleksi untuk lowongan ini selesai.',
      accepted: proof.pksNotified ? '' : 'Tunggu informasi tanda tangan PKS dari SDM di halaman ini.'
    };
    const published = phase !== 'assessment' && a.resultPublishedAt;
    const symbol = {assessment: 'clock', held: 'clock', rejected: 'circle-x', accepted: 'circle-check'}[phase];
    return shell(`<div class="fit-result-view">
      <a class="back-link" href="#/applications">Kembali ke Lamaran Saya</a>
      <section class="fit-result-panel"><header class="fit-result-head">
        <h1 tabindex="-1">Hasil microteaching</h1><p><strong>${esc(p.title)}</strong> · ${esc(p.officialName)}</p>
        ${preview ? '<small>Contoh tampilan pelamar</small>' : ''}
      </header><div class="fit-result-content">
        <h2 class="fit-result-decision" data-outcome="${phase}">${icon(symbol, 22)}${labels[phase]}</h2>
        ${published ? `<small>Diumumkan Kaprodi · ${esc(activityTime(a.resultPublishedAt))}</small>` : ''}
        ${copy[phase] ? `<p>${esc(copy[phase])}</p>` : ''}
        ${published && a.selectionNote ? `<dl class="fit-result-facts"><div><dt>Pesan untuk Anda</dt><dd class="fit-result-message">${esc(a.selectionNote)}</dd></div></dl>` : ''}
        ${phase === 'rejected' ? link('Lihat lowongan lain', 'lowongan', 'secondary') : ''}
        ${directNotificationList(a)}
      </div></section>
      <details class="fit-result-progress"><summary>Lihat tahapan lamaran</summary>${publicTimeline(a)}
        ${!preview ? `<a class="fit-result-text-link" href="#/application-${esc(p.id)}">Lihat data dan dokumen lamaran</a>` : ''}
      </details>
      ${publicSelector(p, preview)}
    </div>`, 'Lamaran Saya / Hasil microteaching');
  }

  function status(p,preview=null){
    const a=publicRecord(p,preview);
    const resultPhase = a && applicantPolicy.microteachingResultPhase?.(a, p.programId);
    if (resultPhase) return applicantMicroteachingStatus(p, a, preview, resultPhase);
    if(!a||a.status==='draft')return shell(`${heading('Lamaran belum dikirim',esc(p.title))}<section class="card empty"><p>Lengkapi profil dan dokumen untuk mengirim lamaran ke SDM dan Kaprodi.</p>${link('Lanjutkan lamaran','apply-'+p.id+'-professional')}</section>${publicSelector(p,preview)}`,'Lamaran Saya');
    return shell(`<a class="back-link" href="#/applications">${icon('arrow-left',16)}Kembali ke Lamaran Saya</a><div class="recruitment-heading"><div><span class="eyebrow">PROGRES LAMARAN · ${p.code}</span><h1 tabindex="-1">${esc(p.title)}</h1><p>${p.officialName}</p></div>${publicBadge(a)}</div>${publicFlowContext(p,a)}${preview?noticeBox('Contoh tampilan tahap','Data dan interaksi pada contoh ini terpisah dari lamaran Anda.'):''}<div class="recruitment-layout">${publicTimeline(a)}<div class="recruitment-main"><section class="card recruitment-stage-card">${publicPanel(p,a,preview)}</section>${directNotificationList(a)}${!preview?`<section class="card"><h2>Ringkasan lamaran</h2><p>Dikirim ${esc(activityTime(a.submittedAt))}</p>${link('Lihat data & dokumen','application-'+p.id,'secondary')}</section>`:''}</div></div>${publicSelector(p,preview)}`,'Lamaran Saya / Progres');
  }
  function applicationReview(p){const d=state.applications[p.id]?.applicant||draft(p);return shell(`<a class="back-link" href="#/status-${p.id}">${icon('arrow-left',16)}Kembali ke progres lamaran</a>${heading('Berkas lamaran',esc(p.title)+' · '+p.officialName)}${state.applications[p.id]?.sample?noticeBox('Lamaran contoh','Berkas ini adalah contoh untuk mengenali proses. Pilih lowongan lain untuk membuat lamaran Anda.'):''}<section class="card submitted-readonly"><h2>Data yang dikirim</h2><dl class="offer-terms"><div><dt>Nama pelamar</dt><dd>${esc(d.name)}</dd></div><div><dt>Pendidikan terakhir</dt><dd>${esc(d.education)}</dd></div><div><dt>Jabatan Akademik Dosen (JAD)</dt><dd>${esc(applicantPolicy.jadLabel(d.jad))}</dd></div><div><dt>Bidang keahlian</dt><dd>${esc(d.expertise)}</dd></div><div><dt>Nama bank</dt><dd>${esc(d.bankName||'Belum diisi')}</dd></div><div><dt>Nomor rekening</dt><dd>${esc(d.accountNumber||'Belum diisi')}</dd></div></dl><h3>Dokumen</h3><ul class="selection-checklist">${d.docs.filter(Boolean).map(f=>`<li>${icon('file-check',17)}${esc(f.name)}${f.demo?' · contoh':''}</li>`).join('')}</ul>${noticeBox('Lamaran sudah dikirim','Perubahan berkas dilakukan jika SDM atau Kaprodi meminta perbaikan.')}</section>${profileFields.summary(d)}${jadDocuments.card(p,{readonly:true})}`,'Berkas Lamaran');}
  function requestSubmission(request, commit) {
    if (typeof window.confirmSubmission === 'function') return window.confirmSubmission(request, commit);
    // A cached HTML shell may not yet include the shared dialog. Never submit silently.
    if (window.confirm('Sudahkah Anda memeriksa kembali data dan dokumen ini? Pilih OK untuk melanjutkan atau Batal untuk memeriksa kembali.')) commit();
  }
  function performApplicantAction(p,a,preview,operation,values={},source){
    const candidate={id:p.id,jobId:p.id,workflow:a,sample:!!a.sample,demo:!!preview};
    const flow=window.createStaffApplicantFlow({candidates:()=>[candidate],jobs:()=>openings,historyEvent,canAct:actor=>actor==='pelamar'&&(!!preview||hasApplicantAccess())});
    const check = flow.validate?.('pelamar', candidate.id, operation, values);
    if (check && !check.ok) {toast(check.error);return;}
    requestSubmission({action: operation, source, job: p, candidate, values}, () => {
      const result = flow.act('pelamar', candidate.id, operation, values);
      if (!result.ok) {toast(result.error);return;}
      render();
      toast(result.title + ' untuk sesi pratinjau ini.');
    });
  }
  function handleRecruitmentAction(name,el){
    const {a,p,preview}=recruitmentContext(el);if(!a||!preview&&!hasApplicantAccess())return;const s=stageOf(a);
    if(a.processVersion===3&&(name==='download-contract-template'||name==='download-assignment'||name==='recruitment-sample'&&el.dataset.kind==='contract'))return;
    if(a.processVersion>=2&&name==='confirm-selection'){performApplicantAction(p,a,preview,'confirm-attendance',{},el);return;}
    if(a.processVersion>=2&&name==='recruitment-sample'&&el.dataset.kind==='material'){performApplicantAction(p,a,preview,'submit-material',{document:{name:'Materi_microteaching_contoh.pdf',demo:true}},el);return;}
    if(name==='confirm-selection'&&s===el.dataset.stage){
      const key=s==='microteaching'?'microConfirmed':null;if(!key||a[key]||!a.schedule&&!el.dataset.preview)return;
      requestSubmission({action: 'confirm-attendance', source: el, job: p, candidate: {workflow: a}}, () => {
        a[key]=true;historyEvent(a,'Kehadiran '+s+' dikonfirmasi','Pelamar','Konfirmasi kehadiran tercatat; hasil seleksi menunggu petugas.');
        render();toast('Konfirmasi kehadiran tercatat dalam pratinjau.');
      });
      return;
    }
    if(a.processVersion===2&&name==='recruitment-sample'&&el.dataset.kind==='contract'){if(!preview||applicantPolicy.projection(a).index!==5||a.adminSubmitted)return;a.contract={name:'PKS_ditandatangani_contoh.pdf',demo:true};render();toast('PKS contoh dipilih.');return;}
    if(a.processVersion===2&&name==='download-assignment')return;
    if(name==='download-contract-template'){if(a.processVersion!==2||!a.contractTemplate?.file)return;const url=URL.createObjectURL(a.contractTemplate.file);const anchor=document.createElement('a');anchor.href=url;anchor.download=a.contractTemplate.name||'PKS_Dosen_LB.pdf';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
    if(name==='download-assignment'){if(s!=='accepted'||!a.assignmentFile?.file)return;const url=URL.createObjectURL(a.assignmentFile.file);const anchor=document.createElement('a');anchor.href=url;anchor.download=a.assignmentFile.name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
    if(name==='recruitment-sample'&&el.dataset.kind==='revision-document'){
      const index=Number(el.dataset.docIndex);if(!preview||s!=='revision'||!(a.revisionDocumentIndices||[]).includes(index))return;
      a.revisionDocuments||={};a.revisionDocuments[index]={name:(index===10?'Pas_foto_contoh.png':'Berkas_perbaikan_'+index+'_contoh.pdf'),demo:true};render();toast('Berkas contoh siap dikirim ke SDM.');return;
    }
    if(name==='recruitment-sample'){
      const k=el.dataset.kind;if(!(k==='material'&&s==='microteaching'||k==='contract'&&s==='administration'&&!a.adminSubmitted||k==='revisionFile'&&s==='revision'))return;
      a[k]={name:k==='material'?'Materi_microteaching_contoh.pdf':k==='contract'?'Perjanjian_Dosen_LB_contoh.pdf':'Berkas_perbaikan_contoh.pdf',demo:true};render();toast('Berkas contoh siap digunakan.');
    }
  }
  function handleRecruitmentFile(file,el){
    if(!file)return;const {a,p,preview}=recruitmentContext(el);
    if(!a||!el.dataset.preview&&!hasApplicantAccess())return;
    const kind=el.dataset.recruitmentFile,stage=stageOf(a),index=Number(el.dataset.docIndex);
    if(a.processVersion===3&&kind==='contract')return;
    const currentContractUpload=a.processVersion===2&&kind==='contract'&&applicantPolicy.projection(a).index===5&&!a.adminSubmitted;
    if(a.processVersion===2&&kind==='contract'&&!currentContractUpload)return;
    const replacing=kind==='revision-document'&&a.processVersion>=2&&stage==='revision'&&a.revisionKey!=='administrative'&&(a.revisionDocumentIndices||[]).includes(index)&&[0,1,2,4,5,8,9,10].includes(index);
    if(!(kind==='material'&&stage==='microteaching'||currentContractUpload||kind==='contract'&&stage==='administration'&&!a.adminSubmitted||kind==='revisionFile'&&stage==='revision'||replacing))return;
    const imageRevision=replacing&&index===10;
    const extension=file.name.split('.').pop().toLowerCase(),allowed=imageRevision?['jpg','jpeg','png','webp']:kind==='material'?['pdf','pptx']:['pdf'],limit=kind==='material'?10:5;
    if(!allowed.includes(extension)){toast(imageRevision?'Pilih foto JPG, PNG, atau WebP.':kind==='material'?'Pilih PDF atau PPTX.':'Pilih berkas PDF.');return;}
    const mime=String(file.type||'').toLowerCase(),expected=imageRevision?({'jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','webp':'image/webp'}[extension]):extension==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    if(mime&&mime!==expected){toast('Format berkas tidak sesuai. Pilih dokumen '+extension.toUpperCase()+' yang benar.');return;}
    if(!file.size||file.size>limit*1024*1024){toast('Ukuran berkas harus lebih dari 0 dan maksimal '+limit+' MB.');return;}
    const selected={name:file.name,file,demo:false};
    if(a.processVersion>=2&&kind==='material'){
      // Keep the previous submission unchanged and allow the same file to be picked again.
      el.value = '';
      performApplicantAction(p,a,preview,'submit-material',{document:selected},el);
      return;
    }
    if(replacing){a.revisionDocuments||={};a.revisionDocuments[index]=selected;}else a[kind]=selected;
    render();toast('Berkas dipilih untuk sesi pratinjau.');
  }

  function handleRecruitmentSubmit(form,values,confirmed=false){
    const {a,p,preview}=recruitmentContext(form);if(!a||!form.dataset.preview&&!hasApplicantAccess())return;const s=stageOf(a),type=form.dataset.form;
    if(a.processVersion===3&&['final-administration','offer-response'].includes(type))return;
    if(a.processVersion===3&&type==='revision-submit'){performApplicantAction(p,a,preview,'submit-revision',{documents:a.revisionDocuments||{},document:a.revisionFile},form);return;}
    if(a.processVersion>=2&&type==='selection-schedule'){performApplicantAction(p,a,preview,'request-schedule',values,form);return;}
    if(a.processVersion===2&&type==='final-administration'){performApplicantAction(p,a,preview,'submit-contract',{document:a.contract,confirmed:values.adminComplete},form);return;}
    if(a.processVersion===2&&type==='offer-response')return;
    const ask = () => requestSubmission({
      action: type, source: form, job: p,
      values: {...values, documents: a.revisionDocuments, document: type === 'final-administration' ? a.contract : a.revisionFile}
    }, () => handleRecruitmentSubmit(form, values, true));
    if(type==='selection-schedule'&&s==='microteaching'&&(a.schedule||form.dataset.preview)){
      if(!String(values.reason||'').trim()||!values.time){toast('Lengkapi waktu usulan dan alasan perubahan.');return;}
      if(!Number.isFinite(Date.parse(values.time+'+07:00'))||Date.parse(values.time+'+07:00')<=Date.now()){toast('Pilih waktu usulan setelah waktu saat ini.');return;}
      if (!confirmed) return ask();
      a.scheduleRequest={stage:s,time:values.time,reason:String(values.reason).trim()};
      historyEvent(a,'Perubahan jadwal '+s+' diajukan','Pelamar','Usulan: '+values.time.replace('T',' ')+' WIB. '+values.reason);
    }else if(type==='offer-response'&&s==='offer'&&!a.offerResponse&&a.offerIssued&&approved(a,'honor')){
      if(a.offer?.deadline&&a.offer.deadline<new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date())){toast('Batas tanggapan tawaran telah berakhir. Hubungi SDM.');return;}
      if(!values.acknowledge||!['accept','discuss','decline'].includes(values.response)){toast('Pilih tanggapan dan konfirmasi peninjauan tawaran.');return;}
      if(values.response==='discuss'&&!String(values.note||'').trim()){toast('Tuliskan bagian tawaran yang ingin didiskusikan.');return;}
      if (!confirmed) return ask();
      a.offerResponse=values.response;a.offerNote=values.note||'';
      if(values.response==='accept')a.stage='administration';
      if(values.response==='decline')a.stage='offer-declined';
      historyEvent(a,{accept:'Tawaran diterima pelamar',discuss:'Diskusi tawaran diajukan',decline:'Tawaran ditolak pelamar'}[values.response],'Pelamar',a.offerNote||{accept:'Proses dilanjutkan ke administrasi akhir.',discuss:'Menunggu tanggapan SDM.',decline:'Proses lamaran ditutup.'}[values.response]);
    }else if(type==='final-administration'&&s==='administration'&&(a.processVersion===2||a.offerResponse==='accept')&&!a.adminSubmitted){
      if(!a.contract||!values.adminComplete){toast('Pilih perjanjian dan konfirmasi kelengkapan administrasi.');return;}
      if (!confirmed) return ask();
      a.adminSubmitted=true;historyEvent(a,a.processVersion===2?'PKS ditandatangani dikirim':'Administrasi akhir dikirim','Pelamar',a.processVersion===2?'PKS disampaikan kepada SDM FIT untuk diperiksa sebelum pemberitahuan kode dosen.':'Perjanjian disampaikan. Menunggu verifikasi SDM dan pengesahan penugasan.');
    }else if(type==='revision-submit'&&s==='revision'){
      const required=a.processVersion===2&&a.revisionKey!=='administrative'?(a.revisionDocumentIndices||[]).filter(index=>[0,1,2,4].includes(index)):[];
      if(required.length?required.some(index=>!a.revisionDocuments?.[index]):!a.revisionFile){toast('Pilih seluruh berkas perbaikan yang diminta terlebih dahulu.');return;}
      if(a.revisionDeadline&&a.revisionDeadline<new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date())){toast('Batas perbaikan telah berakhir. Hubungi petugas.');return;}
      if (!confirmed) return ask();
      if(required.length){a.applicant.docs=[...(a.applicant.docs||[])];required.forEach(index=>a.applicant.docs[index]=a.revisionDocuments[index]);a.revisionFile=a.revisionDocuments[required[0]];}
      const key=a.revisionKey||'documents',sdm=key==='documents'||a.revisionOwner==='sdm';
      a.approvals[key]={status:'pending',at:null,note:''};a.revisionSubmitted=true;
      a.stage='kaprodi';
      if(sdm){
        a.routing=emptyRouting();
        a.approvals.documents={status:'pending',at:null,note:''};
        a.approvals.qualification={status:'pending',at:null,note:''};
        if(a.sdmReview)a.sdmReview.status='pending';
        delete a.kaprodiReview;a.publicStage='administration';
      }else{
        a.routing.qualification=null;
        if(a.kaprodiReview)a.kaprodiReview.status='pending';
        a.publicStage='kaprodi-review';
      }
      delete a.kaprodiAssessment;a.microCompleted=false;a.microConfirmed=false;
      delete a.schedule;delete a.scheduleRequest;delete a.material;
      delete a.selectionOutcome;delete a.selectionResult;delete a.resultPublishedAt;
      a.revisionDocuments={};
      historyEvent(a,'Berkas perbaikan dikirim','Pelamar','Berkas perbaikan diterima '+(sdm?'SDM FIT':'Kaprodi')+' untuk ditinjau kembali.');
    }else return;
    render();toast('Tanggapan tercatat untuk sesi pratinjau ini.');
  }
  function guide(){return shell(`${heading('Panduan pratinjau pelamar','Lihat tahap seleksi dan administrasi akhir, beserta contoh status pada setiap tahap.')}<div class="row wrap">${link('Lamaran Saya','applications')}${link('Profil saya','profile','secondary')}</div>${selectionGuide()}<div class="guide-grid">${PUBLIC_PREVIEWS.map(([id,label])=>`<a class="card guide-card" href="#/preview-rpla-web-${id}"><h3>${esc(label)}</h3><p>Lihat contoh tampilan pelamar.</p></a>`).join('')}</div>`,'Panduan pratinjau');}
  function profile(){const p=state.profile;
    const progress = profileProgress(p);
    const complete = progress === 100 && bankDetailsComplete(p) && eligibleEducation(p.education) && !jadDocuments.validate(profileTarget);
    const guidance = complete
      ? '<p>Terima kasih sudah melengkapi profil dan dokumen Anda. Pilih lowongan yang sesuai dengan keahlian Anda untuk mulai melamar.</p><a class="text-link" href="#/lowongan">Lihat lowongan dosen</a>'
      : '<p class="small">Lengkapi kontak, pendidikan, dan keahlian agar Prodi dapat meninjau kualifikasi Anda. Pengalaman mengajar boleh belum ada.</p>';
    const facts=[['Email',p.email],['Nomor telepon',p.phone],['Domisili',p.city],['Pendidikan terakhir',p.education],['Bidang pendidikan',p.major],['Perguruan tinggi',p.institution],['Bidang keahlian',p.expertise],['Memiliki jabatan fungsional',p.jadDocumentChoice==='yes'?'Ya':p.jadDocumentChoice==='no'?'Tidak':'Belum dipilih'],...(p.jadDocumentChoice==='yes'?[['Jabatan fungsional',applicantPolicy.jadLabel(p.jad)],['Prodi jafung',p.jafungProdi],['Homebase',p.jafungHomebase]]:[]),['Nama bank',p.bankName],['Nomor rekening',p.accountNumber]];return shell(`${heading('Profil saya','Informasi pribadi dan profesional untuk proses rekrutmen.',link(icon('pencil',17)+'Edit profil','profile-edit'))}<div class="profile-overview-layout"><section class="card profile-identity">${avatar(true)}<h2>${esc(p.name)}</h2><p>${esc(p.major||'Pelamar dosen luar biasa')}</p>${pill(esc(p.education),'neutral')}<div class="profile-progress"><div class="between"><strong>${progress}%</strong><small>Kelengkapan profil</small></div><div class="progress-track"><span style="width:${progress}%"></span></div></div>${guidance}</section><section class="card profile-information"><h2>Data pribadi & pendidikan</h2><dl class="profile-data">${facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value||'Belum diisi')}</dd></div>`).join('')}</dl><h3>Pengalaman</h3><p class="profile-long-text">${esc(p.experience||p.experienceStatus||'Belum memiliki pengalaman mengajar')}</p><h3>Portofolio</h3><p class="profile-long-text">${p.portfolio?`<a href="${esc(p.portfolio)}" target="_blank" rel="noopener noreferrer">${esc(p.portfolio)}</a>`:'Belum ada tautan portofolio.'}</p></section></div>${defaultsProfileCard()}${profileFields.summary(p)}${profileDocuments(p)}${jadDocuments.card(profileTarget,{readonly:true})}`,'Profil Saya');}
  function editPassword(){
    const passwordField=(label,name,id)=>`<label class="field" for="${id}"><span>${label}</span><span class="input-icon">${icon('lock-keyhole',18)}<input type="password" id="${id}" name="${name}" autocomplete="new-password" minlength="8" maxlength="128" placeholder="${name==='newPassword'?'Minimal 8 karakter':'Ulangi kata sandi baru'}" required><button type="button" class="icon-btn" data-action="toggle-password" aria-label="Tampilkan ${name==='newPassword'?'kata sandi baru':'konfirmasi kata sandi'}" aria-controls="${id}">${icon('eye',18)}</button></span></label>`;
    return shell(`${heading('Edit Password','Atur kata sandi untuk akses akun pelamar Anda.')}<div class="password-edit-layout"><section class="card password-card"><h2>Kata sandi baru</h2><p>Gunakan minimal 8 karakter.</p><div class="password-preview-note">${icon('info',18)}<span>Mode pratinjau. Gunakan data contoh; perubahan tidak diterapkan pada akun asli.</span></div><form data-form="password-edit"><div class="password-fields">${passwordField('Kata sandi baru','newPassword','account-new-password')}${passwordField('Konfirmasi kata sandi baru','confirmPassword','account-confirm-password')}</div><div class="form-error" data-form-error role="alert"></div><p class="password-feedback" data-password-feedback role="status" aria-live="polite"></p><div class="password-form-actions">${link('Batal','profile','secondary')}<button type="submit" class="btn">${icon('check',17)}Pratinjau perubahan</button></div></form></section></div>`,'Edit Password');
  }
  function submitPasswordPreview(form,values){
    if(!hasApplicantAccess())return;
    const error=form.querySelector('[data-form-error]'),feedback=form.querySelector('[data-password-feedback]');
    error.textContent='';feedback.textContent='';
    if(String(values.newPassword||'').length<8){error.textContent='Kata sandi baru minimal 8 karakter.';return;}
    if(String(values.newPassword).length>128){error.textContent='Kata sandi baru maksimal 128 karakter.';return;}
    if(values.newPassword!==values.confirmPassword){error.textContent='Konfirmasi kata sandi belum sama.';return;}
    requestSubmission({action: 'password-edit', source: form}, () => {
      form.reset();
      feedback.textContent='Simulasi perubahan kata sandi selesai. Kata sandi akun asli tidak diubah.';
    });
  }
  function cancelProfile(){if(state.profileSnapshot)Object.assign(state,state.profileSnapshot);state.profileSnapshot=null;state.profileDraft=null;}
  function needsLogin(id){return ['applications','applications-empty','needs-repair','interview','accepted','rejected','profile','profile-edit','profile-saved','photo-edit','password-edit'].includes(id)||/^(apply|application|status|submitted)-/.test(id);}
  function profileProgress(profile=state.profileDraft||state.profile){
    const fields=['name','email','phone','city','education','major','institution','expertise','jad','bankName','accountNumber',...(profile.jadDocumentChoice==='yes'?['jafungProdi','jafungHomebase']:[])];
    const rankRequired=profile.jadDocumentChoice==='yes',total=fields.length+requiredApplicantDocs.length+1+(rankRequired?1:0);
    const complete=fields.filter(key=>String(profile[key]||'').trim()).length+requiredApplicantDocs.filter(doc=>documentAvailable(profile.docs?.[doc.index])).length+(['yes','no'].includes(profile.jadDocumentChoice)?1:0)+(rankRequired&&documentAvailable(profile.docs?.[4])?1:0);
    return Math.round(complete/total*100);
  }
  function editProfile(){if(!state.profileSnapshot)state.profileSnapshot={photo:state.photo,photoScale:state.photoScale,photoX:state.photoX,photoY:state.photoY};const p=state.profileDraft||(state.profileDraft={...state.profile,docs:[...(state.profile.docs||[])]});return shell(`<form id="profile-form" data-form="profile">${heading('Edit profil',state.applicantJourney==='fresh-graduate'?'Lengkapi profil untuk memulai lamaran sebagai lulusan baru.':'Perbarui informasi yang digunakan untuk melamar lowongan dosen.','<div class="row">'+action('Batal','cancel-profile','secondary')+'<button class="btn" type="submit">'+icon('check',18)+'Simpan perubahan</button></div>')}${state.applicantJourney==='fresh-graduate'?freshGraduateNote():''}<div class="two-col"><section class="card"><div class="profile-photo">${avatar(true)}<div><h3>Foto profil</h3><p class="small">Gunakan foto yang jelas dan profesional.</p><div class="row">${action(icon('upload',16)+'Unggah foto','open-photo','secondary small')}${action(icon('crop',16)+'Edit foto','open-photo','secondary small')}</div></div></div><div class="divider"></div><section class="profile-section"><h3>Informasi pribadi</h3><div class="field-grid">${field('Nama lengkap','name',p.name,{required:true})}${field('Email','email',p.email,{type:'email',required:true})}${field('Nomor telepon','phone',p.phone,{type:'tel',placeholder:'08xx xxxx xxxx',required:state.applicantJourney==='fresh-graduate'})}${field('Kota domisili','city',p.city,{required:state.applicantJourney==='fresh-graduate'})}</div></section>${profileFields.edit(p)}<section class="profile-section"><h3>Data rekening</h3><p class="small">Nama bank dan nomor rekening wajib dilengkapi sebelum mengirim lamaran. Profil dapat disimpan bertahap.</p><div class="field-grid">${field('Nama bank','bankName',p.bankName,{placeholder:'Contoh: Bank Mandiri'})}${field('Nomor rekening','accountNumber',p.accountNumber,{placeholder:'Nomor rekening Anda',extra:'inputmode="numeric" pattern="[0-9]{5,30}" maxlength="30"',hint:'5–30 digit angka, tanpa spasi.'})}</div></section>${jadDocuments.card(profileTarget,{compact:true})}<section class="profile-section"><h3>Keahlian & pengalaman</h3><div class="form-stack">${field('Bidang keahlian','expertise',p.expertise,{placeholder:'Tulis bidang keahlian Anda',required:state.applicantJourney==='fresh-graduate',hint:'Isi sesuai keahlian Anda. Pisahkan beberapa bidang dengan koma.'})}${field('Pengalaman mengajar','experienceStatus',p.experienceStatus,{options:['Belum memiliki pengalaman mengajar','Memiliki pengalaman mengajar']})}${field('Pengalaman profesional / mengajar (opsional)','experience',p.experience,{textarea:true,placeholder:'Ceritakan pengalaman, proyek, atau riset yang relevan. Boleh kosong jika belum ada.'})}</div></section></section><div class="stack"><section class="card">${pill(icon('badge-check',18))}<h3 style="margin-top:24px">Profil yang meyakinkan</h3><p>Bantu Prodi mengenal keahlian Anda dengan informasi yang lengkap.</p><div class="profile-progress"><div class="between"><strong class="green">${profileProgress()}%</strong><small class="muted">Kelengkapan profil</small></div><div class="progress-track"><span style="width:${profileProgress()}%"></span></div></div><p class="small">Pengalaman dan portofolio boleh dikosongkan jika belum ada.</p></section><section class="card tint">${icon('graduation-cap',24)}<h3 style="margin-top:24px">Keahlian bertemu peluang</h3><p>Pilih Prodi yang selaras dengan bidang keahlian dan pengalaman Anda.</p></section><section class="card"><h3>Portofolio</h3><p class="small">Tautkan karya atau profil profesional Anda.</p><div class="spacer"></div>${field('Tautan portofolio (opsional)','portfolio',p.portfolio,{type:'url',placeholder:'https://...'})}</section><section class="card soft"><h3 style="font-size:14px">${icon('shield-check',17)} Informasi untuk proses seleksi</h3><p class="small">Periksa kembali kontak agar panitia dapat menghubungi Anda.</p></section></div></div>${profileDocuments(p,{editable:true})}<div class="form-error" data-form-error role="alert"></div>${state.applicantJourney==='fresh-graduate'?'<div class="fg-profile-actions"><a class="btn secondary" href="#/lulusan-baru">Kembali ke alur pendaftaran</a><button class="btn" type="submit">Simpan & lanjutkan</button></div>':''}</form>`,'Profil Saya');}
  const faqTopics=['Semua',...new Set(D.faq.map(f=>f.topic))];
  function faq(openIndex=-1){return shell(`${heading('FAQ & Bantuan','Panduan teknis penggunaan aplikasi rekrutFIT.')}<section class="faq-hero"><div class="row"><span class="metric-icon">${icon('messages-square')}</span><div><h2>Ada yang ingin Anda ketahui?</h2><p>Cari jawaban atau jelajahi kategori di bawah.</p></div></div><label class="search-box">${icon('search')}<input type="search" data-faq-search placeholder="Cari pertanyaan..." aria-label="Cari pertanyaan"></label></section><div class="category-tabs">${faqTopics.map(t=>`<button type="button" data-action="faq-filter" data-filter="${t}" class="${state.faqFilter===t?'active':''}">${t}</button>`).join('')}</div><h3 style="margin-bottom:24px">Pertanyaan populer</h3><div class="two-col"><div><div class="faq-list">${D.faq.map((f,i)=>`<details class="faq-item" data-faq-item data-topic="${esc(f.topic)}" ${i===openIndex?'open':''}><summary>${esc(f.question)}${icon('plus',18)}</summary><div class="faq-answer">${esc(f.answer)}</div></details>`).join('')}</div><div class="card empty" data-faq-empty hidden><h3>Jawaban belum ditemukan</h3><p>Coba kata kunci atau kategori lain.</p></div></div><aside class="stack faq-side"><section class="card"><span class="metric-icon">${icon('headset')}</span><h3>Butuh panduan lebih lanjut?</h3><p>Buka Lamaran Saya untuk melihat status, catatan, dan berkas yang perlu dilengkapi.</p><a href="#/applications" class="text-link">Buka Lamaran Saya</a></section><section class="card tint"><h3 style="margin-top:0">Langkah kecil, peluang besar.</h3><p>Lengkapi profil Anda sebelum memulai lamaran baru.</p><a class="text-link" href="#/profile">Lengkapi profil</a></section></aside></div>`,'FAQ & Bantuan');}
  function loginPage(){return window.renderUnifiedEntry({icon,institutionLogos,campusLink});}
  function submitAuth(form,values,confirmed=false){
    const type=form.dataset.form,email=String(values.email||'').trim().toLowerCase();
    const kaprodiLogin=['login','kaprodi-login'].includes(type)&&isKaprodiEmail(email);
    const sdmLogin=['login','sdm-login'].includes(type)&&isSDMEmail(email);
    const error=form.querySelector('[data-form-error]');
    error.textContent='';
    if(type==='kaprodi-login'&&!kaprodiLogin){
      error.textContent='Portal Kaprodi hanya menerima email berakhiran @kaprodi.';
      return;
    }
    if(type==='sdm-login'&&!sdmLogin){error.textContent='Portal SDM FIT hanya menerima email berakhiran @sdm.';return;}
    if(!kaprodiLogin&&!sdmLogin&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      error.textContent='Masukkan alamat email yang valid.';
      return;
    }
    if(type==='forgot'){
      requestSubmission({action: type, source: form, rows: [['Email', email]]}, () => {
        form.reset();navigate('forgot-success');
      });
      return;
    }
    if(String(values.password||'').length<8){error.textContent='Kata sandi minimal 8 karakter.';return;}
    if(type==='register'&&values.password!==values.confirmPassword){
      error.textContent='Konfirmasi kata sandi belum sama.';return;
    }
    if(type==='register'){captureRegistration(form);const jafungError=jadDocuments.validate(registerTarget);if(jafungError){error.textContent=jafungError;return;}}
    if(type==='register'&&!confirmed){
      requestSubmission({action: type, source: form, rows: [['Nama', values.name], ['Email', email]]},
        () => submitAuth(form, values, true));
      return;
    }
    const next=state.auth.nextRoute;
    state.auth.signedIn=true;
    state.auth.role=sdmLogin?'sdm':kaprodiLogin?'kaprodi':'pelamar';
    state.auth.email=email;
    state.auth.nextRoute=null;
    if(!kaprodiLogin&&!sdmLogin){switchApplicant(email);state.profile.email=email;}
    if(type==='register'){const registered=normalizeJafung(state.registrationDraft);Object.assign(state.profile,{name:String(values.name).trim(),jad:registered.jad,jadDocumentChoice:registered.jadDocumentChoice,jafungProdi:registered.jafungProdi,jafungHomebase:registered.jafungHomebase,docs:[...registered.docs]});syncDraftProfiles();state.registrationDraft={name:'',email:'',jad:'Belum Memiliki JAD (NJAD)',jadDocumentChoice:'',jafungProdi:'',jafungHomebase:'',docs:[]};}
    const target=type==='register'?'register-success':sdmLogin?
      (next&&sdmRoute(next)&&protectedStaffRoute(next)?next:'sdm/dashboard'):kaprodiLogin?
      (next&&next.startsWith('kaprodi')&&protectedStaffRoute(next)?next:'kaprodi'):
      (next&&!staffRoute(next)?next:'dashboard');
    const request=++authLoadSequence;
    const finish=()=>{if(request!==authLoadSequence||!state.auth.signedIn||state.auth.email!==email)return;form.reset();navigate(target);};
    if(!kaprodiLogin&&!sdmLogin&&type==='register'){persistDefaults();finish();}
    else if(!kaprodiLogin&&!sdmLogin&&defaultsStore.available){
      const button=form.querySelector('button[type="submit"]');if(button)button.disabled=true;
      error.textContent='Memuat data default Anda…';
      defaultsWrites.catch(()=>{}).then(()=>defaultsStore.load(email)).then(saved=>{
        if(request!==authLoadSequence||!state.auth.signedIn||state.auth.email!==email)return;
        if(saved){Object.assign(state.profile,normalizeJafung(saved));state.profile.email=email;syncDraftProfiles();updateDefaultsStatus('saved');}
        finish();
      }).catch(()=>{if(request===authLoadSequence){updateDefaultsStatus('session');finish();toast('Data default browser belum dapat dimuat. Anda tetap dapat melengkapi lamaran.');}}).finally(()=>{if(button)button.disabled=false;});
    }else finish();
  }
  function auth(id){if(id==='login')return loginPage();const welcome=`<aside class="auth-visual"><div class="auth-brand">${institutionLogos()}<p>Fakultas Ilmu Terapan</p></div><div class="auth-copy"><span class="pill">${icon('sparkles',13)}BERKARYA BERSAMA FIT</span><h2>Mengajar hari ini.<br>Membentuk<br>masa depan.</h2><p>Bagikan pengalaman Anda. Temukan ruang<br>untuk tumbuh bersama pendidikan terapan.</p></div><div class="auth-impact"><span class="metric-icon">${icon('graduation-cap')}</span><div><strong>Keahlian Anda, dampak yang nyata.</strong><p>Pilih Prodi, kirim lamaran, dan pantau<br>perjalanan seleksi dalam satu tempat.</p></div></div><div class="auth-banner"><img src="${D.assets.deanBanner}" alt="Banner School of Applied Sciences"><p>Bersama, menghadirkan pendidikan yang berarti.</p></div><div class="auth-footer">TELKOM UNIVERSITY / rekrutFIT</div></aside>`;let form='';const authField=(label,name,type,placeholder,i)=>`<label class="field"><span>${label}</span><span class="input-icon">${icon(i,18)}<input name="${name}" type="${type}" placeholder="${placeholder}" required ${type==='password'?`minlength="8" autocomplete="${id==='login'?'current-password':'new-password'}"`:type==='email'?'autocomplete="email"':'autocomplete="name"'}>${type==='password'?`<button class="icon-btn" type="button" data-action="toggle-password" aria-label="Tampilkan kata sandi">${icon('eye',17)}</button>`:''}</span></label>`;if(id.endsWith('success')){const register=id==='register-success';form=`<section class="auth-success"><span class="success-symbol">${icon(register?'circle-check':'mail-check',38)}</span><h1 tabindex="-1">${register?'Akun Anda siap digunakan.':'Periksa email Anda.'}</h1><p>${register?'Selamat datang di rekrutFIT. Mulai dengan melengkapi profil agar peluang mengajar semakin mudah ditemukan.':'Jika email terdaftar, tautan untuk mengatur ulang kata sandi akan dikirim ke kotak masuk Anda.'}</p>${link(register?'Lengkapi profil':'Kembali ke login',register?'profile':'login')}<div class="auth-note">${icon('info')}<span>${register?'Ini adalah simulasi pendaftaran akun.':'Ini adalah simulasi. Email pemulihan tidak dikirim.'}</span></div></section>`;}else{const login=id==='login',register=id==='register';const title=login?D.auth.loginTitle:register?D.auth.registerTitle:'Lupa kata sandi?';const desc=login?'Masuk dengan email dan kata sandi untuk melanjutkan lamaran Anda.':register?D.auth.registerDescription:'Masukkan email Anda untuk mendapatkan tautan pemulihan.';form=`<div class="eyebrow">rekrutFIT</div><h1 tabindex="-1">${title}</h1><p class="auth-description">${desc}</p><form data-form="${id}"><div class="auth-fields">${register?authField('Nama lengkap','name','text','Nama lengkap Anda','user-round'):''}${authField('Email','email','email','nama@email.com','mail')}${login||register?authField('Kata sandi','password','password',register?'Minimal 8 karakter':'Masukkan kata sandi','lock-keyhole'):''}${register?authField('Konfirmasi kata sandi','confirmPassword','password','Ulangi kata sandi','lock-keyhole'):''}</div>${login?`<div class="between auth-options"><span class="small muted">Gunakan email terdaftar</span><a class="text-link" href="#/forgot">Lupa kata sandi?</a></div>`:'<div class="spacer"></div>'}<div class="form-error" data-form-error role="alert"></div><button class="btn" type="submit">${login?'Masuk':register?'Buat akun':'Kirim tautan pemulihan'}</button></form>${login?`<div class="auth-demo-action">${action('Isi akun contoh','fill-demo-login','secondary')}</div>`:''}<div class="auth-prompt"><span>${login?'Belum memiliki akun?':register?'Sudah memiliki akun?':''}</span><a class="text-link" href="#/${login?'register':'login'}">${login?'Daftar sekarang':'Kembali ke login'}</a></div><div class="auth-note">${icon('shield-check')}<span>Simulasi login email. Gunakan data contoh; autentikasi akun belum terhubung ke server.</span></div>`;}return `<div class="auth">${welcome}<main id="main" class="auth-main"><a class="auth-back" href="#/lowongan">${icon('arrow-left',17)}Jelajahi lowongan</a><div class="auth-form-wrap"><div class="auth-mobile-brand">${institutionLogos()}</div>${form}</div><p class="auth-demo">Pratinjau desain · Data demo</p></main></div>`;}
  function resolve(id){
    if(id==='register'||id==='register-success')return registerPage(id==='register-success');
    if(id==='kaprodi/login')return loginPage(true);
    if(id==='sdm/login')return loginPage(false,true);
    if(staffRoute(id))return kaprodi.render(id);
    if(id==='home'||id==='dashboard')return dashboard();
    if(id==='lulusan-baru')return freshGraduateGuide();
    if(id==='lowongan'||id==='programs')return jobPage();
    if(id.startsWith('category-')){state.jobs.category=id.slice(9);return jobPage();}
    if(id==='applications'||id==='applications-empty')return applications(id==='applications-empty');
    if(scenarioData[id])return status(byId['rpla-web'],scenarioData[id]);
    if(['login','register','forgot','register-success','forgot-success'].includes(id))return auth(id);
    if(['profile','profile-saved'].includes(id))return profile();
    if(id==='password-edit')return editPassword();
    if(['profile-edit','photo-edit'].includes(id))return editProfile();
    if(id.startsWith('faq'))return faq(id==='faq'?-1:id==='faq-open'?0:Number(id.split('-').at(-1))-1);
    if(id==='prototype-guide')return guide();
    for(const p of openings){
      if(id==='application-'+p.id)return applicationReview(p);
      if(id==='simulation-'+p.id)return status(p,'flow');
      const prefix='preview-'+p.id+'-';
      if(id.startsWith(prefix)&&[...PUBLIC_PREVIEWS,...PREVIEW_STAGES].some(([s])=>s===id.slice(prefix.length)))return status(p,id.slice(prefix.length));
      if(id==='lowongan-'+p.id||id==='detail-'+p.id)return detail(p);
      if(id==='submitted-'+p.id)return submitted(p);
      if(id==='status-'+p.id)return status(p);
      for(const step of ['professional','documents','review'])if(id===`apply-${p.id}-${step}`)return apply(p,step);
    }
    // Keep links from the earlier program-based prototype working.
    for(const program of programs){const p=openings.find(j=>j.programId===program.id);
      if(id==='detail-'+program.id)return detail(p);
      if(id==='submitted-'+program.id)return submitted(p);
      if(id==='status-'+program.id)return status(p);
      for(const step of ['professional','documents','review'])if(id===`apply-${program.id}-${step}`)return apply(p,step);
    }
    return dashboard();
  }
  function syncSDMReviewChecklist(form){
    const master=form?.querySelector('[data-sdm-check-all]');
    if(!master)return;
    const items=[...form.querySelectorAll('[data-sdm-check-item]')].filter(input=>!input.disabled);
    const checked=items.filter(input=>input.checked).length;
    master.checked=items.length>0&&checked===items.length;
    master.indeterminate=checked>0&&checked<items.length;
    master.disabled=items.length===0;
    const count=form.querySelector('[data-sdm-check-count]');
    if(count)count.textContent=checked+' / '+items.length+' item';
  }
  function onPublishedVacancy(openingId){
    if(['lowongan','programs'].includes(route)||route.startsWith('category-')){
      const counter=document.querySelector('.vacancies-available-count');
      if(counter){
        const count=openVacancyCount();
        counter.setAttribute('aria-label',count+' lowongan tersedia');
        counter.querySelector('strong').textContent=String(count);
      }
      filterJobs();
      return;
    }
    const directDetail=route==='lowongan-'+openingId||route==='detail-'+openingId;
    const dashboard=['home','dashboard','kaprodi','kaprodi/dashboard','kaprodi/lowongan','kaprodi/kebutuhan'].includes(route);
    if(directDetail||dashboard)render({publicationUpdate:true});
  }
  function render({publicationUpdate=false}={}){
    window.confirmSubmission?.cancel?.();
    featureTour?.beforeRender();jadDocuments.close();closeAccountMenu();
    registerBannerController.abort();registerBannerController=new AbortController();
    news.close();calendar.close();
    if(modal.open)modal.close();
    const next=location.hash.replace(/^#\/?/,'')||'dashboard';
    if(['profile-edit','photo-edit'].includes(route)&&!['profile-edit','photo-edit'].includes(next))cancelProfile();
    route=['kaprodi/login','sdm/login'].includes(next)?'login':next;
    if(protectedStaffRoute(route)&&!hasStaffAccess()){
      state.auth.nextRoute=route;route='login';
    }else if(needsLogin(route)&&!hasApplicantAccess()){
      state.auth.nextRoute=route;route='login';
    }
    document.getElementById('app').innerHTML=resolve(route);
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) {
      const mark = document.querySelector('.sdm-masthead .sdm-brand-logo')?.getAttribute('src') || 'favicon.svg';
      if (favicon.getAttribute('href') !== mark) favicon.setAttribute('href', mark);
    }
    document.querySelectorAll('form[data-simple-review="true"]').forEach(syncSDMReviewChecklist);
    document.title=(route==='sdm/login'?'Login SDM FIT':route==='kaprodi/login'?'Login Kaprodi':staffRoute(route)?
      kaprodi.titleFor(route)+' · '+(route.startsWith('sdm/')?'SDM FIT':'Kaprodi'):
      D.screens.find(s=>s.id===(route==='home'?'dashboard':route))?.name||'rekrutFIT')+' — '+D.brand.title;
    refreshIcons();setupBanner();setupRegisterBanner();filterJobs();filterFaq();if(!publicationUpdate)window.scrollTo(0,0);
    if(route==='password-edit')document.title='Edit Password — rekrutFIT';
    if(route==='lulusan-baru')document.title='Alur lulusan baru S2 — rekrutFIT';
    if(route==='photo-edit')openPhoto();
    if (route.startsWith('submitted-') && !publicationUpdate) document.getElementById('submission-title')?.focus({preventScroll:true});
    if(route==='profile-saved')toast('Profil disimpan dan akan terisi otomatis pada lamaran berikutnya.');
    const publicEntry=!hasApplicantAccess()&&(['home','dashboard'].includes(route)||/^(lowongan|detail)-/.test(route));
    if(!publicationUpdate&&!publicEntry&&route!=='lulusan-baru'&&!featureTour?.maybeShow(route))news.maybeShow(route);
  }
  function navigate(id){if(location.hash==='#/'+id)render();else location.hash='/'+id;}
  function refreshIcons(){window.lucide?.createIcons();}
  function toast(message){const el=document.getElementById('toast');el.textContent=message;el.className='visible';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',4200);}
  function filterFaq(){const nodes=document.querySelectorAll('[data-faq-item]');if(!nodes.length)return;const q=(document.querySelector('[data-faq-search]')?.value||'').toLowerCase();let count=0;nodes.forEach(el=>{el.hidden=!(el.textContent.toLowerCase().includes(q)&&(state.faqFilter==='Semua'||el.dataset.topic===state.faqFilter));if(!el.hidden)count++;});document.querySelector('[data-faq-empty]').hidden=count>0;}
  function captureProfessional(form){
    if(!form)return true;
    const p=byId[form.dataset.program],values=Object.fromEntries(new FormData(form));
    if(!eligibleEducation(values.education,p)){toast(educationPolicy.message(p));return false;}
    const d=draft(p);
    for(const key of profileDraftFields){
      if(Object.hasOwn(values,key))d[key]=values[key];
    }
    return true;
  }
  function captureProfile(validate=false,commit=validate){
    const form=document.getElementById('profile-form');if(!form)return true;if(validate&&!form.reportValidity())return false;
    const values=Object.fromEntries(new FormData(form)),previous=state.profileDraft||state.profile;
    if(!eligibleEducation(values.education)){toast('Pendidikan terakhir minimal S2 — Magister.');return false;}
    if(values.portfolio&&!/^https?:\/\//i.test(values.portfolio)){toast('Tautan portofolio harus menggunakan http atau https.');return false;}
    const educationHistory=profileFields.capture(values,previous);
    if(values.education!==previous.education){if(/^S3\b/.test(values.education)){values.institution='';values.major='';}else{values.institution=educationHistory[1].institution;values.major=educationHistory[1].program;}}
    for(const key of Object.keys(values))if(/^edu(?:Lower|S2)/.test(key))delete values[key];
    state.profileDraft=normalizeJafung({...state.profile,...previous,...values,educationHistory});
    if(validate){const jafungError=jadDocuments.validate(profileTarget);if(jafungError){toast(jafungError);return false;}}
    if(validate&&state.applicantJourney==='fresh-graduate'&&!freshGraduateProfileReady(state.profileDraft)){toast('Lengkapi kontak, pendidikan, perguruan tinggi, keahlian, dan pilihan jafung. Pengalaman mengajar boleh kosong.');return false;}
    if(validate&&commit){Object.assign(state.profile,state.profileDraft);syncDraftProfiles();state.profileDraft=null;state.profileSnapshot=null;persistDefaults();}return true;
  }
  function captureRegistration(form=document.querySelector('[data-form="register"]')){
    if(!form)return;
    const values=Object.fromEntries(new FormData(form)),owner=state.registrationDraft;
    for(const key of ['name','email'])if(values[key]!==undefined)owner[key]=String(values[key]);
    if(owner.jadDocumentChoice==='yes')for(const key of ['jad','jafungProdi','jafungHomebase'])if(values[key]!==undefined)owner[key]=String(values[key]);
    normalizeJafung(owner);
  }
  function jafungFields(owner,editable){
    const ranks=applicantPolicy.jadOptions.filter(rank=>rank!=='Belum Memiliki JAD (NJAD)');
    if(!editable)return `<dl class="profile-data"><div><dt>Program Studi</dt><dd>${esc(owner.jafungProdi||'Belum diisi')}</dd></div><div><dt>Homebase</dt><dd>${esc(owner.jafungHomebase||'Belum diisi')}</dd></div><div><dt>Jabatan fungsional</dt><dd>${esc(applicantPolicy.jadLabel(owner.jad))}</dd></div></dl>`;
    return `<div class="jafung-fields"><div class="field-grid">${field('Program Studi (Prodi)','jafungProdi',owner.jafungProdi,{required:true,placeholder:'Program Studi homebase Anda'})}${field('Homebase','jafungHomebase',owner.jafungHomebase,{required:true,placeholder:'Nama perguruan tinggi / institusi'})}</div><label class="field"><span>Jabatan fungsional</span><select name="jad" required><option value="">Pilih jabatan fungsional</option>${ranks.map(rank=>`<option value="${esc(rank)}"${rank===applicantPolicy.jadLabel(owner.jad)?' selected':''}>${esc(rank)}</option>`).join('')}</select></label></div>`;
  }
  function renderJad(){
    if(route==='register'){
      captureRegistration();const current=document.querySelector('.fit-register-form .jad-card');
      if(current){current.outerHTML=jadDocuments.card(registerTarget,{compact:true});refreshIcons();return;}
    }
    if(['profile-edit','photo-edit'].includes(route))captureProfile();
    render();
  }
  function closeMenu(){document.querySelector('.career-nav')?.classList.remove('open');document.querySelector('[data-action="toggle-menu"]')?.setAttribute('aria-expanded','false');}
  let documentUploadSequence=0;
  async function acceptDoc(file,index=0){
    if(!file||!hasApplicantAccess())return;
    const input=document.getElementById('document-input');if(!input)return;
    const profileUpload=input.dataset.program==='profile',p=profileUpload?profileTarget:byId[input.dataset.program],doc=applicantDocs.find(item=>item.index===index),request=++documentUploadSequence;
    if(!p||!doc||!profileUpload&&state.applications[p.id]?.status==='submitted')return;
    const reject=message=>{input.value='';toast(message);};
    if(!file.size||file.size>5*1024*1024){reject('Ukuran berkas harus antara 1 byte dan 5 MB.');return;}
    if(doc.image){
      if(!/\.(jpe?g|png|webp)$/i.test(file.name)||file.type&&!['image/jpeg','image/png','image/webp'].includes(file.type)){reject('Pas foto harus berupa JPG, PNG, atau WebP dengan latar merah.');return;}
      let bytes;try{bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());}catch{reject('Pas foto belum dapat dibaca. Silakan pilih ulang.');return;}
      const png=bytes.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n),jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255,webp=String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
      if(!png&&!jpeg&&!webp){reject('Isi pas foto tidak valid. Pilih gambar JPG, PNG, atau WebP asli.');return;}
    }else{
      if(!/\.pdf$/i.test(file.name)||file.type&&file.type!=='application/pdf'){reject('Pilih dokumen dalam format PDF.');return;}
      let signature;try{signature=await file.slice(0,5).text();}catch{reject('Berkas belum dapat dibaca. Silakan pilih ulang.');return;}
      if(signature!=='%PDF-'){reject('Isi berkas tidak valid. Pilih dokumen PDF asli.');return;}
    }
    if(request!==documentUploadSequence||document.getElementById('document-input')!==input||!profileUpload&&state.applications[p.id]?.status==='submitted')return;
    const owner=profileUpload?(state.profileDraft||state.profile):draft(p);owner.docs||=[];owner.docs[index]={name:file.name,file,demo:false};
    const scroll=window.scrollY;render();window.scrollTo(0,scroll);toast('Berkas dipilih untuk pratinjau: '+file.name);
  }
  function openPhoto(){photoBackup={photoScale:state.photoScale,photoX:state.photoX,photoY:state.photoY};state.photoPending=state.photo;modal.innerHTML=`<div class="between"><h2 id="photo-title">Atur foto profil</h2><button class="icon-btn" data-action="close-photo" aria-label="Tutup pengaturan foto">${icon('x')}</button></div><p class="photo-description">Posisikan foto agar wajah berada di tengah.</p><div class="crop-stage" id="crop-stage"><div class="crop-circle" id="crop-circle">${state.photo?`<img src="${esc(state.photo)}" alt="Pratinjau foto" style="transform:${photoTransform()}">`:esc(initials())}</div></div><p class="crop-caption">Pratinjau foto pilihan Anda</p><div class="photo-tools"><div class="between small"><label for="photo-zoom">${icon('zoom-in',17)} Perbesar</label><output id="zoom-value">${Math.round(state.photoScale*100)}%</output></div><input id="photo-zoom" type="range" min="1" max="3" step="0.05" value="${state.photoScale}" aria-label="Perbesar foto"></div><input id="photo-file" class="file-input" type="file" accept="image/png,image/jpeg,image/webp"><div class="between photo-actions">${action(icon('upload',16)+'Pilih foto lain','pick-photo','secondary')}${action('Simpan foto','save-photo','primary')}</div>`;refreshIcons();modal.showModal();}
  function updatePhoto(){const image=document.querySelector('#crop-circle img');if(image)image.style.transform=photoTransform();const out=document.getElementById('zoom-value');if(out)out.textContent=Math.round(state.photoScale*100)+'%';}
  const actionHandlers={
    'clear-applicant-defaults':async()=>{
      if(!hasApplicantAccess())return;
      const email=state.auth.email;
      defaultsWrites=defaultsWrites.catch(()=>{}).then(()=>defaultsStore.remove(email));
      try{await defaultsWrites;if(state.auth.email===email){updateDefaultsStatus('idle');toast('Salinan default di browser dihapus. Data pada sesi ini dan lamaran yang sudah dikirim tetap tersedia.');}}
      catch{toast('Salinan default browser belum dapat dihapus. Silakan coba lagi.');}
    },
    'start-fresh-graduate':()=>{prepareFreshGraduateJourney();state.freshGraduateReturnRoute=null;navigate('profile-edit');},
    'register-fresh-graduate':()=>{prepareFreshGraduateJourney();state.freshGraduateReturnRoute=null;state.auth.nextRoute='profile-edit';navigate('register');},
    'fresh-graduate-jobs':()=>{prepareFreshGraduateJourney();Object.assign(state.jobs,{query:'',category:'all',program:'all',minimum:'0',schedule:'all',education:'s2',page:1});navigate('lowongan');},
    'clear-education-filter':()=>{state.jobs.education='all';state.jobs.page=1;render();},
    'view-active-applications':()=>{state.appFilter='active';navigate('applications');},
    'start-feature-tour':()=>featureTour?.start(),
    'open-calendar':el=>{news.close();closeMenu();calendar.open(el.dataset.job);},
    'news-open':()=>news.open(),
    'news-close':()=>news.close(),
    'news-tab':el=>news.selectTab(el.dataset.tab),
    'news-read-all':()=>news.markAllRead(),
    'news-view':el=>news.viewItem(el.dataset.id),
    'news-all-vacancies':()=>news.allVacancies(),
    'register-banner-select':el=>selectRegisterBanner(Number(el.dataset.slide)),
    'register-banner-move':el=>{const track=document.querySelector('.register-banner-track');if(track&&track.clientWidth)selectRegisterBanner(Math.round(track.scrollLeft/track.clientWidth)+Number(el.dataset.direction));},
    'cancel-profile':()=>{cancelProfile();state.freshGraduateReturnRoute=null;navigate(state.applicantJourney==='fresh-graduate'?'lulusan-baru':'profile');},
    'logout':()=>{++authLoadSequence;const target='login';cancelProfile();state.auth={signedIn:false,role:null,email:'',nextRoute:null};state.applicantJourney=null;state.freshGraduateReturnRoute=null;state.jobs.education='all';kaprodi.closeMenu();navigate(target);toast('Anda telah keluar dari sesi pratinjau.');},
    'fill-demo-sdm-login':()=>{const form=document.querySelector('[data-form=login]');if(form){form.elements.email.value='admin@sdm';form.elements.password.value='SDMFIT2026!';form.elements.email.focus();}},
    'download-assignment':el=>handleRecruitmentAction('download-assignment',el),
    'download-contract-template':el=>handleRecruitmentAction('download-contract-template',el),
    'fill-demo-kaprodi-login':()=>{const form=document.querySelector('[data-form=login]');if(form){form.elements.email.value='rpla@kaprodi';form.elements.password.value='KaprodiFIT2026!';form.elements.email.focus();}},
    'fill-demo-login':()=>{const form=document.querySelector('[data-form=login]');if(form){form.elements.email.value='ayu.pratama@example.com';form.elements.password.value='DosenLB2026!';form.elements.email.focus();}},
    'show-approvals':()=>{const section=document.getElementById('approval-ledger');section?.scrollIntoView({block:'start',behavior:'smooth'});section?.focus({preventScroll:true});},
    'demo-approval':el=>handleWorkflowDemo('demo-approval',el),
    'demo-workflow-event':el=>handleWorkflowDemo('demo-workflow-event',el),
    'reset-approval-demo':el=>handleWorkflowDemo('reset-approval-demo',el),
    'banner-select':el=>selectBanner(Number(el.dataset.slide)),
    'banner-move':el=>{const t=document.querySelector('.recruitment-banner-track');if(t)selectBanner(Math.round(t.scrollLeft/t.clientWidth)+Number(el.dataset.direction));},
    'confirm-selection':el=>handleRecruitmentAction('confirm-selection',el),
    'recruitment-sample':el=>handleRecruitmentAction('recruitment-sample',el),
    'toggle-menu':trigger=>{
      const nav = document.getElementById('applicant-navigation');
      const open = nav.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(open));
      if (open) nav.querySelector('a')?.focus();
    },
    'close-menu':closeMenu,
    'toggle-job-filters':el=>{state.jobs.expanded=!state.jobs.expanded;document.getElementById('job-filters').hidden=!state.jobs.expanded;el.setAttribute('aria-expanded',state.jobs.expanded);},
    'job-category':el=>{state.jobs.category=el.dataset.category;state.jobs.page=1;document.querySelectorAll('[data-action="job-category"]').forEach(b=>{b.classList.toggle('active',b===el);b.setAttribute('aria-pressed',b===el);});filterJobs();},
    'reset-job-filters':()=>{Object.assign(state.jobs,{query:'',category:'all',program:'all',minimum:'0',schedule:'all',education:'all',page:1});render();},
    'latest-page':el=>{const section=document.getElementById('latest-vacancies');if(!section)return;state.latestPage=Number(el.dataset.page);section.innerHTML=latestVacancies();refreshIcons();section.querySelector('[data-latest-page-current]')?.focus({preventScroll:true});section.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},
    'job-page':el=>{state.jobs.page=Number(el.dataset.page);filterJobs();document.querySelector('#job-pagination [aria-current="page"]')?.focus({preventScroll:true});document.querySelector('.job-result-toolbar')?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},
    'copy-job-link':async el=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'#/lowongan-'+el.dataset.job);toast('Tautan lowongan berhasil disalin.');}catch{toast('Salin tautan dari bilah alamat browser Anda.');}},
    'toggle-password':el=>{const input=el.parentElement.querySelector('input');input.type=input.type==='password'?'text':'password';el.setAttribute('aria-label',input.type==='password'?'Tampilkan kata sandi':'Sembunyikan kata sandi');},
    'save-draft':el=>{if(state.applications[el.dataset.program]?.status==='submitted')return;if(!captureProfessional(document.getElementById('application-form')))return;rememberApplication(byId[el.dataset.program]);state.applications[el.dataset.program]={status:'draft'};navigate('applications');toast('Draf disimpan untuk sesi ini. Isian Anda menjadi default lamaran berikutnya.');},
    'review-application':el=>{const p=byId[el.dataset.program];if(!vacancyState(p).open){toast(vacancyState(p).reason);navigate('lowongan-'+p.id);return;}const error=jadDocuments.validate(p);if(error){toast(error);return;}rememberApplication(p);navigate('apply-'+p.id+'-review');},
    'jad-choice':el=>{if(el.dataset.program==='register')captureRegistration();if(el.dataset.program==='profile'&&!captureProfile())return;jadDocuments.setChoice(jadTarget(el),el.dataset.choice);},
    'view-jad':el=>jadDocuments.view(jadTarget(el)),
    'close-jad':()=>jadDocuments.close(),
    'remove-jad':el=>{if(el.dataset.program==='register')captureRegistration();if(el.dataset.program==='profile')captureProfile();jadDocuments.remove(jadTarget(el));},
    'pick-doc':el=>{if(el.dataset.program==='profile'&&!captureProfile())return;const input=document.getElementById('document-input');if(!input)return;input.dataset.doc=el.dataset.doc;input.accept=applicantDocs.find(doc=>doc.index===Number(el.dataset.doc))?.image?'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp':'application/pdf,.pdf';input.click();},
    'filter-applications':el=>{state.appFilter=el.dataset.filter;render();},
    'faq-filter':el=>{state.faqFilter=el.dataset.filter;document.querySelectorAll('[data-action="faq-filter"]').forEach(n=>n.classList.toggle('active',n===el));filterFaq();},
    'open-photo':()=>{captureProfile();openPhoto();},
    'close-photo':()=>{if(photoBackup)Object.assign(state,photoBackup);photoBackup=null;modal.close();if(route==='photo-edit')navigate('profile');},
    'pick-photo':()=>document.getElementById('photo-file').click(),
    'save-photo':()=>{state.photo=state.photoPending;photoBackup=null;modal.close();if(route==='photo-edit')navigate('profile-edit');else{render();toast('Foto disimpan untuk sesi pratinjau ini.');}}
  };
  document.addEventListener('click',e=>{if(!e.target.closest('.account-dropdown'))closeAccountMenu();const k=e.target.closest('[data-k-action]');if(k){if(!hasStaffAccess()){navigate(sdmRoute(route)?'sdm/login':'kaprodi/login');return;}kaprodi.capture(document.querySelector('.k-decision-form'));kaprodi.click(k);return;}if(e.target.closest('a[href^="#/"]')){kaprodi.capture(document.querySelector('.k-decision-form'));kaprodi.closeMenu();}const a=e.target.closest('[data-action]');if(a){actionHandlers[a.dataset.action]?.(a);return;}const anchor=e.target.closest('a[href^="#/"]');if(anchor){captureProfessional(document.getElementById('application-form'));closeMenu();}});
  function submitStaffForm(form, trigger) {
    if (!hasStaffAccess()) {navigate(sdmRoute(route) ? 'sdm/login' : 'kaprodi/login');return;}
    const {kForm: type, id, operation} = form.dataset;
    const mode = trigger?.dataset.mode;
    if (mode !== 'draft' && !form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    if (mode) values.mode = mode;
    // Leave searches, drafts and the previous decision form's own dialog alone.
    if (mode === 'draft' || type.endsWith('search') || type === 'decision') {
      kaprodi.submit(form, values);
      return;
    }
    const error = form.querySelector('[data-k-error]');
    if (error) error.textContent = '';
    const showError = message => {
      if (!error) return toast(message);
      error.textContent = message;
      error.setAttribute?.('tabindex', '-1');
      error.focus?.();
    };
    const request = {role: sdmRoute(route) ? 'sdm' : 'kaprodi', source: form, trigger, action: type, values};
    if (type === 'current-workflow' || type === 'evaluator-workflow') {
      if (type === 'evaluator-workflow') request.role = 'evaluator';
      request.action = type === 'evaluator-workflow' || (operation === 'send-result' && mode === 'save-sheet')
        ? 'submit-evaluation' : operation;
      const flow = kaprodi.currentFlow;
      const review = request.role === 'sdm' && form.dataset.simpleReview === 'true';
      if (review) request.values = kaprodi.sdm.workflowValues?.(form, values) || values;
      // Older versions of the workflow only support act(), which immediately writes.
      const check = (!review || request.values.checks) && flow.validate?.(request.role, id, request.action, request.values);
      if (check && !check.ok) return showError(check.error);
      request.candidate = check?.candidate || kaprodi.candidate(id);
      request.job = check?.job || byId[request.candidate?.jobId];
      if (request.role === 'sdm') request.details = flow.followUpDetails?.(request.candidate);
    } else if (type === 'request') {
      const issue = kaprodi.management.validateRequest(values, mode || 'published', id);
      if (issue) return showError(issue);
    }
    requestSubmission(request, () => {
      if (hasStaffAccess()) kaprodi.submit(form, values);
    });
  }

  function submitApplication(form, values, trigger, confirmed = false) {
    if (!hasApplicantAccess()) return;
    const p = byId[form.dataset.program];
    if (state.applications[p.id]?.status === 'submitted') {navigate('status-' + p.id);return;}
    const vacancy = vacancyState(p);
    if (!vacancy.open) {toast(vacancy.reason);navigate('lowongan-' + p.id);return;}
    const d = draft(p);
    const issue = applicationRequirementIssue(p, d, missingApplicationDocs(d));
    if (issue) {
      if (issue.route === 'profile-edit') state.freshGraduateReturnRoute = 'apply-' + p.id + '-review';
      toast(issue.message);
      navigate(issue.route);
      return;
    }
    if (!values.confirm) {toast('Konfirmasikan peninjauan informasi lamaran.');return;}
    if (!confirmed) {
      const rows = [['Nama', d.name], ['Dokumen', d.docs.filter(documentAvailable).length + ' berkas']];
      requestSubmission({action: 'submit-application', source: form, trigger, job: p, rows},
        () => submitApplication(form, values, trigger, true));
      return;
    }
    rememberApplication(p);
    state.applications[p.id] = ensureWorkflow({
      status: 'submitted', processVersion: currentProcessVersion,
      publicStage: currentProcessVersion === 3 ? 'administration' : 'submitted',
      stage: currentProcessVersion === 3 ? 'sdm' : 'kaprodi', submittedAt: new Date().toISOString(),
      applicant: {...state.profile, ...draft(p), educationHistory: (draft(p).educationHistory || []).map(row => ({...row})),
        docs: draft(p).docs.map(doc => doc ? {...doc} : null)}
    });
    navigate('submitted-' + p.id);
  }

  document.addEventListener('submit', event => {
    const staff = event.target.closest('[data-k-form]');
    const form = staff || event.target.closest('[data-form]');
    if (!form) return;
    event.preventDefault();
    if (staff) return submitStaffForm(staff, event.submitter);
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form)), type = form.dataset.form;
    if (type === 'password-edit') return submitPasswordPreview(form, values);
    if (['selection-schedule','offer-response','final-administration','revision-submit'].includes(type)) {
      return handleRecruitmentSubmit(form, values);
    }
    if (['login','kaprodi-login','sdm-login','register','forgot'].includes(type)) return submitAuth(form, values);
    if (type === 'job-search') {
      state.jobs.query = String(values.query || '');
      state.jobs.page = 1;
      filterJobs();
    } else if (type === 'professional') {
      if (!hasApplicantAccess() || !captureProfessional(form)) return;
      rememberApplication(byId[form.dataset.program]);
      navigate('apply-' + form.dataset.program + '-documents');
    } else if (type === 'submit-application') {
      submitApplication(form, values, event.submitter);
    } else if (type === 'profile' && hasApplicantAccess() && captureProfile(true, false)) {
      requestSubmission({action: type, source: form, trigger: event.submitter, rows: [['Nama', state.profileDraft.name], ['Email', state.profileDraft.email]]}, () => {
        if (!hasApplicantAccess() || !captureProfile(true)) return;
        const target = state.applicantJourney === 'fresh-graduate' ? (state.freshGraduateReturnRoute || 'lulusan-baru') : 'profile-saved';
        state.freshGraduateReturnRoute = null;
        navigate(target);
      });
    }
  });
  document.addEventListener('input',e=>{if(e.target.matches('[data-k-score], [data-k-conclusion], [data-sdm-score]')){kaprodi.updateScore(e.target.closest('form'));return;}if(e.target.matches('[data-job-search]')){state.jobs.query=e.target.value;state.jobs.page=1;filterJobs();}if(e.target.matches('[data-faq-search]'))filterFaq();if(e.target.id==='photo-zoom'){state.photoScale=Number(e.target.value);const limit=115*(state.photoScale-1);state.photoX=Math.max(-limit,Math.min(limit,state.photoX));state.photoY=Math.max(-limit,Math.min(limit,state.photoY));updatePhoto();}});
  document.addEventListener('change',e=>{
    const reviewForm=e.target.closest('form[data-simple-review="true"]');
    if(reviewForm&&e.target.matches('[data-sdm-check-all], [data-sdm-check-item]')){
      if(!hasSDMAccess())return;
      if(e.target.matches('[data-sdm-check-all]'))reviewForm.querySelectorAll('[data-sdm-check-item]').forEach(input=>{if(!input.disabled)input.checked=e.target.checked;});
      syncSDMReviewChecklist(reviewForm);
      return;
    }
    if(e.target.name==='outcome'&&e.target.closest('form[data-simple-review="true"]')){
      const wrapper=e.target.closest('form').querySelector('[data-sdm-revision-deadline]');
      if(wrapper){const show=e.target.value==='revision';wrapper.hidden=!show;const input=wrapper.querySelector('input[name="deadline"]');if(input)input.disabled=!show;}
      return;
    }
if(e.target.name==='education'&&e.target.closest('#profile-form')){const y=window.scrollY;captureProfile();render();window.scrollTo(0,y);return;}if(e.target.name==='jad'){if(e.target.closest('[data-form="register"]')){captureRegistration();return;}if(e.target.closest('#profile-form'))captureProfile();else captureProfessional(document.getElementById('application-form'));const y=window.scrollY;render();window.scrollTo(0,y);return;}if(e.target.matches('[data-jad-file]')){if(e.target.dataset.program==='register')captureRegistration();if(e.target.dataset.program==='profile')captureProfile();jadDocuments.choose(jadTarget(e.target),e.target.files[0],e.target).catch(()=>toast('Berkas JAD belum dapat dibaca. Silakan pilih ulang.'));return;}if(e.target.matches('[data-k-program]')){if(hasStaffAccess())kaprodi.changeProgram(e.target.value);return;}if(e.target.matches('[data-recruitment-preview]')){navigate(e.target.value);return;}if(e.target.matches('[data-recruitment-file]')){handleRecruitmentFile(e.target.files[0],e.target);return;}if(e.target.matches('[data-job-filter]')){state.jobs[e.target.dataset.jobFilter]=e.target.value;state.jobs.page=1;filterJobs();}if(e.target.matches('[data-screen-select]')&&e.target.value)navigate(e.target.value);if(e.target.id==='document-input')acceptDoc(e.target.files[0],Number(e.target.dataset.doc||0)).catch(()=>toast('Berkas belum dapat dibaca. Silakan pilih ulang.'));if(e.target.id==='photo-file'){const f=e.target.files[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)){toast('Pilih foto JPG, PNG, atau WebP.');return;}if(f.size>5*1024*1024){toast('Ukuran foto maksimal 5 MB.');return;}if(photoObjectUrl&&photoObjectUrl!==state.photo)URL.revokeObjectURL(photoObjectUrl);photoObjectUrl=URL.createObjectURL(f);state.photoPending=photoObjectUrl;state.photoScale=1;state.photoX=0;state.photoY=0;document.getElementById('crop-circle').innerHTML=`<img src="${photoObjectUrl}" alt="Pratinjau foto pilihan">`;document.getElementById('photo-zoom').value=1;updatePhoto();}});
  document.addEventListener('dragover',e=>{const zone=e.target.closest('.drop-zone');if(zone){e.preventDefault();zone.classList.add('dragover');}});
  document.addEventListener('dragleave',e=>e.target.closest('.drop-zone')?.classList.remove('dragover'));
  document.addEventListener('drop',e=>{if(e.target.closest('.drop-zone')){e.preventDefault();acceptDoc(e.dataTransfer.files[0],0).catch(()=>toast('Berkas belum dapat dibaca. Silakan pilih ulang.'));}});
  document.addEventListener('pointerdown',e=>{const stage=e.target.closest('#crop-stage');if(stage&&state.photoPending){drag={startX:e.clientX,startY:e.clientY,x:state.photoX,y:state.photoY};stage.setPointerCapture(e.pointerId);}});
  document.addEventListener('pointermove',e=>{if(drag){const limit=115*(state.photoScale-1);state.photoX=Math.max(-limit,Math.min(limit,drag.x+e.clientX-drag.startX));state.photoY=Math.max(-limit,Math.min(limit,drag.y+e.clientY-drag.startY));updatePhoto();}});
  document.addEventListener('pointerup',()=>{drag=null;});
  document.querySelector('.skip-link')?.addEventListener('click', event => {
    const main = document.getElementById('main');
    if (!main) return;
    event.preventDefault();
    main.setAttribute('tabindex', '-1');
    main.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const trigger = document.querySelector('[data-action="toggle-menu"][aria-expanded="true"]');
    closeMenu();
    trigger?.focus();
    closeAccountMenu(true);
  });
  modal.addEventListener('cancel',()=>{if(photoBackup)Object.assign(state,photoBackup);photoBackup=null;if(route==='photo-edit')navigate('profile');});
  const jadDocuments=window.createJadDocuments({esc,icon,action,draft:p=>p.id==='profile'?(state.profileDraft||state.profile):p.id==='register'?state.registrationDraft:draft(p),application:p=>state.applications[p.id],hasApplicantAccess,canRegister:p=>p.id==='register'&&route==='register',jafungFields,approved,stageOf,historyEvent,render:renderJad,toast,refreshIcons});
  ensureWorkflow(state.applications['rpla-web'],byId['rpla-web'].programId);
  const kaprodi=window.createKaprodiPortal({data:D,icon,esc,institutionLogos,ensureWorkflow,approved,approvalStatus,approvals:APPROVALS,historyEvent,syncWorkflowStage,accountEmail:()=>hasKaprodiAccess()||hasSDMAccess()?state.auth.email:'',hasSDMAccess,hasKaprodiAccess,selectionSteps:SELECTION_STEPS,applicantStage:stageOf,applicantStageLabel:a=>stageInfo(a)[0],formatTime:activityTime,ledger:approvalLedger,history:activityHistory,overview:approvalOverview,timeline:selectionTimeline,openings,onPublishedVacancy,sharedCandidates,publishOpening:raw=>{if(byId[raw.id])return byId[raw.id];const normalized={...raw,minimumEducation:requiredEducation(raw)};const job={...programById[raw.programId],...normalized};D.openings.push(normalized);openings.push(job);byId[job.id]=job;D.screens.push({id:'lowongan-'+job.id,name:'Detail lowongan / '+job.title});return job;},sharedApplication:()=>record(byId['rpla-web']),go:navigate,render,toast,refreshIcons});
  window.addEventListener('hashchange',render);
  render();
})();
