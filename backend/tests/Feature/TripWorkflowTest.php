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
    public function test_customer_can_edit_before_requests_and_complete_after_end(): void
    {
        $host=$this->owner();
        $this->actingAs($host,'web');
        $p=$this->payload(); unset($p['name_en']);
        $start=now()->addDays(2)->startOfMinute();
        $end=$start->copy()->addHour();
        $p+=['title'=>'Coffee','description'=>'Outing','meeting_point'=>'Square',
            'starts_at'=>$start->copy()->setTimezone('Asia/Amman')->toIso8601String(),
            'ends_at'=>$end->copy()->setTimezone('Asia/Amman')->toIso8601String(),
            'max_participants'=>5,'estimated_cost'=>'0.000'];
        $id=$this->postJson('/api/customer/trips',$p)->assertCreated()->json('data.id');
        $url='/api/customer/trips/'.$id;
        $this->assertSame($start->timestamp,\App\Models\Trip::findOrFail($id)->starts_at->timestamp);
        $p['title']='Coffee and a walk';
        $this->putJson($url,$p)->assertOk();
        $this->getJson('/api/discovery/trips?budget=0')->assertOk()->assertJsonPath('data.data.0.title',$p['title']);
        $this->travelTo($end->copy()->addMinute());
        try {
            $this->getJson($url)->assertOk()->assertJsonPath('data.can_complete',true)->assertJsonPath('data.can_edit',false);
            $this->patchJson($url.'/complete')->assertOk()->assertJsonPath('data.status','completed');
        } finally { $this->travelBack(); }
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
        $this->getJson($url)->assertOk()->assertJsonPath('data.is_organizer',true)->assertJsonPath('data.can_edit',true)->assertJsonPath('data.can_join',false);
        $this->postJson($url.'/join')->assertStatus(409);
        $this->getJson('/api/discovery/trips/'.$id)->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($a,'web');
        $this->putJson('/api/customer/favorites/trip/'.$id)->assertCreated();
        $this->postJson('/api/customer/reports',['type'=>'trip','id'=>$id,'reason'=>'Test'])->assertCreated();
        $this->getJson($url)->assertOk()->assertJsonPath('data.can_join',true)->assertJsonPath('data.is_organizer',false);
        $pa=$this->postJson($url.'/join')->assertCreated()->json('data.id');
        $this->getJson($url)->assertOk()->assertJsonPath('data.participation_status','pending')->assertJsonPath('data.can_withdraw',true)->assertJsonPath('data.can_join',false);
        $this->postJson($url.'/join')->assertStatus(409);
        $this->getJson($url.'/participants')->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($b,'web');
        $pb=$this->postJson($url.'/join')->assertCreated()->json('data.id');
        $this->patchJson($url.'/participants/'.$pa,['status'=>'accepted'])->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($organizer,'web');
        $this->putJson($url,$p)->assertStatus(409);
        $events = $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.total',2)->json('data.items');
        $this->assertEqualsCanonicalizing(['outing_request','outing_request'],array_column($events,'event'));
        $this->patchJson($url.'/participants/'.$pa,['status'=>'accepted'])->assertOk();
        $this->assertDatabaseHas('trips',['id'=>$id,'status'=>'full']);
        $this->getJson($url)->assertOk()->assertJsonPath('data.can_edit',false)->assertJsonPath('data.remaining_seats',0);
        $stranger=$this->owner(); $this->app['auth']->forgetGuards(); $this->actingAs($stranger,'web');
        $this->getJson($url)->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($organizer,'web');
        $this->patchJson($url.'/participants/'.$pb,['status'=>'accepted'])->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($a,'web');
        $this->getJson($url)->assertOk()->assertJsonPath('data.participation_status','accepted')->assertJsonPath('data.can_withdraw',true);
        $this->patchJson($url.'/withdraw')->assertOk();
        $this->getJson('/api/customer/trip-participations')->assertOk()->assertJsonPath('data.data.0.status','withdrawn')->assertJsonPath('data.data.0.trip.title','Hiking');
        $this->assertDatabaseHas('trips',['id'=>$id,'status'=>'open']);
        $this->app['auth']->forgetGuards(); $this->actingAs($organizer,'web');
        $this->patchJson($url.'/participants/'.$pb,['status'=>'accepted'])->assertOk();
        $this->patchJson($url.'/complete')->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/trips/'.$id.'/cancel')->assertOk();
        $this->getJson('/api/discovery/trips/'.$id)->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($b,'web');
        $this->getJson($url)->assertOk()->assertJsonPath('data.status','cancelled')->assertJsonPath('data.can_withdraw',false);
        $events = $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.total',2)->json('data.items');
        $this->assertEqualsCanonicalizing(['outing_accepted','outing_cancelled'],array_column($events,'event'));
    }
    public function test_community_preferences_filters_and_join_confirmation(): void
    {
        $organizer = $this->owner();
        $member = $this->owner();
        $member->forceFill(['date_of_birth'=>now()->subYears(25)->toDateString()])->save();
        $p = $this->payload(); unset($p['name_en']);
        $day = now('Asia/Amman')->addDays(3)->startOfDay();
        $p += ['title'=>'Forest outing','description'=>'Walk','meeting_point'=>'Visitor centre',
            'starts_at'=>$day->copy()->addHours(10)->toIso8601String(),
            'ends_at'=>$day->copy()->addHours(12)->toIso8601String(),
            'max_participants'=>4,'estimated_cost'=>'10.000','cost_basis'=>'per_person',
            'audience'=>'women','min_age'=>20,'max_age'=>35];
        $this->actingAs($organizer,'web');
        $id = $this->postJson('/api/customer/trips',$p)->assertCreated()->json('data.id');
        $date = $day->toDateString();
        $this->getJson('/api/discovery/trips?audience=women&age=25&from='.$date.'&to='.$date)
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$id)
            ->assertJsonMissingPath('data.data.0.organizer.last_name');
        $this->getJson('/api/discovery/trips?age=40')->assertOk()->assertJsonPath('data.total',0);
        $this->postJson('/api/customer/trips',array_replace($p,['min_age'=>40]))->assertUnprocessable();
        $this->app['auth']->forgetGuards();
        $this->actingAs($member,'web');
        $this->postJson('/api/customer/trips/'.$id.'/join')->assertUnprocessable();
        $this->postJson('/api/customer/trips/'.$id.'/join',['preferences_confirmed'=>true])->assertCreated();
    }
    public function test_organizer_can_decline_without_reserving_a_spot(): void
    {
        $organizer=$this->owner(); $visitor=$this->owner();
        $p=$this->payload(); unset($p['name_en']);
        $p+=['title'=>'Walk','description'=>'Group walk','meeting_point'=>'Public square','starts_at'=>now()->addDay()->toDateTimeString(),'ends_at'=>now()->addDay()->addHour()->toDateTimeString(),'max_participants'=>1,'estimated_cost'=>5];
        $this->actingAs($organizer,'web');
        $id=$this->postJson('/api/customer/trips',$p)->assertCreated()->json('data.id');
        $url='/api/customer/trips/'.$id;
        $this->app['auth']->forgetGuards(); $this->actingAs($visitor,'web');
        $participant=$this->postJson($url.'/join')->assertCreated()->assertJsonPath('data.status','pending')->json('data.id');
        $this->getJson($url)->assertOk()->assertJsonPath('data.remaining_seats',1);
        $this->app['auth']->forgetGuards(); $this->actingAs($organizer,'web');
        $this->getJson($url)->assertOk()->assertJsonPath('data.pending_requests_count',1);
        $this->getJson('/api/customer/trips')->assertOk()->assertJsonPath('data.data.0.pending_participants_count',1);
        $this->patchJson($url.'/participants/'.$participant,['status'=>'rejected'])->assertOk();
        $this->getJson($url)->assertOk()->assertJsonPath('data.pending_requests_count',0)->assertJsonPath('data.remaining_seats',1);
        $this->app['auth']->forgetGuards(); $this->actingAs($visitor,'web');
        $this->getJson('/api/customer/trip-participations')->assertOk()->assertJsonPath('data.data.0.status','rejected');
        $this->getJson('/api/customer/notifications')->assertOk()->assertJsonFragment(['event'=>'outing_rejected']);
    }

    public function test_local_guide_is_independent_of_group_outings(): void
    {
        $guide=$this->owner(); $visitor=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin'])->save();
        $p=$this->payload();
        DB::table('locations')->where('id',$p['location_id'])->update(['type'=>'governorate']);
        $this->actingAs($guide,'web');
        $profile=['location_id'=>$p['location_id'],'title'=>'Local forest walk','bio'=>'Local experience',
            'languages'=>'Arabic, English','meeting_point'=>'Public visitor centre','duration_minutes'=>90,
            'max_people'=>4,'price_per_person'=>'12.000'];
        $id=$this->putJson('/api/customer/local-guides/profile',$profile)->assertOk()->json('data.id');
        $this->getJson('/api/discovery/local-guides')->assertOk()->assertJsonPath('data.total',0);
        $this->patchJson('/api/admin/local-guides/'.$id,['status'=>'approved'])->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/local-guides/'.$id,['status'=>'approved'])->assertOk();
        $this->getJson('/api/discovery/local-guides')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonMissingPath('data.data.0.meeting_point');
        $this->app['auth']->forgetGuards(); $this->actingAs($visitor,'web');
        $payload=['starts_at'=>now()->addDays(3)->toIso8601String(),'people'=>2];
        $visit=$this->postJson('/api/customer/local-guides/'.$id.'/requests',$payload)->assertCreated()->assertJsonPath('data.status','pending')->json('data.id');
        $this->getJson('/api/customer/local-guides/requests?direction=outgoing&status=pending')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.incoming',false);
        $this->getJson('/api/customer/local-guides/requests?direction=incoming')->assertOk()->assertJsonPath('data.total',0);
        $this->postJson('/api/customer/local-guides/'.$id.'/requests',$payload)->assertConflict();
        $this->patchJson('/api/customer/local-guides/requests/'.$visit,['status'=>'accepted'])->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($guide,'web');
        $this->getJson('/api/customer/local-guides/requests?direction=incoming&status=pending')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.incoming',true);
        $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.items.0.event','guide_request');
        $this->patchJson('/api/customer/local-guides/requests/'.$visit,['status'=>'accepted'])->assertOk();
        $this->patchJson('/api/customer/local-guides/requests/'.$visit,['status'=>'rejected'])->assertConflict();
        $this->app['auth']->forgetGuards(); $this->actingAs($visitor,'web');
        $this->getJson('/api/customer/notifications')->assertOk()->assertJsonPath('data.items.0.event','guide_accepted');
        $second=$this->postJson('/api/customer/local-guides/'.$id.'/requests',['starts_at'=>now()->addDays(4)->toIso8601String(),'people'=>1])->assertCreated()->json('data.id');
        $this->app['auth']->forgetGuards(); $this->actingAs($guide,'web');
        $this->patchJson('/api/customer/local-guides/requests/'.$second,['status'=>'rejected'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($visitor,'web');
        $this->getJson('/api/customer/local-guides/requests?direction=outgoing&status=rejected')->assertOk()->assertJsonPath('data.total',1);
        $this->getJson('/api/customer/notifications')->assertOk()->assertJsonFragment(['event'=>'guide_rejected']);
        $this->getJson('/api/customer/local-guides/requests?status=accepted')->assertOk()->assertJsonPath('data.data.0.status','accepted');
        $this->getJson('/api/discovery/trips')->assertOk()->assertJsonPath('data.total',0);
    }
}