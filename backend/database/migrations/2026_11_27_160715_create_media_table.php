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
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->enum('mediable_type', [
                'business',
                'service',
                'trip',
                'review'
            ]);
            $table->unsignedBigInteger('mediable_id');
            $table->string('file_path', 255);
            $table->enum('media_type', [
                'image',
                'video'
            ]);
            $table->string('alt_text_en', 255)->nullable();
            $table->string('alt_text_ar', 255)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
            $table->index(
                ['mediable_type', 'mediable_id', 'sort_order'],
                'media_gallery_index'
            );
            $table->index(
                ['mediable_type', 'mediable_id', 'is_primary'],
                'media_primary_index'
            );
            $table->index(
                ['mediable_type', 'mediable_id', 'media_type'],
                'media_type_index'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
