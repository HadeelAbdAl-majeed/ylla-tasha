<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local', 'testing')) {
            return;
        }

        User::firstOrCreate(
            [
                'email' => 'admin@yllatasha.test',
            ],
            [
                'first_name' => 'System',
                'last_name' => 'Admin',
                'phone' => '0790000000',
                'password' => Hash::make('Admin@12345'),
                'role' => 'admin',
                'owner_status' => 'not_applied',
                'status' => 'active',
                'preferred_language' => 'en',
                'email_verified_at' => now(),
            ]
        );
    }
}