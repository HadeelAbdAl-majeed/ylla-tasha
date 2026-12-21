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

class DiscoveryTest extends TestCase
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

    public function test_public_visibility_and_search(): void
    {
        $owner=$this->owner(); $business=$this->business($owner);
        $url='/api/discovery/businesses';
        $this->getJson($url.'/'.$business->id)->assertNotFound();
        $business->forceFill(['status'=>'active','verification_status'=>'approved','name_en'=>'Petra Tour'])->save();
        $this->getJson($url.'?q=Petra')->assertOk()->assertJsonPath('data.total',1)->assertJsonMissingPath('data.data.0.owner_id');
        $this->getJson($url.'/'.$business->id)->assertOk();
        $this->getJson('/api/discovery/home')->assertOk();
        $this->getJson('/api/discovery/categories')->assertOk();
        $this->getJson('/api/discovery/locations')->assertOk();
        $this->getJson('/api/discovery/offers')->assertOk();
        $this->getJson($url.'/'.$business->id.'/reviews')->assertOk();
        $owner->forceFill(['status'=>'suspended'])->save();
        $this->getJson($url.'/'.$business->id)->assertNotFound();
    }
    public function test_service_discovery_and_slots(): void
    {
        $owner=$this->owner(); $business=$this->business($owner);
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service();
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'full_payment','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot();
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>5,'status'=>'available'])->save();
        $this->getJson('/api/discovery/services?min_price=10&max_price=30')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.business.location.name_en', 'Jordan')
            ->assertJsonMissingPath('data.data.0.business.owner_id')
            ->assertJsonMissingPath('data.data.0.business.email');
        $this->getJson('/api/discovery/home')
            ->assertOk()
            ->assertJsonPath('data.services.0.business.location.name_en', 'Jordan');
        $this->getJson('/api/discovery/businesses/'.$business->id)
            ->assertOk()
            ->assertJsonPath('data.services.0.business.location.name_en', 'Jordan');
        $this->getJson('/api/discovery/services/'.$service->id)
            ->assertOk()
            ->assertJsonPath('data.business.location.name_en', 'Jordan');

        $availabilityUrl = '/api/discovery/services/'.$service->id.'/availability';
        $this->getJson($availabilityUrl)
            ->assertOk()->assertJsonPath('data.data.0.remaining_capacity', 5);

        // A service limit must also constrain a larger slot.
        $service->forceFill(['capacity' => 3])->save();
        $this->getJson($availabilityUrl)
            ->assertOk()->assertJsonPath('data.data.0.remaining_capacity', 3);

        $customer = $this->owner();
        $this->actingAs($customer, 'web')
            ->postJson('/api/customer/bookings', [
                'availability_slot_id' => $slot->id,
                'quantity' => 4,
            ])->assertStatus(409);

        $this->postJson('/api/customer/bookings', [
            'availability_slot_id' => $slot->id,
            'quantity' => 2,
        ])->assertCreated();
        $this->getJson($availabilityUrl)
            ->assertOk()->assertJsonPath('data.data.0.remaining_capacity', 1);

        $this->postJson('/api/customer/bookings', [
            'availability_slot_id' => $slot->id,
            'quantity' => 1,
        ])->assertCreated();
        $this->getJson($availabilityUrl)->assertOk()->assertJsonCount(0, 'data.data');

        $service->forceFill(['status'=>'inactive'])->save();
        $this->getJson('/api/discovery/services/'.$service->id)->assertNotFound();
    }

    public function test_date_search_matches_jordan_day_capacity_and_actual_price(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);
        $business->forceFill(['status' => 'active', 'verification_status' => 'approved'])->save();
        $service = new \App\Models\Service();
        $service->forceFill([
            'business_id' => $business->id,
            'name_en' => 'Dated Tour',
            'type' => 'activity',
            'price' => 30,
            'pricing_unit' => 'per_person',
            'payment_type' => 'pay_on_arrival',
            'capacity' => 2,
            'status' => 'active',
            'is_bookable' => true,
        ])->save();

        $day = \Carbon\CarbonImmutable::now('Asia/Amman')->addDays(2)->startOfDay();
        $zone = config('app.timezone', 'UTC');
        $createSlot = function ($start, $price, $status = 'available') use ($service, $zone) {
            $slot = new \App\Models\AvailabilitySlot();
            $slot->forceFill([
                'service_id' => $service->id,
                'starts_at' => $start->setTimezone($zone),
                'ends_at' => $start->addHour()->setTimezone($zone),
                'price_override' => $price,
                'capacity' => 2,
                'status' => $status,
            ])->save();
            return $slot;
        };

        // Slots on the previous day, next day, and blocked slots must not match.
        $createSlot($day->subHour(), 1);
        $createSlot($day->addDay(), 2);
        $createSlot($day->addHours(4), 3, 'blocked');
        $matching = $createSlot($day, 15);
        $createSlot($day->addHours(6), 50);

        $query = '/api/discovery/services?date='.$day->toDateString();
        $this->getJson($query.'&max_price=20&sort=price_asc')
            ->assertOk()->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.id', $service->id)
            ->assertJsonPath('data.data.0.available_from_price', fn ($price) => (float) $price === 15.0);
        $this->getJson($query.'&max_price=10')->assertOk()->assertJsonPath('data.total', 0);
        $this->getJson('/api/discovery/services?max_price=20')->assertOk()->assertJsonPath('data.total', 0);
        $this->getJson('/api/discovery/services?date=2027-02-30')->assertStatus(422);
        $this->getJson('/api/discovery/services?date='.$day->subDays(10)->toDateString())->assertStatus(422);
        $this->getJson($query.'&min_price=20&max_price=10')->assertStatus(422);

        $service->forceFill(['is_bookable' => false])->save();
        $this->getJson($query)->assertOk()->assertJsonPath('data.total', 0);
        $service->forceFill(['is_bookable' => true])->save();

        $customer = $this->owner();
        $this->actingAs($customer, 'web')->postJson('/api/customer/bookings', [
            'availability_slot_id' => $matching->id,
            'quantity' => 2,
        ])->assertCreated();

        // The 15 JOD slot is now full; only the 50 JOD slot remains that day.
        $this->getJson($query.'&max_price=20')->assertOk()->assertJsonPath('data.total', 0);
        $this->getJson($query)->assertOk()->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.available_from_price', fn ($price) => (float) $price === 50.0);

        // A notice requirement beyond the day must exclude all its slots.
        $service->forceFill(['minimum_notice_minutes' => 10080])->save();
        $this->getJson($query)->assertOk()->assertJsonPath('data.total', 0);
    }
    public function test_experience_detail_date_and_review_scope(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service = new \App\Models\Service();
        $service->forceFill([
            'business_id'=>$business->id,'name_en'=>'Detail Tour','type'=>'activity',
            'price'=>25,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival',
            'status'=>'active','is_bookable'=>true,'capacity'=>3,
        ])->save();
        $other = $service->replicate();
        $other->name_en = 'Other Tour';
        $other->save();
        $day = \Carbon\CarbonImmutable::now('Asia/Amman')->addDays(2)->startOfDay();
        $zone = config('app.timezone', 'UTC');
        foreach ([$day->subHour(), $day, $day->addDay()] as $start) {
            $slot = new \App\Models\AvailabilitySlot();
            $slot->forceFill([
                'service_id'=>$service->id,'starts_at'=>$start->setTimezone($zone),
                'ends_at'=>$start->addHour()->setTimezone($zone),'capacity'=>5,
                'status'=>'available','price_override'=>18,
            ])->save();
        }
        $base = '/api/discovery/services/'.$service->id;
        $this->getJson($base)->assertOk()
            ->assertJsonPath('data.business.type','commercial')
            ->assertJsonPath('data.business.verification_status','approved')
            ->assertJsonMissingPath('data.business.owner_id');
        $this->getJson($base.'/availability?date='.$day->toDateString())
            ->assertOk()->assertJsonCount(1,'data.data')
            ->assertJsonPath('data.data.0.remaining_capacity',3)
            ->assertJsonPath('data.data.0.price',fn ($price) => (float) $price === 18.0);
        $this->getJson($base.'/availability?date=2027-02-30')->assertStatus(422);
        $this->getJson($base.'/availability?date='.$day->subDays(10)->toDateString())->assertStatus(422);
        $customer = $this->owner();
        foreach ([[$service->id,'published','Visible service review'],[$service->id,'hidden','Hidden review'],[$other->id,'published','Other service review']] as [$id,$status,$comment]) {
            DB::table('reviews')->insert([
                'user_id'=>$customer->id,'business_id'=>$business->id,'service_id'=>$id,
                'rating'=>5,'comment'=>$comment,'status'=>$status,'created_at'=>now(),'updated_at'=>now(),
            ]);
        }
        $this->getJson($base.'/reviews')->assertOk()
            ->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.comment','Visible service review')
            ->assertJsonMissingPath('data.data.0.user_id');
        $service->forceFill(['status'=>'inactive'])->save();
        $this->getJson($base.'/reviews')->assertNotFound();
        $this->getJson($base.'/availability')->assertNotFound();
    }
}
