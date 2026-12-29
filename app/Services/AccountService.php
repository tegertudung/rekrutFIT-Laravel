<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

final class AccountService
{
    public function register(string $name, string $email, #[\SensitiveParameter] string $password): User
    {
        try {
            $user = User::create(['name' => $name, 'email' => $email, 'password' => Hash::make($password)]);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'Alamat email sudah digunakan.']);
        }
        event(new Registered($user));

        return $user;
    }

    /** One shared failed-attempt counter across session and Bearer login. */
    public function authenticate(#[\SensitiveParameter] array $credentials, string $ip, bool $forApi): User
    {
        $key = 'login:'.hash('sha256', reset($credentials).'|'.$ip);
        if (RateLimiter::tooManyAttempts($key, 5)) {
            throw new TooManyRequestsHttpException(RateLimiter::availableIn($key), 'Terlalu banyak percobaan. Tunggu satu menit.');
        }
        $guard = Auth::guard('web');
        $ok = $forApi ? $guard->once($credentials) : $guard->attempt($credentials);
        if (! $ok) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['email' => 'Email, username, atau kata sandi tidak sesuai.']);
        }
        RateLimiter::clear($key);
        $user = $guard->user();
        if ($forApi) {
            $guard->forgetUser();
        }

        return $user;
    }

    public function reset(#[\SensitiveParameter] array $validated): void
    {
        $status = DB::transaction(function () use ($validated): string {
            User::where('email', $validated['email'])->lockForUpdate()->first();

            return Password::reset($validated, static function (User $user, string $password): void {
                $user->forceFill(['password' => Hash::make($password), 'remember_token' => Str::random(60)])->save();
                $user->tokens()->delete();
                if (config('session.driver') === 'database') {
                    DB::connection(config('session.connection'))->table(config('session.table'))->where('user_id', $user->id)->delete();
                }
                event(new PasswordReset($user));
            });
        });
        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => 'Tautan tidak berlaku atau sudah kedaluwarsa. Minta tautan baru.']);
        }
    }
}
