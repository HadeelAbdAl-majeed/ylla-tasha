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

class CommunityWorkflowTest extends TestCase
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

    public function test_community_workflow(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin'])->save();
        $business=$this->business($owner); $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service;
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot;
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>2,'status'=>'available'])->save();
        $this->actingAs($customer,'web');
        $url='/api/customer/favorites/business/'.$business->id;
        $this->putJson($url)->assertCreated(); $this->putJson($url)->assertOk(); $this->assertDatabaseCount('favorites',1);
        $id=$this->postJson('/api/customer/bookings',['availability_slot_id'=>$slot->id,'quantity'=>1])->assertCreated()->json('data.id');
        $url='/api/customer/bookings/'.$id.'/review';
        $this->postJson($url,['rating'=>5])->assertStatus(409);
        // Fixture simulates a completed booking; booking workflow has its own tests.
        \App\Models\Booking::findOrFail($id)->forceFill(['status'=>'completed','completed_at'=>now()])->save();
        $review=$this->postJson($url,['rating'=>5])->assertCreated()->json('data.id');
        $this->postJson($url,['rating'=>4])->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $this->getJson('/api/customer/favorites')->assertOk()->assertJsonPath('data.total',0);
        $this->putJson('/api/customer/reviews/'.$review,['rating'=>1])->assertNotFound();
        $this->putJson('/api/owner/reviews/'.$review.'/reply',['reply'=>'Wrong owner'])->assertNotFound();
        $payload=['type'=>'review','id'=>$review,'reason'=>'Test report'];
        $report=$this->postJson('/api/customer/reports',$payload)->assertCreated()->json('data.id');
        $this->postJson('/api/customer/reports',$payload)->assertStatus(409);
        // Report-specific limit must not share the general API counter.
        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/api/customer/reports',$payload)->assertStatus(409);
        }
        $this->postJson('/api/customer/reports',$payload)->assertStatus(429);
        $this->assertDatabaseCount('reports',1);
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->putJson('/api/owner/reviews/'.$review.'/reply',['reply'=>'Thank you'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/reviews/'.$review.'/status',['status'=>'hidden'])->assertOk();
        $this->patchJson('/api/admin/reports/'.$report,['status'=>'resolved','resolution'=>'Reviewed'])->assertOk();
        $this->assertDatabaseHas('reviews',['id'=>$review,'status'=>'hidden']);
    }
}