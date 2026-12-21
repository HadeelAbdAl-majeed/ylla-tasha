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
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('name_en', 200);
            $table->string('name_ar', 200)->nullable();
            $table->text('description_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->enum('type', [
                'accommodation',
                'dining',
                'activity',
                'event',
                'local_experience',
                'other'
            ]);
            $table->decimal('price', 12, 3)->unsigned();
            $table->enum('pricing_unit', [
                'per_person',
                'per_group',
                'per_hour',
                'per_day',
                'per_night',
                'per_unit',
                'fixed'
            ])->default('per_person');
            $table->enum('payment_type', [
                'full_payment',
                'deposit',
                'pay_on_arrival',
                'free_reservation'
            ])->default('full_payment');
            $table->decimal('deposit_amount', 12, 3)->unsigned()->nullable();
            $table->unsignedInteger('duration_minutes')->nullable();
            $table->unsignedInteger('capacity')->nullable();
            $table->unsignedInteger('minimum_notice_minutes')->default(0);
            $table->enum('environment', [
                'indoor',
                'outdoor',
                'mixed'
            ])->default('mixed');
            $table->json('cancellation_policy')->nullable();
            $table->boolean('is_bookable')->default(true);
            $table->enum('status', [
                'active',
                'inactive',
                'archived'
            ])->default('active');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('services');
    }
};
