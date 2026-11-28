<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\LocationController;
use App\Http\Controllers\Api\Admin\BusinessController;
use App\Http\Controllers\Api\Admin\ServiceController;
use App\Http\Controllers\Api\Admin\VerificationController;
use App\Http\Controllers\Api\Admin\BookingController;

Route::middleware('auth:sanctum')
    ->get('/user', function (Request $request) {
        return $request->user();
    });

Route::prefix('admin')
    ->name('api.admin.')
    ->middleware(['auth:sanctum', 'admin'])
    ->group(function () {

        Route::get('/me', function (Request $request) {

            $user = $request->user();

            return response()->json([
                'success' => true,
                'data' => [
                    'id' => $user->id,
                    'first_name' => $user->first_name,
                    'last_name' => $user->last_name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'status' => $user->status,
                    'avatar' => $user->avatar,
                ],
            ]);
        })->name('me');

        Route::get(
            '/dashboard',
            [DashboardController::class, 'index']
        )->name('dashboard');

        Route::apiResource('users', UserController::class);
        Route::apiResource('categories', CategoryController::class);
        Route::apiResource('locations', LocationController::class);
        Route::apiResource('businesses', BusinessController::class);
        Route::apiResource('services', ServiceController::class);
        Route::apiResource(
            'verifications',
            VerificationController::class
        )->only(['index', 'show']);

        Route::patch(
            'verifications/{verification}/approve',
            [VerificationController::class, 'approve']
        )->name('verifications.approve');

        Route::patch(
            'verifications/{verification}/reject',
            [VerificationController::class, 'reject']
        )->name('verifications.reject');

        Route::get(
            'verifications/{verification}/documents/{document}',
            [VerificationController::class, 'downloadDocument']
        )->name('verifications.documents.download');

        Route::apiResource('bookings',BookingController::class )
         ->only(['index', 'show']);
    });
