<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class VacancyFilterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:120'],
            'program' => ['nullable', Rule::in(array_keys(config('programs')))],
            'education' => ['nullable', Rule::in(['S2', 'S3'])],
            'day' => ['nullable', Rule::in(VacancyRequest::DAYS)],
            'sort' => ['nullable', Rule::in(['latest', 'deadline'])],
            'status' => ['nullable', Rule::in($this->routeIs('vacancies.manage')
                ? ['open', 'closed', 'draft', 'all'] : ['open', 'closed', 'all'])],
            'page' => ['nullable', 'integer', 'between:1,1000000'],
        ];
    }

    public function apply(Builder $query): Builder
    {
        $filters = $this->validated();
        $status = $filters['status'] ?? ($this->routeIs('vacancies.manage') ? 'all' : 'open');
        match ($status) {
            'open' => $query->open(),
            'closed' => $query->published()->where(fn (Builder $q) => $q->whereNotNull('closed_at')
                ->orWhere('deadline', '<', today()->toDateString())),
            'draft' => $query->whereNull('published_at'),
            default => null,
        };
        if (isset($filters['program'])) {
            $query->where('program', $filters['program']);
        }
        if (isset($filters['education'])) {
            $query->where('minimum_education', $filters['education']);
        }
        if (isset($filters['day'])) {
            // Day and availability must belong to the same slot, including in SQLite.
            $query->where(function (Builder $days) use ($filters): void {
                foreach (array_keys(VacancyRequest::DAYS) as $index) {
                    $days->orWhere(fn (Builder $slot) => $slot->where("schedule->[$index]->day", $filters['day'])
                        ->where("schedule->[$index]->available", true));
                }
            });
        }
        if (isset($filters['q'])) {
            $text = $filters['q'];
            $like = '%'.$text.'%';
            $programs = collect(config('programs'))->filter(fn (array $program) => Str::contains($program['name'].' '.$program['code'], $text, true))->keys();
            $query->where(function (Builder $search) use ($like, $programs): void {
                $search->whereLike('title', $like)->orWhereLike('code', $like)->orWhereIn('program', $programs);
                foreach (range(0, 5) as $index) {
                    $search->orWhereLike("skills->[$index]", $like);
                }
            });
        }

        return $query;
    }
}
