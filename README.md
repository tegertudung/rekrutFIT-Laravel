# rekrutFIT • Portal Rekrutmen Dosen Luar Biasa

Aplikasi utama menggunakan Laravel 13.49.0, Blade, Sanctum 4.5.0 dan SQLite. Bahasa antarmuka Indonesia dan waktu Asia/Jakarta. Foto kampus, font, ikon, logo, materi dan katalog contoh berasal dari situs rekrutFIT versi 121.

## Jalankan di komputer lokal

Ekstrak ZIP sepenuhnya. Di Windows, gunakan folder pendek seperti C:\FIT. Buka terminal pada folder yang memuat file artisan dan setup.php. Gunakan PHP CLI 8.3 atau 8.4 dengan PDO SQLite, fileinfo, mbstring, OpenSSL, XML, DOM, ctype, cURL, tokenizer dan ZIP aktif. Periksa instalasi dengan php -v, php --ini dan php -m.

~~~sh
php setup.php --demo
php run.php
~~~

Buka [portal lokal](http://127.0.0.1:8000). Tekan Ctrl+C untuk menghentikan server. Untuk kunjungan berikutnya cukup jalankan perintah kedua. Dependensi Composer sudah disertakan di folder vendor. Jika folder tersebut hilang, jalankan composer install dari folder proyek. Tidak diperlukan npm atau Vite untuk menjalankan aplikasi Laravel.

Instalasi pertama menyiapkan .env, APP_KEY, basis data, 21 contoh lowongan di 9 prodi dan tiga akun uji. Kata sandi dibuat acak per akun dan **hanya ditampilkan saat akun dibuat**. Simpan hasilnya sebelum menutup terminal. Perintah demo berikutnya mempertahankan kata sandi dan data lama. Pakai data sintetis untuk demonstrasi.

| Peran | Identitas untuk masuk | Akses utama |
|---|---|---|
| Pelamar | pelamar@example.test | Profil, draf, lamaran, jadwal dan hasil |
| SDM Fakultas | panitia@sdm atau sdm@example.test | Administrasi lintas prodi, hasil dari Kaprodi, PKS dan kode dosen |
| Kaprodi RPLA | ketua@rpla atau kaprodi@example.test | Lowongan dan seleksi di D3 Rekayasa Perangkat Lunak Aplikasi |

Untuk instalasi kosong gunakan **php setup.php** tanpa opsi demo pada salinan baru. Jika di kemudian hari ingin menambah contoh, jalankan **php artisan fit:demo** di lingkungan lokal SQLite. Label Contoh menandai data seed. Jika tenggat contoh Januari 2027 sudah lewat ketika diimpor, seeder menetapkan tenggat 30 hari dari waktu impor awal. Satu lowongan arsip tetap ditutup.

## Coba alur lengkap

1. Masuk sebagai pelamar. Pilih lowongan **Pemrograman Berbasis Web 1** di RPLA. Lengkapi data dan dokumen, periksa ringkasan, lalu konfirmasi pengiriman. Dokumen PDF dan pas foto JPG, PNG atau WebP memiliki batas 5 MB per berkas. SK JAD diperlukan jika memilih jabatan akademik.
2. Keluar dan masuk sebagai SDM. Periksa ijazah, transkrip, CV, KTP, surat lamaran, TOEFL, pas foto, berkas tambahan dan kualifikasi. SDM dapat mengembalikan berkas untuk diperbaiki, menolak, atau menyetujui administrasi.
3. Masuk sebagai Kaprodi RPLA. Konfirmasi kualifikasi lalu pilih **Nilai langsung** untuk pengujian cepat. Jika memakai jadwal, pelamar dapat menanggapi undangan, mengusulkan perubahan dan mengunggah materi PDF atau PPTX maksimal 10 MB. Catat pelaksanaan setelah sesi berakhir.
4. Isi 11 kriteria dengan nilai 1–5 pada satu atau dua lembar. Rata-rata minimal 3,00 diperlukan untuk memilih lolos. Keputusan dan pengiriman hasil tetap perlu dikonfirmasi oleh Kaprodi. Tulis catatan internal terpisah dari pesan pelamar.
5. Kembali ke akun SDM untuk menyampaikan jadwal tanda tangan PKS dan kode dosen unik. Periksa hasil akhir di Lamaran Saya melalui akun pelamar.

Sesi dipakai bersama oleh tab di profil browser yang sama. Untuk membuka tiga akun secara bersamaan gunakan profil browser terpisah. Data tersimpan di server lokal, sehingga halaman dapat dimuat ulang setelah pergantian peran.

## Autentikasi dan penyimpanan

- **app/Http/Controllers/AuthController.php** memisahkan jalur web dan API berdasarkan rute. Web memperbarui sesi setelah autentikasi dan membatalkan sesi beserta token CSRF saat keluar. API menerbitkan token Bearer per perangkat.
- **app/Services/AccountService.php** menangani registrasi, verifikasi kredensial, pembatasan lima kegagalan per identitas dan IP dalam satu menit serta reset kata sandi. Pendaftaran hanya untuk pelamar. Peran dan prodi diambil dari akun tersimpan. Akhiran username tidak memberikan akses.
- Token Sanctum berlaku 24 jam. Logout API mencabut token aktif. Reset kata sandi membatalkan semua token akun dan sesi database terkait. Pemulihan kata sandi memakai email lengkap, termasuk untuk panitia.
- Form Request terdapat di app/Http/Requests. Lihat juga [dokumentasi API](docs/API.md) dan [koleksi Postman](docs/rekrutFIT.postman_collection.json). Gunakan environment lokal kosong untuk memulai.
- Profil, rekening, penilaian dan sejumlah data seleksi dienkripsi melalui cast Eloquent. Berkas disimpan terenkripsi pada storage/app/private. Unduhan melewati pemeriksaan pengguna dan tahap lamaran. Kaprodi tidak menerima KTP atau data rekening. Jangan membuat tautan publik ke folder privat.
- Data profil dan berkas menjadi nilai awal lamaran baru. Draf yang sudah tersimpan dan lamaran terkirim mempertahankan salinannya. Perbaikan yang diminta SDM dapat dikirim kembali setelah tenggat. Kode dosen dikirim sesudah jadwal PKS tersedia. Tidak ada integrasi SSO kampus.

## Membuat panitia tanpa akun demo

Gunakan terminal server dengan hak akses yang sesuai. Kata sandi diminta secara tersembunyi. Perintah menolak email yang sudah dipakai dan mencocokkan username opsional dengan kode prodi. Daftar program ada di config/programs.php.

~~~sh
php artisan fit:staff sdm panitia@contoh.ac.id --name="SDM FIT" --username=petugas@sdm
php artisan fit:staff kaprodi ketua@contoh.ac.id --name="Kaprodi RPLA" --program=rpla --username=prodi@rpla
php artisan fit:staff kaprodi telekom@contoh.ac.id --name="Kaprodi TT" --program=telekomunikasi --username=prodi@tt
~~~

## Pengujian dan integrasi

~~~sh
php artisan test
php artisan route:list --except-vendor
php artisan migrate:status
~~~

Untuk melihat cakupan baris, aktifkan PCOV atau Xdebug lalu jalankan php vendor/bin/phpunit --coverage-text. Hasil pengujian yang disertakan ada di [laporan QA](docs/QA.md). Gunakan php artisan config:clear dahulu jika sebelumnya menyimpan konfigurasi dalam cache. Pengujian mengisolasi database SQLite di memori dan memakai berkas serta data uji.

Mode lokal memakai MAIL_MAILER=log dan QUEUE_CONNECTION=sync. Buka storage/logs/laravel.log untuk melihat email lokal termasuk tautan reset. Perlakukan log sebagai data sensitif. Jika akun uji lupa sandi, gunakan email lengkap pada formulir Lupa kata sandi. Pengiriman email eksternal perlu pengaturan SMTP.

Webhook bersifat opsional dan nonaktif secara default. Bila FIT_WEBHOOK_URL dan FIT_WEBHOOK_TOKEN diisi, tujuan HTTPS yang dipercaya menerima POST berisi application_id dan status setelah pengiriman email pembaruan. Tidak ada layanan eksternal yang diperlukan untuk demo.

## Sebelum penggunaan operasional

- Buat instalasi server bersih tanpa seed demo. Gunakan composer install --no-dev --optimize-autoloader, .env khusus, APP_ENV=production, APP_DEBUG=false, APP_URL HTTPS, SESSION_SECURE_COOKIE=true dan kunci unik. Jalankan php artisan key:generate hanya saat menyiapkan kunci pertama. Cadangkan APP_KEY secara terpisah agar berkas terenkripsi tetap dapat dibaca.
- Arahkan document root server hanya ke **public/** dan beri hak tulis ke storage serta bootstrap/cache. Atur upload_max_filesize minimal 12M dan post_max_size minimal 64M. Perintah php run.php sudah mengaturnya untuk server lokal.
- Siapkan basis data lalu jalankan php artisan migrate --force pada target yang benar. Pengujian paket ini menggunakan SQLite. Verifikasi kembali driver database, batas unggah, kebijakan privasi, retensi data pelamar, pemindaian dokumen dan izin panitia sebelum memproses data asli.
- Gunakan SMTP yang sudah diverifikasi. Untuk antrean asinkron pilih QUEUE_CONNECTION=database dan jalankan php artisan queue:work --tries=3. Jalankan php artisan schedule:run setiap menit agar data reset dan token kedaluwarsa dibersihkan. Periksa antrean gagal dengan php artisan queue:failed.

## Sumber dan cakupan migrasi

[Website acuan](https://fit-rekrutmen-dosen.ditekincompany.chatgpt.site/) menggunakan halaman pratinjau di /pelamar/index.html. Paket ini memindahkan alur utama ke halaman Blade dengan rute server. Tata letak beberapa dashboard, formulir dan dialog disesuaikan. Kalender, tur interaktif dan layar simulasi lama dapat dilihat di **referensi/rekrutFIT-Site-v121.zip**. Arsip tersebut memuat kode asli versi 121 tanpa identitas hosting, riwayat Git, kredensial atau cache build. Tidak ada penyalinan database, akun, atau dokumen pengguna situs lama. Tidak ada perubahan pada situs yang sedang tayang.

Kedua panduan pengembangan tersedia di .agents/skills dan versi sumber dicatat di skills-lock.json. Lisensinya berada di docs/licenses. Paket ini sudah memuat keduanya. Perintah untuk memasang ulang di proyek lain tercantum di bawah ini.

~~~sh
npx skills add https://github.com/jeffallan/claude-skills --skill laravel-specialist
npx skills add https://github.com/affaan-m/ecc --skill laravel-tdd
~~~

Aset institusi tetap mengikuti ketentuan pemiliknya. Lihat public/pelamar/ASSET-SOURCES.txt dan lisensi font dan ikon di public/pelamar/assets.
