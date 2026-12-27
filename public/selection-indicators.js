/* Applicant-only stage lamps. Rendering never changes workflow records. */
(() => {
  'use strict';
  const escapeText = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  window.renderApplicantSelectionTimeline = ({steps = [], projection = {}, icon = () => '', esc = escapeText} = {}) => {
    if (!steps.length) return '';
    const index = Math.min(steps.length - 1, Math.max(0, Number.isInteger(projection.index) ? projection.index : 0));
    const success = !!projection.terminal && !projection.rejected && index === steps.length - 1;
    const stopped = !!projection.terminal && !success;
    const advance = !!projection.passedCurrent && !projection.terminal && index < steps.length - 1;
    const activeIndex = advance ? index + 1 : index;
    const completed = success ? steps.length : advance ? index + 1 : index;
    const summary = success ? 'Seluruh tahap selesai' : stopped ? 'Proses tidak dilanjutkan' : `Tahap ${activeIndex + 1} dari ${steps.length}`;
    const rows = steps.map((step, position) => {
      const status = success || position < activeIndex ? 'passed' : position === activeIndex ? stopped ? 'stopped' : 'processing' : 'pending';
      const legacyClass = {passed:'complete', processing:'current', stopped:'stopped', pending:''}[status];
      const label = {passed:'Selesai / lolos', processing:advance?'Menunggu proses tahap berikutnya':'Sedang diproses', stopped:projection.rejected?'Tidak dilanjutkan':'Proses ditutup', pending:stopped?'Tidak dijalankan':'Belum dimulai'}[status];
      const symbol = {passed:'check', processing:'clock-3', stopped:'x', pending:null}[status];
      const detail = status === 'processing' && !advance && projection.label ? `<span class="fit-signal-detail">${esc(projection.label)}</span>` : '';
      return `<li class="${legacyClass}" data-status="${status}"${position === activeIndex && !success ? ' aria-current="step"' : ''}><span class="selection-dot fit-signal-lamp" aria-hidden="true">${symbol ? icon(symbol, 14) : position + 1}</span><div class="fit-signal-copy"><strong>${esc(step.title)}</strong><small class="fit-signal-status-text">${esc(label)}</small>${detail}</div></li>`;
    }).join('');
    const legend = [['passed','Selesai / lolos'],['processing','Sedang diproses'],['stopped','Tidak dilanjutkan'],['pending','Belum dimulai']].map(([status,label]) => `<span><i class="fit-signal-key" data-status="${status}" aria-hidden="true"></i>${label}</span>`).join('');
    return `<section class="card recruitment-timeline-card fit-signal-card"><div class="fit-signal-heading"><div><span class="fit-signal-eyebrow">PERJALANAN LAMARAN</span><h2>Alur seleksi</h2></div><span class="fit-signal-count">${completed}<small>/${steps.length}</small></span></div><div class="fit-signal-progress-caption"><strong>${esc(summary)}</strong><span>${completed} tahap selesai</span></div><progress class="fit-signal-progress" max="${steps.length}" value="${completed}" aria-label="Jumlah tahap selesai"></progress><ol class="recruitment-timeline">${rows}</ol><div class="fit-signal-legend" aria-label="Keterangan status tahap">${legend}</div></section>`;
  };
})();
