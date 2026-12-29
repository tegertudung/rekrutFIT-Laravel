@if ($sdm && $status === 'submitted')
    <form class="card staff-form" method="post" action="{{ $actionUrl('administration') }}">
        @csrf
        <input type="hidden" name="revision" value="{{ count($history) }}">
        <h2>Pemeriksaan administrasi</h2>
        <fieldset>
            <legend>Tandai berkas yang sesuai</legend>
            @foreach([...$required,'qualification'] as $key)
                <label class="staff-check">
                    <input type="checkbox" name="verified[]" value="{{ $key }}" @checked(in_array($key,(array)old('verified',[]),true))>
                    {{ $labels[$key] ?? 'Memenuhi kualifikasi lowongan' }}
                </label>
            @endforeach
        </fieldset>
        <label>Keputusan SDM
            <select name="decision" required>
                <option value="">Pilih keputusan</option>
                <option value="review" @selected(old('decision')==='review')>Setujui dan teruskan ke Kaprodi</option>
                <option value="revision" @selected(old('decision')==='revision')>Minta perbaikan</option>
                <option value="rejected" @selected(old('decision')==='rejected')>Tidak lolos administrasi</option>
            </select>
        </label>
        <label>Pesan untuk pelamar
            <textarea name="message" rows="3" maxlength="1500" placeholder="Wajib untuk perbaikan atau penolakan, minimal 8 karakter">{{ old('message') }}</textarea>
        </label>
        <label>Catatan internal SDM
            <textarea name="note" rows="2" maxlength="1500">{{ old('note') }}</textarea>
        </label>
        <button type="submit" class="btn">Simpan keputusan</button>
    </form>
@elseif (!$sdm && $status === 'review')
    <form class="card staff-form" method="post" action="{{ $actionUrl('qualify') }}">
        @csrf
        <input type="hidden" name="revision" value="{{ count($history) }}">
        <h2>Tinjauan Kaprodi</h2>
        <p>SDM telah menyetujui administrasi. Tinjau berkas dan catatan di riwayat seleksi.</p>
        <label>Catatan internal
            <textarea name="note" rows="3" maxlength="1500">{{ old('note') }}</textarea>
        </label>
        <label class="staff-check"><input type="checkbox" name="confirmed" value="1" required>Kualifikasi pelamar sesuai dengan kebutuhan program studi.</label>
        <button type="submit" class="btn">Konfirmasi tinjauan</button>
    </form>
@elseif (!$sdm && in_array($status,['qualified','scheduled'],true))
    @if($status === 'scheduled' && !$pending)
        <form class="card staff-form" method="post" action="{{ $actionUrl('complete') }}">
            @csrf
            <input type="hidden" name="revision" value="{{ count($history) }}">
            <h2>Catat pelaksanaan</h2>
            <p>Simpan setelah sesi selesai, kehadiran dikonfirmasi dan materi tersedia.</p>
            <label class="staff-check"><input type="checkbox" name="confirmed" value="1" required>Microteaching sudah dilaksanakan.</label>
            <button class="btn">Lanjut ke penilaian</button>
        </form>
    @endif
    @include('staff.appointment',['signing'=>false])
    @if($pending)
        <form class="card staff-form" method="post" action="{{ $actionUrl('decline') }}">
            @csrf
            <input type="hidden" name="revision" value="{{ count($history) }}">
            <h2>Pertahankan jadwal awal</h2>
            <label>Alasan menolak usulan pelamar
                <textarea name="message" required minlength="8" maxlength="1500" rows="2">{{ old('message') }}</textarea>
            </label>
            <button class="btn secondary">Kirim tanggapan</button>
        </form>
    @endif
    <form class="card staff-form" method="post" action="{{ $actionUrl('direct') }}">
        @csrf
        <input type="hidden" name="revision" value="{{ count($history) }}">
        <h2>Nilai langsung</h2>
        <p>Gunakan rubrik yang sama tanpa mencatat pelaksanaan microteaching.@if($entry->schedule) Undangan sebelumnya akan dibatalkan.@endif</p>
        <label class="staff-check"><input type="checkbox" name="confirmed" value="1" required>Saya memilih penilaian langsung.</label>
        <button class="btn secondary">Mulai penilaian</button>
    </form>
@elseif (!$sdm && $status === 'assessment')
    @if(count($report['sheets'] ?? []) < 2)
        <details class="card staff-sheet" @if(!$report || $errors->hasAny(['assessor','scores','scores.*'])) open @endif>
            <summary>{{ $report ? 'Tambah penilai kedua (opsional)' : 'Rubrik penilaian' }}</summary>
            <form class="staff-form" method="post" action="{{ $actionUrl('sheet') }}">
                @csrf
                <input type="hidden" name="revision" value="{{ count($history) }}">
                @if ($report)
                    <label>Nama penilai kedua<input type="text" name="assessor" value="{{ old('assessor') }}" minlength="3" maxlength="100" required></label>
                @else
                    <p>Penilai pertama · {{ auth()->user()->name }}</p>
                @endif
                <p class="muted">Setiap kriteria bernilai 1–5. Lembar yang disimpan bersifat final.</p>
                @foreach($criteria as $i=>$criterion)
                    @if($i===0 || $i===6)<h3>{{ $i === 0 ? 'A. Mengajar' : 'B. Wawancara' }}</h3>@endif
                    <label class="staff-score">{{ $i+1 }}. {{ $criterion }}
                        <select name="scores[{{ $i }}]" required>
                            <option value="">Pilih nilai</option>
                            @foreach($scale as $n=>$label)
                                <option value="{{ $n }}" @selected((string)old('scores.'.$i)===(string)$n)>{{ $n }} · {{ $label }}</option>
                            @endforeach
                        </select>
                    </label>
                @endforeach
                <button class="btn">Simpan lembar penilaian</button>
            </form>
        </details>
    @endif
    @if ($report)
        <form class="card staff-form" method="post" action="{{ $actionUrl('publish') }}">
            @csrf
            <input type="hidden" name="revision" value="{{ count($history) }}">
            <h2>Kirim hasil ke SDM</h2>
            <p>Rekomendasi lolos memerlukan rata-rata minimal 3,00. Hanya keputusan dan pesan untuk pelamar yang tampil di portal pelamar.</p>
            <label>Keputusan
                <select name="decision" required>
                    <option value="">Pilih hasil</option>
                    <option value="passed" @disabled($report['average'] < 3) @selected(old('decision')==='passed')>Direkomendasikan</option>
                    <option value="rejected" @selected(old('decision')==='rejected')>Tidak direkomendasikan</option>
                </select>
            </label>
            <label>Catatan internal untuk SDM
                <textarea name="note" rows="3" minlength="8" maxlength="1500" placeholder="Wajib jika tidak direkomendasikan">{{ old('note') }}</textarea>
            </label>
            <label>Pesan untuk pelamar
                <textarea name="message" rows="3" maxlength="1500">{{ old('message') }}</textarea>
            </label>
            <label class="staff-check"><input type="checkbox" name="confirmed" value="1" required>Hasil penilaian sudah final dan siap dikirim.</label>
            <button class="btn">Kirim ke SDM</button>
        </form>
    @endif
@elseif ($sdm && $status === 'passed')
    @include('staff.appointment',['signing'=>true])
@elseif ($sdm && $status === 'pks')
    <form class="card staff-form" method="post" action="{{ $actionUrl('code') }}">
        @csrf
        <input type="hidden" name="revision" value="{{ count($history) }}">
        <h2>Kode dosen</h2>
        <label>Kode dosen yang telah diterbitkan<input type="text" name="lecturer_code" value="{{ old('lecturer_code') }}" required minlength="3" maxlength="50" placeholder="Contoh FIT-001"></label>
        <label>Pesan untuk pelamar<textarea name="message" rows="3" maxlength="1500">{{ old('message') }}</textarea></label>
        <button class="btn">Kirim kode dosen</button>
    </form>
@endif
