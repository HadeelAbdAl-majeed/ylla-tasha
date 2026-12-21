<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\Booking\BookingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BookingController extends Controller
{
    public function __construct(
        private BookingService $service
    ) {}

    private function query(Request $request): Builder
    {
        return Booking::query()->whereHas(
            'availabilitySlot.service.business',
            fn ($query) => $query->where(
                'owner_id',
                $request->user()->id
            )
        );
    }

    private function relations(): array
    {
        return [
            'user:id,first_name,last_name,email,phone',
            'availabilitySlot',
            'availabilitySlot.service',
            'availabilitySlot.service.business:id,name_en,name_ar',
            'offer:id,title_en,title_ar',
        ];
    }

    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'status' => [
                'nullable',
                Rule::in([
                    'pending_payment',
                    'confirmed',
                    'completed',
                    'cancelled',
                    'expired',
                    'no_show',
                ]),
            ],
            'payment_type' => [
                'nullable',
                Rule::in([
                    'full_payment',
                    'deposit',
                    'pay_on_arrival',
                    'free_reservation',
                ]),
            ],
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:date_from',
            ],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $base = $this->query($request);

        $statistics = [
            'total' => (clone $base)->count(),
            'confirmed' => (clone $base)
                ->where('status', 'confirmed')->count(),
            'completed' => (clone $base)
                ->where('status', 'completed')->count(),
            'pending_payment' => (clone $base)
                ->where('status', 'pending_payment')->count(),
        ];

        $query = $base->with($this->relations());

        if (!empty($filters['search'])) {
            $term = '%'.trim($filters['search']).'%';

            $query->where(function ($query) use ($term) {
                $query->where('booking_number', 'like', $term)
                    ->orWhereHas('user', function ($user) use ($term) {
                        $user->where('first_name', 'like', $term)
                            ->orWhere('last_name', 'like', $term)
                            ->orWhere('email', 'like', $term);
                    })
                    ->orWhereHas(
                        'availabilitySlot.service',
                        fn ($service) => $service
                            ->where('name_en', 'like', $term)
                            ->orWhere('name_ar', 'like', $term)
                    )
                    ->orWhereHas(
                        'availabilitySlot.service.business',
                        fn ($business) => $business
                            ->where('name_en', 'like', $term)
                            ->orWhere('name_ar', 'like', $term)
                    );
            });
        }

        foreach (['status', 'payment_type'] as $field) {
            if (!empty($filters[$field])) {
                $query->where($field, $filters[$field]);
            }
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate(
                'created_at',
                '>=',
                $filters['date_from']
            );
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate(
                'created_at',
                '<=',
                $filters['date_to']
            );
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest('id')->paginate(15),
            'statistics' => $statistics,
        ]);
    }

    public function show(Request $request, int $booking)
    {
        return response()->json([
            'success' => true,
            'data' => $this->query($request)
                ->with($this->relations())
                ->findOrFail($booking),
        ]);
    }

    public function cancel(Request $request, int $booking)
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        return response()->json([
            'success' => true,
            'data' => $this->service->change(
                $request->user(),
                $booking,
                'cancel',
                true,
                $validated['reason'] ?? null
            ),
        ]);
    }

    public function checkIn(Request $request, int $booking)
    {
        return response()->json([
            'success' => true,
            'data' => $this->service->change(
                $request->user(),
                $booking,
                'check_in',
                true
            ),
        ]);
    }

    public function complete(Request $request, int $booking)
    {
        return response()->json([
            'success' => true,
            'data' => $this->service->change(
                $request->user(),
                $booking,
                'complete',
                true
            ),
        ]);
    }
}