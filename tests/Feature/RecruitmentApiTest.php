<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Application;
use App\Models\User;
use App\Models\Vacancy;
use App\Services\ApplicantDocuments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

final class RecruitmentApiTest extends TestCase
{
    use RefreshDatabase;

    private function token(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');
        $this->withoutHeader('Authorization');
        $response = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password']);
        $this->app['auth']->forgetGuards();
        $this->withToken($response->assertOk()->json('data.token'));
    }

    public function test_draft_upload_submit_and_review_use_the_same_records_as_the_portal(): void
    {
        Storage::fake('local');
        Queue::fake();
        $owner = User::factory()->create();
        $this->token($owner);
        $vacancy = Vacancy::factory()->create();
        $url = '/api/vacancies/'.$vacancy->id.'/applications';
        $this->postJson($url, ['revision' => 0, 'name' => 'Mira'])->assertCreated()->assertJsonPath('data.status', 'draft')->assertJsonPath('data.revision', 1);
        $draft = Application::sole();
        $this->postJson($url, ['revision' => 0, 'name' => 'Terlambat'])->assertJsonValidationErrors('revision');
        $this->postJson('/api/applications/'.$draft->id.'/submit', ['revision' => 1, 'confirm' => true])->assertJsonValidationErrors('documents.cv');
        $files = [];
        foreach (ApplicantDocuments::REQUIRED as $key) {
            $files[$key] = $key === 'photo' ? UploadedFile::fake()->createWithContent('foto.png', base64_decode(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
            )) : UploadedFile::fake()->createWithContent($key.'.pdf', "%PDF-1.4\n%%EOF");
        }
        $this->app['auth']->forgetGuards();
        $this->post($url, ['revision' => 1, 'education' => 'S2', 'jad' => 'none', 'bank' => 'Bank contoh', 'account_number' => '012345678',
            'documents' => $files], ['Accept' => 'application/json', 'Authorization' => 'Bearer '.$owner->createToken('upload', ['applications:write'])->plainTextToken])
            ->assertOk()->assertJsonPath('data.revision', 2)->assertDontSee('012345678');
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/applications/'.$draft->id.'/submit', ['revision' => 2, 'confirm' => true])
            ->assertOk()->assertJsonPath('data.status', 'submitted');
        $action = '/api/applications/'.$draft->id.'/actions/administration';
        $this->postJson($action, ['revision' => 3])->assertForbidden();
        $this->token(User::factory()->create(['role' => 'sdm']));
        $this->postJson($action, ['revision' => 3, 'decision' => 'review', 'verified' => [...ApplicantDocuments::REQUIRED, 'qualification'], 'note' => 'Catatan internal'])
            ->assertOk()->assertJsonPath('data.status', 'review')->assertDontSee('Catatan internal');
        $this->token(User::factory()->create(['role' => 'kaprodi', 'program' => 'rpla']));
        $this->postJson('/api/applications/'.$draft->id.'/actions/qualify', ['confirmed' => 1, 'revision' => 4])
            ->assertOk()->assertJsonPath('data.status', 'qualified');
        $this->assertSame('qualified', $draft->refresh()->status);
    }

    public function test_scope_role_and_ownership_all_apply_to_api_mutations(): void
    {
        Queue::fake();
        $other = Application::factory()->create(['status' => 'draft']);
        $this->token(User::factory()->create());
        $this->postJson('/api/applications/'.$other->id.'/submit', ['revision' => 0, 'confirm' => true])->assertNotFound();
        $this->token(User::factory()->create(['role' => 'sdm']));
        $url = '/api/vacancies/'.$other->vacancy_id.'/applications';
        $this->postJson($url, ['revision' => 0])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->withToken($other->user->createToken('read-only', ['applications:read'])->plainTextToken)
            ->postJson($url, ['revision' => 0])->assertForbidden();
        $this->assertSame('draft',$other->refresh()->status);
    }
}
