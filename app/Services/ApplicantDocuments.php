<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Application;
use App\Models\Document;
use App\Models\User;
use Closure;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

final class ApplicantDocuments
{
    public const array LABELS = [
        'diploma' => 'Ijazah', 'transcript' => 'Transkrip nilai', 'cv' => 'CV', 'ktp' => 'KTP',
        'letter' => 'Surat lamaran', 'toefl' => 'TOEFL', 'photo' => 'Pas foto berlatar merah',
        'certificate' => 'Sertifikat kompetensi', 'jad' => 'SK Jabatan Akademik Dosen',
    ];

    public const array REQUIRED = ['diploma', 'transcript', 'cv', 'ktp', 'letter', 'toefl', 'photo'];

    /** @var array<string, true> */
    private array $touched = [];

    // A profile and several applications can reference the same immutable file.
    // Clean up after both rollback and commit, never deleting a referenced file.
    public function transaction(Closure $operation): mixed
    {
        try {
            return DB::transaction($operation);
        } finally {
            if ($this->touched) {
                try {
                    $paths = array_keys($this->touched);
                    $referenced = Document::query()->whereIn('path', $paths)->pluck('path')->all();
                    foreach (array_diff($paths, $referenced) as $orphan) {
                        Storage::disk('local')->delete($orphan);
                    }
                } catch (Throwable $exception) {
                    report($exception);
                }
                $this->touched = [];
            }
        }
    }

    public function defaults(User $user): Collection
    {
        return $user->documents()->whereNull('application_id')->get()->keyBy('kind');
    }

    public function clear(User $user): void
    {
        foreach ($this->defaults($user) as $document) {
            $this->discard($document);
        }
    }

    private function discard(Document $document): void
    {
        $this->touched[$document->path] = true;
        $document->delete();
    }

    public function update(User $user, ?Application $application, array $uploads, ?string $jad, bool $isNew): void
    {
        $defaults = $this->defaults($user);
        $existing = $application?->documents()->get()->keyBy('kind') ?? collect();
        if ($jad === 'none') {
            if (isset($uploads['jad'])) {
                throw ValidationException::withMessages(['jad' => 'Pilih jabatan fungsional sebelum mengunggah SK JAD.']);
            }
            foreach ([$defaults, $existing] as $collection) {
                if ($collection->has('jad')) {
                    $this->discard($collection->pull('jad'));
                }
            }
        }
        foreach ($uploads as $kind => $file) {
            $defaults[$kind] = $this->write($user, null, $kind, $file, $defaults->get($kind));
        }
        if ($application) {
            foreach ($defaults as $kind => $file) {
                if ($isNew || isset($uploads[$kind])) {
                    $this->link($user, $application, $kind, $file->only(['path', 'original_name', 'mime', 'size']), $existing->get($kind));
                }
            }
        }
    }

    public function write(User $owner, ?Application $application, string $kind, UploadedFile $file, ?Document $previous): Document
    {
        $path = 'rekrutfit/'.$owner->id.'/'.Str::uuid().'.enc';
        $this->touched[$path] = true;
        if (! Storage::disk('local')->put($path, Crypt::encryptString($file->getContent()))) {
            throw ValidationException::withMessages(['documents' => 'Penyimpanan gagal. Silakan coba lagi.']);
        }
        $name = preg_replace('/[\x00-\x1F\x7F\/\\\\%]/u', '_', $file->getClientOriginalName());
        $ext = strtolower($file->getClientOriginalExtension());
        $safeName = mb_substr(pathinfo($name ?: $kind, PATHINFO_FILENAME), 0, 160).'.'.$ext;

        return $this->link($owner, $application, $kind, [
            'path' => $path, 'original_name' => $safeName,
            'mime' => $ext === 'pptx' ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation' : $file->getMimeType(),
            'size' => $file->getSize(),
        ], $previous);
    }

    private function link(User $owner, ?Application $application, string $kind, array $data, ?Document $previous): Document
    {
        if ($previous) {
            $this->touched[$previous->path] = true;
            $previous->update($data);

            return $previous;
        }

        return Document::create($data + ['user_id' => $owner->id, 'application_id' => $application?->id, 'kind' => $kind]);
    }

    public function mayDownload(User $actor, Document $document): bool
    {
        if ($actor->role === 'pelamar') {
            return $document->user_id === $actor->id;
        }
        $application = $document->application;
        if (! $application || $application->user_id !== $document->user_id || $application->status === 'draft') {
            return false;
        }
        if ($actor->role === 'sdm') {
            return true;
        }

        return $actor->role === 'kaprodi' && $actor->isStaff() && $document->kind !== 'ktp'
            && (isset(self::LABELS[$document->kind]) || $document->kind === 'material')
            && in_array($application->status, ['review', 'qualified', 'scheduled', 'assessment', 'passed', 'pks', 'completed'], true)
            && $application->vacancy->program === $actor->program;
    }
}
