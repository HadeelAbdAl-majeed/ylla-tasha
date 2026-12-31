<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Community\CommunityController as C;
use App\Http\Controllers\Api\Customer\NotificationController;

Route::prefix('customer/notifications')->middleware(['auth:sanctum','customer','throttle:60,1,customer-notifications:'])->group(function () {
    Route::get('/', [NotificationController::class, 'index']);
    Route::get('count', [NotificationController::class, 'count']);
    Route::patch('read-all', [NotificationController::class, 'readAll']);
    Route::patch('{id}/read', [NotificationController::class, 'read'])->whereUuid('id');
});
Route::prefix('customer')->middleware(['auth:sanctum','customer','throttle:30,1'])->group(function(){
    Route::get('favorites',[C::class,'favorites']);
    Route::get('favorites/status',[C::class,'favoriteStatus']);
    Route::put('favorites/{type}/{id}',[C::class,'saveFavorite'])->whereIn('type',['business','service','trip'])->whereNumber('id');
    Route::delete('favorites/{type}/{id}',[C::class,'deleteFavorite'])->whereIn('type',['business','service','trip'])->whereNumber('id');
    Route::get('reviews',[C::class,'reviews']);
    Route::post('bookings/{booking}/review',[C::class,'createReview'])->whereNumber('booking');
    Route::put('reviews/{review}',[C::class,'updateReview'])->whereNumber('review');
    Route::get('reports',[C::class,'reports']);
    Route::post('reports',[C::class,'report'])->middleware('throttle:5,1,community-report:');
});
Route::prefix('owner')->middleware(['auth:sanctum',\App\Http\Middleware\OwnerMiddleware::class,'throttle:30,1'])->group(function(){
    Route::get('reviews',[C::class,'ownerReviews']);
    Route::put('reviews/{review}/reply',[C::class,'reply'])->whereNumber('review');
});
Route::prefix('admin')->middleware(['auth:sanctum','admin','throttle:30,1'])->group(function(){
    Route::get('reviews',[C::class,'adminReviews']);
    Route::patch('reviews/{review}/status',[C::class,'moderate'])->whereNumber('review');
    Route::get('reports',[C::class,'adminReports']);
    Route::patch('reports/{report}',[C::class,'decide'])->whereNumber('report');
});