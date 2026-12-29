@php
    [$heading,$copy,$action,$submit] = match ($page) {
        'login' => ['Masuk ke rekrutFIT','Satu portal untuk Pelamar, SDM Fakultas, dan Kaprodi.','login.store','Masuk'],
        'register' => ['Buat akun pelamar','Gunakan email aktif agar Anda bisa menerima kabar tentang lamaran.','register.store','Buat akun'],
        'forgot' => ['Lupa kata sandi?','Masukkan email yang Anda gunakan saat mendaftar.','password.email','Kirim tautan'],
        'reset' => ['Ganti kata sandi','Setelah disimpan, semua perangkat perlu masuk kembali.','password.update','Simpan kata sandi'],
    };
    $newPassword = in_array($page,['register','reset']);
@endphp
<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $heading }} · rekrutFIT</title>
    <link rel="icon" href="/pelamar/favicon.svg">
    <link rel="preload" as="font" href="/pelamar/assets/jakarta-variable.ttf" type="font/ttf" crossorigin>
    <link rel="stylesheet" href="/portal.css">
    <link rel="stylesheet" href="/pelamar/login.css">
    <link rel="stylesheet" href="/assets/faculty-branding.css">
    <link rel="stylesheet" href="/pelamar/unified-entry.css">
    <link rel="stylesheet" href="/auth.css">
    <script defer src="/pelamar/assets/lucide.min.js"></script><script defer src="/portal.js"></script>
</head>
<body>
<div class="fit-login fit-unified-entry">
    <main class="fit-login-main" id="main">
        <header class="fit-login-header">
            <div class="fit-login-brand">@include('layouts.marks')<span><a href="{{ route('home') }}">rekrutFIT</a><small>Rekrutmen Dosen Luar Biasa</small></span></div>
            <a class="fit-login-back" href="{{ route('vacancies.index') }}"><i data-lucide="briefcase-business"></i><span>Lowongan</span></a>
        </header>
        <div class="fit-login-center"><div class="fit-login-content">
            <header class="fit-login-intro"><h1>{{ $heading }}</h1><p>{{ $copy }}</p></header>
            @include('layouts.messages')
            <form method="post" class="fit-login-form" action="{{ route($action) }}">
                @csrf
                @if($page==='reset')<input type="hidden" name="token" value="{{ $token }}">@endif
                <div class="fit-login-fields">
                    @if($page==='register')
                        <div class="fit-login-field"><label for="name">Nama lengkap</label>
                            <input name="name" id="name" autocomplete="name" maxlength="100" value="{{ old('name') }}" placeholder="Nama lengkap Anda" required>
                        </div>
                    @endif
                    <div class="fit-login-field">
                        <label for="email">{{ $page==='login'?'Email atau username':'Email' }}</label>
                        <input type="{{ $page==='login'?'text':'email' }}" name="email" id="email" autocomplete="{{ $page==='login'?'username':'email' }}" autocapitalize="none" spellcheck="false" maxlength="254" required value="{{ old('email',$email??'') }}" placeholder="{{ $page==='login'?'Masukkan email atau username':'nama@contoh.id' }}">
                    </div>
                    @if($page!=='forgot')
                        @foreach($newPassword?['password','password_confirmation']:['password'] as $id)
                            <div class="fit-login-field">
                                <div class="fit-login-label-row">
                                    <label for="{{ $id }}">{{ $id==='password'?'Kata sandi':'Konfirmasi kata sandi' }}</label>
                                    @if($page==='login')<a href="{{ route('password.request') }}">Lupa kata sandi?</a>@endif
                                </div>
                                <div class="fit-login-password">
                                    <input id="{{ $id }}" name="{{ $id }}" type="password" @if($newPassword) minlength="10" @endif required autocomplete="{{ $newPassword?'new-password':'current-password' }}" placeholder="{{ $id==='password'?'Masukkan kata sandi':'Ulangi kata sandi' }}">
                                    <button type="button" class="fit-login-eye" aria-controls="{{ $id }}" aria-pressed="false" aria-label="Tampilkan kata sandi"><i data-lucide="eye"></i></button>
                                </div>
                                @if($newPassword&&$id==='password')<small class="muted">Minimal 10 karakter dengan huruf dan angka.</small>@endif
                            </div>
                        @endforeach
                    @endif
                </div>
                <button class="fit-login-submit" type="submit">{{ $submit }}</button>
            </form>
            @if($page==='login')
                <p class="fit-login-signup">Ingin melamar sebagai dosen? <a href="{{ route('register') }}">Buat akun pelamar</a></p>
                <section class="fit-programs">
                    <h2>Program Studi Fakultas Ilmu Terapan</h2>
                    <ul>
                    @foreach(config('programs')+['rti'=>['name'=>'S2 Terapan Rekayasa Teknologi Informasi','logo'=>'/pelamar/assets/S2_Terapan_Rekayasa_Teknologi_Informasi.png']] as $id=>$program)
                        <li>
                            <button class="fit-mark" type="button" popovertarget="fit-mark-{{ $id }}" aria-haspopup="dialog" aria-label="{{ $program['name'] }}" title="{{ $program['name'] }}">
                                <span class="fit-mark-symbol" data-mark="{{ $id }}"><img src="{{ $program['logo'] }}" alt=""></span>
                            </button>
                            <div id="fit-mark-{{ $id }}" class="fit-entry-pop fit-mark-pop" popover role="dialog" aria-label="{{ $program['name'] }}">
                                <button type="button" class="fit-pop-close" popovertarget="fit-mark-{{ $id }}" popovertargetaction="hide" aria-label="Tutup"><i data-lucide="x"></i></button>
                                <img src="{{ $program['logo'] }}" alt=""><h3>{{ $program['name'] }}</h3>
                            </div>
                        </li>
                    @endforeach
                    </ul>
                </section>
            @else
                <p class="fit-login-signup"><a href="{{ route('login') }}">Kembali ke halaman masuk</a></p>
            @endif
        </div></div>
        <footer class="fit-login-footer"><span>© {{ now()->year }} Fakultas Ilmu Terapan</span><a href="{{ route('faq') }}"><i data-lucide="circle-help"></i>Bantuan</a></footer>
    </main>
    <aside class="fit-login-visual" aria-label="Kampus Telkom University">
        <img class="fit-login-photo" src="/desain/assets/campus-banner.jpg" alt="Gedung Landmark Tower di kampus Telkom University, Bandung">
        <div class="fit-login-story">
            <h2>Rekrutmen<br>Dosen Luar Biasa</h2>
            <p>Jelajahi bidang mengajar dan persyaratan yang dibuka oleh program studi di Fakultas Ilmu Terapan.</p>
            <a class="fit-login-explore" href="{{ route('vacancies.index') }}">Lihat lowongan dosen</a>
        </div>
        <div class="fit-login-visual-footer"><span><i data-lucide="map-pin"></i>Bandung, Indonesia</span><span>Fakultas Ilmu Terapan</span></div>
    </aside>
</div>
</body></html>
