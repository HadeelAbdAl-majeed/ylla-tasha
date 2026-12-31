<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\Business;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ServiceController extends Controller
{
    // INDEX

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:200',
            'business_id' => 'nullable|integer|exists:businesses,id',
            'category_id' => 'nullable|integer|exists:categories,id',
            'type' => 'nullable|in:accommodation,dining,activity,event,local_experience,other',
            'status' => 'nullable|in:active,inactive,archived',
            'payment_type' => 'nullable|in:full_payment,deposit,pay_on_arrival,free_reservation',
            'is_bookable' => 'nullable|boolean',
            'min_price' => 'nullable|numeric|min:0',
            'max_price' => [
                'nullable',
                'numeric',
                'min:0',
                ...($request->filled('min_price')
                    ? ['gte:min_price']
                    : []),
            ],
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,25,50',
        ]);

        $query = Service::with([
            'business:id,name_en,name_ar,status',
            'category:id,name_en,name_ar',
        ]);

        if ($request->filled('search')) {
            $search = $validated['search'];

            $query->where(function ($q) use ($search) {
                $q->where('name_en', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%")
                    ->orWhereHas('business', function ($businessQuery) use ($search) {
                        $businessQuery
                            ->where('name_en', 'like', "%{$search}%")
                            ->orWhere('name_ar', 'like', "%{$search}%");
                    });
            });
        }

        foreach ([
            'business_id',
            'category_id',
            'type',
            'status',
            'payment_type',
        ] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $validated[$filter]);
            }
        }

        if ($request->filled('is_bookable')) {
            $query->where(
                'is_bookable',
                $request->boolean('is_bookable')
            );
        }

        if ($request->filled('min_price')) {
            $query->where('price', '>=', $validated['min_price']);
        }

        if ($request->filled('max_price')) {
            $query->where('price', '<=', $validated['max_price']);
        }

        $services = $query->latest('id')->paginate((int) ($request->input('per_page') ?? 10));

        $linked = $this->relatedIds($services->getCollection()->modelKeys(), (new Service())->getMorphClass());
        foreach ($services as $item) {
            $item->setAttribute('has_related_activity', isset($linked[(int) $item->id]));
        }

        $statistics = [
            'total' => Service::count(),

            'active' => Service::where('status', 'active')->count(),

            'bookable' => Service::where('is_bookable', true)->count(),

            'inactive' => Service::where('status', 'inactive')->count(),
        ];

        $businesses = Business::orderBy('name_en')
            ->get(['id', 'name_en', 'name_ar', 'status']);

        $categories = Category::orderBy('name_en')
            ->get(['id', 'name_en', 'name_ar', 'parent_id', 'is_active']);

        return response()->json([
            'success' => true,
            'data' => $services,
            'statistics' => $statistics,
            'businesses' => $businesses,
            'categories' => $categories,
        ]);
    }


    // STORE

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateService($request);

        $service = new Service();

        $service->fill(
            Arr::except($validated, ['business_id', 'status'])
        );

        $service->business_id = $validated['business_id'];

        $service->status = $validated['status'];

        $service->save();

        return response()->json([
            'success' => true,
            'message' => 'Service created successfully.',
            'data' => $service->load(['business', 'category']),
        ], 201);
    }


    // SHOW

    public function show(Service $service): JsonResponse
    {
        $service->load([
            'business:id,name_en,name_ar,status',
            'category:id,name_en,name_ar',
        ]);

        return response()->json([
            'success' => true,
            'data' => $service,
            'ownership_locked' => $this->hasRelatedActivity($service),
        ]);
    }


    // UPDATE

    public function update(
        Request $request,
        Service $service
    ): JsonResponse
    {
        return DB::transaction(function () use ($request, $service) {
        $service = Service::lockForUpdate()->findOrFail($service->id);

        $validated = $this->validateService($request, $service);

        $service->fill(
            Arr::except($validated, ['business_id', 'status'])
        );

        $service->business_id = $validated['business_id'];

        $service->status = $validated['status'];

        if (
            $service->isDirty('business_id')
            && $this->hasRelatedActivity($service)
        ) {
            throw ValidationException::withMessages([
                'business_id' => [
                    'The business cannot be changed after related activity.',
                ],
            ]);
        }

        // Protect commercial terms after availability has been created.
        if (
            $service->isDirty([
                'price',
                'pricing_unit',
                'payment_type',
                'deposit_amount',
                'capacity',
            ])
            && DB::table('availability_slots')
                ->where('service_id', $service->id)
                ->exists()
        ) {
            throw ValidationException::withMessages([
                'service' => [
                    'Commercial terms cannot be changed after availability has been created.',
                ],
            ]);
        }

        $service->save();

        return response()->json([
            'success' => true,
            'message' => 'Service updated successfully.',
            'data' => $service->load(['business', 'category']),
        ]);
        }, 3);
    }


    // DESTROY

    public function destroy(Service $service): JsonResponse
    {
        if ($this->hasRelatedActivity($service)) {
            return response()->json([
                'success' => false,
                'message' => 'This service has related records. Archive or deactivate it instead.',
            ], 409);
        }

        $service->delete();

        return response()->json([
            'success' => true,
            'message' => 'Service deleted successfully.',
        ]);
    }


    // HELPER - VALIDATION

    private function validateService(
        Request $request,
        ?Service $service = null
    ): array
    {
        $validated = $request->validate([
            'business_id' => [
                'required',
                'integer',
                Rule::exists('businesses', 'id')
                    ->whereNull('deleted_at'),
            ],

            'category_id' => [
                'nullable',
                'integer',
                'exists:categories,id',
            ],

            'name_en' => 'required|string|max:200',

            'name_ar' => 'nullable|string|max:200',

            'description_en' => 'nullable|string|max:5000',

            'description_ar' => 'nullable|string|max:5000',

            'type' => 'required|in:accommodation,dining,activity,event,local_experience,other',

            'price' => [
                'required',
                'numeric',
                'decimal:0,3',
                'min:0',
                'max:999999999.999',
            ],

            'pricing_unit' => 'required|in:per_person,per_group,per_hour,per_day,per_night,per_unit,fixed',

            'payment_type' => 'required|in:full_payment,deposit,pay_on_arrival,free_reservation',

            'deposit_amount' => [
                'nullable',
                'required_if:payment_type,deposit',
                'numeric',
                'decimal:0,3',
                'min:0',
                'max:999999999.999',
            ],

            'duration_minutes' => 'nullable|integer|min:1|max:4294967295',

            'capacity' => 'nullable|integer|min:1|max:4294967295',

            'minimum_notice_minutes' => 'required|integer|min:0|max:4294967295',

            'environment' => 'required|in:indoor,outdoor,mixed',

            'is_bookable' => 'required|boolean',

            'status' => 'required|in:active,inactive,archived',
        ]);

        // Validate new category assignments

        if (
            !empty($validated['category_id'])
            && (
                !$service
                || (int) $service->category_id !== (int) $validated['category_id']
            )
        ) {
            $activeCategory = Category::whereKey($validated['category_id'])
                ->where('is_active', true)
                ->exists();

            if (!$activeCategory) {
                throw ValidationException::withMessages([
                    'category_id' => [
                        'Please select an active category.',
                    ],
                ]);
            }
        }

        // Payment business rules

        $price = (float) $validated['price'];

        $paymentType = $validated['payment_type'];

        if ($paymentType === 'free_reservation') {

            if ($price !== 0.0) {
                throw ValidationException::withMessages([
                    'price' => [
                        'Free reservations must have a price of zero.',
                    ],
                ]);
            }

        } elseif ($price <= 0) {

            throw ValidationException::withMessages([
                'price' => [
                    'Paid services must have a price greater than zero.',
                ],
            ]);

        }

        if ($paymentType === 'deposit') {

            $deposit = (float) ($validated['deposit_amount'] ?? 0);

            if ($deposit <= 0 || $deposit >= $price) {
                throw ValidationException::withMessages([
                    'deposit_amount' => [
                        'The deposit must be greater than zero and less than the service price.',
                    ],
                ]);
            }

        } else {

            $validated['deposit_amount'] = null;

        }

        $validated['category_id'] = $validated['category_id'] ?? null;

        return $validated;
    }


    // HELPER - RELATED RECORDS

    private function hasRelatedActivity(Service $service): bool
    {
        return isset($this->relatedIds([(int) $service->id], $service->getMorphClass())[(int) $service->id]);
    }

    private function relatedIds(array $ids, string $morph): array
    {
        if ($ids === []) {
            return [];
        }
        $linked = [];
        $tables = [
            'availability_slots',
            'offers',
            'reviews',
            'ai_plan_items',
        ];
        foreach ($tables as $table) {
            foreach (DB::table($table)->whereIn('service_id', $ids)->distinct()->pluck('service_id') as $id) {
                $linked[(int) $id] = true;
            }
        }
        foreach ([
            ['media', 'mediable'],
            ['favorites', 'favoritable'],
        ] as [$table, $prefix]) {
            foreach (DB::table($table)->where($prefix.'_type', $morph)
                ->whereIn($prefix.'_id', $ids)->distinct()->pluck($prefix.'_id') as $id) {
                $linked[(int) $id] = true;
            }
        }
        return $linked;
    }
}
