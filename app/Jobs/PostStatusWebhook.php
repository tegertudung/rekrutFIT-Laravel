<?php

declare(strict_types=1);

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Http;

final class PostStatusWebhook implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [20, 90];

    public function __construct(public readonly int $applicationId, public readonly string $status) {}

    public function handle(): void
    {
        $url = config('services.fit.url');
        $token = config('services.fit.token');
        if (! $url || ! $token) {
            return;
        }
        if (! str_starts_with($url, 'https://') || ! filter_var($url, FILTER_VALIDATE_URL)) {
            throw new \InvalidArgumentException('Webhook rekrutFIT memerlukan URL HTTPS.');
        }
        $response = Http::asJson()->withoutRedirecting()->timeout(5)->withToken($token)
            ->post($url, ['application_id' => $this->applicationId, 'status' => $this->status]);
        if (! $response->successful()) {
            throw new \RuntimeException('Webhook rekrutFIT gagal dengan HTTP '.$response->status());
        }
    }
}
