@extends('layouts.app')
@section('title', $vacancy->title)
@include('vacancies.assets')
@section('content')
<div class="vac-stack" data-program="{{ $vacancy->program }}">
    <div class="vac-between">
        <a class="vac-link" href="{{ route('vacancies.index') }}"><i data-lucide="chevron-left"></i> Kembali ke daftar lowongan</a>
        @if(auth()->user()?->isStaff())
            <a class="vac-link" href="{{ route('vacancies.manage') }}">Kelola lowongan</a>
        @endif
    </div>
    <section class="card vac-top vac-detail">
        <img class="vac-logo" src="{{ asset($program['logo']) }}" alt="">
        <div>
            <div class="vac-row"><span class="vac-tag">{{ $vacancy->program_name }}</span>@include('vacancies.status')</div>
            <h1>{{ $vacancy->title }}</h1>
            <div class="vac-row vac-pills"><span>Dosen Luar Biasa</span><span>{{ $program['category'] }}</span><span>Semester {{ $vacancy->semester }}</span><span>{{ $vacancy->code }}</span></div>
        </div>
        <div class="vac-status">
            @include('vacancies.apply')
        </div>
    </section>
    @if($vacancy->is_sample)
        <div class="vac-sample"><i data-lucide="info"></i>Lowongan ini menggunakan data contoh. Kuota, jadwal, dan honor hanya untuk simulasi.</div>
    @endif
    <div class="vac-columns">
        <div class="vac-stack">
            <section class="card">
                <h2>Informasi lowongan</h2>
                @include('vacancies.facts')
                @if($vacancy->salary_min && $vacancy->salary_max)
                    <p>Honor per pertemuan <strong>Rp{{ number_format($vacancy->salary_min, 0, ',', '.') }} – Rp{{ number_format($vacancy->salary_max, 0, ',', '.') }}</strong></p>
                @endif
                <h3>Jadwal mengajar</h3>
                <div class="vac-week">
                    @forelse($vacancy->schedule ?? [] as $slot)
                        <div class="vac-between">
                            <strong>{{ $slot['day'] }}</strong>
                            <span class="muted">{{ !empty($slot['start']) ? $slot['start'].'–'.$slot['end'].' WIB' : 'Jam belum ditetapkan' }}</span>
                            <span @class(['vac-badge', 'vac-open' => $slot['available']])>{{ $slot['available'] ? 'Tersedia' : 'Tidak tersedia' }}</span>
                        </div>
                    @empty
                        <p class="muted">Jadwal belum ditetapkan oleh program studi.</p>
                    @endforelse
                </div>
                <p class="muted">{{ $vacancy->isOpen() ? 'Pendaftaran berakhir pukul 23.59 WIB pada tanggal batas lamaran.' : 'Pendaftaran sudah ditutup. Lamaran yang sudah masuk tetap diproses.' }}</p>
            </section>
            <section class="card vac-stack">
                <h2>Deskripsi mengajar</h2>
                <div class="vac-prose">{{ $vacancy->description }}</div>
                <h3>Kualifikasi dan persyaratan</h3>
                <div>Pendidikan minimal <strong>{{ $vacancy->minimum_education === 'S3' ? 'S3 — Doktor' : 'S2 — Magister' }}</strong> dalam bidang yang relevan.</div>
                @if($vacancy->requirements)<div class="vac-prose">{{ $vacancy->requirements }}</div>@endif
                <h3>Dokumen lamaran</h3>
                <div class="vac-row vac-pills">
                    @foreach(\App\Services\ApplicantDocuments::REQUIRED as $kind)
                        <span><i data-lucide="file-check"></i> {{ \App\Services\ApplicantDocuments::LABELS[$kind] }}</span>
                    @endforeach
                </div>
                <p class="muted">Siapkan juga data rekening dan SK Jabatan Akademik Dosen jika sudah memiliki jabatan akademik. Sertifikat kompetensi dapat ditambahkan bila ada.</p>
                <div class="vac-between">
                    <a class="vac-link" href="{{ route('faq') }}#dokumen">Panduan dokumen</a>
                    @include('vacancies.apply')
                </div>
            </section>
        </div>
        <aside class="vac-stack">
            <section class="card vac-stack">
                <h2>Tentang program studi</h2>
                <img class="vac-logo" src="{{ asset($program['logo']) }}" alt="">
                <strong>{{ $vacancy->program_name }}</strong>
                <span>{{ $program['focus'] }}</span>
                <span class="muted">Fakultas Ilmu Terapan · Telkom University</span>
                <a class="vac-link" href="{{ $program['url'] }}" target="_blank" rel="noopener noreferrer">Kurikulum prodi <i data-lucide="external-link"></i></a>
            </section>
            <section class="card vac-stack">
                <h2>Keahlian yang dibutuhkan</h2>
                <div class="vac-row vac-skills">
                    @foreach($vacancy->skills ?? [] as $skill)<span>{{ $skill }}</span>@endforeach
                </div>
            </section>
            @if($more->isNotEmpty())
                <section class="card vac-stack">
                    <h2>Lowongan lain di prodi ini</h2>
                    @foreach($more as $other)<a class="vac-link" href="{{ route('vacancies.show', $other) }}">{{ $other->title }}</a>@endforeach
                </section>
            @endif
            <button type="button" class="btn secondary" data-copy="{{ route('vacancies.show', $vacancy) }}" hidden><i data-lucide="link"></i><span aria-live="polite">Salin tautan lowongan</span></button>
        </aside>
    </div>
</div>
@endsection
