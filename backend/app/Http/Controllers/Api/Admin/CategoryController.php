<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'search' => 'nullable|string|max:150',
            'type' => 'nullable|in:main,sub',
            'status' => 'nullable|in:active,inactive',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,25,50',
        ]);

        $query = Category::with('parent:id,name_en,name_ar')
            ->withCount('children')
            ->withExists([
                'businesses as has_businesses' => fn ($query) => $query->withoutGlobalScopes(),
                'services as has_services' => fn ($query) => $query->withoutGlobalScopes(),
                'trips as has_trips' => fn ($query) => $query->withoutGlobalScopes(),
            ]);

        if ($request->filled('search')) {
            $search = '%' . str_replace(['!', '%', '_'], ['!!', '!%', '!_'], trim($request->search)) . '%';

            $query->where(function ($q) use ($search) {
                $q->whereRaw("name_en LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("name_ar LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("slug LIKE ? ESCAPE '!'", [$search]);
            });
        }

        if ($request->type === 'main') {
            $query->whereNull('parent_id');
        }

        if ($request->type === 'sub') {
            $query->whereNotNull('parent_id');
        }

        if ($request->filled('status')) {
            $query->where(
                'is_active',
                $request->status === 'active'
            );
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest('id')->paginate((int) ($request->input('per_page') ?? 10)),

            'parents' => Category::whereNull('parent_id')
                ->orderBy('name_en')
                ->get(['id', 'name_en', 'name_ar']),

            'statistics' => [
                'total' => Category::count(),

                'main' => Category::whereNull(
                    'parent_id'
                )->count(),

                'sub' => Category::whereNotNull(
                    'parent_id'
                )->count(),

                'active' => Category::where(
                    'is_active',
                    true
                )->count(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateCategory($request);

        $category = Category::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Category created successfully.',
            'data' => $category,
        ], 201);
    }

    public function show(Category $category): JsonResponse
    {
        $category->load('parent:id,name_en,name_ar')
            ->loadCount('children');

        return response()->json([
            'success' => true,
            'data' => $category,
        ]);
    }

    public function update(
        Request $request,
        Category $category
    ): JsonResponse {

        $validated = $this->validateCategory(
            $request,
            $category
        );

        if (
            !empty($validated['parent_id']) &&
            $category->children()->exists()
        ) {
            throw ValidationException::withMessages([
                'parent_id' =>
                    'A category with children cannot become a subcategory.',
            ]);
        }

        $category->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Category updated successfully.',
            'data' => $category,
        ]);
    }

    public function destroy(Category $category): JsonResponse
    {
        $hasRelations =
            $category->children()->exists() ||
            DB::table('businesses')
                ->where('category_id', $category->id)
                ->exists() ||
            DB::table('services')
                ->where('category_id', $category->id)
                ->exists() ||
            DB::table('trips')
                ->where('category_id', $category->id)
                ->exists();

        abort_if(
            $hasRelations,
            409,
            'This category is linked to other records and cannot be deleted.'
        );

        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Category deleted successfully.',
        ]);
    }

    private function validateCategory(
        Request $request,
        ?Category $category = null
    ): array {

        $request->validate([
            'name_en' => 'required|string|max:150',
        ]);

        $request->merge([
            'slug' => Str::slug(
                $request->input('slug') ?: $request->name_en
            ),
        ]);

        $uniqueSlug = Rule::unique('categories', 'slug');

        if ($category) {
            $uniqueSlug->ignore($category->id);
        }

        $validated = $request->validate([
            'name_en' => 'required|string|max:150',
            'name_ar' => 'required|string|max:150',

            'slug' => [
                'required',
                'string',
                'max:150',
                $uniqueSlug,
            ],

            'parent_id' => [
                'nullable',
                'integer',
                Rule::exists('categories', 'id')
                    ->whereNull('parent_id'),
            ],

            'description_en' => 'nullable|string|max:5000',
            'description_ar' => 'nullable|string|max:5000',
            'icon' => 'nullable|string|max:255',
            'is_active' => 'required|boolean',
        ]);

        if (
            $category &&
            (int) ($validated['parent_id'] ?? 0) === $category->id
        ) {
            throw ValidationException::withMessages([
                'parent_id' =>
                    'A category cannot be its own parent.',
            ]);
        }

        return $validated;
    }
}
