<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Business;
use App\Models\Service;
use App\Models\Booking;
use App\Models\VerificationRequest;
use App\Models\Withdrawal;
use App\Models\Report;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $statistics = [
            'total_users' => User::count(),
            'total_businesses' => Business::count(),
            'total_services' => Service::count(),
            'total_bookings' => Booking::count(),
        ];

        $bookingStatuses = [
            'pending_payment',
            'confirmed',
            'completed',
            'cancelled',
            'expired',
            'no_show',
        ];

        $statusCounts = Booking::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $bookingStatus = [];

        foreach ($bookingStatuses as $status) {
            $bookingStatus[$status] =
                (int) ($statusCounts[$status] ?? 0);
        }

        $startDate = now()->subDays(29)->startOfDay();
        $endDate = now()->endOfDay();

        $dailyBookings = Booking::query()
            ->whereBetween('created_at', [
                $startDate,
                $endDate,
            ])
            ->selectRaw('DATE(created_at) as date, COUNT(*) as total')
            ->groupByRaw('DATE(created_at)')
            ->orderBy('date')
            ->pluck('total', 'date');

        $bookingActivity = [];

        for ($i = 0; $i < 30; $i++) {

            $date = $startDate->copy()->addDays($i);

            $bookingActivity[] = [
                'date' => $date->format('Y-m-d'),
                'label' => $date->format('M d'),
                'total' => (int) (
                    $dailyBookings[$date->format('Y-m-d')] ?? 0
                ),
            ];
        }

        $recentBookings = Booking::with([
                'user',
                'availabilitySlot.service.business',
            ])
            ->latest('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(function (Booking $booking) {

                return [
                    'id' => $booking->id,

                    'booking_number' =>
                        $booking->booking_number,

                    'customer' => trim(
                        ($booking->user?->first_name ?? '') . ' ' .
                        ($booking->user?->last_name ?? '')
                    ),

                    'business' =>
                        $booking->availabilitySlot
                            ?->service
                            ?->business
                            ?->name_en,

                    'service' =>
                        $booking->availabilitySlot
                            ?->service
                            ?->name_en,

                    'amount' => $booking->total_amount,

                    'currency' => $booking->currency,

                    'status' => $booking->status,

                    'date' => $booking->created_at
                        ?->format('M d, Y'),
                ];
            });

        return response()->json([
            'success' => true,

            'data' => [
                'statistics' => $statistics,
                'action_queue' => [
                    'verification_requests' => VerificationRequest::where('status', 'pending')->count(),
                    'withdrawals' => Withdrawal::where('status', 'pending')->count(),
                    'reports' => Report::whereIn('status', ['pending', 'reviewing'])->count(),
                ],
                'booking_status' => $bookingStatus,
                'booking_activity' => $bookingActivity,
                'recent_bookings' => $recentBookings,
            ],
        ]);
    }
}
