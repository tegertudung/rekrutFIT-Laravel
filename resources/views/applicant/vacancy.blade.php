<section class="card ap-job">
    <div class="ap-line">
        @if ($logo = config("programs.{$vacancy->program}.logo"))
            <img class="ap-logo" src="{{ $logo }}" alt="">
        @endif
        <div><span class="ap-code">{{ $vacancy->code }}</span><h2>{{ $vacancy->title }}</h2></div>
    </div>
    <p class="muted">{{ $vacancy->program_name }}</p>
    <dl class="ap-facts">
        <div><dt>Minimal pendidikan</dt><dd>{{ $vacancy->minimum_education }}</dd></div>
        <div><dt>Batas lamaran</dt><dd>{{ $vacancy->deadline->translatedFormat('j M Y') }}</dd></div>
        <div><dt>Kuota</dt><dd>{{ $vacancy->quota }} dosen</dd></div>
    </dl>
    @if ($vacancy->published_at?->isPast())
        <a class="ap-link" href="{{ route('vacancies.show', $vacancy) }}">Lihat detail lowongan</a>
    @endif
</section>
