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
        Schema::create('withdrawals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->decimal('amount', 12, 3);
            $table->char('currency', 3)->default('JOD');
            $table->enum('method', [
                'bank_transfer',
                'mobile_wallet'
            ]);
            $table->enum('status', [
                'pending',
                'approved',
                'rejected',
                'processing',
                'completed',
                'failed',
                'cancelled'
            ])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
            $table->index(['business_id', 'status']);
            $table->index(['status', 'created_at']);
            $table->index(['status', 'processed_at']);
        });

        DB::statement("
            ALTER TABLE withdrawals
            ADD CONSTRAINT chk_withdrawals_positive_amount
            CHECK (amount > 0)
        ");

        
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('withdrawals');
    }
};
