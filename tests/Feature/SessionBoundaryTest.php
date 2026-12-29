<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

final class SessionBoundaryTest extends TestCase
{
    use RefreshDatabase;

    public function test_browser_form_requires_csrf_and_rotates_session_on_login_and_logout(): void
    {
        $user = User::factory()->create();
        $this->get('/login')->assertOk()->assertSee('name="_token"', false);
        $form = ['email' => $user->email, 'password' => 'password'];
        $this->app['env'] = 'local'; // Make the real request-forgery middleware run in this test.
        try {
            $this->post('/login', $form)->assertStatus(419);
            $this->assertGuest();
            $this->get('/login')->assertOk();
            $before = session()->getId();
            $csrf = session()->token();
            $this->post('/login', $form + ['_token' => $csrf])->assertRedirect(route('dashboard'));
            $this->assertAuthenticatedAs($user);
            $this->assertNotSame($before, session()->getId());
            $this->assertNotSame($csrf, session()->token());
            $during = session()->getId();
            $this->post('/logout', ['_token' => session()->token()])->assertRedirect(route('login'));
            $this->assertNotSame($during, session()->getId());
            $this->assertGuest();
        } finally {
            $this->app['env'] = 'testing';
        }
    }

    public function test_database_sessions_revoked_on_reset_without_disrupting_other_users(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $other = User::factory()->create();
        foreach ([$user, $other] as $u) {
            DB::table('sessions')->insert(['id' => 'session-'.$u->id, 'user_id' => $u->id, 'payload' => 'sample', 'last_activity' => time()]);
        }
        config(['session.driver' => 'database']);
        $this->post('/forgot-password', ['email' => $user->email])->assertSessionHas('status');
        $notification = Notification::sent($user, ResetPassword::class)->sole();
        $this->assertStringStartsWith(config('app.url').'/reset-password/', $notification->toMail($user)->actionUrl);
        $this->post('/reset-password', [
            'email' => $user->email, 'token' => $notification->token, 'password' => 'KataBaru1234', 'password_confirmation' => 'KataBaru1234',
        ])->assertRedirect(route('login'));
        $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
        $this->assertDatabaseHas('sessions', ['user_id' => $other->id]);
    }

    public function test_web_login_with_json_accept_header_never_issues_a_bearer_token(): void
    {
        $user = User::factory()->create();
        $this->postJson('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->getJson('/api/user')->assertUnauthorized();
    }
}
