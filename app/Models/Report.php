<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;

class Report extends Model
{
    use HasFactory;

    protected $fillable = [
        'reason',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'resolved_at' => 'datetime',
        ];
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function reportable(): MorphTo
    {
        return $this->morphTo();
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeReviewing(Builder $query): Builder
    {
        return $query->where('status', 'reviewing');
    }

    public function scopeResolved(Builder $query): Builder
    {
        return $query->where('status', 'resolved');
    }

    public function scopeDismissed(Builder $query): Builder
    {
        return $query->where('status', 'dismissed');
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'pending',
            'reviewing',
        ]);
    }

    public function scopeClosed(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'resolved',
            'dismissed',
        ]);
    }

    public function scopeOfType(
        Builder $query,
        string $type
    ): Builder {
        return $query->where('reportable_type', $type);
    }

    protected function isOpen(): Attribute
    {
        return Attribute::make(
            get: fn (): bool => in_array(
                $this->status,
                ['pending', 'reviewing'],
                true
            ),
        );
    }

    protected function isClosed(): Attribute
    {
        return Attribute::make(
            get: fn (): bool => in_array(
                $this->status,
                ['resolved', 'dismissed'],
                true
            ),
        );
    }

    protected function isAssigned(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->reviewed_by !== null,
        );
    }
}
