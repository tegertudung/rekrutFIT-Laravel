<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Application;
use App\Services\ApplicantDocuments;
use App\Services\StaffRubric;
use App\Services\StaffWorkflow;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class StaffActionRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->route('action') === 'code' && is_string($this->input('lecturer_code'))) {
            $this->merge(['lecturer_code' => strtoupper($this->input('lecturer_code'))]);
        }
    }

    public function authorize(): bool
    {
        if ($this->user()?->role !== (StaffWorkflow::ROLES[$this->route('action')] ?? false)) {
            return false;
        }

        abort_unless(Application::visibleTo($this->user())->whereKey($this->route('application'))->exists(), 404);

        return true;
    }

    public function rules(): array
    {
        $specific = match ($this->route('action')) {
            'administration' => [
                'decision' => ['required', 'in:review,revision,rejected'],
                'message' => ['nullable', 'required_if:decision,revision,rejected', 'string', 'min:8', 'max:1500'],
                'verified' => ['required_if:decision,review', 'array', 'list'],
                'verified.*' => ['string', 'distinct', Rule::in([...ApplicantDocuments::REQUIRED, 'jad', 'qualification'])],
            ],
            'qualify', 'direct', 'complete' => ['confirmed' => ['accepted']],
            'schedule', 'pks' => [
                'date' => ['required', 'date_format:Y-m-d'],
                'start' => ['required', 'date_format:H:i'],
                'location' => ['required', 'string', 'min:5', 'max:180'],
                ...($this->route('action') === 'schedule' ? ['end' => ['required', 'date_format:H:i', 'after:start']] : []),
            ],
            'decline' => ['message' => ['required', 'string', 'min:8', 'max:1500']],
            'sheet' => [
                'scores' => ['required', 'array', 'list', 'size:'.count(StaffRubric::CRITERIA)],
                'scores.*' => ['required', 'integer', 'between:1,5'],
                'assessor' => ['nullable', 'string', 'min:3', 'max:100'],
            ],
            'publish' => [
                'confirmed' => ['accepted'],
                'decision' => ['required', 'in:passed,rejected'],
                'note' => ['nullable', 'required_if:decision,rejected', 'string', 'min:8', 'max:1500'],
            ],
            'code' => [
                'lecturer_code' => ['bail', 'required', 'string', 'regex:~^[A-Z0-9][A-Z0-9._/-]{2,49}$~D', Rule::unique(Application::class, 'lecturer_code')],
            ],
        };

        return $specific + [
            'message' => ['nullable', 'string', 'max:1500'],
            'note' => ['nullable', 'string', 'max:1500'],
            'revision' => ['required', 'integer', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'revision.required' => 'Buka kembali detail pelamar untuk menggunakan data terbaru.',
            'verified.required_if' => 'Tandai semua berkas yang sudah sesuai.',
            'message.required_if' => 'Sampaikan alasan perbaikan atau penolakan kepada pelamar.',
            'message.min' => 'Gunakan sedikitnya 8 karakter untuk pesan pelamar.',
            'confirmed.accepted' => 'Centang konfirmasi sebelum melanjutkan.',
            'note.required_if' => 'Catat alasan penolakan pada catatan internal.',
            'note.min' => 'Tulis catatan sedikitnya 8 karakter.',
            'scores.size' => 'Isi seluruh 11 kriteria.',
            'scores.*.required' => 'Pilih nilai untuk setiap kriteria.',
            'scores.*.between' => 'Nilai harus berupa bilangan bulat dari 1 sampai 5.',
            'end.after' => 'Waktu selesai harus setelah waktu mulai.',
            'location.min' => 'Tulis sedikitnya 5 karakter untuk lokasi.',
            'lecturer_code.unique' => 'Kode dosen sudah terpakai.',
            'lecturer_code.regex' => 'Gunakan 3–50 karakter dan awali dengan huruf atau angka.',
        ];
    }
}
