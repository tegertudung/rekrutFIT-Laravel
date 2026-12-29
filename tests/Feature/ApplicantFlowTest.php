<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Jobs\SendApplicationUpdate;
use App\Models\Application;
use App\Models\Document;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

final class ApplicantFlowTest extends TestCase
{
    use RefreshDatabase;

    private User $applicant;

    private Vacancy $vacancy;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        Storage::fake('local');
        $this->applicant = User::factory()->create(['role' => 'pelamar']);
        $this->vacancy = Vacancy::factory()->create(['minimum_education' => 'S2', 'program' => 'rpla']);
    }

    private function pdf(string $name = 'berkas.pdf'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF");
    }

    private function validDraft(): array
    {
        $files = ['photo' => UploadedFile::fake()->createWithContent('foto.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
        ))];
        foreach (['cv', 'transcript', 'diploma', 'ktp', 'letter', 'toefl'] as $kind) {
            $files[$kind] = $this->pdf($kind.'.pdf');
        }

        return ['name' => 'Sari Dewi', 'education' => 'S2', 'jad' => 'none', 'bank' => 'Bank contoh',
            'account_number' => '0012345', 'documents' => $files];
    }

    private function saveDraft(?array $data = null): Application
    {
        $this->actingAs($this->applicant)->post(route('applications.store', $this->vacancy), $data ?? $this->validDraft())
            ->assertSessionHasNoErrors()->assertRedirect();

        return $this->applicant->applications()->whereBelongsTo($this->vacancy)->sole();
    }

    public function test_applicant_can_save_review_and_send_then_only_edit_on_revision(): void
    {
        $this->actingAs($this->applicant)->get(route('applications.create', $this->vacancy))->assertOk();
        $draft = $this->saveDraft();
        $this->assertSame('draft', $draft->status);
        $this->assertSame(7, $draft->documents()->count());
        $this->get(route('applications.index'))->assertOk()->assertSee($draft->vacancy->title);
        $this->get(route('applications.show', $draft))->assertOk()->assertSee('Kirim lamaran');
        $submit = route('applications.submit', $draft);
        $this->post($submit)->assertSessionHasErrors('confirm');
        $this->post($submit, ['confirm' => '1', 'status' => 'passed'])->assertSessionHasNoErrors()->assertRedirect();
        $this->assertSame('submitted', $draft->refresh()->status);
        $this->assertNotNull($draft->submitted_at);
        $this->post($submit, ['confirm' => '1'])->assertStatus(409);
        $this->post(route('applications.store', $this->vacancy), ['name' => 'Changed'])->assertStatus(409);
        $draft->update(['status' => 'revision', 'public_message' => 'Perbarui CV.']);
        $this->get(route('applications.show', $draft))->assertOk()->assertSee('Perbarui CV.');
        $this->post($submit, ['confirm' => '1'])->assertSessionHasErrors('correction');
        $this->saveDraft(['name' => 'Sari Dewi']);
        $this->post($submit, ['confirm' => '1'])->assertSessionHasErrors('correction');
        $this->vacancy->update(['deadline' => today()->subDay()]);
        $updated = $this->saveDraft(['documents' => ['cv' => $this->pdf('baru.pdf')]]);
        $this->assertSame('baru.pdf', $updated->documents()->whereKind('cv')->sole()->original_name);
        $this->post($submit, ['confirm' => '1'])->assertSessionHasNoErrors()->assertRedirect();
        $this->assertSame('submitted', $draft->refresh()->status);
        $this->assertNull($draft->public_message);
    }

    public function test_saving_defaults_does_not_change_an_existing_snapshot_or_other_account(): void
    {
        $this->actingAs($this->applicant)->get(route('profile.edit'))->assertOk();
        $this->post(route('profile.update'), $this->validDraft() + ['role' => 'sdm', 'email' => 'other@example.org'])
            ->assertSessionHasNoErrors()->assertRedirect();
        $this->assertSame('pelamar', $this->applicant->refresh()->role);
        $this->assertNotSame('other@example.org', $this->applicant->email);
        $draft = $this->saveDraft(['major' => 'Informatika']);
        $this->assertSame(7, $draft->documents()->count());
        $this->assertSame('0012345', $draft->profile['account_number']);
        $this->assertStringNotContainsString('0012345', $draft->getRawOriginal('profile'));
        $this->post(route('profile.update'), ['name' => 'Nama baru', 'documents' => ['cv' => $this->pdf('changed.pdf')]])
            ->assertSessionHasNoErrors();
        $this->assertSame('Sari Dewi', $draft->refresh()->profile['name']);
        $this->assertSame('cv.pdf', $draft->documents()->whereKind('cv')->sole()->original_name);
        $this->actingAs(User::factory()->create())->get(route('profile.edit'))->assertOk()->assertDontSee('0012345');
    }

    public function test_incomplete_draft_rejects_submission_or_closed_and_underqualified_application(): void
    {
        $draft = $this->saveDraft(['name' => 'Tia', 'education' => 'S2', 'jad' => 'Lektor']);
        $this->post(route('applications.submit', $draft), ['confirm' => '1'])
            ->assertSessionHasErrors(['bank', 'account_number', 'documents.cv', 'documents.jad', 'jad_homebase', 'jad_program']);
        $this->assertSame('draft', $draft->refresh()->status);
        $this->vacancy->update(['minimum_education' => 'S3']);
        $this->saveDraft();
        $this->post(route('applications.submit', $draft), ['confirm' => '1'])->assertSessionHasErrors('education');
        $this->vacancy->update(['deadline' => today()->subDay()]);
        $this->post(route('applications.submit', $draft), ['confirm' => '1'])->assertSessionHasErrors('vacancy');
        $this->post(route('applications.store', $this->vacancy), ['name' => 'Tia'])->assertSessionHasErrors('vacancy');
    }

    public function test_rejects_non_pdf_mismatched_extensions_oversize_and_unrecognized_documents(): void
    {
        $this->actingAs($this->applicant)->post(route('applications.store', $this->vacancy), [
            'documents' => ['cv' => UploadedFile::fake()->createWithContent('cv.pdf', 'plain text'), 'letter' => $this->pdf('letter.html'),
                'photo' => $this->pdf('avatar.png'), 'toefl' => $this->pdf('big.pdf')->size(5121)],
            'account_number' => 'e12345', 'portfolio' => 'javascript:alert(1)',
        ])->assertSessionHasErrors(['documents.cv', 'documents.letter', 'documents.photo', 'documents.toefl', 'account_number', 'portfolio']);
        $this->post(route('applications.store', $this->vacancy), ['documents' => ['material' => $this->pdf()]])
            ->assertSessionHasErrors('documents');
        $this->assertDatabaseCount('documents', 0);
    }

    public function test_documents_are_private_encrypted_and_scoped_by_role_program_stage_and_kind(): void
    {
        $draft = $this->saveDraft();
        $cv = $draft->documents()->whereKind('cv')->sole();
        $identity = $draft->documents()->whereKind('ktp')->sole();
        $defaults = Document::query()->whereNull('application_id')->whereKind('cv')->sole();
        $download = route('documents.show', $cv);
        $this->assertStringNotContainsString('%PDF-', Storage::disk('local')->get($cv->path));
        $this->get($download)->assertOk()->assertDownload('cv.pdf')->assertHeader('X-Content-Type-Options', 'nosniff');
        $sdm = User::factory()->create(['role' => 'sdm']);
        $head = User::factory()->create(['role' => 'kaprodi', 'program' => 'rpla']);
        $foreignHead = User::factory()->create(['role' => 'kaprodi', 'program' => 'telekomunikasi']);
        $this->actingAs($sdm)->get($download)->assertForbidden();
        $this->get(route('documents.show', $defaults))->assertForbidden();
        $draft->update(['status' => 'submitted']);
        $this->get($download)->assertOk();
        $this->actingAs($head)->get($download)->assertForbidden();
        $draft->update(['status' => 'review']);
        $this->get($download)->assertOk();
        $this->get(route('documents.show', $identity))->assertForbidden();
        $this->actingAs($foreignHead)->get($download)->assertForbidden();
        $this->actingAs(User::factory()->create())->get($download)->assertForbidden();
        $this->get(route('applications.show', $draft))->assertForbidden();
        $this->post(route('applications.submit', $draft), ['confirm' => '1'])->assertForbidden();
    }

    public function test_protected_applicant_routes_disallow_guests_and_staff(): void
    {
        $this->get(route('applications.index'))->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create(['role' => 'sdm']))->get(route('applications.index'))->assertForbidden();
        $this->get(route('profile.edit'))->assertForbidden();
        $this->post(route('applications.store', $this->vacancy), ['name' => 'test'])->assertForbidden();
    }

    public function test_schedule_confirmation_material_and_only_public_updates_are_visible(): void
    {
        $draft = $this->saveDraft();
        $url = route('applications.schedule', $draft);
        $this->post($url, ['action' => 'confirm'])->assertStatus(409);
        $draft->update(['status' => 'scheduled', 'schedule' => [
            'date' => today()->addDay()->toDateString(), 'start' => '10:00', 'end' => '11:00', 'location' => 'Ruang 7'],
            'internal_notes' => 'Internal-Check', 'assessment' => ['note' => 'Secret-Review'], 'public_message' => 'Siapkan materi',
            'history' => [['note' => 'Private-History']]]);
        $this->get(route('applications.show', $draft))->assertOk()->assertSee('Ruang 7')->assertSee('Siapkan materi')
            ->assertDontSee('Internal-Check')->assertDontSee('Secret-Review')->assertDontSee('Private-History');
        $this->post($url, ['action' => 'confirm'])->assertSessionHasNoErrors()->assertRedirect();
        $this->assertNotNull($draft->refresh()->confirmed_at);
        $this->post($url, ['action' => 'material', 'material' => $this->pdf('materi.pdf')])->assertSessionHasNoErrors();
        $this->assertTrue($draft->documents()->whereKind('material')->exists());
        $this->post($url, ['action' => 'reschedule', 'date' => today()->addDay()->toDateString(), 'start' => '11:30', 'reason' => 'Bentrok dengan kelas.'])
            ->assertSessionHasNoErrors();
        $this->assertSame('pending', $draft->refresh()->schedule['reschedule']['status']);
        $this->actingAs(User::factory()->create())->post($url, ['action' => 'confirm'])->assertForbidden();
    }

    public function test_clearing_defaults_keeps_shared_files_and_only_removes_unused_copies(): void
    {
        $draft = $this->saveDraft();
        $snapshot = $draft->documents()->whereKind('cv')->sole();
        $this->post(route('profile.update'), ['documents' => ['cv' => $this->pdf('new.pdf')]])->assertSessionHasNoErrors();
        $replacement = $this->applicant->documents()->whereNull('application_id')->whereKind('cv')->sole();
        $this->delete(route('profile.clear'))->assertSessionHasErrors('confirm');
        $this->delete(route('profile.clear'), ['confirm' => 1])->assertSessionHasNoErrors();
        $this->assertNull($this->applicant->refresh()->profile);
        $this->assertDatabaseMissing('documents', ['id' => $replacement->id]);
        Storage::disk('local')->assertMissing($replacement->path);
        Storage::disk('local')->assertExists($snapshot->path);
        $this->get(route('documents.show', $snapshot))->assertDownload('cv.pdf');
    }

    public function test_updated_draft_requires_another_review_and_missing_file_blocks_submission(): void
    {
        $draft = $this->saveDraft();
        $stale = count($draft->history);
        $edited = $this->saveDraft(['name' => 'Tia', 'revision' => $stale]);
        $this->post(route('applications.store', $this->vacancy), ['revision' => $stale, 'name' => 'Outdated'])->assertSessionHasErrors('revision');
        $this->post(route('applications.submit', $draft), ['revision' => $stale, 'confirm' => 1])->assertSessionHasErrors('revision');
        $this->assertSame('Tia', $edited->refresh()->profile['name']);
        $file = $draft->documents()->whereKind('diploma')->sole();
        Storage::disk('local')->delete($file->path);
        $this->post(route('applications.submit', $draft), ['confirm' => 1])->assertSessionHasErrors('documents.diploma');
        $this->get(route('documents.show', $file))->assertNotFound();
        Queue::assertNothingPushed();
    }

    public function test_optional_jad_is_a_one_time_supplement_until_sdm_requests_changes(): void
    {
        $draft = $this->saveDraft();
        $url = route('applications.supplement', $draft);
        $this->post($url, ['jad_file' => $this->pdf('jad.pdf')])->assertStatus(409);
        $this->post(route('applications.submit', $draft), ['confirm' => 1])->assertSessionHasNoErrors();
        $this->post($url, ['jad_file' => $this->pdf('jad.pdf')])->assertSessionHasNoErrors()->assertRedirect();
        $this->post($url, ['jad_file' => $this->pdf('other.pdf')])->assertStatus(409);
        $this->assertSame('jad.pdf', $draft->documents()->whereKind('jad')->sole()->original_name);
        $this->actingAs(User::factory()->create())->post($url, ['jad_file' => $this->pdf('other.pdf')])->assertForbidden();
    }

    public function test_full_scheduled_selection_connects_three_roles_and_preserves_private_notes(): void
    {
        $application = $this->saveDraft();
        $sdm = User::factory()->create(['role' => 'sdm']);
        $head = User::factory()->create(['role' => 'kaprodi', 'program' => 'rpla']);
        $act = function (User $actor, string $action, array $fields) use ($application): void {
            $this->actingAs($actor)->post(route('staff.act', [$application, $action]), $fields + [
                'revision' => count($application->refresh()->history ?? []),
            ])->assertSessionHasNoErrors()->assertRedirect();
        };
        $this->post(route('applications.submit', $application), ['confirm' => 1])->assertSessionHasNoErrors();
        Queue::assertPushed(SendApplicationUpdate::class, fn (SendApplicationUpdate $job): bool => $job->applicationId === $application->id && $job->status === 'submitted'
        );
        $act($sdm, 'administration', ['decision' => 'review', 'verified' => ['diploma', 'transcript', 'cv', 'ktp', 'letter', 'toefl', 'photo', 'qualification']]);
        $act($head, 'qualify', ['confirmed' => 1]);
        $day = today()->addDay()->toDateString();
        $act($head, 'schedule', ['date' => $day, 'start' => '10:00', 'end' => '11:00', 'location' => 'Ruang A']);
        $scheduleUrl = route('applications.schedule', $application);
        $response = ['action' => 'reschedule', 'date' => $day, 'start' => '10:00', 'reason' => 'Berbenturan dengan kuliah.'];
        $this->actingAs($this->applicant)->post($scheduleUrl, $response)->assertSessionHasErrors('schedule');
        $response['start'] = '13:30';
        $this->post($scheduleUrl, $response)->assertSessionHasNoErrors();
        $this->post($scheduleUrl, $response)->assertSessionHasErrors('schedule');
        $stale = count($application->refresh()->history);
        $act($head, 'schedule', ['date' => $day, 'start' => '13:30', 'end' => '14:15', 'location' => 'Ruang B']);
        $this->assertSame('approved', $application->refresh()->schedule['reschedule']['status']);
        $this->actingAs($this->applicant)->get(route('applications.show', $application))->assertOk()->assertSee('Usulan jadwal disetujui');
        $this->post($scheduleUrl, ['action' => 'confirm', 'revision' => $stale])->assertSessionHasErrors('revision');
        $this->post($scheduleUrl, ['action' => 'confirm', 'revision' => count($application->history)])->assertSessionHasNoErrors();
        $this->post($scheduleUrl, ['action' => 'material', 'material' => $this->pdf('not-a-presentation.pptx')])->assertSessionHasErrors('material');
        $this->post($scheduleUrl, ['action' => 'material', 'material' => $this->pdf('materi.pdf')])->assertSessionHasNoErrors();
        $this->travel(2)->days();
        $this->post($scheduleUrl, ['action' => 'material', 'material' => $this->pdf('terlambat.pdf')])->assertSessionHasErrors('schedule');
        $act($head, 'complete', ['confirmed' => 1]);
        $act($head, 'sheet', ['scores' => array_fill(0, 11, 4)]);
        $act($head, 'publish', ['decision' => 'passed', 'confirmed' => 1, 'note' => 'Internal-Rubrik', 'message' => 'Selamat atas kelulusan Anda.']);
        $this->actingAs($this->applicant)->get(route('applications.show', $application))
            ->assertOk()->assertSee('Selamat atas kelulusan Anda.')->assertDontSee('Internal-Rubrik');
        $act($sdm, 'pks', ['date' => today()->addDay()->toDateString(), 'start' => '09:30', 'location' => 'Ruang Dekan']);
        $act($sdm, 'code', ['lecturer_code' => 'FIT-991']);
        $this->actingAs($this->applicant)->get(route('applications.show', $application))
            ->assertOk()->assertSee('Ruang Dekan')->assertSee('FIT-991')->assertDontSee('Internal-Rubrik');
        $this->assertSame('completed', $application->refresh()->status);
    }
}
