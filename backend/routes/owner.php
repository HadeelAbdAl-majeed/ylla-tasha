<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Owner\AuthController;
use App\Http\Controllers\Api\Owner\DashboardController;
use App\Http\Controllers\Api\Owner\BusinessController;
use App\Http\Controllers\Api\Owner\BusinessOptionsController;
use App\Http\Controllers\Api\Owner\BusinessVerificationController;
use App\Http\Middleware\OwnerMiddleware;

Route::prefix('owner')
    ->name('api.owner.')
    ->group(function () {

        // Owner authentication
        Route::post('/login', [AuthController::class, 'login'])
            ->middleware('throttle:20,1')
            ->name('login');

        Route::post('/logout', [AuthController::class, 'logout'])
            ->middleware('auth:web')
            ->name('logout');

        Route::middleware([
            'auth:sanctum',
            OwnerMiddleware::class,
        ])->group(function () {

            // Owner profile and dashboard
            Route::get('/me', [AuthController::class, 'me'])
                ->name('me');

            Route::get('/dashboard', [DashboardController::class, 'index'])
                ->name('dashboard');

            // Business form options
            Route::get(
                '/business-options',
                [BusinessOptionsController::class, 'index']
            )->name('business-options');

            // Business management
            Route::apiResource('businesses', BusinessController::class);

            // Business visibility
            Route::patch(
                '/businesses/{business}/status',
                [BusinessController::class, 'updateStatus']
            )->whereNumber('business')
                ->name('businesses.status');

            // Business verification history
            Route::get(
                '/businesses/{business}/verifications',
                [BusinessVerificationController::class, 'index']
            )->whereNumber('business')
                ->name('businesses.verifications.index');

            // Submit business verification
            Route::post(
                '/businesses/{business}/verifications',
                [BusinessVerificationController::class, 'store']
            )->whereNumber('business')
                ->middleware('throttle:5,1')
                ->name('businesses.verifications.store');
        });
    });