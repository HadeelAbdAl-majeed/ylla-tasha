<?php

namespace Database\Seeders;

use App\Models\AvailabilitySlot;
use App\Models\Booking;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DemoBookingSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local', 'testing')) {
            return;
        }

        $services = Service::query()
            ->where('status', 'active')
            ->where('is_bookable', true)
            ->whereHas('business', function ($query) {
                $query->where('status', 'active')
                    ->where('verification_status', 'approved');
            })
            ->whereHas('business.owner', function ($query) {
                $query->where('email', 'like', 'owner%@yllatasha.test');
            })
            ->orderBy('id')
            ->get();

        $customers = User::query()
            ->where('role', 'customer')
            ->where('status', 'active')
            ->where('owner_status', 'not_applied')
            ->where('email', 'like', 'customer%@yllatasha.test')
            ->whereNotNull('email_verified_at')
            ->orderBy('id')
            ->get();

        if ($services->isEmpty() || $customers->isEmpty()) {
            throw new \RuntimeException(
                'Run DemoUserSeeder and DemoBusinessSeeder first.'
            );
        }

        $scenarios = [
            ['status' => 'completed', 'days' => -20],
            ['status' => 'no_show', 'days' => -10],
            ['status' => 'expired', 'days' => -5],
            ['status' => 'cancelled', 'days' => 2],
            ['status' => 'confirmed', 'days' => 5],
            ['status' => 'pending_payment', 'days' => 7],
        ];

        DB::transaction(function () use (
            $services,
            $customers,
            $scenarios
        ) {
            foreach ($services as $serviceIndex => $service) {

                foreach ($scenarios as $index => $scenario) {

                    $status = $scenario['status'];

                    $bookingNumber = sprintf(
                        'DEMO-%06d-%02d',
                        $service->id,
                        $index + 1
                    );

                    if (
                        Booking::where(
                            'booking_number',
                            $bookingNumber
                        )->exists()
                    ) {
                        continue;
                    }

                    $startsAt = now()
                        ->startOfDay()
                        ->addDays($scenario['days'])
                        ->setHour(10);

                    $endsAt = $startsAt->copy()->addHours(
                        $service->pricing_unit === 'per_night'
                            ? 24
                            : 2
                    );

                    $slot = AvailabilitySlot::firstOrCreate(
                        [
                            'service_id' => $service->id,
                            'starts_at' => $startsAt,
                            'ends_at' => $endsAt,
                        ],
                        [
                            'capacity' => $service->capacity ?? 10,
                            'price_override' => null,
                            'status' => $endsAt->isPast()
                                ? 'closed'
                                : 'available',
                        ]
                    );

                    $customer = $customers[
                        ($serviceIndex + $index)
                        % $customers->count()
                    ];

                    $quantity = 1;

                    $unitPrice = $slot->price_override
                        ?? $service->price;

                    $subtotal = bcmul(
                        (string) $unitPrice,
                        (string) $quantity,
                        3
                    );

                    $discountAmount = '0.000';

                    $totalAmount = bcsub(
                        $subtotal,
                        $discountAmount,
                        3
                    );

                    $commissionRate = '10.00';

                    $commissionAmount = bcdiv(
                        bcmul(
                            $totalAmount,
                            $commissionRate,
                            5
                        ),
                        '100',
                        3
                    );

                    $createdAt = $startsAt
                        ->copy()
                        ->subDays(2);

                    if ($createdAt->isFuture()) {
                        $createdAt = now()->subMinutes(5);
                    }

                    $wasConfirmed = in_array($status, [
                        'confirmed',
                        'completed',
                        'no_show',
                    ], true);

                    Booking::create([
                        'user_id' => $customer->id,
                        'availability_slot_id' => $slot->id,
                        'offer_id' => null,

                        'booking_number' => $bookingNumber,

                        'quantity' => $quantity,
                        'unit_price' => $unitPrice,
                        'subtotal' => $subtotal,
                        'discount_amount' => $discountAmount,
                        'total_amount' => $totalAmount,

                        'commission_rate' => $commissionRate,
                        'commission_amount' => $commissionAmount,

                        'payment_type' => 'full_payment',
                        'deposit_amount' => null,
                        'currency' => 'JOD',

                        'cancellation_policy_snapshot' => null,

                        'status' => $status,
                        'qr_token_hash' => null,

                        'expires_at' => in_array($status, [
                            'pending_payment',
                            'expired',
                        ], true)
                            ? $createdAt->copy()->addMinutes(15)
                            : null,

                        'confirmed_at' => $wasConfirmed
                            ? $createdAt->copy()->addMinute()
                            : null,

                        'checked_in_at' => $status === 'completed'
                            ? $startsAt->copy()
                            : null,

                        'completed_at' => $status === 'completed'
                            ? $endsAt->copy()
                            : null,

                        'cancelled_at' => $status === 'cancelled'
                            ? now()
                            : null,

                        'cancellation_reason' => $status === 'cancelled'
                            ? 'Demo customer cancellation.'
                            : null,

                        'created_at' => $createdAt,
                        'updated_at' => now(),
                    ]);
                }
            }
        });
    }
}