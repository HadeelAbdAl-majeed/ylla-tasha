<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Admin\OperationsController as O;
Route::prefix('admin')->middleware(['auth:sanctum','admin','throttle:60,1,admin-operations:'])->group(function(){
    Route::get('operations/overview',[O::class,'overview']);
    Route::get('finance/payments',[O::class,'payments']);
    Route::get('finance/refunds',[O::class,'refunds']);
    Route::get('finance/ledger',[O::class,'ledger']);
    Route::get('availability-slots',[O::class,'slots']);
    Route::get('offers',[O::class,'offers']);
    Route::get('ai-plans',[O::class,'plans']);
    Route::get('subscription-plans',[O::class,'subscriptionPlans']);
    Route::patch('subscription-plans/{plan}',[O::class,'updatePlan'])->whereNumber('plan');
});