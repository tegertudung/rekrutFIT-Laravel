<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\ServiceProvider;

final class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        ResetPassword::toMailUsing(static function (User $user, string $token): MailMessage {
            $url = rtrim(config('app.url'), '/').route('password.reset', ['token' => $token, 'email' => $user->email], false);

            return (new MailMessage)->subject('Ganti kata sandi rekrutFIT')
                ->greeting('Halo,')->line('Kami menerima permintaan untuk mengganti kata sandi Anda.')
                ->action('Ganti kata sandi', $url)
                ->line('Tautan ini berlaku selama '.config('auth.passwords.users.expire').' menit dan hanya dapat dipakai sekali.')
                ->line('Abaikan email ini jika Anda tidak membuat permintaan tersebut.')
                ->salutation('Tim rekrutFIT');
        });
    }
}
