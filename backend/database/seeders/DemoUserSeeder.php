<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local', 'testing')) {
            return;
        }

        DB::transaction(function () {

            // Active customers
            $this->createUsers(
                User::factory(),
                30,
                'customer'
            );

            // Approved business owners
            $this->createUsers(
                User::factory()->owner(),
                10,
                'owner'
            );

            // Pending business owners
            $this->createUsers(
                User::factory()->pendingOwner(),
                5,
                'pending-owner'
            );

            // Suspended customers
            $this->createUsers(
                User::factory()->suspended(),
                3,
                'suspended'
            );

            // Banned customers
            $this->createUsers(
                User::factory()->banned(),
                2,
                'banned'
            );

            // Unverified customers
            $this->createUsers(
                User::factory()->unverified(),
                5,
                'unverified'
            );
        });
    }

    private function createUsers(
        \Illuminate\Database\Eloquent\Factories\Factory $factory,
        int $count,
        string $prefix
    ): void {
        for ($i = 1; $i <= $count; $i++) {

            $email = "{$prefix}{$i}@yllatasha.test";

            if (User::withTrashed()->where('email', $email)->exists()) {
                continue;
            }

            $factory->create([
                'email' => $email,
                'preferred_language' => $i % 2 === 0 ? 'ar' : 'en',
                'created_at' => now()->subDays(fake()->numberBetween(0, 90)),
            ]);
        }
    }
}