<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Guides\LocalGuideController as Guide;

Route::get('discovery/local-guides',[Guide::class,'index'])->middleware('throttle:60,1');
Route::prefix('customer/local-guides')->middleware(['auth:sanctum','customer','throttle:30,1'])->group(function(){
    Route::get('profile',[Guide::class,'myProfile']);
    Route::put('profile',[Guide::class,'saveProfile']);
    Route::get('requests',[Guide::class,'myRequests']);
    Route::post('{guide}/requests',[Guide::class,'requestVisit'])->whereNumber('guide');
    Route::patch('requests/{visit}',[Guide::class,'decide'])->whereNumber('visit');
});
Route::prefix('admin/local-guides')->middleware(['auth:sanctum','admin','throttle:30,1'])->group(function(){
    Route::get('/',[Guide::class,'adminIndex']);
    Route::patch('{guide}',[Guide::class,'review'])->whereNumber('guide');
});
