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
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reporter_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->enum('reportable_type', [
                'business',
                'trip',
                'review',
                'user'
            ]);
            $table->unsignedBigInteger('reportable_id');
            $table->string('reason', 255);
            $table->text('description')->nullable();
            $table->enum('status', [
                'pending',
                'reviewing',
                'resolved',
                'dismissed'
            ])->default('pending');
            $table->text('resolution')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->index(
                ['reportable_type', 'reportable_id'],
                'reports_target_index'
            );
            $table->index(
                ['reporter_id', 'status'],
                'reports_reporter_index'
            );
            $table->index(
                ['status', 'created_at'],
                'reports_status_index'
            );
            $table->index(
                ['reviewed_by', 'status'],
                'reports_reviewer_index'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
