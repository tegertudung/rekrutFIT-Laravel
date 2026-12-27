/* SDM FIT domain actions for the shared, in-memory recruitment preview. */
(() => {
  'use strict';
  window.createSDMWorkflow = api => {
    const educationPolicy=window.FIT_EDUCATION;
    const {approved,historyEvent,syncWorkflowStage} = api;
    const weights=[35,30,20,15];
    const keys=['documents','qualification','reviewer-1','reviewer-2','recommendation','selection','honor','administrative','assignment'];
    const clean=value=>String(value??'').trim();
    const now=()=>api.now?new Date(api.now()):new Date();
    const today=()=>{const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now());const get=key=>parts.find(p=>p.type===key).value;return get('year')+'-'+get('month')+'-'+get('day');};
    const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
    const validTime=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    const scheduledAt=(date,time)=>new Date(date+'T'+time+':00+07:00').getTime();
    const status=(a,key)=>a.approvals?.[key]?.status||'pending';
    const stage=c=>c?.workflow?.stage||'kaprodi';
    const validInstant=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
    const jobFor=c=>(api.jobs?.()||[]).find(job=>job.id===c?.jobId);
    const routing=a=>a?.routing?.version===1?a.routing:null;
    const forwarded=c=>{const route=routing(c?.workflow)?.toKaprodi,job=jobFor(c);return !!(job?.programId&&route?.programId===job.programId&&validInstant(route.at));};
    const validSnapshot=(snapshot,outcomes)=>!!snapshot&&outcomes.includes(snapshot.outcome)&&typeof snapshot.note==='string'&&snapshot.note.length<=1500&&validInstant(snapshot.at);
    const qualificationReceived=c=>{const a=c?.workflow,snapshot=routing(a)?.qualification;return forwarded(c)&&validSnapshot(snapshot,['approved','revision','rejected'])&&snapshot.status==='received'&&validInstant(snapshot.receivedAt)&&snapshot.outcome==='approved'&&approved(a,'qualification');};
    const recommendationReceived=c=>{const a=c?.workflow,snapshot=routing(a)?.recommendation;return qualificationReceived(c)&&validSnapshot(snapshot,['recommend','reserve','decline'])&&snapshot.status==='received'&&validInstant(snapshot.receivedAt)&&approved(a,'recommendation')&&!!a.kaprodiAssessment;};
    function phase(c){
      const a=c?.workflow;if(!a)return 'documents';
      if(a.assignmentIssued&&a.adminVerified&&a.offerResponse==='accept'&&keys.every(key=>approved(a,key))&&recommendationReceived(c))return 'accepted';
      if(stage(c)==='offer-declined'||a.offerResponse==='decline')return 'offer-declined';
      if(stage(c)==='rejected'||['documents','qualification','selection'].some(key=>status(a,key)==='rejected'))return 'rejected';
      if(stage(c)==='revision'||['documents','qualification','administrative'].some(key=>status(a,key)==='revision'))return 'revision';
      if(status(a,'selection')==='held'||stage(c)==='waitlisted')return 'held';
      if(!approved(a,'documents'))return 'documents';
      if(!forwarded(c))return 'forward-kaprodi';
      if(routing(a)?.qualification?.status==='sent')return 'receive-qualification';
      if(!qualificationReceived(c))return 'kaprodi';
      if(!a.microCompleted)return a.schedule?'microteaching':'schedule';
      if(!approved(a,'reviewer-1')||!approved(a,'reviewer-2'))return 'ratings';
      if(routing(a)?.recommendation?.status==='sent')return 'receive-recommendation';
      if(!recommendationReceived(c))return 'recommendation';
      if(!approved(a,'selection'))return 'faculty';
      if(!approved(a,'honor'))return 'workload';
      if(!a.offerIssued)return 'issue-offer';
      if(a.offerResponse==='discuss')return 'discussion';
      if(a.offerResponse!=='accept')return 'offer';
      if(!approved(a,'administrative'))return 'admin';
      if(!approved(a,'assignment'))return 'assignment-approval';
      return 'issue-assignment';
    }
    function act(id,action,values={}){
      const fail=error=>({ok:false,error});
      if(!api.canAct?.())return fail('Tindakan ini hanya dapat dilakukan melalui Portal SDM FIT.');
      const c=api.candidates().find(candidate=>candidate.id===id);
      if(!c||!c.workflow||c.workflow.status!=='submitted')return fail('Lamaran pelamar tidak ditemukan.');
      if(c.workflow.processVersion===2)return fail('Gunakan alur administrasi SDM dan seleksi Kaprodi untuk lamaran ini.');
      const a=c.workflow,p=phase(c),note=clean(values.note),at=now().toISOString();
      if(note.length>1500)return fail('Catatan maksimal 1.500 karakter.');
      if(['accepted','rejected','offer-declined'].includes(p))return fail('Proses lamaran ini sudah ditutup.');
      if(p==='revision')return fail('Tunggu pelamar mengirim perbaikan sebelum proses dilanjutkan.');
      if(p==='held'&&action!=='faculty')return fail('Selesaikan keputusan fakultas untuk pelamar cadangan terlebih dahulu.');
      let apply,title,actor='Admin SDM',eventNote=note;
      const record=(key,decision,remark)=>{a.approvals[key]={status:decision,at,note:remark};};
      const requireNote=()=>note.length>=8;
      const ref=clean(values.reference);
      const requireRef=()=>ref.length>=4&&ref.length<=120;
      if(action==='documents'){
        if(p!=='documents')return fail('Verifikasi awal hanya tersedia sebelum pemeriksaan kualifikasi Kaprodi.');
        if(!values.confirmed)return fail('Konfirmasikan bahwa seluruh berkas sudah ditinjau.');
        const outcome=values.outcome,checks={cv:values.cv,diploma:values.diploma,transcript:values.transcript};
        if(!['approved','revision','rejected'].includes(outcome)||Object.values(checks).some(value=>!['valid','revision','missing'].includes(value)))return fail('Lengkapi seluruh checklist dan keputusan berkas.');
        if(outcome==='approved'&&Object.values(checks).some(value=>value!=='valid'))return fail('Semua berkas harus sesuai sebelum dinyatakan terverifikasi.');
        if(outcome==='approved'&&(!Array.isArray(c.documents)||c.documents.length<3||c.documents.slice(0,3).some(doc=>!doc)))return fail('CV, ijazah, dan transkrip wajib tersedia.');
        if(outcome==='approved'&&!educationPolicy.eligible(c.education,jobFor(c)))return fail(educationPolicy.message(jobFor(c)));
        if(outcome!=='approved'&&!requireNote())return fail('Tuliskan alasan minimal 8 karakter untuk perbaikan atau penolakan.');
        const deadline=clean(values.deadline);
        if(deadline&&(!validDate(deadline)||deadline<today()))return fail('Batas perbaikan harus tanggal valid mulai hari ini.');
        eventNote=note||(outcome==='approved'?'CV, ijazah, dan transkrip telah diverifikasi SDM.':'');
        title={approved:'Berkas diverifikasi SDM',revision:'Perbaikan berkas diminta SDM',rejected:'Berkas tidak memenuhi syarat SDM'}[outcome];
        apply=()=>{
          a.sdmReview={status:outcome,note:eventNote,checks,at};record('documents',outcome,eventNote);
          if(outcome!=='approved'){
            a.stage=outcome==='revision'?'revision':'rejected';a.revisionOwner='sdm';a.revisionKey='documents';
            a.revisionNote=eventNote;a.revisionDeadline=deadline||null;a.revisionSubmitted=false;delete a.revisionFile;
          }
        };
      }else if(action==='forward-kaprodi'){
        if(!approved(a,'documents'))return fail('Verifikasi seluruh berkas SDM sebelum meneruskan lamaran ke Kaprodi.');
        if(routing(a)?.toKaprodi)return fail('Lamaran sudah diteruskan kepada Kaprodi.');
        const job=jobFor(c);
        if(!job?.programId)return fail('Lowongan dan Program Studi tujuan lamaran tidak ditemukan.');
        if(p!=='forward-kaprodi')return fail('Lamaran belum siap diteruskan kepada Kaprodi.');
        title='Lamaran diteruskan SDM ke Kaprodi';eventNote=note||'Berkas terverifikasi diteruskan kepada Kaprodi sesuai Program Studi lowongan.';
        apply=()=>{a.routing={version:1,toKaprodi:{programId:job.programId,at,note:eventNote},qualification:null,recommendation:null};};
      }else if(action==='receive-qualification'){
        const snapshot=routing(a)?.qualification;
        if(!approved(a,'documents')||!forwarded(c))return fail('Lamaran harus diverifikasi dan diteruskan SDM kepada Kaprodi terlebih dahulu.');
        if(snapshot?.status==='received')return fail('Hasil kualifikasi Kaprodi sudah diterima SDM.');
        if(!validSnapshot(snapshot,['approved','revision','rejected'])||snapshot.status!=='sent')return fail('Tunggu Kaprodi mengirim hasil kualifikasi kepada SDM.');
        if(snapshot.outcome!=='approved'&&clean(snapshot.note).length<8)return fail('Catatan hasil kualifikasi Kaprodi belum lengkap.');
        title='Hasil kualifikasi Kaprodi diterima SDM';eventNote=snapshot.note;
        apply=()=>{
          a.routing={...a.routing,qualification:{...snapshot,status:'received',receivedAt:at}};
          a.approvals.qualification={status:snapshot.outcome,at:snapshot.at,note:snapshot.note};
          if(snapshot.outcome!=='approved'){
            a.stage=snapshot.outcome==='revision'?'revision':'rejected';a.revisionOwner='kaprodi';a.revisionKey='qualification';
            a.revisionNote=snapshot.note;a.revisionDeadline=null;a.revisionSubmitted=false;delete a.revisionFile;
          }
        };
      }else if(action==='receive-recommendation'){
        const snapshot=routing(a)?.recommendation;
        if(!approved(a,'documents')||!qualificationReceived(c)||!a.microCompleted||!approved(a,'reviewer-1')||!approved(a,'reviewer-2')||!approved(a,'recommendation')||!a.kaprodiAssessment)return fail('Penerimaan rekomendasi menunggu kualifikasi dan seluruh penilaian Kaprodi serta kedua penilai.');
        if(snapshot?.status==='received')return fail('Rekomendasi Kaprodi sudah diterima SDM.');
        if(!validSnapshot(snapshot,['recommend','reserve','decline'])||snapshot.status!=='sent')return fail('Tunggu Kaprodi mengirim rekomendasi kepada SDM.');
        title='Rekomendasi Kaprodi diterima SDM';eventNote=snapshot.note;
        apply=()=>{a.routing={...a.routing,recommendation:{...snapshot,status:'received',receivedAt:at}};};
      }else if(action==='schedule'){
        if(!approved(a,'documents')||!qualificationReceived(c))return fail('Berkas SDM dan hasil kualifikasi Kaprodi harus diterima serta disetujui sebelum penjadwalan.');
        if(a.microCompleted||approved(a,'reviewer-1')||approved(a,'reviewer-2'))return fail('Jadwal tidak dapat diubah setelah microteaching selesai atau penilaian dimulai.');
        const date=clean(values.date),time=clean(values.time),endTime=clean(values.endTime),location=clean(values.location);
        if(!validDate(date)||date<today())return fail('Pilih tanggal microteaching yang valid mulai hari ini.');
        if(!validTime(time)||!validTime(endTime)||endTime<=time)return fail('Waktu selesai harus setelah waktu mulai pada hari yang sama.');
        if(scheduledAt(date,time)<=now().getTime())return fail('Waktu mulai microteaching harus setelah waktu saat ini dalam WIB.');
        if(location.length<5||location.length>180)return fail('Lokasi microteaching harus 5–180 karakter.');
        const changed=!!a.schedule&&['date','time','endTime','location'].some(key=>a.schedule[key]!==({date,time,endTime,location})[key]);
        title=changed?'Jadwal microteaching diperbarui SDM':'Jadwal microteaching diterbitkan SDM';
        eventNote=[date+' · '+time+'–'+endTime+' WIB · '+location,note].filter(Boolean).join('. ');
        apply=()=>{
          a.schedule={date,time,endTime,location,note,at};
          if(changed)a.microConfirmed=false;
          if(a.scheduleRequest&&!a.scheduleRequest.status)a.scheduleRequest={...a.scheduleRequest,status:'approved',resolvedAt:at,decisionNote:note||'Jadwal diperbarui oleh panitia SDM.'};
        };
      }else if(action==='complete-micro'){
        if(!qualificationReceived(c)||!approved(a,'documents')||!a.schedule)return fail('Jadwalkan microteaching setelah hasil kualifikasi Kaprodi diterima SDM dan disetujui.');
        if(a.microCompleted)return fail('Microteaching sudah ditandai selesai.');
        if(!a.microConfirmed||!a.material)return fail('Pelamar perlu mengonfirmasi kehadiran dan mengunggah materi terlebih dahulu.');
        if(!validDate(a.schedule.date)||!validTime(a.schedule.time)||!validTime(a.schedule.endTime)||a.schedule.endTime<=a.schedule.time||scheduledAt(a.schedule.date,a.schedule.endTime)>now().getTime())return fail('Microteaching dapat diselesaikan setelah waktu pelaksanaannya berakhir.');
        title='Microteaching selesai dicatat SDM';eventNote=note||'Pelaksanaan microteaching selesai. Hasil dapat dicatat oleh kedua penilai.';
        apply=()=>{a.microCompleted=true;a.microCompletedAt=at;};
      }else if(action==='ratings'){
        if(!approved(a,'documents')||!qualificationReceived(c)||!a.microCompleted)return fail('Penilaian dibuka setelah microteaching selesai dan hasil kualifikasi Kaprodi diterima SDM serta disetujui.');
        if(approved(a,'recommendation'))return fail('Nilai dikunci setelah rekomendasi Kaprodi diteruskan.');
        const updates=[];
        for(let i=0;i<2;i++){
          const n=i+1,fields=weights.map((_,j)=>values['score'+n+'_'+j]),name=clean(values['reviewer'+n]);
          if(!name&&fields.every(value=>value===''||value===undefined||value===null))continue;
          if(name.length<3||name.length>100)return fail('Nama Penilai '+n+' harus 3–100 karakter.');
          const scores=fields.map(value=>value===''||value===undefined||value===null?NaN:Number(value));
          if(scores.some(value=>!Number.isInteger(value)||value<0||value>100))return fail('Isi seluruh nilai Penilai '+n+' dengan angka bulat 0–100.');
          const role=clean(values['reviewer'+n+'Role']??values['role'+n])||(i===0?'Dekan':'Profesor');
          if(role.length>100)return fail('Jabatan penilai maksimal 100 karakter.');
          const total=Math.round(weights.reduce((sum,weight,j)=>sum+scores[j]*weight/100,0)*10)/10;
          updates.push({i,n,name,role,scores,total});
        }
        if(!updates.length)return fail('Isi setidaknya satu penilai beserta empat nilai rubrik.');
        title=updates.length===2?'Nilai kedua penilai dicatat SDM':'Nilai Penilai '+updates[0].n+' dicatat SDM';
        eventNote=updates.map(r=>'Penilai '+r.n+': '+r.name+' ('+r.role+'), '+r.total.toFixed(1)+'/100').join('; ')+(note?'. '+note:'');
        apply=()=>{
          const stored=a.assessorRatings||c.ratings||[[],[]];
          a.assessorRatings=[0,1].map(index=>[...(stored[index]||[])]);
          if(a.assessorRatings.length<2)a.assessorRatings[1]=[];
          a.assessorNames=[...(a.assessorNames||['',''])];a.assessorRoles=[...(a.assessorRoles||['',''])];a.assessorTotals=[...(a.assessorTotals||[null,null])];
          updates.forEach(r=>{a.assessorRatings[r.i]=r.scores;a.assessorNames[r.i]=r.name;a.assessorRoles[r.i]=r.role;a.assessorTotals[r.i]=r.total;record('reviewer-'+r.n,'approved','Dinilai oleh '+r.name+' ('+r.role+'). Nilai '+r.total.toFixed(1)+'/100.'+(note?' '+note:''));});
          c.ratings=a.assessorRatings.map(row=>[...row]);a.assessorNote=note;
        };
      }else if(action==='faculty'){
        if(!recommendationReceived(c)||!approved(a,'reviewer-1')||!approved(a,'reviewer-2'))return fail('Keputusan fakultas menunggu rekomendasi Kaprodi diterima SDM serta seluruh penilaian.');
        if(approved(a,'selection'))return fail('Hasil seleksi sudah disetujui fakultas.');
        if(!['approved','held','rejected'].includes(values.outcome))return fail('Pilih hasil keputusan fakultas.');
        if(!requireRef())return fail('Isi referensi keputusan fakultas 4–120 karakter.');
        if(values.outcome!=='approved'&&!requireNote())return fail('Tuliskan alasan minimal 8 karakter untuk cadangan atau penolakan.');
        title={approved:'Persetujuan hasil fakultas dicatat SDM',held:'Status cadangan fakultas dicatat SDM',rejected:'Penolakan hasil fakultas dicatat SDM'}[values.outcome];
        actor='Pimpinan fakultas · dicatat SDM';eventNote='Referensi '+ref+'. '+(note||'Hasil seleksi disetujui sesuai keputusan fakultas.');
        apply=()=>{record('selection',values.outcome,eventNote);a.facultyDecision={outcome:values.outcome,reference:ref,note,at};a.stage=values.outcome==='held'?'waitlisted':values.outcome==='rejected'?'rejected':'result';};
      }else if(action==='workload'){
        if(!recommendationReceived(c))return fail('Beban mengajar menunggu rekomendasi Kaprodi diterima SDM.');
        if(!approved(a,'selection'))return fail('Beban mengajar menunggu persetujuan hasil seleksi fakultas.');
        if(a.offerIssued)return fail('Beban mengajar dikunci setelah tawaran diterbitkan.');
        const subject=clean(values.subject),schedule=clean(values.schedule),starts_on=clean(values.starts_on),ends_on=clean(values.ends_on);
        const numeric={credits:Number(values.credits),classes:Number(values.classes),meetings:Number(values.meetings)};
        if(subject.length<3||subject.length>180||schedule.length<5||schedule.length>240)return fail('Isi mata kuliah 3–180 karakter dan jadwal mengajar 5–240 karakter.');
        if(!Number.isInteger(numeric.credits)||numeric.credits<1||numeric.credits>24||!Number.isInteger(numeric.classes)||numeric.classes<1||numeric.classes>20||!Number.isInteger(numeric.meetings)||numeric.meetings<1||numeric.meetings>60)return fail('Beban mengajar harus 1–24 SKS, 1–20 kelas, dan 1–60 pertemuan.');
        if(!validDate(starts_on)||!validDate(ends_on)||starts_on<today()||ends_on<starts_on)return fail('Periode penugasan harus tanggal valid, mulai hari ini, dan berakhir setelah tanggal mulai.');
        if(!requireRef())return fail('Isi referensi persetujuan beban mengajar 4–120 karakter.');
        const deadline=clean(values.deadline);if(deadline&&(!validDate(deadline)||deadline<today()||deadline>starts_on))return fail('Batas tanggapan harus tanggal valid sebelum atau pada awal penugasan.');
        title='Persetujuan beban mengajar dicatat SDM';actor='SDM / Keuangan';eventNote='Referensi '+ref+'. '+subject+' · '+numeric.credits+' SKS · '+numeric.classes+' kelas · '+numeric.meetings+' pertemuan.'+(note?' '+note:'');
        apply=()=>{a.offer={subject,...numeric,starts_on,ends_on,schedule,reference:ref,note,...(deadline?{deadline}:{})};record('honor','approved',eventNote);};
      }else if(action==='issue-offer'){
        if(!recommendationReceived(c))return fail('Tawaran menunggu rekomendasi Kaprodi diterima SDM.');
        if(!approved(a,'selection')||!approved(a,'honor')||!a.offer)return fail('Tawaran memerlukan persetujuan fakultas dan rincian beban mengajar yang sah.');
        if(a.offerIssued)return fail('Tawaran mengajar sudah diterbitkan.');
        if(!validDate(clean(a.offer.starts_on))||!validDate(clean(a.offer.ends_on))||clean(a.offer.starts_on)<today()||clean(a.offer.ends_on)<clean(a.offer.starts_on)||clean(a.offer.subject).length<3||clean(a.offer.subject).length>180||clean(a.offer.schedule).length<5||clean(a.offer.schedule).length>240||!['credits','classes','meetings'].every((key,i)=>Number.isInteger(a.offer[key])&&a.offer[key]>0&&a.offer[key]<=[24,20,60][i])||(a.offer.deadline&&(!validDate(clean(a.offer.deadline))||clean(a.offer.deadline)<today()||clean(a.offer.deadline)>clean(a.offer.starts_on))))return fail('Lengkapi kembali rincian tawaran sebelum diterbitkan.');
        title='Tawaran mengajar diterbitkan SDM';eventNote=note||'Pelamar dapat meninjau tawaran, menerima, berdiskusi, atau menolak.';
        apply=()=>{a.offerIssued=true;a.offerIssuedAt=at;};
      }else if(action==='reply-offer'){
        if(!recommendationReceived(c))return fail('Diskusi tawaran menunggu rekomendasi Kaprodi diterima SDM.');
        if(!a.offerIssued||a.offerResponse!=='discuss')return fail('Tanggapan SDM hanya tersedia saat pelamar mengajukan diskusi tawaran.');
        if(!requireNote())return fail('Tuliskan tanggapan diskusi minimal 8 karakter.');
        title='Diskusi tawaran ditanggapi SDM';
        apply=()=>{a.offerDiscussionReply={note,at};a.offerDiscussionResolved=true;a.offerResponse=null;};
      }else if(action==='admin'){
        if(!recommendationReceived(c))return fail('Administrasi akhir menunggu rekomendasi Kaprodi diterima SDM.');
        if(!approved(a,'honor')||!a.offerIssued||a.offerResponse!=='accept'||!a.adminSubmitted||!a.contract)return fail('Verifikasi akhir menunggu tawaran diterima dan perjanjian dikirim pelamar.');
        if(approved(a,'administrative')||approved(a,'assignment'))return fail('Administrasi akhir sudah diverifikasi.');
        if(!values.confirmed)return fail('Konfirmasikan pemeriksaan perjanjian dan administrasi akhir.');
        if(!['approved','revision'].includes(values.outcome))return fail('Pilih hasil verifikasi administrasi akhir.');
        if(values.outcome==='revision'&&!requireNote())return fail('Tuliskan alasan perbaikan minimal 8 karakter.');
        const deadline=clean(values.deadline);if(deadline&&(!validDate(deadline)||deadline<today()))return fail('Batas perbaikan harus tanggal valid mulai hari ini.');
        title=values.outcome==='approved'?'Administrasi akhir diverifikasi SDM':'Perbaikan administrasi akhir diminta SDM';eventNote=note||'Perjanjian dan kelengkapan administrasi telah diverifikasi.';
        apply=()=>{record('administrative',values.outcome,eventNote);a.sdmAdminReview={status:values.outcome,note:eventNote,at};a.adminVerified=values.outcome==='approved';if(values.outcome==='revision'){a.stage='revision';a.revisionOwner='sdm';a.revisionKey='administrative';a.revisionNote=eventNote;a.revisionDeadline=deadline||null;a.revisionSubmitted=false;delete a.revisionFile;}};
      }else if(action==='assignment-approval'){
        if(!recommendationReceived(c))return fail('Pengesahan penugasan menunggu rekomendasi Kaprodi diterima SDM.');
        if(!approved(a,'administrative')||!a.adminVerified||a.offerResponse!=='accept')return fail('Pengesahan penugasan menunggu verifikasi administrasi akhir.');
        if(approved(a,'assignment'))return fail('Pengesahan penugasan sudah dicatat.');
        if(!requireRef())return fail('Isi referensi pengesahan penugasan 4–120 karakter.');
        title='Pengesahan penugasan fakultas dicatat SDM';actor='Pimpinan fakultas · dicatat SDM';eventNote='Referensi '+ref+'. '+(note||'Penugasan disahkan setelah seluruh persetujuan lengkap.');
        apply=()=>{record('assignment','approved',eventNote);a.assignmentApproval={reference:ref,note,at};};
      }else if(action==='issue-assignment'){
        if(a.assignmentIssued)return fail('Surat penugasan sudah diterbitkan.');
        if(!recommendationReceived(c)||!keys.every(key=>approved(a,key))||!a.adminVerified||a.offerResponse!=='accept')return fail('Penugasan hanya dapat diterbitkan setelah seluruh persetujuan, penerimaan rekomendasi SDM, dan administrasi selesai.');
        const file=values.assignmentFile;
        if(typeof File==='undefined'||!(file instanceof File)||!/\.pdf$/i.test(file.name)||(file.type&&file.type!=='application/pdf')||file.size<=0||file.size>10*1024*1024)return fail('Unggah surat penugasan PDF berukuran maksimal 10 MB.');
        if(!requireRef())return fail('Isi nomor surat penugasan 4–120 karakter.');
        title='Penugasan dosen LB diterbitkan SDM';eventNote='Nomor surat '+ref+'. '+(note||'Sembilan persetujuan selesai. Pelamar diterima sebagai dosen LB.');
        apply=()=>{a.assignmentFile={name:file.name,file,isDemo:false};a.assignmentReference=ref;a.assignmentIssued=true;a.assignmentIssuedAt=at;};
      }else return fail('Tindakan SDM tidak dikenali.');
      apply();historyEvent(a,title,actor,eventNote,at);syncWorkflowStage(a);
      return {ok:true,candidate:c,action,title,phase:phase(c)};
    }
    return {act,stage,phase};
  };
})();
