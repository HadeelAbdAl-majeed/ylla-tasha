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
        Schema::create('ai_plan_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ai_plan_id')->constrained('ai_plans')->cascadeOnDelete();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('service_id')->nullable()->constrained('services')->nullOnDelete();
            $table->foreignId('offer_id')->nullable()->constrained('offers')->nullOnDelete();
            $table->foreignId('alternative_to_id')->nullable()->constrained('ai_plan_items')->cascadeOnDelete();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->text('recommendation_reason')->nullable();
            $table->decimal('estimated_cost', 12, 3);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(
                ['ai_plan_id', 'alternative_to_id', 'sort_order'],
                'api_plan_order_index'
            );
            $table->index(
                ['business_id', 'created_at'],
                'api_business_date_index'
            );
            $table->index(
                ['service_id', 'created_at'],
                'api_service_date_index'
            );
            $table->index(
                ['offer_id', 'created_at'],
                'api_offer_date_index'
            );
        });

        DB::statement("
            ALTER TABLE ai_plan_items
            ADD CONSTRAINT chk_api_cost
            CHECK (estimated_cost >= 0)
        ");

        DB::statement("
            ALTER TABLE ai_plan_items
            ADD CONSTRAINT chk_api_dates
            CHECK (
                ends_at IS NULL
                OR (
                    starts_at IS NOT NULL
                    AND ends_at > starts_at
                )
            )
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_plan_items');
    }
};
