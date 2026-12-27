/* SDM reviews incoming applications and handles PKS / lecturer-code follow-up. */
(() => {
  'use strict';
  window.createSDMPortal = api => {
    const {icon,esc,view,shell,panel,heading,badge,avatar,all,find,jobOf,shortJob} = api;
    const brandMark = 'assets/sdm-fit-buku.svg';
    const currentFlow=api.currentFlow;
    const isCurrent=c=>!!currentFlow?.isCurrent(c);
    const isDirect=c=>c?.workflow?.processVersion===3;
    const directMode=()=>window.FIT_DIRECT_RECRUITMENT||active().some(isDirect);
    const policy=window.FIT_APPLICANT_POLICY;
    const jadChoice=c=>c.workflow.applicant?.jadDocumentChoice??c.jadDocumentChoice;
    const requiresJad=c=>{const choice=jadChoice(c);return choice==='yes'||choice!=='no'&&policy.requiresJad(c.workflow.applicant?.jad||c.jad);};
    const steps=()=>policy?.steps||[];
    const projection=c=>policy.projection(c.workflow,jobOf(c)?.programId);
    const onboarding=c=>policy.onboarding(c.workflow);
    const info=c=>isCurrent(c)?currentFlow.info(c):{phase:'archive',label:'Arsip alur sebelumnya',owner:'Arsip',instructions:'Rekaman ini ditampilkan untuk dibaca. Tindakan seleksi tidak dilakukan melalui Portal SDM.',publicIndex:0};
    const phase=c=>info(c).phase;
    const active=()=>all().filter(isCurrent);
    const archived=()=>all().filter(c=>!isCurrent(c));
    const terminal=c=>isCurrent(c)&&projection(c).terminal;
    const administrationChecks=[['cv','CV lengkap dan terbaca'],['ijazah','Ijazah terakhir lengkap dan terbaca'],['transkrip','Transkrip nilai lengkap dan terbaca'],['ktp','KTP lengkap dan terbaca'],['suratLamaran','Surat lamaran sesuai lowongan dan terbaca'],['toefl','Sertifikat TOEFL lengkap dan terbaca'],['pasFoto','Pas foto berlatar merah sesuai persyaratan'],['qualification','Kelengkapan persyaratan administrasi lowongan']];
    const canReview=c=>isCurrent(c)&&phase(c)==='administration'&&info(c).owner==='SDM FIT';
    const codeSent=c=>!!(onboarding(c).lecturerCodeNotified||onboarding(c).activationNotified);
    const needsSdm=c=>isDirect(c)?canReview(c)||phase(c)==='accepted'&&!codeSent(c):isCurrent(c)&&!terminal(c)&&info(c).owner==='SDM FIT';
    const nextAction=c=>{
      if(canReview(c))return 'Periksa berkas';
      if(phase(c)==='revision')return 'Lihat catatan perbaikan';
      if(isDirect(c)&&phase(c)==='accepted')return codeSent(c)?'Lihat kode dosen':!onboarding(c).pksNotified?'Kirim info PKS':'Kirim info kode dosen';
      return 'Lihat detail';
    };
    const forwarded=c=>isCurrent(c)&&!!(isDirect(c)?c.workflow.administrationForwardedAt:c.workflow.routing?.toKaprodi?.at);
    const tone=c=>!isCurrent(c)?'slate':needsSdm(c)?'amber':phase(c)==='accepted'?codeSent(c)?'green':'blue':(currentFlow.phases?.[phase(c)]||['','slate'])[1];
    const phaseBadge=c=>badge(info(c).label,tone(c));
    const instructions=c=>info(c).instructions;
    const owner=c=>info(c).owner;
    const detailUrl=c=>'sdm/detail/'+encodeURIComponent(c.id);
    const link=(label,url,secondary=false)=>'<a class="k-btn'+(secondary?' secondary':'')+'" href="#/'+esc(url)+'">'+label+'</a>';
    const scope=()=>view.sdmProgram==='all'?'seluruh Program Studi':api.prodi().displayLabel;
    const note=(title,text,tone='')=>'<div class="sdm-note '+tone+'">'+icon(tone==='success'?'circle-check':tone==='warn'?'circle-alert':'info',19)+'<div><strong>'+esc(title)+'</strong><p>'+esc(text)+'</p></div></div>';
    const empty=(title,text)=>'<div class="k-empty">'+icon('inbox',30)+'<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p></div>';
    const field=(label,name,value='',opts={})=>'<label class="k-field"><span>'+esc(label)+'</span>'+(opts.textarea?'<textarea name="'+esc(name)+'" rows="3" maxlength="1500" '+(opts.required?'required':'')+'>'+esc(value)+'</textarea>':opts.options?'<select name="'+esc(name)+'" '+(opts.required?'required':'')+'>'+opts.options.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input type="'+esc(opts.type||'text')+'" name="'+esc(name)+'" value="'+esc(value)+'" '+(opts.required?'required':'')+(opts.extra?' '+opts.extra:'')+'>')+(opts.hint?'<small>'+esc(opts.hint)+'</small>':'')+'</label>';
    const queueFor=key=>key==='administrasi'?'administration':key==='arsip'?'archive':key==='pelamar'?'all':key==='tawaran'?'pks':key==='penugasan'?'lecturer-code':['dari-kaprodi','keputusan'].includes(key)?'results':'monitor';
    function row(c){
      return '<tr data-candidate="'+esc(c.id)+'"><td><a class="k-person" href="#/'+detailUrl(c)+'">'+avatar(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+esc(c.email)+'</small></span></a></td><td><strong>'+esc(jobOf(c)?.title||shortJob(c))+'</strong><small class="k-subtext">'+esc(jobOf(c)?.officialName||'')+'</small></td><td>'+phaseBadge(c)+'</td><td><a class="k-row-action '+(needsSdm(c)?'primary':'')+'" href="#/'+detailUrl(c)+'">'+esc(nextAction(c))+icon('chevron-right',14)+'</a></td></tr>';
    }
    const resultLabels = {approved: 'Lolos', held: 'Cadangan', rejected: 'Tidak lolos', referred: 'Direkomendasikan ke prodi lain'};
    const resultTones = {approved: 'green', held: 'amber', rejected: 'red', referred: 'blue'};
    function resultOutcome(c) {
      if (isDirect(c)) return c.workflow.microteachingResult?.outcome;
      return c.workflow.selectionOutcome || {accepted: 'approved', held: 'held', rejected: 'rejected'}[phase(c)];
    }
    function resultScore(record) {
      if (policy.microRubric) return policy.microRubric.scoreText(record);
      const value = record?.total;
      if (value == null || value === '' || !Number.isFinite(Number(value))) return '—';
      return Number(value).toLocaleString('id-ID', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' / 100';
    }
    function resultRow(c) {
      const a = c.workflow, job = jobOf(c), outcome = resultOutcome(c);
      const assessment = isDirect(c) ? a.microteachingResult : a.kaprodiAssessment;
      const url = '#/' + detailUrl(c);
      const program = window.FIT_DATA?.programs?.find(p => p.id === job?.programId);
      return `<tr data-candidate="${esc(c.id)}"><td><a class="k-person" href="${url}">${avatar(c)}<span>
        <strong>${esc(c.name)}</strong><small>${esc([shortJob(c), program?.shortLabel || job?.officialName].filter(Boolean).join(' · '))}</small>
        </span></a></td><td data-label="Hasil">${badge(resultLabels[outcome] || 'Belum tersedia', resultTones[outcome])}</td>
        <td class="fit-result-score-cell" data-label="Nilai akhir">${esc(resultScore(assessment))}</td>
        <td><a class="k-row-action" href="${url}">Lihat hasil</a></td></tr>`;
    }
    function table(list, results = false) {
      if (!list.length) return results ? empty('Tidak ada hasil yang cocok', 'Hasil akan muncul di sini setelah dikirim Kaprodi. Periksa juga filter yang dipilih.')
        : empty('Tidak ada pelamar', 'Coba kategori atau kata pencarian lain.');
      const headings = results ? ['Pelamar / Lowongan', 'Hasil', 'Nilai akhir'] : ['Pelamar', 'Lowongan / Prodi', 'Status'];
      return `<div class="k-table-wrap"><table class="k-table sdm-table sdm-simple-table${results ? ' fit-result-table' : ''}">
        <thead><tr>${headings.map(label => '<th scope="col">' + label + '</th>').join('')}<th scope="col"><span class="sr-only">Tindakan</span></th></tr></thead>
        <tbody>${list.map(results ? resultRow : row).join('')}</tbody></table></div>`;
    }
    const simpleGroup=c=>terminal(c)||isDirect(c)&&codeSent(c)?'finished':needsSdm(c)?'sdm':'kaprodi';
    const hasKaprodiResult=c=>isDirect(c)?c.workflow.microteachingResult?.status==='received':['accepted','held'].includes(phase(c))||phase(c)==='rejected'&&c.workflow.rejectionStage!=='administration';
    function applicants(key='pelamar'){
      const kind = queueFor(key), list = active();
      const grouped = queues(list);
      const base = kind === 'archive' ? archived() :
        ({results: grouped.results, administration: grouped.administration, pks: grouped.pks, 'lecturer-code': grouped.lecturerCode})[kind] || list;
      const f=(view.sdmFilters||{})[key]||{};
      const initial=key==='administrasi'?'sdm':key==='ke-kaprodi'?'kaprodi':'all';
      const groups = kind === 'results' ? [['all', 'Semua'], ['approved', 'Lolos'], ['rejected', 'Tidak lolos']] :
        [['all', 'Semua'], ['sdm', 'Perlu tindakan SDM'], ['kaprodi', 'Dalam proses'], ['finished', 'Selesai']];
      if (kind === 'results' && base.some(c => resultOutcome(c) === 'held')) groups.push(['held', 'Cadangan']);
      if (kind === 'results' && base.some(c => resultOutcome(c) === 'referred')) groups.push(['referred', 'Rekomendasi ke prodi lain']);
      const group=groups.some(([id])=>id===f.group)?f.group:initial,q=String(f.query||'').trim().toLocaleLowerCase('id-ID');
      const groupFor = kind === 'results' ? resultOutcome : simpleGroup;
      const result = base.filter(c => (group === 'all' || groupFor(c) === group) &&
        [c.name, c.email, shortJob(c), jobOf(c)?.officialName].join(' ').toLocaleLowerCase('id-ID').includes(q));
      if (kind === 'results') {
        const receivedAt = c => Date.parse(c.workflow.microteachingResult?.receivedAt || c.workflow.resultPublishedAt) || 0;
        result.sort((a, b) => receivedAt(b) - receivedAt(a) || a.name.localeCompare(b.name, 'id-ID'));
      } else {
        result.sort((a, b) => Number(needsSdm(b)) - Number(needsSdm(a)) ||
          String(b.workflow.submittedAt || '').localeCompare(String(a.workflow.submittedAt || '')) || a.name.localeCompare(b.name, 'id-ID'));
      }
      const tabs=kind==='archive'?'':'<div class="sdm-simple-tabs" aria-label="Filter status pelamar">'+groups.map(([id,label])=>'<button type="button" data-k-action="sdm-applicant-group" data-queue="'+esc(key)+'" data-group="'+id+'" aria-pressed="'+(group===id)+'" class="'+(group===id?'active':'')+'">'+label+'<span>'+base.filter(c=>id==='all'||groupFor(c)===id).length+'</span></button>').join('')+'</div>';
      const tools='<form class="sdm-toolbar sdm-simple-search" data-k-form="sdm-search" data-queue="'+esc(key)+'"><label class="sdm-search">'+icon('search',17)+'<input type="search" name="query" value="'+esc(f.query||'')+'" placeholder="Cari pelamar…" aria-label="Cari pelamar"></label><button class="k-btn secondary" type="submit">Cari</button>'+(q?'<button type="button" class="sdm-clear-search" data-k-action="sdm-reset" data-queue="'+esc(key)+'">Reset</button>':'')+'</form>';
      const title=({results:'Hasil microteaching dari Kaprodi',archive:'Arsip pelamar',administration:'Pemeriksaan administrasi',pks:'Informasi tanda tangan PKS','lecturer-code':'Informasi kode dosen'})[kind]||'Status pelamar';
      const descriptions={
        results:'Lihat hasil microteaching dari Kaprodi. Untuk pelamar yang lolos, sampaikan informasi tanda tangan PKS.',
        administration:'Periksa kelengkapan berkas administrasi pelamar.',
        pks:'Sampaikan informasi tanda tangan PKS kepada pelamar yang lolos microteaching.',
        'lecturer-code':'Sampaikan kode dosen kepada pelamar yang telah menerima informasi tanda tangan PKS.'
      };
      return shell(heading(title,descriptions[kind]||'Pantau tahap setiap pelamar dari pemeriksaan berkas hingga pemberitahuan kode dosen.')+panel('Daftar pelamar','',tabs+tools+table(result,kind==='results')+'<div class="sdm-list-footer"><span>'+result.length+' pelamar ditampilkan</span>'+(archived().length&&kind!=='archive'?'<a href="#/sdm/arsip">Lihat arsip</a>':'')+'</div>'));
    }
    function queues(list) {
      return {
        administration: list.filter(canReview),
        results: list.filter(hasKaprodiResult),
        pks: list.filter(c => phase(c) === 'accepted' && !onboarding(c).pksNotified),
        lecturerCode: list.filter(c => phase(c) === 'accepted' && onboarding(c).pksNotified && !codeSent(c))
      };
    }

    function layout(body, selected, links) {
      const {administration, pks, lecturerCode} = queues(active());
      const total = administration.length + pks.length + lecturerCode.length;
      const updates = [
        ['administrasi', 'files', administration.length, 'lamaran perlu diperiksa'],
        ['tawaran', 'file-pen-line', pks.length, 'pelamar menunggu info PKS'],
        ['penugasan', 'badge-check', lecturerCode.length, 'pelamar menunggu kode dosen']
      ].filter(([, , count]) => count);
      const nav = links.map(([url, symbol, label]) =>
        `<a href="#/${url}" aria-label="${label}"${selected === url ? ' class="active" aria-current="page"' : ''}>${icon(symbol,17)}<span>${label}</span></a>`
      ).join('');
      const program = view.sdmProgram === 'all' ? 'Semua Prodi' : api.prodi().shortLabel || api.prodi().displayLabel;
      const options = api.data.programs.map(p =>
        `<option value="${esc(p.id)}"${p.id === view.sdmProgram ? ' selected' : ''}>${esc(p.displayLabel || p.shortLabel)}</option>`
      ).join('');
      const help = `<button type="button" class="sdm-tool sdm-help" aria-label="Panduan Portal SDM" title="Panduan Portal SDM" aria-haspopup="dialog" data-k-action="sdm-help">${icon('circle-help',20)}</button>`;
      return `<div class="k-app k-sdm sdm-simple sdm-hub">
        <header class="sdm-masthead"><div class="sdm-masthead-inner">
          <a class="sdm-brand-link" href="#/sdm/dashboard" aria-label="Beranda SDM FIT">
            <img class="sdm-brand-logo" src="${brandMark}" width="44" height="44" alt="">
            <span><strong>SDM FIT</strong><small>Fakultas Ilmu Terapan</small></span>
          </a>
          <nav class="sdm-links" aria-label="Navigasi SDM">${nav}</nav>
          <label class="sdm-scope" title="Filter program studi">
            ${icon('layers',17)}<span aria-hidden="true">${esc(program)}</span>${icon('chevron-down',14)}
            <select aria-label="Program studi" data-k-program><option value="all"${view.sdmProgram === 'all' ? ' selected' : ''}>Semua Program Studi</option>${options}</select>
          </label>
          <div class="sdm-tools">${help}
            <details class="account-dropdown sdm-alerts" name="sdm-popovers">
              <summary class="sdm-tool" aria-label="Notifikasi, ${total} tugas SDM" title="Notifikasi">${icon('bell',20)}${total ? '<span class="sdm-dot"></span>' : ''}</summary>
              <div class="sdm-popup"><header><strong>Notifikasi</strong><small>${esc(view.sdmProgram === 'all' ? 'Semua Program Studi' : api.prodi().displayLabel)}</small></header>
                ${updates.length ? updates.map(([url, symbol, count, label]) => `<a href="#/sdm/${url}">${icon(symbol,18)}<span>${count} ${label}</span></a>`).join('') : '<p>Tidak ada tugas yang tertunda.</p>'}
              </div>
            </details>
            <details class="account-dropdown sdm-account" name="sdm-popovers">
              <summary aria-label="Menu akun Tim SDM FIT"><span class="sdm-account-symbol">${icon('user-round',17)}</span><span>Tim SDM FIT</span>${icon('chevron-down',14)}</summary>
              <div class="sdm-popup"><header><strong>Tim SDM FIT</strong><small>${esc(api.accountEmail?.() || 'Akun pratinjau')}</small></header>
                <a href="#/sdm/filosofi-logo">${icon('palette',17)}Filosofi Logo</a>
                <a href="#/sdm/aktivitas">${icon('history',17)}Riwayat aktivitas</a>
                <a href="#/sdm/arsip">${icon('archive',17)}Arsip pelamar</a>
                <button type="button" data-action="logout">${icon('log-out',17)}Keluar dari portal</button>
              </div>
            </details>
            <details class="account-dropdown sdm-compact" name="sdm-popovers">
              <summary class="sdm-tool" aria-label="Menu navigasi SDM">${icon('menu',22)}</summary>
              <nav class="sdm-popup" aria-label="Navigasi SDM seluler">${nav}
                <a href="#/sdm/filosofi-logo">${icon('palette',17)}Filosofi Logo</a>
                <button type="button" aria-haspopup="dialog" data-k-action="sdm-help">${icon('circle-help',17)}Panduan Portal SDM</button>
              </nav>
            </details>
          </div>
        </div></header>
        <div class="k-workspace-main"><main class="k-main" id="main">${body}
          <footer class="k-page-footer"><span>rekrutFIT · Fakultas Ilmu Terapan</span><a href="#/sdm/filosofi-logo">Filosofi Logo</a><span>Data simulasi · Perubahan berlaku selama sesi ini.</span></footer>
        </main></div>
        <dialog class="k-dialog" id="kaprodi-dialog" aria-labelledby="k-dialog-title"></dialog>
      </div>`;
    }

    function logoPage() {
      const colors = [
        ['Biru', 'Kepercayaan', 'Pelamar dapat mengikuti proses seleksi dan melihat hasil tiap tahap.'],
        ['Hijau', 'Pertumbuhan', 'Dosen dan mahasiswa saling belajar untuk mengembangkan keahlian.'],
        ['Kuning', 'Peluang', 'Calon dosen mendapat kesempatan untuk berbagi ilmu di kelas.'],
        ['Merah', 'Tanggung jawab', 'Tim SDM dan program studi bertanggung jawab atas keputusan seleksi.']
      ];
      return shell(`<article class="sdm-philosophy">
        <a class="sdm-home-link" href="#/sdm/dashboard">${icon('layout-dashboard',17)}Kembali ke beranda</a>
        <div class="sdm-logo-story">
          <figure>
            <img src="${brandMark}" width="200" height="200" alt="Sosok manusia dengan kepala kuning dan buku terbuka berwarna hijau, merah, dan biru">
            <figcaption><strong>SDM FIT</strong><span>Fakultas Ilmu Terapan</span></figcaption>
          </figure>
          <div class="sdm-meaning">
            <h1 tabindex="-1">Filosofi Logo SDM FIT</h1>
            <ul class="sdm-colors" aria-label="Makna warna">
              ${colors.map(([color, value, text]) => `<li>
                <span class="sdm-swatch" aria-hidden="true"></span>
                <div><h2>${color} — ${value}</h2><p>${text}</p></div>
              </li>`).join('')}
            </ul>
          </div>
        </div>
      </article>`);
    }

    function showGuide() {
      api.showModal('Panduan Portal SDM', `<div class="k-dialog-body sdm-guide">
        <p>Pilih program studi di menu atas untuk membatasi daftar pelamar dan tugas yang ditampilkan.</p>
        <ol>
          <li><strong>Periksa berkas.</strong> Buka Administrasi, pilih pelamar, lalu centang dokumen yang sesuai. Tulis catatan jika ada berkas yang perlu diperbaiki atau ditolak.</li>
          <li><strong>Pantau seleksi.</strong> Buka Status Pelamar untuk melihat progres dan jadwal. Hasil microteaching yang dikirim Kaprodi tersedia di Hasil dari Kaprodi.</li>
          <li><strong>Tindak lanjuti pelamar yang lolos.</strong> Sampaikan informasi tanda tangan PKS terlebih dahulu, lalu kirim kode dosen.</li>
        </ol>
        <p>Portal ini menggunakan data simulasi. Pesan tidak dikirim ke alamat email pelamar.</p>
      </div>`, true);
    }

    function directDashboard() {
      const list = active();
      const {administration, results, pks, lecturerCode} = queues(list);
      const followUp = [...pks, ...lecturerCode];
      const focus = view.sdmProgram === 'all' ? 'Rekrutmen Dosen Luar Biasa' : api.prodi().displayLabel;
      const slides = [
        {
          category: 'TINDAK LANJUT', symbol: 'file-pen-line',
          title: followUp.length ? `${followUp.length} pelamar lolos menunggu kabar` : 'Pantau hasil seleksi dari Kaprodi',
          copy: pks.length ? 'Sampaikan jadwal dan lokasi tanda tangan PKS kepada pelamar.' :
            lecturerCode.length ? 'Kirim kode dosen setelah informasi tanda tangan PKS diterima.' : 'Buka hasil microteaching untuk melihat nilai dan catatan Kaprodi.',
          link: pks.length ? 'tawaran' : lecturerCode.length ? 'penugasan' : 'dari-kaprodi',
          action: pks.length ? 'Lihat Info PKS' : lecturerCode.length ? 'Lihat Kode Dosen' : 'Lihat Hasil'
        },
        {
          category: 'ADMINISTRASI', symbol: 'clipboard-check',
          title: administration.length ? `${administration.length} lamaran menunggu pemeriksaan` : 'Semua berkas sudah diperiksa',
          copy: administration.length ? 'Pastikan berkas pelamar lengkap sebelum ditinjau Kaprodi.' : 'Pantau perkembangan seleksi dan perbaikan berkas pelamar.',
          link: administration.length ? 'administrasi' : 'pelamar',
          action: administration.length ? 'Periksa Berkas' : 'Lihat Pelamar'
        }
      ];
      const selected = view.sdmSlide ?? (administration.length || !followUp.length ? 1 : 0);
      const cards = [
        ['pelamar', 'purple', 'circle-user-round', 'Data', 'Pelamar', 'Profil dan status lamaran'],
        ['administrasi', 'blue', 'briefcase-business', 'Administrasi', 'Pelamar', `${administration.length} perlu diperiksa`],
        ['dari-kaprodi', 'green', 'file-check', 'Hasil', 'Seleksi', `${results.length} hasil dari Kaprodi`],
        ['aktivitas', 'amber', 'history', 'Riwayat', 'Aktivitas', 'Catatan rekrutmen']
      ];
      const services = [
        ['administrasi', 'amber', 'folder-check', 'Periksa kelengkapan berkas pelamar', 'Administrasi'],
        ['pelamar', 'green', 'users-round', 'Pantau status seleksi pelamar', 'Data pelamar'],
        ['dari-kaprodi', 'purple', 'graduation-cap', 'Lihat hasil microteaching dari Kaprodi', 'Hasil seleksi'],
        ['tawaran', 'blue', 'file-signature', 'Kirim informasi tanda tangan PKS', 'Perjanjian kerja sama'],
        ['penugasan', 'green', 'badge-check', 'Kirim kode dosen kepada pelamar', 'Penugasan']
      ];
      const queuePanel = (title, items, target, more, message) => panel(
        `${title} <span class="sdm-total">${items.length}</span>`, '',
        items.length ? table(items.slice(0, 5)) : `<div class="sdm-no-tasks">${icon('circle-check',19)}${message}</div>`,
        `<a class="sdm-all" href="#/sdm/${target}">${more}</a>`
      );
      return shell(`<div class="sdm-home">
        <section class="sdm-welcome" aria-labelledby="sdm-welcome-title">
          <div class="sdm-greeting"><span>Selamat datang kembali,</span>
            <h1 id="sdm-welcome-title" tabindex="-1">Tim SDM FIT</h1><p>${esc(focus)}</p>
            <div class="sdm-counts">
              <a href="#/sdm/pelamar">${icon('users-round',17)}<span>${list.length} Lamaran Masuk</span></a>
              <a href="#/sdm/administrasi">${icon('file-text',17)}<span>${administration.length} Perlu Diperiksa</span></a>
            </div>
          </div>
          <span class="sdm-watermark" aria-hidden="true">${icon('briefcase',202)}</span>
        </section>
        <section class="sdm-bulletins" aria-label="Informasi rekrutmen" aria-roledescription="karusel">
          <div aria-live="polite" aria-atomic="true">${slides.map((s, i) => `
            <div id="sdm-slide-${i}" class="sdm-slide"${i === selected ? '' : ' hidden'}>
              <span class="sdm-slide-icon">${icon(s.symbol,22)}</span>
              <div class="sdm-slide-copy"><span>${s.category}</span><h2>${s.title}</h2><p>${s.copy}</p></div>
              <a href="#/sdm/${s.link}">${s.action}</a>
              <span class="sdm-watermark" aria-hidden="true">${icon(s.symbol,115)}</span>
            </div>`).join('')}</div>
          <div class="sdm-dots" role="group" aria-label="Pilih informasi">
            ${slides.map((s,i) => `<button type="button" data-k-action="sdm-slide" data-slide="${i}" aria-controls="sdm-slide-${i}" aria-label="${s.category.toLowerCase()}, ${i + 1} dari ${slides.length}" aria-pressed="${selected === i}"><span></span></button>`).join('')}
          </div>
        </section>
        <section aria-labelledby="sdm-dashboard-title">
          <header class="sdm-section-head"><h2 id="sdm-dashboard-title">Dashboard</h2></header>
          <div class="sdm-cards">${cards.map(([url, tone, symbol, first, second, text]) => `
            <a class="sdm-card" data-tone="${tone}" href="#/sdm/${url}">
              <span class="sdm-tile">${icon(symbol,24)}</span><h3>${first} <br>${second}</h3><p>${text}</p>
            </a>`).join('')}</div>
        </section>
        <section class="sdm-services" aria-labelledby="sdm-services-title">
          <header class="sdm-section-head"><h2 id="sdm-services-title">Layanan SDM</h2><span>${services.length} layanan tersedia</span></header>
          <ul>${services.map(([url, tone, symbol, title, category]) => `<li>
            <a href="#/sdm/${url}" class="sdm-service" data-tone="${tone}"><span class="sdm-tile">${icon(symbol,19)}</span>
            <div><h3>${title}</h3><span>${category}</span></div>${icon('chevron-right',17)}</a></li>`).join('')}</ul>
        </section>
        <section class="sdm-queues" aria-labelledby="sdm-queues-title">
          <header class="sdm-section-head"><h2 id="sdm-queues-title">Tugas SDM</h2><span>Data simulasi</span></header>
          ${queuePanel('Lamaran yang perlu diperiksa', administration, 'administrasi', 'Lihat administrasi', 'Belum ada lamaran yang perlu diperiksa.')}
          ${queuePanel('Tindak lanjut pelamar lolos', followUp, 'pelamar', 'Semua pelamar', 'Belum ada informasi PKS atau kode dosen yang perlu dikirim.')}
        </section>
      </div>`);
    }

    function dashboard(){
      if(directMode())return directDashboard();
      const list=active(),pending=list.filter(needsSdm),waiting=list.filter(c=>phase(c)==='revision'&&(c.workflow.revisionOwner==='sdm'||c.workflow.revisionKey==='documents')),sent=list.filter(forwarded);
      const metrics=[['Perlu tindakan SDM',pending.length,'files'],['Menunggu perbaikan',waiting.length,'file-pen-line'],['Diteruskan ke Kaprodi',sent.length,'send']];
      return shell(heading('Dashboard SDM FIT','Kelola administrasi pelamar dan tindak lanjut setelah hasil seleksi Kaprodi.')+'<section class="sdm-simple-metrics" aria-label="Ringkasan administrasi">'+metrics.map(([label,value,i])=>'<article><span class="sdm-stat-icon">'+icon(i,20)+'</span><span><small>'+label+'</small><strong>'+value+'</strong></span></article>').join('')+'</section>'+panel('Perlu tindakan SDM','Periksa berkas dan pantau status pelamar.',pending.length?table(pending.slice(0,5)):empty('Tidak ada tindakan SDM yang tertunda','Pantau proses Kaprodi dan tindak lanjut pelamar melalui menu Pelamar.'),link('Semua pelamar','sdm/pelamar',true))+'<p class="sdm-simple-caption">SDM memeriksa administrasi dan meneruskan pelamar kepada Kaprodi. Setelah hasil lolos diumumkan Kaprodi, SDM memberi informasi tanda tangan PKS, lalu kode dosen.</p>');
    }
    function timeline(c){
      const current=info(c),publicState=projection(c),failed=publicState.rejected,done=publicState.terminal&&!failed;
      return panel('Alur seleksi pelamar','Tahapan yang sama dengan Portal Pelamar.','<div class="k-panel-body"><ol class="cf-timeline">'+steps().map((step,i)=>{const completed=done||i<current.publicIndex,here=!done&&i===current.publicIndex,stopped=failed&&here;return '<li class="'+(completed?'done':stopped?'stopped':here?'current':'')+'" '+(here?'aria-current="step"':'')+'><span aria-hidden="true">'+(completed?icon('check',15):i+1)+'</span><div><strong>'+esc(step.title)+'</strong><p>'+esc(here?current.label:completed?'Selesai':failed?'Tidak dijalankan':'Menunggu tahap sebelumnya')+'</p></div></li>';}).join('')+'</ol></div>');
    }
    function summary(c){
      if(isDirect(c))return directSummary(c);
      const a=c.workflow,review=a.sdmReview,route=a.routing?.toKaprodi;
      const facts=[['Status administrasi',review?{approved:'Disetujui SDM',revision:'Perlu perbaikan',rejected:'Tidak lolos administrasi'}[review.status]||review.status:'Belum diperiksa'],['Tindak lanjut',owner(c)]];
      if(review?.note)facts.push(['Catatan SDM',review.note]);
      if(route?.at)facts.push(['Diteruskan ke Kaprodi',api.formatTime(route.at)]);
      if(a.resultPublishedAt||review?.status==='rejected'&&a.rejectionStage==='administration'){const administrative=a.rejectionStage==='administration';facts.push([administrative?'Hasil administrasi SDM':'Hasil seleksi Kaprodi',administrative?'Tidak lolos administrasi':{approved:'Lolos seleksi',held:'Menunggu keputusan lanjutan',referred:'Direkomendasikan ke prodi lain',rejected:'Tidak lolos seleksi'}[a.selectionOutcome]||'Belum diumumkan']);}
      if(onboarding(c).issued)facts.push(['PKS dari SDM',a.contractTemplate.name]);
      if(onboarding(c).submitted)facts.push(['PKS pelamar',a.contract.name]);
      if(onboarding(c).verified)facts.push(['PKS diverifikasi',api.formatTime(a.contractVerifiedAt)]);
      if(a.lecturerCode)facts.push(['Kode dosen',a.lecturerCode]);
      return panel('Ringkasan administrasi','','<div class="k-panel-body"><dl class="sdm-summary">'+facts.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value||'Belum tersedia')+'</dd></div>').join('')+'</dl></div>');
    }
    function appointmentLabel(notification){
      const instant=Date.parse((notification?.date||'')+'T'+(notification?.time||'')+':00+07:00');
      return Number.isFinite(instant)?new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(instant))+' WIB':'';
    }
    function directSummary(c){
      const a=c.workflow,pks=a.pksNotification,lecturerCode=a.lecturerCodeNotification,review=a.sdmReview||(a.administrationReview?{...a.administrationReview,status:a.administrationReview.outcome}:null);
      const facts=[['Status administrasi',review?{approved:'Lolos administrasi',revision:'Perlu perbaikan berkas',rejected:'Tidak lolos administrasi',pending:'Menunggu pemeriksaan SDM'}[review.status]||review.status:'Menunggu pemeriksaan SDM'],['Tindak lanjut',codeSent(c)?'Kode dosen telah disampaikan':owner(c)]];
      if(a.submittedAt)facts.push(['Lamaran diterima SDM & Kaprodi',api.formatTime(a.submittedAt)]);
      if(review?.at)facts.push(['Diperiksa SDM',api.formatTime(review.at)]);
      if(review?.note)facts.push(['Catatan pemeriksaan SDM',review.note]);
      if(a.selectionOutcome)facts.push(['Hasil microteaching Kaprodi',{approved:'Lolos',held:'Menunggu keputusan lanjutan',rejected:'Tidak lolos',referred:'Direkomendasikan ke prodi lain'}[a.selectionOutcome]||'Belum diterbitkan']);
      if(pks){
        if(appointmentLabel(pks))facts.push(['Tanda tangan PKS',appointmentLabel(pks)]);
        if(pks.location)facts.push(['Lokasi PKS',pks.location]);
        if(pks.note)facts.push(['Informasi tanda tangan PKS',pks.note]);
        facts.push(['Notifikasi PKS dikirim',api.formatTime(pks.at)]);
      }
      if(codeSent(c)&&lecturerCode){facts.push(['Kode dosen',lecturerCode.lecturerCode||lecturerCode.code],['Kode dosen dikirim',api.formatTime(lecturerCode.at)]);if(lecturerCode.note)facts.push(['Pesan SDM',lecturerCode.note]);}
      return panel('Ringkasan administrasi & tindak lanjut','','<div class="k-panel-body"><dl class="sdm-summary">'+facts.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value||'Belum tersedia')+'</dd></div>').join('')+'</dl></div>');
    }
    function reviewForm(c){
      const a=c.workflow,jad=a.applicant?.jad||c.jad||'Belum memiliki JAD';
      const checks=administrationChecks;
      const requiredJad=requiresJad(c),choice=jadChoice(c);
      const checkedCount=checks.filter(([key])=>a.sdmReview?.checks?.[key]==='valid').length;
      return panel('Pemeriksaan administrasi','Periksa berkas lamaran. Persetujuan SDM membuka tinjauan administrasi Kaprodi sebelum microteaching.','<form class="k-panel-body sdm-form sdm-simple-review" data-k-form="current-workflow" data-id="'+esc(c.id)+'" data-operation="review-administration" data-simple-review="true">'+note('Lamaran masuk','Diterima '+api.formatTime(a.submittedAt||a.administrationForwardedAt)+'. Data juga dapat dilihat Kaprodi. SDM mencatat hasil pemeriksaan berkas di sini.')+'<div class="sdm-check-all-row"><label><input type="checkbox" data-sdm-check-all '+(checkedCount===checks.length?'checked':'')+'><span>Centang semua</span></label><span data-sdm-check-count role="status" aria-live="polite">'+checkedCount+' / '+checks.length+' item</span></div><fieldset class="sdm-simple-checks"><legend class="sr-only">Checklist administrasi</legend>'+checks.map(([key,label])=>'<label><input type="checkbox" data-sdm-check-item name="'+key+'" value="valid" '+(a.sdmReview?.checks?.[key]==='valid'?'checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset><p class="sdm-review-hint">'+(choice==='no'?'Pelamar memilih Tidak: berkas JAD tidak dilampirkan dan tidak diwajibkan.':choice==='yes'?'Pelamar memilih Ya: periksa unggahan berkas JAD pada daftar berkas.':requiredJad?'Periksa juga SK '+esc(jad)+' pada daftar berkas.':'Belum Memiliki JAD (NJAD): SK JAD tidak diwajibkan.')+'</p>'+field('Hasil pemeriksaan','outcome','',{required:true,options:[['','Pilih hasil'],['approved','Lolos administrasi · siap ditinjau Kaprodi'],['revision','Minta perbaikan berkas'],['rejected','Tidak lolos administrasi']]})+field('Catatan pemeriksaan','note','',{textarea:true,hint:'Jelaskan dokumen yang perlu diperbaiki atau alasan tidak lolos, minimal 8 karakter.'})+'<div data-sdm-revision-deadline hidden>'+field('Batas perbaikan (opsional)','deadline','',{type:'date',hint:'Diisi bila meminta perbaikan berkas.',extra:'disabled'})+'</div>'+'<label class="sdm-check"><input type="checkbox" name="confirmed" required><span>Saya sudah meninjau kelengkapan berkas dan Prodi tujuan.</span></label><p class="k-form-error" data-k-error role="alert" aria-live="polite"></p><button class="k-btn full" type="submit">'+icon('check',16)+'Simpan hasil pemeriksaan</button></form>');
    }
    function postSelectionPanel(c){
      if(isDirect(c))return panel('Tindak lanjut SDM', '', '<div class="k-panel-body">'+directNotificationPanel(c)+'</div>');
      return note('Riwayat administrasi akhir','Rekaman alur sebelumnya ditampilkan sebagai riwayat. Tindak lanjut PKS dan kode dosen menggunakan alur rekrutmen terbaru.');
    }
    function directNotificationForm(c, operation, title, body, label) {
      return `<form class="sdm-form fit-result-followup" data-k-form="current-workflow" data-id="${esc(c.id)}" data-operation="${operation}">
        <h3>${esc(title)}</h3>${body}<p class="k-form-error" data-k-error role="alert" aria-live="polite"></p>
        <button type="submit" class="k-btn">${esc(label)}</button></form>`;
    }
    function directNotificationPanel(c) {
      const a = c.workflow, proof = onboarding(c), details = currentFlow.followUpDetails(c);
      if (!proof.pksNotified) {
        const appointment = details.pksAppointment;
        const body = appointment
          ? `<p>${esc(appointmentLabel(appointment))} · ${esc(appointment.location)}</p>` +
            field('Pesan untuk pelamar (opsional)', 'note', '', {textarea: true})
          : field('Informasi untuk pelamar', 'note', '', {textarea: true, required: true, hint: 'Cantumkan waktu dan tempat atau arahan penandatanganan.'});
        return directNotificationForm(c, 'notify-pks', 'Informasi tanda tangan PKS', body, 'Kirim info tanda tangan PKS');
      }
      const pks = a.pksNotification;
      const signing = [appointmentLabel(pks), pks.location, pks.note].filter(Boolean).join(' · ');
      const sentSigning = `<div class="fit-result-followup"><h3>Informasi tanda tangan PKS sudah dikirim</h3><p class="fit-result-message">${esc(signing)}</p></div>`;
      if (proof.lecturerCodeNotified) {
        const code = a.lecturerCodeNotification;
        return sentSigning + `<div class="fit-result-followup"><h3>Kode dosen sudah dikirim</h3><strong class="fit-result-code">${esc(code.lecturerCode)}</strong>
          ${code.note ? `<p class="fit-result-message">${esc(code.note)}</p>` : ''}</div>`;
      }
      const codeField = details.lecturerCode
        ? `<p>Kode dosen <strong>${esc(details.lecturerCode)}</strong></p>`
        : field('Kode dosen yang akan disampaikan', 'lecturerCode', '', {required: true, extra: 'minlength="3" maxlength="50" autocomplete="off"'});
      return sentSigning + directNotificationForm(c, 'notify-activation', 'Informasi kode dosen', codeField +
        field('Pesan untuk pelamar (opsional)', 'note', '', {textarea: true}), 'Kirim info kode dosen');
    }
    function administrationSuccess(c){
      const job=jobOf(c)||{},programId=job.programId;
      const program=window.FIT_DATA?.programs?.find(item=>item.id===programId);
      const programName=program?.officialName||job.officialName||'Program Studi tujuan';
      const logoSrc=window.FIT_DATA?.assets?.['logo-'+programId];
      const logo='<span class="k-program-logo large" data-program="'+esc(programId||'')+'">'+(logoSrc?'<img src="'+esc(logoSrc)+'" alt="Logo '+esc(programName)+'" decoding="async">':icon('graduation-cap',40))+'</span>';
      return '<section class="sdm-admin-success" role="status" aria-live="polite"><span class="sdm-admin-success-icon" aria-hidden="true">'+icon('check',30)+'</span><h2>Berhasil</h2>'+logo+'<p>Pelamar pada Program Studi <strong>'+esc(programName)+'</strong> telah lolos tahap administrasi. SDM menunggu hasil microteaching dari Kaprodi.</p></section>';
    }
    function actionPanel(c){
      if(!isCurrent(c))return note('Arsip hanya baca','Rekaman terdahulu tidak dapat diubah melalui Portal SDM.');
      if(canReview(c))return reviewForm(c);
      if(phase(c)==='revision')return note('Menunggu perbaikan pelamar',c.workflow.revisionNote||'Pelamar perlu melengkapi dokumen sesuai catatan pemeriksa.','warn');
      if(isDirect(c)&&phase(c)==='forwarding')return note('Lamaran diterima','Lamaran dapat dilihat SDM dan Kaprodi. SDM memeriksa administrasi sebelum microteaching dijadwalkan.');
      if(isDirect(c)&&phase(c)==='rejected')return note(c.workflow.rejectionStage==='administration'?'Tidak lolos administrasi':'Tidak lolos microteaching',c.workflow.rejectionNote||instructions(c));
      if(isDirect(c)&&['review','schedule','interview','assessment','held'].includes(phase(c))&&policy.administrationApproved?.(c.workflow))return administrationSuccess(c);
      if(isDirect(c)&&phase(c)!=='accepted')return note(phase(c)==='schedule'?'Lolos administrasi · menunggu jadwal Kaprodi':'Dalam proses microteaching Kaprodi','Kaprodi meninjau administrasi dari SDM, menjalankan microteaching, lalu mengirim hasil penilaiannya kepada SDM. Jika pelamar lolos, SDM langsung menyampaikan informasi tanda tangan PKS.');
      if(phase(c)==='accepted')return postSelectionPanel(c);
      if(terminal(c))return note('Hasil telah diumumkan',instructions(c),phase(c)==='accepted'?'success':'');
      return note('Administrasi telah diteruskan','SDM dapat memantau status. Tinjauan, jadwal, penilaian, dan keputusan selanjutnya dikelola Kaprodi.');
    }
    function profile(c){
      const a=c.workflow,p=a.applicant||c,docs=p.docs||c.documents||[],jad=p.jad||c.jad||'Belum memiliki JAD';
      const facts=[['Pendidikan',p.education||c.education],['Bidang pendidikan',p.major||c.major],['Jabatan Akademik Dosen (JAD)',policy.jadLabel(jad)],['Kepemilikan berkas JAD',jadChoice(c)==='yes'?'Ya · memiliki berkas':jadChoice(c)==='no'?'Tidak · tanpa berkas':'Belum dicatat'],['Keahlian',p.expertise||c.expertise||'Belum diisi']];
      const documentRow=([id,title,index])=>{
        const file=id==='revision'?a.revisionFile:id==='revisionAttachment'?a.revisionAttachment:id==='material'?a.material:id==='contract'?a.contract:id==='contractTemplate'?a.contractTemplate:docs[index];
        return '<div><span class="k-file-icon">'+icon('file-text',18)+'</span><strong>'+esc(title)+'<small>'+esc(file?.name||(id==='jad'&&jadChoice(c)==='no'?'Tidak dilampirkan · pelamar memilih Tidak':'Belum diunggah'))+'</small></strong>'+(file?'<button type="button" class="k-document-action" data-k-action="document" data-id="'+esc(c.id)+'" data-document="'+id+'" aria-label="Lihat '+esc(title)+'">Lihat '+icon('arrow-up-right',13)+'</button>':'')+'</div>';
      };
      const required=[['cv','CV',0],['ijazah','Ijazah terakhir',1],['transkrip','Transkrip nilai',2],['ktp','KTP',5],['applicationLetter','Surat lamaran',8],['toefl','Sertifikat TOEFL',9],['photo','Pas foto berlatar merah',10]];
      if(requiresJad(c)||docs[4]||jadChoice(c)==='no')required.push(['jad','SK Jabatan Akademik Dosen',4]);
      if(a.revisionFile)required.push(['revision','Berkas perbaikan',-1]);
      const additional=[['support','Sertifikat / portofolio',3],['npwp','NPWP (opsional)',6],['bank','Buku tabungan',7]].filter(([, ,index])=>docs[index]);
      if(a.revisionAttachment)additional.push(['revisionAttachment','Berkas pendukung perbaikan',-1]);
      if(a.material)additional.push(['material','Materi microteaching',-1]);
      if(a.contractTemplate)additional.push(['contractTemplate','PKS dari SDM',-1]);
      if(a.contract)additional.push(['contract','PKS ditandatangani',-1]);
      const portfolio=p.portfolio||c.portfolio||'';
      const portfolioMarkup=/^https?:\/\//i.test(portfolio)?'<a href="'+esc(portfolio)+'" target="_blank" rel="noopener noreferrer">Buka portofolio '+icon('arrow-up-right',13)+'</a>':esc(portfolio||'Belum diisi');
      const extra=[['Perguruan tinggi',p.institution||c.institution],['Telepon',p.phone||c.phone],['Domisili',p.city||c.city],['Pengalaman',p.experience||p.experienceStatus||c.experienceStatus||c.experience]];
      return panel('Data & berkas pelamar','','<div class="k-panel-body"><dl class="k-profile-grid sdm-simple-profile">'+facts.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value||'Belum diisi')+'</dd></div>').join('')+'</dl><div class="k-document-list sdm-required-docs">'+required.map(documentRow).join('')+'</div><details class="sdm-inline-details"><summary>Informasi tambahan '+icon('chevron-down',15)+'</summary><dl class="k-profile-grid">'+extra.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value||'Belum diisi')+'</dd></div>').join('')+'<div><dt>Portofolio</dt><dd>'+portfolioMarkup+'</dd></div></dl>'+(additional.length?'<div class="k-document-list">'+additional.map(documentRow).join('')+'</div>':'')+'</details></div>');
    }
    function microteachingReport(c) {
      const r = c.workflow.microteachingResult;
      if (r?.status !== 'received') return '<p>Menunggu hasil microteaching dari Kaprodi. Penilaian akan tampil di sini setelah dikirim.</p>';
      if (r.rubricVersion && r.rubricVersion === policy.microRubric?.version) {
        const sheets = policy.microEvaluation(c.workflow).evaluations;
        return `<div class="fit-result-score-line"><div><span>Kesimpulan Kaprodi</span>${badge(policy.microRubric.conclusions[r.outcome] || resultLabels[r.outcome],resultTones[r.outcome])}</div>
          <div><span>Nilai rata-rata</span><strong>${esc(resultScore(r))}</strong></div></div>
          <small>Diterima SDM · ${esc(api.formatTime(r.receivedAt))}</small>
          <dl class="fit-result-facts">
            ${r.targetProgram ? '<div><dt>Program studi tujuan rekomendasi</dt><dd>' + esc(r.targetProgram) + '</dd></div>' : ''}
            ${r.note ? '<div><dt>Catatan Kaprodi untuk SDM</dt><dd class="fit-result-message">' + esc(r.note) + '</dd></div>' : ''}
          </dl><details class="fit-result-rubric"><summary>Rincian nilai</summary>${api.sheetDetails(sheets)}</details>`;
      }
      const rows = (api.rubric || []).map(([label, weight], i) =>
        `<tr><th scope="row">${esc(label)}</th><td>${esc(weight)}%</td><td>${esc(r.values?.[i] ?? '—')}</td></tr>`).join('');
      const received = Number.isFinite(Date.parse(r.receivedAt)) ? ` · ${esc(api.formatTime(r.receivedAt))}` : '';
      return `<div class="fit-result-score-line"><div><span>Hasil microteaching</span>${badge(resultLabels[r.outcome] || 'Belum tersedia', resultTones[r.outcome])}</div>
        <div><span>Nilai akhir berbobot</span><strong>${esc(resultScore(r))}</strong></div></div>
        <small>Diterima SDM${received}</small>
        ${r.note ? `<dl class="fit-result-facts"><div><dt>Catatan Kaprodi untuk SDM</dt><dd class="fit-result-message">${esc(r.note)}</dd></div></dl>` : ''}
        ${rows && Array.isArray(r.values) ? `<details class="fit-result-rubric"><summary>Rincian nilai</summary><table>
          <thead><tr><th scope="col">Aspek</th><th scope="col">Bobot</th><th scope="col">Nilai</th></tr></thead><tbody>${rows}</tbody></table></details>` : ''}`;
    }
    function microteachingDetail(c, phase) {
      const receipt = c.workflow.microteachingResult?.status === 'received';
      const back = receipt ? '<a class="k-back-link" href="#/sdm/dari-kaprodi">Kembali ke hasil dari Kaprodi</a>' : '<a class="k-back-link" href="#/sdm/pelamar">Kembali ke pelamar</a>';
      let followUp = '';
      if (receipt && phase === 'accepted') followUp = directNotificationPanel(c);
      if (receipt && phase === 'held' && c.workflow.selectionOutcome !== 'referred') followUp = '<p>Menunggu keputusan lanjutan Kaprodi.</p>';
      return shell(`<div class="fit-result-view">${back}
        <section class="fit-result-panel"><header class="fit-result-head"><h1 tabindex="-1">Hasil penilaian microteaching dari Kaprodi</h1>
          <p><strong>${esc(c.name)}</strong> · ${esc(shortJob(c))}</p></header>
          <div class="fit-result-content">${microteachingReport(c)}${followUp}</div></section>
        <a class="fit-result-text-link" href="#/${detailUrl(c)}/lamaran">Lihat berkas dan riwayat lamaran</a></div>`);
    }
    function detailContent(c,tab){
      if(tab==='profile')return profile(c);
      if(tab==='history')return api.history?.(c.workflow)||'';
      return isCurrent(c)?summary(c)+(api.currentSelectionSummary?.(c)||'')+timeline(c):note('Arsip hanya baca','Rekaman terdahulu tidak dapat diubah.');
    }
    function detailTarget(route) {
      const path = route.slice('sdm/detail/'.length), fullDossier = path.endsWith('/lamaran');
      let id;
      try { id = decodeURIComponent(fullDossier ? path.slice(0, -'/lamaran'.length) : path); } catch { id = ''; }
      return {candidate: find(id), fullDossier};
    }
    function isReceivedDetail(route) {
      if (!route.startsWith('sdm/detail/')) return false;
      const {candidate, fullDossier} = detailTarget(route);
      return !fullDossier && isDirect(candidate) && hasKaprodiResult(candidate);
    }
    function detail({candidate: c, fullDossier}){
      if(!c)return shell(heading('Pelamar tidak ditemukan','Pilih pelamar dari daftar.')+link('Kembali ke pelamar','sdm/pelamar',true));
      const resultPhase = policy.microteachingResultPhase?.(c.workflow, jobOf(c)?.programId);
      const focused = resultPhase && (resultPhase === 'assessment' || c.workflow.microteachingResult?.status === 'received');
      if (focused && !fullDossier) return microteachingDetail(c, resultPhase);
      const opened=(view.sdmDetailTabs||{})[c.id];
      const progress='<details class="sdm-simple-fold" '+(opened==='progress'?'open':'')+'><summary><span>'+icon('route',17)+'Progres, jadwal & hasil seleksi</span>'+icon('chevron-down',16)+'</summary><div>'+detailContent(c,'progress')+'</div></details>';
      const history=api.history?.(c.workflow)||'';
      if (focused && fullDossier) return shell('<a class="k-back-link" href="#/'+detailUrl(c)+'">Kembali ke hasil microteaching</a>'+
        heading(esc(c.name), esc(shortJob(c)))+'<div class="k-stack">'+profile(c)+progress+history+'</div>');
      return shell('<a class="k-back-link" href="#/sdm/pelamar">'+icon('arrow-left',16)+'Kembali ke pelamar</a><section class="k-candidate-hero sdm-simple-candidate">'+avatar(c,true)+'<div><h1 tabindex="-1">'+esc(c.name)+'</h1><p>'+esc(jobOf(c)?.title||shortJob(c))+' · '+esc(jobOf(c)?.officialName||'')+'</p><small>'+esc(c.email)+' · Dikirim '+esc(c.workflow.submittedAt?api.formatTime(c.workflow.submittedAt):'belum tercatat')+'</small></div>'+phaseBadge(c)+'</section><div class="sdm-detail-grid sdm-simple-detail"><div class="k-stack">'+profile(c)+progress+history+'</div><aside class="k-stack sdm-actions">'+actionPanel(c)+'</aside></div>');
    }
    function activity(){
      const f=(view.sdmFilters||{}).aktivitas||{},q=String(f.query||'').toLocaleLowerCase('id-ID');
      const list=all().flatMap(c=>(c.workflow.history||[]).filter(h=>!h.internal).map(h=>({...h,c}))).filter(h=>[h.c.name,h.title,h.actor,h.note].join(' ').toLocaleLowerCase('id-ID').includes(q)).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
      return shell(heading('Riwayat administrasi & status','Baca tindakan yang tercatat pada rekaman pelamar yang sama.')+panel('Aktivitas rekrutmen','Urutan aktivitas terbaru untuk '+esc(scope())+'.','<form class="sdm-toolbar" data-k-form="sdm-search" data-queue="aktivitas"><label class="sdm-search">'+icon('search',17)+'<input type="search" name="query" value="'+esc(f.query||'')+'" placeholder="Cari nama atau aktivitas..." aria-label="Cari aktivitas"></label><button class="k-btn secondary" type="submit">Cari</button></form>'+(list.length?'<ol class="sdm-history">'+list.map(h=>'<li><span class="sdm-history-icon">'+icon(h.actor==='Pelamar'?'user-round':h.actor==='Kaprodi'?'graduation-cap':'clipboard-check',17)+'</span><div><a href="#/'+detailUrl(h.c)+'">'+esc(h.c.name)+'</a><strong>'+esc(h.title)+'</strong><p>'+esc(h.note)+'</p><small>'+esc(h.actor)+' · '+esc(api.formatTime(h.at))+'</small></div></li>').join('')+'</ol>':empty('Belum ada aktivitas yang cocok','Ubah kata pencarian untuk melihat aktivitas lainnya.')),badge(list.length+' aktivitas','slate')));
    }
    const listRoutes=['pelamar','administrasi','ke-kaprodi','dari-kaprodi','seleksi','keputusan','tawaran','penugasan','arsip'];
    function handles(route){return route==='sdm'||route==='sdm/filosofi-logo'||route==='sdm/dashboard'||route==='sdm/aktivitas'||route.startsWith('sdm/detail/')||listRoutes.some(key=>route==='sdm/'+key);}
    function render(route){
      if (route === 'sdm/filosofi-logo') return logoPage();
      if (route === 'sdm' || route === 'sdm/dashboard') {
        // A shortcut from the dashboard opens the same set as its count.
        view.sdmFilters = {};
        return dashboard();
      }
      if (route.startsWith('sdm/detail/')) return detail(detailTarget(route));
      if(route==='sdm/aktivitas')return activity();
      return applicants(route.split('/')[1]||'pelamar');
    }
    function workflowValues(formElement, values) {
      if (formElement.dataset.simpleReview !== 'true') return values;
      const checks = Object.fromEntries(administrationChecks.map(([key]) =>
        [key, values[key] === 'valid' ? 'valid' : values.outcome === 'revision' ? 'revision' : 'missing']));
      return {...values, ...checks, checks};
    }
    function submit(formElement,values){
      if(formElement.dataset.kForm==='current-workflow'){
        const c=find(formElement.dataset.id),error=formElement.querySelector('[data-k-error]');
        const reviewValues=workflowValues(formElement,values);
        const operation=formElement.dataset.operation;
        const result=isCurrent(c)&&(isDirect(c)?['review-administration','notify-pks','notify-activation']:['review-administration']).includes(operation)?currentFlow.act('sdm',c.id,operation,reviewValues):{ok:false,error:'Tindakan administrasi SDM tidak tersedia.'};
        if(!result.ok){if(error){error.textContent=result.error;error.setAttribute?.('tabindex','-1');error.focus?.();}else api.toast(result.error);return true;}
        api.render();api.toast(result.title+' · pratinjau diperbarui.');return true;
      }
      if(formElement.dataset.kForm==='sdm-search'){
        const key=formElement.dataset.queue==='aktivitas'||listRoutes.includes(formElement.dataset.queue)?formElement.dataset.queue:'pelamar';view.sdmFilters||={};
        view.sdmFilters[key]={...view.sdmFilters[key],query:String(values.query||'').trim().slice(0,180)};
        api.render();return true;
      }
      if(formElement.dataset.kForm==='sdm-workflow'){api.toast('Portal SDM hanya menangani pemeriksaan administrasi.');return true;}
      return false;
    }
    function click(el){
      if (el.dataset.kAction === 'sdm-help') {
        const menu = el.closest?.('details');
        if (menu) menu.open = false;
        showGuide();
        return true;
      }
      if (el.dataset.kAction === 'sdm-slide') {
        const index = Number(el.dataset.slide);
        if (index !== 0 && index !== 1) return true;
        view.sdmSlide = index;
        const region = el.closest?.('.sdm-bulletins');
        if (region) {
          region.querySelectorAll('.sdm-slide').forEach((slide, i) => { slide.hidden = i !== index; });
          region.querySelectorAll('[data-slide]').forEach(button => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.slide) === index));
          });
        }
        return true;
      }
      if(el.dataset.kAction==='sdm-applicant-group'){
        const key=listRoutes.includes(el.dataset.queue)?el.dataset.queue:'pelamar';
        const allowed = queueFor(key) === 'results' ? ['all', 'approved', 'held', 'rejected', 'referred'] : ['all', 'sdm', 'kaprodi', 'finished'];
        if (!allowed.includes(el.dataset.group)) return true;
        view.sdmFilters||={};view.sdmFilters[key]={...view.sdmFilters[key],group:el.dataset.group};
        api.render();return true;
      }
      if(el.dataset.kAction==='sdm-detail-tab'){
        if(!find(el.dataset.id)||!['profile','progress','history'].includes(el.dataset.tab))return true;
        view.sdmDetailTabs||={};view.sdmDetailTabs[el.dataset.id]=el.dataset.tab;
        api.render();return true;
      }
      if(el.dataset.kAction==='sdm-reset'){const key=el.dataset.queue==='aktivitas'||listRoutes.includes(el.dataset.queue)?el.dataset.queue:'pelamar';view.sdmFilters||={};view.sdmFilters[key]={query:'',stage:'all',job:'all',group:'all'};api.render();return true;}
      return false;
    }
    return {handles,render,layout,click,submit,workflowValues,isReceivedDetail,updateScore:()=>{},domain:api.domain};
  };
})();
