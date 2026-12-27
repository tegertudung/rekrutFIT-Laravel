# rekrutFIT | Demo portal pelamar Laravel 12

Adaptasi lokal halaman publik https://fit-rekrutmen-dosen.ditekincompany.chatgpt.site/pelamar/#/programs
untuk demonstrasi. Aset dan identitas lembaga tetap milik pemilik masing-masing.
Pastikan izin penggunaan sebelum publikasi. Repositori asli dan data produksi tidak disertakan.

## Menjalankan
Ekstrak seluruh ZIP. Buka terminal di folder fit (ada file artisan).
Gunakan PHP CLI 8.2 atau lebih baru dengan ekstensi Laravel, termasuk mbstring, openssl, XML, fileinfo dan PDO.
Folder vendor disertakan. Jika tidak lengkap, jalankan composer install --no-dev.

1. Salin .env.example menjadi .env. Di Windows gunakan copy .env.example .env, di macOS/Linux gunakan cp .env.example .env.
2. Jalankan php artisan key:generate
3. Jalankan php artisan serve
4. Buka http://127.0.0.1:8000 lalu cari lowongan atau pilih program studi.
   Alamat lokal langsung http://127.0.0.1:8000/pelamar#/programs

Tidak perlu npm, migrasi, atau server MySQL untuk demo. Gunakan root domain lokal dengan direktori web public.
Jika perlu membersihkan cache setelah mengedit, jalankan php artisan optimize:clear.

## Isi
- routes/web.php memuat halaman dan data dari Laravel.
- resources/views/pelamar.blade.php menyisipkan data ke halaman.
- resources/portal.json berisi konten contoh termasuk programs dan openings. Pertahankan ID terkait ketika mengedit.
- public/app.js, modul JavaScript, CSS dan assets menangani interaksi serta tampilan. Navigasi setelah tanda # diproses browser.

Gunakan data fiktif. Login, pengajuan, dokumen dan status merupakan simulasi sisi browser. Sebagian isian dapat tersimpan di browser. Tidak ada pengiriman ke institusi maupun integrasi server produksi. Jangan gunakan untuk pengumpulan dokumen pribadi. Halaman lain di luar portal pelamar tidak termasuk dalam lingkup demo.
