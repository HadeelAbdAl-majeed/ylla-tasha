<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;

class Trip extends Model
{
    use HasFactory;

    protected $fillable = [
        'location_id',
        'category_id',
        'business_id',
        'title',
        'description',
        'meeting_point',
        'starts_at',
        'ends_at',
        'max_participants',
        'estimated_cost',
        'audience',
        'min_age',
        'max_age',
        'cost_basis',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'max_participants' => 'integer',
            'min_age' => 'integer',
            'max_age' => 'integer',
            'estimated_cost' => 'decimal:3',
        ];
    }

    public function organizer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'organizer_id');
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }


    public function participants(): HasMany
    {
        return $this->hasMany(TripParticipant::class);
    }

    public function acceptedParticipants(): HasMany
    {
        return $this->hasMany(TripParticipant::class)->accepted();
    }

    public function pendingParticipants(): HasMany
    {
        return $this->hasMany(TripParticipant::class)->pending();
    }

    public function participantUsers(): BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            'trip_participants',
            'trip_id',
            'user_id'
        )
            ->withPivot([
                'id',
                'status',
                'message',
                'responded_at',
            ])
            ->withTimestamps();
    }

    public function acceptedUsers(): BelongsToMany
    {
        return $this->participantUsers()->wherePivot('status', 'accepted');
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->where('status', 'open');
    }

    public function scopeFull(Builder $query): Builder
    {
        return $query->where('status', 'full');
    }

    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', 'completed');
    }

    public function scopeCancelled(Builder $query): Builder
    {
        return $query->where('status', 'cancelled');
    }

    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where('starts_at', '>', now());
    }

    public function scopeDiscoverable(Builder $query): Builder
    {
        return $query->open()->upcoming();
    }

    public function scopeInLocation(
        Builder $query,
        int $locationId
    ): Builder {
        return $query->where('location_id', $locationId);
    }

    public function scopeWithinBudget(
        Builder $query,
        string $budget
    ): Builder {
        return $query->where('estimated_cost', '<=', $budget);
    }

    protected function remainingSeats(): Attribute
    {
        return Attribute::make(
            get: function (): int {
                $acceptedCount =
                    $this->accepted_participants_count
                    ?? $this->acceptedParticipants()->count();

                return max(
                    0,
                    $this->max_participants - $acceptedCount
                );
            },
        );
    }

    protected function hasAvailableSeats(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->remaining_seats > 0,
        );
    }

    protected function isOpen(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'open',
        );
    }

    protected function hasStarted(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->starts_at !== null
                && $this->starts_at->lte(now()),
        );
    }

    protected function isFree(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->estimated_cost !== null
                && $this->estimated_cost === '0.000',
        );
    }

    protected function isJoinable(): Attribute
    {
        return Attribute::make(
            get: fn(): bool =>
            $this->status === 'open'
                && $this->starts_at !== null
                && $this->starts_at->isFuture(),
        );
    }

    protected function durationMinutes(): Attribute
    {
        return Attribute::make(
            get: fn(): ?int =>
            $this->starts_at !== null
                && $this->ends_at !== null
                ? (int) $this->starts_at
                    ->diffInMinutes($this->ends_at)
                : null,
        );
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(Report::class, 'reportable');
    }

    public function media(): MorphMany
    {
        return $this->morphMany(Media::class, 'mediable');
    }

    public function primaryMedia(): MorphOne
    {
        return $this->morphOne(
            Media::class,
            'mediable'
        )
            ->where('is_primary', true)
            ->where('media_type', 'image');
    }

    public function favorites(): MorphMany
    {
        return $this->morphMany(Favorite::class,'favoritable');
    }
}
