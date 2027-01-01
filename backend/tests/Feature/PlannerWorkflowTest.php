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

class PlannerWorkflowTest extends TestCase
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

    public function test_planner(): void
    {
        config(['planner_ai.key'=>null]);
        $owner=$this->owner(); $customer=$this->owner(); $other=$this->owner();
        $b=$this->business($owner); $b->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $s=new \App\Models\Service; $s->forceFill(['business_id'=>$b->id,'name_en'=>'Tour','type'=>'activity','price'=>10,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot; $slot->forceFill(['service_id'=>$s->id,'starts_at'=>now()->addDays(2),'ends_at'=>now()->addDays(2)->addHour(),'capacity'=>4,'status'=>'available'])->save();
        $url='/api/customer/plans';
        $v=['location_id'=>$b->location_id,'plan_type'=>'budget_challenge','prompt'=>'Tour','language'=>'en','budget'=>20,'participants_count'=>2,'starts_at'=>now()->addDay()->toDateTimeString(),'ends_at'=>now()->addDays(3)->toDateTimeString()];
        $this->actingAs($customer,'web');
        $this->postJson($url,array_merge($v,['budget'=>19]))->assertStatus(422)
            ->assertJsonPath('reason','budget')->assertJsonPath('minimum_group_fils',20000);
        $this->postJson($url,array_merge($v,['budget'=>22,'transport_budget'=>3]))
            ->assertStatus(422)->assertJsonPath('reason','budget')->assertJsonPath('minimum_group_fils',23000);
        $this->postJson($url,array_merge($v,['budget'=>20,'transport_budget'=>21]))
            ->assertStatus(422)->assertJsonValidationErrors('transport_budget');
        $this->postJson($url,array_merge($v,['participants_count'=>5,'budget'=>100]))
            ->assertStatus(422)->assertJsonPath('reason','eligibility');
        $day=now()->addDays(3)->setTimezone('Asia/Amman')->startOfDay();
        $later=$slot->replicate();
        $later->forceFill(['starts_at'=>$day->copy()->addDays(2)->addHours(11)->setTimezone(config('app.timezone')),
            'ends_at'=>$day->copy()->addDays(2)->addHours(12)->setTimezone(config('app.timezone'))])->save();
        $window=array_merge($v,['starts_at'=>$day->copy()->addHours(10)->toIso8601String(),
            'ends_at'=>$day->copy()->addHours(13)->toIso8601String()]);
        $this->postJson($url,$window)->assertStatus(422)->assertJsonPath('reason','window')
            ->assertJsonPath('suggested_date',$day->copy()->addDays(2)->toDateString());
        $this->postJson($url,array_merge($window,['budget'=>19]))->assertStatus(422)->assertJsonPath('suggested_date',null);
        $this->assertDatabaseMissing('ai_plans',['user_id'=>$customer->id]);
        config(['planner_ai.key'=>'fake-test-key','planner_ai.model'=>'gemini-test']);
        \Illuminate\Support\Facades\Http::preventStrayRequests();
        \Illuminate\Support\Facades\Http::fake(['https://generativelanguage.googleapis.com/*'=>\Illuminate\Support\Facades\Http::response(['candidates'=>[['content'=>['parts'=>[['text'=>json_encode(['slot_ids'=>[$slot->id]])]]]]]])]);
        $id=$this->postJson($url,$v)->assertCreated()->assertJsonPath('data.preferences_snapshot.engine','gemini_v1')->assertJsonPath('data.estimated_total','20.000')->assertJsonPath('data.primary_items.0.service_id',$s->id)->json('data.id');
        \Illuminate\Support\Facades\Http::assertSentCount(1);
        config(['planner_ai.key'=>null]);
        $travelPlan = $this->postJson($url,array_merge($v,['budget'=>25,'transport_budget'=>3]))
            ->assertCreated()->assertJsonPath('data.estimated_total','23.000')
            ->assertJsonPath('data.preferences_snapshot.transport_budget_fils',3000)
            ->assertJsonPath('data.primary_items.0.estimated_cost','20.000')->json('data.id');
        $this->getJson($url.'/'.$travelPlan)->assertOk()->assertJsonPath('data.estimated_total','23.000');
        $this->deleteJson($url.'/'.$travelPlan)->assertOk();

        $this->patchJson($url.'/'.$id.'/save',['is_saved'=>true])->assertOk()->assertJsonPath('data.is_saved',true);
        $this->app['auth']->forgetGuards(); $this->actingAs($other,'web');
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->deleteJson($url.'/'.$id)->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->deleteJson($url.'/'.$id)->assertOk();
        $this->assertDatabaseCount('ai_plan_items',0);
    }
}