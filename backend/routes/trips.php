<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Community\TripController as T;
Route::prefix('discovery')->middleware('throttle:60,1,trip-public:')->group(function(){
    Route::get('trips',[T::class,'index']);
    Route::get('trips/{trip}',[T::class,'show'])->whereNumber('trip');
});
Route::prefix('customer')->middleware(['auth:sanctum','customer','throttle:30,1,trip-customer:'])->group(function(){
    Route::get('trips',[T::class,'mine']);
    Route::get('trips/{trip}',[T::class,'customerShow'])->whereNumber('trip');
    Route::get('trip-participations',[T::class,'joined']);
    Route::post('trips',[T::class,'store']);
    Route::put('trips/{trip}',[T::class,'update'])->whereNumber('trip');
    Route::post('trips/{trip}/join',[T::class,'join'])->whereNumber('trip');
    Route::get('trips/{trip}/participants',[T::class,'participants'])->whereNumber('trip');
    Route::patch('trips/{trip}/participants/{participant}',[T::class,'decide'])->whereNumber('trip')->whereNumber('participant');
    Route::patch('trips/{trip}/withdraw',[T::class,'withdraw'])->whereNumber('trip');
    Route::patch('trips/{trip}/cancel',[T::class,'cancel'])->whereNumber('trip');
    Route::patch('trips/{trip}/complete',[T::class,'complete'])->whereNumber('trip');
});
Route::prefix('admin')->middleware(['auth:sanctum','admin','throttle:30,1,trip-admin:'])->group(function(){
    Route::get('trips',[T::class,'adminIndex']);
    Route::patch('trips/{trip}/cancel',[T::class,'adminCancel'])->whereNumber('trip');
});

require __DIR__ . "/local_guides.php";
