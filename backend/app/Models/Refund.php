<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Refund extends Model
{
    use HasFactory;

    protected $guarded = ['*'];

    protected $hidden = [
        'provider_reference',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:3',
            'refunded_at' => 'datetime',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function processor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeProcessing(Builder $query): Builder
    {
        return $query->where('status', 'processing');
    }

    public function scopeSuccessful(Builder $query): Builder
    {
        return $query->where('status', 'refunded');
    }

    public function scopeFailed(Builder $query): Builder
    {
        return $query->where('status', 'failed');
    }

    public function scopeReserved(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'pending',
            'processing',
        ]);
    }

    protected function isSuccessful(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => $this->status === 'refunded',
        );
    }

    protected function isAutomatic(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'refunded'
                && $this->processed_by === null,
        );
    }

    protected function isReserved(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => in_array(
                $this->status,
                ['pending', 'processing'],
                true
            ),
        );
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }
}
