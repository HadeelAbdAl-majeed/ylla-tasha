<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Admin controllers
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\LocationController;
use App\Http\Controllers\Api\Admin\BusinessController;
use App\Http\Controllers\Api\Admin\ServiceController;
use App\Http\Controllers\Api\Admin\VerificationController;
use App\Http\Controllers\Api\Admin\BookingController;

// Customer controllers
use App\Http\Controllers\Api\Customer\AuthController as CustomerAuthController;
use App\Http\Controllers\Api\Customer\ProfileController;
use App\Http\Controllers\Api\Customer\ContactController;
use App\Http\Controllers\Api\Customer\AccountController;
use App\Http\Controllers\Api\Customer\OwnerApplicationController;


// ==========================================
// Authenticated User
// ==========================================

Route::middleware('auth:sanctum')
    ->get('/user', function (Request $request) {
        return $request->user();
    });


// ==========================================
// Customer Routes
// ==========================================

Route::prefix('customer')
    ->name('api.customer.')
    ->group(function () {

        Route::post('/forgot-password', [\App\Http\Controllers\Api\Customer\PasswordRecoveryController::class, 'forgot'])->middleware('throttle:5,1');
        Route::post('/reset-password', [\App\Http\Controllers\Api\Customer\PasswordRecoveryController::class, 'reset'])->middleware('throttle:10,1');

        // Register customer
        Route::post('/register', [
            CustomerAuthController::class, 'register'
        ])->middleware('throttle:5,1')
            ->name('register');

        // Customer login
        Route::post('/login', [
            CustomerAuthController::class, 'login'
        ])->middleware('throttle:20,1')
            ->name('login');

        // Customer logout
        Route::post('/logout', [
            CustomerAuthController::class, 'logout'
        ])->middleware('auth:web')
            ->name('logout');

        // Protected customer routes
        Route::middleware(['auth:sanctum', 'customer'])
            ->group(function () {

                // Get authenticated customer
                Route::get('/me', [
                    CustomerAuthController::class, 'me'
                ])->name('me');

                // Delete customer account
                Route::delete('/account', [
                    AccountController::class, 'destroy'
                ])->middleware(['auth:web', 'throttle:3,1'])
                    ->name('account.destroy');

                // Customer profile routes
                Route::prefix('profile')
                    ->name('profile.')
                    ->group(function () {

                        // Show profile
                        Route::get('/', [
                            ProfileController::class, 'show'
                        ])->name('show');

                        // Update profile
                        Route::patch('/', [
                            ProfileController::class, 'update'
                        ])->name('update');

                        // Change password
                        Route::put('/password', [
                            ProfileController::class, 'changePassword'
                        ])->middleware(['auth:web', 'throttle:5,1'])
                            ->name('password');

                        // Upload avatar
                        Route::post('/avatar', [
                            ProfileController::class, 'uploadAvatar'
                        ])->middleware('throttle:10,1')
                            ->name('avatar.upload');

                        // Delete avatar
                        Route::delete('/avatar', [
                            ProfileController::class, 'deleteAvatar'
                        ])->name('avatar.delete');

                        // Update email
                        Route::patch('/email', [
                            ContactController::class, 'updateEmail'
                        ])->middleware(['auth:web', 'throttle:5,1'])
                            ->name('email');

                        // Update phone
                        Route::patch('/phone', [
                            ContactController::class, 'updatePhone'
                        ])->middleware(['auth:web', 'throttle:5,1'])
                            ->name('phone');

                    });

                // Owner application routes
                Route::prefix('owner-application')
                    ->name('owner-application.')
                    ->group(function () {

                        // Show latest owner application
                        Route::get('/', [
                            OwnerApplicationController::class, 'show'
                        ])->name('show');

                        // Submit owner application
                        Route::post('/', [
                            OwnerApplicationController::class, 'store'
                        ])->middleware('throttle:3,1')
                            ->name('store');

                    });

            });

    });


// ==========================================
// Admin Routes
// ==========================================

Route::prefix('admin')
    ->name('api.admin.')
    ->middleware(['auth:sanctum', 'admin'])
    ->group(function () {

        // Get authenticated admin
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

        // Admin dashboard
        Route::get('/dashboard', [
            DashboardController::class, 'index'
        ])->name('dashboard');

        // CRUD resources
        Route::apiResource('users', UserController::class);
        Route::apiResource('categories', CategoryController::class);
        Route::apiResource('locations', LocationController::class);
        Route::apiResource('businesses', BusinessController::class);
        Route::apiResource('services', ServiceController::class);

        // Verification requests
        Route::apiResource(
            'verifications',
            VerificationController::class
        )->only(['index', 'show']);

        // Approve verification
        Route::patch(
            'verifications/{verification}/approve',
            [VerificationController::class, 'approve']
        )->name('verifications.approve');

        // Reject verification
        Route::patch(
            'verifications/{verification}/reject',
            [VerificationController::class, 'reject']
        )->name('verifications.reject');

        // Download verification document
        Route::get(
            'verifications/{verification}/documents/{document}',
            [VerificationController::class, 'downloadDocument']
        )->name('verifications.documents.download');

        // View bookings
        Route::apiResource('bookings', BookingController::class)
            ->only(['index', 'show']);

    });

// Owner API routes
require __DIR__.'/owner.php';

require __DIR__.'/owner_catalog.php';

require __DIR__.'/discovery.php';

require __DIR__.'/bookings.php';

require __DIR__.'/finance.php';

require __DIR__.'/community.php';

require __DIR__.'/trips.php';

require __DIR__.'/monetization.php';

require __DIR__.'/planner.php';

require __DIR__.'/admin_operations.php';


// YLLA_GOOGLE_CUSTOMER_AUTH_V1
Route::prefix('auth/google')->group(function () {
    Route::post('/start', [\App\Http\Controllers\Api\GoogleAuthController::class, 'start'])->middleware('throttle:10,1');
    Route::get('/pending', [\App\Http\Controllers\Api\GoogleAuthController::class, 'pending'])->middleware('throttle:30,1');
    Route::post('/complete', [\App\Http\Controllers\Api\GoogleAuthController::class, 'complete'])->middleware('throttle:5,1');
    Route::post('/cancel', [\App\Http\Controllers\Api\GoogleAuthController::class, 'cancel'])->middleware('throttle:10,1');
});
