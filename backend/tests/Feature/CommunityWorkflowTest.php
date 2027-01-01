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

    public function test_customer_saved_experiences_are_private_and_reversible(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner();
        $business=$this->business($owner); $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service;
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Saved Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true])->save();
        $this->getJson('/api/customer/favorites')->assertUnauthorized();
        $this->actingAs($customer,'web');
        $url='/api/customer/favorites/service/'.$service->id;
        $status='/api/customer/favorites/status?type=service&ids[]='.$service->id;
        $this->getJson($status)->assertOk()->assertJsonPath('data.saved_ids',[]);
        $this->putJson($url)->assertCreated();
        $this->putJson($url)->assertOk();
        $this->getJson($status)->assertOk()->assertJsonPath('data.saved_ids.0',$service->id);
        $this->getJson('/api/customer/favorites?type=service')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.target.name_en','Saved Tour')
            ->assertJsonPath('data.data.0.target.pricing_unit','per_person')
            ->assertJsonPath('data.data.0.target.location.name_en','Jordan');
        $this->getJson('/api/customer/favorites?type=business')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson('/api/customer/favorites/status?type=service&ids[]=0')->assertUnprocessable();
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $this->getJson($status)->assertOk()->assertJsonPath('data.saved_ids',[]);
        $this->deleteJson($url)->assertOk();
        $this->assertDatabaseCount('favorites',1);
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->deleteJson($url)->assertOk();
        $this->getJson($status)->assertOk()->assertJsonPath('data.saved_ids',[]);
        $this->putJson($url)->assertCreated();
        $service->delete();
        $this->getJson('/api/customer/favorites')->assertOk()->assertJsonPath('data.data.0.target',null);
        $this->deleteJson($url)->assertOk();
        $this->assertDatabaseCount('favorites',0);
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
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $this->getJson('/api/customer/reports?status=resolved')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.id',$report)->assertJsonPath('data.data.0.reportable_type','review')
            ->assertJsonPath('data.data.0.target',null);
        $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.items.0.event','report_resolved');
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $events = $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.total',3)->json('data.items');
        $this->assertEqualsCanonicalizing(['booking_confirmed','booking_completed','review_reply'],array_column($events,'event'));
    }

    public function test_customer_report_history_filters_privacy_and_public_targets(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin'])->save();
        $business=$this->business($owner);
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $trip=new \App\Models\Trip;
        $trip->forceFill(['organizer_id'=>$owner->id,'location_id'=>$business->location_id,'title'=>'Community hike',
            'description'=>'A test outing','meeting_point'=>'Visitor center','starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),
            'max_participants'=>4,'estimated_cost'=>5,'status'=>'open'])->save();

        $this->actingAs($customer,'web');
        $url='/api/customer/reports';
        $reportBusiness=$this->postJson($url,['type'=>'business','id'=>$business->id,'reason'=>'Safety concern','description'=>'Test details'])
            ->assertCreated()->json('data.id');
        $reportTrip=$this->postJson($url,['type'=>'trip','id'=>$trip->id,'reason'=>'Misleading information'])
            ->assertCreated()->json('data.id');
        $reportUser=$this->postJson($url,['type'=>'user','id'=>$owner->id,'reason'=>'Other','description'=>'Test concern'])
            ->assertCreated()->json('data.id');
        $this->postJson($url,['type'=>'user','id'=>$customer->id,'reason'=>'Self report'])->assertUnprocessable();
        $this->postJson($url,['type'=>'business','id'=>$business->id,'reason'=>'Duplicate'])->assertStatus(409);
        $this->getJson($url.'?status=invalid')->assertUnprocessable();
        $this->getJson($url.'?page=10001')->assertUnprocessable();
        $history=$this->getJson($url.'?status=pending')->assertOk()->assertJsonPath('data.total',3)->json('data.data');
        $byId=collect($history)->keyBy('id');
        $this->assertSame($business->name_en,$byId[$reportBusiness]['target']['name_en']);
        $this->assertSame('Community hike',$byId[$reportTrip]['target']['title']);
        $this->assertNull($byId[$reportUser]['target']);
        foreach($history as $item) {
            $this->assertArrayNotHasKey('reviewed_by',$item);
            $this->assertArrayNotHasKey('resolution',$item);
            $this->assertArrayNotHasKey('reporter_id',$item);
        }
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $this->getJson($url)->assertOk()->assertJsonPath('data.total',0);
        $this->postJson($url,['type'=>'service','id'=>1,'reason'=>'Unsupported'])->assertUnprocessable();
        $this->postJson($url,['type'=>'business','id'=>999999,'reason'=>'Missing'])->assertNotFound();
        $this->patchJson('/api/admin/reports/'.$reportBusiness,['status'=>'resolved','resolution'=>'Forbidden'])->assertForbidden();

        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/reports/'.$reportBusiness,['status'=>'reviewing'])->assertOk();
        $this->patchJson('/api/admin/reports/'.$reportTrip,['status'=>'resolved','resolution'=>'Internal decision'])->assertOk();
        $this->patchJson('/api/admin/reports/'.$reportUser,['status'=>'dismissed','resolution'=>'Internal decision'])->assertOk();
        $this->patchJson('/api/admin/reports/'.$reportTrip,['status'=>'reviewing'])->assertStatus(409);

        // Previously reported places remain in the customer's history when no longer public.
        $business->forceFill(['status'=>'draft'])->save();
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->getJson($url.'?status=reviewing')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.id',$reportBusiness)->assertJsonPath('data.data.0.target',null);
        $resolved=$this->getJson($url.'?status=resolved')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.id',$reportTrip)->json('data.data.0');
        $this->assertNotNull($resolved['resolved_at']);
        $this->assertArrayNotHasKey('resolution',$resolved);
        $this->assertArrayNotHasKey('reviewed_by',$resolved);
        $this->getJson($url.'?status=dismissed')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$reportUser);
        $this->getJson($url.'?status=pending')->assertOk()->assertJsonPath('data.total',0);
        $this->assertDatabaseCount('reports',3);
    }

    public function test_customer_reviews_ready_submitted_and_moderation_are_server_owned(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin'])->save();
        $business=$this->business($owner); $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service;
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Review Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot;
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>6,'status'=>'available'])->save();
        $this->getJson('/api/customer/reviews?view=ready')->assertUnauthorized();
        $this->actingAs($customer,'web');
        $booking=$this->postJson('/api/customer/bookings',['availability_slot_id'=>$slot->id,'quantity'=>1])->assertCreated()->json('data.id');
        $url='/api/customer/bookings/'.$booking;
        $this->getJson($url)->assertOk()->assertJsonPath('data.can_review',false);
        $this->getJson('/api/customer/reviews?view=ready')->assertOk()->assertJsonPath('summary.ready',0)->assertJsonPath('summary.submitted',0);
        $this->postJson($url.'/review',['rating'=>5])->assertStatus(409);
        \App\Models\Booking::findOrFail($booking)->forceFill(['status'=>'completed','completed_at'=>now()])->save();
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $otherBooking=$this->postJson('/api/customer/bookings',['availability_slot_id'=>$slot->id,'quantity'=>1])->assertCreated()->json('data.id');
        \App\Models\Booking::findOrFail($otherBooking)->forceFill(['status'=>'completed','completed_at'=>now()])->save();
        $this->getJson('/api/customer/reviews?view=ready')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$otherBooking);
        $this->postJson($url.'/review',['rating'=>5])->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->getJson('/api/customer/reviews?view=invalid')->assertUnprocessable();
        $this->getJson('/api/customer/reviews?view=ready&page=0')->assertUnprocessable();
        $this->getJson($url)->assertOk()->assertJsonPath('data.can_review',true);
        $this->getJson('/api/customer/bookings?filter=completed')->assertOk()->assertJsonPath('data.data.0.can_review',true);
        $this->getJson('/api/customer/reviews?view=ready')->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('summary.ready',1)
            ->assertJsonPath('data.data.0.id',$booking)
            ->assertJsonPath('data.data.0.availability_slot.service.name_en','Review Tour');
        // Experience-specific reviews remain private.
        $scoped = '/api/customer/reviews?service_id='.$service->id;
        $this->getJson($scoped.'&view=ready')->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$booking);
        $this->getJson('/api/customer/reviews?view=ready&service_id='.($service->id+1000000))
            ->assertOk()->assertJsonPath('summary.ready',0)->assertJsonPath('summary.submitted',0);
        $this->getJson('/api/customer/reviews?service_id=0')->assertUnprocessable();
        $this->getJson('/api/customer/reviews?view=ready&page=2')->assertOk()->assertJsonPath('data.data',[])->assertJsonPath('summary.ready',1);
        $this->postJson($url.'/review',['rating'=>0])->assertUnprocessable();
        $this->postJson($url.'/review',['rating'=>5,'comment'=>str_repeat('a',3001)])->assertUnprocessable();
        $review=$this->postJson($url.'/review',['rating'=>5,'comment'=>null])->assertCreated()->json('data.id');
        $this->postJson($url.'/review',['rating'=>4])->assertStatus(409);
        $this->getJson($url)->assertOk()->assertJsonPath('data.can_review',false);
        $this->getJson('/api/customer/reviews')->assertOk()->assertJsonPath('summary.ready',0)
            ->assertJsonPath('summary.submitted',1)->assertJsonPath('data.data.0.id',$review)
            ->assertJsonPath('data.data.0.service.name_en','Review Tour')
            ->assertJsonPath('data.data.0.business.location.name_en','Jordan');
        $this->getJson($scoped.'&view=ready')->assertOk()->assertJsonPath('summary.ready',0)->assertJsonPath('summary.submitted',1);
        $this->getJson($scoped.'&view=submitted')->assertOk()->assertJsonPath('data.data.0.id',$review);
        $this->getJson('/api/customer/reviews?view=submitted&service_id='.($service->id+1000000))
            ->assertOk()->assertJsonPath('data.total',0);
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->putJson('/api/owner/reviews/'.$review.'/reply',['reply'=>'Thank you'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->putJson('/api/customer/reviews/'.$review,['rating'=>4,'comment'=>'Updated'])->assertOk()->assertJsonPath('data.owner_reply','Thank you');
        $this->getJson('/api/customer/reviews?view=submitted')->assertOk()->assertJsonPath('data.data.0.rating',4)->assertJsonPath('data.data.0.owner_reply','Thank you');
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/reviews/'.$review.'/status',['status'=>'hidden'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->getJson('/api/customer/reviews?view=submitted')->assertOk()->assertJsonPath('data.data.0.status','hidden');
        $this->putJson('/api/customer/reviews/'.$review,['rating'=>3])->assertStatus(409);
        $this->getJson('/api/customer/reviews?view=ready')->assertOk()->assertJsonPath('summary.ready',0);
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/reviews/'.$review.'/status',['status'=>'removed'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->getJson('/api/customer/reviews')->assertOk()->assertJsonPath('data.data.0.status','removed')->assertJsonPath('summary.ready',0);
        $this->putJson('/api/customer/reviews/'.$review,['rating'=>3])->assertStatus(409);
        $this->postJson($url.'/review',['rating'=>3])->assertStatus(409);
        // Historic service names remain readable after a provider archives a service.
        $service->delete();
        $this->getJson('/api/customer/reviews')->assertOk()->assertJsonPath('data.data.0.service.name_en','Review Tour');
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $this->getJson('/api/customer/reviews')->assertOk()->assertJsonPath('data.total',0)->assertJsonPath('summary.ready',1);
        $this->putJson('/api/customer/reviews/'.$review,['rating'=>1])->assertNotFound();
        $this->assertDatabaseCount('reviews',1);
    }
}
