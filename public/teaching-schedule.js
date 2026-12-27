/* Shared teaching schedules for the vacancy catalog and the two staff portals. */
(() => {
  'use strict';

  const days = Object.freeze(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']);
  const statuses = {
    unscheduled: 'Belum ditetapkan',
    available: 'Tersedia',
    unavailable: 'Tidak tersedia'
  };
  const isTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  const validTimes = (start, end) => (start === '' && end === '') || (isTime(start) && isTime(end) && start < end);

  function slots(job) {
    const schedule = job?.teachingSchedule;
    if (!Array.isArray(schedule)) return [];
    return days.flatMap(day => {
      const slot = schedule.find(item => item?.day === day && typeof item.available === 'boolean');
      if (!slot) return [];
      const start = slot.start ?? '', end = slot.end ?? '';
      const hasValidTimes = validTimes(start, end);
      return [{day, start: hasValidTimes ? start : '', end: hasValidTimes ? end : '', available: slot.available}];
    });
  }

  function render(job, {compact = false} = {}) {
    const schedule = slots(job);
    const content = !schedule.length
      ? '<p class="teaching-schedule-empty">Jadwal belum dicantumkan pada lowongan ini.</p>'
      : compact
        ? [true, false].map(available => {
          const group = schedule.filter(slot => slot.available === available);
          return group.length ? `<li class="teaching-schedule-group" data-available="${available}"><strong>${available ? statuses.available : statuses.unavailable}</strong><span>${group.map(slot => slot.day).join(', ')}</span></li>` : '';
        }).join('')
        : schedule.map(({day, start, end, available}) => `<li class="teaching-schedule-slot"><div><strong>${day}</strong>${start ? `<span>${start}–${end} WIB</span>` : ''}</div><span class="teaching-schedule-status" data-available="${available}">${available ? statuses.available : statuses.unavailable}</span></li>`).join('');
    return `<section class="teaching-schedule${compact ? ' teaching-schedule-compact' : ''}" aria-label="Jadwal mengajar"><p class="teaching-schedule-title">Jadwal mengajar</p>${schedule.length ? `<ul class="teaching-schedule-list">${content}</ul>` : content}</section>`;
  }

  function editor(job) {
    const byDay = new Map(slots(job).map(slot => [slot.day, slot]));
    const rows = days.map((day, index) => {
      const slot = byDay.get(day);
      const selected = slot ? (slot.available ? 'available' : 'unavailable') : 'unscheduled';
      const options = Object.entries(statuses).map(([value, label]) =>
        `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`).join('');
      return `<fieldset class="teaching-schedule-day"><legend>${day}</legend><div class="teaching-schedule-fields">
        <label><span>Status</span><select name="status-${index}">${options}</select></label>
        <label><span>Mulai</span><input name="start-${index}" type="time" value="${slot?.start ?? ''}"></label>
        <label><span>Selesai</span><input name="end-${index}" type="time" value="${slot?.end ?? ''}"></label>
      </div></fieldset>`;
    }).join('');
    return `<fieldset class="teaching-schedule-editor"><legend>Hari dan status</legend>
      <p>Tentukan hari yang tersedia dan tidak tersedia. Jam bersifat opsional dan menggunakan WIB. Pilih “Belum ditetapkan” untuk menghapus hari dari daftar.</p>
      <div class="teaching-schedule-editor-grid">${rows}</div>
    </fieldset>`;
  }

  function save(job, values) {
    const byDay = new Map(slots(job).map(slot => [slot.day, slot]));
    const schedule = [];
    for (const [index, day] of days.entries()) {
      const previous = byDay.get(day);
      const status = values[`status-${index}`];
      if (status === undefined) {
        if (previous) schedule.push(previous);
        continue;
      }
      if (!Object.hasOwn(statuses, status)) return {ok: false, error: `Pilih status yang valid untuk ${day}.`};
      if (status === 'unscheduled') continue;

      const start = values[`start-${index}`] ?? previous?.start ?? '';
      const end = values[`end-${index}`] ?? previous?.end ?? '';
      if (!validTimes(start, end)) {
        return {ok: false, error: `Isi jam mulai dan selesai pada ${day}, dengan jam selesai setelah jam mulai. Keduanya boleh dikosongkan.`};
      }
      schedule.push({day, start, end, available: status === 'available'});
    }
    job.teachingSchedule = schedule;
    return {ok: true};
  }

  window.FIT_TEACHING_SCHEDULE = Object.freeze({days, slots, render, editor, save});
})();
