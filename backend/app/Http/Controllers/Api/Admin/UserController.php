<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'search' => 'nullable|string|max:100',
            'role' => 'nullable|in:admin,customer',
            'status' => 'nullable|in:active,suspended,banned',
            'owner_status' => 'nullable|in:not_applied,pending,approved,rejected,suspended',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,25,50',
        ]);

        $query = User::query()->select([
            'id',
            'first_name',
            'last_name',
            'email',
            'phone',
            'role',
            'status',
            'owner_status',
            'preferred_language',
            'created_at',
        ])->withExists(['businesses as has_business_records' => fn ($query) => $query->withTrashed()]);

        if ($request->filled('search')) {

            $search = '%' . str_replace(['!', '%', '_'], ['!!', '!%', '!_'], trim($request->search)) . '%';

            $query->where(function ($q) use ($search) {

                $q->whereRaw("first_name LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("last_name LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("phone LIKE ? ESCAPE '!'", [$search])
                    ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ? ESCAPE '!'", [$search]);
            });
        }

        foreach (['role', 'status', 'owner_status'] as $filter) {

            if ($request->filled($filter)) {
                $query->where($filter, $request->input($filter));
            }
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest('id')->paginate((int) ($request->input('per_page') ?? 10)),
            'statistics' => [
                'total' => User::count(),
                'active' => User::where('status', 'active')->count(),
                'owners' => User::where('owner_status', 'approved')->count(),
                'restricted' => User::whereIn(
                    'status',
                    ['suspended', 'banned']
                )->count(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users,email',
            'phone' => 'required|string|max:20',
            'password' => ['required', 'string', 'min:8', 'max:72', function ($attribute, $value, $fail) {
                if (is_string($value) && strlen($value) > 72) $fail('The password must not exceed 72 UTF-8 bytes.');
            }],
            'status' => 'required|in:active,suspended,banned',
            'preferred_language' => 'required|in:en,ar',
        ]);

        $user = new User();

        $user->fill($validated);

        $user->role = 'customer';
        $user->owner_status = 'not_applied';
        $user->status = $validated['status'];

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'User created successfully.',
            'data' => $user,
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $user,
        ]);
    }

    public function update(
        Request $request,
        User $user
    ): JsonResponse {

        abort_if(
            $user->role === 'admin',
            403,
            'Administrator accounts cannot be edited here.'
        );

        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',

            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],

            'phone' => 'required|string|max:20',
            'password' => ['nullable', 'string', 'min:8', 'max:72', function ($attribute, $value, $fail) {
                if (is_string($value) && strlen($value) > 72) $fail('The password must not exceed 72 UTF-8 bytes.');
            }],
            'status' => 'required|in:active,suspended,banned',
            'preferred_language' => 'required|in:en,ar',
        ]);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        DB::transaction(function () use ($user, $validated) {

            $emailChanged =
                $user->email !== $validated['email'];

            $phoneChanged =
                $user->phone !== $validated['phone'];

            $user->fill($validated);

            $user->status = $validated['status'];

            if ($emailChanged) {
                $user->email_verified_at = null;
            }

            if ($phoneChanged) {
                $user->phone_verified_at = null;
            }

            if (
                $user->status !== 'active' ||
                isset($validated['password'])
            ) {
                $user->tokens()->delete();

                DB::table('sessions')
                    ->where('user_id', $user->id)
                    ->delete();

                $user->remember_token = null;
            }

            $user->save();
        });

        return response()->json([
            'success' => true,
            'message' => 'User updated successfully.',
            'data' => $user,
        ]);
    }

    public function destroy(
        Request $request,
        User $user
    ): JsonResponse {

        abort_if(
            $request->user()->id === $user->id ||
            $user->role === 'admin',
            403,
            'Administrator accounts cannot be deleted.'
        );

        abort_if(
            $user->businesses()->withTrashed()->exists(),
            409,
            'Users with business records cannot be deleted.'
        );

        DB::transaction(function () use ($user) {

            $user->tokens()->delete();

            DB::table('sessions')
                ->where('user_id', $user->id)
                ->delete();

            $user->remember_token = null;
            $user->save();

            $user->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'User deleted successfully.',
        ]);
    }
}