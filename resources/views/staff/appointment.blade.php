<form class="card staff-form" method="post" action="{{ $actionUrl($signing ? 'pks' : 'schedule') }}">
    @csrf
    <input type="hidden" name="revision" value="{{ count($history) }}">
    <h2>{{ $signing ? 'Jadwal tanda tangan PKS' : ($entry->schedule ? 'Ubah jadwal microteaching' : 'Jadwalkan microteaching') }}</h2>
    @if (!$signing && $pending)
        <p>Waktu awal mengikuti usulan pelamar. Anda dapat memilih waktu lain atau mempertahankan jadwal awal melalui formulir di bawah.</p>
    @endif
    <label>Tanggal<input type="date" name="date" min="{{ today()->toDateString() }}" value="{{ old('date', !$signing && $pending ? $request['date'] : '') }}" required></label>
    <div class="grid-2">
        <label>Mulai (WIB)<input type="time" name="start" value="{{ old('start', !$signing && $pending ? $request['start'] : '') }}" required></label>
        @if(!$signing)<label>Selesai (WIB)<input type="time" name="end" value="{{ old('end') }}" required></label>@endif
    </div>
    <label>Lokasi atau tautan pertemuan<input type="text" name="location" value="{{ old('location', $signing ? '' : ($entry->schedule['location'] ?? '')) }}" minlength="5" maxlength="180" required></label>
    <label>Pesan untuk pelamar<textarea name="message" maxlength="1500" rows="2">{{ old('message') }}</textarea></label>
    <button class="btn">Kirim jadwal</button>
</form>
