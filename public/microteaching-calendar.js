/* Applicant-only appointment calendar. The published invitation is its source. */
(() => {
  'use strict';
  window.createApplicantScheduleCalendar = api => {
    const {esc, icon} = api;
    const views = new Map();
    const monthFormat = new Intl.DateTimeFormat('id-ID', {month: 'long', year: 'numeric', timeZone: 'UTC'});
    const dateFormat = new Intl.DateTimeFormat('id-ID', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
    // National holidays only, from the official SKB. No pasaran or collective leave.
    const holidays = {
      2026: {
        '01-01': 'Tahun Baru Masehi', '01-16': 'Isra Mikraj Nabi Muhammad SAW',
        '02-17': 'Tahun Baru Imlek', '03-19': 'Hari Suci Nyepi',
        '03-21': 'Hari Raya Idul Fitri', '03-22': 'Hari Raya Idul Fitri',
        '04-03': 'Wafat Yesus Kristus', '04-05': 'Hari Paskah',
        '05-01': 'Hari Buruh Internasional', '05-14': 'Kenaikan Yesus Kristus',
        '05-27': 'Hari Raya Idul Adha', '05-31': 'Hari Raya Waisak',
        '06-01': 'Hari Lahir Pancasila', '06-16': 'Tahun Baru Islam',
        '08-17': 'Hari Kemerdekaan RI', '08-25': 'Maulid Nabi Muhammad SAW',
        '12-25': 'Hari Raya Natal'
      },
      2027: {
        '01-01': 'Tahun Baru Masehi', '01-05': 'Isra Mikraj Nabi Muhammad SAW',
        '02-06': 'Tahun Baru Imlek', '03-08': 'Hari Suci Nyepi',
        '03-10': 'Hari Raya Idul Fitri', '03-11': 'Hari Raya Idul Fitri',
        '03-26': 'Wafat Yesus Kristus', '03-28': 'Hari Paskah',
        '05-01': 'Hari Buruh Internasional', '05-06': 'Kenaikan Yesus Kristus',
        '05-17': 'Hari Raya Idul Adha', '05-20': 'Hari Raya Waisak',
        '06-01': 'Hari Lahir Pancasila', '06-06': 'Tahun Baru Islam',
        '08-15': 'Maulid Nabi Muhammad SAW', '08-17': 'Hari Kemerdekaan RI',
        '12-25': 'Hari Raya Natal', '12-26': 'Isra Mikraj Nabi Muhammad SAW'
      }
    };
    const holidaySources = {
      2026: 'https://www.kemenkopmk.go.id/node/5862',
      2027: 'https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027'
    };
    const holidayOn = key => holidays[Number(key.slice(0, 4))]?.[key.slice(5)] || '';
    function parse(key) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return null;
      const date = new Date(key + 'T12:00:00Z');
      return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== key ? null : date;
    }
    const keyOf = date => date.toISOString().slice(0, 10);
    function today() {
      const parts = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(api.now?.() || new Date());
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
      return `${values.year}-${values.month}-${values.day}`;
    }
    function select(view, key) {
      const date = parse(key);
      if (!date) return false;
      view.selected = key; view.year = date.getUTCFullYear(); view.month = date.getUTCMonth();
      return true;
    }
    const timeLabel = value => String(value || '').replace(':', '.');
    function content(view) {
      const {schedule, label, confirmed, completed} = view;
      const date = parse(schedule?.date), current = today();
      const first = new Date(Date.UTC(view.year, view.month, 1));
      const start = new Date(Date.UTC(view.year, view.month, 1 - first.getUTCDay()));
      const count = Math.ceil((first.getUTCDay() + new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate()) / 7) * 7;
      const selectedSession = date && view.selected === schedule.date;
      const selectedHoliday = holidayOn(view.selected);
      const monthHolidays = Object.entries(holidays[view.year] || {}).filter(([key]) => Number(key.slice(0, 2)) === view.month + 1);
      const button = (name, title, body, extra = '') => `<button type="button" data-micro-calendar-action="${name}" aria-label="${title}" ${extra}>${body}</button>`;
      const cells = Array.from({length: count}, (_, index) => {
        const day = new Date(start.getTime() + index * 86400000), key = keyOf(day);
        const scheduled = date && key === schedule.date, selected = key === view.selected, isToday = key === current;
        const holiday = holidayOn(key), weekday = day.getUTCDay();
        return `<button type="button" class="mtc-day${weekday === 0 ? ' mtc-sunday' : weekday === 5 ? ' mtc-friday' : ''}${holiday ? ' mtc-holiday' : ''}${day.getUTCMonth() !== view.month ? ' mtc-outside' : ''}${scheduled ? ' mtc-scheduled' : ''}${selected ? ' mtc-selected' : ''}${isToday ? ' mtc-today' : ''}" data-micro-calendar-date="${key}" aria-label="${esc(dateFormat.format(day) + (holiday ? ', ' + holiday + ', libur nasional' : '') + (scheduled ? ', jadwal ' + label.toLowerCase() + ' Anda pukul ' + timeLabel(schedule.time) + ' WIB' : '') + (isToday ? ', hari ini' : ''))}" aria-pressed="${selected}"${isToday ? ' aria-current="date"' : ''} tabindex="${selected ? '0' : '-1'}"><span class="mtc-date-number">${day.getUTCDate()}</span><small class="mtc-day-caption${scheduled ? ' mtc-time-caption' : ''}">${scheduled ? esc(timeLabel(schedule.time)) : holiday ? esc(holiday) : ''}</small>${scheduled ? '<i class="mtc-event-dot" aria-hidden="true"></i>' : ''}</button>`;
      }).join('');
      return `<div class="mtc-layout">
        <section class="mtc-month" aria-label="Kalender jadwal ${esc(label.toLowerCase())}">
          <div class="mtc-year-banner"><span>KALENDER SELEKSI</span><strong>${view.year}</strong></div>
          <div class="mtc-month-body">
          <div class="mtc-toolbar"><h3 id="${view.headingId}" aria-live="polite">${monthFormat.format(first)}</h3><div>${button('today', 'Tampilkan hari ini', 'Hari ini', 'class="mtc-today-button"')}${button('previous', 'Bulan sebelumnya', icon('chevron-left', 17))}${button('next', 'Bulan berikutnya', icon('chevron-right', 17))}</div></div>
          <div class="mtc-weekdays" aria-hidden="true">${['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(day => `<span>${day}</span>`).join('')}</div>
          <div class="mtc-grid" role="group" aria-labelledby="${view.headingId}">${cells}</div>
          <div class="mtc-legend"><span><i class="mtc-legend-schedule"></i>Jadwal Anda</span><span><i class="mtc-legend-today"></i>Hari ini</span><span><i class="mtc-legend-holiday"></i>Hari libur / hari raya</span></div>
          <div class="mtc-holidays"><h4>Hari libur & hari raya</h4>${monthHolidays.length ? `<ul>${monthHolidays.map(([key, name]) => `<li><time datetime="${view.year}-${key}">${Number(key.slice(3))}</time><span>${esc(name)}</span></li>`).join('')}</ul>` : `<p>${holidays[view.year] ? 'Tidak ada hari libur nasional pada bulan ini.' : 'Data hari libur nasional untuk tahun ini belum tersedia.'}</p>`}${holidaySources[view.year] ? `<a href="${holidaySources[view.year]}" target="_blank" rel="noopener noreferrer">Mengikuti SKB 3 Menteri ${view.year}${icon('external-link', 11)}</a>` : ''}</div>
          ${date ? button('appointment', 'Kembali ke tanggal jadwal saya', icon('calendar-check', 15) + 'Lihat jadwal saya' + icon('arrow-right', 14), 'class="mtc-appointment-link"') : ''}
          </div>
        </section>
        <section class="mtc-detail" aria-live="polite" aria-atomic="true">
          <span class="mtc-eyebrow">${selectedSession ? 'JADWAL ANDA' : 'TANGGAL DIPILIH'}</span>
          <h3>${esc(dateFormat.format(parse(view.selected)))}</h3>
          ${selectedHoliday ? `<p class="mtc-holiday-detail">${icon('calendar-heart', 15)}<span><strong>Hari libur nasional</strong>${esc(selectedHoliday)}</span></p>` : ''}
          ${selectedSession ? `<span class="mtc-session-label">${icon(schedule.kind === 'interview' ? 'messages-square' : 'presentation', 15)}${esc(label)}${view.isDemo ? '<small>Contoh</small>' : ''}</span>
            <dl class="mtc-facts"><div><dt>${icon('clock', 17)}<span>Waktu</span></dt><dd>${esc(timeLabel(schedule.time))} – ${esc(timeLabel(schedule.endTime))} <small>WIB</small></dd></div><div><dt>${icon('map-pin', 17)}<span>Lokasi / tautan pertemuan</span></dt><dd>${esc(schedule.location || 'Menunggu informasi Kaprodi')}</dd></div></dl>
            <p class="mtc-attendance${confirmed ? ' is-confirmed' : ''}">${icon(completed ? 'circle-check' : confirmed ? 'badge-check' : 'clock', 15)}${completed ? 'Sesi telah selesai' : confirmed ? 'Kehadiran dikonfirmasi' : 'Menunggu konfirmasi kehadiran'}</p>
            ${schedule.note ? `<div class="mtc-instructions"><strong>Arahan Program Studi</strong><p>${esc(schedule.note)}</p></div>` : ''}` : `<div class="mtc-empty">${icon('calendar-days', 30)}<strong>${date ? 'Tidak ada sesi pada tanggal ini' : 'Jadwal belum diterbitkan'}</strong><p>${date ? 'Pilih tanggal bertanda hijau untuk melihat undangan Anda.' : 'Kalender akan menampilkan sesi setelah Kaprodi menerbitkan undangan.'}</p>${date ? button('appointment', 'Kembali ke jadwal saya', 'Kembali ke jadwal saya') : ''}</div>`}
          <p class="mtc-source">${icon('university', 14)}Dijadwalkan oleh Kaprodi · WIB</p>
        </section>
      </div>`;
    }
    function render({id, schedule, confirmed = false, completed = false, isDemo = false}) {
      const validSchedule = parse(schedule?.date) ? {...schedule} : null;
      const signature = validSchedule ? [validSchedule.date, validSchedule.time, validSchedule.endTime, validSchedule.kind].join('|') : '';
      let view = views.get(id);
      if (!view) {view = {headingId: 'microteaching-month-' + views.size}; views.set(id, view);}
      if (view.signature !== signature || !view.selected) select(view, validSchedule?.date || today());
      Object.assign(view, {signature, schedule: validSchedule, confirmed, completed, isDemo, label: validSchedule?.kind === 'interview' ? 'Wawancara' : 'Microteaching'});
      return `<div class="microteaching-calendar" data-applicant-calendar="${esc(id)}">${content(view)}</div>`;
    }
    function update(root, view, selector) {
      root.innerHTML = content(view); api.refreshIcons?.();
      if (selector) root.querySelector(selector)?.focus({preventScroll: true});
    }
    function move(view, amount) {
      const date = new Date(Date.UTC(view.year, view.month + amount, 1));
      select(view, keyOf(date));
    }
    document.addEventListener('click', event => {
      const root = event.target.closest('[data-applicant-calendar]');
      const view = root && views.get(root.dataset.applicantCalendar);
      if (!view) return;
      const day = event.target.closest('[data-micro-calendar-date]');
      const action = event.target.closest('[data-micro-calendar-action]')?.dataset.microCalendarAction;
      if (day) select(view, day.dataset.microCalendarDate);
      else if (action === 'previous' || action === 'next') move(view, action === 'previous' ? -1 : 1);
      else if (action === 'today') select(view, today());
      else if (action === 'appointment' && view.schedule) select(view, view.schedule.date);
      else return;
      update(root, view, day ? `[data-micro-calendar-date="${view.selected}"]` : `[data-micro-calendar-action="${action}"]`);
    });
    document.addEventListener('keydown', event => {
      const day = event.target.closest('[data-micro-calendar-date]');
      const root = day?.closest('[data-applicant-calendar]'), view = root && views.get(root.dataset.applicantCalendar);
      if (!view || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'PageUp' || event.key === 'PageDown') move(view, event.key === 'PageUp' ? -1 : 1);
      else {
        const date = parse(day.dataset.microCalendarDate), weekday = date.getUTCDay();
        const offset = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday}[event.key];
        date.setUTCDate(date.getUTCDate() + offset); select(view, keyOf(date));
      }
      update(root, view, `[data-micro-calendar-date="${view.selected}"]`);
    });
    return {render};
  };
})();
