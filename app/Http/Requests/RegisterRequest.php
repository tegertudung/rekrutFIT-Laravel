<?php

declare(strict_types=1);

namespace App\Http\Requests;

final class RegisterRequest extends AccountRequest
{
    public function rules(): array
    {
        return $this->identityRules() + [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['bail', 'required', 'string', 'email:rfc', 'max:254', 'regex:/@[^@]+\.[^@]+$/u', 'unique:users,email'],
            'password' => self::passwordRules(),
        ];
    }
}
