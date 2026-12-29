<?php

declare(strict_types=1);
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PortalApiController;
use App\Services\StaffWorkflow;
use Illuminate\Support\Facades\Route;

Route::name('api.')->group(function (): void {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:30,1,login')->name('login');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1,register')->name('register');
    Route::get('/vacancies', [PortalApiController::class, 'vacancies'])->middleware('throttle:60,1,catalogue')->name('vacancies');
    Route::middleware(['auth:sanctum', 'throttle:60,1,api'])->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::get('/user', [AuthController::class, 'current'])->middleware('abilities:account:read')->name('user');
        Route::get('/applications', [PortalApiController::class, 'index'])->middleware('abilities:applications:read')->name('applications');
        Route::post('/vacancies/{vacancy}/applications', [PortalApiController::class, 'save'])->whereNumber('vacancy')->middleware('abilities:applications:write')->name('applications.save');
        Route::post('/applications/{id}/submit', [PortalApiController::class, 'submit'])->whereNumber('id')->middleware('abilities:applications:write')->name('applications.submit');
        Route::post('/applications/{application}/actions/{action}', [PortalApiController::class, 'act'])->whereNumber('application')->whereIn('action', array_keys(StaffWorkflow::ROLES))->middleware('abilities:selection:write')->name('applications.act');
        Route::get('/applications/{id}', [PortalApiController::class, 'show'])->whereNumber('id')->middleware('abilities:applications:read')->name('applications.show');
    });
});
