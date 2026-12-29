@extends('layouts.app')
@section('title', $sdm ? 'Portal SDM FIT' : 'Portal Kaprodi')
@push('styles')
    <link rel="stylesheet" href="{{ asset('staff.css') }}">
@endpush
@section('content')
@php
    $queues = $sdm
        ? [['submitted', 'Administrasi', 'folder-check'], ['results', 'Hasil dari Kaprodi', 'graduation-cap'], ['passed', 'Siapkan PKS', 'file-signature'], ['pks', 'Kirim kode dosen', 'badge-check']]
        : [['review', 'Tinjau berkas', 'folder-check'], ['qualified', 'Atur jadwal', 'calendar-plus'], ['scheduled', 'Microteaching', 'presentation'], ['assessment', 'Penilaian', 'clipboard-list']];
    $next = collect($queues)->first(fn ($queue) => $queue[0] !== 'results' && ($counts[$queue[0]] ?? 0) > 0);
@endphp
<div class="staff-flow">
    <header class="staff-hero">
        <div>
            <span>Selamat datang kembali, {{ $actor->name }}</span>
            <h1>{{ $sdm ? 'Tim SDM FIT' : 'Kaprodi '.config('programs.'.$actor->program.'.name') }}</h1>
            <p>Rekrutmen Dosen Luar Biasa</p>
            <div class="staff-flex">
                <a href="{{ route('staff.index') }}#daftar"><i data-lucide="users-round"></i>{{ $counts['all'] }} lamaran masuk</a>
                <a href="{{ route('vacancies.manage') }}"><i data-lucide="briefcase-business"></i>{{ $sdm ? 'Pantau lowongan' : 'Kelola lowongan' }}</a>
            </div>
        </div>
        <i data-lucide="{{ $sdm ? 'briefcase-business' : 'graduation-cap' }}" aria-hidden="true"></i>
    </header>
    @if ($next)
        <aside class="staff-tip">
            <i data-lucide="{{ $next[2] }}"></i>
            <div><strong>{{ $next[1] }}</strong><br>{{ $counts[$next[0]] }} lamaran menunggu tindak lanjut Anda.</div>
            <a href="{{ route('staff.index', ['status'=>$next[0]]) }}#daftar">Lihat antrean</a>
        </aside>
    @endif
    <nav class="staff-queues" aria-label="Antrean seleksi">
        @foreach ($queues as [$value,$label,$icon])
            <a class="card" href="{{ route('staff.index', ['status'=>$value]) }}#daftar" @if($selected === $value) aria-current="page" @endif>
                <i data-lucide="{{ $icon }}"></i>
                <b>{{ $counts[$value] ?? 0 }}</b>
                <strong>{{ $label }}</strong>
            </a>
        @endforeach
    </nav>
    <section class="card" id="daftar">
        <div class="staff-split"><h2>{{ $filters[$selected] }}</h2><span class="badge">{{ $applications->total() }} lamaran</span></div>
        <form method="get" action="{{ route('staff.index') }}#daftar" class="staff-search">
            <label>Cari pelamar atau lowongan
                <input type="search" name="q" value="{{ $q }}" maxlength="100" placeholder="Nama, email, mata kuliah atau kode">
            </label>
            <label>Tahap seleksi
                <select name="status">
                    @foreach ($filters as $value=>$label)
                        <option value="{{ $value }}" @selected($selected===$value)>{{ $label }} ({{ $counts[$value] ?? 0 }})</option>
                    @endforeach
                </select>
            </label>
            <button class="btn" type="submit">Tampilkan</button>
            <a href="{{ route('staff.index') }}#daftar" class="btn secondary">Atur ulang</a>
        </form>
        @forelse ($applications as $item)
            <article class="staff-row">
                <div><strong>{{ $item->user->name }}</strong><small>{{ $item->user->email }}</small></div>
                <div><strong>{{ $item->vacancy->title }}</strong><small>{{ $item->vacancy->program_name }} · {{ $item->vacancy->code }}</small></div>
                <div>
                    <span class="badge">{{ $item->status_label }}</span>
                    @if ($item->status === 'scheduled')
                        <small>{{ $item->schedule['date'] }} · {{ $item->schedule['start'] }} WIB</small>
                        <small>{{ ($item->schedule['reschedule']['status'] ?? null)==='pending' ? 'Ada usulan jadwal' : ($item->confirmed_at ? 'Kehadiran dikonfirmasi' : 'Menunggu konfirmasi') }}</small>
                    @else
                        <small>Dikirim {{ $item->submitted_at?->translatedFormat('d M Y') }}</small>
                    @endif
                </div>
                <a class="btn secondary" aria-label="Buka lamaran {{ $item->user->name }}" href="{{ route('staff.show', $item) }}">Detail</a>
            </article>
        @empty
            <div class="staff-empty"><i data-lucide="inbox"></i>
                <strong>Belum ada lamaran{{ $q || $selected !== 'all' ? ' yang sesuai' : '' }}.</strong>
                <span>{{ $q || $selected !== 'all' ? 'Atur ulang filter untuk melihat semua lamaran.' : 'Lamaran yang dikirim pelamar akan muncul di sini.' }}</span>
            </div>
        @endforelse
        @if ($applications->hasPages())
            <nav class="staff-split" aria-label="Halaman daftar pelamar">
                <span>Halaman {{ $applications->currentPage() }} dari {{ $applications->lastPage() }}</span>
                <div class="staff-flex">
                    @if (!$applications->onFirstPage())<a class="btn secondary" href="{{ $applications->previousPageUrl() }}#daftar">Sebelumnya</a>@endif
                    @if ($applications->hasMorePages())<a class="btn secondary" href="{{ $applications->nextPageUrl() }}#daftar">Berikutnya</a>@endif
                </div>
            </nav>
        @endif
    </section>
</div>
@endsection
