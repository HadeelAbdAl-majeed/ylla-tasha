<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // Register a new customer
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:20'],
            'password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
            'preferred_language' => ['nullable', 'in:en,ar'],
        ]);

        $user = User::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => $validated['password'],
            'preferred_language' => $validated['preferred_language'] ?? 'en',
        ]);

        // Reload database default values
        $user->refresh();
        return response()->json([
            'success' => true,
            'message' => 'Registration successful.',
            'data' => $user,
        ], 201);
    }

    // Log in an existing customer
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:72'],
            'remember' => ['nullable', 'boolean'],
        ]);

        // Generate the rate limiter key
        $throttleKey = 'customer-login:' .
            Str::lower($validated['email']) .
            '|' . $request->ip();

        // Check failed login attempts
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            throw ValidationException::withMessages([
                'email' => "Too many login attempts. Try again in {$seconds} seconds.",
            ]);
        }

        // Prepare authentication credentials
        $credentials = [
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'customer',
            'status' => 'active',
        ];

        // Attempt customer authentication
        if (!Auth::guard('web')->attempt(
            $credentials,
            $request->boolean('remember')
        )) {

            // Record a failed login attempt
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'email' => 'Invalid credentials or unauthorized account.',
            ]);
        }

        // Clear failed login attempts
        RateLimiter::clear($throttleKey);

        // Regenerate the session ID
        $request->session()->regenerate();

        // Get the authenticated customer
        $user = Auth::guard('web')->user();

        return response()->json([
            'success' => true,
            'message' => 'Login successful.',
            'data' => $user,
        ], 200);
    }

    // Get the currently authenticated customer
    public function me(Request $request): JsonResponse
    {
        // Retrieve the authenticated user
        $user = $request->user();

        // Return customer information
        return response()->json([
            'success' => true,
            'data' => $user,
        ], 200);
    }

    // Log out the authenticated customer
    public function logout(Request $request): JsonResponse
    {
        // Log out from the web guard
        Auth::guard('web')->logout();

        // Invalidate the current session
        $request->session()->invalidate();

        // Generate a new CSRF token
        $request->session()->regenerateToken();

        return response()->json([
            'success' => true,
            'message' => 'Logout successful.',
        ], 200);
    }
}
