<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Owner\CatalogController;
use App\Http\Middleware\OwnerMiddleware;

Route::prefix('owner/businesses/{business}')->name('api.owner.catalog.')->middleware(['auth:sanctum',OwnerMiddleware::class])->where(['business'=>'[0-9]+','service'=>'[0-9]+'])->group(function () {
    foreach (['services'=>'services','services/{service}/slots'=>'slots','offers'=>'offers','media'=>'media','services/{service}/media'=>'service-media'] as $uri=>$name) {
        $kind=$name==='service-media'?'media':$name;
        Route::get($uri,[CatalogController::class,'index'])->defaults('kind',$kind)->name($name.'.index');
        Route::post($uri,[CatalogController::class,'save'])->defaults('kind',$kind)->middleware('throttle:30,1')->name($name.'.store');
        Route::get($uri.'/{record}',[CatalogController::class,'show'])->defaults('kind',$kind)->whereNumber('record')->name($name.'.show');
        Route::put($uri.'/{record}',[CatalogController::class,'save'])->defaults('kind',$kind)->whereNumber('record')->name($name.'.update');
        Route::delete($uri.'/{record}',[CatalogController::class,'destroy'])->defaults('kind',$kind)->whereNumber('record')->name($name.'.destroy');
    }
});