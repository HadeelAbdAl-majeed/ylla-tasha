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
        Schema::create('trips', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organizer_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('location_id')->constrained('locations')->restrictOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->foreignId('business_id')->nullable()->constrained('businesses')->restrictOnDelete();
            $table->string('title', 200);
            $table->text('description');
            $table->string('meeting_point', 255);
            $table->timestamp('starts_at');
            $table->timestamp('ends_at')->nullable();
            $table->unsignedInteger('max_participants');
            $table->decimal('estimated_cost', 12, 3)->default(0);
            $table->enum('status', [
                'open',
                'full',
                'completed',
                'cancelled'
            ])->default('open');
            $table->timestamps();
            $table->index(
                ['organizer_id', 'status'],
                'trips_organizer_index'
            );
            $table->index(
                ['location_id', 'status', 'starts_at'],
                'trips_discovery_index'
            );
            $table->index(
                ['category_id', 'status', 'starts_at'],
                'trips_category_index'
            );
            $table->index(
                ['status', 'starts_at'],
                'trips_upcoming_index'
            );
        });

        DB::statement("
            ALTER TABLE trips
            ADD CONSTRAINT chk_trips_capacity
            CHECK (max_participants > 0)
        ");

        DB::statement("
            ALTER TABLE trips
            ADD CONSTRAINT chk_trips_cost
            CHECK (estimated_cost >= 0)
        ");

        DB::statement("
            ALTER TABLE trips
            ADD CONSTRAINT chk_trips_dates
            CHECK (
                ends_at IS NULL
                OR ends_at > starts_at
            )
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('trips');
    }
};
