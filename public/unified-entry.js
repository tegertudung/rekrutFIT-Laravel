/* One entry point; the signed-in account determines the available workspace. */
(() => {
  'use strict';
  window.renderUnifiedEntry = ({icon = () => '', institutionLogos = () => '', campusLink = () => ''} = {}) => `
    <div class="fit-login fit-unified-entry">
      <main class="fit-login-main" id="main" aria-labelledby="login-title">
        <header class="fit-login-header">
          <div class="fit-login-brand">${institutionLogos()}<span>rekrutFIT<small>Rekrutmen Dosen Luar Biasa</small></span></div>
          <a class="fit-login-back" href="#/lowongan" aria-label="Lihat lowongan dosen">${icon('briefcase-business',16)}<span>Lowongan</span></a>
        </header>
        <div class="fit-login-center"><div class="fit-login-content">
          <header class="fit-login-intro">
            <h1 id="login-title" tabindex="-1">Masuk ke rekrutFIT</h1>
            <p>Satu portal untuk Pelamar, SDM Fakultas, dan Kaprodi. Gunakan email dan kata sandi contoh untuk mencoba pratinjau.</p>
          </header>
          <form class="fit-login-form" data-form="login" aria-describedby="login-demo-note">
            <div class="fit-login-fields">
              <div class="fit-login-field"><label for="login-email">Alamat email</label><input id="login-email" name="email" type="email" placeholder="Masukkan email akun Anda" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required></div>
              <div class="fit-login-field"><div class="fit-login-label-row"><label for="login-password">Kata sandi</label><a href="#/forgot">Lupa kata sandi?</a></div><div class="fit-login-password"><input id="login-password" name="password" type="password" placeholder="Masukkan kata sandi" autocomplete="current-password" minlength="8" required><button class="fit-login-eye" type="button" data-action="toggle-password" aria-label="Tampilkan kata sandi" aria-controls="login-password">${icon('eye',18)}</button></div></div>
            </div>
            <div class="form-error" data-form-error role="alert"></div>
            <button class="fit-login-submit" type="submit">Masuk</button>
          </form>
          <p class="fit-login-signup">Ingin melamar sebagai dosen? <a href="#/register">Buat akun pelamar</a></p>
          <section class="fit-login-demo fit-entry-demo" id="login-demo-note" aria-label="Akun contoh pratinjau">
            <h2 class="fit-entry-demo-heading">Coba akun contoh</h2>
            <p>Pilih peran untuk mengisi formulir, lalu tekan <b>Masuk</b>.</p>
            <div class="fit-entry-demo-buttons">
              <button type="button" data-action="fill-demo-login">${icon('user-round',16)}<strong>Pelamar</strong></button>
              <button type="button" data-action="fill-demo-sdm-login">${icon('files',16)}<strong>SDM Fakultas</strong></button>
              <button type="button" data-action="fill-demo-kaprodi-login">${icon('graduation-cap',16)}<strong>Kaprodi</strong></button>
            </div>
          </section>
        </div></div>
        <footer class="fit-login-footer"><span>© 2026 Fakultas Ilmu Terapan</span><a href="#/faq">${icon('circle-help',15)}Bantuan</a></footer>
      </main>
      <aside class="fit-login-visual" aria-label="Kampus Telkom University">
        <img class="fit-login-photo" src="../desain/assets/campus-banner.jpg" alt="Gedung Landmark Tower di kampus Telkom University, Bandung" fetchpriority="high">
        <div class="fit-login-story"><h2>Rekrutmen<br>Dosen Luar Biasa</h2><p>Jelajahi bidang mengajar dan persyaratan yang dibuka oleh program studi di Fakultas Ilmu Terapan.</p><a class="fit-login-explore" href="#/lowongan">Lihat lowongan dosen</a></div>
        <div class="fit-login-visual-footer">${campusLink('Bandung, Indonesia',14)}<span>Fakultas Ilmu Terapan</span></div>
      </aside>
    </div>`;
})();
