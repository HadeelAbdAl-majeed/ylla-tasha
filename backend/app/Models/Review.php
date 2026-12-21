<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'rating',
        'comment',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'replied_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }

    public function scopeHidden(Builder $query): Builder
    {
        return $query->where('status', 'hidden');
    }

    public function scopeRemoved(Builder $query): Builder
    {
        return $query->where('status', 'removed');
    }

    public function scopePositive(Builder $query): Builder
    {
        return $query->where('rating', '>=', 4);
    }

    public function scopeNegative(Builder $query): Builder
    {
        return $query->where('rating', '<=', 2);
    }

    public function scopeWithReply(Builder $query): Builder
    {
        return $query->whereNotNull('owner_reply');
    }

    public function scopeWithoutReply(Builder $query): Builder
    {
        return $query->whereNull('owner_reply');
    }

    protected function isPublished(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'published',
        );
    }

    protected function hasOwnerReply(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->owner_reply !== null,
        );
    }

    protected function ratingPercentage(): Attribute
    {
        return Attribute::make(
            get: fn(): ?int =>
            $this->rating === null
                ? null
                : $this->rating * 20,
        );
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(Report::class, 'reportable');
    }

    public function media(): MorphMany
    {
        return $this->morphMany(Media::class,'mediable');
    }
}
