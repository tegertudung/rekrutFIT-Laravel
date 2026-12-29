@extends('layouts.app')
@section('title', $vacancy ? 'Ajukan lamaran' : 'Profil saya')
@push('styles')
<link rel="stylesheet" href="{{ asset('applicant.css') }}">
@endpush
@section('content')
@php
    $revising = $application?->status === 'revision';
    $value = static fn (string $key): string => is_scalar($v = old($key, $profile[$key] ?? '')) ? (string) $v : '';
@endphp
<div class="ap-stack">
    <header>
        <h1>{{ !$vacancy ? 'Profil saya' : ($revising ? 'Perbaiki lamaran' : 'Ajukan lamaran') }}</h1>
        <p class="muted">{{ $vacancy ? $vacancy->title.' · '.$vacancy->program_name : 'Data dan berkas yang disimpan di sini menjadi isian awal untuk lamaran berikutnya.' }}</p>
    </header>
    @if ($revising)
        <div class="ap-notice ap-warn"><strong>Catatan perbaikan dari SDM</strong><p>{{ $application->public_message }}</p></div>
    @endif
    <div class="ap-columns">
        <form class="ap-stack" method="post" enctype="multipart/form-data" action="{{ $vacancy ? route('applications.store', $vacancy) : route('profile.update') }}">
            @csrf
            @if ($vacancy)
                <input type="hidden" name="revision" value="{{ count($application?->history ?? []) }}">
                <nav class="ap-steps" aria-label="Tahap pengajuan">
                    <a href="#data"><span>1</span> Data pelamar</a>
                    <a href="#dokumen"><span>2</span> Dokumen</a>
                    <span><span>3</span> Tinjau &amp; kirim</span>
                </nav>
            @endif
            <section class="card ap-section" id="data">
                <h2><i data-lucide="user-round"></i> Data pelamar</h2>
                <div class="ap-grid">
                    <label class="field">Nama lengkap<input required name="name" maxlength="150" autocomplete="name" value="{{ $value('name') }}"></label>
                    <label class="field">Email akun<input type="email" value="{{ auth()->user()->email }}" readonly></label>
                    <label class="field">Nomor telepon<input type="tel" name="phone" maxlength="30" autocomplete="tel" value="{{ $value('phone') }}"></label>
                    <label class="field">Kota domisili<input name="city" maxlength="100" value="{{ $value('city') }}"></label>
                </div>
                <h3>Pendidikan terakhir</h3>
                <div class="ap-grid">
                    <label class="field">Jenjang
                        <select name="education">
                            <option value="">Pilih jenjang</option>
                            <option value="S2" @selected($value('education') === 'S2')>S2 — Magister</option>
                            <option value="S3" @selected($value('education') === 'S3')>S3 — Doktor</option>
                        </select>
                    </label>
                    <label class="field">Tahun lulus<input name="year" inputmode="numeric" maxlength="4" value="{{ $value('year') }}"></label>
                    <label class="field">Perguruan tinggi<input name="institution" maxlength="180" value="{{ $value('institution') }}"></label>
                    <label class="field">Program studi<input name="major" maxlength="180" value="{{ $value('major') }}"></label>
                </div>
                <details @if($errors->hasAny(['lower_year','masters_year'])) open @endif>
                    <summary>Tambahkan riwayat pendidikan sebelumnya</summary>
                    <div class="ap-grid">
                        <label class="field">Jenjang sebelumnya
                            <select name="lower_level">
                                <option value="">Pilih jenjang</option>
                                @foreach (['D3','S1'] as $level)
                                    <option @selected($value('lower_level') === $level)>{{ $level }}</option>
                                @endforeach
                            </select>
                        </label>
                        @foreach (['lower'=>'D3 / S1','masters'=>'S2 (untuk lulusan S3)'] as $prefix => $degree)
                            <label class="field">Tahun lulus {{ $degree }}<input name="{{ $prefix }}_year" inputmode="numeric" maxlength="4" value="{{ $value($prefix.'_year') }}"></label>
                            <label class="field">Perguruan tinggi {{ $degree }}<input name="{{ $prefix }}_institution" maxlength="180" value="{{ $value($prefix.'_institution') }}"></label>
                            <label class="field">Program studi {{ $degree }}<input name="{{ $prefix }}_major" maxlength="180" value="{{ $value($prefix.'_major') }}"></label>
                        @endforeach
                    </div>
                </details>
                <h3>Keahlian dan pengalaman</h3>
                <label class="field">Bidang keahlian<input name="expertise" maxlength="500" value="{{ $value('expertise') }}" placeholder="Pisahkan setiap bidang dengan koma"></label>
                <label class="field">Pengalaman profesional atau mengajar
                    <textarea name="experience" rows="3" maxlength="3000" placeholder="Lulusan baru boleh mengosongkan bagian ini.">{{ $value('experience') }}</textarea>
                </label>
                <label class="field">Tautan portofolio<input type="url" name="portfolio" value="{{ $value('portfolio') }}" maxlength="500" placeholder="https://"></label>
                <h3>Jabatan akademik dosen</h3>
                <label class="field">Jabatan fungsional
                    <select name="jad">
                        <option value="">Pilih status jabatan</option>
                        @foreach ($titles as $key => $title)
                            <option value="{{ $key }}" @selected($value('jad') === $key)>{{ $title }}</option>
                        @endforeach
                    </select>
                </label>
                <p class="ap-help">Jika memiliki jabatan fungsional, lengkapi kedua kolom berikut dan unggah SK JAD.</p>
                <div class="ap-grid">
                    <label class="field">Program studi jabatan<input name="jad_program" maxlength="180" value="{{ $value('jad_program') }}"></label>
                    <label class="field">Homebase<input name="jad_homebase" maxlength="180" value="{{ $value('jad_homebase') }}"></label>
                </div>
                <h3>Data rekening</h3>
                <p class="ap-help">SDM memerlukan data rekening sebelum lamaran bisa dikirim. Kaprodi tidak dapat mengaksesnya.</p>
                <div class="ap-grid">
                    <label class="field">Nama bank<input name="bank" maxlength="100" autocomplete="off" value="{{ $value('bank') }}"></label>
                    <label class="field">Nomor rekening<input inputmode="numeric" name="account_number" autocomplete="off" maxlength="30" placeholder="5–30 digit tanpa spasi" value="{{ $value('account_number') }}"></label>
                </div>
            </section>
            <section class="card ap-section" id="dokumen">
                <div class="ap-header">
                    <h2><i data-lucide="files"></i> Dokumen lamaran</h2>
                    <span class="ap-pill">{{ $documents->only($required)->count() }} / {{ count($required) }} berkas wajib tersimpan</span>
                </div>
                <p class="ap-help">Maksimal 5 MB per berkas. Lampirkan ijazah dan transkrip untuk pendidikan terakhir. Berkas tersimpan tetap digunakan jika Anda tidak memilih pengganti.</p>
                @foreach ($labels as $kind => $label)
                    <div class="ap-upload">
                        <div>
                            <label for="file-{{ $kind }}">{{ $label }}</label>
                            <small class="muted">{{ $kind === 'photo' ? 'JPG, PNG, WebP' : 'PDF' }} · {{ in_array($kind,$required,true) ? 'Wajib' : ($kind === 'jad' ? 'Wajib jika memiliki jabatan' : 'Opsional') }}</small>
                            @if ($documents->has($kind))
                                <a class="ap-link" href="{{ route('documents.show',$documents[$kind]) }}">{{ $documents[$kind]->original_name }}</a>
                            @endif
                        </div>
                        <input type="file" id="file-{{ $kind }}" name="documents[{{ $kind }}]" accept="{{ $kind === 'photo' ? '.jpg,.jpeg,.png,.webp' : '.pdf' }}">
                    </div>
                @endforeach
                <div class="ap-controls">
                    @if ($vacancy)
                        <button class="btn secondary" name="intent" value="save">Simpan draf</button>
                        <button class="btn" name="intent" value="review">Tinjau lamaran</button>
                    @else
                        <button class="btn">Simpan profil</button>
                    @endif
                </div>
            </section>
        </form>
        <aside class="ap-stack">
            @if ($vacancy)
                @include('applicant.vacancy')
            @endif
            <section class="card ap-section">
                <h2><i data-lucide="copy-check"></i> Data tersimpan</h2>
                <p class="muted">Saat disimpan, data dan berkas baru akan digunakan kembali untuk lowongan berikutnya. Lamaran lain yang sudah dikirim tetap utuh.</p>
                @if ($vacancy)
                    <p class="muted">Anda dapat menyimpan draf meski berkas belum lengkap. Pengiriman memerlukan konfirmasi di halaman tinjauan.</p>
                @else
                    <a class="btn secondary" href="{{ route('applications.index') }}">Lamaran saya</a>
                    @if (auth()->user()->profile || $documents->isNotEmpty())
                        <details>
                            <summary>Hapus isian otomatis</summary>
                            <form action="{{ route('profile.clear') }}" method="post" class="ap-stack">
                                @csrf @method('DELETE')
                                <label class="ap-check"><input type="checkbox" name="confirm" required> Hapus data dan berkas profil. Nama, akun, draf, dan lamaran tetap tersimpan.</label>
                                <button class="btn danger">Hapus data profil</button>
                            </form>
                        </details>
                    @endif
                @endif
            </section>
        </aside>
    </div>
</div>
@endsection
