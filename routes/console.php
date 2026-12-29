<?php

declare(strict_types=1);
use App\Http\Requests\AccountRequest;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('auth:clear-resets')->daily();

Artisan::command('fit:staff {role} {email} {--program=} {--username=} {--name=}', function (): int {
    $role = $this->argument('role');
    $program = $this->option('program');
    $email = mb_strtolower(trim($this->argument('email')));
    $name = $this->option('name') ?: $this->ask('Nama lengkap');
    $username = $this->option('username') ? mb_strtolower($this->option('username')) : null;
    $rules = [
        'role' => 'required|in:sdm,kaprodi', 'email' => ['required', 'email:rfc', 'max:254', 'regex:/@[^@]+\.[^@]+$/u', 'unique:users,email'],
        'program' => ['nullable', 'required_if:role,kaprodi', 'prohibited_if:role,sdm', Rule::in(array_keys(config('programs')))],
        'username' => ['nullable', 'max:100', 'regex:/^[a-z0-9._-]+@[a-z0-9-]+$/D', 'unique:users,username'],
        'name' => 'required|string|max:100',
    ];
    $validator = Validator::make(compact('name', 'role', 'email', 'program', 'username'), $rules);
    if ($validator->fails()) {
        $this->error($validator->errors()->first());

        return 1;
    }
    $suffix = $role === 'sdm' ? 'sdm' : config('programs')[$program]['code'];
    if ($username !== null && ! str_ends_with($username, '@'.$suffix)) {
        $this->error('Gunakan username berakhiran @'.$suffix);

        return 1;
    }
    $password = $this->secret('Kata sandi (minimal 10 karakter dengan huruf dan angka)');
    $password_confirmation = $this->secret('Ulangi kata sandi');
    $check = Validator::make(compact('password', 'password_confirmation'), ['password' => AccountRequest::passwordRules()]);
    if ($check->fails()) {
        $this->error($check->errors()->first());

        return 1;
    }
    $user = new User(['name' => $name, 'email' => $email, 'password' => Hash::make($password)]);
    $user->forceFill(compact('role', 'username', 'program'))->save();
    $this->info('Akun '.$role.' tersimpan. Silakan masuk menggunakan email atau username.');

    return 0;
})->purpose('Buat satu akun SDM atau Kaprodi baru. Tidak mengubah akun yang sudah ada.');

Artisan::command('fit:demo', function (): int {
    if (! app()->environment('local', 'testing') || config('database.default') !== 'sqlite') {
        $this->error('Demo hanya tersedia pada lingkungan lokal SQLite.');

        return 1;
    }
    $this->call('db:seed');
    $this->line('Simpan kata sandi sementara ini. Setiap sandi hanya ditampilkan saat akun dibuat.');
    foreach ([
        ['pelamar', 'Dian Lestari', null, null],
        ['sdm', 'SDM Fakultas', null, 'panitia@sdm'],
        ['kaprodi', 'Kaprodi RPLA', 'rpla', 'ketua@rpla'],
    ] as [$role,$name,$program,$username]) {
        $email = $role.'@example.test';
        if (User::where('email', $email)->when($username, fn ($q) => $q->orWhere('username', $username))->exists()) {
            $this->warn($role.' sudah ada. Kata sandi tidak diubah.');

            continue;
        }
        $password = 'Fit7'.Str::random(16);
        $user = new User(['name' => $name, 'email' => $email, 'password' => Hash::make($password)]);
        $user->forceFill(compact('role', 'program', 'username'))->save();
        $this->line($role.'    '.($username ?? $email).'    '.$password);
    }

    return 0;
})->purpose('Isi contoh lowongan dan buat akun uji lokal dengan kata sandi acak.');
