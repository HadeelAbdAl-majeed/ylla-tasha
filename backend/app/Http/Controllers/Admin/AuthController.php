<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class AuthController extends Controller
{
    // 1. عرض صفحة تسجيل الدخول القديمة
    public function showLogin(): View|RedirectResponse
    {
        $user = Auth::user();

        if ($user &&
            $user->role === 'admin' &&
            $user->status === 'active') {
            return redirect()->route('admin.dashboard');
        }
        return view('admin.auth.login');
    }

    // 2. تسجيل الدخول من Blade أو React
    public function login(
        Request $request
    ): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $throttleKey = Str::lower($validated['email'])
            . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            throw ValidationException::withMessages([
                'email' => "Too many login attempts. Try again in {$seconds} seconds.",
            ]);
        }

        $credentials = [
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'admin',
            'status' => 'active',
        ];

        if (!Auth::attempt(
            $credentials,
            $request->boolean('remember')
        )) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'email' => 'Invalid credentials or unauthorized account.',
            ]);
        }

        RateLimiter::clear($throttleKey);

        $request->session()->regenerate();

        if ($request->expectsJson()) {

            return response()->json([
                'success' => true,
                'message' => 'Login successful.',
            ]);
        }

        return redirect()->route('admin.dashboard');
    }

    public function logout(
        Request $request
    ): RedirectResponse|JsonResponse
    {
        Auth::logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        if ($request->expectsJson()) {

            return response()->json([
                'success' => true,
                'message' => 'Logout successful.',
            ]);
        }
        return redirect()->route('admin.login');
    }
}