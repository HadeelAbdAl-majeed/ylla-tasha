<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // Reference data
        $this->call([
            CategorySeeder::class,
            LocationSeeder::class,
            SubscriptionPlanSeeder::class,
        ]);

        // Local development and testing data
        if (app()->environment('local', 'testing')) {
            $this->call([
                AdminSeeder::class,
                DemoUserSeeder::class,
                DemoBusinessSeeder::class,
                DemoBookingSeeder::class,
            ]);
        }
    }
}