<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AiPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'location_id',
        'plan_type',
        'prompt',
        'language',
        'budget',
        'participants_count',
        'transportation',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'budget' => 'decimal:3',
            'estimated_total' => 'decimal:3',
            'participants_count' => 'integer',
            'preferences_snapshot' => 'array',
            'weather_snapshot' => 'array',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_saved' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeGenerated(Builder $query): Builder
    {
        return $query->where('status', 'generated');
    }

    public function scopeFailed(Builder $query): Builder
    {
        return $query->where('status', 'failed');
    }

    public function scopeSaved(Builder $query): Builder
    {
        return $query->where('is_saved', true);
    }

    public function scopeBudgetChallenge(Builder $query): Builder
    {
        return $query->where('plan_type', 'budget_challenge');
    }

    public function scopeRealTimePlanner(Builder $query): Builder
    {
        return $query->where('plan_type', 'real_time_trip_planner');
    }

    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where('starts_at', '>', now());
    }

    protected function isGenerated(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => $this->status === 'generated'
        );
    }

    protected function isGuestPlan(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => $this->user_id === null
        );
    }

    protected function remainingBudget(): Attribute
    {
        return Attribute::make(
            get: function (): ?string {
                if (
                    $this->budget === null ||
                    $this->estimated_total === null
                ) {
                    return null;
                }

                return bcsub(
                    $this->budget,
                    $this->estimated_total,
                    3
                );
            }
        );
    }

    protected function isWithinBudget(): Attribute
    {
        return Attribute::make(
            get: function (): ?bool {
                if (
                    $this->budget === null ||
                    $this->estimated_total === null
                ) {
                    return null;
                }

                return bccomp(
                    $this->estimated_total,
                    $this->budget,
                    3
                ) <= 0;
            }
        );
    }

    protected function canBeSaved(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->user_id !== null &&
                $this->status === 'generated'
        );
    }

    public function items(): HasMany
    {
        return $this->hasMany(AiPlanItem::class);
    }

    public function primaryItems(): HasMany
    {
        return $this->hasMany(AiPlanItem::class)->primary()->ordered();
    }

    public function alternativeItems(): HasMany
    {
        return $this->hasMany(AiPlanItem::class)->alternatives()->ordered();
    }
}
