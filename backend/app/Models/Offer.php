<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Offer extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_id',
        'title_en',
        'title_ar',
        'description_en',
        'description_ar',
        'offer_type',
        'discount_type',
        'discount_value',
        'starts_at',
        'ends_at',
        'minimum_quantity',
        'usage_limit',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'decimal:3',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'minimum_quantity' => 'integer',
            'usage_limit' => 'integer',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        $now = now();

        return $query->where('status', 'active')
            ->where('starts_at', '<=', $now)
            ->where('ends_at', '>', $now);
    }

    public function scopeForService(
        Builder $query,
        Service $service
    ): Builder {
        return $query
            ->where('business_id', $service->business_id)
            ->where(function (Builder $query) use ($service) {
                $query->whereNull('service_id')
                    ->orWhere('service_id', $service->id);
            });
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

    protected function isUnlimited(): Attribute
    {
        return Attribute::make(
            get: fn(): bool => $this->usage_limit === null,
        );
    }

    public function advertisements(): HasMany
    {
        return $this->hasMany(Advertisement::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function aiPlanItems(): HasMany
    {
        return $this->hasMany(AiPlanItem::class);
    }
}
