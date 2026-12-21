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

class TripWorkflowTest extends TestCase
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
    public function test_trip_workflow(): void
    {
        $organizer=$this->owner(); $a=$this->owner(); $b=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin'])->save();
        $organizer->forceFill(['owner_status'=>'not_applied'])->save();
        $p=$this->payload(); unset($p['name_en']);
        $p+=['title'=>'Hiking','description'=>'Group hike','meeting_point'=>'Visitor center','starts_at'=>now()->addDay()->toDateTimeString(),'ends_at'=>now()->addDay()->addHour()->toDateTimeString(),'max_participants'=>1,'estimated_cost'=>5];
        $url='/api/customer/trips';
        $this->actingAs($organizer,'web');
        $id=$this->postJson($url,$p)->assertCreated()->json('data.id'); $url.='/'.$id;
        $this->postJson($url.'/join')->assertStatus(409);
        $this->getJson('/api/discovery/trips/'.$id)->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($a,'web');
        $this->putJson('/api/customer/favorites/trip/'.$id)->assertCreated();
        $this->postJson('/api/customer/reports',['type'=>'trip','id'=>$id,'reason'=>'Test'])->assertCreated();
        $pa=$this->postJson($url.'/join')->assertCreated()->json('data.id');
        $this->postJson($url.'/join')->assertStatus(409);
        $this->getJson($url.'/participants')->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($b,'web');
        $pb=$this->postJson($url.'/join')->assertCreated()->json('data.id');
        $this->patchJson($url.'/participants/'.$pa,['status'=>'accepted'])->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($organizer,'web');
        $this->putJson($url,$p)->assertStatus(409);
        $this->patchJson($url.'/participants/'.$pa,['status'=>'accepted'])->assertOk();
        $this->assertDatabaseHas('trips',['id'=>$id,'status'=>'full']);
        $this->patchJson($url.'/participants/'.$pb,['status'=>'accepted'])->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($a,'web');
        $this->patchJson($url.'/withdraw')->assertOk();
        $this->assertDatabaseHas('trips',['id'=>$id,'status'=>'open']);
        $this->app['auth']->forgetGuards(); $this->actingAs($organizer,'web');
        $this->patchJson($url.'/participants/'.$pb,['status'=>'accepted'])->assertOk();
        $this->patchJson($url.'/complete')->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/trips/'.$id.'/cancel')->assertOk();
        $this->getJson('/api/discovery/trips/'.$id)->assertNotFound();
    }
}