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
        Schema::create('businesses', function (Blueprint $table) {
           $table->id();

            $table->foreignId('owner_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->foreignId('location_id')->constrained('locations')->restrictOnDelete();
            $table->string('name_en', 200);
            $table->string('name_ar', 200)->nullable();
            $table->string('slug', 200)->unique();
            $table->text('description_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->enum('type', [
                'commercial',
                'public_place'
            ])->default('commercial');
            $table->string('phone', 20)->nullable();
            $table->string('email', 255)->nullable();
            $table->text('address_en')->nullable();
            $table->text('address_ar')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->json('opening_hours')->nullable();
            $table->enum('verification_status', [
                'not_applied',
                'pending',
                'approved',
                'rejected',
                'suspended'
            ])->default('not_applied');
            $table->enum('status', [
                'draft',
                'active',
                'hidden',
                'suspended',
                'archived'
            ])->default('draft');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('businesses');
    }
};
