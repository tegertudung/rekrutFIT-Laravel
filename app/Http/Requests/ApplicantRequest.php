<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Services\ApplicantDocuments;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ApplicantRequest extends FormRequest
{
    public const array JAD = ['none' => 'Belum memiliki JAD', 'Asisten Ahli' => 'Asisten Ahli', 'Lektor' => 'Lektor',
        'Lektor Kepala' => 'Lektor Kepala', 'Guru Besar' => 'Guru Besar'];

    public function authorize(): bool
    {
        return $this->user()->role === 'pelamar';
    }

    public function rules(): array
    {
        $fields = [
            'revision' => [$this->routeIs('api.*') ? 'required' : 'sometimes', 'integer', 'min:0'],
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'regex:/^[0-9+() .-]{6,30}$/'],
            'city' => ['nullable', 'string', 'max:100'],
            'education' => ['nullable', Rule::in(['S2', 'S3'])],
            'lower_level' => ['nullable', Rule::in(['D3', 'S1'])],
            'expertise' => ['nullable', 'string', 'max:500'],
            'experience' => ['nullable', 'string', 'max:3000'],
            'portfolio' => ['nullable', 'url:http,https', 'max:500'],
            'jad' => ['nullable', Rule::in(array_keys(self::JAD))],
            'bank' => ['nullable', 'string', 'max:100'],
            'account_number' => ['nullable', 'string', 'regex:/^[0-9]{5,30}$/D'],
            'documents' => ['sometimes', 'array:'.implode(',', array_keys(ApplicantDocuments::LABELS))],
        ];
        foreach (['institution', 'major', 'lower_institution', 'lower_major', 'masters_institution', 'masters_major', 'jad_program', 'jad_homebase'] as $key) {
            $fields[$key] = ['nullable', 'string', 'max:180'];
        }
        foreach (['year', 'lower_year', 'masters_year'] as $key) {
            $fields[$key] = ['nullable', 'digits:4', 'integer', 'between:1900,'.now()->year];
        }
        foreach (ApplicantDocuments::LABELS as $kind => $label) {
            $fields["documents.$kind"] = ['bail', 'file', 'max:5120', new ApplicantFile($kind)];
        }

        return $fields;
    }

    public function attributes(): array
    {
        $labels = [];
        foreach (ApplicantDocuments::LABELS as $kind => $label) {
            $labels["documents.$kind"] = $label;
        }

        return $labels;
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Isi nama lengkap Anda.',
            'account_number.regex' => 'Nomor rekening harus terdiri dari 5–30 digit angka tanpa spasi.',
            'phone.regex' => 'Masukkan nomor telepon yang valid.',
            'portfolio.url' => 'Tautan portofolio harus diawali dengan https:// atau http://.',
            'documents.*.max' => 'Ukuran :attribute melebihi batas 5 MB.',
            'documents.*.uploaded' => 'Unggahan :attribute melampaui batas server.',
            '*.digits' => 'Tahun lulus harus terdiri dari empat digit.',
            '*.between' => 'Tahun lulus harus antara 1900 dan tahun berjalan.',
        ];
    }
}
