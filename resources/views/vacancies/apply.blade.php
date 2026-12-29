@if(auth()->user()?->isStaff())
    @if(auth()->user()->role === 'sdm' || auth()->user()->program === $vacancy->program)
    <a class="btn secondary" href="{{ route('staff.index', ['q' => $vacancy->code]) }}">Lihat pelamar</a>
    @else
        <a class="btn secondary" href="{{ route('vacancies.index') }}">Kembali ke katalog</a>
    @endif
@elseif($application)
    <a class="btn" href="{{ route('applications.show', $application) }}">{{ $application->status === 'draft' ? 'Lihat draf saya' : 'Lihat lamaran saya' }}</a>
@elseif($vacancy->isOpen())
    <a class="btn" href="{{ route('applications.create', $vacancy) }}">Lamar lowongan</a>
@else
    <span class="vac-badge">Pendaftaran ditutup</span>
@endif
