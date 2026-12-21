<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Business;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminOperationsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Use a dedicated MySQL testing database
        $database = getenv('DB_DATABASE');

        if (
            !app()->environment('testing')
            || !preg_match(
                '/^ylla_tasha_test_[a-f0-9]{12}$/D',
                (string) $database
            )
        ) {
            throw new \RuntimeException(
                'Unsafe testing database configuration.'
            );
        }

        config([
            'database.default' => 'mysql',
            'database.connections.mysql.database' => $database,
            'database.connections.mysql.url' => null,
        ]);

        DB::purge('mysql');

        $actual = DB::selectOne(
            'SELECT DATABASE() AS database_name'
        )->database_name;

        if ($actual !== $database) {
            throw new \RuntimeException(
                'Testing database isolation failed.'
            );
        }

        // Never run database tests against development data
        $this->assertTrue(app()->environment('testing'));

        $this->assertSame(
            'mysql',
            config('database.default')
        );

        $this->assertSame(
            getenv('DB_DATABASE'),
            config('database.connections.mysql.database')
        );

        $this->artisan('migrate:fresh', [
            '--force' => true,
        ])->assertExitCode(0);

        Storage::fake('local');
    }

    private function owner(): User
    {
        $user = new User();

        $user->forceFill([
            'first_name' => 'Test',
            'last_name' => 'Owner',
            'email' => Str::uuid() . '@example.test',
            'phone' => '0790000000',
            'password' => Hash::make('TestPassword123'),
            'role' => 'customer',
            'status' => 'active',
            'owner_status' => 'approved',
            'preferred_language' => 'en',
        ]);

        $user->save();

        return $user;
    }

    private function payload(): array
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name_en' => 'Test Tourism',
            'name_ar' => 'Test Tourism',
            'slug' => Str::uuid()->toString(),
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $locationId = DB::table('locations')->insertGetId([
            'name_en' => 'Jordan',
            'type' => 'country',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return [
            'name_en' => 'Test Tourism Business',
            'category_id' => $categoryId,
            'location_id' => $locationId,
        ];
    }

    private function business(User $owner): Business
    {
        $business = new Business();

        $business->forceFill(array_merge(
            $this->payload(),
            [
                'owner_id' => $owner->id,
                'slug' => Str::uuid()->toString(),
                'type' => 'commercial',
                'status' => 'draft',
                'verification_status' => 'not_applied',
            ]
        ));

        $business->save();

        return $business;
    }

    public function test_admin_operations(): void
    {
        $customer=$this->owner();
        $admin=$this->owner(); $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $paths=['operations/overview','finance/payments','finance/refunds','finance/ledger','availability-slots','offers','ai-plans','subscription-plans'];
        $this->getJson('/api/admin/operations/overview')->assertUnauthorized();
        $this->actingAs($customer,'web');
        foreach($paths as $path) $this->getJson('/api/admin/'.$path)->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        foreach($paths as $path) $this->getJson('/api/admin/'.$path)->assertOk()->assertJsonPath('success',true);
        $this->getJson('/api/admin/finance/payments?per_page=101')->assertUnprocessable();
        $plan=\App\Models\SubscriptionPlan::create(['name_en'=>'Test plan','slug'=>'test-plan','monthly_price'=>10,'commission_rate'=>10,'advertising_credit'=>0,'is_active'=>true]);
        $url='/api/admin/subscription-plans/'.$plan->id;
        $this->patchJson($url,['commission_rate'=>101])->assertUnprocessable();
        $this->patchJson($url,['commission_rate'=>7])->assertOk()->assertJsonPath('data.commission_rate','7.00');
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->patchJson($url,['commission_rate'=>1])->assertForbidden();
    }
}