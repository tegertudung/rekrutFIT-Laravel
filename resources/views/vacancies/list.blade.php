@forelse($vacancies as $vacancy)
    @php
        $program = config('programs')[$vacancy->program];
        $schedule = collect($vacancy->schedule);
    @endphp
    <article class="card vac-job" data-program="{{ $vacancy->program }}">
        <div class="vac-top">
            <img class="vac-logo" src="{{ asset($program['logo']) }}" alt="" loading="lazy">
            <div>
                <span class="vac-tag">{{ $vacancy->program_name }}</span>
                <h3><a href="{{ route('vacancies.show', $vacancy) }}">{{ $vacancy->title }}</a></h3>
                <div class="vac-row vac-pills"><span>Dosen Luar Biasa</span><span>{{ $program['category'] }}</span><span>Minimal {{ $vacancy->minimum_education }}</span></div>
            </div>
            <div class="vac-status">
                @include('vacancies.status')
                <a class="btn" href="{{ route('vacancies.show', $vacancy) }}" aria-label="Lihat detail {{ $vacancy->title }}">Lihat detail</a>
            </div>
        </div>
        @include('vacancies.facts')
        <div class="vac-row vac-schedule">
            <strong>Jadwal mengajar</strong>
            @if($schedule->isEmpty())<span class="muted">Belum ditetapkan</span>@endif
            @foreach([true, false] as $available)
                @php($group = $schedule->where('available', $available))
                @if($group->isNotEmpty())
                    <span><b>{{ $available ? 'Tersedia' : 'Tidak tersedia' }}</b> {{ $group->pluck('day')->join(', ') }}</span>
                @endif
            @endforeach
        </div>
        <div class="vac-row vac-skills">
            <strong><i data-lucide="sparkles"></i> Keahlian</strong>
            @foreach($vacancy->skills ?? [] as $skill)<span>{{ $skill }}</span>@endforeach
            <a class="vac-link" href="{{ $program['url'] }}" target="_blank" rel="noopener noreferrer">Kurikulum prodi <i data-lucide="external-link"></i></a>
            <small class="muted">{{ $vacancy->code }}</small>
        </div>
    </article>
@empty
    <div class="card vac-empty"><i data-lucide="search"></i><h2>Belum ada lowongan yang sesuai</h2>
        <a class="vac-link" href="{{ route('vacancies.index', ['status' => 'all']) }}">Lihat semua status lowongan</a>
    </div>
@endforelse
@include('vacancies.pages')
