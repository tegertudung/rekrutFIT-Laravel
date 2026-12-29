<?php

declare(strict_types=1);

use App\Http\Controllers\StaffController;
use App\Services\StaffWorkflow;
use Illuminate\Support\Facades\Route;

Route::prefix('panitia')->name('staff.')->controller(StaffController::class)->group(function (): void {
    Route::get('/', 'index')->name('index');
    Route::get('/{application}', 'show')->whereNumber('application')->name('show');
    Route::post('/{application}/{action}', 'act')
        ->whereNumber('application')
        ->whereIn('action', array_keys(StaffWorkflow::ROLES))
        ->name('act');
});
