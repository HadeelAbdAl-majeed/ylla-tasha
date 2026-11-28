<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\Builder;

class Favorite extends Model
{
    use HasFactory;

    protected $guarded = ['*'];

    const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function favoritable(): MorphTo
    {
        return $this->morphTo();
    }

    public function scopeBusinesses(Builder $query): Builder
    {
        return $query->where('favoritable_type', 'business');
    }

    public function scopeServices(Builder $query): Builder
    {
        return $query->where('favoritable_type', 'service');
    }

    public function scopeTrips(Builder $query): Builder
    {
        return $query->where('favoritable_type', 'trip');
    }

    public function scopeOfType(
        Builder $query,
        string $type
    ): Builder {
        return $query->where('favoritable_type', $type);
    }
}
