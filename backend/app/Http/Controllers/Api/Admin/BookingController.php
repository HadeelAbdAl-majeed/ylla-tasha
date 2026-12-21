<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BookingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:200',

            'status' => 'nullable|in:pending_payment,confirmed,completed,cancelled,expired,no_show',

            'payment_type' => 'nullable|in:full_payment,deposit,pay_on_arrival,free_reservation',

            'date_from' => 'nullable|date_format:Y-m-d',

            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                ...($request->filled('date_from')
                    ? ['after_or_equal:date_from']
                    : []),
            ],

            'page' => 'nullable|integer|min:1',
        ]);

        $query = Booking::query()->with([
            'user' => fn ($q) => $q->withTrashed()
                ->select('id', 'first_name', 'last_name', 'email'),

            'availabilitySlot:id,service_id,starts_at,ends_at',

            'availabilitySlot.service' => fn ($q) => $q->withTrashed()
                ->select('id', 'business_id', 'name_en'),

            'availabilitySlot.service.business' => fn ($q) => $q->withTrashed()
                ->select('id', 'name_en'),
        ]);

        // Search

        if ($request->filled('search')) {

            $search = $validated['search'];

            $query->where(function ($q) use ($search) {

                $q->where(
                    'booking_number',
                    'like',
                    "%{$search}%"
                )

                ->orWhereHas('user', function ($userQuery) use ($search) {

                    $userQuery->withTrashed()
                        ->where(function ($q) use ($search) {
                            $q->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        });

                })

                ->orWhereHas('availabilitySlot.service', function ($serviceQuery) use ($search) {

                    $serviceQuery->withTrashed()
                        ->where('name_en', 'like', "%{$search}%");

                })

                ->orWhereHas('availabilitySlot.service', function ($serviceQuery) use ($search) {

                    $serviceQuery->withTrashed()
                        ->whereHas('business', function ($businessQuery) use ($search) {

                            $businessQuery->withTrashed()
                                ->where('name_en', 'like', "%{$search}%");

                        });

                });

            });
        }

        // Filters

        foreach (['status', 'payment_type'] as $filter) {

            if ($request->filled($filter)) {

                $query->where(
                    $filter,
                    $validated[$filter]
                );
            }
        }

        if ($request->filled('date_from')) {

            $query->whereDate(
                'created_at',
                '>=',
                $validated['date_from']
            );
        }

        if ($request->filled('date_to')) {

            $query->whereDate(
                'created_at',
                '<=',
                $validated['date_to']
            );
        }

        $bookings = $query
            ->latest('id')
            ->paginate(10);

        // Statistics

        $statistics = [
            'total' => Booking::count(),

            'confirmed' => Booking::where(
                'status',
                'confirmed'
            )->count(),

            'completed' => Booking::where(
                'status',
                'completed'
            )->count(),

            'pending_payment' => Booking::where(
                'status',
                'pending_payment'
            )->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => $bookings,
            'statistics' => $statistics,
        ]);
    }

    public function show(Booking $booking): JsonResponse
    {
        $booking->load([

            'user' => fn ($q) => $q->withTrashed()
                ->select(
                    'id',
                    'first_name',
                    'last_name',
                    'email',
                    'phone'
                ),

            'availabilitySlot:id,service_id,starts_at,ends_at,capacity,status',

            'availabilitySlot.service' => fn ($q) => $q->withTrashed()
                ->select(
                    'id',
                    'business_id',
                    'name_en',
                    'type',
                    'pricing_unit'
                ),

            'availabilitySlot.service.business' => fn ($q) => $q->withTrashed()
                ->select('id', 'name_en'),

            'offer:id,title_en',
        ]);

        return response()->json([
            'success' => true,
            'data' => $booking,
        ]);
    }
}

