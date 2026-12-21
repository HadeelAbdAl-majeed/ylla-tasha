<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Advertisement extends Model
{
    use HasFactory;

    protected $fillable = [
        'offer_id',
        'title_en',
        'title_ar',
        'type',
        'image_path',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:3',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'impressions' => 'integer',
            'clicks' => 'integer',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function scopeActive(Builder $query): Builder
    {
        $now = now();

        return $query->where('status', 'active')
            ->where('starts_at', '<=', $now)
            ->where('ends_at', '>', $now);
    }

    public function scopeOfType(
        Builder $query,
        string $type
    ): Builder {
        return $query->where('type', $type);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    protected function ctr(): Attribute
    {
        return Attribute::make(
            get: fn(): ?float => $this->impressions > 0
                ? round(
                    ($this->clicks / $this->impressions) * 100,
                    2
                )
                : null,
        );
    }

    protected function cpc(): Attribute
    {
        return Attribute::make(
            get: fn(): ?float => $this->clicks > 0
                ? round(
                    (float) $this->price / $this->clicks,
                    3
                )
                : null,
        );
    }

    protected function cpm(): Attribute
    {
        return Attribute::make(
            get: fn(): ?float => $this->impressions > 0
                ? round(
                    ((float) $this->price / $this->impressions) * 1000,
                    3
                )
                : null,
        );
    }

    protected function isValid(): Attribute
    {
        return Attribute::make(
            get: function (): bool {
                $now = now();

                return $this->status === 'active'
                    && $this->starts_at !== null
                    && $this->ends_at !== null
                    && $this->starts_at->lte($now)
                    && $this->ends_at->gt($now);
            },
        );
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
