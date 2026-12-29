<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ApplicantScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->role === 'pelamar' && $this->route('application')->user_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'revision' => ['sometimes', 'integer', 'min:0'],
            'action' => ['required', Rule::in(['confirm', 'material', 'reschedule'])],
            'material' => ['exclude_unless:action,material', 'bail', 'required', 'file', 'max:10240', new ApplicantFile('material')],
            'date' => ['exclude_unless:action,reschedule', 'required', 'date_format:Y-m-d'],
            'start' => ['exclude_unless:action,reschedule', 'required', 'date_format:H:i'],
            'reason' => ['exclude_unless:action,reschedule', 'required', 'string', 'min:8', 'max:1500'],
        ];
    }

    public function messages(): array
    {
        return [
            'material.required' => 'Pilih materi microteaching.',
            'material.max' => 'Ukuran materi maksimal 10 MB.',
            'reason.min' => 'Tuliskan alasan perubahan minimal 8 karakter.',
        ];
    }
}
