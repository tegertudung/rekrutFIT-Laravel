<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

final class AuthControllerTest extends TestCase
{
    use RefreshDatabase;

    private const PASS = 'Fit!Belajar2027';

    private function signup(): array
    {
        return ['name' => 'Dian Lestari', 'email' => 'DiaN@Example.com', 'password' => self::PASS, 'password_confirmation' => self::PASS];
    }

    public function test_registrasi_menolak_role_dan_username_panitia(): void
    {
        foreach (['role' => 'sdm', 'program' => 'rpla', 'username' => 'nama@sdm', 'is_admin' => true] as $key => $value) {
            $this->post('/register', $this->signup() + [$key => $value])->assertSessionHasErrors($key);
        }
        $this->postJson('/api/register', ['email' => 'orang@sdm'] + $this->signup())->assertJsonValidationErrors('email');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_pelamar_memiliki_sesi_dan_kata_sandi_terhash(): void
    {
        $this->post('/register', $this->signup())->assertRedirect(route('dashboard'));
        $user = User::sole();
        $this->assertAuthenticatedAs($user);
        $this->assertSame('pelamar', $user->role);
        $this->assertSame('dian@example.com', $user->email);
        $this->assertTrue(Hash::check(self::PASS, $user->password));
        $this->assertArrayNotHasKey('password', $user->toArray());
        $this->post('/logout')->assertRedirect(route('login'));
        $this->assertGuest();
        $this->post('/register', $this->signup())->assertSessionHasErrors('email');
    }

    public function test_login_tidak_bisa_menentukan_sendiri_peran_dari_akhiran_email(): void
    {
        $u = User::factory()->create(['username' => 'dian@tt', 'role' => 'kaprodi', 'program' => 'telekomunikasi']);
        $this->post('/login', ['email' => 'asing@tt', 'password' => 'password'])->assertSessionHasErrors('email');
        $this->post('/login', ['email' => 'dian@tt', 'password' => 'salah-123'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->post('/login', ['email' => 'DIAN@TT', 'password' => 'password'])->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($u);
        $this->get('/dashboard')->assertRedirect(route('staff.index'));
    }

    public function test_batas_login_berlaku_bersama_untuk_web_dan_api(): void
    {
        $attributes = ['email' => 'coba@example.com', 'password' => 'wrong-password'];
        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', $attributes)->assertSessionHasErrors('email');
        }
        $this->postJson('/api/login', $attributes)->assertTooManyRequests();
        $this->travel(61)->seconds();
        $this->postJson('/api/login', $attributes)->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->assertGuest();
    }

    public function test_token_bearer_dapat_dicabut_tanpa_menghapus_perangkat_lain(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $response = $this->postJson('/api/register', $this->signup() + ['device_name' => 'Phone'])->assertCreated()
            ->assertJsonPath('data.user.role', 'pelamar')->assertJsonMissingPath('data.user.password');
        $token = $response->json('data.token');
        $this->assertGuest();
        $second = $this->postJson('/api/login', ['email' => 'dian@example.com', 'password' => self::PASS])->assertOk()->json('data.token');
        $this->assertNotSame($token, $second);
        $this->withToken($token)->getJson('/api/user')->assertOk()->assertJsonPath('data.email', 'dian@example.com');
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->postJson('/api/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/user')->assertUnauthorized();
        $this->assertNotNull(PersonalAccessToken::findToken($second));
        $this->assertNotNull(PersonalAccessToken::findToken($second)->expires_at);
    }

    public function test_reset_password_mencabut_token_dan_hanya_bisa_dipakai_sekali(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $user->createToken('lama');
        $this->post('/forgot-password', ['email' => 'nobody@example.com'])->assertSessionHas('status');
        Notification::assertNothingSent();
        $this->post('/forgot-password', ['email' => $user->email])->assertSessionHas('status');
        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($n) use (&$token) {
            $token = $n->token;

            return true;
        });
        $data = ['token' => $token, 'email' => $user->email, 'password' => self::PASS, 'password_confirmation' => self::PASS];
        $this->get('/reset-password/'.$token.'?email='.$user->email)->assertOk();
        $this->post('/reset-password', $data)->assertRedirect(route('login'));
        $this->assertTrue(Hash::check(self::PASS, $user->refresh()->password));
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->post('/reset-password', $data)->assertSessionHasErrors('email');
    }

    public function test_form_request_memeriksa_konfirmasi_dan_panjang_password(): void
    {
        $this->postJson('/api/register', ['password' => '123'] + $this->signup())->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->postJson('/api/register', ['password_confirmation' => 'A-salah1234'] + $this->signup())->assertJsonValidationErrors('password');
        $this->assertDatabaseCount('users',0);
    }
}
