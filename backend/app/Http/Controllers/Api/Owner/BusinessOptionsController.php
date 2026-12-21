<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Location;
use Illuminate\Http\JsonResponse;

class BusinessOptionsController extends Controller
{
    // Provide categories and locations for business forms
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => [
                'categories' => Category::query()
                    ->where('is_active', true)
                    ->orderBy('name_en')
                    ->get([
                        'id',
                        'parent_id',
                        'name_en',
                        'name_ar',
                    ]),

                'locations' => Location::query()
                    ->orderBy('name_en')
                    ->get([
                        'id',
                        'parent_id',
                        'type',
                        'name_en',
                        'name_ar',
                    ]),
            ],
        ]);
    }
}