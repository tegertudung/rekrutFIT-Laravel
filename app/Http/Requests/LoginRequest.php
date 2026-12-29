<?php

declare(strict_types=1);

namespace App\Http\Requests;

final class LoginRequest extends AccountRequest
{
    public function rules(): array
    {
        return $this->identityRules() + [
            'email' => ['required', 'string', 'max:254'],
            'password' => ['bail', 'required', 'string', 'not_regex:/\x00/', static function (string $attribute, string $value, \Closure $fail): void {
                if (strlen($value) > 72) {
                    $fail('Kata sandi tidak sesuai.');
                }
            }],
        ];
    }

    public function credentials(): array
    {
        $login = $this->validated('email');

        return [(str_contains(strrchr($login, '@') ?: '', '.') ? 'email' : 'username') => $login, 'password' => $this->validated('password')];
    }
}
