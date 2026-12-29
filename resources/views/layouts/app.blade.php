<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>@yield('title', 'Rekrutmen Dosen Luar Biasa') · rekrutFIT</title>
    <link rel="icon" href="/pelamar/favicon.svg">
    <link rel="preload" href="/pelamar/assets/jakarta-variable.ttf" as="font" type="font/ttf" crossorigin>
    <link rel="stylesheet" href="/assets/faculty-branding.css">
    <link rel="stylesheet" href="/portal.css">
    @stack('styles')
    <script defer src="/pelamar/assets/lucide.min.js"></script>
    <script defer src="/portal.js"></script>
</head>
@php
    $viewer = auth()->user();
    $staff = $viewer?->isStaff();
    $nav = $staff
        ? [['staff.index','clipboard-list','Seleksi'],['vacancies.manage','briefcase-business','Kelola lowongan'],['vacancies.index','library','Katalog']]
        : [['home','house','Dashboard'],['vacancies.index','briefcase-business','Lowongan Dosen']];
    if ($viewer && !$staff) {
        $nav[]=['applications.index','files','Lamaran Saya'];
        $nav[]=['profile.edit','user-round','Profil'];
    }
    $nav[]=['faq','circle-help','Bantuan'];
@endphp
<body class="role-{{ $viewer?->role ?? 'pelamar' }}">
<a href="#main" class="fit-skip">Lewati navigasi</a>
<header class="fit-top">
    <div class="fit-top-inner">
        <div class="fit-brand">
            @include('layouts.marks')
            <a class="fit-title" href="{{ route($staff?'staff.index':'home') }}">rekrutFIT
                <small>{{ match($viewer?->role){'sdm'=>'SDM Fakultas','kaprodi'=>'Kaprodi · '.strtoupper(config('programs.'.$viewer->program.'.code')),default=>'Portal Pelamar'} }}</small>
            </a>
        </div>
        <nav aria-label="Menu utama" class="fit-nav">
            @foreach($nav as [$target,$icon,$label])
                @php($active=request()->routeIs($target)||match($target){'staff.index'=>request()->routeIs('staff.*'),'applications.index'=>request()->routeIs('applications.*'),'vacancies.index'=>request()->routeIs('vacancies.show'),'vacancies.manage'=>request()->routeIs('vacancies.create','vacancies.edit'),default=>false})
                <a href="{{ route($target) }}" @if($active) aria-current="page" @endif><i data-lucide="{{ $icon }}"></i>{{ $label }}</a>
            @endforeach
        </nav>
        <div class="fit-session">
            @guest
                <a class="btn secondary" href="{{ route('login') }}">Masuk</a>
                <a class="btn" href="{{ route('register') }}">Buat akun</a>
            @else
                <details class="fit-account">
                    <summary><b>{{ mb_strtoupper(mb_substr($viewer->name,0,1)) }}</b><span>{{ Str::limit($viewer->name,16) }}</span><i data-lucide="chevron-down"></i></summary>
                    <div class="fit-pop">
                        <strong>{{ $viewer->name }}</strong>
                        <span class="muted">{{ $viewer->email }}</span>
                        @if($viewer->program)<small>{{ config('programs.'.$viewer->program.'.name') }}</small>@endif
                        @unless($staff)<a href="{{ route('profile.edit') }}">Kelola profil</a>@endunless
                        <form method="post" action="{{ route('logout') }}">@csrf<button class="btn secondary"><i data-lucide="log-out"></i>Keluar</button></form>
                    </div>
                </details>
            @endguest
        </div>
    </div>
</header>
<main class="fit-page" id="main">
    @include('layouts.messages')
    @yield('content')
</main>
<footer class="fit-bottom"><span>© {{ now()->year }} Fakultas Ilmu Terapan · Telkom University</span><a href="{{ route('faq') }}">Bantuan</a></footer>
@stack('scripts')
</body>
</html>
