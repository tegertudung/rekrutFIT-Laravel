<?php

declare(strict_types=1);

namespace App\Http\Requests;

final class PasswordRequest extends AccountRequest
{
    public function rules(): array
    {
        $rules = ['email' => ['required', 'string', 'email:rfc', 'max:254']];
        if ($this->routeIs('password.update')) {
            $rules += ['token' => ['required', 'string', 'max:256'], 'password' => self::passwordRules()];
        }

        return $rules;
    }
}
