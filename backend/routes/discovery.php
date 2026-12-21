<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Discovery\DiscoveryController;
Route::prefix('discovery')->name('api.discovery.')->middleware('throttle:60,1')->group(function () {
    Route::get('home',[DiscoveryController::class,'home'])->name('home');
    Route::get('businesses',[DiscoveryController::class,'businessIndex'])->name('businessIndex');
    Route::get('businesses/{business}',[DiscoveryController::class,'businessShow'])->whereNumber('business')->name('businessShow');
    Route::get('businesses/{business}/reviews',[DiscoveryController::class,'reviews'])->whereNumber('business')->name('reviews');
    Route::get('services',[DiscoveryController::class,'serviceIndex'])->name('serviceIndex');
    Route::get('services/{service}',[DiscoveryController::class,'serviceShow'])->whereNumber('service')->name('serviceShow');
    Route::get('services/{service}/reviews',[DiscoveryController::class,'serviceReviews'])->whereNumber('service')->name('serviceReviews');
    Route::get('services/{service}/availability',[DiscoveryController::class,'availability'])->whereNumber('service')->name('availability');
    Route::get('offers',[DiscoveryController::class,'offerIndex'])->name('offerIndex');
    Route::get('categories',[DiscoveryController::class,'categories'])->name('categories');
    Route::get('locations',[DiscoveryController::class,'locations'])->name('locations');
});