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
        Schema::create('advertisements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('offer_id')->nullable()->constrained('offers')->restrictOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('title_en', 200);
            $table->string('title_ar', 200)->nullable();
            $table->enum('type', [
                'featured',
                'homepage_banner',
                'category',
                'sponsored_offer'
            ]);
            $table->string('image_path', 255)->nullable();
            $table->decimal('price', 12, 3);
            $table->timestamp('starts_at');
            $table->timestamp('ends_at');
            $table->unsignedBigInteger('impressions')->default(0);
            $table->unsignedBigInteger('clicks')->default(0);
            $table->enum('status', [
                'pending',
                'approved',
                'rejected',
                'active',
                'expired',
                'cancelled'
            ])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
            $table->index([
                'type',
                'status',
                'ends_at'
            ]);
            $table->index([
                'business_id',
                'status'
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('advertisements');
    }
};
