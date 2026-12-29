<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Jobs\PostStatusWebhook;
use App\Jobs\SendApplicationUpdate;
use App\Mail\ApplicationUpdated;
use App\Models\Application;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

final class IntegrationFakesTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_is_silent_and_submission_queues_a_single_update(): void
    {
        Queue::fake();
        $record = Application::factory()->create(['status' => 'draft']);
        Queue::assertNothingPushed();
        $record->refresh()->update(['status' => 'submitted']);
        $record->update(['internal_notes' => 'Pemeriksaan berkas']);
        Queue::assertPushed(SendApplicationUpdate::class, 1);
        Queue::assertPushed(SendApplicationUpdate::class, fn ($job) => $job->applicationId === $record->id && $job->status === 'submitted' && $job->afterCommit);
    }

    public function test_mail_ignores_outdated_updates_and_hides_sensitive_data(): void
    {
        Mail::fake();
        Queue::fake();
        Http::preventStrayRequests();
        $record = Application::factory()->create(['status' => 'passed', 'internal_notes' => 'nilai rahasia']);
        (new SendApplicationUpdate($record->id, 'submitted'))->handle();
        Mail::assertNothingSent();
        (new SendApplicationUpdate($record->id, 'passed'))->handle();
        Mail::assertSent(ApplicationUpdated::class, fn ($m) => $m->hasTo($record->user->email) && $m->applicationId === $record->id);
        $message = new ApplicationUpdated($record->id);
        $message->assertSeeInHtml(route('applications.show', $record));
        $message->assertDontSeeInHtml('nilai rahasia');
        Queue::assertNotPushed(PostStatusWebhook::class);
        Http::assertNothingSent();
    }

    public function test_optional_webhook_only_receives_record_id_and_status(): void
    {
        Http::preventStrayRequests();
        Http::fake(['https://test.example/fit' => Http::response([], 200)]);
        config(['services.fit.url' => 'https://test.example/fit', 'services.fit.token' => 'test-token']);
        (new PostStatusWebhook(7, 'submitted'))->handle();
        Http::assertSent(fn (Request $request) => $request->hasHeader('Authorization', 'Bearer test-token') &&
            $request->data() === ['application_id' => 7, 'status' => 'submitted']);
        Http::assertSentCount(1);
    }

    public function test_webhook_failure_surfaces_for_retry(): void
    {
        Http::fake(['https://test.example/fit' => Http::response([], 503)]);
        config(['services.fit.url' => 'https://test.example/fit', 'services.fit.token' => 'test-token']);
        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('HTTP 503');
        (new PostStatusWebhook(8, 'review'))->handle();
    }
}
