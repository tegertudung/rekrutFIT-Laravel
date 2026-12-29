@if($vacancies->hasPages() && $vacancies->currentPage() <= $vacancies->lastPage())
    <nav class="vac-row vac-pages" aria-label="Halaman lowongan">
        @if($vacancies->previousPageUrl())
            <a class="btn secondary" href="{{ $vacancies->previousPageUrl() }}" aria-label="Halaman sebelumnya"><i data-lucide="chevron-left"></i></a>
        @endif
        @foreach($vacancies->getUrlRange(max(1, $vacancies->currentPage()-2), min($vacancies->lastPage(), $vacancies->currentPage()+2)) as $page => $url)
            <a class="btn {{ $page === $vacancies->currentPage() ? '' : 'secondary' }}" href="{{ $url }}" @if($page === $vacancies->currentPage()) aria-current="page" @endif>{{ $page }}</a>
        @endforeach
        @if($vacancies->nextPageUrl())
            <a class="btn secondary" href="{{ $vacancies->nextPageUrl() }}" aria-label="Halaman berikutnya"><i data-lucide="chevron-right"></i></a>
        @endif
        <span class="muted">Halaman {{ $vacancies->currentPage() }} dari {{ $vacancies->lastPage() }}</span>
    </nav>
@endif
