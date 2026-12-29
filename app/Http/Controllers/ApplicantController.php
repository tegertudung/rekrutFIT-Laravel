<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ApplicantFile;
use App\Http\Requests\ApplicantRequest;
use App\Http\Requests\ApplicantScheduleRequest;
use App\Models\Application;
use App\Models\User;
use App\Models\Vacancy;
use App\Services\ApplicantDocuments;
use App\Services\ApplicantRecords;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

final class ApplicantController extends Controller
{
    public function __construct(private readonly ApplicantRecords $records, private readonly ApplicantDocuments $documents) {}

    private function owner(Request $request, ?Application $application = null): User
    {
        $user = $request->user();
        abort_unless($user->role === 'pelamar' && (! $application || $application->user_id === $user->id), 403);

        return $user;
    }

    public function profile(Request $request): View
    {
        return $this->editor($this->owner($request));
    }

    public function saveProfile(ApplicantRequest $request): RedirectResponse
    {
        $this->records->save($request->user(), null, $request->validated());

        return to_route('profile.edit')->with('success', 'Profil tersimpan. Data ini akan terisi otomatis pada lamaran baru.');
    }

    public function clearDefaults(Request $request): RedirectResponse
    {
        $user = $this->owner($request);
        $request->validate(['confirm' => 'accepted']);
        $this->records->clear($user);

        return to_route('profile.edit')->with('success', 'Data dan dokumen profil dihapus. Lamaran Anda tetap tersedia.');
    }

    public function index(Request $request): View
    {
        $user = $this->owner($request);

        return view('applicant.index', ['applications' => $user->applications()->with('vacancy')->latest('updated_at')->get()]);
    }

    public function create(Request $request, Vacancy $vacancy): View|RedirectResponse
    {
        $user = $this->owner($request);
        $application = $user->applications()->whereBelongsTo($vacancy)->first();
        if ($application && ! in_array($application->status, ['draft', 'revision'], true)) {
            return to_route('applications.show', $application);
        }
        if (! $vacancy->isOpen() && $application?->status !== 'revision') {
            return to_route('vacancies.index')->with('error', 'Pendaftaran lowongan ini sedang ditutup.');
        }

        return $this->editor($user, $vacancy, $application);
    }

    private function editor(User $user, ?Vacancy $vacancy = null, ?Application $application = null): View
    {
        return view('applicant.edit', [
            'vacancy' => $vacancy, 'application' => $application,
            'profile' => ($application?->profile ?? $user->profile ?? []) + ['name' => $user->name],
            'documents' => $application?->documents()->get()->keyBy('kind') ?? $this->documents->defaults($user),
            'labels' => ApplicantDocuments::LABELS, 'required' => ApplicantDocuments::REQUIRED, 'titles' => ApplicantRequest::JAD,
        ]);
    }

    public function store(ApplicantRequest $request, Vacancy $vacancy): RedirectResponse
    {
        $application = $this->records->save($request->user(), $vacancy, $request->validated());

        if ($request->input('intent') === 'save') {
            return to_route('applications.index')->with('success', 'Draf tersimpan. Lanjutkan dari Lamaran saya.');
        }

        return to_route('applications.show', $application)->with('success', 'Perubahan tersimpan. Periksa kembali sebelum mengirim.');
    }

    public function show(Request $request, Application $application): View
    {
        $this->owner($request, $application);
        $application->load(['vacancy', 'documents']);
        $editable = in_array($application->status, ['draft', 'revision'], true);

        return view('applicant.show', [
            'application' => $application, 'vacancy' => $application->vacancy, 'editable' => $editable,
            'profile' => $application->profile ?? [], 'documents' => $application->documents->keyBy('kind'),
            'labels' => ApplicantDocuments::LABELS + ['material' => 'Materi microteaching'],
            'supplement' => in_array($application->status, ApplicantRecords::SUPPLEMENT_STAGES, true),
            'issues' => $editable ? $this->records->issues($application) : [],
        ]);
    }

    public function submit(Request $request, Application $application): RedirectResponse
    {
        $actor = $this->owner($request, $application);
        $request->validate(['confirm' => 'accepted', 'revision' => ['sometimes', 'integer', 'min:0']], ['confirm.accepted' => 'Centang konfirmasi setelah meninjau data dan berkas.']);
        $this->records->submit($actor, $application, $request->has('revision') ? $request->integer('revision') : null);

        return to_route('applications.show', $application)->with('success', 'Lamaran terkirim ke SDM Fakultas.');
    }

    public function schedule(ApplicantScheduleRequest $request, Application $application): RedirectResponse
    {
        $this->records->schedule($request->user(), $application, $request->validated());

        return to_route('applications.show', $application)->with('success', 'Tanggapan tersimpan untuk Kaprodi.');
    }

    public function supplement(Request $request, Application $application): RedirectResponse
    {
        $user = $this->owner($request, $application);
        $request->validate(['jad_file' => ['bail', 'required', 'file', 'max:5120', new ApplicantFile('jad')]]);
        $this->records->supplement($user, $application, $request->file('jad_file'));

        return to_route('applications.show', $application)->with('success', 'SK JAD tambahan tersimpan.');
    }
}
