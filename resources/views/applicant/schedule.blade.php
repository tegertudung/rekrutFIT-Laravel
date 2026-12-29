@php
    $value = static fn (string $key): string => is_scalar($v = old($key)) ? (string) $v : '';
    $url = route('applications.schedule', $application);
    $change = $session['reschedule'] ?? null;
    $pending = ($change['status'] ?? '') === 'pending';
@endphp
<div class="ap-notice">
    <strong>{{ \Carbon\Carbon::parse($session['date'])->translatedFormat('l, j F Y') }} · {{ $session['start'] }}–{{ $session['end'] }} WIB</strong>
    <p>{{ $session['location'] }}</p>
</div>
@if ($change)
    <div class="ap-notice {{ $pending ? 'ap-warn' : '' }}">
        <strong>{{ match ($change['status']) {
            'pending'=>'Usulan Anda sedang ditinjau Kaprodi', 'declined'=>'Jadwal awal tetap berlaku',
            'approved'=>'Usulan jadwal disetujui', default=>'Kaprodi memberikan jadwal alternatif'
        } }}</strong>
        <p>Waktu usulan Anda {{ \Carbon\Carbon::parse($change['date'])->translatedFormat('j F Y') }} pukul {{ $change['start'] }} WIB</p>
        @if (!empty($change['reply']))<p>{{ $change['reply'] }}</p>@endif
    </div>
@endif
@if ($session['date'].' '.$session['start'] > now()->format('Y-m-d H:i'))
    @if ($application->confirmed_at)
        <p class="ap-link"><i data-lucide="circle-check"></i> Kehadiran sudah dikonfirmasi.</p>
    @elseif (!$pending)
        <form method="post" action="{{ $url }}">
            @csrf
            <input type="hidden" name="revision" value="{{ count($application->history ?? []) }}">
            <button class="btn" name="action" value="confirm">Konfirmasi kehadiran</button>
        </form>
    @endif
    <form method="post" action="{{ $url }}" class="ap-stack" enctype="multipart/form-data">
        @csrf
            <input type="hidden" name="revision" value="{{ count($application->history ?? []) }}">
        <label class="field">Materi microteaching · PDF atau PPTX, maksimal 10 MB
            <input type="file" name="material" required accept=".pdf,.pptx">
        </label>
        <button class="btn secondary" name="action" value="material">{{ $documents->has('material') ? 'Ganti materi' : 'Unggah materi' }}</button>
    </form>
    @unless ($pending)
        <details @if(old('action')==='reschedule') open @endif>
            <summary>Ajukan perubahan jadwal</summary>
            <form method="post" action="{{ $url }}" class="ap-stack">
                @csrf
            <input type="hidden" name="revision" value="{{ count($application->history ?? []) }}">
                <div class="ap-grid">
                    <label class="field">Tanggal baru<input type="date" name="date" required min="{{ today()->toDateString() }}" value="{{ $value('date') }}"></label>
                    <label class="field">Jam mulai (WIB)<input type="time" name="start" required value="{{ $value('start') }}"></label>
                </div>
                <label class="field">Alasan perubahan<textarea name="reason" required minlength="8" maxlength="1500">{{ $value('reason') }}</textarea></label>
                <button class="btn secondary" name="action" value="reschedule">Kirim usulan</button>
            </form>
        </details>
    @endunless
@else
    <p class="muted">Waktu konfirmasi telah berakhir. Tunggu pembaruan dari Kaprodi.</p>
@endif
