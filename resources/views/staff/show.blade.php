@extends('layouts.app')
@section('title', 'Detail lamaran')
@push('styles')
    <link rel="stylesheet" href="{{ asset('staff.css') }}">
@endpush
@section('content')
@php
    $profile = $entry->profile ?? [];
    $fields = [
        'phone'=>'Telepon', 'city'=>'Domisili', 'education'=>'Pendidikan terakhir', 'institution'=>'Perguruan tinggi',
        'major'=>'Program studi', 'year'=>'Tahun lulus', 'lower_level'=>'Jenjang awal',
        'lower_institution'=>'Institusi awal','lower_major'=>'Prodi awal','lower_year'=>'Tahun lulus awal',
        'masters_institution'=>'Institusi S2','masters_major'=>'Prodi S2','masters_year'=>'Tahun lulus S2',
        'expertise'=>'Keahlian', 'experience'=>'Pengalaman', 'portfolio'=>'Portofolio', 'jad'=>'Jabatan akademik',
        'jad_program'=>'Program studi JAD', 'jad_homebase'=>'Homebase'
    ];
    if ($sdm) $fields += ['bank'=>'Bank', 'account_number'=>'Nomor rekening'];
    $status = $entry->status;
    $request = $entry->schedule['reschedule'] ?? [];
    $pending = ($request['status'] ?? null) === 'pending';
    $actionUrl = fn ($action) => route('staff.act', [$entry, $action]);
@endphp
<div class="staff-flow">
    <div class="staff-split">
        <a class="btn secondary" href="{{ route('staff.index') }}#daftar"><i data-lucide="list"></i> Daftar pelamar</a>
        <span class="badge">{{ $entry->status_label }}</span>
    </div>
    <header class="card staff-intro">
        <span>{{ $entry->vacancy->code }} · {{ $entry->vacancy->program_name }}</span>
        <h1>{{ $profile['name'] ?? $entry->user->name }}</h1>
        <p>{{ $entry->user->email }} · {{ $entry->vacancy->title }} · Minimal {{ $entry->vacancy->minimum_education }}</p>
        @if ($entry->public_message)
            <div class="staff-message"><strong>Pesan terakhir untuk pelamar</strong><p>{{ $entry->public_message }}</p></div>
        @endif
    </header>
    <div class="staff-columns">
        <div class="staff-flow">
            <section class="card">
                <h2>Data pelamar</h2>
                <dl class="staff-fields">
                    @foreach ($fields as $key => $name)
                        @if (filled($profile[$key] ?? null))
                            <div><dt>{{ $name }}</dt><dd>{{ $key === 'jad' && $profile[$key] === 'none' ? 'Belum memiliki JAD' : $profile[$key] }}</dd></div>
                        @endif
                    @endforeach
                </dl>
            </section>
            <section class="card">
                <h2>Dokumen lamaran</h2>
                @if (!$canRead)
                    <p class="muted">Akses berkas untuk Kaprodi dibuka setelah persetujuan administrasi SDM dan ditutup jika lamaran ditolak.</p>
                @else
                    @foreach ($labels as $key => $label)
                        @if ($documents->has($key))
                            <a class="staff-file" href="{{ route('documents.show',$documents[$key]) }}">
                                <i data-lucide="file-text"></i><span>{{ $label }}<small>{{ $documents[$key]->original_name }}</small></span>
                                <i data-lucide="download"></i>
                            </a>
                        @elseif ($sdm && in_array($key,$required,true))
                            <div class="staff-file muted">{{ $label }} belum tersedia</div>
                        @endif
                    @endforeach
                @endif
            </section>
            @if($entry->schedule || $entry->pks)
                <section class="card">
                    <h2>Jadwal dan tindak lanjut</h2>
                    @if($entry->schedule)
                        <h3>Microteaching</h3>
                        <p>{{ $entry->schedule['date'] }} · {{ $entry->schedule['start'] }}–{{ $entry->schedule['end'] }} WIB<br>{{ $entry->schedule['location'] }}</p>
                        <p>{{ $entry->confirmed_at ? 'Kehadiran dikonfirmasi' : 'Belum ada konfirmasi' }} · {{ $documents->has('material') ? 'Materi tersedia' : 'Materi belum tersedia' }}</p>
                        @if($pending)
                            <div class="staff-message">
                                <strong>Usulan pelamar</strong>
                                <p>{{ $request['date'] }} · {{ $request['start'] }} WIB<br>{{ $request['reason'] }}</p>
                            </div>
                        @endif
                    @endif
                    @if($entry->pks)
                        <h3>Tanda tangan PKS</h3>
                        <p>{{ $entry->pks['date'] }} · {{ $entry->pks['start'] }} WIB<br>{{ $entry->pks['location'] }}</p>
                    @endif
                    @if($entry->lecturer_code)
                        <h3>Kode dosen</h3><strong>{{ $entry->lecturer_code }}</strong>
                    @endif
                </section>
            @endif
        </div>
        <div class="staff-flow">
            @if ($report)
                <section class="card">
                    <span class="badge">Internal panitia</span>
                    <h2>{{ isset($report['published_at']) ? 'Hasil dari Kaprodi' : 'Rekap penilaian' }}</h2>
                    <p><strong>Rata-rata {{ number_format($report['average'],2,',','.') }} / 5</strong> · {{ count($report['sheets']) }} lembar</p>
                    @foreach($report['sheets'] as $sheet)
                        <details class="staff-sheet">
                            <summary>{{ $sheet['assessor'] }} · {{ number_format(array_sum($sheet['scores']) / count($criteria),2,',','.') }} / 5</summary>
                            <ol>
                                @foreach($sheet['scores'] as $key=>$score)
                                    <li>{{ $criteria[$key] }} <strong>({{ $score }}/5)</strong></li>
                                @endforeach
                            </ol>
                        </details>
                    @endforeach
                </section>
            @endif
            @include('staff.actions')
            <section class="card">
                <h2>Riwayat seleksi</h2>
                <ol class="staff-history">
                    @foreach (array_reverse($history) as $event)
                        <li>
                            <strong>{{ $event['title'] }}</strong>
                            <small>{{ $event['actor'] }} · {{ \Illuminate\Support\Carbon::parse($event['at'])->translatedFormat('d M Y, H:i') }} WIB</small>
                            @if(!empty($event['verified']))
                                <p>Sudah diperiksa · {{ collect($event['verified'])->map(fn($id)=>$labels[$id] ?? 'Kualifikasi')->join(', ') }}</p>
                            @endif
                            @if(!empty($event['note']))<p><b>Catatan internal</b> · {{ $event['note'] }}</p>@endif
                            @if(!empty($event['message']))<p>Pesan pelamar · {{ $event['message'] }}</p>@endif
                        </li>
                    @endforeach
                    @if(!$history)
                        <li><strong>Lamaran dikirim</strong><small>{{ $entry->submitted_at?->translatedFormat('d M Y, H:i') }} WIB</small></li>
                    @endif
                </ol>
            </section>
        </div>
    </div>
</div>
@endsection
