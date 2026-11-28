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
        Schema::create('wallet_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained('businesses')->restrictOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->restrictOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->restrictOnDelete();
            $table->foreignId('refund_id')->nullable()->constrained('refunds')->restrictOnDelete();
            $table->foreignId('withdrawal_id')->nullable()->constrained('withdrawals')->restrictOnDelete();
            $table->enum('transaction_type', [
                'booking_revenue',
                'commission',
                'refund',
                'withdrawal',
                'withdrawal_reversal',
                'adjustment',
                'advertising_credit'
            ]);
            $table->decimal('amount', 12, 3);
            $table->char('currency', 3)->default('JOD');
            $table->enum('direction', [
                'credit',
                'debit'
            ]);
            $table->enum('status', [
                'pending',
                'available',
                'reversed'
            ])->default('pending');
            $table->text('description')->nullable();
            $table->string('idempotency_key', 100)->unique();
            $table->timestamp('available_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index([
                'business_id',
                'currency',
                'status',
                'direction'
            ], 'wt_balance_index');

            $table->index([
                'business_id',
                'transaction_type',
                'created_at'
            ], 'wt_reports_index');

            $table->index([
                'status',
                'available_at'
            ], 'wt_settlement_index');
        });

        DB::statement("
            ALTER TABLE wallet_transactions
            ADD CONSTRAINT chk_wallet_positive_amount
            CHECK (amount > 0)
        ");

        DB::statement("
            ALTER TABLE wallet_transactions
            ADD CONSTRAINT chk_wallet_transaction_direction
            CHECK (
                (
                    transaction_type IN (
                        'booking_revenue',
                        'withdrawal_reversal',
                        'advertising_credit'
                    )
                    AND direction = 'credit'
                )
                OR
                (
                    transaction_type IN (
                        'commission',
                        'refund',
                        'withdrawal'
                    )
                    AND direction = 'debit'
                )
                OR transaction_type = 'adjustment'
            )
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallet_transactions');
    }
};
