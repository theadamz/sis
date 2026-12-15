<?php

use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Illuminate\Support\Str;

Route::get('/', fn() => redirect()->to('login'))->name('home');

Route::middleware(['auth', 'access:dashboard', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');
});

// options
Route::prefix('options')->middleware(['auth'])->group(function () {
    Route::get('configs/users', [\App\Http\Controllers\Config\UserController::class, 'options'])->name('option.config.user');
    Route::get('configs/setup/sites', [\App\Http\Controllers\Config\Setup\SiteController::class, 'options'])->name('option.config.setup.site');
});

// cfg - config
Route::prefix('config')->middleware(['auth'])->group(base_path('routes/web_config.php'));

// ins - inspection
Route::prefix('inspections')->middleware(['auth'])->group(base_path('routes/web_inspection.php'));

// datatable
Route::prefix('dt')->middleware(['auth'])->group(base_path('routes/web_dt.php'));

require_once base_path('routes/settings.php');
require_once base_path('routes/auth.php');

Route::prefix('contents')->middleware('auth')->group(function () {
    Route::get("{path}", function (string $path) {
        if (empty($path)) abort(Response::HTTP_NOT_FOUND);

        $pathArr = Str::of($path)->explode('/');
        if (empty($pathArr)) abort(Response::HTTP_NOT_FOUND);
        if ($pathArr[0] !== "contents") $path = "contents/{$path}";
        if (!Storage::disk(config('setting.other.file_disk_stored'))->exists($path)) abort(Response::HTTP_NOT_FOUND);

        return Storage::disk(config('setting.other.file_disk_stored'))->response("{$path}");
    })->where('path', '.*')->name('content.path');
});
