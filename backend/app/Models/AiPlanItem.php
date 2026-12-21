<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;

class AiPlanItem extends Model
{
    use HasFactory;

    protected $guarded = ['*'];

    protected function casts(): array
    {
        return [
            'estimated_cost' => 'decimal:3',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'sort_order' => 'integer',
        ];
    }

    public function aiPlan(): BelongsTo
    {
        return $this->belongsTo(AiPlan::class);
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }

    public function alternativeTo(): BelongsTo
    {
        return $this->belongsTo(
            AiPlanItem::class,
            'alternative_to_id'
        );
    }

    public function alternatives(): HasMany
    {
        return $this->hasMany(
            AiPlanItem::class,
            'alternative_to_id'
        );
    }

    public function scopePrimary(Builder $query): Builder
    {
        return $query->whereNull('alternative_to_id');
    }

    public function scopeAlternatives(Builder $query): Builder
    {
        return $query->whereNotNull('alternative_to_id');
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')
            ->orderBy('id');
    }

    public function scopeFree(Builder $query): Builder
    {
        return $query->where('estimated_cost', 0);
    }

    public function scopeWithOffer(Builder $query): Builder
    {
        return $query->whereNotNull('offer_id');
    }

    protected function isPrimary(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->alternative_to_id === null
        );
    }

    protected function isAlternative(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->alternative_to_id !== null
        );
    }

    protected function isFree(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->estimated_cost === '0.000'
        );
    }

    protected function hasOffer(): Attribute
    {
        return Attribute::make(
            get: fn (): bool =>
                $this->offer_id !== null
        );
    }

    protected function durationMinutes(): Attribute
    {
        return Attribute::make(
            get: function (): ?int {
                if (
                    $this->starts_at === null ||
                    $this->ends_at === null
                ) {
                    return null;
                }

                return (int) $this->starts_at
                    ->diffInMinutes($this->ends_at);
            }
        );
    }
}