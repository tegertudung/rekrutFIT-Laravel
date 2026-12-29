<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Jobs\SendApplicationUpdate;
use App\Models\Application;
use App\Models\User;
use App\Models\Vacancy;
use App\Services\ApplicantDocuments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

final class StaffJourneyTest extends TestCase
{
    use RefreshDatabase;

    private const string PASSWORD = 'TestSession2027!';

    private function switchAccount(User $user): void
    {
        $this->post(route('logout'))->assertRedirect(route('login'));
        $this->assertGuest();
        $this->post(route('login.store'), [
            'email' => $user->username ?? $user->email, 'password' => self::PASSWORD,
        ])->assertSessionHasNoErrors()->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);
        $this->get(route('dashboard'))->assertRedirect(route($user->isStaff() ? 'staff.index' : 'home'));
    }

    private function updateSelection(Application $record, string $action, array $fields, string $expected): void
    {
        $revision = count($record->refresh()->history);
        $this->post(route('staff.act', [$record, $action]), $fields + ['revision' => $revision])
            ->assertSessionHasNoErrors()->assertRedirect(route('staff.show', $record));
        $this->assertSame($expected, $record->refresh()->status);
        $this->get(route('staff.show', $record))->assertOk()->assertSee($record->status_label);
    }

    public function test_registration_upload_review_decision_and_code_across_signed_in_sessions(): void
    {
        Queue::fake();
        Storage::fake('local');
        $hr = User::factory()->create(['role' => 'sdm', 'username' => 'tim@sdm', 'password' => self::PASSWORD]);
        $head = User::factory()->create(['role' => 'kaprodi', 'program' => 'rpla', 'username' => 'ketua@rpla', 'password' => self::PASSWORD]);
        $opening = Vacancy::factory()->create(['program' => 'rpla', 'minimum_education' => 'S2']);
        $this->post(route('register.store'), [
            'name' => 'Mira Putri', 'email' => 'mira@example.test',
            'password' => self::PASSWORD, 'password_confirmation' => self::PASSWORD,
        ])->assertSessionHasNoErrors()->assertRedirect(route('dashboard'));
        $owner = User::where('email', 'mira@example.test')->sole();
        $this->assertAuthenticatedAs($owner);
        $files = [];
        foreach (ApplicantDocuments::REQUIRED as $kind) {
            $files[$kind] = $kind === 'photo'
                ? UploadedFile::fake()->createWithContent('foto.png', base64_decode(
                    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
                ))
                : UploadedFile::fake()->createWithContent($kind.'.pdf', "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF");
        }
        $this->post(route('applications.store', $opening), [
            'name' => $owner->name, 'education' => 'S2', 'bank' => 'Bank FIT', 'account_number' => '01020203',
            'jad' => 'none', 'documents' => $files,
        ])->assertSessionHasNoErrors()->assertRedirect();
        $record = $owner->applications()->sole();
        $this->post(route('applications.submit', $record), ['confirm' => '1'])->assertSessionHasNoErrors()->assertRedirect();
        $this->get(route('staff.show', $record))->assertForbidden();

        $this->switchAccount($hr);
        $this->get(route('staff.index'))->assertOk()->assertSee($owner->email);
        $this->get(route('documents.show', $record->documents()->where('kind', 'ktp')->sole()))->assertDownload('ktp.pdf');
        $this->updateSelection($record, 'administration', [
            'decision' => 'review', 'verified' => [...ApplicantDocuments::REQUIRED, 'qualification'],
        ], 'review');

        $this->switchAccount($head);
        $this->get(route('staff.show', $record))->assertOk()->assertDontSee('01020203')->assertDontSee('ktp.pdf');
        $this->get(route('documents.show', $record->documents()->where('kind', 'ktp')->sole()))->assertForbidden();
        $this->get(route('documents.show', $record->documents()->where('kind', 'cv')->sole()))->assertDownload('cv.pdf');
        $this->updateSelection($record, 'qualify', ['confirmed' => '1'], 'qualified');
        $this->updateSelection($record, 'direct', ['confirmed' => '1'], 'assessment');
        $this->updateSelection($record, 'sheet', ['scores' => array_fill(0, 11, '4')], 'assessment');
        $this->updateSelection($record, 'publish', [
            'confirmed' => '1', 'decision' => 'passed', 'note' => 'CATATAN-PRIVAT', 'message' => 'Selamat, Anda lolos seleksi.',
        ], 'passed');

        $this->switchAccount($hr);
        $this->get(route('staff.show', $record))->assertOk()->assertSee('CATATAN-PRIVAT');
        $this->updateSelection($record, 'pks', [
            'date' => today()->addDays(3)->toDateString(), 'start' => '09:30', 'location' => 'Sekretariat Fakultas',
        ], 'pks');
        $this->updateSelection($record, 'code', ['lecturer_code' => 'FIT-246'], 'completed');

        $this->switchAccount($owner);
        $this->get(route('staff.show', $record))->assertForbidden();
        $this->get(route('applications.show', $record))->assertOk()
            ->assertSee('Sekretariat Fakultas')->assertSee('FIT-246')
            ->assertDontSee('CATATAN-PRIVAT')->assertDontSee('Penguasaan materi');
        Queue::assertPushed(SendApplicationUpdate::class, fn (SendApplicationUpdate $job) => $job->applicationId === $record->id && $job->status === 'completed'
        );
    }
}
