<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ApplicantRequest;
use App\Http\Requests\StaffActionRequest;
use App\Http\Resources\ApplicationResource;
use App\Http\Resources\VacancyResource;
use App\Models\Application;
use App\Models\Vacancy;
use App\Services\ApplicantRecords;
use App\Services\StaffWorkflow;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class PortalApiController extends Controller
{
    public function vacancies(): AnonymousResourceCollection
    {
        return VacancyResource::collection(Vacancy::published()->latest('published_at')->orderBy('id')->paginate(15));
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        return ApplicationResource::collection(Application::visibleTo($request->user())->with('vacancy')->latest('id')->paginate(15));
    }

    public function show(Request $request, int $id): ApplicationResource
    {
        return new ApplicationResource(Application::visibleTo($request->user())->with('vacancy')->findOrFail($id));
    }

    public function save(ApplicantRequest $request, Vacancy $vacancy, ApplicantRecords $records): JsonResponse
    {
        $record = $records->save($request->user(), $vacancy, $request->validated());

        return (new ApplicationResource($record->load('vacancy')))->response()->setStatusCode($record->wasRecentlyCreated ? 201 : 200);
    }

    public function submit(Request $request, int $id, ApplicantRecords $records): ApplicationResource
    {
        $actor = $request->user();
        abort_unless($actor->role === 'pelamar', 403);
        $record = $actor->applications()->findOrFail($id);
        $request->validate(['confirm' => ['accepted'], 'revision' => ['required', 'integer', 'min:0']]);
        $records->submit($actor, $record, $request->integer('revision'));

        return $this->show($request, $id);
    }

    public function act(StaffActionRequest $request, int $application, string $action, StaffWorkflow $workflow): ApplicationResource
    {
        $workflow->apply($request->user(), $application, $action, $request->validated());

        return $this->show($request,$application);
    }
}
