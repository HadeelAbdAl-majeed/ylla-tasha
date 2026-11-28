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
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('availability_slot_id')->constrained('availability_slots')->restrictOnDelete();
            $table->foreignId('offer_id')->nullable()->constrained('offers')->restrictOnDelete();
            $table->string('booking_number', 50)->unique();
            $table->unsignedInteger('quantity');
            $table->decimal('unit_price', 12, 3);
            $table->decimal('subtotal', 12, 3);
            $table->decimal('discount_amount', 12, 3)->default(0);
            $table->decimal('total_amount', 12, 3);
            $table->decimal('commission_rate', 5, 2);
            $table->decimal('commission_amount', 12, 3);
            $table->enum('payment_type', [
                'full_payment',
                'deposit',
                'pay_on_arrival',
                'free_reservation'
            ]);
            $table->decimal('deposit_amount', 12, 3)->nullable();
            $table->char('currency', 3)->default('JOD');
            $table->json('cancellation_policy_snapshot')->nullable();
            $table->enum('status', [
                'pending_payment',
                'confirmed',
                'completed',
                'cancelled',
                'expired',
                'no_show'
            ])->default('pending_payment');
            $table->string('qr_token_hash', 64)->nullable()->unique();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('checked_in_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->timestamps();
            $table->index([
                'availability_slot_id',
                'status',
                'expires_at'
            ]);
            $table->index([
                'user_id',
                'status'
            ]);
            $table->index([
                'status',
                'expires_at'
            ]);
            $table->index([
                'offer_id',
                'status'
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
