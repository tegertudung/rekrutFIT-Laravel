<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Application;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

final readonly class ApplicantRecords
{
    public const array SUPPLEMENT_STAGES = ['submitted', 'review', 'qualified', 'scheduled', 'assessment'];

    public function __construct(private ApplicantDocuments $documents) {}

    public function save(User $actor, ?Vacancy $target, array $fields): ?Application
    {
        return $this->documents->transaction(function () use ($actor, $target, $fields): ?Application {
            $user = User::query()->lockForUpdate()->findOrFail($actor->id);
            $revision = Arr::pull($fields, 'revision');
            $application = null;
            $isNew = false;
            if ($target) {
                $vacancy = Vacancy::query()->lockForUpdate()->findOrFail($target->id);
                $application = $user->applications()->whereBelongsTo($vacancy)->lockForUpdate()->first();
                $isNew = ! $application;
                if ($application) {
                    $this->guardEditable($application, $vacancy);
                    $this->checkRevision($application, $revision);
                } elseif ($revision !== null && (int) $revision !== 0) {
                    throw ValidationException::withMessages(['revision' => 'Gunakan revisi 0 untuk draf baru.']);
                } elseif (! $vacancy->isOpen()) {
                    $this->closed();
                }
            }
            $uploads = Arr::pull($fields, 'documents', []);
            $profile = $fields + ($application?->profile ?? $user->profile ?? []) + ['name' => $user->name];
            $profile['email'] = $user->email;
            if (($profile['jad'] ?? null) === 'none') {
                unset($profile['jad_program'], $profile['jad_homebase']);
            }
            $user->profile = $profile;
            $user->name = $profile['name'];
            $user->save();

            if ($target) {
                $application ??= new Application(['user_id' => $user->id, 'vacancy_id' => $vacancy->id, 'status' => 'draft']);
                $corrected = $application->status === 'revision' && ($uploads !== [] || $profile != $application->profile);
                $application->profile = $profile;
                $this->log($application, $actor, $corrected ? 'Draf perbaikan diperbarui' : 'Draf lamaran tersimpan', $corrected);
                $application->save();
            }
            $this->documents->update($user, $application, $uploads, $profile['jad'] ?? null, $isNew);

            return $application;
        });
    }

    public function clear(User $actor): void
    {
        $this->documents->transaction(function () use ($actor): void {
            $user = User::query()->lockForUpdate()->findOrFail($actor->id);
            $user->profile = null;
            $user->save();
            $this->documents->clear($user);
        });
    }

    private function guardEditable(Application $application, Vacancy $vacancy): void
    {
        abort_unless(in_array($application->status, ['draft', 'revision'], true), 409, 'Lamaran sudah terkirim.');
        // Existing applicants invited to make corrections keep access past the application deadline.
        if ($application->status === 'draft' && ! $vacancy->isOpen()) {
            $this->closed();
        }
    }

    private function checkRevision(Application $record, int|string|null $revision): void
    {
        if ($revision !== null && (int) $revision !== count($record->history ?? [])) {
            throw ValidationException::withMessages(['revision' => 'Data lamaran berubah. Muat ulang halaman dan periksa kembali sebelum melanjutkan.']);
        }
    }

    private function closed(): never
    {
        throw ValidationException::withMessages(['vacancy' => 'Pendaftaran lowongan ini sedang ditutup.']);
    }

    public function issues(Application $application): array
    {
        $profile = $application->profile ?? [];
        $issues = [];
        if ($application->status === 'revision') {
            // Only changes made since the latest staff decision count toward this correction.
            $changed = collect($application->history ?? [])->reverse()
                ->takeWhile(fn (array $entry): bool => ($entry['role'] ?? null) === 'pelamar')
                ->contains('correction', true);
            if (! $changed) {
                $issues['correction'] = 'Perbarui data atau berkas sesuai catatan SDM sebelum mengirim ulang.';
            }
        }
        if (blank($profile['name'] ?? null)) {
            $issues['name'] = 'Isi nama lengkap Anda.';
        }
        $minimum = $application->vacancy->minimum_education;
        if (! in_array($profile['education'] ?? '', $minimum === 'S3' ? ['S3'] : ['S2', 'S3'], true)) {
            $issues['education'] = "Pendidikan terakhir minimal $minimum.";
        }
        if (blank($profile['bank'] ?? null)) {
            $issues['bank'] = 'Lengkapi nama bank.';
        }
        if (! preg_match('/^[0-9]{5,30}$/D', $profile['account_number'] ?? '')) {
            $issues['account_number'] = 'Nomor rekening harus terdiri dari 5–30 digit angka.';
        }
        $required = ApplicantDocuments::REQUIRED;
        if (blank($profile['jad'] ?? null)) {
            $issues['jad'] = 'Pilih status jabatan fungsional Anda.';
        } elseif ($profile['jad'] !== 'none') {
            $required[] = 'jad';
            if (blank($profile['jad_program'] ?? null)) {
                $issues['jad_program'] = 'Lengkapi program studi jabatan fungsional.';
            }
            if (blank($profile['jad_homebase'] ?? null)) {
                $issues['jad_homebase'] = 'Lengkapi homebase jabatan fungsional.';
            }
        }
        $available = $application->documents->keyBy('kind');
        foreach ($required as $key) {
            if ($available->has($key) && Storage::disk('local')->exists($available[$key]->path)) {
                continue;
            }
            $issues["documents.$key"] = 'Unggah '.ApplicantDocuments::LABELS[$key].'.';
        }

        return $issues;
    }

    public function submit(User $actor, Application $record, ?int $revision): void
    {
        DB::transaction(function () use ($actor, $record, $revision): void {
            $vacancy = Vacancy::query()->lockForUpdate()->findOrFail($record->vacancy_id);
            $application = $actor->applications()->with('documents')->lockForUpdate()->findOrFail($record->id);
            $application->setRelation('vacancy', $vacancy);
            $this->guardEditable($application, $vacancy);
            $this->checkRevision($application, $revision);
            if ($issues = $this->issues($application)) {
                throw ValidationException::withMessages($issues);
            }
            $this->log($application, $actor, $application->status === 'revision' ? 'Perbaikan dikirim' : 'Lamaran dikirim');
            $application->status = 'submitted';
            $application->submitted_at = now();
            $application->public_message = null;
            $application->save();
        });
    }

    public function schedule(User $actor, Application $record, array $input): void
    {
        $this->documents->transaction(function () use ($actor, $record, $input): void {
            $application = $actor->applications()->lockForUpdate()->findOrFail($record->id);
            $schedule = $application->schedule;
            abort_unless($application->status === 'scheduled' && $schedule, 409, 'Jadwal tidak aktif.');
            $this->checkRevision($application, $input['revision'] ?? null);
            $start = $schedule['date'].' '.$schedule['start'];
            if ($start <= now()->format('Y-m-d H:i')) {
                throw ValidationException::withMessages(['schedule' => 'Jadwal sudah dimulai. Hubungi Kaprodi untuk bantuan.']);
            }
            if ($input['action'] === 'confirm') {
                abort_if($application->confirmed_at || ($schedule['reschedule']['status'] ?? '') === 'pending', 409);
                $application->confirmed_at = now();
                $this->log($application, $actor, 'Kehadiran dikonfirmasi');
            } elseif ($input['action'] === 'material') {
                $previous = $application->documents()->where('kind', 'material')->first();
                $this->documents->write($actor, $application, 'material', $input['material'], $previous);
                $this->log($application, $actor, 'Materi microteaching diunggah');
            } else {
                $requested = $input['date'].' '.$input['start'];
                if (($schedule['reschedule']['status'] ?? '') === 'pending') {
                    throw ValidationException::withMessages(['schedule' => 'Usulan jadwal sebelumnya masih ditinjau.']);
                }
                if ($requested <= now()->format('Y-m-d H:i') || $requested === $start) {
                    throw ValidationException::withMessages(['schedule' => 'Pilih waktu mendatang yang berbeda dari jadwal saat ini.']);
                }
                $schedule['reschedule'] = Arr::only($input, ['date', 'start', 'reason']) + ['status' => 'pending'];
                $application->schedule = $schedule;
                $this->log($application, $actor, 'Perubahan jadwal diajukan');
            }
            $application->save();
        });
    }

    public function supplement(User $actor, Application $record, UploadedFile $file): void
    {
        $this->documents->transaction(function () use ($actor, $record, $file): void {
            $application = $actor->applications()->lockForUpdate()->findOrFail($record->id);
            abort_unless(in_array($application->status, self::SUPPLEMENT_STAGES, true)
                && ! $application->documents()->where('kind', 'jad')->exists(), 409);
            $this->documents->write($actor, $application, 'jad', $file, null);
            $this->log($application, $actor, 'SK JAD tambahan diunggah');
            $application->save();
        });
    }

    private function log(Application $application, User $user, string $title, bool $correction = false): void
    {
        $application->history = [...($application->history ?? []), [
            'at' => now()->toIso8601String(), 'actor' => $user->name, 'actor_id' => $user->id, 'role' => 'pelamar', 'title' => $title, 'note' => '', 'correction' => $correction,
        ]];
    }
}
