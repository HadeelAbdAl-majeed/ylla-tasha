<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminMiddleware
{
    public function handle(
        Request $request,
        Closure $next
    ): Response {

        $user = $request->user();

        if (!$user) {
            abort(401, 'Unauthenticated.');
        }

        if ($user->role !== 'admin') {
            abort(403, 'Administrator access required.');
        }

        if ($user->status !== 'active') {
            abort(403, 'Your account is not active.');
        }

        return $next($request);
    }
}
