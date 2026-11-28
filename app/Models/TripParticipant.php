<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;

class TripParticipant extends Model
{
    use HasFactory;

    protected $fillable = [
        'message',
    ];

    protected function casts(): array
    {
        return [
            'responded_at' => 'datetime',
        ];
    }

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeAccepted(Builder $query): Builder
    {
        return $query->where('status', 'accepted');
    }

    public function scopeRejected(Builder $query): Builder
    {
        return $query->where('status', 'rejected');
    }

    public function scopeWithdrawn(Builder $query): Builder
    {
        return $query->where('status', 'withdrawn');
    }

    protected function isPending(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->status === 'pending',
        );
    }

    protected function isAccepted(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->status === 'accepted',
        );
    }

    protected function hasResponded(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->responded_at !== null,
        );
    }

    protected function isWithdrawable(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                in_array(
                    $this->status,
                    ['pending', 'accepted'],
                    true
                ),
        );
    }
}
