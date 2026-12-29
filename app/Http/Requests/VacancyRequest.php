<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class VacancyRequest extends FormRequest
{
    public const array DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

    public static function canWrite(User $user, ?Vacancy $vacancy = null): bool
    {
        return $user->role === 'kaprodi' && isset(config('programs')[$user->program]) &&
            ($vacancy === null || $vacancy->program === $user->program);
    }

    public function authorize(): bool
    {
        return self::canWrite($this->user(), $this->route('vacancy'));
    }

    protected function prepareForValidation(): void
    {
        $skills = $this->input('skills');
        if (is_string($skills)) {
            $this->merge(['skills' => array_values(array_filter(array_map('trim', explode(',', $skills)), 'strlen'))]);
        }
    }

    public function rules(): array
    {
        return [
            ...self::fieldRules($this->input('action') === 'publish'),
            'action' => ['sometimes', Rule::in(['draft', 'publish'])],
            'program' => ['missing'], 'code' => ['missing'], 'published_at' => ['missing'],
            'closed_at' => ['missing'], 'is_sample' => ['missing'],
        ];
    }

    public static function fieldRules(bool $publishing): array
    {
        $required = $publishing ? 'required' : 'nullable';

        return [
            'title' => ['required', 'string', 'min:4', 'max:120'],
            'quota' => ['required', 'integer', 'between:1,20'],
            'minimum_education' => ['required', Rule::in(['S2', 'S3'])],
            'semester' => ['required', 'integer', 'between:1,8'],
            'deadline' => ['bail', 'required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'location' => [$required, 'string', 'min:5', 'max:120'],
            'description' => [$required, 'string', $publishing ? 'min:20' : 'min:1', 'max:2000'],
            'requirements' => ['nullable', 'string', 'max:1500'],
            'skills' => [$required, 'array', 'list', 'max:6'],
            'skills.*' => ['bail', 'required', 'string', 'distinct:ignore_case', 'max:60'],
            'schedule' => ['nullable', 'array', 'list', 'max:7'],
            'schedule.*' => ['array:day,start,end,available'],
            'schedule.*.day' => ['required', Rule::in(self::DAYS), 'distinct'],
            'schedule.*.available' => ['present', 'nullable', 'boolean'],
            'schedule.*.start' => ['nullable', 'required_with:schedule.*.end', 'date_format:H:i'],
            'schedule.*.end' => ['nullable', 'required_with:schedule.*.start', 'date_format:H:i', 'after:schedule.*.start'],
            'salary_min' => ['nullable', 'required_with:salary_max', 'integer', 'between:1,999999999'],
            'salary_max' => ['nullable', 'required_with:salary_min', 'integer', 'between:1,999999999', 'gte:salary_min'],
        ];
    }

    public function messages(): array
    {
        return self::feedback();
    }

    public static function feedback(): array
    {
        return [
            'title.*' => 'Nama mata kuliah harus terdiri dari 4–120 karakter.',
            'quota.*' => 'Jumlah dosen harus 1–20 orang.',
            'semester.*' => 'Semester harus bernilai 1–8.',
            'minimum_education.*' => 'Pilih pendidikan minimal S2 atau S3.',
            'deadline.*' => 'Pilih tanggal penutupan mulai hari ini.',
            'location.*' => 'Isi lokasi mengajar dengan 5–120 karakter.',
            'description.*' => 'Tulis deskripsi mengajar 20–2.000 karakter sebelum menerbitkan lowongan.',
            'requirements.*' => 'Persyaratan maksimal 1.500 karakter.',
            'skills.*.distinct' => 'Setiap keahlian cukup dimasukkan sekali.',
            'skills.*' => 'Isi 1–6 keahlian, maksimal 60 karakter untuk setiap keahlian.',
            'schedule.*.day.*' => 'Gunakan nama hari yang sesuai dan hindari hari ganda.',
            'schedule.*.start.*' => 'Lengkapi jam mulai dan selesai atau kosongkan keduanya.',
            'schedule.*.end.*' => 'Isi jam selesai setelah jam mulai atau kosongkan keduanya.',
            'salary_min.*' => 'Masukkan batas bawah dan atas honor dalam rupiah.',
            'salary_max.*' => 'Batas atas honor harus sama atau lebih besar dari batas bawah.',
            'missing' => 'Atribut tersebut hanya dapat diatur oleh sistem.',
        ];
    }

    public function fields(): array
    {
        $fields = $this->safe()->only(['title', 'quota', 'minimum_education', 'semester', 'deadline', 'location',
            'description', 'requirements', 'skills', 'schedule', 'salary_min', 'salary_max']);
        $fields['description'] ??= '';
        $fields['location'] ??= 'Kampus FIT · Bandung';
        $fields['skills'] ??= [];
        $fields['schedule'] = collect($fields['schedule'] ?? [])
            ->filter(fn (array $slot): bool => $slot['available'] !== null)
            ->map(fn (array $slot): array => [
                'day' => $slot['day'], 'available' => (bool) $slot['available'],
                'start' => $slot['start'] ?? null, 'end' => $slot['end'] ?? null,
            ])->values()->all();

        return $fields;
    }
}
