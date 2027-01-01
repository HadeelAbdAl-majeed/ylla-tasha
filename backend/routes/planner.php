<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Planner\PlannerController as P;
Route::prefix('customer/plans')->middleware(['auth:sanctum','customer','throttle:60,1,planner:'])->group(function(){
    Route::get('weather', \App\Http\Controllers\Api\Planner\PlannerWeatherController::class)
        ->middleware('throttle:20,1,planner-weather:');
    Route::get('/',[P::class,'index']);
    Route::post('/',[P::class,'generate'])->middleware('throttle:5,1,planner-generate:');
    Route::get('{plan}',[P::class,'show'])->whereNumber('plan');
    Route::patch('{plan}/save',[P::class,'save'])->whereNumber('plan');
    Route::delete('{plan}',[P::class,'destroy'])->whereNumber('plan');
});