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
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->restrictOnDelete();
            $table->foreignId('subscription_id')->nullable()->constrained('subscriptions')->restrictOnDelete();
            $table->foreignId('advertisement_id')->nullable()->constrained('advertisements')->restrictOnDelete();
            $table->decimal('amount', 12, 3);
            $table->char('currency', 3)->default('JOD');
            $table->enum('payment_method', [
                'card',
                'cash',
                'wallet',
                'bank_transfer'
            ]);
            $table->enum('provider', [
                'stripe',
                'manual'
            ]);
            $table->string('provider_reference', 255)->nullable()->unique();
            $table->string('idempotency_key', 100)->unique();
            $table->enum('status', [
                'pending',
                'paid',
                'failed',
                'cancelled',
                'partially_refunded',
                'refunded'
            ])->default('pending');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status']);
            $table->index(['booking_id', 'status']);
            $table->index(['subscription_id', 'status']);
            $table->index(['advertisement_id', 'status']);
            $table->index(['status', 'paid_at']);
        });

        DB::statement("
            ALTER TABLE payments
            ADD CONSTRAINT chk_payments_single_target
            CHECK (
                (booking_id IS NOT NULL) +
                (subscription_id IS NOT NULL) +
                (advertisement_id IS NOT NULL) = 1
            )
        ");

        DB::statement("
            ALTER TABLE payments
            ADD CONSTRAINT chk_payments_positive_amount
            CHECK (amount > 0)
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
