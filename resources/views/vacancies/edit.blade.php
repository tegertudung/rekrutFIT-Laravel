@extends('layouts.app')
@section('title', $vacancy->exists ? 'Ubah draf lowongan' : 'Buat lowongan')
@include('vacancies.assets')
@section('content')
@php
    $program = config('programs')[auth()->user()->program];
    $old = static fn (string $key, mixed $default = null) => is_scalar($value = old($key, $default)) ? $value : '';
    $skills = old('skills', $vacancy->skills ?? []);
    $skills = is_array($skills) ? implode(', ', array_filter($skills, 'is_string')) : (is_string($skills) ? $skills : '');
    $slots = collect(old('schedule', $vacancy->schedule ?? []))->filter(fn ($slot) => is_string(data_get($slot, 'day')))->keyBy('day');
@endphp
<div class="vac-stack">
    <a class="vac-link" href="{{ route('vacancies.manage') }}"><i data-lucide="chevron-left"></i>Kembali ke lowongan</a>
    <div>
        <h1>{{ $vacancy->exists ? 'Ubah draf lowongan' : 'Buat lowongan dosen luar biasa' }}</h1>
        @if($vacancy->exists)<p>{{ $vacancy->title }}</p>@endif
    </div>
    <form method="post" class="vac-columns" action="{{ $vacancy->exists ? route('vacancies.update', $vacancy) : route('vacancies.store') }}">
        @csrf
        @if($vacancy->exists) @method('PUT') @endif
        <div class="vac-stack">
            <section class="card vac-stack">
                <h2>Informasi kebutuhan</h2>
                <label>Program studi<input value="{{ $program['name'] }}" readonly></label>
                <label>Mata kuliah<input name="title" value="{{ $old('title', $vacancy->title) }}" placeholder="Algoritma Pemrograman" required maxlength="120" minlength="4"></label>
                <div class="grid-2">
                    <label>Jumlah dosen<input type="number" min="1" max="20" name="quota" value="{{ $old('quota', $vacancy->quota ?? 1) }}" required></label>
                    <label>Semester mata kuliah<input type="number" min="1" max="8" name="semester" value="{{ $old('semester', $vacancy->semester ?? 1) }}" required></label>
                    <label>Batas lamaran<input type="date" min="{{ today()->toDateString() }}" name="deadline" value="{{ $old('deadline', $vacancy->deadline?->toDateString() ?? today()->addMonthNoOverflow()->toDateString()) }}" required></label>
                    <label>Pendidikan minimum
                        <select name="minimum_education" required>
                            <option value="S2">S2 — Magister</option>
                            <option value="S3" @selected($old('minimum_education', $vacancy->minimum_education) === 'S3')>S3 — Doktor</option>
                        </select>
                    </label>
                </div>
                <label>Lokasi mengajar<input name="location" value="{{ $old('location', $vacancy->location ?? 'Kampus FIT · Bandung') }}" maxlength="120"></label>
            </section>
            <section class="card vac-stack">
                <h2>Deskripsi dan persyaratan</h2>
                <label>Tanggung jawab mengajar
                    <textarea name="description" maxlength="2000" rows="5" placeholder="Tuliskan tugas dan materi yang akan diajarkan.">{{ $old('description', $vacancy->description) }}</textarea>
                    <small class="muted">Minimal 20 karakter untuk menerbitkan lowongan.</small>
                </label>
                <label>Kualifikasi tambahan (opsional)
                    <textarea name="requirements" rows="3" maxlength="1500" placeholder="Pengalaman atau sertifikasi yang relevan">{{ $old('requirements', $vacancy->requirements) }}</textarea>
                </label>
                <label>Keahlian yang dibutuhkan
                    <input name="skills" value="{{ $skills }}" maxlength="370" placeholder="Pemrograman web, JavaScript, Basis data">
                    <small class="muted">Pisahkan dengan koma. Cantumkan 1–6 keahlian untuk publikasi.</small>
                </label>
                <div class="grid-2">
                    <label>Honor minimum (Rp)<input type="number" name="salary_min" value="{{ $old('salary_min', $vacancy->salary_min) }}" min="1" max="999999999"></label>
                    <label>Honor maksimum (Rp)<input type="number" name="salary_max" value="{{ $old('salary_max', $vacancy->salary_max) }}" min="1" max="999999999"></label>
                </div>
                <small class="muted">Honor per pertemuan bersifat opsional. Jika diisi, rentang ini akan tampil di detail lowongan.</small>
            </section>
            <section class="card vac-stack">
                <h2>Jadwal mengajar</h2>
                <p class="muted">Gunakan waktu Indonesia barat (WIB). Anda dapat mengosongkan kedua kolom jam jika waktunya belum ditentukan.</p>
                @foreach($days as $index => $day)
                    @php
                        $slot = $slots->get($day, []);
                        $available = $slot['available'] ?? null;
                    @endphp
                    <fieldset class="vac-slot">
                        <legend>{{ $day }}</legend>
                        <input type="hidden" name="schedule[{{ $index }}][day]" value="{{ $day }}">
                        <label>Status
                            <select name="schedule[{{ $index }}][available]">
                                <option value="">Belum ditetapkan</option>
                                <option value="1" @selected(in_array($available, [true, 1, '1'], true))>Tersedia</option>
                                <option value="0" @selected(in_array($available, [false, 0, '0'], true))>Tidak tersedia</option>
                            </select>
                        </label>
                        @foreach(['start'=>'Mulai','end'=>'Selesai'] as $key=>$label)
                            <label>{{ $label }}<input type="time" name="schedule[{{ $index }}][{{ $key }}]" value="{{ is_string($slot[$key] ?? null) ? $slot[$key] : '' }}"></label>
                        @endforeach
                    </fieldset>
                @endforeach
            </section>
            <div class="card vac-row">
                <a class="vac-link" href="{{ route('vacancies.manage') }}">Batal</a>
                <button type="submit" name="action" value="draft" class="btn secondary"><i data-lucide="save"></i>Simpan draf</button>
                <button type="submit" name="action" value="publish" class="btn"><i data-lucide="send"></i>Terbitkan lowongan</button>
            </div>
        </div>
        <aside class="card vac-stack">
            <img src="{{ asset($program['logo']) }}" class="vac-logo" alt="">
            <h2>Publikasi oleh Kaprodi</h2>
            <p>Lowongan yang diterbitkan akan langsung muncul di Portal Pelamar. Isi lowongan hanya bisa diubah selama masih berupa draf.</p>
            <p class="muted">Pendaftaran ditutup otomatis setelah pukul 23.59 WIB pada tanggal batas lamaran. Anda juga dapat menutupnya lebih awal.</p>
        </aside>
    </form>
</div>
@endsection
