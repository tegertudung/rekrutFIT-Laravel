<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class InstallationTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_is_idempotent_and_never_changes_existing_passwords(): void
    {
        $this->artisan('fit:demo')->assertExitCode(0);
        $password = User::first()->password;
        $this->artisan('fit:demo')->assertExitCode(0);
        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseCount('vacancies', 21);
        $this->assertSame(9, Vacancy::distinct()->count('program'));
        $this->assertSame($password, User::first()->password);
        foreach (['/', '/login', '/register', '/forgot-password', '/faq', '/lowongan'] as $uri) {
            $this->get($uri)->assertOk()->assertSee('rekrutFIT');
        }
        foreach (['/dashboard', '/lamaran', '/profil', '/kelola-lowongan', '/panitia'] as $uri) {
            $this->get($uri)->assertRedirect(route('login'));
        }
    }

    public function test_staff_command_requires_a_valid_program_and_a_new_email(): void
    {
        $args = ['role' => 'kaprodi', 'email' => 'test@example.com', '--name' => 'Kepala Prodi', '--username' => 'test@rpla'];
        $this->artisan('fit:staff', $args)->assertExitCode(1);
        $this->artisan('fit:staff', $args + ['--program' => 'rpla'])
            ->expectsQuestion('Kata sandi (minimal 10 karakter dengan huruf dan angka)', 'Long-secret1')
            ->expectsQuestion('Ulangi kata sandi', 'Long-secret1')->assertExitCode(0);
        $this->artisan('fit:staff', $args + ['--program' => 'rpla'])->assertExitCode(1);
        $this->assertSame('rpla', User::sole()->program);
        $this->post('/login', ['email' => 'test@rpla', 'password' => 'Long-secret1'])->assertSessionHasNoErrors();
        $this->assertAuthenticatedAs(User::sole());
    }
}
