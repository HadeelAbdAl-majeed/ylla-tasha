<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;

class WalletTransaction extends Model
{
    use HasFactory;

    const UPDATED_AT = null;

    protected $guarded = ['*'];

    protected $hidden = [
        'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:3',
            'available_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function refund(): BelongsTo
    {
        return $this->belongsTo(Refund::class);
    }

    public function withdrawal(): BelongsTo
    {
        return $this->belongsTo(Withdrawal::class);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('status', 'available');
    }

    public function scopeReversed(Builder $query): Builder
    {
        return $query->where('status', 'reversed');
    }

    public function scopeCredits(Builder $query): Builder
    {
        return $query->where('direction', 'credit');
    }

    public function scopeDebits(Builder $query): Builder
    {
        return $query->where('direction', 'debit');
    }

    public function scopeOfType(
        Builder $query,
        string $type
    ): Builder {
        return $query->where('transaction_type', $type);
    }

    public function scopeInCurrency(
        Builder $query,
        string $currency = 'JOD'
    ): Builder {
        return $query->where('currency', $currency);
    }

    public function scopeCashTransactions(
        Builder $query
    ): Builder {
        return $query->where(
            'transaction_type',
            '!=',
            'advertising_credit'
        );
    }

    public function scopeDueForSettlement(
        Builder $query
    ): Builder {
        return $query->pending()
            ->whereNotNull('available_at')
            ->where('available_at', '<=', now());
    }

    protected function isCredit(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->direction === 'credit',
        );
    }

    protected function isDebit(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->direction === 'debit',
        );
    }

    protected function isAvailable(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->status === 'available',
        );
    }

    protected function isAdvertisingCredit(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->transaction_type === 'advertising_credit',
        );
    }

    protected function signedAmount(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->amount === null
                ? null
                : (
                    $this->direction === 'debit'
                        ? '-' . $this->amount
                        : $this->amount
                ),
        );
    }
}
