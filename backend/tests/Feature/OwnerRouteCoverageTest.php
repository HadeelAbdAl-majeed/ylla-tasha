<?php

namespace Tests\Feature;

use App\Http\Middleware\OwnerMiddleware;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class OwnerRouteCoverageTest extends TestCase
{
    public function test_owner_api_routes_remain_protected_and_complete(): void
    {
        $expected = [
            'POST login', 'POST logout', 'GET me', 'GET dashboard', 'GET business-options',
            'GET businesses', 'POST businesses', 'GET businesses/{business}',
            'PUT businesses/{business}', 'PATCH businesses/{business}', 'DELETE businesses/{business}',
            'PATCH businesses/{business}/status', 'GET businesses/{business}/verifications',
            'POST businesses/{business}/verifications',
            'GET bookings', 'GET bookings/{booking}', 'PATCH bookings/{booking}/cancel',
            'PATCH bookings/{booking}/check-in', 'PATCH bookings/{booking}/complete',
            'GET reviews', 'PUT reviews/{review}/reply',
        ];
        $prefix = 'businesses/{business}/';
        foreach (['services', 'services/{service}/slots', 'offers', 'media', 'services/{service}/media'] as $catalog) {
            foreach (['GET ', 'POST '] as $method) $expected[] = $method.$prefix.$catalog;
            foreach (['GET ', 'PUT ', 'DELETE '] as $method) $expected[] = $method.$prefix.$catalog.'/{record}';
        }
        foreach (['GET wallet', 'GET withdrawals', 'POST withdrawals', 'GET subscriptions',
            'POST subscriptions', 'GET advertisements', 'POST advertisements', 'POST advertisements/{ad}/pay'] as $entry) {
            [$method, $path] = explode(' ', $entry, 2);
            $expected[] = $method.' '.$prefix.$path;
        }

        $actual = [];
        foreach (Route::getRoutes() as $route) {
            if (!str_starts_with($route->uri(), 'api/owner/')) continue;
            $path = substr($route->uri(), strlen('api/owner/'));
            $middleware = $route->gatherMiddleware();
            if ($path === 'logout') {
                $this->assertContains('auth:web', $middleware);
            } elseif ($path !== 'login') {
                $this->assertContains('auth:sanctum', $middleware, $path);
                $this->assertContains(OwnerMiddleware::class, $middleware, $path);
            }
            foreach ($route->methods() as $method) {
                if ($method !== 'HEAD') $actual[] = $method.' '.$path;
            }
        }
        sort($expected);
        sort($actual);
        $this->assertSame($expected, $actual);
    }
}
