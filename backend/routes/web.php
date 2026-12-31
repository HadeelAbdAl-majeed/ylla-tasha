<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\DashboardController;

Route::get('/', function () {
    return view('welcome');
});

Route::prefix('admin')
    ->name('admin.')
    ->group(function () {

        // Authentication Routes

        Route::get('/login', [AuthController::class, 'showLogin'])
            ->name('login');

        Route::post('/login', [AuthController::class, 'login'])
            ->name('login.store');


        // Protected Admin Routes

        Route::middleware(['auth', 'admin'])
            ->group(function () {

                Route::get('/dashboard', [DashboardController::class, 'index'])
                    ->name('dashboard');

                Route::view('/users', 'admin.users.index')
                    ->name('users.index');

                Route::view('/categories', 'admin.categories.index')
                    ->name('categories.index');

                Route::view('/locations', 'admin.locations.index')
                    ->name('locations.index');

                Route::view('/businesses', 'admin.businesses.index')
                    ->name('businesses.index');

                Route::view('/services', 'admin.services.index')
                    ->name('services.index');

                Route::view('/verifications', 'admin.verifications.index')
                    ->name('verifications.index');

                Route::view('/bookings', 'admin.bookings.index')
                    ->name('bookings.index');

            });


        // Logout

        Route::post('/logout', [AuthController::class, 'logout'])
            ->middleware('auth')
            ->name('logout');

    });

// YLLA_GOOGLE_CUSTOMER_AUTH_V1
Route::get('/auth/google/callback', [\App\Http\Controllers\Api\GoogleAuthController::class, 'callback'])->middleware('throttle:20,1');
