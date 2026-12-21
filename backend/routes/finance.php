<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Finance\FinancialController as F;
Route::prefix('customer')->middleware(['auth:sanctum','customer','throttle:20,1'])->group(function(){
    Route::post('bookings/{booking}/pay',[F::class,'pay'])->whereNumber('booking');
    Route::get('payments',[F::class,'payments']);
});
Route::prefix('owner/businesses/{business}')->middleware(['auth:sanctum',\App\Http\Middleware\OwnerMiddleware::class,'throttle:20,1'])->group(function(){
    Route::get('wallet',[F::class,'wallet'])->whereNumber('business');
    Route::get('withdrawals',[F::class,'withdrawals'])->whereNumber('business');
    Route::post('withdrawals',[F::class,'withdraw'])->whereNumber('business');
});
Route::prefix('admin/finance')->middleware(['auth:sanctum','admin','throttle:20,1'])->group(function(){
    Route::get('dashboard', \App\Http\Controllers\Api\Finance\AdminFinancialDashboardController::class)
        ->name('admin.finance.dashboard');
    Route::get('refundable-payments',[F::class,'refundablePayments'])
        ->name('admin.finance.refundable-payments');

    Route::post('bookings/{booking}/refund',[F::class,'refund'])->whereNumber('booking');
    Route::get('eligible-settlements',[F::class,'eligibleSettlements'])
        ->name('admin.finance.eligible-settlements');

    Route::get('settlements',[F::class,'settlementHistory'])
        ->name('admin.finance.settlements');

    Route::post('bookings/{booking}/settle',[F::class,'settle'])->whereNumber('booking');
    Route::get('withdrawals',[F::class,'adminWithdrawals']);
    Route::patch('withdrawals/{withdrawal}',[F::class,'decide'])->whereNumber('withdrawal');
});