# Laporan pemeriksaan rekrutFIT

Pengujian lokal pada 29 Desember 2026 menggunakan PHP 8.4.29, Laravel 13.49.0, Sanctum 4.5.0, PHPUnit 12.5.52 dan SQLite.

| Komponen | Hasil |
|---|---|
| Laravel | 60 tes lulus, 938 asersi |
| Cakupan baris di app/ | 880 dari 917 baris yang dapat dieksekusi (95,97%) |
| AuthController | 41 dari 41 baris, 10 dari 10 metode |
| Sumber situs versi 121 | 264 tes JavaScript lulus, terpisah dari tes Laravel |
| Cache rute, kompilasi Blade dan validasi Composer | Lulus |
| Pratinjau browser desktop | Beranda, halaman masuk, tombol tampilkan kata sandi, daftar dan katalog diperiksa |

Cakupan dihitung oleh PCOV pada folder app/. Angka ini tidak mengukur seluruh cabang logika, keamanan produksi, atau kesamaan tampilan setiap halaman.

## Skenario yang diuji

- Registrasi tanpa hak panitia, penolakan peran dari klien, login email dan username, pembatasan percobaan, perlindungan CSRF, rotasi sesi, logout, reset sekali pakai serta pencabutan sesi dan token.
- API Bearer, kemampuan token, token kedaluwarsa dan akses lintas akun. Uji tulis mencakup draf multipart, pengiriman, review SDM dan persetujuan Kaprodi.
- Relasi Eloquent, atribut terhitung, enkripsi, pembatasan prodi, status publik dan tenggat akhir hari WIB.
- Penerbitan lowongan, validasi dokumen, penyimpanan privat, perbaikan sebelum kirim ulang, konfirmasi dan usulan perubahan jadwal, penilaian langsung atau terjadwal, PKS dan kode dosen.
- Pengganti layanan Queue, Mail, Notification, Http dan Storage. Pemeriksaan email dan webhook memakai simulasi lokal. Pengujian tidak mengirimkan dokumen atau notifikasi ke pihak luar.

Hasil mentah ada pada [phpunit-result.json](phpunit-result.json) dan [coverage.txt](coverage.txt). Untuk meninjau pengujian asli, ekstrak arsip situs referensi, lalu jalankan node --test tests/*.test.mjs dari folder hasil ekstraksi dengan Node.js 22.13 atau lebih baru.

Pengujian otomatis browser untuk seluruh perangkat, server produksi, SMTP, webhook nyata dan database selain SQLite berada di luar pemeriksaan ini.
