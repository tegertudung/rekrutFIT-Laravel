<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\VacancyFilterRequest;
use App\Http\Requests\VacancyRequest;
use App\Models\Vacancy;
use Illuminate\Http\Request;
use Illuminate\View\View;

final class VacancyController extends Controller
{
    public function home(Request $request): View
    {
        $user = $request->user();
        $applicant = $user?->role === 'pelamar' ? $user : null;
        $active = $applicant?->applications()->whereNotIn('status', ['draft', 'completed', 'rejected'])->count();
        $drafts = $applicant?->applications()->where('status', 'draft')->count();
        $vacancies = Vacancy::open()->latest('published_at')->orderByDesc('id')->paginate(7)->fragment('terbaru');

        return view('vacancies.home', compact('applicant', 'vacancies', 'active', 'drafts'));
    }

    public function index(VacancyFilterRequest $request): View
    {
        $filters = $request->validated();
        $query = $request->apply(Vacancy::published());
        if (($filters['sort'] ?? '') === 'deadline') {
            $query->orderBy('deadline');
        }
        $vacancies = $query->latest('published_at')->orderByDesc('id')->paginate(7)->withQueryString();
        $openCount = Vacancy::open()->count();
        $days = VacancyRequest::DAYS;

        return view('vacancies.index', compact('vacancies', 'filters', 'openCount', 'days'));
    }

    public function show(Request $request, Vacancy $vacancy): View
    {
        abort_unless($vacancy->published_at?->lte(now()), 404);
        $user = $request->user();
        $application = $user?->role === 'pelamar' ? $user->applications()
            ->where('vacancy_id', $vacancy->id)->first(['id', 'status']) : null;
        $more = Vacancy::open()->where('program', $vacancy->program)->whereKeyNot($vacancy->id)
            ->latest('published_at')->limit(4)->get(['id', 'title']);
        $program = config('programs')[$vacancy->program];

        return view('vacancies.show', compact('vacancy', 'application', 'more', 'program'));
    }
}
