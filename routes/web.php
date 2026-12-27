<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\File;

Route::get('/', fn () => redirect('/pelamar#/programs'));
Route::get('/pelamar', function () {
    if (str_ends_with(request()->getPathInfo(), '/')) {
        return redirect('/pelamar');
    }
    return view('pelamar', ['portal' => File::json(resource_path('portal.json'))]);
});
