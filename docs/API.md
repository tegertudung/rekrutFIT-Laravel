# API rekrutFIT

Alamat lokal adalah http://127.0.0.1:8000/api. Kirim header `Accept: application/json`. Setelah masuk, gunakan `Authorization: Bearer <token>`. Token berlaku 24 jam. Web Blade memakai sesi dan CSRF secara terpisah.

## Uji dengan Postman

1. Impor `rekrutFIT.postman_collection.json` lalu pilih satu environment lokal di Postman. Isi nilai lokal `email` dan `password` dari hasil instalasi demo. Jangan bagikan environment atau mengunggah rahasia.
2. Jalankan **Masuk** lalu **Akun aktif**. Permintaan masuk menyimpan `data.token` pada variabel environment `fit_token`. Untuk mendaftar akun pelamar baru, gunakan alamat email berbeda.
3. Buka katalog dan pilih nilai `vacancy_id`. Gunakan `revision=0` saat membuat draf baru. Pada instalasi demo bersih, lowongan dengan ID 1 termasuk prodi RPLA.
4. Pilih berkas uji dalam formulir **Simpan draf beserta dokumen**. Respons sukses mengisi `application_id` dan `revision`. Periksa kembali sebelum memilih **Kirim lamaran**.
5. Untuk berpindah peran, keluar dan ganti nilai lokal email serta kata sandi. Masuk kembali lalu baca detail lamaran untuk mengambil nomor revisi aktif. Isi variabel `date` dengan tanggal mendatang dalam format YYYY-MM-DD untuk jadwal. Gunakan kode dosen unik. Jalankan tindakan satu per satu sesuai tahap seleksi.

## Rute

| Metode dan rute relatif | Hak akses | Isi atau hasil |
|---|---|---|
| POST /register | Publik | name, email, password, password_confirmation, device_name opsional. Membuat pelamar dan token |
| POST /login | Publik | email dapat berisi email atau username panitia, password, device_name opsional |
| GET /user | account:read | Identitas dan peran |
| POST /logout | Token aktif | Mencabut token saat ini, respons 204 |
| GET /vacancies | Publik | Katalog terbit, termasuk lowongan tutup. Lihat open dan is_sample |
| GET /applications | applications:read | Pelamar melihat miliknya. SDM melihat lamaran terkirim. Kaprodi dibatasi ke prodi akun |
| GET /applications/{id} | applications:read | Ringkasan status, pesan pelamar dan revisi |
| POST /vacancies/{id}/applications | applications:write, pelamar | Simpan draf atau perbaikan, termasuk multipart. Respons 201 untuk draf baru dan 200 untuk perubahan |
| POST /applications/{id}/submit | applications:write, pemilik | confirm bernilai true dan revision terbaru |
| POST /applications/{id}/actions/{action} | selection:write, panitia terkait | Tindakan panitia dan revision terbaru |

Respons autentikasi memuat `data.user`, `data.token`, `data.token_type`, dan `data.expires_at`. Daftar dipaginasi dengan 15 item per halaman. API ringkasan tidak menampilkan profil pribadi, berkas, isi catatan panitia, atau nilai mentah. Pakai portal web untuk membuka berkas, mengubah profil, pengelolaan lowongan, pemulihan kata sandi dan tanggapan pelamar atas jadwal.

## Formulir dan alur seleksi

Draf menerima sebagian data. Sebelum mengirim, pelamar perlu mengisi nama, pendidikan yang memenuhi syarat (S2 atau S3), bank, account_number sebagai string 5–30 digit, serta jad. Gunakan `none` jika belum memiliki jabatan akademik. Untuk jabatan lain lengkapi jad_program, jad_homebase dan dokumen jad. Gunakan multipart/form-data saat mengunggah.

Kolom dokumen wajib adalah `documents[diploma]`, `documents[transcript]`, `documents[cv]`, `documents[ktp]`, `documents[letter]`, `documents[toefl]`, dan `documents[photo]`. Sertifikat kompetensi bersifat opsional di `documents[certificate]`. Lihat `ApplicantRequest.php` untuk atribut lain.

| Pelaksana | action | Isian khusus |
|---|---|---|
| SDM | administration | decision review, revision atau rejected. Untuk review, verified berisi seluruh kunci dokumen wajib dan qualification. Untuk perbaikan atau penolakan isi message |
| Kaprodi | qualify | confirmed bernilai true |
| Kaprodi | schedule | date, start, end, location. Format waktu HH:mm WIB |
| Kaprodi | decline | message sebagai jawaban atas usulan perubahan waktu |
| Kaprodi | complete | confirmed bernilai true setelah sesi selesai, pelamar mengonfirmasi dan mengunggah materi |
| Kaprodi | direct | confirmed bernilai true. Melewati sesi atau membatalkan undangan sebelumnya |
| Kaprodi | sheet | scores berupa sebelas bilangan bulat 1–5 sesuai urutan StaffRubric. Tambahkan assessor untuk lembar kedua |
| Kaprodi | publish | confirmed bernilai true, decision passed atau rejected. Penolakan memerlukan note |
| SDM | pks | date, start, location |
| SDM | code | lecturer_code unik |

Setiap perubahan mengembalikan nomor revisi. Jika formulir tertinggal, baca kembali detail sebelum mengirim ulang. Kolom `message` dapat dibaca pelamar. Kolom `note` hanya untuk panitia. Keputusan tetap dibuat oleh panitia.

Status 401 menandakan token tidak berlaku, 403 berarti akses ditolak, 404 berarti data tidak ditemukan atau di luar cakupan, 409 berarti tahap tidak sesuai, 422 berarti validasi gagal, dan 429 berarti batas percobaan terlampaui. Gunakan HTTPS pada server di luar komputer lokal.
