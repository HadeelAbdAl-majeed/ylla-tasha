<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Http\Requests\Owner\BusinessRequest;
use App\Models\Business;
use App\Services\Owner\BusinessAccess;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BusinessController extends Controller
{
    public function __construct(
        private BusinessAccess $access
    ) {}

    // List businesses owned by the authenticated user
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'status' => [
                'nullable',
                'in:draft,active,hidden,suspended,archived'
            ],
            'verification_status' => [
                'nullable',
                'in:not_applied,pending,approved,rejected,suspended'
            ],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $query = $this->access->query($request->user());

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($query) use ($search) {
                $query->where('name_en', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%");
            });
        }

        foreach (['status', 'verification_status'] as $field) {
            if (!empty($validated[$field])) {
                $query->where($field, $validated[$field]);
            }
        }

        $businesses = $query
            ->with([
                'category:id,name_en,name_ar',
                'location:id,name_en,name_ar',
            ])
            ->withCount('services')
            ->latest('id')
            ->paginate(10);

        return response()->json([
            'success' => true,
            'data' => $businesses,
        ]);
    }

    // Create a new commercial business as a draft
    public function store(BusinessRequest $request): JsonResponse
    {
        $business = DB::transaction(function () use ($request) {
            $owner = $this->access->lockOwner($request->user());

            $business = new Business();
            $business->fill($request->validated());

            // Assign protected fields on the server
            $business->owner_id = $owner->id;
            $business->type = 'commercial';
            $business->status = 'draft';
            $business->verification_status = 'not_applied';

            $name = Str::slug($business->name_en) ?: 'business';

            $business->slug = Str::limit($name, 160, '')
                . '-' . Str::lower(Str::random(20));

            $business->save();

            return $business;
        });

        return response()->json([
            'success' => true,
            'message' => 'Business created successfully.',
            'data' => $business,
        ], 201);
    }

    // Display an owned business
    public function show(
        Request $request,
        int $business
    ): JsonResponse {
        $record = $this->access->find(
            $request->user(),
            $business
        );

        $record->load(['category', 'location'])
            ->loadCount('services');

        return response()->json([
            'success' => true,
            'data' => $record,
        ]);
    }

    // Update permitted business information
    public function update(
        BusinessRequest $request,
        int $business
    ): JsonResponse {
        $record = DB::transaction(function () use (
            $request,
            $business
        ) {
            $owner = $this->access->lockOwner($request->user());

            $record = $this->access->find(
                $owner,
                $business,
                true
            );

            abort_if(
                in_array($record->status, ['suspended', 'archived'], true),
                409,
                'This business cannot be edited.'
            );

            abort_if(
                in_array(
                    $record->verification_status,
                    ['pending', 'suspended'],
                    true
                ),
                409,
                'Business verification prevents editing.'
            );

            $record->fill($request->validated());

            // Protect verified identity and location information
            if ($record->verification_status === 'approved') {
                abort_if(
                    $record->isDirty([
                        'name_en',
                        'name_ar',
                        'category_id',
                        'location_id',
                        'address_en', 'address_ar',
                        'latitude',
                        'longitude',
                    ]),
                    409,
                    'Verified business details require admin review.'
                );
            }

            $record->save();

            return $record;
        });

        return response()->json([
            'success' => true,
            'message' => 'Business updated successfully.',
            'data' => $record,
        ]);
    }

    // Soft-delete unused draft businesses only
    public function destroy(
        Request $request,
        int $business
    ): JsonResponse {
        DB::transaction(function () use ($request, $business) {
            $owner = $this->access->lockOwner($request->user());

            $record = $this->access->find(
                $owner,
                $business,
                true
            );

            abort_unless(
                $record->status === 'draft'
                && $record->verification_status === 'not_applied',
                409,
                'Only unused draft businesses can be deleted.'
            );

            // Include historical and soft-deleted related records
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
                abort_if(
                    DB::table($table)
                        ->where('business_id', $record->id)
                        ->exists(),
                    409,
                    'Business has related records.'
                );
            }

            $morphs = [
                'media' => 'mediable',
                'favorites' => 'favoritable',
                'reports' => 'reportable',
            ];

            foreach ($morphs as $table => $column) {
                abort_if(
                    DB::table($table)
                        ->where($column . '_id', $record->id)
                        ->whereIn($column . '_type', [
                            Business::class,
                            $record->getMorphClass(),
                        ])
                        ->exists(),
                    409,
                    'Business has related records.'
                );
            }

            $record->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Business deleted successfully.',
        ]);
    }

    // Activate or hide an eligible business
    public function updateStatus(
        Request $request,
        int $business
    ): JsonResponse {
        $validated = $request->validate([
            'status' => ['required', 'in:active,hidden'],
        ]);

        $record = DB::transaction(function () use (
            $request,
            $business,
            $validated
        ) {
            $owner = $this->access->lockOwner($request->user());

            $record = $this->access->find(
                $owner,
                $business,
                true
            );

            abort_if(
                in_array($record->status, ['suspended', 'archived'], true),
                409,
                'This business status is controlled by the admin.'
            );

            abort_unless(
                $record->verification_status === 'approved',
                409,
                'Business verification approval is required.'
            );

            $record->status = $validated['status'];
            $record->save();

            return $record;
        });

        return response()->json([
            'success' => true,
            'message' => 'Business status updated.',
            'data' => $record,
        ]);
    }
}