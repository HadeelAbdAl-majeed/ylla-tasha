<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;

class SubscriptionPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'name_en',
        'name_ar',
        'slug',
        'description_en',
        'description_ar',
        'monthly_price',
        'commission_rate',
        'advertising_credit',
        'features',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'monthly_price' => 'decimal:3',
            'commission_rate' => 'decimal:2',
            'advertising_credit' => 'decimal:3',
            'features' => 'array',
            'is_active' => 'boolean',
        ];
    }

    protected function isFree(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->monthly_price !== null
                && (float) $this->monthly_price === 0.0,
        );
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }
}
