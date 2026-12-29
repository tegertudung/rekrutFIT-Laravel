<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Document;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

final class StaffWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $sdm;

    private User $head;

    private Application $application;

    protected function setUp(): void
    {
        parent::setUp();

        Queue::fake();
        $this->sdm = User::factory()->create(['role' => 'sdm']);
        $this->head = User::factory()->create(['role' => 'kaprodi', 'program' => 'rpla']);
        $this->application = Application::factory()->create([
            'vacancy_id' => Vacancy::factory()->create(['program' => 'rpla']),
            'profile' => ['education' => 'S3', 'name' => 'Pelamar FIT', 'bank' => 'BANK-PRIVAT', 'account_number' => '44123456'],
        ]);
    }

    private function act(User $actor, string $action, array $input = []): TestResponse
    {
        $input['revision'] ??= count($this->application->refresh()->history ?? []);

        return $this->actingAs($actor)->post(route('staff.act', [$this->application, $action]), $input);
    }

    private function approve(): void
    {
        $checks = ['diploma', 'transcript', 'cv', 'ktp', 'letter', 'toefl', 'photo'];
        foreach ($checks as $kind) {
            Document::factory()->create([
                'user_id' => $this->application->user_id,
                'application_id' => $this->application->id, 'kind' => $kind,
            ]);
        }

        $this->act($this->sdm, 'administration', [
            'decision' => 'review', 'verified' => [...$checks, 'qualification'],
        ])->assertSessionHasNoErrors()->assertRedirect();

        $this->assertSame('review', $this->application->refresh()->status);
    }

    private function qualify(): void
    {
        $this->approve();
        $this->act($this->head, 'qualify', ['confirmed' => 1])->assertSessionHasNoErrors()->assertRedirect();
        $this->assertSame('qualified', $this->application->refresh()->status);
    }

    public function test_only_staff_in_scope_can_access_submitted_applications_and_never_drafts(): void
    {
        $url = route('staff.show', $this->application);
        $this->get($url)->assertRedirect(route('login'));
        $this->actingAs($this->application->user)->get(route('staff.index'))->assertForbidden();
        $this->get($url)->assertForbidden();
        $other = User::factory()->create(['role' => 'kaprodi', 'program' => 'telekomunikasi']);
        $this->actingAs($other)->get(route('staff.index'))->assertOk()->assertDontSee($this->application->user->email);
        $this->get($url)->assertNotFound();
        $this->act($other, 'qualify', ['confirmed' => 1])->assertNotFound();
        $this->actingAs($this->sdm)->get(route('staff.index'))->assertOk()->assertSee($this->application->user->email);
        $this->get($url)->assertOk()->assertSee('BANK-PRIVAT');
        $this->actingAs($this->head)->get($url)->assertOk()->assertDontSee('BANK-PRIVAT')->assertDontSee('44123456');
        $draft = Application::factory()->create(['status' => 'draft', 'submitted_at' => null]);
        $this->actingAs($this->sdm)->get(route('staff.show', $draft))->assertNotFound();
    }

    public function test_staff_cannot_skip_review_or_change_another_roles_stage(): void
    {
        $this->act($this->head, 'administration', ['decision' => 'review'])->assertForbidden();
        $this->act($this->sdm, 'qualify', ['confirmed' => 1])->assertForbidden();
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasErrors('stage');
        $this->act($this->sdm, 'code', ['lecturer_code' => 'DF-0001'])->assertSessionHasErrors('stage');
        $this->act($this->sdm, 'administration', ['decision' => 'review'])->assertSessionHasErrors('verified');
        $this->act($this->sdm, 'administration', [
            'decision' => 'review', 'verified' => ['diploma', 'transcript', 'cv', 'ktp', 'letter', 'toefl', 'photo', 'qualification'],
        ])->assertSessionHasErrors('verified');
        $this->assertSame('submitted', $this->application->refresh()->status);
    }

    public function test_corrections_require_clear_applicant_feedback_and_prevent_processing(): void
    {
        $this->act($this->sdm, 'administration', ['decision' => 'revision'])->assertSessionHasErrors('message');
        $this->act($this->sdm, 'administration', ['decision' => 'revision', 'message' => 'Unggah ulang CV.'])->assertSessionHasNoErrors();
        $this->assertSame('revision', $this->application->refresh()->status);
        $this->assertSame('Unggah ulang CV.', $this->application->public_message);
        $this->act($this->head, 'qualify', ['confirmed' => 1])->assertSessionHasErrors('stage');
    }

    public function test_rejecting_administration_stops_the_process(): void
    {
        $this->act($this->sdm, 'administration', ['decision' => 'rejected', 'message' => 'Ijazah belum sesuai.'])->assertSessionHasNoErrors();
        $this->assertSame('rejected', $this->application->refresh()->status);
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasErrors('stage');
    }

    public function test_scheduled_review_requires_confirmation_material_and_elapsed_session(): void
    {
        $this->qualify();
        $schedule = ['date' => now('Asia/Jakarta')->addDay()->toDateString(), 'start' => '09:00', 'end' => '10:00', 'location' => 'Gedung FIT'];
        $this->act($this->head, 'schedule', [...$schedule, 'end' => '08:00'])->assertSessionHasErrors('end');
        $this->act($this->head, 'schedule', $schedule)->assertSessionHasNoErrors();
        $this->get(route('staff.show', $this->application))->assertOk()->assertSee('Gedung FIT');
        $this->act($this->head, 'complete', ['confirmed' => 1])->assertSessionHasErrors('stage');
        $this->travel(2)->days();
        $this->act($this->head, 'complete', ['confirmed' => 1])->assertSessionHasErrors('stage');
        $this->application->refresh()->update(['confirmed_at' => now()]);
        $this->act($this->head, 'complete', ['confirmed' => 1])->assertSessionHasErrors('stage');
        Document::factory()->create([
            'application_id' => $this->application->id, 'user_id' => $this->application->user_id, 'kind' => 'material',
        ]);
        $this->act($this->head, 'complete', ['confirmed' => 1])->assertSessionHasNoErrors();
        $this->assertSame('assessment', $this->application->refresh()->status);
    }

    public function test_switch_to_direct_assessment_cancels_the_previous_invitation(): void
    {
        $this->qualify();
        $this->act($this->head, 'schedule', [
            'date' => now('Asia/Jakarta')->addDays(2)->toDateString(), 'start' => '09:00', 'end' => '10:00', 'location' => 'Kampus FIT',
        ])->assertSessionHasNoErrors();
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasNoErrors();
        $this->assertNull($this->application->refresh()->schedule);
        $this->assertNull($this->application->confirmed_at);
    }

    public function test_publication_requires_complete_valid_scores_and_passing_threshold(): void
    {
        $this->qualify();
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasNoErrors();
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 10, 4)])->assertSessionHasErrors('scores');
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 11, 6)])->assertSessionHasErrors('scores.0');
        $this->act($this->head, 'publish', ['decision' => 'passed', 'confirmed' => 1])->assertSessionHasErrors('stage');
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 11, 2)])->assertSessionHasNoErrors();
        $this->act($this->head, 'publish', ['decision' => 'passed', 'confirmed' => 1])->assertSessionHasErrors('decision');
        $this->act($this->head, 'publish', ['decision' => 'rejected', 'note' => 'Hasil belum mencukupi.', 'confirmed' => 1])->assertSessionHasNoErrors();
        $this->assertSame('rejected', $this->application->refresh()->status);
        $this->assertNotSame('Hasil belum mencukupi.', $this->application->public_message);
    }

    public function test_direct_assessment_report_and_sdm_follow_up_preserve_role_boundaries(): void
    {
        $this->qualify();
        $detail = route('staff.show', $this->application);
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasNoErrors();
        $this->get($detail)->assertOk()->assertSee('Penguasaan materi');
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 11, 4)])->assertSessionHasNoErrors();
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 11, 2), 'assessor' => 'Penilai Kedua'])->assertSessionHasNoErrors();
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 11, 5), 'assessor' => 'Penilai Ketiga'])->assertSessionHasErrors('stage');
        $this->actingAs($this->sdm)->get($detail)->assertOk()->assertDontSee('Penilai Kedua');
        $this->act($this->head, 'publish', [
            'decision' => 'passed', 'note' => 'RAHASIA-RUBRIK', 'message' => 'Silakan menunggu jadwal PKS.', 'confirmed' => 1,
        ])->assertSessionHasNoErrors();
        $this->assertSame('passed', $this->application->refresh()->status);
        $this->assertSame('Silakan menunggu jadwal PKS.', $this->application->public_message);
        $this->actingAs($this->sdm)->get($detail)->assertOk()->assertSee('3,00')->assertSee('RAHASIA-RUBRIK');
        $this->act($this->sdm, 'pks', [
            'date' => now('Asia/Jakarta')->addDays(2)->toDateString(), 'start' => '14:00', 'location' => 'Ruang SDM',
        ])->assertSessionHasNoErrors();
        $this->assertSame('pks', $this->application->refresh()->status);
        $this->act($this->sdm, 'code', ['lecturer_code' => '!!'])->assertSessionHasErrors('lecturer_code');
        $this->act($this->sdm, 'code', ['lecturer_code' => 'fit-123'])->assertSessionHasNoErrors();
        $this->assertSame('completed', $this->application->refresh()->status);
        $this->assertSame('FIT-123', $this->application->lecturer_code);
        $this->assertCount(8, $this->application->history);
        $this->act($this->sdm, 'code', ['lecturer_code' => 'FIT-999'])->assertSessionHasErrors('stage');
    }

    public function test_requesting_a_new_time_uses_the_applicant_contract_and_resets_attendance(): void
    {
        $this->qualify();
        $day = today()->addDays(3)->toDateString();
        $this->act($this->head, 'schedule', [
            'date' => $day, 'start' => '08:00', 'end' => '09:00', 'location' => 'Ruang Anggrek',
        ])->assertSessionHasNoErrors();
        $url = route('applications.schedule', $this->application);
        $this->actingAs($this->application->user)->post($url, ['action' => 'confirm'])->assertSessionHasNoErrors();
        $proposal = ['action' => 'reschedule', 'date' => $day, 'start' => '13:00', 'reason' => 'Mohon pindahkan ke siang hari.'];
        $this->post($url, $proposal)->assertSessionHasNoErrors();
        $this->actingAs($this->head)->get(route('staff.show', $this->application))->assertOk()->assertSee($proposal['reason']);
        $this->act($this->head, 'decline', ['message' => 'Ruangan tidak tersedia.'])->assertSessionHasNoErrors();
        $this->assertSame('declined', $this->application->refresh()->schedule['reschedule']['status']);
        $this->assertNotNull($this->application->confirmed_at);
        $this->actingAs($this->application->user)->post($url, [...$proposal, 'start' => '14:00'])->assertSessionHasNoErrors();
        $this->act($this->head, 'schedule', [
            'date' => $day, 'start' => '14:00', 'end' => '15:00', 'location' => 'Ruang Kamboja',
        ])->assertSessionHasNoErrors();
        $this->assertSame('approved', $this->application->refresh()->schedule['reschedule']['status']);
        $this->assertNull($this->application->confirmed_at);
        $this->actingAs($this->application->user)->get(route('applications.show', $this->application))
            ->assertOk()->assertSee('Usulan jadwal disetujui')->assertSee('Ruang Kamboja');
    }

    public function test_missing_form_revision_cannot_bypass_the_stale_form_check(): void
    {
        $this->actingAs($this->sdm)->post(route('staff.act', [$this->application, 'administration']), [
            'decision' => 'rejected', 'message' => 'Ijazah belum sesuai.',
        ])->assertSessionHasErrors('revision');
        $this->assertSame('submitted', $this->application->refresh()->status);
    }

    public function test_second_assessor_must_be_distinct_and_form_replays_cannot_add_a_sheet(): void
    {
        $this->qualify();
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasNoErrors();
        $revision = count($this->application->refresh()->history);
        $sheet = ['scores' => array_fill(0, 11, 4), 'revision' => $revision];
        $this->act($this->head, 'sheet', $sheet)->assertSessionHasNoErrors();
        $this->act($this->head, 'sheet', [...$sheet, 'assessor' => 'Penilai Lain'])->assertSessionHasErrors('stage');
        $this->act($this->head, 'sheet', [
            ...$sheet, 'revision' => $revision + 1, 'assessor' => strtolower($this->head->name),
        ])->assertSessionHasErrors('assessor');
        $this->assertCount(1, $this->application->refresh()->assessment['sheets']);
    }

    public function test_report_is_private_and_filters_include_only_results_ready_for_sdm(): void
    {
        $this->qualify();
        $this->act($this->head, 'direct', ['confirmed' => 1])->assertSessionHasNoErrors();
        $this->act($this->head, 'sheet', ['scores' => array_fill(0, 11, 4)])->assertSessionHasNoErrors();
        $queue = route('staff.index', ['status' => 'results', 'q' => $this->application->user->email]);
        $this->actingAs($this->sdm)->get($queue)->assertOk()->assertDontSee(route('staff.show', $this->application));
        $this->act($this->head, 'publish', [
            'confirmed' => 1, 'decision' => 'passed', 'message' => 'Silakan tunggu jadwal.', 'note' => 'RAHASIA-RUBRIK',
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->sdm)->get($queue)->assertOk()->assertSee(route('staff.show', $this->application));
        $this->actingAs($this->application->user)->get(route('applications.show', $this->application))->assertOk()
            ->assertSee('Silakan tunggu jadwal.')->assertDontSee('RAHASIA-RUBRIK')->assertDontSee('Penguasaan materi');
    }

    public function test_duplicate_lecturer_code_is_rejected(): void
    {
        Application::factory()->create(['status' => 'completed', 'lecturer_code' => 'FIT-123']);
        $this->application->update(['status' => 'pks']);
        $this->act($this->sdm, 'code', ['lecturer_code' => 'fit-123'])->assertSessionHasErrors('lecturer_code');
        $this->assertNull($this->application->refresh()->lecturer_code);
    }
}
