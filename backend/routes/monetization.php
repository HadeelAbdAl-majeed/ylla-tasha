<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Finance\MonetizationController as M;
Route::middleware('throttle:60,1')->group(function(){
    Route::get('discovery/subscription-plans',[M::class,'plans']);
    Route::get('discovery/advertisements',[M::class,'publicAds']);
});
Route::prefix('owner/businesses/{business}')->middleware(['auth:sanctum',\App\Http\Middleware\OwnerMiddleware::class,'throttle:60,1'])->group(function(){
    Route::get('subscriptions',[M::class,'subscriptions'])->whereNumber('business');
    Route::post('subscriptions',[M::class,'subscribe'])->whereNumber('business');
    Route::get('advertisements',[M::class,'ads'])->whereNumber('business');
    Route::post('advertisements',[M::class,'createAd'])->whereNumber('business');
    Route::post('advertisements/{ad}/pay',[M::class,'payAd'])->whereNumber(['business','ad']);
});
Route::prefix('admin')->middleware(['auth:sanctum','admin','throttle:60,1'])->group(function(){
    Route::get('subscriptions',[M::class,'adminSubscriptions']);
    Route::get('advertisements',[M::class,'adminAds']);
    Route::patch('advertisements/{ad}',[M::class,'moderate'])->whereNumber('ad');
});