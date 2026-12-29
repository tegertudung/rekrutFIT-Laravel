@extends('layouts.app')
@section('title', 'FAQ dan Bantuan')
@include('vacancies.assets')
@section('content')
@php
    $questions = [
        ['Akun', 'Bagaimana cara masuk atau membuat akun?', 'Anda bisa melihat daftar lowongan tanpa masuk. Pilih Buat akun untuk mendaftar sebagai pelamar dengan nama, email, dan kata sandi. Setelah itu, gunakan email dan kata sandi tersebut untuk masuk.'],
        ['Akun', 'Bagaimana jika saya lupa kata sandi?', 'Buka halaman Masuk, pilih Lupa kata sandi, lalu masukkan email akun. Gunakan tautan pengaturan ulang yang dikirim ke email Anda.'],
        ['Akun', 'Bisakah saya menggunakan profil untuk lowongan lain?', 'Ya. Simpan data dan dokumen di Profil agar terisi saat membuat lamaran baru. Perbarui berkas yang khusus untuk tiap lowongan, seperti surat lamaran. Perubahan profil tidak mengubah lamaran yang sudah dikirim.'],
        ['Lowongan', 'Bagaimana cara mencari mata kuliah yang sesuai?', 'Buka Lowongan Dosen dan ketik nama mata kuliah, keahlian, atau kode prodi. Buka Filter lanjutan untuk memilih program studi, hari mengajar, status, dan pendidikan minimum. Tekan Terapkan filter.'],
        ['Lowongan', 'Apakah lulusan baru S2 boleh melamar?', 'Anda dapat memilih lowongan dengan syarat minimal S2. Periksa kualifikasi tambahan di setiap lowongan. Jika belum memiliki Jabatan Akademik Dosen (JAD), pilih Belum memiliki JAD pada formulir.'],
        ['Lamaran', 'Kapan batas pengiriman lamaran?', 'Pendaftaran berakhir pada pukul 23.59 WIB di tanggal batas lamaran. Kaprodi juga dapat menutup pendaftaran lebih awal. Simpan draf agar dapat melanjutkan isian sebelum pendaftaran ditutup.'],
        ['Lamaran', 'Bagaimana cara mengirim atau melanjutkan draf?', 'Buka detail lowongan dan pilih Lamar lowongan. Lengkapi data serta unggah berkas. Anda bisa melanjutkan draf dari Lamaran Saya. Periksa isian, centang persetujuan, lalu kirim. Draf belum masuk ke antrean pemeriksaan SDM.'],
        ['Dokumen', 'Berkas apa saja yang perlu saya siapkan?', 'Siapkan ijazah, transkrip, CV, KTP, surat lamaran, TOEFL, dan pas foto berlatar merah. Lengkapi nama bank serta nomor rekening. Lampirkan SK JAD jika Anda sudah memiliki jabatan tersebut. Sertifikat kompetensi bersifat opsional.'],
        ['Dokumen', 'Apa format dan ukuran berkas yang diterima?', 'Gunakan PDF untuk dokumen dan JPG, PNG, atau WebP untuk pas foto. Ukuran maksimal tiap berkas 5 MB. Materi microteaching dapat diunggah sebagai PDF atau PPTX hingga 10 MB.'],
        ['Dokumen', 'Bagaimana cara mengirim perbaikan berkas?', 'Buka Lamaran Saya dan pilih lamaran berstatus Perlu perbaikan. Baca catatan SDM, perbarui data atau unggah berkas pengganti, lalu periksa dan kirim kembali.'],
        ['Seleksi', 'Di mana jadwal microteaching ditampilkan?', 'Buka detail di Lamaran Saya untuk melihat waktu dan lokasi setelah Kaprodi menerbitkan jadwal. Unggah materi dan konfirmasi kehadiran, atau ajukan perubahan jadwal jika diperlukan.'],
        ['Seleksi', 'Apa langkah berikutnya setelah lolos?', 'Periksa informasi penandatanganan Perjanjian Kerja Sama (PKS) dari SDM di detail lamaran. Kode dosen akan tampil setelah diterbitkan oleh SDM.'],
    ];
@endphp
<div class="vac-stack">
    <header><h1>FAQ dan Bantuan</h1><p class="muted">Panduan penggunaan Portal Pelamar rekrutFIT.</p></header>
    <section class="vac-guide">
        <span class="vac-symbol"><i data-lucide="messages-square"></i></span>
        <div><h2>Ada yang ingin Anda ketahui?</h2><p>Cari jawaban berdasarkan topik atau kata kunci.</p></div>
        <input type="search" data-faq-search placeholder="Cari pertanyaan" aria-label="Cari pertanyaan" hidden>
    </section>
    <div class="vac-columns">
        <section class="vac-stack" id="dokumen" aria-label="Pertanyaan populer">
            <div class="vac-row vac-topics" hidden>
                @foreach(['Semua', 'Akun', 'Lowongan', 'Lamaran', 'Dokumen', 'Seleksi'] as $topic)
                    <button type="button" class="btn secondary" data-topic="{{ $topic }}" aria-pressed="{{ $loop->first ? 'true' : 'false' }}">{{ $topic }}</button>
                @endforeach
            </div>
            @foreach($questions as [$topic, $question, $answer])
                <details class="card vac-question" data-section="{{ $topic }}">
                    <summary>{{ $question }} <i data-lucide="plus"></i></summary>
                    <p>{{ $answer }}</p>
                </details>
            @endforeach
            <p class="muted" role="status" data-empty hidden>Jawaban belum ditemukan. Coba kata kunci atau kategori lain.</p>
        </section>
        <aside class="card vac-stack" id="alur">
            <h2>Alur pendaftaran dosen</h2>
            <ol class="vac-flow">
                @foreach([
                    ['Lengkapi profil', 'Data diri, pendidikan, dan bidang keahlian'],
                    ['Pilih lowongan', 'Periksa persyaratan dan jadwal'],
                    ['Kirim lamaran', 'Unggah dokumen dan tinjau isian'],
                    ['Pemeriksaan administrasi', 'SDM memeriksa berkas dan Kaprodi menilai kualifikasi'],
                    ['Microteaching', 'Kaprodi menjadwalkan dan mengumumkan hasil seleksi'],
                    ['Tanda tangan PKS', 'SDM mengirimkan jadwal kepada peserta yang lolos'],
                    ['Penerbitan kode dosen', 'Buka detail lamaran untuk melihat kode Anda'],
                ] as [$label, $description])
                    <li><strong>{{ $label }}</strong><span class="muted">{{ $description }}</span></li>
                @endforeach
            </ol>
            <a class="btn" href="{{ route('vacancies.index') }}">Pilih lowongan</a>
            @if(!auth()->user()?->isStaff())
                <a class="btn secondary" href="{{ route('applications.index') }}">Buka Lamaran Saya</a>
            @endif
            <a class="vac-link" href="https://servicedesk.telkomuniversity.ac.id/aktivasissopegawai/" target="_blank" rel="noopener noreferrer">Panduan aktivasi SSO dosen <i data-lucide="external-link"></i></a>
        </aside>
    </div>
</div>
@endsection
