<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Business;
use App\Models\User;
use App\Models\Category;
use App\Models\Location;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class BusinessController extends Controller
{
    // ==================================================
    // INDEX - Display all businesses
    // ==================================================

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:draft,active,hidden,suspended,archived',
            'type' => 'nullable|in:commercial,public_place',
            'verification_status' => 'nullable|in:not_applied,pending,approved,rejected,suspended',
            'category_id' => 'nullable|integer|exists:categories,id',
            'location_id' => 'nullable|integer|exists:locations,id',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,25,50',
        ]);

        $query = Business::with([
            'owner:id,first_name,last_name',
            'category:id,name_en,name_ar',
            'location:id,name_en,name_ar',
        ])->withCount('services');

        // Search

        if ($request->filled('search')) {
            $search = $request->input('search');

            $query->where(function ($q) use ($search) {
                $q->where('name_en', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        // Filters

        foreach ([
            'status',
            'type',
            'verification_status',
            'category_id',
            'location_id',
        ] as $filter) {
            if ($request->filled($filter)) {
                // YLLA_GOVERNORATES_ONLY_V1: governorate selection includes all descendants.
                if ($filter === 'location_id') {
                    $ids = [(int) $request->input($filter)];
                    $front = $ids;
                    while ($front) {
                        $front = array_values(array_diff(
                            Location::whereIn('parent_id', $front)->pluck('id')->map(fn ($id) => (int) $id)->all(),
                            $ids
                        ));
                        $ids = array_merge($ids, $front);
                    }
                    $query->whereIn('location_id', $ids);
                    continue;
                }
                $query->where(
                    $filter,
                    $request->input($filter)
                );
            }
        }

        // Pagination

        $businesses = $query
            ->latest('id')
            ->paginate((int) ($request->input('per_page') ?? 10));

        $linked = $this->relatedIds($businesses->getCollection()->modelKeys(), (new Business())->getMorphClass());
        foreach ($businesses as $item) {
            $item->setAttribute('has_related_activity', isset($linked[(int) $item->id]));
        }

        // Statistics

        $statistics = [
            'total' => Business::count(),

            'active' => Business::where(
                'status',
                'active'
            )->count(),

            'verified' => Business::where(
                'verification_status',
                'approved'
            )->count(),

            'pending' => Business::where(
                'verification_status',
                'pending'
            )->count(),
        ];

        // Dropdown options

        $owners = User::query()
            ->where('role', 'customer')
            ->where('status', 'active')
            ->where('owner_status', 'approved')
            ->orderBy('first_name')
            ->get([
                'id',
                'first_name',
                'last_name',
                'email',
            ]);

        $categories = Category::query()
            ->where('is_active', true)
            ->orderBy('name_en')
            ->get([
                'id',
                'name_en',
                'name_ar',
                'parent_id',
            ]);

        $locations = Location::query()
            ->orderBy('name_en')
            ->get([
                'id',
                'name_en',
                'name_ar',
                'type',
                'parent_id',
            ]);

        return response()->json([
            'success' => true,
            'data' => $businesses,
            'statistics' => $statistics,
            'owners' => $owners,
            'categories' => $categories,
            'locations' => $locations,
        ]);
    }

    // ==================================================
    // STORE - Create a new business
    // ==================================================

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateBusiness($request);

        if (!empty($validated['owner_id'])) {
            $this->ensureEligibleOwner(
                (int) $validated['owner_id']
            );
        }

        $business = new Business();

        $business->fill(
            Arr::except(
                $validated,
                ['owner_id', 'type', 'status']
            )
        );

        // Assign protected attributes

        $business->owner_id = $validated['owner_id'] ?? null;

        $business->type = $validated['type'];

        $business->status = 'draft';

        $business->verification_status = 'not_applied';

        $business->save();

        return response()->json([
            'success' => true,

            'message' => 'Business created successfully.',

            'data' => $business->load([
                'owner:id,first_name,last_name',
                'category:id,name_en,name_ar',
                'location:id,name_en,name_ar',
            ]),
        ], 201);
    }

    // ==================================================
    // SHOW - Display a single business
    // ==================================================

    public function show(Business $business): JsonResponse
    {
        $business->load([
            'owner:id,first_name,last_name,email,phone',
            'category:id,name_en,name_ar',
            'location:id,name_en,name_ar',
        ]);

        $business->setAttribute('has_related_activity', $this->hasRelatedActivity($business));
        $business->loadCount([
            'services',
            'reviews',
            'offers',
            'trips',
        ]);

        return response()->json([
            'success' => true,
            'data' => $business,
        ]);
    }

    // ==================================================
    // UPDATE - Update an existing business
    // ==================================================

    public function update(
        Request $request,
        Business $business
    ): JsonResponse
    {
        $validated = $this->validateBusiness(
            $request,
            $business
        );

        $business->fill(
            Arr::except(
                $validated,
                ['owner_id', 'type', 'status']
            )
        );

        $business->owner_id = $validated['owner_id'] ?? null;

        $business->type = $validated['type'];

        $business->status = $validated['status'];

        // Protect ownership and business type

        if ($business->isDirty(['owner_id', 'type'])) {

            if (
                $business->verification_status !== 'not_applied'
                || $this->hasRelatedActivity($business)
            ) {
                throw ValidationException::withMessages([
                    'owner_id' => [
                        'The owner or business type cannot be changed after verification or related activity.',
                    ],
                ]);
            }

            if ($business->owner_id !== null) {
                $this->ensureEligibleOwner(
                    (int) $business->owner_id
                );
            }
        }

        // Protect commercial business activation

        if (
            $business->type === 'commercial'
            && $business->status === 'active'
        ) {
            if ($business->verification_status !== 'approved') {
                throw ValidationException::withMessages([
                    'status' => [
                        'Commercial businesses must be verified before activation.',
                    ],
                ]);
            }

            $this->ensureEligibleOwner(
                (int) $business->owner_id
            );
        }

        $business->save();

        return response()->json([
            'success' => true,

            'message' => 'Business updated successfully.',

            'data' => $business->load([
                'owner:id,first_name,last_name',
                'category:id,name_en,name_ar',
                'location:id,name_en,name_ar',
            ]),
        ]);
    }

    // ==================================================
    // DESTROY - Soft delete a business
    // ==================================================

    public function destroy(Business $business): JsonResponse
    {
        if ($this->hasRelatedActivity($business)) {
            return response()->json([
                'success' => false,
                'message' => 'This business cannot be deleted because it has related records. You can archive or hide it instead.',
            ], 409);
        }

        $business->delete();

        return response()->json([
            'success' => true,
            'message' => 'Business deleted successfully.',
        ]);
    }

    // ==================================================
    // HELPER - Validate business data
    // ==================================================

    private function validateBusiness(
        Request $request,
        ?Business $business = null
    ): array
    {
        // Validate slug inputs before normalization

        $request->validate([
            'name_en' => 'required|string|max:200',
            'slug' => 'nullable|string|max:200',
        ]);

        // Generate or preserve slug

        $request->merge([
            'slug' => Str::slug(
                $request->input('slug')
                ?: $business?->slug
                ?: $request->input('name_en')
            ),
        ]);

        // Unique slug validation

        $slugRule = Rule::unique('businesses', 'slug');

        if ($business !== null) {
            $slugRule->ignore($business);
        }

        // Validate all editable fields

        return $request->validate([
            'name_en' => 'required|string|max:200',

            'name_ar' => 'nullable|string|max:200',

            'slug' => [
                'required',
                'string',
                'max:200',
                $slugRule,
            ],

            'type' => 'required|in:commercial,public_place',

            'owner_id' => [
                'nullable',
                'required_if:type,commercial',
                'integer',

                Rule::exists('users', 'id')
                    ->where('role', 'customer')
                    ->whereNull('deleted_at'),
            ],

            'category_id' => [
                'required',
                'integer',

                Rule::exists('categories', 'id')
                    ->where('is_active', true),
            ],

            'location_id' => 'required|integer|exists:locations,id',

            'description_en' => 'nullable|string|max:5000',

            'description_ar' => 'nullable|string|max:5000',

            'phone' => 'nullable|string|max:20',

            'email' => 'nullable|email|max:255',

            'address_en' => 'nullable|string|max:1000',

            'address_ar' => 'nullable|string|max:1000',

            'latitude' => 'nullable|required_with:longitude|numeric|between:-90,90',

            'longitude' => 'nullable|required_with:latitude|numeric|between:-180,180',

            'status' => $business
                ? 'required|in:draft,active,hidden,suspended,archived'
                : 'prohibited',

            'verification_status' => 'prohibited',
        ]);
    }

    // ==================================================
    // HELPER - Ensure owner eligibility
    // ==================================================

    private function ensureEligibleOwner(int $ownerId): void
    {
        $eligible = User::query()
            ->whereKey($ownerId)
            ->where('role', 'customer')
            ->where('status', 'active')
            ->where('owner_status', 'approved')
            ->exists();

        if (!$eligible) {
            throw ValidationException::withMessages([
                'owner_id' => [
                    'The owner must be active and approved.',
                ],
            ]);
        }
    }

    // ==================================================
    // HELPER - Check related business records
    // ==================================================

    private function hasRelatedActivity(Business $business): bool
    {
        return isset($this->relatedIds([(int) $business->id], $business->getMorphClass())[(int) $business->id]);
    }

    private function relatedIds(array $ids, string $morph): array
    {
        if ($ids === []) {
            return [];
        }
        $linked = [];
        $tables = [
            'services',
            'verification_requests',
            'subscriptions',
            'offers',
            'advertisements',
            'trips',
            'wallet_transactions',
            'withdrawals',
            'reviews',
            'ai_plan_items',
        ];
        foreach ($tables as $table) {
            foreach (DB::table($table)->whereIn('business_id', $ids)->distinct()->pluck('business_id') as $id) {
                $linked[(int) $id] = true;
            }
        }
        foreach ([
            ['reports', 'reportable'],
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
