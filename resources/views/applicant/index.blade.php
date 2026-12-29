@extends('layouts.app')
@section('title','Lamaran saya')
@push('styles')
<link rel="stylesheet" href="{{ asset('applicant.css') }}">
@endpush
@section('content')
<div class="ap-stack">
    <header class="ap-header">
        <div>
            <h1>Lamaran saya</h1>
            <p class="muted">Lanjutkan draf dan pantau tahapan seleksi di setiap program studi.</p>
        </div>
        <a class="btn" href="{{ route('vacancies.index') }}"><i data-lucide="briefcase-business"></i> Cari lowongan</a>
    </header>
    @forelse ($applications as $application)
        @php($job = $application->vacancy)
        <article class="card ap-listing">
            @if ($logo = config("programs.{$job->program}.logo"))
                <img class="ap-logo" src="{{ $logo }}" alt="">
            @endif
            <div class="ap-grow">
                <span class="ap-code">{{ $job->code }}</span>
                <h2>{{ $job->title }}</h2>
                <p class="muted">{{ $job->program_name }}</p>
                <small class="muted">Diperbarui {{ $application->updated_at->translatedFormat('j M Y, H:i') }} WIB</small>
            </div>
            <span class="ap-pill" data-stage="{{ $application->status }}">{{ $application->status_label }}</span>
            <a class="btn secondary" href="{{ route('applications.show',$application) }}">
                {{ $application->status === 'draft' ? 'Tinjau draf' : 'Lihat progres' }}
            </a>
        </article>
    @empty
        <section class="card ap-empty">
            <span class="ap-stamp"><i data-lucide="folder-open"></i></span>
            <h2>Belum ada lamaran</h2>
            <p class="muted">Lengkapi profil untuk mengisi data dan dokumen secara otomatis saat melamar.</p>
            <a class="btn secondary" href="{{ route('profile.edit') }}">Lengkapi profil</a>
        </section>
    @endforelse
</div>
@endsection
