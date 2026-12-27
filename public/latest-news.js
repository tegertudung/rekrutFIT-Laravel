/* In-site news for the recruitment preview; no browser push permission is used. */
(() => {
  'use strict';
  window.createLatestNews = api => {
    const {data,icon,esc,formatDate} = api;
    const dialog = document.getElementById('latest-news-dialog');
    const preferenceKey = 'fit-careers-news-preferences-v1';
    const sessionKey = 'fit-careers-news-seen-v1';
    const readIds = new Set();
    const shownRevisions = new Set();
    let hiddenRevision = '',tab = 'vacancies';
    try {
      const stored = JSON.parse(window.localStorage.getItem(preferenceKey)||'{}');
      if(Array.isArray(stored?.read))stored.read.filter(id=>typeof id==='string').slice(-100).forEach(id=>readIds.add(id));
      if(typeof stored?.hiddenRevision==='string')hiddenRevision=stored.hiddenRevision;
    } catch {}
    try { const seen=window.sessionStorage.getItem(sessionKey);if(seen)shownRevisions.add(seen); } catch {}
    const vacancies = () => [...api.openings()].sort((a,b)=>String(b.publishedAt).localeCompare(String(a.publishedAt))).slice(0,4).map(job=>({
      ...job,type:'vacancy',route:'lowongan-'+job.id,actionLabel:'Lihat detail'
    }));
    const information = () => (data.announcements||[]).map(item=>({...item,type:'info'}));
    const items = () => [...vacancies(),...information()];
    const itemKey = item => JSON.stringify([item.type,item.id,item.publishedAt,item.title,item.summary||'',item.deadline||'']);
    const revision = () => JSON.stringify(items().map(itemKey));
    const unread = () => items().filter(item=>!readIds.has(itemKey(item))).length;
    function savePreferences(){
      try {window.localStorage.setItem(preferenceKey,JSON.stringify({read:[...readIds].slice(-100),hiddenRevision}));} catch {}
    }
    function rememberShown(){
      const current=revision();shownRevisions.add(current);
      try {window.sessionStorage.setItem(sessionKey,current);} catch {}
    }
    function rememberHidden(){
      if(dialog?.querySelector('[data-news-hide]')?.checked){hiddenRevision=revision();savePreferences();}
      rememberShown();
    }
    function button(compact=false){
      const count=unread();
      return `<button type="button" class="${compact?'latest-news-entry':'icon-btn latest-news-trigger'}" data-action="news-open" aria-label="Buka info terbaru${count?' · '+count+' belum dibaca':''}" aria-haspopup="dialog" aria-controls="latest-news-dialog">${icon('bell',compact?15:19)}${compact?'<span>Info terbaru</span>':''}<span class="latest-news-badge" data-news-count ${count?'':'hidden'} aria-hidden="true">${count}</span></button>`;
    }
    function updateBadges(){
      const count=unread();
      document.querySelectorAll('[data-news-count]').forEach(node=>{node.textContent=String(count);node.hidden=count===0;});
      document.querySelectorAll('[data-action="news-open"]').forEach(node=>node.setAttribute('aria-label','Buka info terbaru'+(count?' · '+count+' belum dibaca':'')));
    }
    function card(item){
      const isNew=!readIds.has(itemKey(item));
      if(item.type==='vacancy')return `<article class="latest-news-card program-theme" data-program-theme="${esc(item.cardTheme||'default')}">
        <span class="latest-news-card-icon">${icon('briefcase-business',20)}</span>
        <div class="latest-news-card-body"><div class="latest-news-card-meta"><small>${esc(item.shortLabel||item.displayLabel)}</small>${isNew?'<span class="latest-news-new">Baru</span>':''}</div><h3>${esc(item.title)}</h3><p>${esc(item.officialName)}</p><div class="latest-news-card-facts"><span>${icon('users-round',13)}${esc(item.quota)} dosen</span><button type="button" data-action="open-calendar" data-job="${esc(item.id)}" aria-label="Buka kalender untuk ${esc(item.title)}">${icon('calendar-days',13)}Batas: ${formatDate(item.deadline)}</button></div><button type="button" data-action="news-view" data-id="${esc(itemKey(item))}">Lihat detail ${icon('arrow-up-right',14)}</button></div>
      </article>`;
      return `<article class="latest-news-card latest-news-info"><span class="latest-news-card-icon">${icon(item.icon||'info',20)}</span><div class="latest-news-card-body"><div class="latest-news-card-meta"><small>Informasi rekrutmen · ${formatDate(item.publishedAt)}</small>${isNew?'<span class="latest-news-new">Baru</span>':''}</div><h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p><button type="button" data-action="news-view" data-id="${esc(itemKey(item))}">${esc(item.actionLabel||'Lihat informasi')} ${icon('arrow-up-right',14)}</button></div></article>`;
    }
    function markup(){
      const jobs=vacancies(),infos=information(),list=tab==='vacancies'?jobs:infos;
      return `<div class="latest-news-inner"><header class="latest-news-heading"><span class="latest-news-symbol">${icon('bell-ring',24)}</span><div><span class="latest-news-eyebrow">${esc(api.brandName?.()||data.brand?.title||'rekrutFIT')}</span><h2 id="latest-news-title" tabindex="-1">Info terbaru</h2><p id="latest-news-description">Lowongan dan informasi rekrutmen, dalam satu tempat.</p></div><button type="button" class="latest-news-close" data-action="news-close" aria-label="Tutup info terbaru">${icon('x',20)}</button></header>
        <div class="latest-news-tabs" role="tablist" aria-label="Jenis pembaruan">${[['vacancies','Lowongan terbaru',jobs.length],['info','Informasi',infos.length]].map(([id,label,count])=>`<button type="button" id="news-tab-${id}" role="tab" data-action="news-tab" data-tab="${id}" aria-selected="${tab===id}" aria-controls="latest-news-panel" tabindex="${tab===id?0:-1}">${label}<span>${count}</span></button>`).join('')}</div>
        <section class="latest-news-panel" id="latest-news-panel" role="tabpanel" aria-labelledby="news-tab-${tab}"><div class="latest-news-section-title"><p>${tab==='vacancies'?'Peluang mengajar dari Program Studi FIT.':'Panduan dan informasi untuk perjalanan Anda.'}</p><button type="button" data-action="news-read-all" ${unread()?'':'disabled'}>${unread()?'Tandai dibaca':'Sudah dibaca'}</button></div><div class="latest-news-list">${list.length?list.map(card).join(''):'<p class="latest-news-empty">Belum ada pembaruan untuk kategori ini.</p>'}</div></section>
        <footer class="latest-news-footer"><label><input type="checkbox" data-news-hide><span>Jangan tampilkan lagi untuk pembaruan ini</span></label><div><span>Data dan informasi contoh · Pratinjau</span><div class="latest-news-footer-actions"><button type="button" data-action="news-all-vacancies">Semua lowongan ${icon('arrow-right',15)}</button><button type="button" class="latest-news-done" data-action="news-close">Tutup</button></div></div></footer></div>`;
    }
    function draw(focusSelector){
      if(!dialog)return;
      const checked=dialog.querySelector('[data-news-hide]')?.checked||false;
      dialog.innerHTML=markup();
      const option=dialog.querySelector('[data-news-hide]');if(option)option.checked=checked;
      api.refreshIcons();
      if(focusSelector)dialog.querySelector(focusSelector)?.focus();
    }
    function open(){
      if(!dialog)return false;
      if(dialog.open)return true;
      if(document.querySelector('dialog[open]'))return false;
      tab=vacancies().some(item=>!readIds.has(itemKey(item)))?'vacancies':information().some(item=>!readIds.has(itemKey(item)))?'info':'vacancies';dialog.innerHTML='';draw();
      dialog.showModal();rememberShown();
      dialog.querySelector('#latest-news-title')?.focus();
      return true;
    }
    function close(){
      if(!dialog?.open)return;
      rememberHidden();dialog.close();updateBadges();
    }
    function maybeShow(route){
      if(!['home','dashboard','lowongan','programs'].includes(route)||!items().length||!unread())return false;
      const current=revision();
      if(current===hiddenRevision||shownRevisions.has(current))return false;
      return open();
    }
    function selectTab(next){
      if(!['vacancies','info'].includes(next))return;
      tab=next;draw('#news-tab-'+tab);
    }
    function markAllRead(){
      items().forEach(item=>readIds.add(itemKey(item)));savePreferences();updateBadges();draw('#news-tab-'+tab);
    }
    function viewItem(key){
      const item=items().find(item=>itemKey(item)===key);if(!item)return;
      readIds.add(itemKey(item));savePreferences();close();api.go(item.route);
    }
    dialog?.addEventListener('cancel',()=>{rememberHidden();updateBadges();});
    dialog?.addEventListener('click',event=>{if(event.target===dialog)close();});
    dialog?.addEventListener('keydown',event=>{
      if(!event.target.matches('[role="tab"]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();selectTab(event.key==='Home'?'vacancies':event.key==='End'?'info':tab==='vacancies'?'info':'vacancies');
    });
    return {button,open,close,maybeShow,selectTab,markAllRead,viewItem,unread,allVacancies:()=>{close();api.go('lowongan');}};
  };
})();
