<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AdminRouteCoverageTest extends TestCase
{
    public function test_admin_api_inventory_remains_complete_and_protected(): void
    {
        $expected = [
            'GET me', 'GET dashboard', 'GET verifications', 'GET verifications/{verification}',
            'PATCH verifications/{verification}/approve', 'PATCH verifications/{verification}/reject',
            'GET verifications/{verification}/documents/{document}', 'GET bookings', 'GET bookings/{booking}',
            'GET operations/overview', 'GET finance/payments', 'GET finance/refunds', 'GET finance/ledger',
            'GET availability-slots', 'GET offers', 'GET ai-plans', 'GET subscription-plans',
            'PATCH subscription-plans/{plan}', 'GET reviews', 'PATCH reviews/{review}/status',
            'GET reports', 'PATCH reports/{report}', 'GET subscriptions', 'GET advertisements',
            'PATCH advertisements/{ad}', 'GET trips', 'PATCH trips/{trip}/cancel',
            'GET local-guides', 'PATCH local-guides/{guide}',
            'GET finance/dashboard', 'GET finance/refundable-payments', 'POST finance/bookings/{booking}/refund',
            'GET finance/eligible-settlements', 'GET finance/settlements', 'POST finance/bookings/{booking}/settle',
            'GET finance/withdrawals', 'PATCH finance/withdrawals/{withdrawal}',
        ];
        foreach (['users'=>'user','categories'=>'category','locations'=>'location','businesses'=>'business','services'=>'service'] as $resource=>$parameter) {
            $expected[] = 'GET '.$resource;
            $expected[] = 'POST '.$resource;
            foreach (['GET','PUT','PATCH','DELETE'] as $method) {
                $expected[] = $method.' '.$resource.'/{'.$parameter.'}';
            }
        }
        $actual = [];
        foreach (Route::getRoutes() as $route) {
            if (!str_starts_with($route->uri(), 'api/admin/')) continue;
            $path = substr($route->uri(), strlen('api/admin/'));
            $middleware = $route->gatherMiddleware();
            $this->assertContains('auth:sanctum', $middleware, $path);
            $this->assertContains('admin', $middleware, $path);
            foreach ($route->methods() as $method) {
                if ($method !== 'HEAD') $actual[] = $method.' '.$path;
            }
        }
        sort($expected);
        sort($actual);
        $this->assertSame($expected, $actual);
    }
}
