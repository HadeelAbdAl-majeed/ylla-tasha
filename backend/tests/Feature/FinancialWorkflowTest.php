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

class FinancialWorkflowTest extends TestCase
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

    public function test_sandbox_payment_and_refund(): void
    {
        $owner=$this->owner(); $customer=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin'])->save();
        $business=$this->business($owner); $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $service=new \App\Models\Service;
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'full_payment','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot;
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>2,'status'=>'available'])->save();
        $id=$this->actingAs($customer,'web')->postJson('/api/customer/bookings',['availability_slot_id'=>$slot->id,'quantity'=>1])->assertCreated()->json('data.id');
        $url='/api/customer/bookings/'.$id.'/pay';
        $this->postJson($url)->assertCreated()->assertJsonPath('data.amount','20.000');
        $this->postJson($url)->assertOk(); $this->assertDatabaseCount('payments',1);
        $events = $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.total',2)->json('data.items');
        $this->assertEqualsCanonicalizing(['payment_sandbox_paid','booking_confirmed'],array_column($events,'event'));
        $history='/api/customer/payments?scope=booking';
        $paid=$this->getJson($history.'&status=paid&booking_id='.$id)->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.booking_id',$id)
            ->assertJsonPath('data.data.0.amount','20.000')->assertJsonPath('data.data.0.currency','JOD')
            ->assertJsonPath('data.data.0.is_sandbox',true)->assertJsonPath('data.data.0.refunds',[])
            ->json('data.data.0');
        $this->assertArrayNotHasKey('idempotency_key',$paid);
        $this->assertArrayNotHasKey('provider_reference',$paid);
        $this->assertArrayNotHasKey('user_id',$paid);
        $this->assertNotEmpty($paid['booking']['booking_number']);
        $this->getJson($history.'&status=refunded')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($history.'&booking_id=999999')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($history.'&page=10001')->assertUnprocessable();
        $this->getJson($history.'&status=invalid')->assertUnprocessable();
        $this->getJson('/api/customer/payments?scope=invalid')->assertUnprocessable();
        $this->getJson($history.'&booking_id=0')->assertUnprocessable();
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->getJson($history.'&booking_id='.$id)->assertOk()->assertJsonPath('data.total',0);
        $this->getJson('/api/customer/payments')->assertOk()->assertJsonPath('data.total',0);
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $url='/api/admin/finance/bookings/'.$id.'/refund';
        $this->postJson($url,['reason'=>'Test cancellation'])->assertCreated();
        $this->postJson($url,['reason'=>'Test cancellation'])->assertOk();
        $this->assertDatabaseCount('refunds',1);
        $this->assertDatabaseHas('bookings',['id'=>$id,'status'=>'cancelled']);
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $refunded=$this->getJson($history.'&status=refunded')->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.status','refunded')
            ->assertJsonPath('data.data.0.refunds.0.amount','20.000')
            ->assertJsonPath('data.data.0.refunds.0.status','refunded')->json('data.data.0');
        $this->assertSame($paid['id'],$refunded['id']);
        $this->assertNotNull($refunded['refunds'][0]['refunded_at']);
        $events = $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.total',4)->json('data.items');
        $this->assertEqualsCanonicalizing(['payment_sandbox_paid','booking_confirmed','payment_sandbox_refunded','booking_cancelled'],array_column($events,'event'));
        foreach(['processed_by','reason','provider_reference'] as $key) $this->assertArrayNotHasKey($key,$refunded['refunds'][0]);
        $this->getJson($history.'&status=paid')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson('/api/customer/payments')->assertOk()->assertJsonPath('data.total',1);
        $this->assertDatabaseCount('payments',1);
        $this->assertDatabaseCount('refunds',1);
    }
}