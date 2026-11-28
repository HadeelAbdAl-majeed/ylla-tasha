<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Withdrawal extends Model
{
    use HasFactory;

    protected $guarded = ['*'];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:3',
            'processed_at' => 'datetime',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', 'approved');
    }

    public function scopeProcessing(Builder $query): Builder
    {
        return $query->where('status', 'processing');
    }

    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', 'completed');
    }

    public function scopeReserved(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'pending',
            'approved',
            'processing',
        ]);
    }

    public function scopeUnsuccessful(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'rejected',
            'failed',
            'cancelled',
        ]);
    }

    protected function isCompleted(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'completed',
        );
    }

    protected function isReserved(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => in_array(
                $this->status,
                ['pending', 'approved', 'processing'],
                true
            ),
        );
    }

    protected function isCancellable(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'pending',
        );
    }

    protected function isFinalized(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => in_array(
                $this->status,
                ['completed', 'rejected', 'failed', 'cancelled'],
                true
            ),
        );
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }
}
