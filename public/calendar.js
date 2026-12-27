/* Monthly recruitment calendar. Dates use the campus time zone (WIB). */
(() => {
  'use strict';
  window.createRecruitmentCalendar = api => {
    const dialog = document.getElementById('recruitment-calendar');
    const {esc,icon} = api;
    const monthFormat = new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric',timeZone:'UTC'});
    const dayFormat = new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    let year,month,selected,jobId=null,previousFocus=null;

    function today(){
      const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(api.now?.()||new Date());
      const values = Object.fromEntries(parts.map(part=>[part.type,part.value]));
      return `${values.year}-${values.month}-${values.day}`;
    }
    function parse(key){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(key||''))return null;
      const date=new Date(key+'T12:00:00Z');
      return Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==key?null:date;
    }
    const keyOf=date=>date.toISOString().slice(0,10);
    const jobs=()=>api.openings().filter(job=>!jobId||String(job.id)===jobId);
    function events(){
      const result=[];
      jobs().forEach(job=>{
        if(parse(job.publishedAt))result.push({date:job.publishedAt,label:'Pembukaan lamaran',kind:'opening',jobId:job.id,title:job.title,isDemo:job.isDemo});
        if(parse(job.deadline))result.push({date:job.deadline,label:'Batas lamaran',kind:'deadline',jobId:job.id,title:job.title,isDemo:job.isDemo});
      });
      (api.extraEvents?.()||[]).filter(event=>(!jobId||event.jobId===jobId)&&parse(event.date)).forEach(event=>result.push(event));
      return result.sort((a,b)=>a.date.localeCompare(b.date));
    }
    function displayMonth(key){
      const date=parse(key);if(!date)return;
      year=date.getUTCFullYear();month=date.getUTCMonth();selected=key;
    }
    function dayButton(date,allEvents){
      const key=keyOf(date),isToday=key===today(),isSelected=key===selected;
      const dayEvents=allEvents.filter(event=>event.date===key);
      const kinds=[...new Set(dayEvents.map(event=>event.kind))];
      const label=dayFormat.format(date)+(isToday?', hari ini':'')+(dayEvents.length?`, ${dayEvents.length} agenda`:'');
      return `<button type="button" class="calendar-day${date.getUTCMonth()!==month?' other-month':''}${isSelected?' selected':''}${isToday?' today':''}" data-calendar-date="${key}" aria-label="${esc(label)}" aria-pressed="${isSelected}"${isToday?' aria-current="date"':''}><span>${date.getUTCDate()}</span><span class="calendar-dots" aria-hidden="true">${kinds.map(kind=>`<i class="calendar-dot ${esc(kind)}"></i>`).join('')}</span></button>`;
    }
    function render(focusSelector){
      if(!dialog)return;
      const allEvents=events(),job=jobId?jobs()[0]:null;
      const first=new Date(Date.UTC(year,month,1));
      const start=new Date(Date.UTC(year,month,1-(first.getUTCDay()+6)%7));
      const days=Array.from({length:42},(_,index)=>new Date(start.getTime()+index*86400000));
      const selectedEvents=allEvents.filter(event=>event.date===selected);
      const deadline=job?.deadline&&parse(job.deadline);
      dialog.innerHTML=`<div class="recruitment-calendar-inner">
        <header class="calendar-heading"><span class="calendar-symbol">${icon('calendar-days',24)}</span><div><span class="calendar-eyebrow">rekrutFIT</span><h2 id="recruitment-calendar-title">Kalender rekrutmen</h2></div><button type="button" class="calendar-close" data-calendar-action="close" aria-label="Tutup kalender">${icon('x',20)}</button></header>
        <p class="calendar-description" id="recruitment-calendar-description">${job?esc(job.title):'Lihat periode lowongan dan jadwal seleksi Anda.'}</p>
        <div class="calendar-toolbar"><h3 id="recruitment-calendar-month" aria-live="polite">${monthFormat.format(first)}</h3><div><button type="button" class="calendar-today-button" data-calendar-action="today">Hari ini</button><button type="button" class="calendar-arrow" data-calendar-action="previous" aria-label="Bulan sebelumnya">${icon('chevron-left',18)}</button><button type="button" class="calendar-arrow" data-calendar-action="next" aria-label="Bulan berikutnya">${icon('chevron-right',18)}</button></div></div>
        <div class="calendar-weekdays" aria-hidden="true">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(day=>`<span>${day}</span>`).join('')}</div>
        <div class="calendar-grid" role="group" aria-labelledby="recruitment-calendar-month">${days.map(date=>dayButton(date,allEvents)).join('')}</div>
        <div class="calendar-legend"><span><i class="calendar-dot today-dot"></i>Hari ini</span><span><i class="calendar-dot deadline"></i>Batas lamaran</span><span><i class="calendar-dot opening"></i>Dibuka</span><span><i class="calendar-dot selection"></i>Seleksi</span></div>
        ${deadline?`<button type="button" class="calendar-deadline-link" data-calendar-action="deadline">${icon('flag',15)}Lihat batas lamaran · ${new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(deadline)}${icon('arrow-right',15)}</button>`:''}
        <section class="calendar-agenda" aria-live="polite"><h3>${dayFormat.format(parse(selected))}</h3>${selectedEvents.length?selectedEvents.map(event=>`<article class="calendar-event"><span class="calendar-event-icon ${esc(event.kind)}">${icon(event.kind==='selection'?'presentation':event.kind==='deadline'?'flag':'briefcase-business',18)}</span><div><strong>${esc(event.label)}${event.time?' · '+esc(event.time)+' WIB':''}</strong><a href="#/lowongan-${esc(event.jobId)}" data-calendar-action="navigate">${esc(event.title)}</a>${event.isDemo?'<small>Jadwal contoh</small>':''}</div></article>`).join(''):'<p class="calendar-empty">Belum ada agenda rekrutmen pada tanggal ini. Pilih tanggal bertanda untuk melihat jadwalnya.</p>'}</section>
        <footer class="calendar-footer"><span>Zona waktu: WIB (Asia/Jakarta)</span><button type="button" data-calendar-action="close">Selesai</button></footer>
      </div>`;
      api.refreshIcons?.();
      if(focusSelector)dialog.querySelector(focusSelector)?.focus();
    }
    function open(id){
      if(!dialog)return false;
      jobId=id&&api.openings().some(job=>String(job.id)===String(id))?String(id):null;
      previousFocus=document.activeElement;
      displayMonth(today());render();
      if(!dialog.open)dialog.showModal();
      dialog.querySelector('[data-calendar-action="today"]')?.focus();
      return true;
    }
    function close(){if(dialog?.open)dialog.close();}
    function moveMonth(direction){
      const date=new Date(Date.UTC(year,month+direction,1));
      year=date.getUTCFullYear();month=date.getUTCMonth();selected=keyOf(date);
      render(`[data-calendar-action="${direction<0?'previous':'next'}"]`);
    }
    function goToday(){displayMonth(today());render('[data-calendar-action="today"]');}
    function selectDate(key){if(!parse(key))return;displayMonth(key);render(`[data-calendar-date="${key}"]`);}
    function showDeadline(){const job=jobs().find(job=>String(job.id)===jobId);if(job?.deadline)selectDate(job.deadline);}
    dialog?.addEventListener('click',event=>{
      if(event.target===dialog){close();return;}
      const day=event.target.closest('[data-calendar-date]');if(day){selectDate(day.dataset.calendarDate);return;}
      const action=event.target.closest('[data-calendar-action]')?.dataset.calendarAction;
      if(action==='close'||action==='navigate')close();
      else if(action==='previous')moveMonth(-1);
      else if(action==='next')moveMonth(1);
      else if(action==='today')goToday();
      else if(action==='deadline')showDeadline();
    });
    dialog?.addEventListener('keydown',event=>{
      const key=event.target.closest('[data-calendar-date]')?.dataset.calendarDate;
      if(!key||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key))return;
      event.preventDefault();
      if(event.key==='PageUp'||event.key==='PageDown'){moveMonth(event.key==='PageUp'?-1:1);return;}
      const date=parse(key),weekday=(date.getUTCDay()+6)%7;
      const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday}[event.key];
      date.setUTCDate(date.getUTCDate()+offset);selectDate(keyOf(date));
    });
    dialog?.addEventListener('close',()=>{if(previousFocus?.isConnected)previousFocus.focus();});
    return {open,close,moveMonth,goToday,selectDate,showDeadline};
  };
})();
