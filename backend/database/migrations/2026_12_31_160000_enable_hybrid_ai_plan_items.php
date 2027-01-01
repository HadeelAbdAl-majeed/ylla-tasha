<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_plan_items', function (Blueprint $table) {
            $table->unsignedBigInteger('business_id')
                ->nullable()
                ->change();

            $table->string('source', 30)
                ->default('catalog');

            $table->string('price_status', 30)
                ->default('catalog_price');

            $table->string('external_location', 255)
                ->nullable();

            $table->json('source_metadata')
                ->nullable();
        });
    }

    public function down(): void
    {
        if (DB::table('ai_plan_items')
            ->whereNull('business_id')->exists()) {
            throw new RuntimeException(
                'External plan items exist. Rollback requires data preservation.'
            );
        }

        Schema::table('ai_plan_items', function (Blueprint $table) {
            $table->unsignedBigInteger('business_id')
                ->nullable(false)
                ->change();

            $table->dropColumn([
                'source',
                'price_status',
                'external_location',
                'source_metadata',
            ]);
        });
    }
};