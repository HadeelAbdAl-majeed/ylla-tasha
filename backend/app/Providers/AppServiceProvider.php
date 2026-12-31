<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use App\Models\Business;
use App\Models\Trip;
use App\Models\Review;
use App\Models\User;
use App\Models\Service;
use Illuminate\Database\Eloquent\Relations\Relation;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Relation::enforceMorphMap([
            'business' => Business::class,
            'service' => Service::class,
            'trip' => Trip::class,
            'review' => Review::class,
            'user' => User::class,
        ]);

        \App\Services\Customer\CustomerActivity::register();
    }
}
