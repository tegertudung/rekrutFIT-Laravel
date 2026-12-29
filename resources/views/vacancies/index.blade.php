@extends('layouts.app')
@section('title', 'Lowongan dosen')
@include('vacancies.assets')
@section('content')
<div class="vac-stack">
    <header class="vac-between">
        <div>
            <h1>Lowongan dosen</h1>
            <p class="muted">Temukan mata kuliah dari {{ count(config('programs')) }} program studi D3 dan S1 Terapan di FIT.</p>
        </div>
        <span class="badge">{{ $openCount }} lowongan tersedia</span>
    </header>
    <form method="get" action="{{ route('vacancies.index') }}" class="card vac-search">
        <div class="vac-row">
            <input type="search" name="q" maxlength="120" value="{{ $filters['q'] ?? '' }}" aria-label="Kata kunci" placeholder="Cari mata kuliah, prodi, atau keahlian">
            <button type="submit" class="btn"><i data-lucide="search"></i>Cari</button>
            <a href="{{ route('vacancies.index') }}" class="vac-link">Reset filter</a>
        </div>
        <details @if(array_filter(Arr::except($filters, ['q', 'page']))) open @endif>
            <summary><i data-lucide="sliders-horizontal"></i>Filter lanjutan</summary>
            <div class="vac-filters">
                <label>Program studi
                    <select name="program">
                        <option value="">Semua program studi</option>
                        @foreach(config('programs') as $id => $program)
                            <option value="{{ $id }}" @selected(($filters['program'] ?? '') === $id)>{{ $program['name'] }}</option>
                        @endforeach
                    </select>
                </label>
                <label>Status lowongan
                    <select name="status">
                        @foreach(['open'=>'Dibuka', 'closed'=>'Ditutup', 'all'=>'Semua status'] as $value=>$label)
                            <option value="{{ $value }}" @selected(($filters['status'] ?? 'open') === $value)>{{ $label }}</option>
                        @endforeach
                    </select>
                </label>
                <label>Jadwal mengajar
                    <select name="day">
                        <option value="">Semua hari</option>
                        @foreach($days as $day)
                            <option @selected(($filters['day'] ?? '') === $day)>{{ $day }}</option>
                        @endforeach
                    </select>
                </label>
                <label>Pendidikan minimum
                    <select name="education">
                        <option value="">Semua kualifikasi</option>
                        <option value="S2" @selected(($filters['education'] ?? '') === 'S2')>S2 — Magister</option>
                        <option value="S3" @selected(($filters['education'] ?? '') === 'S3')>S3 — Doktor</option>
                    </select>
                </label>
                <label>Urutkan
                    <select name="sort">
                        <option value="latest">Terbaru</option>
                        <option value="deadline" @selected(($filters['sort'] ?? '') === 'deadline')>Batas lamaran terdekat</option>
                    </select>
                </label>
                <button type="submit" class="btn secondary">Terapkan filter</button>
            </div>
        </details>
    </form>
    @include('vacancies.guide')
    @if($vacancies->count())
        <span class="muted" role="status">Menampilkan {{ $vacancies->firstItem() }}–{{ $vacancies->lastItem() }} dari {{ $vacancies->total() }} lowongan</span>
    @endif
    @include('vacancies.list')
</div>
@endsection
