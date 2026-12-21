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
}