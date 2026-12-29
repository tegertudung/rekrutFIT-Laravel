<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Mail\ApplicationUpdated;
use App\Models\Application;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

final class SendApplicationUpdate implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [10, 60];

    public function __construct(public readonly int $applicationId, public readonly string $status) {}

    public function handle(): void
    {
        $record = Application::with('user')->find($this->applicationId);
        if (! $record || $record->status !== $this->status) {
            return;
        }
        Mail::to($record->user->email)->send(new ApplicationUpdated($record->id));
        if (config('services.fit.url') && config('services.fit.token')) {
            PostStatusWebhook::dispatch($this->applicationId, $this->status);
        }
    }
}
