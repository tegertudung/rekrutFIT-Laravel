<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

abstract class AccountRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => mb_strtolower(trim($this->input('email')))]);
        }
    }

    public static function passwordRules(): array
    {
        return ['bail', 'required', 'string', 'confirmed', Password::min(10)->letters()->numbers(),
            static function (string $attribute, string $value, \Closure $fail): void {
                if (strlen($value) > 72 || str_contains($value, "\0")) {
                    $fail('Gunakan kata sandi paling panjang 72 byte tanpa karakter nol.');
                }
            }];
    }

    protected function identityRules(): array
    {
        return [
            'role' => 'missing', 'is_admin' => 'missing', 'program' => 'missing', 'username' => 'missing', 'abilities' => 'missing',
            'device_name' => ['sometimes', 'string', 'max:80'],
        ];
    }
}
