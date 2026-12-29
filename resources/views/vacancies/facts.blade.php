<div class="vac-facts">
    @foreach([
        ['map-pin', 'Lokasi mengajar', $vacancy->location],
        ['users-round', 'Dibutuhkan', $vacancy->quota.' dosen'],
        ['calendar-days', 'Diposting', $vacancy->published_at->locale('id')->translatedFormat('d M Y')],
        ['calendar-clock', 'Batas lamaran', $vacancy->deadline->locale('id')->translatedFormat('d M Y')],
    ] as [$icon, $label, $value])
        <div><i data-lucide="{{ $icon }}"></i><div><small class="muted">{{ $label }}</small><strong>{{ $value }}</strong></div></div>
    @endforeach
</div>
