/* Connected, session-only recruitment preview for Kaprodi and SDM FIT. */
(() => {
  'use strict';
  window.createKaprodiManagement = api => {
    const educationPolicy=window.FIT_EDUCATION;
    const teachingSchedule=window.FIT_TEACHING_SCHEDULE;
    const {icon,esc,view,shell,panel,heading,button,badge,avatar,all,find,jobOf,shortJob,approved,historyEvent,syncWorkflowStage,rubric} = api;
    const requestStates={draft:['Draf lowongan','slate'],published:['Dipublikasikan Kaprodi','green']};
    const reviewStates={pending:['Belum ditinjau','slate'],approved:['Administrasi sesuai','green'],revision:['Perlu perbaikan','amber'],rejected:['Tidak memenuhi syarat','red']};
    const checks=[['cv','CV & pengalaman'],['ijazah','Ijazah terakhir'],['transkrip','Transkrip nilai'],['qualification','Kesesuaian pendidikan & bidang']];
    const renewedDemoDeadline = '2026-12-31';
    const requestList=[
      {id:'REQ-2026-001',programId:'rpla',title:'Cloud Computing & DevOps',quota:2,semester:'Genap 2026/2027',deadline:renewedDemoDeadline,teachingSchedule:[{day:'Senin',start:'09:00',end:'10:40',available:true},{day:'Kamis',start:'13:00',end:'14:40',available:false}],location:'Kampus FIT · Bandung',expertise:'Cloud computing, DevOps, Infrastruktur aplikasi',description:'Mengajar praktik cloud computing, otomatisasi deployment, dan pengelolaan infrastruktur aplikasi.',requirements:'Minimal S2 pada bidang Informatika atau bidang relevan, dengan pengalaman cloud computing dan DevOps.',status:'published',createdAt:'2026-10-13T03:00:00Z',submittedAt:'2026-10-13T03:10:00Z',generatedBy:'Kaprodi',publishedAt:'2026-10-13',history:[{title:'Lowongan disiapkan Kaprodi',actor:'Kaprodi',at:'2026-10-13T03:10:00Z',note:'Kebutuhan dua dosen untuk Program Studi.'},{title:'Lowongan digenerate dan dipublikasikan Kaprodi',actor:'Kaprodi',at:'2026-10-13T04:00:00Z',note:'Lowongan langsung tersedia di portal pelamar setelah dipublikasikan Kaprodi.'}]},
      {id:'REQ-2026-002',programId:'rpla',title:'Pengujian & Kualitas Perangkat Lunak',quota:1,semester:'Genap 2026/2027',deadline:renewedDemoDeadline,previousDemoDeadline:'2026-11-30',location:'Kampus FIT · Bandung',expertise:'Software testing, Quality assurance, Otomatisasi pengujian',description:'Mendampingi praktik pengujian perangkat lunak dan penyusunan strategi penjaminan kualitas aplikasi.',requirements:'Minimal S2 pada bidang relevan dan berpengalaman melakukan pengujian perangkat lunak.',status:'draft',createdAt:'2026-10-12T03:00:00Z',history:[{title:'Draf kebutuhan dibuat',actor:'Kaprodi',at:'2026-10-12T03:00:00Z',note:'Draf dapat diterbitkan oleh Kaprodi agar tampil kepada pelamar.'}]},
      {id:'REQ-2026-003',programId:'rpla',title:'Keamanan Aplikasi Web',quota:1,semester:'Genap 2026/2027',deadline:renewedDemoDeadline,previousDemoDeadline:'2026-11-30',location:'Kampus FIT · Bandung',expertise:'Keamanan aplikasi, Secure coding, Pengujian keamanan',description:'Mengajar praktik pengembangan aplikasi web yang aman dan pengujian keamanan perangkat lunak.',requirements:'Minimal S2 pada bidang Informatika atau bidang relevan dan pengalaman keamanan aplikasi.',status:'draft',createdAt:'2026-11-10T03:00:00Z',submittedAt:'2026-11-11T03:00:00Z',history:[{title:'Lowongan disiapkan Kaprodi',actor:'Kaprodi',at:'2026-11-11T03:00:00Z',note:'Draf lowongan disiapkan untuk dipublikasikan langsung oleh Kaprodi.'}]}
    ];
    const catalog=window.FIT_VACANCY_POLICY?.createCatalog?.(api.data.programs);
    let sequence=4;
    const currentRequests=()=>requestList.filter(r=>view.route.startsWith('sdm/')?r.status==='published'&&(view.sdmProgram==='all'||r.programId===view.sdmProgram):r.programId===api.prodi().id);
    const requestById=id=>currentRequests().find(r=>r.id===id);
    const openingById=id=>api.jobs().find(j=>j.id===id);
    const openingRoute=(job,sdm)=>(sdm?'sdm':'kaprodi')+'/lowongan/'+encodeURIComponent(job.id);
    const canGenerateVacancy=()=>canKaprodiAct();
    const date=value=>new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value+'T12:00:00'));
    const today=()=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Jakarta'}).format(new Date());
    const link=(label,url,secondary=false)=>'<a class="k-btn'+(secondary?' secondary':'')+'" href="#/'+url+'">'+label+'</a>';
    const field=(label,name,value='',opts={})=>'<label class="k-field"><span>'+label+'</span>'+(opts.textarea?'<textarea name="'+name+'" rows="'+(opts.rows||4)+'" maxlength="'+(opts.max||2000)+'" '+(opts.required?'required':'')+'>'+esc(value)+'</textarea>':opts.options?'<select name="'+name+'" '+(opts.required?'required':'')+'>'+opts.options.map(([v,t])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input name="'+name+'" type="'+(opts.type||'text')+'" value="'+esc(value)+'" '+(opts.required?'required':'')+' '+(opts.extra||'')+'>')+(opts.hint?'<small>'+opts.hint+'</small>':'')+'</label>';
    const requestBadge=r=>badge(...requestStates[r.status]);
    const programOf=r=>api.data.programs.find(p=>p.id===r.programId)||api.prodi();
    const educationOptions=program=>educationPolicy.options.filter(value=>educationPolicy.eligible(value,program)).map(value=>[value,value]);
    function educationMinimum(values,program){
      const raw=String(values.minimumEducation||'').trim();
      const explicit=educationPolicy.options.find(value=>raw===value||raw===value.split(' —')[0]);
      if(raw&&!explicit)return {error:'Pilih pendidikan minimum S2 atau S3 yang tersedia.'};
      const requirements=String(values.requirements||'');
      const levels=[...requirements.matchAll(/\b(?:minimal|minimum|min\.?|lulusan|pendidikan(?:\s+terakhir)?)\s+(?:pendidikan\s+)?(?:lulusan\s+)?(S[23])\b/ig)].map(match=>match[1].toUpperCase());
      const mentioned=[...new Set((requirements.match(/\bS[23]\b/ig)||[]).map(level=>level.toUpperCase()))];
      const distinct=[...new Set(levels.length?levels:mentioned.length===1?mentioned:[])];
      if(distinct.length>1)return {error:'Tuliskan satu pendidikan minimum yang jelas pada persyaratan.'};
      const textual=distinct.length?educationPolicy.options.find(value=>value.startsWith(distinct[0])):null;
      if(explicit&&textual&&explicit!==textual)return {error:'Pendidikan minimum harus sama dengan pendidikan minimal yang tertulis pada persyaratan.'};
      const minimum=explicit||textual||educationPolicy.minimum(program);
      if(!educationPolicy.eligible(minimum,program))return {error:'Pendidikan minimum lowongan harus '+educationPolicy.minimum(program)+' atau lebih tinggi.'};
      return {minimum};
    }
    const programMark=(r,large=false)=>'<div class="k-program-identity">'+api.programIdentity(r.programId,large)+'<div><strong>'+esc(programOf(r).displayLabel)+'</strong><small>'+esc(programOf(r).officialName)+'</small></div></div>';
    const current=c=>!!api.currentFlow?.isCurrent(c);
    const needsAssessment = c => current(c) && ['assessment','held'].includes(api.currentFlow.phase(c)) && c.workflow.selectionOutcome !== 'referred';
    const reviewBadge=c=>{if(current(c))return badge(api.currentFlow.info(c).label,api.currentFlow.phases[api.currentFlow.phase(c)]?.[1]||'slate');const sent=c.workflow.routing?.qualification,review=c.workflow.kaprodiReview;if(sent?.status==='sent')return badge('Hasil dikirim ke SDM','amber');if(sent?.status==='received')return badge('Diterima SDM · '+reviewStates[sent.outcome][0],reviewStates[sent.outcome][1]);return review&&review.status!=='pending'?badge('Draf · '+reviewStates[review.status][0],'slate'):badge(...reviewStates.pending);};
    const canKaprodiAct=()=>api.canKaprodiAct?api.canKaprodiAct():view.route.startsWith('kaprodi')&&(api.hasKaprodiAccess?!!api.hasKaprodiAccess():true);
    const qualificationReceived=c=>api.qualificationReceived?api.qualificationReceived(c):approved(c.workflow,'qualification')&&c.workflow.routing?.qualification?.status==='received'&&c.workflow.routing.qualification.outcome==='approved';
    const activeCandidates=()=>all().filter(c=>current(c)?!['rejected','accepted'].includes(api.currentFlow.phase(c)):!approved(c.workflow,'recommendation')&&!['rejected','assigned','approved'].includes(api.phase(c)));
    const administrativePending=()=>activeCandidates().filter(c=>current(c)?['forwarding','administration','review'].includes(api.currentFlow.phase(c)):!c.workflow.routing?.qualification);
    const scorePending=()=>activeCandidates().filter(c=>current(c)?['schedule','interview','assessment','held'].includes(api.currentFlow.phase(c)):qualificationReceived(c)&&!c.workflow.kaprodiAssessment);
    function candidateAction(c){
      if(!current(c))return {label:'Lihat arsip',url:'kaprodi/detail/'+c.id,primary:false};
      const info=api.currentFlow.info(c),phase=info.phase,primary=info.owner==='Kaprodi';
      if(c.workflow.selectionOutcome==='referred')return {label:'Lihat rekomendasi',url:'kaprodi/penilaian/'+c.id,primary:false};
      if(phase==='forwarding')return {label:'Lihat administrasi SDM',url:'kaprodi/detail/'+c.id,primary:false};
      if(phase==='administration')return {label:'Pantau pemeriksaan SDM',url:'kaprodi/detail/'+c.id,primary:false};
      if(phase==='review')return {label:'Tinjau administrasi SDM',url:'kaprodi/administrasi/'+c.id,primary};
      if(phase==='accepted')return {label:window.FIT_APPLICANT_POLICY.projection(c.workflow,jobOf(c)?.programId).terminal?'Lihat hasil akhir':c.workflow.processVersion===3?'Pantau notifikasi SDM':'Pantau administrasi SDM',url:'kaprodi/detail/'+c.id,primary:false};
      const label=phase==='schedule'?'Jadwalkan microteaching':phase==='interview'?(primary?(c.workflow.scheduleRequest&&!c.workflow.scheduleRequest.status?'Tanggapi perubahan jadwal':'Kelola pelaksanaan'):'Lihat persiapan pelamar'):phase==='assessment'?'Nilai & kirim ke SDM':phase==='held'?'Tindak lanjuti cadangan':phase==='revision'?'Lihat perbaikan pelamar':phase==='rejected'?'Lihat hasil seleksi':'Lihat progres';
      return {label,url:('schedule'===phase||'interview'===phase?'kaprodi/jadwal/':'kaprodi/penilaian/')+c.id,primary};
    }

    const note=(title,body,tone='')=>'<div class="k-management-note '+tone+'">'+icon(tone==='success'?'circle-check':'info',20)+'<div><strong>'+title+'</strong><p>'+body+'</p></div></div>';
    function publishRequest(r){
      const opening=api.publishOpening({id:r.openingId||r.id.toLowerCase(),programId:r.programId,title:r.title,quota:r.quota,semester:r.semester,deadline:r.deadline,teachingSchedule:r.teachingSchedule,minimumEducation:r.minimumEducation||educationMinimum(r,programOf(r)).minimum,location:r.location,description:r.description,requirements:r.requirements,expertiseChips:r.expertise.split(',').map(s=>s.trim()).filter(Boolean),publishedAt:r.publishedAt,generatedBy:'Kaprodi',published:true,status:'open',salaryMin:0,salaryMax:0,applicants:0,code:'FIT-LB-'+r.id,isDemo:true});
      r.openingId=opening.id;
    }
    function restorePublication(request){
      const existing=requestList.find(item=>item.id===request.id);
      if(existing?.status==='published')return;
      // A published copy of a sample draft can still carry its original closing date in this browser.
      const renewDemo = existing && existing.previousDemoDeadline === request.deadline &&
        existing.title === request.title && existing.programId === request.programId;
      const record=existing?Object.assign(existing,request):request;
      if (renewDemo) record.deadline = renewedDemoDeadline;
      if(!existing)requestList.push(record);
      publishRequest(record);
    }
    requestList.filter(r=>r.status==='published').forEach(publishRequest);
    if(catalog){
      catalog.all().forEach(restorePublication);
      catalog.subscribe(request=>{
        restorePublication(request);
        api.onPublishedVacancy?.(request.openingId);
      });
    }

    // The queue shows work owned by this Kaprodi. Its links use the same
    // destinations and grading labels as the full selection pages.
    function taskDisplay(c) {
      const a = c.workflow;
      if (a.scheduleRequest && !a.scheduleRequest.status)
        return ['amber', 'calendar-clock', 'Usulan jadwal baru', 'Tanggapi'];
      switch (api.currentFlow.phase(c)) {
        case 'schedule': return ['purple', 'calendar-days', 'Belum dijadwalkan', 'Jadwalkan'];
        case 'review': return ['blue', 'file-search', 'Tinjau administrasi SDM', 'Tinjau'];
        case 'assessment': return api.candidateScore(c) === '—'
          ? ['amber', 'clock', 'Menunggu penilaian', 'Beri nilai']
          : ['green', 'circle-check', 'Siap dikirim ke SDM', 'Tinjau & kirim'];
        case 'held': return ['amber', 'clock', 'Pelamar cadangan', 'Tindak lanjuti'];
        default: return ['blue', 'calendar-check', 'Pelaksanaan microteaching', 'Kelola sesi'];
      }
    }

    function taskItem({c, url}) {
      const [tone, symbol, status, action] = taskDisplay(c);
      return `<li class="kp-home-task">
        <a class="kp-home-person" href="#/kaprodi/detail/${esc(c.id)}">
          ${avatar(c)}<span><strong>${esc(c.name)}</strong><span>${esc(shortJob(c))}</span></span>
        </a>
        <span class="kp-home-state" data-tone="${tone}">${icon(symbol, 15)}${status}</span>
        <a class="kp-home-task-action" href="#/${esc(url)}" aria-label="${esc(action + ' · ' + c.name)}">${esc(action)}</a>
      </li>`;
    }

    function agendaItem(c) {
      const {schedule, scheduleRequest, microConfirmed} = c.workflow;
      const [tone, status] = scheduleRequest && !scheduleRequest.status
        ? ['purple', 'Usulan jadwal baru']
        : microConfirmed ? ['green', 'Kehadiran dikonfirmasi'] : ['amber', 'Menunggu konfirmasi'];
      const hours = schedule.time + (schedule.endTime ? '–' + schedule.endTime : '') + ' WIB';
      return `<li><a class="kp-home-appointment" href="#/kaprodi/jadwal/${esc(c.id)}">
        <div class="kp-home-session-head">
          <time class="kp-home-time" datetime="${esc(schedule.date + 'T' + schedule.time + '+07:00')}">${icon('clock', 16)}${esc(hours)}</time>
          <span class="kp-home-state" data-tone="${tone}">${status}</span>
        </div>
        <div class="kp-home-session-person"><strong>${esc(c.name)}</strong><span>${esc(shortJob(c))}</span></div>
        ${schedule.location ? `<span class="kp-home-location">${icon('map-pin', 16)}${esc(schedule.location)}</span>` : ''}
      </a></li>`;
    }

    function agendaByDay(upcoming) {
      const days = new Map();
      for (const c of upcoming) {
        const day = c.workflow.schedule.date;
        if (!days.has(day)) days.set(day, []);
        days.get(day).push(c);
      }
      return Array.from(days, ([day, sessions]) => {
        const d = new Date(day + 'T12:00:00+07:00');
        const format = options => d.toLocaleDateString('id-ID', {timeZone: 'Asia/Jakarta', ...options});
        const fullDate = format({weekday:'long', day:'numeric', month:'long', year:'numeric'});
        return `<section class="kp-home-day" aria-label="${esc(fullDate)}">
          <h4><time datetime="${esc(day)}" aria-label="${esc(fullDate)}">
            <span class="kp-home-date">${esc(day.slice(8))}</span>
            <span>${esc(format({weekday:'long'}))}<span>${esc(format({month:'long', year:'numeric'}))}</span></span>
          </time></h4>
          <ul class="kp-home-agenda-list">${sessions.map(agendaItem).join('')}</ul>
        </section>`;
      }).join('');
    }

    function dashboard(){
      const candidates=all(),program=api.prodi();
      const activeOpenings=api.jobs().filter(job=>window.FIT_VACANCY_POLICY.status(job).open);
      const phaseOf=c=>current(c)?api.currentFlow.phase(c):api.phase(c);
      const waitingSchedule=candidates.filter(c=>current(c)&&phaseOf(c)==='schedule');
      const pendingResults=candidates.filter(needsAssessment);
      const actionRank=c=>c.workflow.scheduleRequest&&!c.workflow.scheduleRequest.status?0:({schedule:1,review:2,assessment:3,held:4,interview:5}[phaseOf(c)]||6);
      const actions=candidates.filter(c=>current(c)&&api.currentFlow.info(c).owner==='Kaprodi')
        .sort((a,b)=>actionRank(a)-actionRank(b)||a.name.localeCompare(b.name,'id'))
        .map(c=>({c,...candidateAction(c)}));
      const scheduled=candidates.filter(c=>current(c)&&phaseOf(c)==='interview'&&c.workflow.schedule?.date>=today())
        .sort((a,b)=>(a.workflow.schedule.date+'T'+a.workflow.schedule.time).localeCompare(b.workflow.schedule.date+'T'+b.workflow.schedule.time));
      const currentDate=new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(new Date());
      const shortProgram=program.shortLabel || program.displayLabel;
      const slides=[
        {tag:'TINDAK LANJUT',title:actions.length?actions.length+' pelamar menunggu tindak lanjut Anda':'Semua tindak lanjut sudah selesai',copy:actions.length?'Lanjutkan seleksi, penjadwalan, atau penilaian pelamar Program Studi.':'Pantau perkembangan rekrutmen dan data pelamar Program Studi di sini.',label:'Lihat pelamar',url:'kaprodi/pelamar',symbol:'info'},
        {tag:'LOWONGAN DOSEN',title:'Buka lowongan dosen Program Studi',copy:'Tentukan mata kuliah, kuota, dan persyaratan, lalu terbitkan lowongan di Portal Pelamar.',label:'Buka lowongan',url:'kaprodi/lowongan/baru',symbol:'briefcase-business'},
        {tag:'MICROTEACHING',title:scheduled.length?scheduled.length+' agenda microteaching terdekat':waitingSchedule.length?waitingSchedule.length+' pelamar siap dijadwalkan':'Kelola agenda microteaching Anda',copy:scheduled.length?'Periksa waktu, tempat, dan konfirmasi kehadiran sebelum sesi dimulai.':'Atur jadwal untuk pelamar yang sudah lolos tinjauan administrasi.',label:'Lihat jadwal',url:'kaprodi/jadwal',symbol:'calendar-days'}
      ];
      const slideIndex=Number.isInteger(view.homeAnnouncement)&&view.homeAnnouncement>=0&&view.homeAnnouncement<slides.length?view.homeAnnouncement:0;
      const slide=slides[slideIndex];
      const shortcuts=[
        {label:'Lowongan <br>dosen LB',copy:'Buka dan publikasikan lowongan',count:activeOpenings.length+' lowongan aktif',symbol:'briefcase-business',url:'kaprodi/lowongan',tone:'purple'},
        {label:'Administrasi <br>pelamar',copy:'Tinjau hasil pemeriksaan SDM',count:candidates.filter(c=>current(c)&&phaseOf(c)==='review').length+' perlu ditinjau',symbol:'files',url:'kaprodi/administrasi',tone:'blue'},
        {label:'Jadwal <br>microteaching',copy:'Atur dan pantau agenda seleksi',count:waitingSchedule.length+' perlu jadwal',symbol:'calendar-days',url:'kaprodi/jadwal',tone:'green'},
        {label:'Hasil seleksi <br>ke SDM',copy:'Kirim penilaian microteaching',count:pendingResults.length+' menunggu hasil',symbol:'clipboard-check',url:'kaprodi/penilaian',tone:'amber'}
      ];
      const services=[
        {title:'Buka lowongan dosen luar biasa',copy:'Lengkapi mata kuliah, kuota, pendidikan, dan persyaratan lowongan.',category:'PEMBUKAAN LOWONGAN',symbol:'graduation-cap',url:'kaprodi/lowongan/baru',tone:'amber'},
        {title:'Kelola publikasi lowongan',copy:'Periksa kode, status, dan halaman lowongan yang sudah terbit.',category:'PUBLIKASI LANGSUNG',symbol:'briefcase-business',url:'kaprodi/lowongan',tone:'blue'},
        {title:'Tinjau administrasi pelamar dari SDM',copy:'Periksa kembali berkas dan hasil administrasi yang sudah disetujui SDM.',category:'TINJAUAN KAPRODI',symbol:'files',url:'kaprodi/administrasi',tone:'green'},
        {title:'Laksanakan microteaching',copy:'Atur jadwal dan catat pelaksanaan setelah tinjauan administrasi selesai.',category:'MICROTEACHING',symbol:'calendar-days',url:'kaprodi/jadwal',tone:'purple'},
        {title:'Kirim hasil penilaian microteaching ke SDM',copy:'Lengkapi rubrik dan hasil penilaian, lalu kirim untuk tindak lanjut SDM.',category:'PENGIRIMAN HASIL',symbol:'send',url:'kaprodi/penilaian',tone:'slate'}
      ];
      const tasks = actions.slice(0, 5);
      const upcoming = scheduled.slice(0, 2);
      const panelHead = (symbol, title, shown, total, linkText, url) => `
        <header class="kp-home-panel-head">
          <h3>${icon(symbol, 22)}${title}<span class="kp-home-count">${shown < total ? shown + ' dari ' : ''}${total}</span></h3>
          <a class="kp-home-more" href="#/kaprodi/${url}">${linkText}</a>
        </header>`;
      const empty=(symbol,title,copy)=>'<div class="kp-home-empty"><span>'+icon(symbol,25)+'</span><strong>'+title+'</strong><p>'+copy+'</p></div>';
      return shell(`<div class="kp-dashboard kp-home">
        <section class="kp-home-welcome" aria-labelledby="kp-home-title">
          <div class="kp-home-welcome-copy"><span class="kp-home-welcome-eyebrow">Selamat datang kembali,</span>
            <h1 id="kp-home-title" tabindex="-1">Kaprodi ${esc(shortProgram)}</h1>
            <p>${esc(program.officialName||program.displayLabel)} · Fakultas Ilmu Terapan</p>
            <div class="kp-home-welcome-stats"><a href="#/kaprodi/pelamar">${icon('users-round',17)}<span><strong>${candidates.length}</strong> Pelamar Program Studi</span></a><a href="#/kaprodi/lowongan">${icon('briefcase-business',17)}<span><strong>${activeOpenings.length}</strong> Lowongan Aktif</span></a></div>
          </div><span class="kp-home-welcome-art" aria-hidden="true">${icon('graduation-cap',190)}</span>
          <span class="kp-home-demo">Data simulasi</span>
        </section>
        <section class="kp-home-announcements" aria-label="Informasi rekrutmen" aria-roledescription="karusel">
          <div class="kp-home-announcement" aria-live="polite" aria-atomic="true"><span class="kp-home-announcement-icon" aria-hidden="true">${icon(slide.symbol,23)}</span><div class="kp-home-announcement-copy"><span>${slide.tag}</span><h2>${slide.title}</h2><p>${slide.copy}</p></div><a class="kp-home-announcement-link" href="#/${slide.url}">${slide.label}</a><span class="kp-home-announcement-art" aria-hidden="true">${icon(slide.symbol,112)}</span></div>
          <div class="kp-home-carousel" role="group" aria-label="Pilih pengumuman">${slides.map((item,i)=>'<button type="button" data-k-action="home-announcement" data-slide="'+i+'" aria-label="Tampilkan '+esc(item.tag.toLowerCase())+', '+(i+1)+' dari '+slides.length+'" aria-pressed="'+(i===slideIndex)+'"><span></span></button>').join('')}</div>
        </section>
        <section aria-labelledby="kp-home-dashboard"><header class="kp-home-section-head"><h2 id="kp-home-dashboard">DASHBOARD</h2><span>${icon('calendar-days',14)}${esc(currentDate)}</span></header>
          <div class="kp-home-shortcuts">${shortcuts.map(item=>'<a class="kp-home-shortcut" href="#/'+item.url+'" data-tone="'+item.tone+'"><span class="kp-home-shortcut-icon" aria-hidden="true">'+icon(item.symbol,24)+'</span><h3>'+item.label+'</h3><p>'+item.copy+'</p><span class="kp-home-shortcut-meta">'+item.count+'</span></a>').join('')}</div>
        </section>
        <section class="kp-home-services" aria-labelledby="kp-home-services-title"><header class="kp-home-section-head"><h2 id="kp-home-services-title">LAYANAN KAPRODI</h2><span>${services.length} layanan tersedia</span></header><ul class="kp-home-service-list">${services.map(item=>'<li><a href="#/'+item.url+'" data-tone="'+item.tone+'"><span class="kp-home-service-icon" aria-hidden="true">'+icon(item.symbol,21)+'</span><div><h3>'+item.title+'</h3><span class="kp-home-service-category">'+item.category+'</span><p>'+item.copy+'</p></div>'+icon('chevron-right',18)+'</a></li>').join('')}</ul></section>
        <section class="kp-home-followup" aria-labelledby="kp-home-activity-title">
          <header class="kp-home-section-head"><h2 id="kp-home-activity-title">AKTIVITAS REKRUTMEN</h2><span>${esc(shortProgram)}</span></header>
          <div class="kp-home-bottom-grid">
            <section class="kp-home-panel" data-tone="blue" aria-label="Tindak lanjut Kaprodi">
              ${panelHead('list-checks', 'Perlu ditindaklanjuti', tasks.length, actions.length, 'Semua pelamar', 'pelamar')}
              ${tasks.length ? `<ul class="kp-home-task-list">${tasks.map(taskItem).join('')}</ul>`
                : empty('circle-check','Tidak ada tindakan saat ini','Seluruh tindak lanjut Program Studi sudah ditangani.')}
            </section>
            <section class="kp-home-panel" data-tone="purple" aria-label="Agenda microteaching">
              ${panelHead('calendar-days', 'Agenda microteaching', upcoming.length, scheduled.length, 'Lihat jadwal', 'jadwal')}
              ${upcoming.length ? agendaByDay(upcoming)
                : empty('calendar-days','Belum ada agenda terdekat','Jadwal microteaching berikutnya akan tampil di sini.')}
            </section>
          </div>
        </section>
      </div>`);
    }

    function jobTile(j){
      const vacancy=window.FIT_VACANCY_POLICY.status(j);
      return '<article class="k-opening-card"><div><span class="k-job-symbol">'+icon('book-open',20)+'</span>'+badge(vacancy.label,vacancy.open?'green':'slate')+'</div><h3><a href="#/'+openingRoute(j,false)+'">'+esc(j.title)+'</a></h3><p>'+esc(j.expertiseChips.join(' · '))+'</p><dl><div><dt>Kuota</dt><dd>'+j.quota+' dosen</dd></div><div><dt>Batas lamaran</dt><dd>'+date(j.deadline)+'</dd></div></dl>'+teachingSchedule.render(j,{compact:true})+'<a href="#/lowongan-'+j.id+'">Lihat di portal pelamar '+icon('arrow-up-right',15)+'</a></article>';
    }
    function requestTable(list){
      if(!list.length)return '<div class="k-empty">'+icon('inbox',32)+'<h3>Belum ada lowongan yang sesuai</h3><p>Buka lowongan dosen untuk Program Studi Anda.</p></div>';
      return '<div class="k-table-wrap"><table class="k-table k-request-status-table"><thead><tr><th>Program Studi</th><th>Lowongan dosen</th><th>Kuota</th><th>Status</th><th>Diperbarui</th><th>Tindakan</th></tr></thead><tbody>'+list.slice().sort((a,b)=>(b.updatedAt||b.createdAt).localeCompare(a.updatedAt||a.createdAt)).map(r=>'<tr><td>'+programMark(r)+'</td><td><strong>'+esc(r.title)+'</strong><small class="k-subtext">'+esc(r.id)+' · '+esc(r.semester)+'</small></td><td>'+r.quota+' dosen</td><td>'+requestBadge(r)+'</td><td><small>'+esc(api.formatTime(r.updatedAt||r.createdAt))+'</small></td><td><a class="k-row-action" href="#/kaprodi/lowongan/'+r.id+'">Detail'+icon('arrow-up-right',14)+'</a></td></tr>').join('')+'</tbody></table></div>';
    }
    function openingsPage(){
      return shell('<div class="k-heading-actions">'+heading('Lowongan dosen LB','Simpan lowongan sebagai draf atau terbitkan langsung ke Portal Pelamar.')+link(icon('plus',17)+'Buka lowongan','kaprodi/lowongan/baru')+'</div>'+
        panel('Lowongan Program Studi','Kelola draf dan lowongan yang dipublikasikan untuk '+esc(api.prodi().displayLabel)+'.',requestTable(currentRequests()))+
        '<div class="k-section-title"><h2>Lowongan yang sudah dipublikasikan</h2><span>'+api.jobs().length+' lowongan</span></div><div class="k-opening-grid">'+api.jobs().map(jobTile).join('')+'</div>');
    }
    function requestForm(id){
      const r=id?requestById(id):null;
      if(id&&(!r||r.status!=='draft'))return shell(note('Lowongan tidak dapat diedit','Pilih draf lowongan dari Program Studi yang sedang aktif.'));
      const v=r||{title:'',quota:1,semester:'Genap 2026/2027',deadline:new Date(Date.now()+14*86400000).toISOString().slice(0,10),location:'Kampus FIT · Bandung',description:'',requirements:'Minimal '+educationPolicy.minimum(api.prodi())+' pada bidang yang relevan dengan kebutuhan Program Studi.',expertise:''};
      return shell('<a class="k-back-link" href="#/kaprodi/lowongan">'+icon('arrow-left',16)+'Kembali ke lowongan</a>'+heading(r?'Edit draf lowongan':'Buka lowongan dosen LB','Lengkapi rincian lowongan. Saat Anda memilih Generate &amp; buka lowongan, halaman yang dilihat pelamar langsung terbuka.')+
        '<div class="k-form-layout"><form class="k-panel k-request-form" data-k-form="request" data-id="'+(r?r.id:'')+'"><div class="k-form-section"><h2>Informasi kebutuhan</h2><p>Isi nama mata kuliah yang akan diajarkan.</p><div class="k-field-grid">'+
        '<div class="k-field-wide">'+field('Program Studi','program',api.prodi().officialName,{extra:'readonly'})+'</div>'+
        '<div class="k-field-wide">'+field('Mata kuliah','title',v.title,{required:true,extra:'minlength="8" maxlength="120" placeholder="Contoh: Algoritma Pemrograman"'})+'</div>'+
        field('Jumlah dosen','quota',v.quota,{type:'number',required:true,extra:'min="1" max="20" step="1"'})+
        field('Semester / tahun akademik','semester',v.semester,{required:true,extra:'maxlength="60"'})+
        field('Batas lamaran','deadline',v.deadline,{type:'date',required:true,extra:'min="'+today()+'"'})+
        field('Pendidikan minimum','minimumEducation',v.minimumEducation||educationMinimum(v,api.prodi()).minimum||educationPolicy.minimum(api.prodi()),{required:true,options:educationOptions(api.prodi())})+
        '<div class="k-field-wide">'+field('Lokasi mengajar','location',v.location,{required:true,extra:'maxlength="120"'})+'</div></div></div>'+
        '<div class="k-form-section"><h2>Deskripsi & persyaratan</h2><div class="k-form-stack">'+field('Tanggung jawab mengajar','description',v.description,{textarea:true,required:true,max:2000})+
        field('Kualifikasi & persyaratan','requirements',v.requirements,{textarea:true,required:true,max:1500,hint:'Pendidikan minimal '+educationPolicy.minimum(api.prodi())+'. Tambahkan pengalaman atau sertifikasi yang relevan.'})+
        field('Keahlian yang dibutuhkan','expertise',v.expertise,{required:true,extra:'maxlength="360" placeholder="Cloud computing, DevOps, Infrastruktur aplikasi"',hint:'Pisahkan dengan koma. Maksimal 6 keahlian.'})+'</div></div>'+
        '<div class="k-form-submit"><p class="k-form-error" data-k-error role="alert"></p><div>'+link('Batal','kaprodi/lowongan',true)+'<button type="submit" class="k-btn secondary" data-mode="draft" formnovalidate>'+icon('save',16)+'Simpan draf</button><button type="submit" class="k-btn" data-mode="published">'+icon('send',16)+'Generate & buka lowongan</button></div></div></form>'+
        '<aside class="k-stack">'+panel('Publikasi oleh Kaprodi','', '<div class="k-panel-body"><span class="k-prodi-pill">'+icon('graduation-cap',17)+esc(api.prodi().shortLabel||api.prodi().displayLabel)+'</span><p class="k-form-aside-copy">Kode lowongan dibuat otomatis. Pelamar langsung dapat menemukan lowongan ini di daftar lowongan dan membuka pendaftaran.</p>'+note('Langsung tampil di portal pelamar','Simpan sebagai draf jika rincian masih perlu dilengkapi.')+'</div>')+'</aside></div>');
    }
    function validateVacancyDetails(values,mode,program){
      if(String(values.title||'').trim().length<(mode==='draft'?4:8)||String(values.title).length>120)return 'Judul lowongan harus 8–120 karakter (draf minimal 4).';
      const quota=Number(values.quota);
      if(!Number.isInteger(quota)||quota<1||quota>20)return 'Jumlah dosen harus 1–20 orang.';
      const education=educationMinimum(values,program);
      if(education.error)return education.error;
      if(mode==='draft')return null;
      const deadline=String(values.deadline||'');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(deadline)||!Number.isFinite(Date.parse(deadline+'T12:00:00'))||new Date(deadline+'T12:00:00Z').toISOString().slice(0,10)!==deadline||deadline<today())return 'Batas lamaran harus tanggal valid mulai hari ini.';
      for(const [name,min,max,label] of [['description',20,2000,'Deskripsi'],['requirements',20,1500,'Persyaratan'],['semester',4,60,'Semester'],['location',5,120,'Lokasi']])if(String(values[name]||'').trim().length<min||String(values[name]).length>max)return label+' harus '+min+'–'+max+' karakter.';
      if(!(String(values.requirements).match(/\bS[23]\b/ig)||[]).some(value=>educationPolicy.eligible(value,program)))return 'Persyaratan harus mencantumkan pendidikan minimal '+educationPolicy.minimum(program)+'.';
      const skills=String(values.expertise||'').split(',').map(s=>s.trim()).filter(Boolean);
      if(!skills.length||skills.length>6||skills.some(s=>s.length>60))return 'Isi 1–6 keahlian, masing-masing maksimal 60 karakter.';
      return null;
    }
    function validateRequest(values,mode,id){
      if(!canKaprodiAct())return 'Lowongan dibuka melalui akun Portal Kaprodi.';
      const current=id?requestById(id):null;
      if(id&&(!current||current.status!=='draft'))return 'Status kebutuhan sudah berubah atau bukan milik Prodi ini.';
      if(!['draft','published'].includes(mode))return 'Pilih Simpan draf atau Generate & buka lowongan melalui Portal Kaprodi.';
      return validateVacancyDetails(values,mode,api.prodi());
    }
    function saveRequest(values,mode,id){
      const error=validateRequest(values,mode,id);
      if(error)return {ok:false,error};
      const at=new Date().toISOString(),existing=id?requestById(id):null;
      const r=existing?{...existing,history:[...existing.history]}:{id:catalog?.newId()||'REQ-2026-'+String(sequence++).padStart(3,'0'),programId:api.prodi().id,createdAt:at,history:[]};
      for(const key of ['title','semester','deadline','location','description','requirements','expertise'])r[key]=String(values[key]||'').trim();
      r.minimumEducation=educationMinimum(values,api.prodi()).minimum;
      r.quota=Number(values.quota);r.status=mode;r.updatedAt=at;
      r.history.push({title:mode==='draft'?'Draf lowongan disimpan':'Lowongan digenerate dan dipublikasikan Kaprodi',actor:'Kaprodi',at,note:mode==='draft'?'Draf belum tampil kepada pelamar.':'Kode lowongan dibuat otomatis. Lowongan langsung tersedia di portal pelamar.'});
      let persistent;
      if(mode==='published'){
        r.publishedAt=today();r.generatedAt=at;r.generatedBy='Kaprodi';
        if(catalog){
          const saved=catalog.save(r);
          if(!saved.request)return {ok:false,error:'Rincian lowongan belum valid. Periksa kembali sebelum menerbitkannya.'};
          Object.assign(r,saved.request,{history:r.history});
          persistent=saved.persistent;
        }
        publishRequest(r);
      }
      if(existing)Object.assign(existing,r);
      else requestList.push(r);
      return {ok:true,request:existing||r,persistent};
    }
    function requestDetail(id){
      const r=requestById(id);
      if(!r)return shell(note('Lowongan tidak ditemukan','Pilih lowongan dari Program Studi yang sedang aktif.'));
      const published=r.status==='published';
      const action=published?link('Lihat di portal pelamar '+icon('arrow-up-right',15),'lowongan-'+r.openingId,true):link(icon('pencil',16)+'Edit & publikasikan','kaprodi/lowongan/edit/'+r.id);
      return shell('<a class="k-back-link" href="#/kaprodi/lowongan">'+icon('arrow-left',16)+'Kembali ke daftar lowongan</a><section class="k-request-program-banner">'+programMark(r,true)+'</section><div class="k-heading-actions">'+heading(esc(r.title),r.id+' · '+esc(programOf(r).officialName))+requestBadge(r)+'</div>'+
        '<div class="k-form-layout"><div class="k-stack">'+panel('Informasi lowongan','', '<div class="k-panel-body"><dl class="k-profile-grid">'+[['Kode lowongan',published?'FIT-LB-'+r.id:'Dibuat saat publikasi'],['Jumlah dosen',r.quota+' dosen'],['Pendidikan minimum',r.minimumEducation||educationMinimum(r,programOf(r)).minimum],['Semester',r.semester],['Batas lamaran',r.deadline?date(r.deadline):'Belum diisi'],['Lokasi',r.location]].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl><div class="k-read-section"><h3>Tanggung jawab mengajar</h3><p>'+esc(r.description||'Belum diisi')+'</p><h3>Kualifikasi & persyaratan</h3><p>'+esc(r.requirements||'Belum diisi')+'</p><div class="k-skills">'+r.expertise.split(',').filter(Boolean).map(v=>'<span>'+esc(v.trim())+'</span>').join('')+'</div></div></div>')+panel('Riwayat publikasi','Draf dan publikasi dikelola Kaprodi.','<ol class="k-request-history">'+r.history.slice().reverse().map(h=>'<li><span>'+icon('check',13)+'</span><div><strong>'+esc(h.title)+'</strong><p>'+esc(h.note)+'</p><small>'+esc(h.actor)+' · '+api.formatTime(h.at)+'</small></div></li>').join('')+'</ol>')+'</div><aside>'+panel('Status publikasi','', '<div class="k-panel-body">'+note(published?'Sudah tampil di portal pelamar':'Draf lowongan',published?'Lowongan telah digenerate dan dipublikasikan Kaprodi. Pelamar dapat melihatnya dan mendaftar selama lowongan dibuka.':'Lengkapi data, lalu generate dan buka lowongan langsung dari Portal Kaprodi.',published?'success':'')+action+'</div>')+'</aside></div>');
    }
    function generateRequest(id,values={}){
      if(!canGenerateVacancy())return {ok:false,error:'Lowongan hanya dapat digenerate dan dipublikasikan oleh Kaprodi.'};
      const r=requestById(id);
      if(!r||r.status!=='draft')return {ok:false,error:'Pilih draf lowongan milik Program Studi aktif yang belum dipublikasikan.'};
      const details={...r,...values};
      if(!Object.hasOwn(values,'minimumEducation')&&Object.hasOwn(values,'requirements'))delete details.minimumEducation;
      return saveRequest(details,'published',r.id);
    }
    function reviewRequest(id,outcome,noteText){
      return ['published','generate'].includes(outcome)?generateRequest(id,{note:noteText}):{ok:false,error:'Publikasi lowongan dilakukan oleh Kaprodi dari draf lowongan.'};
    }
    function administrationPage(sdm=false){
      const q=String(view.managementQuery||'').toLowerCase(),f=view.managementFilter||'all';
      const list=all().filter(c=>current(c)&&(window.FIT_APPLICANT_POLICY.administrationApproved?.(c.workflow)??approved(c.workflow,'documents')))
        .filter(c=>(!q||[c.name,shortJob(c)].join(' ').toLowerCase().includes(q))&&(f==='all'||(f==='pending'?api.currentFlow.phase(c)==='review':(window.FIT_APPLICANT_POLICY.kaprodiReviewed?.(c.workflow)??c.workflow.kaprodiReview?.status==='approved'))));
      const rows=list.map(c=>{
        const phase = api.currentFlow.phase(c);
        let action = 'Tinjau administrasi';
        if (!sdm && c.workflow.processVersion === 3) {
          if (['assessment', 'held'].includes(phase) && c.workflow.selectionOutcome !== 'referred') action = 'Beri penilaian';
          else if (c.workflow.microteachingResult?.status === 'received') action = 'Lihat hasil';
          else if (phase === 'interview') action = 'Pelaksanaan microteaching';
        }
        const reviewed = window.FIT_APPLICANT_POLICY.kaprodiReviewed?.(c.workflow) ?? c.workflow.kaprodiReview?.status === 'approved';
        return '<tr><td><span class="k-person">'+avatar(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+esc(c.education)+' · '+esc(c.major)+'</small></span></span></td><td>'+esc(shortJob(c))+'</td><td>'+badge('Sudah diperiksa SDM','green')+'</td><td>'+badge(reviewed?'Sudah ditinjau Kaprodi':'Menunggu tinjauan Kaprodi',reviewed?'green':'amber')+'</td><td>'+link(action,(sdm?'sdm/detail/':'kaprodi/administrasi/')+c.id,true)+'</td></tr>';
      }).join('');
      return shell(heading('Administrasi pelamar','Tinjau administrasi pelamar yang telah diperiksa dan disetujui SDM sebelum menjadwalkan microteaching.')+
        panel('Hasil pemeriksaan dari SDM','Hanya pelamar yang lolos administrasi SDM ditampilkan.','<form class="k-search-toolbar" data-k-form="management-search"><label>'+icon('search',18)+'<input type="search" name="query" value="'+esc(view.managementQuery||'')+'" placeholder="Cari nama atau bidang..." aria-label="Cari administrasi pelamar"></label><select name="status" aria-label="Status tinjauan">'+[['all','Semua status'],['pending','Belum ditinjau Kaprodi'],['approved','Sudah ditinjau Kaprodi']].map(([v,t])=>'<option value="'+v+'" '+(v===f?'selected':'')+'>'+t+'</option>').join('')+'</select><button type="submit" class="k-btn secondary">Cari</button></form><div class="k-table-wrap"><table class="k-table"><thead><tr><th>Pelamar</th><th>Lowongan</th><th>Administrasi SDM</th><th>Tinjauan Kaprodi</th><th>Tindakan</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+(list.length?'':'<div class="k-empty"><p>Belum ada pelamar yang sesuai. Administrasi harus disetujui SDM terlebih dahulu.</p></div>')));
    }
    function administrationDetail(id){
      const c=find(id);if(!c)return shell(note('Pelamar belum tersedia','Periksa daftar pelamar Program Studi ini.'));
      return current(c)?api.currentDetail(c):api.archivedDetail(c);
    }
    function saveAdministration(){return {ok:false,error:'Gunakan alur aktif administrasi SDM dan seleksi Kaprodi; rekaman lama hanya dapat ditinjau.'};}
    function sendQualification(){return {ok:false,error:'Gunakan alur aktif administrasi SDM dan seleksi Kaprodi; rekaman lama hanya dapat ditinjau.'};}
    const assessmentFilters = [
      {id:'all', label:'Semua', matches:() => true},
      {id:'pending', label:'Perlu tindak lanjut', matches:needsAssessment},
      {id:'received', label:'Diterima SDM', matches:c => c.workflow.microteachingResult?.status === 'received'}
    ];

    function assessmentQueue(candidates) {
      const active = assessmentFilters.find(f => f.id === view.assessmentFilter) || assessmentFilters[0];
      const filters = assessmentFilters.map(f => `<button type="button" data-k-action="assessment-filter" data-filter="${f.id}" aria-pressed="${active.id === f.id}">
        ${f.label}<span>${candidates.filter(f.matches).length}</span></button>`).join('');
      const rows = candidates.filter(active.matches).map(c => {
        const score = api.candidateScore(c);
        const pending = needsAssessment(c);
        const received = c.workflow.microteachingResult?.status === 'received';
        const action = candidateAction(c);
        const direct = c.workflow.processVersion === 3 && received;
        const label = pending && api.currentFlow.phase(c) === 'assessment'
          ? (score === '—' ? 'Beri nilai' : 'Tinjau & kirim') : direct ? 'Lihat hasil' : action.label;
        const url = direct ? 'kaprodi/penilaian/' + c.id : action.url;
        return `<tr>
          <th scope="row"><a class="k-person" href="#/kaprodi/detail/${esc(c.id)}">${avatar(c)}<span><strong>${esc(c.name)}</strong><small>${esc(c.education)} · ${esc(c.major)}</small></span></a></th>
          <td data-label="Bidang mengajar">${esc(shortJob(c))}</td>
          <td data-label="Status">${reviewBadge(c)}</td>
          <td data-label="Nilai akhir"><span class="kp-queue-score${score === '—' ? ' empty' : ''}">${score === '—' ? 'Belum dinilai' : esc(score)}</span></td>
          <td class="kp-queue-action"><a class="k-row-action${action.primary ? ' primary' : ''}" href="#/${esc(url)}" aria-label="${esc(label + ' · ' + c.name)}">${esc(label)}</a></td>
        </tr>`;
      }).join('');
      const emptyTitle = candidates.length ? 'Tidak ada pelamar pada status ini' : 'Belum ada pelamar untuk dinilai';
      const emptyText = candidates.length ? 'Pilih status lain untuk melihat daftar pelamar.' : 'Pelamar akan muncul setelah menyelesaikan microteaching.';
      return shell(`<div class="kp-queue">
        <header class="kp-queue-heading"><span class="kp-heading-icon" aria-hidden="true">${icon('clipboard-check',29)}</span><div><h1 tabindex="-1">Penilaian microteaching</h1><p>Tinjau rubrik pelamar dan kirim hasil penilaian ke SDM.</p></div></header>
        <section class="kp-queue-panel" aria-labelledby="kp-queue-title">
          <header><h2 id="kp-queue-title">Daftar penilaian</h2><div class="kp-queue-filters" role="group" aria-label="Filter daftar penilaian">${filters}</div></header>
          ${rows ? `<table class="kp-queue-table"><caption class="sr-only">Daftar penilaian · ${active.label}</caption><thead><tr><th scope="col">Pelamar</th><th scope="col">Bidang mengajar</th><th scope="col">Status</th><th scope="col">Nilai akhir</th><th scope="col">Tindakan</th></tr></thead><tbody>${rows}</tbody></table>`
            : `<div class="kp-queue-empty">${icon('clipboard-list',30)}<h3>${emptyTitle}</h3><p>${emptyText}</p></div>`}
        </section></div>`);
    }
    function assessmentPage(scheduling=false){
      const phaseOf=c=>api.currentFlow.phase(c);
      const candidates=all().filter(c=>current(c)&& (scheduling?['schedule','interview'].includes(phaseOf(c)):['assessment','held','accepted','rejected'].includes(phaseOf(c)))&&(scheduling||c.workflow.rejectionStage!=='administration'));
      candidates.sort((a,b)=>Number(api.currentFlow.info(b).owner==='Kaprodi')-Number(api.currentFlow.info(a).owner==='Kaprodi'));
      if (!scheduling) return assessmentQueue(candidates);
      const rows=candidates.map(c=>{
        const action=candidateAction(c),schedule=c.workflow.schedule;
        const summary=schedule?esc(date(schedule.date))+'<small class="k-subtext">'+esc(schedule.time)+'–'+esc(schedule.endTime)+' WIB</small>':'<span class="k-muted">Belum dijadwalkan</span>';
        return '<tr><td><a class="k-person" href="#/kaprodi/detail/'+esc(c.id)+'">'+avatar(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+esc(c.education)+' · '+esc(c.major)+'</small></span></a></td><td>'+esc(shortJob(c))+'</td><td>'+reviewBadge(c)+'</td><td>'+summary+'</td><td><a class="k-row-action'+(action.primary?' primary':'')+'" href="#/'+action.url+'">'+esc(action.label)+icon('arrow-up-right',14)+'</a></td></tr>';
      }).join('');
      const empty='<div class="k-empty">'+icon('calendar-days',30)+'<h3>Belum ada microteaching</h3><p>Pelamar akan tampil setelah administrasi disetujui SDM.</p>'+link('Lihat semua pelamar','kaprodi/pelamar',true)+'</div>';
      return shell(heading('Microteaching','Jadwalkan dan catat microteaching setelah administrasi SDM ditinjau Kaprodi.')+
        panel('Jadwal & pelaksanaan',candidates.length+' pelamar pada Program Studi ini.',rows?'<div class="k-table-wrap"><table class="k-table"><thead><tr><th>Pelamar</th><th>Bidang mengajar</th><th>Status</th><th>Jadwal · WIB</th><th>Tindakan</th></tr></thead><tbody>'+rows+'</tbody></table></div>':empty));
    }
    function assessmentDetail(id){
      const c=find(id);if(!c)return shell(note('Pelamar belum tersedia','Pilih pelamar dari daftar Program Studi ini.'));
      return current(c)?api.currentDetail(c):api.archivedDetail(c);
    }
    function saveAssessment(){return {ok:false,error:'Gunakan alur aktif administrasi SDM dan seleksi Kaprodi; rekaman lama hanya dapat ditinjau.'};}
    function verifyDocuments(){
      return {ok:false,error:'Gunakan checklist verifikasi berkas di detail pelamar pada Portal SDM FIT.'};
    }
    function teachingSchedulePanel(job){
      return teachingSchedule.slots(job).length?panel('Informasi jadwal mengajar','Informasi jadwal yang tercantum pada lowongan.','<div class="k-panel-body">'+teachingSchedule.render(job)+'</div>'):'';
    }
    function openingDetail(job,sdm=false){
      const back=sdm?'sdm/lowongan':'kaprodi/lowongan';
      const backLink='<a class="k-back-link" href="#/'+back+'">'+icon('arrow-left',16)+'Kembali ke lowongan</a>';
      if(!job)return shell(backLink+heading('Lowongan tidak ditemukan','Pilih lowongan dari Program Studi yang sedang aktif.'));
      const vacancy=window.FIT_VACANCY_POLICY.status(job);
      const facts=[['Jumlah kebutuhan',job.quota+' dosen'],['Pendidikan minimum',educationPolicy.minimum(job)],['Semester',job.semester],['Batas lamaran',date(job.deadline)],['Lokasi',job.location]];
      const info='<div class="k-panel-body"><dl class="k-profile-grid">'+facts.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl></div>';
      return shell(backLink+'<section class="k-request-program-banner">'+programMark(job,true)+'</section>'+
        '<div class="k-heading-actions">'+heading(esc(job.title),esc(job.code)+' · '+esc(programOf(job).officialName))+badge(vacancy.label,vacancy.open?'green':'slate')+'</div>'+
        '<div class="k-form-layout"><div class="k-stack">'+panel('Informasi lowongan','',info+'<div class="k-panel-body"><h3>Tanggung jawab mengajar</h3><p>'+esc(job.description||'Ikuti kebutuhan Program Studi pada lowongan.')+'</p><h3>Kualifikasi & persyaratan</h3><p>'+esc(job.requirements||'Persyaratan mengikuti kebutuhan Program Studi.')+'</p></div>')+teachingSchedulePanel(job)+'</div><aside class="k-stack">'+
        panel('Lowongan telah diterbitkan','', '<div class="k-panel-body">'+note('Tersedia untuk pelamar','Kaprodi menggenerate dan memublikasikan lowongan langsung ke portal pelamar. Pantau administrasi dan perkembangan seleksi melalui menu Pelamar.')+link('Lihat di portal pelamar '+icon('arrow-up-right',15),'lowongan-'+job.id,true)+'</div>')+'</aside></div>');
    }
    function generationDetail(id){
      const r=requestById(id);
      return r?.status==='published'?openingDetail(openingById(r.openingId),true):shell(note('Publikasi dikelola Kaprodi','SDM memantau lowongan yang sudah dipublikasikan. Draf dan pembukaan lowongan dikelola melalui Portal Kaprodi.'));
    }
    function sdmPage(){
      const jobs=api.jobs();
      const rows=jobs.map(job=>'<tr><td>'+programMark(job)+'</td><td><strong>'+esc(job.title)+'</strong><small class="k-subtext">'+esc(job.code)+'</small></td><td>'+job.quota+' dosen</td><td>'+badge(window.FIT_VACANCY_POLICY.status(job).label,window.FIT_VACANCY_POLICY.status(job).open?'green':'slate')+'</td><td><a class="k-row-action" href="#/'+openingRoute(job,true)+'">Lihat lowongan '+icon('arrow-up-right',14)+'</a></td></tr>').join('');
      const list=jobs.length?'<div class="k-table-wrap"><table class="k-table k-request-status-table"><thead><tr><th>Program Studi</th><th>Lowongan dosen LB</th><th>Jumlah dosen</th><th>Status</th><th>Tindakan</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="k-empty"><p>Belum ada lowongan untuk Program Studi ini.</p></div>';
      return shell(heading('Lowongan dosen LB','Pantau lowongan yang dibuat dan dipublikasikan Kaprodi. Lowongan langsung tersedia di portal pelamar.')+panel('Lowongan yang sudah dipublikasikan','Publikasi dikelola Kaprodi; SDM memeriksa administrasi pelamar yang masuk.',list));
    }
    function activityPage(){
      const candidateEvents=all().flatMap(c=>c.workflow.history.filter(h=>h.actor==='Kaprodi').map(h=>({...h,name:c.name,url:'kaprodi/detail/'+c.id})));
      const requestEvents=currentRequests().flatMap(r=>r.history.map(h=>({...h,name:r.title,url:'kaprodi/lowongan/'+r.id})));
      const events=[...candidateEvents,...requestEvents].sort((a,b)=>b.at.localeCompare(a.at));
      return shell(heading('Riwayat aktivitas','Pembukaan lowongan, tinjauan kandidat, dan keputusan seleksi Program Studi.')+
        panel('Aktivitas terbaru','Menampilkan hingga 20 aktivitas terakhir.',events.length?'<ol class="k-request-history">'+events.slice(0,20).map(h=>'<li><span>'+icon('check',13)+'</span><div><a href="#/'+h.url+'"><strong>'+esc(h.name)+'</strong></a><p><strong>'+esc(h.title)+'</strong></p><p>'+esc(h.note)+'</p><small>'+esc(h.actor)+' · '+api.formatTime(h.at)+'</small></div></li>').join('')+'</ol>':'<div class="k-empty"><p>Belum ada aktivitas untuk Prodi ini.</p></div>',badge(events.length+' aktivitas')));
    }
    function handles(route){return route==='kaprodi'||route==='kaprodi/dashboard'||route==='kaprodi/kebutuhan'||route==='kaprodi/aktivitas'||route.startsWith('kaprodi/lowongan')||route.startsWith('kaprodi/administrasi')||route.startsWith('kaprodi/jadwal')||route.startsWith('kaprodi/penilaian')||route.startsWith('sdm/');}
    function render(route){
      if(route==='kaprodi'||route==='kaprodi/dashboard')return dashboard();
      if(route==='kaprodi/aktivitas')return activityPage();
      if(['kaprodi/lowongan','kaprodi/kebutuhan'].includes(route))return openingsPage();
      if(route==='kaprodi/lowongan/baru')return requestForm();
      if(route.startsWith('kaprodi/lowongan/edit/'))return requestForm(route.split('/')[3]);
      if(route.startsWith('kaprodi/lowongan/')){
        const id=route.split('/')[2];
        return requestById(id)?requestDetail(id):openingDetail(openingById(id));
      }
      if(route==='kaprodi/administrasi')return administrationPage();
      if(route.startsWith('kaprodi/administrasi/'))return administrationDetail(route.split('/')[2]);
      if(route==='kaprodi/jadwal')return assessmentPage(true);
      if(route.startsWith('kaprodi/jadwal/'))return assessmentDetail(route.split('/')[2]);
      if(route==='kaprodi/penilaian')return assessmentPage();
      if(route.startsWith('kaprodi/penilaian/'))return assessmentDetail(route.split('/')[2]);
      if(route==='sdm/administrasi')return administrationPage(true);
      if(route.startsWith('sdm/request/'))return generationDetail(route.split('/')[2]);
      if(route.startsWith('sdm/lowongan/'))return openingDetail(openingById(route.split('/')[2]),true);
      return sdmPage();
    }
    function updateScore(form){
      if (!form) return;
      const progress = form.querySelector('[data-k-score-progress]');
      if (progress) {
        const rubric = window.FIT_APPLICANT_POLICY.microRubric;
        const marks = Array.from(form.querySelectorAll('[data-k-score]:checked'), input => Number(input.value));
        const summary = rubric.validMarks(marks) ? rubric.scoreSummary(marks) : null;
        progress.value = marks.length;
        form.querySelector('.kp-summary-hint').hidden = Boolean(summary);
        form.querySelector('[data-k-score-count]').textContent = marks.length;
        form.querySelector('[data-k-score-sum]').textContent = summary?.sum ?? '—';
        form.querySelector('[data-k-score-total]').textContent = rubric.averageText(summary?.total);
        const recommend = form.querySelector('input[name="outcome"][value="approved"]');
        recommend.disabled = !summary || summary.total < 3;
        if (recommend.disabled) recommend.checked = false;
      }
      const target = form.querySelector('[data-k-target-field]');
      if (target) {
        const referred = form.querySelector('input[name="outcome"]:checked')?.value === 'referred';
        const input = target.querySelector('input');
        target.hidden = !referred;
        input.disabled = !referred;
        input.required = referred;
      }
    }
    function feedback(form,result){
      if(!result.ok){form.querySelector('[data-k-error]').textContent=result.error;return;}
      api.render();api.toast('Perubahan tercatat untuk sesi pratinjau.');
    }
    function showPublication(result){
      api.go('lowongan-'+result.request.openingId);
      api.toast(result.persistent===false?'Lowongan terbuka untuk sesi ini. Browser tidak dapat menyimpannya setelah halaman dimuat ulang.':'Lowongan sudah terbit di Portal Pelamar.');
    }
    function submit(form,values){
      const type=form.dataset.kForm,id=form.dataset.id;
      if(type==='teaching-schedule'){
        const message='Pengaturan jadwal mengajar tidak termasuk tugas SDM pada alur ini. Publikasi lowongan dilakukan oleh Kaprodi.';
        const error=form.querySelector('[data-k-error]');if(error)error.textContent=message;else api.toast(message);
        return true;
      }
      if(type==='generate-vacancy'){
        const result=generateRequest(id,values);
        if(!result.ok){form.querySelector('[data-k-error]').textContent=result.error;return true;}
        showPublication(result);return true;
      }
      if(type==='sdm-request-search'){view.requestQuery=String(values.query||'').trim().slice(0,180);view.requestStatus=['all','draft','submitted','published'].includes(values.status)?values.status:'all';api.render();return true;}
      if(type==='management-search'){view.managementQuery=String(values.query||'').trim();view.managementFilter=['all','pending','approved','revision','rejected'].includes(values.status)?values.status:'all';api.render();return true;}
      if(type==='request'){
        const mode=values.mode||'published',result=saveRequest(values,mode,id);
        if(!result.ok){form.querySelector('[data-k-error]').textContent=result.error;return true;}
        if(mode==='draft'){
          api.go('kaprodi/lowongan/'+result.request.id);
          api.toast('Draf lowongan disimpan.');
        }else showPublication(result);
        return true;
      }
      if(type==='administration'){feedback(form,saveAdministration(id,values));return true;}
      if(type==='assessment'){feedback(form,saveAssessment(id,values));return true;}
      if(type==='sdm-request'){feedback(form,reviewRequest(id,values.outcome,values.note));return true;}
      return false;
    }
    function click(el){
      if (el.dataset.kAction === 'assessment-filter') {
        const filter = assessmentFilters.find(f => f.id === el.dataset.filter);
        if (filter) {
          view.assessmentFilter = filter.id;
          api.render();
          document.querySelector('[data-k-action="assessment-filter"][data-filter="' + filter.id + '"]')?.focus();
        }
        return true;
      }
      if(el.dataset.kAction==='home-announcement'){
        const index=Number(el.dataset.slide);
        if(!Number.isInteger(index)||index<0||index>2)return true;
        view.homeAnnouncement=index;api.render();
        document.querySelector('[data-k-action="home-announcement"][data-slide="'+index+'"]')?.focus();
        return true;
      }
      if(el.dataset.kAction==='home-help'){
        api.showModal('Tugas Kaprodi','<div class="k-dialog-body kp-home-help"><ol><li><strong>Membuka lowongan.</strong> Lengkapi rincian kebutuhan pengajar Program Studi.</li><li><strong>Generate dan publikasikan sendiri.</strong> Kode serta halaman dibuat otomatis dan lowongan langsung tampil di portal pelamar.</li><li><strong>Tinjau administrasi dari SDM.</strong> Cek berkas yang telah diperiksa SDM sebelum melanjutkan seleksi.</li><li><strong>Laksanakan microteaching.</strong> Atur jadwal, pantau persiapan, lalu catat pelaksanaannya.</li><li><strong>Kirim hasil penilaian ke SDM.</strong> Lengkapi rubrik dan kirim hasil microteaching untuk ditindaklanjuti.</li></ol><p class="k-field-hint">Pratinjau menggunakan data simulasi. Lowongan yang diterbitkan tersimpan di browser ini.</p></div>');
        return true;
      }
      if(el.dataset.kAction==='send-qualification'){const result=sendQualification(el.dataset.id);if(!result.ok){api.toast(result.error);return true;}api.render();api.toast(result.title);return true;}
      if(el.dataset.kAction==='sdm-request-filter'){view.requestStatus=['all','draft','submitted','published'].includes(el.dataset.status)?el.dataset.status:'all';api.render();return true;}
      if(el.dataset.kAction==='sdm-request-reset'){view.requestQuery='';view.requestStatus='all';api.render();return true;}
      if(el.dataset.kAction==='sdm-documents'){
        api.go('sdm/detail/'+el.dataset.id);
        return true;
      }
      return false;
    }
    return {handles,render,submit,click,updateScore,saveRequest,validateRequest,generateRequest,reviewRequest,saveAdministration,sendQualification,saveAssessment,verifyDocuments,requests:currentRequests};
  };
})();
