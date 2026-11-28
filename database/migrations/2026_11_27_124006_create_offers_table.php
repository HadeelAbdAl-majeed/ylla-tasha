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
        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('service_id')->nullable()->constrained('services')->restrictOnDelete();
            $table->string('title_en', 200);
            $table->string('title_ar', 200)->nullable();
            $table->text('description_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->enum('offer_type', [
                'last_minute',
                'weekday',
                'group',
                'seasonal',
                'family',
                'early_bird',
                'limited',
                'bundle'
            ]);
            $table->enum('discount_type', [
                'percentage',
                'fixed_amount'
            ]);
            $table->decimal('discount_value', 12, 3);
            $table->timestamp('starts_at');
            $table->timestamp('ends_at');
            $table->unsignedInteger('minimum_quantity')->default(1);
            $table->unsignedInteger('usage_limit')->nullable();
            $table->enum('status', [
                'draft',
                'active',
                'inactive',
                'expired'
            ])->default('draft');
            $table->timestamps();
            $table->index([
                'business_id',
                'status',
                'ends_at'
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
