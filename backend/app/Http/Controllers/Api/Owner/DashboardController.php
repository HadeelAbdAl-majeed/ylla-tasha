<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\Business;
use App\Models\Service;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Database\Eloquent\Builder;

class DashboardController extends Controller
{
    // Display statistics for the authenticated owner's businesses
    public function index(Request $request): JsonResponse
    {
        $ownerId = $request->user()->id;

        // Scope every query to the authenticated owner
        $businesses = Business::query()
            ->where('owner_id', $ownerId);

        $services = Service::query()
            ->whereHas('business', function (Builder $query) use ($ownerId) {
                $query->where('owner_id', $ownerId);
            });

        $bookings = Booking::query()
            ->whereHas(
                'availabilitySlot.service.business',
                function (Builder $query) use ($ownerId) {
                    $query->where('owner_id', $ownerId);
                }
            );

        // Calculate business statistics
        $businessStatistics = [
            'total' => (clone $businesses)->count(),
            'active' => (clone $businesses)
                ->where('status', 'active')->count(),
            'verified' => (clone $businesses)
                ->where('verification_status', 'approved')->count(),
            'pending_verification' => (clone $businesses)
                ->where('verification_status', 'pending')->count(),
        ];

        // Calculate service statistics
        $serviceStatistics = [
            'total' => (clone $services)->count(),
            'active' => (clone $services)
                ->where('status', 'active')->count(),
            'bookable' => (clone $services)
                ->where('status', 'active')
                ->where('is_bookable', true)
                ->count(),
        ];

        // Calculate booking statistics
        $bookingStatistics = [
            'total' => (clone $bookings)->count(),
            'confirmed' => (clone $bookings)
                ->where('status', 'confirmed')->count(),
            'completed' => (clone $bookings)
                ->where('status', 'completed')->count(),
            'cancelled' => (clone $bookings)
                ->where('status', 'cancelled')->count(),
            'pending_payment' => (clone $bookings)
                ->where('status', 'pending_payment')->count(),
        ];

        // Count booking creation activity in Jordan local calendar days.
        $today = now('Asia/Amman')->startOfDay();
        $activity = [];
        for ($offset = 29; $offset >= 0; $offset--) {
            $day = $today->copy()->subDays($offset);
            $activity[] = [
                'date' => $day->toDateString(),
                'count' => (clone $bookings)
                    ->where('created_at', '>=', $day->copy()->utc())
                    ->where('created_at', '<', $day->copy()->addDay()->utc())
                    ->count(),
            ];
        }
        $bookingStatistics['expired'] = (clone $bookings)->where('status', 'expired')->count();
        $bookingStatistics['no_show'] = (clone $bookings)->where('status', 'no_show')->count();

        // Load the owner's recent businesses
        $recentBusinesses = (clone $businesses)
            ->select([
                'id',
                'name_en',
                'name_ar',
                'status',
                'verification_status',
                'created_at',
            ])
            ->withCount('services')
            ->latest('id')
            ->limit(5)
            ->get();

        // Load recent bookings without sensitive customer information
        $recentBookings = (clone $bookings)
            ->select([
                'id',
                'booking_number',
                'availability_slot_id',
                'quantity',
                'total_amount',
                'status',
                'created_at',
            ])
            ->with([
                'availabilitySlot:id,service_id,starts_at,ends_at',
                'availabilitySlot.service:id,business_id,name_en,name_ar',
                'availabilitySlot.service.business:id,name_en,name_ar',
            ])
            ->latest('id')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'statistics' => [
                    'businesses' => $businessStatistics,
                    'services' => $serviceStatistics,
                    'bookings' => $bookingStatistics,
                ],
                'booking_activity' => $activity,
                'recent_businesses' => $recentBusinesses,
                'recent_bookings' => $recentBookings,
            ],
        ]);
    }
}