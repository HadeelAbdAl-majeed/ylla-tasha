<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');


// Expire unpaid bookings without deleting booking history.
\Illuminate\Support\Facades\Artisan::command(
    'bookings:expire',
    function () {
        $count = \App\Models\Booking::query()
            ->where('status', 'pending_payment')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->whereDoesntHave('payments', function ($query) {
                $query->whereIn('status', [
                    'paid',
                    'partially_refunded',
                    'refunded',
                ]);
            })
            ->update([
                'status' => 'expired',
                'updated_at' => now(),
            ]);

        $this->info("Expired bookings: {$count}");
    }
)->purpose('Expire unpaid bookings');

\Illuminate\Support\Facades\Schedule::command('bookings:expire')
    ->everyMinute()
    ->withoutOverlapping();
