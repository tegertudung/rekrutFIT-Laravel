@extends('layouts.app')
@section('title', 'Portal Pelamar')
@include('vacancies.assets')
@section('content')
<div class="vac-stack">
    <section class="vac-hero" aria-labelledby="welcome">
        <img src="{{ asset('desain/assets/campus-banner.jpg') }}" alt="Kampus Telkom University di Bandung" width="960" height="540" fetchpriority="high">
        <div>
            <p>{{ $applicant ? 'Selamat datang kembali' : 'Rekrutmen Dosen Luar Biasa' }}</p>
            <h1 id="welcome">{{ $applicant?->name ?? 'Portal Pelamar' }}</h1>
            <p>{{ $applicant ? 'Pelamar Dosen Luar Biasa' : 'Temukan lowongan mengajar di Fakultas Ilmu Terapan.' }}</p>
            <div class="vac-row">
                @if($applicant)
                    <a href="{{ route('applications.index') }}"><i data-lucide="file-text"></i> {{ $active }} lamaran aktif</a>
                @endif
                <a href="{{ route('vacancies.index') }}"><i data-lucide="briefcase-business"></i> {{ $vacancies->total() }} lowongan tersedia</a>
            </div>
        </div>
    </section>

    <section class="card vac-overview" aria-labelledby="faculty">
        <h2 id="faculty">Tentang Fakultas Ilmu Terapan</h2>
        <p class="muted">Kenali lingkungan mengajar Anda di Telkom University.</p>
        <dl>
            @foreach([
                ['building-2', count(config('programs')), 'Prodi rekrutmen', 'D3 dan S1 Terapan'],
                ['users-round', '150+', 'Dosen dan staf', ''],
                ['atom', '70+', 'Laboratorium', 'Praktikum, riset dan industri'],
                ['rocket', '8', 'Pusat penelitian', 'CoE dan Research Alliance'],
                ['graduation-cap', '13.000+', 'Alumni', ''],
                ['award', '3', 'Guru besar', 'Profesor'],
            ] as [$icon, $count, $title, $subtitle])
                <div>
                    <dt><i data-lucide="{{ $icon }}"></i>{{ $title }}</dt>
                    <dd>{{ $count }}</dd>
                    @if($subtitle)<dd class="muted">{{ $subtitle }}</dd>@endif
                </div>
            @endforeach
        </dl>
    </section>

    <section class="vac-carousel" aria-label="Informasi rekrutmen" aria-roledescription="karosel">
        <div class="vac-track" tabindex="0" aria-label="Geser untuk membaca informasi berikutnya">
            @foreach([
                ['megaphone', 'Informasi rekrutmen', 'Mengajar sesuai keahlian Anda', 'Cari mata kuliah dan periksa jadwal mengajar yang tersedia.', 'vacancies.index', 'Lihat lowongan'],
                ['graduation-cap', 'Persiapan lamaran', 'Tunjukkan keahlian dan pengalaman Anda', 'Siapkan profil, CV, ijazah, dan transkrip nilai sebelum melamar.', 'faq', 'Panduan dokumen'],
                ['users-round', 'Proses seleksi', 'Pantau setiap langkah lamaran Anda', 'Lihat tahapan seleksi dari pemeriksaan administrasi hingga penerbitan kode dosen.', 'faq', 'Lihat alur seleksi']
            ] as [$icon, $label, $heading, $body, $route, $cta])
                <article aria-label="{{ $loop->iteration }} dari {{ $loop->count }}">
                    <span class="vac-symbol"><i data-lucide="{{ $icon }}"></i></span>
                    <div><small>{{ $label }}</small><h2>{{ $heading }}</h2><p>{{ $body }}</p></div>
                    <a class="btn" href="{{ route($route) }}{{ $loop->last ? '#alur' : ($loop->first ? '' : '#dokumen') }}">{{ $cta }}</a>
                </article>
            @endforeach
        </div>
        <div class="vac-controls" hidden>
            <button type="button" data-step="-1" aria-label="Banner sebelumnya"><i data-lucide="chevron-left"></i></button>
            @foreach(range(1,3) as $number)
                <button type="button" data-slide="{{ $number - 1 }}" aria-label="Lihat banner {{ $number }}" aria-pressed="{{ $loop->first ? 'true' : 'false' }}"></button>
            @endforeach
            <button type="button" data-step="1" aria-label="Banner berikutnya"><i data-lucide="chevron-right"></i></button>
        </div>
    </section>
    @include('vacancies.guide')
    @if(!auth()->check() || $applicant)
        <section aria-label="Akses cepat" class="vac-shortcuts">
            @foreach([
                ['profile.edit','user-round','Lengkapi profil','Data diri, pendidikan, dan pengalaman'],
                ['vacancies.index','briefcase-business','Lowongan dosen', $vacancies->total().' lowongan dibuka'],
                ['applications.index','file-check-2','Lamaran saya', $applicant ? $active.' aktif · '.$drafts.' draf' : 'Pantau proses seleksi'],
                ['faq','messages-square','Panduan dan bantuan','Informasi proses pelamaran'],
            ] as [$destination, $icon, $title, $text])
                <a class="card" href="{{ route($destination) }}">
                    <span class="vac-symbol"><i data-lucide="{{ $icon }}"></i></span><strong>{{ $title }}</strong>
                    <span class="muted">{{ $text }}</span>
                </a>
            @endforeach
        </section>
    @endif
    <section id="terbaru" class="vac-stack" aria-label="Lowongan terbaru">
        <div class="vac-between">
            <h2>Lowongan terbaru</h2>
            <a class="vac-link" href="{{ route('vacancies.index') }}">Lihat semua lowongan</a>
        </div>
        @include('vacancies.list')
    </section>
    <section class="card vac-partners">
        <h2>Mitra kerja sama</h2>
        <div>
            @foreach(['kominfo.png'=>'Kominfo', 'telkom-indonesia.png'=>'Telkom Indonesia', 'diskominfo-bandung.jpg'=>'Diskominfo Kota Bandung', 'icon-plus.jpg'=>'ICON+', 'kadin.png'=>'KADIN Indonesia', 'voksel.png'=>'PT Voksel Electric Tbk', 'kpknl.png'=>'KPKNL Bandung'] as $file => $name)
                <img src="{{ asset('pelamar/assets/partners/'.$file) }}" alt="{{ $name }}" loading="lazy" width="180" height="94">
            @endforeach
        </div>
        <a class="vac-link" href="https://magang-sas.telkomuniversity.ac.id/daftar-mitra/" target="_blank" rel="noopener noreferrer">Lihat semua mitra kerja sama <i data-lucide="external-link"></i></a>
    </section>
</div>
@endsection
