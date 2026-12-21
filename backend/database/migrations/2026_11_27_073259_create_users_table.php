<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('first_name', 100);
            $table->string('last_name', 100);
            $table->string('email', 255)->unique();
            $table->string('phone', 20);
            $table->string('password');
            $table->enum('role', [
                'customer',
                'admin'
            ])->default('customer');
            $table->enum('owner_status', [
                'not_applied',
                'pending',
                'approved',
                'rejected',
                'suspended'
            ])->default('not_applied');
            $table->enum('status', [
                'active',
                'suspended',
                'banned'
            ])->default('active');
            $table->string('avatar')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->text('bio')->nullable();
            $table->json('preferences')->nullable();
            $table->enum('preferred_language', [
                'en',
                'ar'
            ])->default('en');
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('phone_verified_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
