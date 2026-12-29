@extends('layouts.app')
@section('title', $editable ? 'Tinjau lamaran' : 'Progres lamaran')
@push('styles')
<link rel="stylesheet" href="{{ asset('applicant.css') }}">
@endpush
@section('content')
@php
    $state = $application->status;
    $closed = $state === 'draft' && !$vacancy->isOpen();
    $steps = ['submitted'=>'Administrasi SDM','review'=>'Tinjauan Kaprodi','qualified'=>'Kualifikasi disetujui',
        'scheduled'=>'Microteaching','assessment'=>'Penilaian','passed'=>'Hasil seleksi','pks'=>'Tanda tangan PKS','completed'=>'Kode dosen'];
    if (!$application->schedule && in_array($state,['assessment','passed','pks','completed'],true)) {
        unset($steps['scheduled']);
    }
    $active = array_search($state, array_keys($steps), true);
@endphp
<div class="ap-stack">
    <header class="ap-header">
        <div>
            <a class="ap-link" href="{{ route('applications.index') }}">Lamaran saya</a>
            <h1>{{ $editable ? 'Tinjau lamaran Anda' : $vacancy->title }}</h1>
            <p class="muted">{{ $vacancy->program_name }}</p>
        </div>
        <span class="ap-pill" data-stage="{{ $state }}">{{ $application->status_label }}</span>
    </header>
    @if ($application->public_message)
        <div class="ap-notice {{ in_array($state,['revision','rejected']) ? 'ap-warn' : '' }}">
            <strong>{{ $state === 'revision' ? 'Permintaan perbaikan dari SDM' : 'Pesan untuk Anda' }}</strong>
            <p>{{ $application->public_message }}</p>
        </div>
    @endif
    <div class="ap-columns">
        <div class="ap-stack">
            @if ($editable)
                <nav class="ap-steps" aria-label="Tahap pengajuan">
                    <span><span>1</span> Data pelamar</span>
                    <span><span>2</span> Dokumen</span>
                    <span aria-current="step"><span>3</span> Tinjau &amp; kirim</span>
                </nav>
            @else
                <section class="card ap-section">
                    <h2><i data-lucide="clipboard-check"></i> {{ $application->status_label }}</h2>
                    @if ($application->submitted_at)
                        <p class="muted">Lamaran terkirim pada {{ $application->submitted_at->translatedFormat('j F Y, H:i') }} WIB.</p>
                    @endif
                    @if ($state === 'scheduled' && $application->schedule)
                        @include('applicant.schedule', ['session'=>$application->schedule])
                    @elseif ($state === 'submitted')
                        <p>SDM Fakultas akan memeriksa berkas lamaran Anda. Jika ada permintaan perbaikan, petunjuknya akan muncul di sini.</p>
                    @elseif ($state === 'review')
                        <p>SDM telah menyetujui administrasi. Kaprodi sedang meninjau kesesuaian kualifikasi Anda.</p>
                    @elseif ($state === 'qualified')
                        <p>Anda telah lolos tinjauan Kaprodi. Tunggu informasi microteaching atau penilaian langsung.</p>
                    @elseif ($state === 'assessment')
                        <p>Penilaian berlangsung. Hasil seleksi akan tersedia setelah Kaprodi mengirimkannya ke SDM.</p>
                    @elseif ($state === 'rejected')
                        <p>Proses seleksi untuk lamaran ini telah berakhir. Anda dapat melamar pada lowongan lain yang tersedia.</p>
                        <a class="ap-link" href="{{ route('vacancies.index') }}">Cari lowongan lain</a>
                    @elseif ($state === 'passed')
                        <p>Selamat, Anda lolos seleksi. SDM akan menyampaikan jadwal penandatanganan Perjanjian Kerja Sama (PKS).</p>
                    @endif
                    @if (in_array($state,['pks','completed']) && $application->pks)
                        <div class="ap-notice">
                            <strong>Penandatanganan Perjanjian Kerja Sama</strong>
                            <p>{{ \Carbon\Carbon::parse($application->pks['date'])->translatedFormat('l, j F Y') }} · {{ $application->pks['start'] }} WIB</p>
                            <p>{{ $application->pks['location'] }}</p>
                        </div>
                    @endif
                    @if ($state === 'completed' && $application->lecturer_code)
                        <p>Kode dosen Anda</p>
                        <strong class="ap-lecturer">{{ $application->lecturer_code }}</strong>
                    @endif
                </section>
            @endif
            <section class="card ap-section">
                <h2><i data-lucide="user-round"></i> Data pelamar</h2>
                <dl class="ap-facts">
                    @foreach (['name'=>'Nama','email'=>'Email','phone'=>'Telepon','city'=>'Domisili','education'=>'Pendidikan terakhir',
                        'institution'=>'Perguruan tinggi','major'=>'Program studi','year'=>'Tahun lulus','lower_level'=>'Jenjang sebelumnya',
                        'lower_institution'=>'Kampus D3 / S1','lower_major'=>'Prodi D3 / S1','lower_year'=>'Tahun lulus D3 / S1',
                        'masters_institution'=>'Kampus S2','masters_major'=>'Prodi S2','masters_year'=>'Tahun lulus S2',
                        'expertise'=>'Keahlian','experience'=>'Pengalaman','portfolio'=>'Portofolio','jad'=>'Jabatan fungsional',
                        'jad_program'=>'Prodi jabatan','jad_homebase'=>'Homebase','bank'=>'Bank','account_number'=>'Nomor rekening'] as $key=>$label)
                        @if (filled($profile[$key] ?? null))
                            <div><dt>{{ $label }}</dt><dd>{{ $key === 'jad' && $profile[$key] === 'none' ? 'Belum memiliki JAD' : $profile[$key] }}</dd></div>
                        @endif
                    @endforeach
                </dl>
                <h3>Dokumen</h3>
                @forelse ($documents as $kind => $file)
                    <div class="ap-upload">
                        <span>{{ $labels[$kind] ?? 'Lampiran' }}</span>
                        <a class="ap-link" href="{{ route('documents.show',$file) }}"><i data-lucide="download"></i> {{ $file->original_name }}</a>
                    </div>
                @empty
                    <p class="muted">Belum ada dokumen yang dilampirkan.</p>
                @endforelse
                @if ($supplement && !$documents->has('jad'))
                    <details>
                        <summary>Tambahkan SK JAD (opsional)</summary>
                        <form class="ap-stack" action="{{ route('applications.supplement',$application) }}" method="post" enctype="multipart/form-data">
                            @csrf
                            <label class="field">SK Jabatan Akademik Dosen · PDF hingga 5 MB<input required type="file" name="jad_file" accept=".pdf"></label>
                            <p class="ap-help">Berkas tambahan ini khusus untuk lamaran ini. Penggantian hanya tersedia saat SDM meminta perbaikan.</p>
                            <button class="btn secondary">Kirim SK JAD</button>
                        </form>
                    </details>
                @endif
            </section>
            @if ($editable)
                @if ($closed)
                    <div class="ap-notice ap-warn">Pendaftaran lowongan ini sudah ditutup. Draf tersimpan dan tidak dapat dikirim.</div>
                @else
                    @if ($issues)
                        <div class="ap-notice ap-warn">
                            <strong>Lengkapi data berikut sebelum mengirim</strong>
                            <ul>@foreach ($issues as $issue)<li>{{ $issue }}</li>@endforeach</ul>
                        </div>
                    @endif
                    <form class="card ap-section" method="post" action="{{ route('applications.submit',$application) }}">
                        @csrf
                        <input type="hidden" name="revision" value="{{ count($application->history ?? []) }}">
                        @if (!$issues)
                            <h2>Konfirmasi pengiriman</h2>
                            <p class="muted">Setelah terkirim, Anda hanya dapat mengubah data saat SDM meminta perbaikan.</p>
                            <label class="ap-check"><input type="checkbox" name="confirm" required> Saya telah meninjau data dan dokumen lamaran ini.</label>
                        @endif
                        <div class="ap-controls">
                            <a class="btn secondary" href="{{ route('applications.create',$vacancy) }}">{{ $issues ? 'Lengkapi lamaran' : 'Ubah data' }}</a>
                            @if (!$issues)
                                <button class="btn">{{ $state === 'revision' ? 'Kirim perbaikan' : 'Kirim lamaran' }}</button>
                            @endif
                        </div>
                    </form>
                @endif
            @endif
        </div>
        <aside class="ap-stack">
            @include('applicant.vacancy')
            @if (!$editable && $active !== false)
                <section class="card ap-section">
                    <h2>Tahapan seleksi</h2>
                    <ol class="ap-progress">
                        @foreach ($steps as $step => $label)
                            <li @class(['ap-done'=>$loop->index < $active, 'ap-current'=>$loop->index === $active]) @if ($loop->index === $active) aria-current="step" @endif>
                                <span>{{ $loop->index < $active ? '✓' : $loop->iteration }}</span>{{ $label }}
                            </li>
                        @endforeach
                    </ol>
                    <p class="ap-help">Jika Kaprodi memilih penilaian langsung, tahap microteaching dilewati.</p>
                </section>
            @endif
        </aside>
    </div>
</div>
@endsection
