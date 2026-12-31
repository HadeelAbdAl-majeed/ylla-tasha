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

class MonetizationWorkflowTest extends TestCase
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

    public function test_monetization(): void
    {
        $owner=$this->owner(); $other=$this->owner(); $admin=$this->owner(); $admin->forceFill(['role'=>'admin'])->save();
        $b=$this->business($owner); $b->forceFill(['status'=>'active','verification_status'=>'approved'])->save();
        $this->seed(\Database\Seeders\SubscriptionPlanSeeder::class);
        $plan=\App\Models\SubscriptionPlan::where('slug','pro')->firstOrFail();
        $url='/api/owner/businesses/'.$b->id; $payload=['plan_id'=>$plan->id,'request_id'=>(string)Str::uuid()];
        $this->actingAs($other,'web')->postJson($url.'/subscriptions',$payload)->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->postJson($url.'/subscriptions',$payload)->assertCreated()->assertJsonPath('data.commission_rate','7.00');
        $this->postJson($url.'/subscriptions',$payload)->assertOk();
        $this->assertDatabaseCount('payments',1);
        $this->postJson($url.'/subscriptions',array_merge($payload,['request_id'=>(string)Str::uuid()]))->assertStatus(409);
        $id=$this->postJson($url.'/advertisements',['title_en'=>'Tour','type'=>'featured','starts_at'=>now()->addDay()->toDateTimeString()])->assertCreated()->json('data.id');
        $pay=$url.'/advertisements/'.$id.'/pay'; $this->postJson($pay)->assertStatus(409);
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->patchJson('/api/admin/advertisements/'.$id,['action'=>'approve'])->assertOk();
        $this->app['auth']->forgetGuards(); $this->actingAs($owner,'web');
        $this->postJson($pay)->assertCreated(); $this->postJson($pay)->assertOk();
        $this->assertDatabaseCount('payments',2);
        $this->getJson('/api/discovery/advertisements')->assertOk()->assertJsonPath('data.total',0);
        $this->travel(2)->days();
        $this->getJson('/api/discovery/advertisements')->assertOk()->assertJsonPath('data.total',1);
        $feed = '/api/discovery/advertisements';
        $row = $this->getJson($feed.'?type=featured&per_page=1')->assertOk()
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.id', $id)
            ->assertJsonPath('data.data.0.business.id', $b->id)
            ->assertJsonPath('data.data.0.is_sandbox', true)->json('data.data.0');
        $this->assertArrayNotHasKey('price', $row);
        $this->assertArrayNotHasKey('payments', $row);
        $this->assertArrayNotHasKey('owner_id', $row['business']);
        $this->getJson($feed.'?type=homepage_banner')->assertOk()->assertJsonPath('data.total', 0);
        $this->getJson($feed.'?type=unknown')->assertUnprocessable();
        $this->getJson($feed.'?type=category')->assertUnprocessable();
        $this->getJson($feed.'?per_page=99')->assertUnprocessable();
        $this->travelBack();
    }

    public function test_public_placements_are_paid_active_and_matched_to_their_target(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);
        $business->forceFill(['status' => 'active', 'verification_status' => 'approved'])->save();
        $category = $business->category_id;
        $other = $this->business($owner);
        $other->forceFill(['status' => 'active', 'verification_status' => 'approved'])->save();
        $service = new \App\Models\Service();
        $service->forceFill([
            'business_id' => $business->id, 'name_en' => 'Tour', 'type' => 'activity',
            'price' => 20, 'pricing_unit' => 'per_person', 'payment_type' => 'full_payment',
            'status' => 'active', 'is_bookable' => true,
        ])->save();
        $offer = new \App\Models\Offer();
        $offer->forceFill([
            'business_id' => $business->id, 'service_id' => $service->id, 'title_en' => 'Deal',
            'offer_type' => 'group', 'discount_type' => 'percentage', 'discount_value' => 25,
            'minimum_quantity' => 1, 'status' => 'active',
            'starts_at' => now()->subDay(), 'ends_at' => now()->addDays(2),
        ])->save();
        $make = function ($type, $offerId = null, $provider = null, $paid = true) use ($business, $owner) {
            $ad = new \App\Models\Advertisement();
            $ad->forceFill([
                'business_id' => $provider ?? $business->id, 'offer_id' => $offerId,
                'title_en' => 'Placement', 'type' => $type, 'status' => 'active', 'price' => 7,
                'starts_at' => now()->subHour(), 'ends_at' => now()->addHour(),
            ])->save();
            if ($paid) {
                $payment = new \App\Models\Payment();
                $payment->forceFill([
                    'user_id' => $owner->id, 'advertisement_id' => $ad->id,
                    'amount' => 7, 'currency' => 'JOD', 'payment_method' => 'card',
                    'provider' => 'manual', 'idempotency_key' => 'sandbox-ad-'.$ad->id,
                    'status' => 'paid', 'paid_at' => now(),
                ])->save();
            }
            return $ad;
        };
        $categoryAd = $make('category');
        $make('category', null, $other->id);
        $make('category', null, $business->id, false);
        $expired = $make('category');
        $expired->forceFill(['starts_at' => now()->subDays(2), 'ends_at' => now()->subDay()])->save();
        $sponsored = $make('sponsored_offer', $offer->id);
        $make('sponsored_offer', $offer->id, $other->id); // Never promote another business's offer.
        $url = '/api/discovery/advertisements';
        $this->getJson($url.'?type=category&category_id='.$category)->assertOk()
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.id', $categoryAd->id);
        $this->getJson($url.'?type=category&category_id='.$other->category_id)->assertOk()->assertJsonPath('data.total', 1);
        $this->getJson($url.'?type=sponsored_offer')->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.id', $sponsored->id)
            ->assertJsonPath('data.data.0.offer_id', $offer->id);
        $this->getJson('/api/discovery/offers?view=cards&offer_id='.$offer->id)->assertOk()->assertJsonPath('data.total', 1);
        $service->forceFill(['is_bookable' => false])->save();
        $this->getJson($url.'?type=sponsored_offer')->assertOk()->assertJsonPath('data.total', 0);
        $service->forceFill(['is_bookable' => true])->save();
        $offer->forceFill(['usage_limit' => 0])->save();
        $this->getJson($url.'?type=sponsored_offer')->assertOk()->assertJsonPath('data.total', 0);
        $offer->forceFill(['usage_limit' => null, 'ends_at' => now()->subMinute()])->save();
        $this->getJson($url.'?type=sponsored_offer')->assertOk()->assertJsonPath('data.total', 0);
        $business->forceFill(['status' => 'suspended'])->save();
        $this->getJson($url.'?type=category&category_id='.$category)->assertOk()->assertJsonPath('data.total', 0);
        $this->assertDatabaseCount('advertisements', 6);
        $this->assertDatabaseCount('payments', 5);
    }

}