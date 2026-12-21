<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserFactory extends Factory
{
    protected static ?string $password = null;

    public function definition(): array
    {
        return [
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => '07' . fake()->numerify('########'),
            'password' => static::$password ??= Hash::make('password'),
            'role' => 'customer',
            'owner_status' => 'not_applied',
            'status' => 'active',
            'avatar' => null,
            'date_of_birth' => fake()->dateTimeBetween(
                '-60 years',
                '-18 years'
            )->format('Y-m-d'),
            'bio' => null,
            'preferences' => null,
            'preferred_language' => 'en',
            'email_verified_at' => now(),
            'phone_verified_at' => null,
            'remember_token' => Str::random(10),
        ];
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'admin',
            'owner_status' => 'not_applied',
        ]);
    }

    public function owner(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'customer',
            'owner_status' => 'approved',
        ]);
    }

    public function pendingOwner(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'customer',
            'owner_status' => 'pending',
        ]);
    }

    public function suspended(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'suspended',
        ]);
    }

    public function banned(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'banned',
        ]);
    }

    public function arabic(): static
    {
        return $this->state(fn (array $attributes) => [
            'preferred_language' => 'ar',
        ]);
    }
}