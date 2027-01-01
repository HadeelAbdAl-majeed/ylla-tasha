<?php

namespace App\Services\Customer;

use App\Models\{Booking, Payment, Refund, Trip, TripParticipant, LocalGuideRequest, User, Review, Report};
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Database-only customer activity. Model callbacks execute inside the existing
 * workflow transactions, so rolled-back operations do not publish activity.
 * No external notifications, user-supplied copy or payment details are stored.
 */
final class CustomerActivity
{
    public const TYPE = 'ylla.customer.activity.v1';

    public static function register(): void
    {
        Booking::created(fn (Booking $b) => self::booking($b));
        Booking::updated(function (Booking $b) {
            if ($b->wasChanged('status')) self::booking($b);
        });
        Payment::created(fn (Payment $p) => self::payment($p));
        Payment::updated(function (Payment $p) {
            if ($p->wasChanged('status')) self::payment($p);
        });
        Refund::created(fn (Refund $r) => self::refund($r));
        Refund::updated(function (Refund $r) {
            if ($r->wasChanged('status')) self::refund($r);
        });
        TripParticipant::created(function (TripParticipant $p) {
            if ($p->status === 'pending') self::to($p->trip?->organizer_id, 'outing_request', $p->trip_id);
        });
        TripParticipant::updated(function (TripParticipant $p) {
            if (!$p->wasChanged('status')) return;
            if (in_array($p->status, ['accepted', 'rejected'], true)) {
                self::to($p->user_id, 'outing_'.$p->status, $p->trip_id);
            } elseif ($p->status === 'withdrawn') {
                self::to($p->trip?->organizer_id, 'outing_withdrawn', $p->trip_id);
            }
        });
        // A private guide visit is confirmed only after its guide accepts it.
        LocalGuideRequest::created(function (LocalGuideRequest $visit) {
            if ($visit->status === 'pending') {
                self::to($visit->guide?->user_id, 'guide_request', $visit->id);
            }
        });
        LocalGuideRequest::updated(function (LocalGuideRequest $visit) {
            if (!$visit->wasChanged('status')) return;
            if (in_array($visit->status, ['accepted', 'rejected'], true)) {
                self::to($visit->user_id, 'guide_'.$visit->status, $visit->id);
            } elseif ($visit->status === 'withdrawn') {
                self::to($visit->guide?->user_id, 'guide_withdrawn', $visit->id);
            }
        });
        // Closing a trip also rejects pending requests in bulk. Publish one
        // closure notice per affected participant before that bulk update.
        Trip::updated(function (Trip $t) {
            if (!$t->wasChanged('status') || !in_array($t->status, ['cancelled', 'completed'], true)) return;
            $t->participants()->whereIn('status', ['pending', 'accepted'])
                ->select(['id', 'user_id', 'status'])->chunkById(100, function ($participants) use ($t) {
                    foreach ($participants as $p) {
                        $event = $t->status === 'completed' && $p->status === 'pending'
                            ? 'outing_closed' : 'outing_'.$t->status;
                        self::to($p->user_id, $event, $t->id);
                    }
                });
        });
        User::updated(function (User $u) {
            if ($u->wasChanged('owner_status') && $u->getOriginal('owner_status') === 'pending'
                && in_array($u->owner_status, ['approved', 'rejected'], true)) {
                self::to($u->id, 'owner_'.$u->owner_status, $u->id);
            }
        });
        Review::updated(function (Review $r) {
            if ($r->wasChanged('owner_reply') && filled($r->owner_reply) && $r->status === 'published') {
                self::to($r->user_id, 'review_reply', $r->id);
            }
        });
        Report::updated(function (Report $r) {
            if ($r->wasChanged('status') && in_array($r->status, ['reviewing', 'resolved', 'dismissed'], true)) {
                self::to($r->reporter_id, 'report_'.$r->status, $r->id);
            }
        });
    }

    private static function booking(Booking $b): void
    {
        if (in_array($b->status, ['confirmed', 'cancelled', 'completed', 'expired', 'no_show'], true)) {
            self::to($b->user_id, 'booking_'.$b->status, $b->id);
        }
    }

    private static function payment(Payment $p): void
    {
        if ($p->booking_id && $p->status === 'paid') {
            self::to($p->user_id, $p->provider === 'manual' ? 'payment_sandbox_paid' : 'payment_paid', $p->booking_id);
        }
    }

    private static function refund(Refund $r): void
    {
        if ($r->status !== 'refunded') return;
        $p = $r->payment;
        if ($p?->booking_id) {
            self::to($p->user_id, $p->provider === 'manual' ? 'payment_sandbox_refunded' : 'payment_refunded', $p->booking_id);
        }
    }

    private static function to(?int $userId, string $event, int $subjectId): void
    {
        if (!$userId || !$subjectId) return;
        $recipient = User::query()->whereKey($userId)->where('role', 'customer')->where('status', 'active')->first();
        if (!$recipient) return;
        $now = now();
        DB::table('notifications')->insert([
            'id' => (string) Str::uuid(),
            'type' => self::TYPE,
            'notifiable_type' => $recipient->getMorphClass(),
            'notifiable_id' => $recipient->getKey(),
            'data' => json_encode(['event' => $event, 'subject_id' => $subjectId], JSON_THROW_ON_ERROR),
            'read_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }
}
