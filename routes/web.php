<?php

declare(strict_types=1);

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

require __DIR__.'/vacancies.php';

Route::middleware('guest')->group(function (): void {
    Route::view('/login', 'auth.form', ['page' => 'login'])->name('login');
    Route::view('/register', 'auth.form', ['page' => 'register'])->name('register');
    Route::view('/forgot-password', 'auth.form', ['page' => 'forgot'])->name('password.request');
    Route::get('/reset-password/{token}', [AuthController::class, 'resetForm'])->name('password.reset');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:30,1,login')->name('login.store');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1,register')->name('register.store');
    Route::post('/forgot-password', [AuthController::class, 'forgot'])->middleware('throttle:5,1,forgot')->name('password.email');
    Route::post('/reset-password', [AuthController::class, 'reset'])->middleware('throttle:6,1,reset')->name('password.update');
});
Route::middleware('auth')->group(function (): void {
    Route::get('/dashboard', [AuthController::class, 'dashboard'])->name('dashboard');
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    require __DIR__.'/staff.php';
    require __DIR__.'/applicant.php';
});
Route::redirect('/pelamar/index.html','/');
