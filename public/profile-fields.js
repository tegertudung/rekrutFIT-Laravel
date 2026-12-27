/* Structured education history; latest-degree uploads and eligibility stay separate. */
(() => {
  'use strict';
  window.createApplicantProfileFields = ({field,esc,educationOptions}) => {
    const history = profile => {
      const rows=Array.isArray(profile.educationHistory)?profile.educationHistory:[];
      const lower=rows.find(row=>['D3','S1'].includes(row.level))||{};
      const masters=rows.find(row=>row.level==='S2')||{};
      const highestIsS2=/^S2\b/.test(profile.education||'');
      return [{level:lower.level||'S1',institution:lower.institution||'',program:lower.program||'',graduationYear:lower.graduationYear||''},{level:'S2',institution:masters.institution||(highestIsS2?profile.institution:'')||'',program:masters.program||(highestIsS2?profile.major:'')||'',graduationYear:masters.graduationYear||''}];
    };
    const yearField=(name,value)=>field('Tahun lulus',name,value,{placeholder:'Contoh: 2024',extra:'inputmode="numeric" pattern="[0-9]{4}" maxlength="4"',hint:'Empat digit tahun; boleh dilengkapi bertahap.'});
    function edit(profile){
      const [lower,masters]=history(profile),doctoral=/^S3\b/.test(profile.education||'');
      return `<section class="profile-section education-history"><h3>Pendidikan & riwayat studi</h3>${field('Pendidikan terakhir','education',profile.education,{options:educationOptions,required:true,hint:'Pendidikan terakhir tetap menentukan kesesuaian lowongan. Minimal S2 — Magister.'})}${doctoral?`<div class="education-history-row"><h4>Pendidikan terakhir S3</h4><div class="field-grid">${field('Perguruan tinggi S3','institution',profile.institution,{placeholder:'Nama perguruan tinggi'})}${field('Program studi S3','major',profile.major,{placeholder:'Nama program studi'})}</div></div>`:''}<div class="education-history-row"><h4>Riwayat D3 / S1</h4><div class="field-grid">${field('Jenjang pendidikan','eduLowerLevel',lower.level,{options:['D3','S1']})}${yearField('eduLowerYear',lower.graduationYear)}${field('Perguruan tinggi D3 / S1','eduLowerInstitution',lower.institution,{placeholder:'Nama perguruan tinggi'})}${field('Program studi D3 / S1','eduLowerProgram',lower.program,{placeholder:'Nama program studi'})}</div></div><div class="education-history-row"><h4>Riwayat S2 — Magister</h4><div class="field-grid">${field('Perguruan tinggi S2',doctoral?'eduS2Institution':'institution',doctoral?masters.institution:profile.institution||masters.institution,{placeholder:'Nama perguruan tinggi'})}${field('Program studi S2',doctoral?'eduS2Program':'major',doctoral?masters.program:profile.major||masters.program,{placeholder:'Nama program studi'})}${yearField('eduS2Year',masters.graduationYear)}</div></div><p class="small muted">Riwayat D3 / S1 dan S2 dicatat sebagai informasi profil. Unggahan ijazah dan transkrip tetap untuk pendidikan terakhir; tidak perlu mengunggah ulang ijazah jenjang sebelumnya.</p></section>`;
    }
    function capture(values,previous){
      const [lower,masters]=history(previous),doctoral=/^S3\b/.test(previous.education||values.education||'');
      const value=(key,fallback)=>values[key]===undefined?fallback:String(values[key]).trim();
      return [{level:['D3','S1'].includes(values.eduLowerLevel)?values.eduLowerLevel:lower.level,institution:value('eduLowerInstitution',lower.institution),program:value('eduLowerProgram',lower.program),graduationYear:value('eduLowerYear',lower.graduationYear)},{level:'S2',institution:value(doctoral?'eduS2Institution':'institution',masters.institution),program:value(doctoral?'eduS2Program':'major',masters.program),graduationYear:value('eduS2Year',masters.graduationYear)}];
    }
    function summary(profile){
      return `<section class="card education-history-summary"><h2>Riwayat pendidikan</h2><div class="education-history-cards">${history(profile).map(row=>`<article><span>${row.level==='S2'?'S2 — Magister':row.level}</span><h3>${esc(row.institution||'Perguruan tinggi belum diisi')}</h3><p>${esc(row.program||'Program studi belum diisi')}</p><small>Tahun lulus: ${esc(row.graduationYear||'Belum diisi')}</small></article>`).join('')}</div></section>`;
    }
    return {history,edit,capture,summary};
  };
})();
