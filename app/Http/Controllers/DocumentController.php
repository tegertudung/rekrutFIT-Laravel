<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Document;
use App\Services\ApplicantDocuments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class DocumentController extends Controller
{
    public function __invoke(Request $request, Document $document, ApplicantDocuments $files): StreamedResponse
    {
        $document->load('application.vacancy');
        abort_unless($files->mayDownload($request->user(), $document), 403);
        $contents = Storage::disk('local')->get($document->path);
        abort_if($contents === null, 404);
        $bytes = Crypt::decryptString($contents);

        return response()->streamDownload(static function () use ($bytes): void {
            echo $bytes;
        }, $document->original_name, [
            'Content-Type' => 'application/octet-stream',
            'Content-Length' => (string) strlen($bytes),
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
