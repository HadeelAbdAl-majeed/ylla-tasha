<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    use HasFactory;

    protected $guarded = ['*'];

    protected $hidden = [
        'idempotency_key',
        'provider_reference',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:3',
            'paid_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function advertisement(): BelongsTo
    {
        return $this->belongsTo(Advertisement::class);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopePaid(Builder $query): Builder
    {
        return $query->where('status', 'paid');
    }

    public function scopeFailed(Builder $query): Builder
    {
        return $query->where('status', 'failed');
    }

    public function scopeSuccessful(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'paid',
            'partially_refunded',
            'refunded',
        ]);
    }

    public function scopeRefundable(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'paid',
            'partially_refunded',
        ]);
    }

    public function scopeByProvider(
        Builder $query,
        string $provider
    ): Builder {
        return $query->where('provider', $provider);
    }

    protected function isPaid(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => $this->status === 'paid',
        );
    }

    protected function isRefundable(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => in_array(
                $this->status,
                ['paid', 'partially_refunded'],
                true
            ),
        );
    }

    protected function targetType(): Attribute
    {
        return Attribute::make(
            get: fn(): ?string => match (true) {
                $this->booking_id !== null => 'booking',
                $this->subscription_id !== null => 'subscription',
                $this->advertisement_id !== null => 'advertisement',
                default => null,
            },
        );
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }
}
