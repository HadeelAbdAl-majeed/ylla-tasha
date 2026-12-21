<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class LocationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'search' => 'nullable|string|max:150',
            'type' => 'nullable|in:country,governorate,city,district,area',
            'page' => 'nullable|integer|min:1',
        ]);

        $query = Location::with('parent:id,name_en')
            ->withCount('children');

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('name_en', 'like', "%{$search}%")
                    ->orWhere('name_ar', 'like', "%{$search}%");
            });
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        return response()->json([
            'success' => true,

            'data' => $query->latest('id')->paginate(10),

            'parents' => Location::orderBy('name_en')
                ->get(['id', 'name_en', 'type', 'parent_id']),

            'statistics' => [
                'total' => Location::count(),

                'governorates' => Location::where(
                    'type', 'governorate'
                )->count(),

                'cities' => Location::where(
                    'type', 'city'
                )->count(),

                'areas' => Location::whereIn(
                    'type', ['district', 'area']
                )->count(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateLocation($request);

        $location = Location::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Location created successfully.',
            'data' => $location,
        ], 201);
    }

    public function show(Location $location): JsonResponse
    {
        $location->load('parent:id,name_en')
            ->loadCount('children');

        return response()->json([
            'success' => true,
            'data' => $location,
        ]);
    }

    public function update(
        Request $request,
        Location $location
    ): JsonResponse {

        $validated = $this->validateLocation(
            $request,
            $location
        );

        $location->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Location updated successfully.',
            'data' => $location,
        ]);
    }

    public function destroy(Location $location): JsonResponse
    {
        $hasRelations =
            $location->children()->exists() ||
            DB::table('businesses')
                ->where('location_id', $location->id)
                ->exists() ||
            DB::table('trips')
                ->where('location_id', $location->id)
                ->exists() ||
            DB::table('ai_plans')
                ->where('location_id', $location->id)
                ->exists();

        abort_if(
            $hasRelations,
            409,
            'This location is linked to other records and cannot be deleted.'
        );

        $location->delete();

        return response()->json([
            'success' => true,
            'message' => 'Location deleted successfully.',
        ]);
    }

    private function validateLocation(
        Request $request,
        ?Location $location = null
    ): array {

        $validated = $request->validate([
            'name_en' => 'required|string|max:150',
            'name_ar' => 'nullable|string|max:150',

            'type' => [
                'required',
                Rule::in([
                    'country',
                    'governorate',
                    'city',
                    'district',
                    'area',
                ]),
            ],

            'parent_id' => [
                'nullable',
                'integer',
                'exists:locations,id',
            ],

            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
        ]);

        $validated['parent_id'] =
            $validated['parent_id'] ?? null;

        $type = $validated['type'];

        $parentId = $validated['parent_id'];

        $allowedParents = [
            'country' => [],
            'governorate' => ['country'],
            'city' => ['governorate'],
            'district' => ['governorate', 'city'],
            'area' => ['governorate', 'city', 'district'],
        ];

        if ($type === 'country' && $parentId !== null) {
            throw ValidationException::withMessages([
                'parent_id' => 'A country cannot have a parent.',
            ]);
        }

        if ($type !== 'country' && $parentId === null) {
            throw ValidationException::withMessages([
                'parent_id' => 'Please select a parent location.',
            ]);
        }

        if ($parentId !== null) {

            $parent = Location::findOrFail($parentId);

            if (!in_array(
                $parent->type,
                $allowedParents[$type],
                true
            )) {
                throw ValidationException::withMessages([
                    'parent_id' => 'Invalid parent for this location type.',
                ]);
            }

            $visited = [];

            while ($parent) {

                if (
                    ($location && $parent->id === $location->id) ||
                    isset($visited[$parent->id])
                ) {
                    throw ValidationException::withMessages([
                        'parent_id' => 'Circular location relationships are not allowed.',
                    ]);
                }

                $visited[$parent->id] = true;

                $parent = $parent->parent;
            }
        }

        if ($location) {

            foreach ($location->children as $child) {

                if (!in_array(
                    $type,
                    $allowedParents[$child->type],
                    true
                )) {
                    throw ValidationException::withMessages([
                        'type' => 'This type conflicts with existing child locations.',
                    ]);
                }
            }
        }

        $duplicate = Location::where(
                'name_en', $validated['name_en']
            )
            ->where('type', $type)
            ->where('parent_id', $parentId);

        if ($location) {
            $duplicate->where('id', '!=', $location->id);
        }

        if ($duplicate->exists()) {
            throw ValidationException::withMessages([
                'name_en' => 'This location already exists under the selected parent.',
            ]);
        }

        return $validated;
    }
}