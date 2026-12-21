<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;

class Service extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'category_id',
        'name_en',
        'name_ar',
        'description_en',
        'description_ar',
        'type',
        'price',
        'pricing_unit',
        'payment_type',
        'deposit_amount',
        'duration_minutes',
        'capacity',
        'minimum_notice_minutes',
        'environment',
        'cancellation_policy',
        'is_bookable',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:3',
            'deposit_amount' => 'decimal:3',
            'duration_minutes' => 'integer',
            'capacity' => 'integer',
            'minimum_notice_minutes' => 'integer',
            'cancellation_policy' => 'array',
            'is_bookable' => 'boolean',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function publishedReviews(): HasMany
    {
        return $this->hasMany(Review::class)->published();
    }

    protected function averageRating(): Attribute
    {
        return Attribute::make(
            get: function (): ?float {
                $attributes = $this->getAttributes();

                $average = array_key_exists(
                    'published_reviews_avg_rating',
                    $attributes
                )
                    ? $attributes['published_reviews_avg_rating']
                    : $this->publishedReviews()->avg('rating');

                return $average === null
                    ? null
                    : round((float) $average, 2);
            },
        );
    }

    protected function reviewsCount(): Attribute
    {
        return Attribute::make(
            get: fn(): int =>
            (int) (
                $this->published_reviews_count
                ?? $this->publishedReviews()->count()
            ),
        );
    }

    public function media(): MorphMany
    {
        return $this->morphMany(Media::class, 'mediable');
    }

    public function primaryMedia(): MorphOne
    {
        return $this->morphOne(Media::class, 'mediable')
            ->where('is_primary', true)
            ->where('media_type', 'image');
    }

    public function favorites(): MorphMany
    {
        return $this->morphMany(Favorite::class, 'favoritable');
    }

    public function aiPlanItems(): HasMany
    {
        return $this->hasMany(AiPlanItem::class);
    }
}
