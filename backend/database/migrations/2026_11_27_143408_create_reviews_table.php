<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('service_id')->nullable()->constrained('services')->restrictOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->restrictOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->text('comment')->nullable();
            $table->text('owner_reply')->nullable();
            $table->timestamp('replied_at')->nullable();
            $table->enum('status', [
                'published',
                'hidden',
                'removed'
            ])->default('published');
            $table->timestamps();
            $table->index(
                ['business_id', 'status', 'rating'],
                'reviews_business_index'
            );
            $table->index(
                ['service_id', 'status', 'rating'],
                'reviews_service_index'
            );
            $table->index(
                ['user_id', 'status'],
                'reviews_user_index'
            );
            $table->index(
                ['status', 'created_at'],
                'reviews_moderation_index'
            );
        });

        DB::statement("
            ALTER TABLE reviews
            ADD CONSTRAINT chk_reviews_rating
            CHECK (rating BETWEEN 1 AND 5)
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};