<span @class(['vac-badge', 'vac-open' => $vacancy->isOpen()])>
    {{ !$vacancy->published_at ? 'Draf' : ($vacancy->isOpen() ? 'Dibuka' : 'Ditutup') }}{{ $vacancy->is_sample ? ' · Contoh' : '' }}
</span>
