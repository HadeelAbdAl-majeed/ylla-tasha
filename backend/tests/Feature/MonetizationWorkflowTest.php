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

class MonetizationWorkflowTest extends TestCase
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

    public function test_monetization(): void
    {
        $owner=$this->owner(); $other=$this->owner(); $admin=$this->owner(); $admin->forceFill(['role'=>'admin'])->save();
        $b=$this->business($owner); $b->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $this->seed(\Database\Seeders\SubscriptionPlanSeeder::class);
        $plan=\App\Models\SubscriptionPlan::where('slug','pro')->firstOrFail();
        $url='/api/owner/businesses/'.$b->id; $payload=['plan_id'=>$plan->id,'request_id'=>(string)Str::uuid()];
        $this->actingAs($other,'web')->postJson($url.'/subscriptions',$payload)->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->postJson($url.'/subscriptions',$payload)->assertCreated()->assertJsonPath('data.commission_rate','7.00');
        $this->postJson($url.'/subscriptions',$payload)->assertOk();
        $this->assertDatabaseCount('payments',1);
        $this->postJson($url.'/subscriptions',array_merge($payload,['request_id'=>(string)Str::uuid()]))->assertStatus(409);
        $id=$this->postJson($url.'/advertisements',['title_en'=>'Tour','type'=>'featured','starts_at'=>now()->addDay()->toDateTimeString()])->assertCreated()->json('data.id');
        $pay=$url.'/advertisements/'.$id.'/pay'; $this->postJson($pay)->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/advertisements/'.$id,['action'=>'approve'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->postJson($pay)->assertCreated(); $this->postJson($pay)->assertOk();
        $this->assertDatabaseCount('payments',2);
        $this->getJson('/api/discovery/advertisements')->assertOk()->assertJsonPath('data.total',0);
        $this->travel(2)->days();
        $this->getJson('/api/discovery/advertisements')->assertOk()->assertJsonPath('data.total',1);
        $this->travelBack();
    }
}