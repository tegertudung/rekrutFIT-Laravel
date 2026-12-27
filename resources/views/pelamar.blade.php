<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#087443">
  <meta name="description" content="rekrutFIT — pratinjau lowongan dosen luar biasa dari Program Studi FIT. Lihat bidang mengajar, persyaratan, dan alur lamaran.">
  <title>rekrutFIT — Rekrutmen Dosen Luar Biasa</title>
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/jakarta-variable.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="styles.css">
  <link rel="stylesheet" href="careers.css">
  <link rel="stylesheet" href="recruitment.css">
  <link rel="stylesheet" href="jad-documents.css">
  <link rel="stylesheet" href="account.css">
  <link rel="stylesheet" href="login.css">
  <link rel="stylesheet" href="register.css">
  <link rel="stylesheet" href="vacancies.css">
  <link rel="stylesheet" href="kaprodi.css">
  <link rel="stylesheet" href="latest-news.css">
  <link rel="stylesheet" href="calendar.css">
  <link rel="stylesheet" href="microteaching-calendar.css">
  <link rel="stylesheet" href="sdm.css">
  <script src="assets/lucide.min.js" defer></script>
  <script>window.FIT_DATA = {{ Illuminate\Support\Js::from($portal) }};</script>
  <script src="education-policy.js" defer></script>
  <script src="applicant-policy.js" defer></script>
  <script src="vacancy-policy.js" defer></script>
  <script src="teaching-schedule.js" defer></script>
  <script src="profile-fields.js" defer></script>
  <script src="applicant-defaults.js" defer></script>
  <script src="staff-applicant-flow.js?v=20261215-2" defer></script>
  <script src="latest-news.js" defer></script>
  <script src="calendar.js" defer></script>
  <script src="microteaching-calendar.js" defer></script>
  <script src="sdm-workflow.js" defer></script>
  <script src="direct-recruitment-flow.js?v=20261215-2" defer></script>
  <script src="sdm-portal.js?v=20261215-6" defer></script>
  <script src="kaprodi-management.js?v=20261216-1" defer></script>
  <script src="kaprodi.js?v=20261215-5" defer></script>
  <script src="jad-documents.js" defer></script>
  <link rel="stylesheet" href="feature-tour.css">
  <link rel="stylesheet" href="dashboard-refresh.css?v=20261215-3">
  <link rel="stylesheet" href="fresh-graduate.css">
  <link rel="stylesheet" href="sdm-theme.css">
  <link rel="stylesheet" href="kaprodi-refresh.css">
  <link rel="stylesheet" href="sdm-applicants.css">
  <link rel="stylesheet" href="sdm-simple.css">
  <link rel="stylesheet" href="staff-applicant-flow.css">
  <link rel="stylesheet" href="/assets/faculty-branding.css">
  <script src="feature-tour.js?v=20261215-3" defer></script>
  <link rel="stylesheet" href="selection-indicators.css">
  <script src="selection-indicators.js" defer></script>
  <link rel="stylesheet" href="profile-fields.css">
  <link rel="stylesheet" href="applicant-defaults.css">
  <link rel="stylesheet" href="vacancy-policy.css">
  <link rel="stylesheet" href="teaching-schedule.css">
  <link rel="stylesheet" href="unified-entry.css">
  <script src="unified-entry.js" defer></script>
  <link rel="stylesheet" href="display-quality.css">
  <link rel="stylesheet" href="sdm-brand.css?v=20261215-6">
  <link rel="stylesheet" href="sdm-dashboard.css?v=20261215-5">
  <link rel="stylesheet" href="kaprodi-brand.css">
  <link rel="stylesheet" href="kaprodi-dashboard.css?v=20261216-1">
  <link rel="stylesheet" href="kaprodi-penilaian.css">
  <link rel="stylesheet" href="submit-confirmation.css?v=20261215-2">
  <script src="submit-confirmation.js?v=20261215-2" defer></script>
  <script src="app.js?v=20261215-6" defer></script>
</head>
<body>
  <a class="skip-link" href="#main">Lewati navigasi</a>
  <div id="app"></div>
  <dialog id="photo-modal" aria-labelledby="photo-title"></dialog>
  <dialog id="jad-document-dialog" aria-labelledby="jad-document-title"></dialog>
  <dialog class="latest-news-dialog" id="latest-news-dialog" aria-labelledby="latest-news-title" aria-describedby="latest-news-description"></dialog>
  <dialog class="recruitment-calendar" id="recruitment-calendar" aria-labelledby="recruitment-calendar-title" aria-describedby="recruitment-calendar-description"></dialog>
  <dialog class="feature-tour-dialog" id="feature-tour-dialog" aria-labelledby="feature-tour-title" aria-describedby="feature-tour-description"></dialog>
  <dialog id="submit-confirmation" role="alertdialog" aria-modal="true" aria-labelledby="submit-title" aria-describedby="submit-message submit-summary">
    <div class="fit-confirm-content">
      <header>
        <span class="fit-confirm-icon"><i data-lucide="clipboard-check" aria-hidden="true"></i></span>
        <span id="submit-portal"></span>
        <button type="button" id="submit-close" aria-label="Tutup dan periksa kembali"><i data-lucide="x" aria-hidden="true"></i></button>
      </header>
      <h2 id="submit-title"></h2>
      <p id="submit-message"></p>
      <dl id="submit-summary"></dl>
      <footer>
        <button type="button" id="submit-back" autofocus>Periksa kembali</button>
        <button type="button" id="submit-accept"><i data-lucide="check" aria-hidden="true"></i><span id="submit-label"></span></button>
      </footer>
    </div>
  </dialog>
  <div id="toast" role="status" aria-live="polite"></div>
  <noscript>Aktifkan JavaScript untuk membuka pratinjau rekrutFIT.</noscript>
</body>
</html>