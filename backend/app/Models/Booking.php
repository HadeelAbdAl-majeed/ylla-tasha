<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Booking extends Model
{
    use HasFactory;

    protected $fillable = [
        'availability_slot_id',
        'offer_id',
        'quantity',
    ];

    protected $hidden = [
        'qr_token_hash',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price' => 'decimal:3',
            'subtotal' => 'decimal:3',
            'discount_amount' => 'decimal:3',
            'total_amount' => 'decimal:3',
            'commission_rate' => 'decimal:2',
            'commission_amount' => 'decimal:3',
            'deposit_amount' => 'decimal:3',
            'cancellation_policy_snapshot' => 'array',
            'expires_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'checked_in_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function availabilitySlot(): BelongsTo
    {
        return $this->belongsTo(AvailabilitySlot::class);
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }

    public function scopeConfirmed(Builder $query): Builder
    {
        return $query->where('status', 'confirmed');
    }

    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', 'completed');
    }

    public function scopePendingPayment(Builder $query): Builder
    {
        return $query->where('status', 'pending_payment');
    }

    public function scopeExpiredPending(Builder $query): Builder
    {
        return $query->where('status', 'pending_payment')
            ->where('expires_at', '<=', now());
    }

    public function scopeOccupyingCapacity(Builder $query): Builder
    {
        $now = now();

        return $query->where(function (Builder $query) use ($now) {
            $query->whereIn('status', [
                'confirmed',
                'completed',
                'no_show',
            ])
                ->orWhere(function (Builder $query) use ($now) {
                    $query->where('status', 'pending_payment')
                        ->where('expires_at', '>', $now);
                });
        });
    }

    protected function isExpired(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'expired'
                || (
                    $this->status === 'pending_payment'
                    && $this->expires_at !== null
                    && $this->expires_at->lte(now())
                ),
        );
    }

    protected function isCheckedIn(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => $this->checked_in_at !== null,
        );
    }

    protected function requiresOnlinePayment(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            in_array($this->payment_type, [
                'full_payment',
                'deposit',
            ], true)
                && $this->total_amount !== null
                && $this->total_amount > 0,
        );
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}
