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
        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('favoritable_type', [
                'business',
                'service',
                'trip'
            ]);
            $table->unsignedBigInteger('favoritable_id');
            $table->timestamp('created_at')->useCurrent();
            $table->unique(
                ['user_id', 'favoritable_type', 'favoritable_id'],
                'favorites_user_target_unique'
            );
            $table->index(
                ['favoritable_type', 'favoritable_id'],
                'favorites_target_index'
            );
            $table->index(
                ['user_id', 'created_at'],
                'favorites_user_date_index'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('favorites');
    }
};
