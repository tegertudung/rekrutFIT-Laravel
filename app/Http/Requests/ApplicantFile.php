<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;
use ZipArchive;

final readonly class ApplicantFile implements ValidationRule
{
    public function __construct(private string $kind) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile || ! $value->isValid()) {
            $fail('Unggahan gagal. Pilih kembali berkas Anda.');

            return;
        }

        $extension = strtolower($value->getClientOriginalExtension());
        $path = $value->getPathname();
        $mime = $value->getMimeType();
        if ($this->kind === 'photo') {
            $types = ['png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp'];
            $info = @getimagesize($path);
            if (! isset($types[$extension]) || $mime !== $types[$extension] || ! $info || $info['mime'] !== $mime) {
                $fail('Unggah pas foto JPG, PNG, atau WebP yang valid.');
            }

            return;
        }

        if ($this->kind === 'material' && $extension === 'pptx') {
            if (! class_exists(ZipArchive::class)) {
                $fail('Server belum mendukung PPTX. Unggah materi dalam format PDF.');

                return;
            }
            $archive = new ZipArchive;
            if ($archive->open($path, ZipArchive::RDONLY) !== true ||
                $archive->locateName('[Content_Types].xml') === false ||
                $archive->locateName('ppt/presentation.xml') === false ||
                $archive->locateName('ppt/vbaProject.bin') !== false) {
                $fail('Berkas presentasi PPTX tidak valid.');
            }

            return;
        }

        if ($extension !== 'pdf' || $mime !== 'application/pdf' || file_get_contents($path, false, null, 0, 5) !== '%PDF-') {
            $fail('Unggah PDF yang valid untuk :attribute.');
        }
    }
}
