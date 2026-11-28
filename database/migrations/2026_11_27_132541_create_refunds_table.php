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
        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('payments')->restrictOnDelete();
            $table->foreignId('processed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->decimal('amount', 12, 3);
            $table->text('reason');
            $table->string('provider_reference', 255)->nullable()->unique();
            $table->enum('status', [
                'pending',
                'processing',
                'refunded',
                'failed',
                'rejected'
            ])->default('pending');
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
            $table->index(['payment_id', 'status']);
            $table->index(['status', 'refunded_at']);
        });

        DB::statement("
            ALTER TABLE refunds
            ADD CONSTRAINT chk_refunds_positive_amount
            CHECK (amount > 0)
        ");
       
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('refunds');
    }
};
