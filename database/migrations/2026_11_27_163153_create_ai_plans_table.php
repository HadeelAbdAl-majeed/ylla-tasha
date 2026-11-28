<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('ai_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->foreignId('location_id')->nullable()->constrained('locations')->nullOnDelete();
            $table->string('title', 200)->nullable();
            $table->enum('plan_type', [
                'budget_challenge',
                'real_time_trip_planner'
            ]);
            $table->text('prompt');
            $table->enum('language', [
                'en',
                'ar'
            ])->default('en');
            $table->decimal('budget', 12, 3)->nullable();
            $table->decimal('estimated_total', 12, 3)->nullable();
            $table->unsignedInteger('participants_count')->default(1);
            $table->enum('transportation', [
                'walking',
                'private_car',
                'public_transport',
                'taxi',
                'mixed'
            ])->nullable();
            $table->json('preferences_snapshot')->nullable();
            $table->json('weather_snapshot')->nullable();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->enum('status', [
                'pending',
                'generated',
                'failed'
            ])->default('pending');
            $table->boolean('is_saved')->default(false);
            $table->timestamps();
            $table->index(
                ['user_id', 'is_saved', 'created_at'],
                'ap_user_saved_index'
            );
            $table->index(
                ['plan_type', 'status'],
                'ap_type_status_index'
            );
            $table->index(
                ['status', 'created_at'],
                'ap_status_date_index'
            );
            $table->index(
                ['location_id', 'starts_at'],
                'ap_location_date_index'
            );
        });

        DB::statement("
            ALTER TABLE ai_plans
            ADD CONSTRAINT chk_ap_budget
            CHECK (budget IS NULL OR budget >= 0)
        ");

        DB::statement("
            ALTER TABLE ai_plans
            ADD CONSTRAINT chk_ap_total
            CHECK (estimated_total IS NULL OR estimated_total >= 0)
        ");

        DB::statement("
            ALTER TABLE ai_plans
            ADD CONSTRAINT chk_ap_participants
            CHECK (participants_count > 0)
        ");

        DB::statement("
            ALTER TABLE ai_plans
            ADD CONSTRAINT chk_ap_dates
            CHECK (
                ends_at IS NULL
                OR (
                    starts_at IS NOT NULL
                    AND ends_at > starts_at
                )
            )
        ");

        DB::statement("
            ALTER TABLE ai_plans
            ADD CONSTRAINT chk_ap_required_budget
            CHECK (
                plan_type <> 'budget_challenge'
                OR budget IS NOT NULL
            )
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_plans');
    }
};
