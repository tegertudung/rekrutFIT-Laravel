@extends('layouts.app')
@section('title', 'Kelola lowongan')
@include('vacancies.assets')
@section('content')
<div class="vac-stack">
    <div class="vac-between">
        <div>
            <h1>{{ $manager ? 'Kelola lowongan' : 'Lowongan program studi' }}</h1>
            <p class="muted">{{ $manager ? config('programs')[auth()->user()->program]['name'] : 'Pantau lowongan yang diterbitkan Kaprodi di seluruh program studi.' }}</p>
        </div>
        @if($manager)
            <a href="{{ route('vacancies.create') }}" class="btn"><i data-lucide="plus"></i> Buat lowongan</a>
        @endif
    </div>
    <form method="get" class="card vac-row vac-manage" action="{{ route('vacancies.manage') }}">
        <input type="search" name="q" maxlength="120" placeholder="Cari mata kuliah, prodi, atau kode" aria-label="Cari lowongan" value="{{ $filters['q'] ?? '' }}">
        <select name="status" aria-label="Status lowongan">
            <option value="all">Semua status</option>
            @if($manager)<option value="draft" @selected(($filters['status'] ?? '') === 'draft')>Draf</option>@endif
            <option value="open" @selected(($filters['status'] ?? '') === 'open')>Dibuka</option>
            <option value="closed" @selected(($filters['status'] ?? '') === 'closed')>Ditutup</option>
        </select>
        <button type="submit" class="btn"><i data-lucide="search"></i> Cari</button>
        <a class="vac-link" href="{{ route('vacancies.manage') }}">Reset</a>
    </form>
    <p class="muted">{{ $vacancies->total() }} lowongan</p>
    @forelse($vacancies as $vacancy)
        <article class="card vac-between">
            <div class="vac-admin">
                <div class="vac-row">@include('vacancies.status') <small class="muted">{{ $vacancy->code }}</small></div>
                <h2>{{ $vacancy->title }}</h2>
                <span class="muted">{{ $vacancy->program_name }}</span>
                <div class="vac-row">
                    <span>{{ $vacancy->quota }} dosen</span>
                    <span>Minimal {{ $vacancy->minimum_education }}</span>
                    <span>Batas {{ $vacancy->deadline->locale('id')->translatedFormat('d M Y') }}</span>
                    @if($vacancy->published_at)
                        <a class="vac-link" href="{{ route('staff.index', ['q' => $vacancy->code]) }}">{{ $vacancy->applications_count }} pelamar</a>
                    @endif
                </div>
            </div>
            <div class="vac-row">
                @if($vacancy->published_at)
                    <a class="btn secondary" href="{{ route('vacancies.show', $vacancy) }}">Lihat detail</a>
                    @if($manager && $vacancy->isOpen())
                        <details class="vac-confirm">
                            <summary class="btn danger">Tutup lowongan</summary>
                            <p>Penutupan menghentikan pendaftaran baru dan tidak dapat dibatalkan.</p>
                            <form method="post" action="{{ route('vacancies.close', $vacancy) }}">
                                @csrf
                                <button type="submit" class="btn danger">Ya, tutup pendaftaran</button>
                            </form>
                        </details>
                    @endif
                @elseif($manager)
                    <a class="btn secondary" href="{{ route('vacancies.edit', $vacancy) }}">Ubah draf</a>
                    <form method="post" action="{{ route('vacancies.publish', $vacancy) }}">
                        @csrf
                        <button class="btn" type="submit">Terbitkan lowongan</button>
                    </form>
                @endif
            </div>
        </article>
    @empty
        <div class="card vac-empty"><h2>Belum ada lowongan</h2><p>Lowongan yang sesuai dengan pilihan Anda akan tampil di sini.</p></div>
    @endforelse
    @include('vacancies.pages')
</div>
@endsection
