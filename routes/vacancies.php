<?php

declare(strict_types=1);

use App\Http\Controllers\VacancyController;
use App\Http\Controllers\VacancyManagementController;
use Illuminate\Support\Facades\Route;

Route::get('/', [VacancyController::class, 'home'])->name('home');
Route::view('/faq', 'vacancies.faq')->name('faq');
Route::get('/lowongan', [VacancyController::class, 'index'])->name('vacancies.index');
Route::get('/lowongan/{vacancy}', [VacancyController::class, 'show'])->whereNumber('vacancy')->name('vacancies.show');

Route::middleware('auth')->prefix('kelola-lowongan')->name('vacancies.')
    ->controller(VacancyManagementController::class)->group(function (): void {
        Route::get('/', 'index')->name('manage');
        Route::get('/buat', 'create')->name('create');
        Route::post('/', 'store')->name('store');
        Route::get('/{vacancy}/ubah', 'edit')->name('edit');
        Route::put('/{vacancy}', 'update')->name('update');
        Route::post('/{vacancy}/terbitkan', 'publish')->name('publish');
        Route::post('/{vacancy}/tutup', 'close')->name('close');
    });
