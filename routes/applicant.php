<?php

declare(strict_types=1);

use App\Http\Controllers\ApplicantController;
use App\Http\Controllers\DocumentController;
use Illuminate\Support\Facades\Route;

Route::get('dokumen/{document}', DocumentController::class)->name('documents.show');

Route::controller(ApplicantController::class)->group(function (): void {
    Route::get('profil', 'profile')->name('profile.edit');
    Route::post('profil', 'saveProfile')->name('profile.update');
    Route::delete('profil/default', 'clearDefaults')->name('profile.clear');
    Route::get('lamaran', 'index')->name('applications.index');
    Route::get('lowongan/{vacancy}/lamar', 'create')->name('applications.create');
    Route::post('lowongan/{vacancy}/lamar', 'store')->name('applications.store');
    Route::get('lamaran/{application}', 'show')->name('applications.show');
    Route::post('lamaran/{application}/kirim', 'submit')->name('applications.submit');
    Route::post('lamaran/{application}/microteaching', 'schedule')->name('applications.schedule');
    Route::post('lamaran/{application}/jad', 'supplement')->name('applications.supplement');
});
