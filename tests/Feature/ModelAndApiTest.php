<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Document;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

final class ModelAndApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
    }

    public function test_relationships_and_encrypted_casts_are_bidirectional(): void
    {
        $user = User::factory()->create(['profile' => ['account_number' => '12345678999']]);
        $entry = Application::factory()->for($user)->create(['internal_notes' => 'Catatan rahasia', 'assessment' => ['reviewer' => 'Reviewer XYZ']]);
        $file = Document::factory()->for($user)->for($entry)->create();
        $this->assertTrue($entry->vacancy->applications->sole()->is($entry));
        $this->assertTrue($user->applications->sole()->is($entry));
        $this->assertTrue($file->application->user->is($file->user));
        $this->assertTrue($entry->documents->sole()->is($user->documents->sole()));
        $this->assertSame('Menunggu pemeriksaan SDM', $entry->status_label);
        $this->assertStringNotContainsString('12345678999', DB::table('users')->value('profile'));
        $this->assertStringNotContainsString('Reviewer XYZ', DB::table('applications')->value('assessment'));
        $this->assertSame('Reviewer XYZ', $entry->refresh()->assessment['reviewer']);
        $this->assertStringNotContainsString('Catatan rahasia', $entry->toJson());
    }

    public function test_scope_and_deadline_follow_wib_including_the_last_day(): void
    {
        $this->travelTo(now()->setTime(23, 59, 59));
        $v = Vacancy::factory()->create(['deadline' => today()]);
        Vacancy::factory()->create(['published_at' => null]);
        Vacancy::factory()->create(['published_at' => today()->addDay()]);
        Vacancy::factory()->create(['closed_at' => now()]);
        $this->assertTrue($v->isOpen());
        $this->assertTrue(Vacancy::open()->sole()->is($v));
        $this->getJson('/api/vacancies')->assertOk()->assertJsonCount(2, 'data');
        $this->travel(1)->seconds();
        $this->assertFalse($v->isOpen());
        $this->assertFalse(Vacancy::open()->whereKey($v)->exists());
    }

    public function test_application_api_prevents_cross_account_access_and_does_not_leak_reviews(): void
    {
        $user = User::factory()->create();
        $mine = Application::factory()->for($user)->create(['internal_notes' => 'Sangat rahasia', 'public_message' => 'Sudah diperiksa', 'assessment' => ['scores' => [5]]]);
        $other = Application::factory()->create();
        $this->getJson('/api/applications')->assertUnauthorized();
        $this->withToken($user->createToken('phone', ['applications:read'])->plainTextToken);
        $this->getJson('/api/applications')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $mine->id);
        $this->getJson('/api/applications/'.$mine->id)->assertOk()->assertJsonPath('data.public_message', 'Sudah diperiksa')
            ->assertJsonMissingPath('data.profile')->assertJsonMissingPath('data.internal_notes')->assertJsonMissingPath('data.assessment')
            ->assertJsonMissingPath('data.history')->assertDontSee('Sangat rahasia');
        $this->getJson('/api/applications/'.$other->id)->assertNotFound();
        $this->getJson('/api/user')->assertForbidden();
    }

    public function test_kaprodi_token_only_sees_its_program_and_no_drafts(): void
    {
        $head = User::factory()->create(['role' => 'kaprodi', 'program' => 'rpla']);
        $one = Application::factory()->create();
        Application::factory()->create(['status' => 'draft']);
        Application::factory()->for(Vacancy::factory()->state(['program' => 'telekomunikasi']))->create();
        $this->withToken($head->createToken('laptop')->plainTextToken)->getJson('/api/applications')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $one->id);
    }

    public function test_expired_token_and_unscoped_token_are_rejected(): void
    {
        $user = User::factory()->create();
        $old = $user->createToken('old', ['*'], now()->subMinute())->plainTextToken;
        $this->withToken($old)->getJson('/api/user')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('limited', ['account:read'])->plainTextToken)
            ->getJson('/api/applications')->assertForbidden();
    }
}
