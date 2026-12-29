<?php

declare(strict_types=1);

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class ApplicationUpdated extends Mailable
{
    public function __construct(public readonly int $applicationId) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Ada pembaruan lamaran di rekrutFIT');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.application');
    }
}
