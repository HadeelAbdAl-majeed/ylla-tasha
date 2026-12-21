<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class OwnerMiddleware
{
    // Allow only active and approved business owners
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        if (
            $user->role !== 'customer' ||
            $user->status !== 'active' ||
            $user->owner_status !== 'approved'
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Approved owner access is required.',
            ], 403);
        }

        return $next($request);
    }
}