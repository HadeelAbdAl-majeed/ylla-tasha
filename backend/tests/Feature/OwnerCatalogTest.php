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

class OwnerCatalogTest extends TestCase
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

    public function test_catalog_owner_isolation(): void
    {
        $owner=$this->owner(); $other=$this->business($this->owner());
        $this->actingAs($owner,'web')->getJson('/api/owner/businesses/'.$other->id.'/services')->assertNotFound();
    }
    public function test_service_slot_offer_and_media_workflow(): void
    {
        Storage::fake('public');
        $owner=$this->owner(); $business=$this->business($owner);
        $url='/api/owner/businesses/'.$business->id;
        $this->actingAs($owner,'web');
        $payload=['name_en'=>'Tour','type'=>'activity','price'=>20,'pricing_unit'=>'per_person','payment_type'=>'full_payment','capacity'=>10,'minimum_notice_minutes'=>0,'environment'=>'outdoor','is_bookable'=>true,'status'=>'active'];
        $this->postJson($url.'/services',$payload)->assertConflict();
        $business->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $id=$this->postJson($url.'/services',$payload)->assertCreated()->json('data.id');
        $slots=$url.'/services/'.$id.'/slots';
        $slot=['starts_at'=>now()->addDay()->format('Y-m-d H:i:s'),'ends_at'=>now()->addDay()->addHour()->format('Y-m-d H:i:s'),'capacity'=>5,'status'=>'available'];
        $this->postJson($slots,$slot)->assertCreated();
        $this->postJson($slots,$slot)->assertConflict();
        $this->postJson($url.'/offers',['service_id'=>$id,'title_en'=>'Summer','offer_type'=>'seasonal','discount_type'=>'percentage','discount_value'=>10,'starts_at'=>now()->format('Y-m-d H:i:s'),'ends_at'=>now()->addDays(2)->format('Y-m-d H:i:s'),'minimum_quantity'=>1,'status'=>'active'])->assertCreated();
        $this->post($url.'/media',['file'=>UploadedFile::fake()->image('tour.jpg'),'is_primary'=>true],['Accept'=>'application/json'])->assertCreated()->assertJsonPath('data.is_primary',true);
        $this->deleteJson($url.'/services/'.$id)->assertConflict();
    }
}