<?php

namespace Tests\Feature;

use App\Http\Middleware\OwnerMiddleware;
use App\Models\User;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PortalSecurityMatrixTest extends TestCase
{
    public function test_portal_routes_keep_authentication_and_role_guards(): void
    {
        $publicAuth = [
            'api/customer/register',
            'api/customer/login',
            'api/customer/forgot-password',
            'api/customer/reset-password',
            'api/owner/login',
        ];
        $logout = ['api/customer/logout', 'api/owner/logout'];
        $roles = [
            'customer' => 'customer',
            'owner' => OwnerMiddleware::class,
            'admin' => 'admin',
        ];
        $counts = array_fill_keys(array_keys($roles), 0);
        $seen = [];

        foreach (Route::getRoutes() as $route) {
            $uri = $route->uri();
            $middleware = $route->gatherMiddleware();
            if (in_array($uri, $publicAuth, true)) {
                $this->assertSame(['POST'], $route->methods(), $uri);
                $this->assertNotEmpty(array_filter($middleware, static fn ($item) =>
                    is_string($item) && str_starts_with($item, 'throttle:')), $uri);
                $seen[] = $uri;
                continue;
            }
            if (in_array($uri, $logout, true)) {
                $this->assertSame(['POST'], $route->methods(), $uri);
                $this->assertContains('auth:web', $middleware, $uri);
                $seen[] = $uri;
                continue;
            }
            if ($uri === 'api/user') {
                $this->assertContains('auth:sanctum', $middleware, $uri);
                $seen[] = $uri;
            }
            if (str_starts_with($uri, 'api/discovery/')) {
                $this->assertSame([], array_values(array_diff($route->methods(), ['GET', 'HEAD'])), $uri);
                $counts['discovery'] = ($counts['discovery'] ?? 0) + 1;
            }
            foreach ($roles as $portal => $guard) {
                if (!str_starts_with($uri, 'api/'.$portal.'/')) {
                    continue;
                }
                $counts[$portal]++;
                $this->assertContains('auth:sanctum', $middleware, $uri);
                $this->assertContains($guard, $middleware, $uri);
            }

            if (str_starts_with($uri, 'admin/') && $uri !== 'admin/login') {
                $this->assertContains('auth', $middleware, $uri);
                if ($uri !== 'admin/logout') {
                    $this->assertContains('admin', $middleware, $uri);
                }
            }
        }

        foreach (array_merge($publicAuth, $logout, ['api/user']) as $required) {
            $this->assertContains($required, $seen);
        }
        // Preserve the installed functional surface, without a brittle exact total.
        $this->assertGreaterThanOrEqual(40, $counts['customer']);
        $this->assertGreaterThanOrEqual(40, $counts['owner']);
        $this->assertGreaterThanOrEqual(40, $counts['admin']);
        $this->assertGreaterThanOrEqual(15, $counts['discovery'] ?? 0);
    }

    private static function endpoints(): array
    {
        return [
            'customer' => [
                ['GET', '/api/customer/me'],
                ['GET', '/api/customer/bookings'],
                ['POST', '/api/customer/bookings/preview'],
                ['PATCH', '/api/customer/profile'],
                ['PUT', '/api/customer/profile/password'],
                ['DELETE', '/api/customer/profile/avatar'],
            ],
            'owner' => [
                ['GET', '/api/owner/me'],
                ['GET', '/api/owner/dashboard'],
                ['GET', '/api/owner/bookings'],
                ['POST', '/api/owner/businesses'],
            ],
            'admin' => [
                ['GET', '/api/admin/me'],
                ['GET', '/api/admin/dashboard'],
                ['GET', '/api/admin/finance/ledger'],
                ['POST', '/api/admin/users'],
            ],
        ];
    }

    public function test_guests_cannot_read_or_mutate_any_portal(): void
    {
        foreach (self::endpoints() as $requests) {
            foreach ($requests as [$method, $url]) {
                $response = $this->json($method, $url, []);
                $this->assertSame(401, $response->getStatusCode(), $method.' '.$url);
            }
        }
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public static function accountStates(): array
    {
        return [
            'active customer' => ['customer', 'active', 'not_applied', ['owner', 'admin'], ['customer']],
            'pending owner' => ['customer', 'active', 'pending', ['owner', 'admin'], ['customer']],
            'rejected owner' => ['customer', 'active', 'rejected', ['owner', 'admin'], ['customer']],
            'suspended owner permission' => ['customer', 'active', 'suspended', ['owner', 'admin'], ['customer']],
            'approved owner' => ['customer', 'active', 'approved', ['admin'], ['customer', 'owner']],
            'suspended customer' => ['customer', 'suspended', 'not_applied', ['customer', 'owner', 'admin'], []],
            'suspended approved owner' => ['customer', 'suspended', 'approved', ['customer', 'owner', 'admin'], []],
            'banned approved owner' => ['customer', 'banned', 'approved', ['customer', 'owner', 'admin'], []],
            'active administrator' => ['admin', 'active', 'not_applied', ['customer', 'owner'], ['admin']],
            'suspended administrator' => ['admin', 'suspended', 'not_applied', ['customer', 'owner', 'admin'], []],
            'banned administrator' => ['admin', 'banned', 'not_applied', ['customer', 'owner', 'admin'], []],
        ];
    }

    #[DataProvider('accountStates')]
    public function test_authenticated_account_cannot_cross_its_role_or_status_boundary(
        string $role,
        string $status,
        string $ownerStatus,
        array $denied,
        array $allowed
    ): void {
        // In-memory identity, as in OwnerAuthorizationTest. Routes and real
        // authorization middleware execute; no fake controller or role guard.
        $user = new User();
        $user->forceFill([
            'id' => 987654321,
            'first_name' => 'Security',
            'last_name' => 'Matrix',
            'email' => 'security-matrix@example.test',
            'role' => $role,
            'status' => $status,
            'owner_status' => $ownerStatus,
        ]);
        $this->actingAs($user, 'web');

        foreach ($denied as $portal) {
            foreach (self::endpoints()[$portal] as [$method, $url]) {
                $response = $this->json($method, $url, []);
                $this->assertSame(403, $response->getStatusCode(), $method.' '.$url);
            }
        }
        foreach ($allowed as $portal) {
            $this->getJson('/api/'.$portal.'/me')
                ->assertOk()
                ->assertJsonPath('data.id', $user->id)
                ->assertJsonMissingPath('data.password')
                ->assertJsonMissingPath('data.remember_token');
        }
    }
}
