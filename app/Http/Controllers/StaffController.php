<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\StaffActionRequest;
use App\Models\Application;
use App\Services\ApplicantDocuments;
use App\Services\StaffRubric;
use App\Services\StaffWorkflow;
use Illuminate\Contracts\View\View;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class StaffController extends Controller
{
    public function index(Request $request): View
    {
        $actor = $request->user();
        abort_unless($actor->isStaff(), 403);
        $sdm = $actor->role === 'sdm';
        $filters = ['all' => 'Semua lamaran', 'results' => 'Hasil dari Kaprodi'] + array_diff_key(Application::LABELS, ['draft' => true]);
        $params = $request->validate([
            'status' => ['nullable', 'string', Rule::in(array_keys($filters))],
            'q' => ['nullable', 'string', 'max:100'],
        ]);
        $selected = $params['status'] ?? 'all';
        $q = $params['q'] ?? '';
        $queue = Application::visibleTo($actor);
        $counts = (clone $queue)->selectRaw('status, COUNT(*) AS total')->groupBy('status')->pluck('total', 'status');
        $counts['all'] = $counts->sum();
        $counts['results'] = (clone $queue)->whereNotNull('assessment')->whereNot('status', 'assessment')->count();
        if ($selected === 'results') {
            $queue->whereNotNull('assessment')->whereNot('status', 'assessment');
        } elseif ($selected !== 'all') {
            $queue->where('status', $selected);
        }

        if ($q !== '') {
            $queue->where(function (Builder $query) use ($q): void {
                $query->whereHas('user', fn (Builder $user) => $user->whereLike('name', "%$q%")->orWhereLike('email', "%$q%"))
                    ->orWhereHas('vacancy', fn (Builder $vacancy) => $vacancy->whereLike('title', "%$q%")->orWhereLike('code', "%$q%"));
            });
        }

        $applications = $queue->with(['user:id,name,email', 'vacancy:id,title,code,program'])
            ->latest('updated_at')->orderByDesc('id')
            ->paginate(12, ['id', 'user_id', 'vacancy_id', 'submitted_at', 'status', 'schedule', 'confirmed_at'])->withQueryString();

        return view('staff.index', compact('actor', 'sdm', 'counts', 'filters', 'selected', 'q', 'applications'));
    }

    public function show(Request $request, int $application): View
    {
        $actor = $request->user();
        abort_unless($actor->isStaff(), 403);
        $entry = Application::visibleTo($actor)->with(['user:id,name,email', 'vacancy', 'documents'])->findOrFail($application);
        $sdm = $actor->role === 'sdm';
        $canRead = $sdm || ! in_array($entry->status, ['submitted', 'revision', 'rejected'], true);
        $documents = $canRead ? $entry->documents->keyBy('kind') : collect();
        if (! $sdm) {
            $documents->forget('ktp');
        }
        $assessment = $entry->assessment;
        if ($sdm && empty($assessment['published_at'])) {
            $assessment = null;
        }
        $required = ApplicantDocuments::REQUIRED;
        if (($entry->profile['jad'] ?? 'none') !== 'none') {
            $required[] = 'jad';
        }

        return view('staff.show', [
            'entry' => $entry, 'sdm' => $sdm, 'documents' => $documents, 'canRead' => $canRead,
            'labels' => ApplicantDocuments::LABELS + ['material' => 'Materi microteaching'],
            'required' => $required, 'criteria' => StaffRubric::CRITERIA, 'scale' => StaffRubric::SCALE,
            'report' => $assessment, 'history' => $entry->history ?? [],
        ]);
    }

    public function act(StaffActionRequest $request, StaffWorkflow $workflow, int $application, string $action): RedirectResponse
    {
        $workflow->apply($request->user(), $application, $action, $request->validated());

        return to_route('staff.show', $application)->with('success', 'Data seleksi berhasil disimpan.');
    }
}
