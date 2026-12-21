<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Laravel\Sanctum\HasApiTokens;


class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'first_name',
        'last_name',
        'email',
        'phone',
        'password',
        'avatar',
        'date_of_birth',
        'bio',
        'preferences',
        'preferred_language',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'date_of_birth' => 'date',
            'preferences' => 'array',
            'password' => 'hashed',
        ];
    }

    public function businesses(): HasMany
    {
        return $this->hasMany(Business::class, 'owner_id');
    }

    public function verificationRequests(): HasMany
    {
        return $this->hasMany(VerificationRequest::class, 'user_id');
    }

    public function reviewedVerificationRequests(): HasMany
    {
        return $this->hasMany(VerificationRequest::class, 'reviewed_by');
    }

    public function reviewedAdvertisements(): HasMany
    {
        return $this->hasMany(Advertisement::class, 'reviewed_by');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function processedRefunds(): HasMany
    {
        return $this->hasMany(Refund::class, 'processed_by');
    }

    public function reviewedWithdrawals(): HasMany
    {
        return $this->hasMany(Withdrawal::class, 'reviewed_by');
    }

    public function organizedTrips(): HasMany
    {
        return $this->hasMany(Trip::class, 'organizer_id');
    }

    public function tripParticipants(): HasMany
    {
        return $this->hasMany(TripParticipant::class);
    }

    public function requestedTrips(): BelongsToMany
    {
        return $this->belongsToMany(
            Trip::class,
            'trip_participants',
            'user_id',
            'trip_id'
        )
            ->withPivot([
                'id',
                'status',
                'message',
                'responded_at',
            ])
            ->withTimestamps();
    }

    public function joinedTrips(): BelongsToMany
    {
        return $this->requestedTrips()
            ->wherePivot('status', 'accepted');
    }

    public function pendingTrips(): BelongsToMany
    {
        return $this->requestedTrips()
            ->wherePivot('status', 'pending');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function submittedReports(): HasMany
    {
        return $this->hasMany(Report::class, 'reporter_id');
    }

    public function reviewedReports(): HasMany
    {
        return $this->hasMany(Report::class, 'reviewed_by');
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(Report::class, 'reportable');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function aiPlans(): HasMany
    {
        return $this->hasMany(AiPlan::class);
    }
}
