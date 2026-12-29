<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Application;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class VacancyTest extends TestCase
{
    use RefreshDatabase;

    private function headOfProgram(string $program = 'rpla'): User
    {
        return User::factory()->create(['role' => 'kaprodi', 'program' => $program]);
    }

    private function attributes(): array
    {
        return [
            'title' => 'Algoritma dan Struktur Data',
            'description' => 'Mendampingi praktikum dan mengajar pengolahan data.',
            'minimum_education' => 'S2', 'quota' => 2, 'semester' => 3,
            'deadline' => today()->addWeek()->toDateString(),
            'skills' => 'Python, Struktur Data',
            'location' => 'Kampus FIT · Bandung',
            'schedule' => [
                ['day' => 'Selasa', 'start' => '09:00', 'end' => '10:40', 'available' => '1'],
                ['day' => 'Rabu', 'start' => '', 'end' => '', 'available' => '0'],
            ],
        ];
    }

    public function test_guest_can_read_public_vacancies_only(): void
    {
        $open = Vacancy::factory()->create(['title' => 'Pemrograman Web Terapan']);
        $closed = Vacancy::factory()->create(['title' => 'Matematika Diskret', 'closed_at' => now()]);
        $hidden = Vacancy::factory()->create(['title' => 'Sistem Kendali', 'published_at' => null]);
        $future = Vacancy::factory()->create(['title' => 'Praktikum Multimedia', 'published_at' => now()->addDay()]);

        $this->get(route('home'))->assertOk()->assertSeeText($open->title)->assertDontSeeText($closed->title);
        $this->get(route('faq'))->assertOk();
        $this->get(route('vacancies.index'))->assertOk()->assertSeeText($open->title)
            ->assertDontSeeText($hidden->title)->assertDontSeeText($future->title)->assertDontSeeText($closed->title);
        $this->get(route('vacancies.index', ['status' => 'closed']))->assertSeeText($closed->title)->assertDontSeeText($open->title);
        $this->get(route('vacancies.show', $open))->assertOk()->assertSee(route('applications.create', $open));
        $this->get(route('vacancies.show', $closed))->assertOk()->assertDontSee(route('applications.create', $closed));
        $this->get(route('vacancies.show', $hidden))->assertNotFound();
        $this->get(route('vacancies.show', $future))->assertNotFound();
        $this->get(route('vacancies.manage'))->assertRedirect(route('login'));
    }

    public function test_catalogue_matches_skills_program_and_available_days_only(): void
    {
        $vacancy = Vacancy::factory()->create([...$this->attributes(), 'skills' => ['Python', 'Struktur Data'],
            'schedule' => [
                ['day' => 'Selasa', 'start' => '09:00', 'end' => '10:40', 'available' => true],
                ['day' => 'Rabu', 'start' => '', 'end' => '', 'available' => false],
            ],
        ]);
        $this->get(route('vacancies.index', ['q' => 'PYTHON', 'day' => 'Selasa', 'education' => 'S2']))
            ->assertOk()->assertSeeText($vacancy->title);
        $this->get(route('vacancies.index', ['q' => 'rpla']))->assertSeeText($vacancy->title);
        $this->get(route('vacancies.index', ['day' => 'Rabu']))->assertDontSeeText($vacancy->title);
        $this->get(route('vacancies.index', ['education' => 'S3']))->assertDontSeeText($vacancy->title);
        $this->get(route('vacancies.index', ['program' => 'telekomunikasi']))->assertDontSeeText($vacancy->title);
        $this->getJson(route('vacancies.index', ['sort' => 'unknown']))->assertUnprocessable();
    }

    public function test_head_creates_edits_publishes_then_closes_own_vacancy(): void
    {
        $this->actingAs($this->headOfProgram());
        $this->get(route('vacancies.create'))->assertOk();
        $this->post(route('vacancies.store'), $this->attributes())->assertSessionHasNoErrors()->assertRedirect();
        $draft = Vacancy::sole();
        $this->assertNull($draft->published_at);
        $this->assertSame('rpla', $draft->program);
        $this->assertSame(['Python', 'Struktur Data'], $draft->skills);
        $this->assertTrue($draft->schedule[0]['available']);
        $this->assertFalse($draft->schedule[1]['available']);
        $this->get(route('vacancies.edit', $draft))->assertOk()->assertSeeText($draft->title);
        $this->put(route('vacancies.update', $draft), [...$this->attributes(), 'quota' => '3'])
            ->assertSessionHasNoErrors()->assertRedirect();
        $this->assertEquals(3, $draft->refresh()->quota);
        $this->post(route('vacancies.publish', $draft))->assertRedirect(route('vacancies.show', $draft));
        $this->assertTrue($draft->refresh()->isOpen());
        $this->put(route('vacancies.update', $draft), $this->attributes())->assertSessionHasErrors();
        $this->post(route('vacancies.close', $draft))->assertRedirect();
        $this->assertFalse($draft->refresh()->isOpen());
        $this->post(route('vacancies.publish', $draft))->assertSessionHasErrors();
        $this->assertFalse($draft->refresh()->isOpen());
    }

    public function test_head_can_publish_directly_but_not_publish_stale_drafts(): void
    {
        $this->actingAs($this->headOfProgram())
            ->post(route('vacancies.store'), [...$this->attributes(), 'action' => 'publish'])
            ->assertSessionHasNoErrors()->assertRedirect();
        $this->assertTrue(Vacancy::sole()->isOpen());
        $old = Vacancy::factory()->create(['deadline' => today()->subDay(), 'published_at' => null]);
        $this->post(route('vacancies.publish', $old))->assertSessionHasErrors('deadline');
        $this->assertNull($old->refresh()->published_at);
    }

    public function test_program_ownership_and_read_only_permissions_are_enforced(): void
    {
        $draft = Vacancy::factory()->create(['title' => 'Topik Khusus Algoritma', 'published_at' => null]);
        $open = Vacancy::factory()->create();
        $other = $this->headOfProgram('telekomunikasi');
        $sdm = User::factory()->create(['role' => 'sdm']);
        $applicant = User::factory()->create(['role' => 'pelamar']);
        foreach ([$other, $sdm, $applicant] as $user) {
            $this->actingAs($user)->get(route('vacancies.edit', $draft))->assertForbidden();
            $this->put(route('vacancies.update', $draft), $this->attributes())->assertForbidden();
            $this->post(route('vacancies.publish', $draft))->assertForbidden();
            $this->post(route('vacancies.close', $open))->assertForbidden();
        }
        foreach ([$sdm, $applicant] as $user) {
            $this->actingAs($user)->get(route('vacancies.create'))->assertForbidden();
            $this->post(route('vacancies.store'), $this->attributes())->assertForbidden();
        }
        $this->actingAs($applicant)->get(route('vacancies.manage'))->assertForbidden();
        $this->actingAs($sdm)->get(route('vacancies.manage'))->assertOk()->assertSeeText($open->title);
        $this->actingAs($other)->get(route('vacancies.manage'))->assertOk()->assertDontSeeText($draft->title);
        $this->assertNull($draft->refresh()->published_at);
        $this->assertTrue($open->refresh()->isOpen());
    }

    public function test_invalid_fields_schedule_and_server_owned_input_are_rejected(): void
    {
        $this->actingAs($this->headOfProgram())
            ->post(route('vacancies.store'), [
                ...$this->attributes(), 'quota' => 21, 'deadline' => '2020-03-32', 'minimum_education' => 'S1',
                'program' => 'sia', 'published_at' => now()->toDateTimeString(), 'skills' => ['Java', 'java'],
                'salary_min' => 200000, 'salary_max' => 100000,
                'schedule' => [
                    ['day' => 'Rabu', 'start' => '14:00', 'end' => '10:00', 'available' => '1'],
                    ['day' => 'Rabu', 'available' => '1'],
                ],
            ])->assertSessionHasErrors(['quota', 'deadline', 'minimum_education', 'program', 'published_at',
                'skills.1', 'salary_max', 'schedule.0.end', 'schedule.1.day']);
        $this->assertDatabaseCount('vacancies', 0);
    }

    public function test_applicant_only_sees_their_own_application_link(): void
    {
        $app = Application::factory()->create();
        $this->actingAs($app->user)->get(route('vacancies.show', $app->vacancy))
            ->assertOk()->assertSee(route('applications.show', $app));
        $this->actingAs(User::factory()->create(['role' => 'pelamar']))->get(route('vacancies.show', $app->vacancy))
            ->assertDontSee(route('applications.show', $app))->assertSee(route('applications.create', $app->vacancy));
    }

    public function test_catalogue_links_for_all_seeded_courses_and_programmes_work(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 29)->startOfDay());
        $this->seed();
        $this->assertDatabaseCount('vacancies', 21);
        $this->assertSame(20, Vacancy::open()->count());
        $this->assertSame(9, Vacancy::distinct()->count('program'));
        $this->get(route('home'))->assertOk()->assertSee('vacancies.css')->assertSee('vacancies.js');
        $this->get(route('vacancies.index', ['status' => 'all', 'page' => 3, 'sort' => 'deadline']))
            ->assertOk()->assertSeeText('15–21');
        foreach (Vacancy::all() as $vacancy) {
            $this->assertFileExists(public_path(config('programs')[$vacancy->program]['logo']));
            $this->get(route('vacancies.show', $vacancy))->assertOk()->assertSeeText($vacancy->title)
                ->assertSeeText($vacancy->program_name)->assertSeeText('data contoh');
        }
    }

    public function test_guest_returns_to_selected_application_after_login(): void
    {
        $user = User::factory()->create();
        $vacancy = Vacancy::factory()->create();
        $intent = route('applications.create', $vacancy);
        $this->get($intent)->assertRedirect(route('login'));
        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect($intent);
        $this->assertAuthenticatedAs($user);
        $this->get(route('home'))->assertOk()->assertSeeText($user->name);
    }

    public function test_draft_can_be_incomplete_but_publication_rechecks_content_and_preserves_code(): void
    {
        $this->actingAs($this->headOfProgram());
        $this->post(route('vacancies.store'), [
            ...$this->attributes(), 'skills' => '', 'description' => '', 'action' => 'draft',
        ])->assertSessionHasNoErrors();
        $draft = Vacancy::sole();
        $this->post(route('vacancies.publish', $draft))->assertSessionHasErrors(['description', 'skills']);
        $this->assertNull($draft->refresh()->published_at);
        $this->put(route('vacancies.update', $draft), [...$this->attributes(), 'code' => ''])
            ->assertSessionHasErrors('code');
        $this->put(route('vacancies.update', $draft), [
            ...$this->attributes(), 'action' => 'publish',
            'schedule' => [
                ['day' => 'Senin', 'available' => ''],
                ['day' => 'Rabu', 'available' => '1', 'start' => '', 'end' => ''],
            ],
        ])->assertSessionHasNoErrors()->assertRedirect(route('vacancies.show', $draft));
        $published = $draft->fresh();
        $this->assertSame($draft->code, $published->code);
        $this->assertTrue($published->isOpen());
        $this->assertCount(1, $published->schedule);
        $this->assertSame('Rabu', $published->schedule[0]['day']);
        $this->get(route('vacancies.edit', $published))->assertConflict();
        $this->get(route('vacancies.manage'))->assertOk()->assertSeeText($published->title);
    }
}
