<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\VacancyFilterRequest;
use App\Http\Requests\VacancyRequest;
use App\Models\Vacancy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

final class VacancyManagementController extends Controller
{
    public function index(VacancyFilterRequest $request): View
    {
        $user = $request->user();
        $manager = VacancyRequest::canWrite($user);
        abort_unless($manager || $user->role === 'sdm', 403);
        $filters = $request->validated();
        $query = Vacancy::query()
            ->when($manager, fn (Builder $query) => $query->where('program', $user->program),
                fn (Builder $query) => $query->published())
            ->withCount(['applications' => fn (Builder $q) => $q->where('status', '!=', 'draft')]);
        $request->apply($query);
        $vacancies = $query->latest('updated_at')->orderByDesc('id')->paginate(10)->withQueryString();

        return view('vacancies.manage', compact('vacancies', 'manager', 'filters'));
    }

    public function create(Request $request): View
    {
        abort_unless(VacancyRequest::canWrite($request->user()), 403);

        return view('vacancies.edit', ['vacancy' => new Vacancy, 'days' => VacancyRequest::DAYS]);
    }

    public function store(VacancyRequest $request): RedirectResponse
    {
        $vacancy = Vacancy::create([
            ...$request->fields(), 'program' => $request->user()->program,
            'code' => 'FIT-LB-'.Str::upper(Str::random(10)),
            'published_at' => $request->input('action') === 'publish' ? now() : null,
        ]);

        return $this->saved($vacancy);
    }

    public function edit(Request $request, Vacancy $vacancy): View
    {
        abort_unless(VacancyRequest::canWrite($request->user(), $vacancy), 403);
        abort_if($vacancy->published_at !== null, 409, 'Lowongan sudah diterbitkan.');

        return view('vacancies.edit', ['vacancy' => $vacancy, 'days' => VacancyRequest::DAYS]);
    }

    public function update(VacancyRequest $request, Vacancy $vacancy): RedirectResponse
    {
        return DB::transaction(function () use ($request, $vacancy): RedirectResponse {
            $draft = $this->draft($request, $vacancy);
            $draft->update([
                ...$request->fields(),
                'published_at' => $request->input('action') === 'publish' ? now() : null,
            ]);

            return $this->saved($draft);
        });
    }

    public function publish(Request $request, Vacancy $vacancy): RedirectResponse
    {
        return DB::transaction(function () use ($request, $vacancy): RedirectResponse {
            $draft = $this->draft($request, $vacancy);
            $rules = VacancyRequest::fieldRules(true);
            $data = $draft->only(array_keys($rules));
            $data['deadline'] = $draft->deadline->toDateString();
            Validator::make($data, $rules, VacancyRequest::feedback())->validate();
            $draft->update(['published_at' => now()]);

            return $this->saved($draft);
        });
    }

    public function close(Request $request, Vacancy $vacancy): RedirectResponse
    {
        abort_unless(VacancyRequest::canWrite($request->user(), $vacancy), 403);
        $updated = Vacancy::open()->whereKey($vacancy->id)->where('program', $request->user()->program)
            ->update(['closed_at' => now()]);
        if (! $updated) {
            throw ValidationException::withMessages(['vacancy' => 'Hanya lowongan aktif yang dapat ditutup.']);
        }

        return to_route('vacancies.manage')->with('success', 'Pendaftaran ditutup. Lamaran yang sudah masuk tetap dapat diproses.');
    }

    private function draft(Request $request, Vacancy $vacancy): Vacancy
    {
        $draft = Vacancy::lockForUpdate()->findOrFail($vacancy->id);
        abort_unless(VacancyRequest::canWrite($request->user(), $draft), 403);
        if ($draft->published_at || $draft->closed_at) {
            throw ValidationException::withMessages(['vacancy' => 'Hanya draf yang bisa diubah atau diterbitkan.']);
        }

        return $draft;
    }

    private function saved(Vacancy $vacancy): RedirectResponse
    {
        return $vacancy->published_at
            ? to_route('vacancies.show', $vacancy)->with('success', 'Lowongan telah diterbitkan di Portal Pelamar.')
            : to_route('vacancies.manage')->with('success', 'Draf tersimpan. Lengkapi dan terbitkan saat sudah siap.');
    }
}
