<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Application;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class StaffWorkflow
{
    public const array ROLES = [
        'administration' => 'sdm', 'qualify' => 'kaprodi', 'schedule' => 'kaprodi', 'decline' => 'kaprodi',
        'direct' => 'kaprodi', 'complete' => 'kaprodi', 'sheet' => 'kaprodi', 'publish' => 'kaprodi',
        'pks' => 'sdm', 'code' => 'sdm',
    ];

    private const array FROM = [
        'administration' => ['submitted'], 'qualify' => ['review'], 'schedule' => ['qualified', 'scheduled'],
        'decline' => ['scheduled'], 'direct' => ['qualified', 'scheduled'], 'complete' => ['scheduled'],
        'sheet' => ['assessment'], 'publish' => ['assessment'], 'pks' => ['passed'], 'code' => ['pks'],
    ];

    public function apply(User $actor, int $id, string $action, array $data): void
    {
        abort_unless((self::ROLES[$action] ?? false) === $actor->role, 403);

        try {
            DB::transaction(function () use ($actor, $id, $action, $data): void {
                $application = Application::visibleTo($actor)->with(['vacancy', 'documents'])->lockForUpdate()->findOrFail($id);
                $history = $application->history ?? [];
                if (! in_array($application->status, self::FROM[$action], true) ||
                    (int) $data['revision'] !== count($history)) {
                    $this->fail('Tahap lamaran telah berubah atau tindakan belum diizinkan. Buka kembali detail pelamar.');
                }

                $title = match ($action) {
                    'administration' => $this->review($application, $data),
                    'qualify' => $this->advance($application, 'qualified', 'Kaprodi menyetujui kualifikasi'),
                    'schedule' => $this->schedule($application, $data),
                    'decline' => $this->decline($application, $data),
                    'direct' => $this->direct($application),
                    'complete' => $this->complete($application),
                    'sheet' => $this->recordSheet($application, $actor, $data),
                    'publish' => $this->publish($application, $data),
                    'pks' => $this->signing($application, $data),
                    'code' => $this->assignCode($application, $data),
                };

                $history[] = [
                    'at' => now()->toIso8601String(), 'actor' => $actor->name, 'actor_id' => $actor->getKey(),
                    'role' => $actor->role, 'title' => $title, 'note' => $data['note'] ?? null,
                    'verified' => $data['verified'] ?? [], 'message' => $action === 'sheet' ? null : ($data['message'] ?? null),
                ];

                $application->history = $history;
                if (isset($data['note'])) {
                    $application->internal_notes = $data['note'];
                }
                if ($action !== 'sheet') {
                    $application->public_message = $data['message'] ?? null;
                }
                $application->save();
            }, 3);
        } catch (UniqueConstraintViolationException $exception) {
            if ($action !== 'code') {
                throw $exception;
            }
            $this->fail('Kode dosen sudah terpakai.', 'lecturer_code');
        }
    }

    private function review(Application $application, array $data): string
    {
        if ($data['decision'] === 'review') {
            $documents = ApplicantDocuments::REQUIRED;
            if (($application->profile['jad'] ?? 'none') !== 'none') {
                $documents[] = 'jad';
            }
            if (array_diff([...$documents, 'qualification'], $data['verified']) ||
                array_diff($documents, $application->documents->pluck('kind')->all())) {
                $this->fail('Periksa semua berkas dan kualifikasi sebelum menyetujui lamaran.', 'verified');
            }

            $allowed = $application->vacancy->minimum_education === 'S3' ? ['S3'] : ['S2', 'S3'];
            if (! in_array($application->profile['education'] ?? null, $allowed, true)) {
                $this->fail('Pendidikan terakhir belum memenuhi persyaratan lowongan.', 'verified');
            }
        }

        return $this->advance($application, $data['decision'], match ($data['decision']) {
            'review' => 'SDM menyetujui administrasi',
            'revision' => 'SDM meminta perbaikan',
            'rejected' => 'Tidak lolos administrasi',
        });
    }

    private function schedule(Application $application, array $data): string
    {
        $this->checkFuture($data);
        $appointment = Arr::only($data, ['date', 'start', 'end', 'location']);
        $previous = $application->schedule;
        if ($previous && Arr::only($previous, array_keys($appointment)) == $appointment) {
            $this->fail('Jadwal ini sudah dikirimkan. Pilih waktu atau lokasi baru.');
        }

        $request = $previous['reschedule'] ?? null;
        if (($request['status'] ?? null) === 'pending') {
            $request['status'] = $request['date'] === $data['date'] && $request['start'] === $data['start']
                ? 'approved' : 'alternative';
            $request['reply'] = $data['message'] ?? 'Kaprodi memperbarui jadwal.';
            $appointment['reschedule'] = $request;
        }

        $application->schedule = $appointment;
        $application->confirmed_at = null;

        return $this->advance($application, 'scheduled', 'Undangan microteaching '.$data['date'].' pukul '.$data['start'].' WIB');
    }

    private function decline(Application $application, array $data): string
    {
        $appointment = $application->schedule;
        if (($appointment['reschedule']['status'] ?? null) !== 'pending') {
            $this->fail('Tidak ada usulan perubahan jadwal yang perlu ditanggapi.');
        }
        $appointment['reschedule']['status'] = 'declined';
        $appointment['reschedule']['reply'] = $data['message'];
        $application->schedule = $appointment;

        return 'Kaprodi mempertahankan jadwal';
    }

    private function direct(Application $application): string
    {
        $application->schedule = null;
        $application->confirmed_at = null;

        return $this->advance($application, 'assessment', 'Penilaian langsung dimulai tanpa sesi microteaching');
    }

    private function complete(Application $application): string
    {
        $schedule = $application->schedule;
        if (! $schedule || Carbon::parse($schedule['date'].' '.$schedule['end'], 'Asia/Jakarta')->isFuture()) {
            $this->fail('Tunggu hingga sesi microteaching berakhir.');
        }
        if (($schedule['reschedule']['status'] ?? null) === 'pending' || ! $application->confirmed_at ||
            ! $application->documents->contains('kind', 'material')) {
            $this->fail('Selesaikan perubahan jadwal, konfirmasi kehadiran dan unggahan materi terlebih dahulu.');
        }

        return $this->advance($application, 'assessment', 'Pelaksanaan microteaching dicatat');
    }

    private function recordSheet(Application $application, User $actor, array $data): string
    {
        $sheets = $application->assessment['sheets'] ?? [];
        if (count($sheets) >= 2) {
            $this->fail('Kedua lembar penilaian sudah disimpan.');
        }
        $assessor = $sheets === [] ? $actor->name : $data['assessor'] ?? '';
        if ($sheets && ($assessor === '' || mb_strtolower($assessor) === mb_strtolower($sheets[0]['assessor']))) {
            $this->fail('Masukkan nama penilai kedua yang berbeda.', 'assessor');
        }
        $sheets[] = [
            'assessor' => $assessor, 'scores' => array_map('intval', $data['scores']), 'at' => now()->toIso8601String(),
        ];
        $application->assessment = ['sheets' => $sheets, 'average' => StaffRubric::average($sheets)];

        return 'Lembar penilaian '.count($sheets).' disimpan';
    }

    private function publish(Application $application, array $data): string
    {
        $report = $application->assessment;
        if (empty($report['sheets'])) {
            $this->fail('Simpan setidaknya satu lembar penilaian terlebih dahulu.');
        }
        if ($data['decision'] === 'passed' && StaffRubric::average($report['sheets']) < 3) {
            $this->fail('Nilai rata-rata minimal 3,00 diperlukan untuk meloloskan pelamar.', 'decision');
        }
        $application->assessment = [...$report, 'published_at' => now()->toIso8601String(), 'decision' => $data['decision']];

        return $this->advance($application, $data['decision'], $data['decision'] === 'passed'
            ? 'Kaprodi menyampaikan hasil lolos ke SDM' : 'Kaprodi menyampaikan hasil tidak lolos ke SDM');
    }

    private function signing(Application $application, array $data): string
    {
        $this->checkFuture($data);
        $application->pks = Arr::only($data, ['date', 'start', 'location']);

        return $this->advance($application, 'pks', 'SDM menyampaikan jadwal penandatanganan PKS');
    }

    private function assignCode(Application $application, array $data): string
    {
        $application->lecturer_code = $data['lecturer_code'];

        return $this->advance($application, 'completed', 'SDM menyampaikan kode dosen');
    }

    private function checkFuture(array $data): void
    {
        if (! Carbon::parse($data['date'].' '.$data['start'], 'Asia/Jakarta')->isFuture()) {
            $this->fail('Pilih tanggal dan waktu mendatang dalam WIB.', 'date');
        }
    }

    private function advance(Application $application, string $status, string $title): string
    {
        $application->status = $status;

        return $title;
    }

    private function fail(string $message, string $key = 'stage'): never
    {
        throw ValidationException::withMessages([$key => $message]);
    }
}
