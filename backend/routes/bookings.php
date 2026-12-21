<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Customer\BookingController as CustomerBooking;
use App\Http\Controllers\Api\Owner\BookingController as OwnerBooking;
Route::prefix('customer/bookings')->middleware(['auth:sanctum','customer','throttle:30,1'])->group(function(){
    Route::post('preview',[CustomerBooking::class,'preview']);
    Route::post('/',[CustomerBooking::class,'store']);
    Route::get('/',[CustomerBooking::class,'index']);
    Route::get('{booking}',[CustomerBooking::class,'show'])->whereNumber('booking');
    Route::patch('{booking}/cancel',[CustomerBooking::class,'cancel'])->whereNumber('booking');
});
Route::prefix('owner/bookings')->middleware(['auth:sanctum',\App\Http\Middleware\OwnerMiddleware::class,'throttle:30,1'])->group(function(){
    Route::get('/',[OwnerBooking::class,'index']);
    Route::get('{booking}',[OwnerBooking::class,'show'])->whereNumber('booking');
    Route::patch('{booking}/cancel',[OwnerBooking::class,'cancel'])->whereNumber('booking');
    Route::patch('{booking}/check-in',[OwnerBooking::class,'checkIn'])->whereNumber('booking');
    Route::patch('{booking}/complete',[OwnerBooking::class,'complete'])->whereNumber('booking');
});