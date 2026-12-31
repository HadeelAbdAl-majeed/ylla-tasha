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

class BookingWorkflowTest extends TestCase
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

    public function test_booking_capacity_and_isolation(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner();
        $business=$this->business($owner);
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service();
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot();
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>2,'status'=>'available'])->save();
        $url='/api/customer/bookings'; $payload=['availability_slot_id'=>$slot->id,'quantity'=>2];
        $this->actingAs($customer,'web')->postJson($url.'/preview',$payload)->assertOk()->assertJsonPath('data.total_amount','40.000');
        $id=$this->postJson($url,$payload)->assertCreated()->assertJsonPath('data.status','confirmed')->json('data.id');
        $this->postJson($url,$payload)->assertStatus(409);
        // Reset cached Sanctum and web guards before changing the test identity.
        $this->app['auth']->forgetGuards();
        $this->actingAs($other,'web');
        $this->getJson('/api/customer/me')->assertOk()->assertJsonPath('data.id',$other->id);
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->patchJson($url.'/'.$id.'/cancel')->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->actingAs($customer,'web')->patchJson($url.'/'.$id.'/cancel')->assertOk()->assertJsonPath('data.status','cancelled');
        $this->postJson($url,$payload)->assertCreated();
    }

    public function test_checkout_quote_drift_and_replay_are_safe(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner();
        $business=$this->business($owner);
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service();
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'full_payment','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot();
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>2,'status'=>'available'])->save();
        $url='/api/customer/bookings';
        $input=['availability_slot_id'=>$slot->id,'quantity'=>2];
        $this->actingAs($customer,'web');
        $quote=$this->postJson($url.'/preview',$input)->assertOk()->json('data');
        $key=(string)Str::uuid();
        $checkout=$input+['checkout_key'=>$key,'expected_quote'=>$quote['checkout_fingerprint']];
        $service->forceFill(['price'=>25])->save();
        $this->postJson($url,$checkout)->assertStatus(409);
        $this->assertDatabaseCount('bookings',0);
        $checkout['expected_quote']=$this->postJson($url.'/preview',$input)->assertOk()->json('data.checkout_fingerprint');
        $id=$this->postJson($url,$checkout)->assertCreated()->assertJsonPath('data.status','pending_payment')->json('data.id');
        $this->postJson($url,$checkout)->assertCreated()->assertJsonPath('data.id',$id);
        $this->getJson($url.'?dashboard=1')->assertOk()
            ->assertJsonPath('dashboard.summary.pending',1)
            ->assertJsonPath('dashboard.summary.upcoming',0)
            ->assertJsonPath('dashboard.pending.0.availability_slot.service.name_en','Tour')
            ->assertJsonPath('dashboard.pending.0.display_status','pending_payment');
        $this->getJson($url.'?filter=pending')->assertOk()->assertJsonPath('data.total',1);
        $this->getJson($url.'?filter=completed')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonPath('data.can_cancel',true);
        $this->postJson($url,array_replace($checkout,['quantity'=>1]))->assertStatus(409);
        $this->assertDatabaseCount('bookings',1);
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonPath('data.availability_slot.service_id',$service->id);
        $this->postJson($url.'/'.$id.'/pay')->assertSuccessful();
        $this->postJson($url.'/'.$id.'/pay')->assertSuccessful();
        $this->assertDatabaseCount('payments',1);
        $this->getJson($url.'/'.$id)->assertOk()->assertJsonPath('data.status','confirmed')->assertJsonPath('data.can_cancel',false);
        $this->getJson($url.'?dashboard=1')->assertOk()
            ->assertJsonPath('dashboard.summary.upcoming',1)
            ->assertJsonPath('dashboard.summary.pending',0)
            ->assertJsonPath('dashboard.upcoming.0.id',$id);
        $this->app['auth']->forgetGuards();
        $this->actingAs($other,'web')->getJson($url.'/'.$id)->assertNotFound();
        $this->getJson($url.'?dashboard=1')->assertOk()->assertJsonPath('data.total',0)
            ->assertJsonPath('dashboard.summary.upcoming',0)->assertJsonCount(0,'dashboard.upcoming');
    }
    public function test_offer_discovery_and_checkout(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner();
        $business=$this->business($owner);
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service();
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'full_payment','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot();
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>2,'status'=>'available'])->save();
        $url='/api/customer/bookings';
        $input=['availability_slot_id'=>$slot->id,'quantity'=>2];
        $this->actingAs($customer,'web');

        $o=new \App\Models\Offer();
        $o->forceFill(['business_id'=>$business->id,'service_id'=>$service->id,'title_en'=>'Weekend deal',
            'offer_type'=>'group','discount_type'=>'percentage','discount_value'=>25,'minimum_quantity'=>2,
            'usage_limit'=>1,'status'=>'active','starts_at'=>now()->subHour(),'ends_at'=>now()->addDays(2)])->save();
        $feed='/api/discovery/offers?view=cards&q=Weekend&location_id='.$business->location_id;
        $this->getJson($feed)->assertOk()->assertJsonPath('data.total',1);
        $this->getJson($feed.'&max_price=29')->assertOk()->assertJsonPath('data.total',0);
        $input['offer_id']=$o->id;
        $this->postJson($url.'/preview',array_replace($input,['quantity'=>1]))->assertStatus(409);
        $quote=$this->postJson($url.'/preview',$input)->assertOk()->assertJsonPath('data.total_amount','30.000')->json('data');
        $otherOffer=$o->replicate();
        $otherOffer->forceFill(['discount_type'=>'fixed_amount','discount_value'=>10,'title_en'=>'Fixed'])->save();
        $checkout=$input+['checkout_key'=>(string)Str::uuid(),'expected_quote'=>$quote['checkout_fingerprint']];
        $this->postJson($url,array_replace($checkout,['offer_id'=>$otherOffer->id]))->assertStatus(409);
        $otherOffer->forceFill(['ends_at'=>now()->subMinute()])->save();
        $this->postJson($url.'/preview',array_replace($input,['offer_id'=>$otherOffer->id]))->assertNotFound();
        $this->postJson($url,$checkout)->assertCreated()->assertJsonPath('data.discount_amount','10.000');
        $this->getJson($feed)->assertOk()->assertJsonPath('data.total',0);
    }
}
