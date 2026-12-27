/* Shared education requirements for applicant, Kaprodi and SDM workflows. */
(() => {
  'use strict';
  const options = Object.freeze(['S2 — Magister', 'S3 — Doktor']);
  const level = value => Number(/^S([23])\b/i.exec(String(value ?? '').trim())?.[1] || 0);
  const requiredLevel = target => {
    const programId = target?.programId || target?.id;
    const program = window.FIT_DATA?.programs?.find(item => item.id === programId);
    return /^S2\b/i.test(String(program?.level || target?.level || '').trim()) ||
      level(program?.minimumEducation) === 3 || level(target?.minimumEducation) === 3 ? 3 : 2;
  };
  const minimum = target => options[requiredLevel(target) - 2];
  const eligible = (education, target) => level(education) >= requiredLevel(target);
  const message = target => requiredLevel(target) === 3
    ? 'Lowongan ini hanya dapat dilamar oleh lulusan S3 — Doktor sesuai persyaratan pendidikan.'
    : 'Pendidikan terakhir minimal S2 — Magister.';
  window.FIT_EDUCATION = Object.freeze({options, requiredLevel, minimum, eligible, message});
})();
