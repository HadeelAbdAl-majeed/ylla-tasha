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

class AdminOperationsTest extends TestCase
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

    public function test_admin_operations(): void
    {
        $customer=$this->owner();
        $admin=$this->owner(); $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $paths=['operations/overview','finance/payments','finance/refunds','finance/ledger','availability-slots','offers','ai-plans','subscription-plans'];
        $this->getJson('/api/admin/operations/overview')->assertUnauthorized();
        $this->actingAs($customer,'web');
        foreach($paths as $path) $this->getJson('/api/admin/'.$path)->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        foreach($paths as $path) $this->getJson('/api/admin/'.$path)->assertOk()->assertJsonPath('success',true);
        $this->getJson('/api/admin/finance/payments?per_page=101')->assertUnprocessable();
        $plan=\App\Models\SubscriptionPlan::create(['name_en'=>'Test plan','slug'=>'test-plan','monthly_price'=>10,'commission_rate'=>10,'advertising_credit'=>0,'is_active'=>true]);
        $url='/api/admin/subscription-plans/'.$plan->id;
        $this->patchJson($url,['commission_rate'=>101])->assertUnprocessable();
        $this->patchJson($url,['commission_rate'=>7])->assertOk()->assertJsonPath('data.commission_rate','7.00');
        $this->app['auth']->forgetGuards(); $this->actingAs($customer,'web');
        $this->patchJson($url,['commission_rate'=>1])->assertForbidden();
    }
    public function test_admin_dashboard_reports_pending_work_and_protects_access(): void
    {
        $owner = $this->owner();
        $admin = $this->owner();
        $admin->forceFill(['role' => 'admin', 'owner_status' => 'not_applied'])->save();
        $business = $this->business($owner);
        foreach (['pending', 'approved'] as $status) {
            DB::table('verification_requests')->insert([
                'user_id' => $owner->id, 'business_id' => $business->id,
                'type' => 'business', 'status' => $status,
            ]);
            DB::table('withdrawals')->insert([
                'business_id' => $business->id, 'amount' => 5, 'currency' => 'JOD',
                'method' => 'bank_transfer', 'status' => $status,
            ]);
        }
        foreach (['pending', 'reviewing', 'resolved', 'dismissed'] as $status) {
            DB::table('reports')->insert([
                'reporter_id' => $owner->id, 'reportable_type' => 'business',
                'reportable_id' => $business->id, 'reason' => 'Fixture', 'status' => $status,
            ]);
        }
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->actingAs($owner, 'web');
        $this->getJson('/api/admin/dashboard')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($admin, 'web');
        $this->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('data.statistics.total_users', 2)
            ->assertJsonPath('data.action_queue.verification_requests', 1)
            ->assertJsonPath('data.action_queue.withdrawals', 1)
            ->assertJsonPath('data.action_queue.reports', 2)
            ->assertJsonCount(30, 'data.booking_activity');
    }
    public function test_admin_user_management_keeps_roles_and_business_records_protected(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);
        $business->delete();
        $admin = $this->owner();
        $admin->forceFill(['role' => 'admin', 'owner_status' => 'not_applied'])->save();
        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->actingAs($owner, 'web');
        $this->getJson('/api/admin/users')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($admin, 'web');
        $this->getJson('/api/admin/users?per_page=100')->assertUnprocessable();
        $this->getJson('/api/admin/users?per_page=25&role=customer')->assertOk()
            ->assertJsonPath('data.per_page', 25)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.has_business_records', true);
        $this->getJson('/api/admin/users?search=%25')->assertOk()->assertJsonPath('data.total', 0);
        $this->deleteJson('/api/admin/users/'.$owner->id)->assertConflict();
        $this->deleteJson('/api/admin/users/'.$admin->id)->assertForbidden();
        $body = ['first_name'=>'Sample','last_name'=>'Customer','email'=>'sample-user@example.test',
            'phone'=>'0791111111','status'=>'active','preferred_language'=>'ar','password'=>'StrongPassword123',
            'role'=>'admin','owner_status'=>'approved'];
        $this->putJson('/api/admin/users/'.$admin->id, $body)->assertForbidden();
        $this->postJson('/api/admin/users', array_replace($body,['password'=>str_repeat('أ',37)]))->assertUnprocessable();
        $created = $this->postJson('/api/admin/users',$body)->assertCreated()
            ->assertJsonPath('data.role','customer')->assertJsonPath('data.owner_status','not_applied')->json('data.id');
        $this->putJson('/api/admin/users/'.$created,array_replace($body,['status'=>'suspended']))->assertOk()
            ->assertJsonPath('data.role','customer')->assertJsonPath('data.owner_status','not_applied')
            ->assertJsonPath('data.status','suspended');
        $this->deleteJson('/api/admin/users/'.$created)->assertOk();
        $this->assertSoftDeleted('users',['id'=>$created]);
    }
    public function test_admin_catalog_links_hierarchy_and_coordinate_pairs(): void
    {
        $owner = $this->owner();
        $admin = $this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $this->getJson('/api/admin/categories')->assertUnauthorized();
        $this->actingAs($owner,'web');
        $this->getJson('/api/admin/locations')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($admin,'web');
        $this->postJson('/api/admin/categories',['name_en'=>'Missing Arabic','is_active'=>true])
            ->assertUnprocessable()->assertJsonValidationErrors('name_ar');
        $category = $this->postJson('/api/admin/categories',['name_en'=>'Main','name_ar'=>'رئيسي','is_active'=>true])->assertCreated()->json('data.id');
        $child = $this->postJson('/api/admin/categories',['name_en'=>'Child','name_ar'=>'فرعي','parent_id'=>$category,'is_active'=>true])->assertCreated()->json('data.id');
        $this->getJson('/api/admin/categories?type=main&per_page=25')->assertOk()
            ->assertJsonPath('data.per_page',25)->assertJsonPath('data.data.0.children_count',1)
            ->assertJsonPath('data.data.0.has_businesses',false);
        $this->deleteJson('/api/admin/categories/'.$category)->assertConflict();
        $this->putJson('/api/admin/categories/'.$child,['name_en'=>'Child','parent_id'=>$category,'is_active'=>true])
            ->assertUnprocessable()->assertJsonValidationErrors('name_ar');
        $this->putJson('/api/admin/categories/'.$child,['name_en'=>'Child','name_ar'=>'فرعي','parent_id'=>$child,'is_active'=>true])
            ->assertUnprocessable()->assertJsonValidationErrors('parent_id');
        $this->getJson('/api/admin/categories?per_page=100')->assertUnprocessable();
        $this->getJson('/api/admin/categories?search=%25')->assertOk()->assertJsonPath('data.total',0);
        $country = $this->postJson('/api/admin/locations',['name_en'=>'Jordan','type'=>'country'])->assertCreated()->json('data.id');
        $gov = $this->postJson('/api/admin/locations',['name_en'=>'Amman','name_ar'=>'عمان','type'=>'governorate','parent_id'=>$country,'latitude'=>31.95,'longitude'=>35.9])->assertCreated()->json('data.id');
        $this->postJson('/api/admin/locations',['name_en'=>'Invalid','type'=>'city','parent_id'=>$country])->assertUnprocessable();
        $this->postJson('/api/admin/locations',['name_en'=>'Invalid Pair','type'=>'city','parent_id'=>$gov,'latitude'=>31.9])->assertUnprocessable()->assertJsonValidationErrors('longitude');
        $this->getJson('/api/admin/locations?type=country&per_page=50')->assertOk()->assertJsonPath('data.per_page',50)
            ->assertJsonPath('data.data.0.children_count',1)->assertJsonPath('data.data.0.has_ai_plans',false);
        $this->deleteJson('/api/admin/locations/'.$country)->assertConflict();
        $this->deleteJson('/api/admin/locations/'.$gov)->assertOk();
        $this->deleteJson('/api/admin/categories/'.$child)->assertOk();
    }
    public function test_admin_listing_filters_and_related_record_guards(): void
    {
        $owner = $this->owner();
        $admin = $this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business = $this->business($owner);
        $this->actingAs($owner,'web');
        $this->getJson('/api/admin/businesses')->assertForbidden();
        $this->getJson('/api/admin/services')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($admin,'web');
        $this->getJson('/api/admin/businesses?per_page=25')->assertOk()
            ->assertJsonPath('data.per_page',25)->assertJsonPath('data.data.0.has_related_activity',false);
        $this->getJson('/api/admin/services?per_page=100')->assertUnprocessable();
        $payload = [
            'business_id'=>$business->id,'name_en'=>'Test service','type'=>'activity',
            'price'=>'12.500','pricing_unit'=>'per_person','payment_type'=>'deposit',
            'deposit_amount'=>'12.500','minimum_notice_minutes'=>0,'environment'=>'mixed',
            'is_bookable'=>true,'status'=>'active',
        ];
        $this->postJson('/api/admin/services',$payload)->assertUnprocessable()->assertJsonValidationErrors('deposit_amount');
        $payload['deposit_amount']='2.500';
        $id=$this->postJson('/api/admin/services',$payload)->assertCreated()->json('data.id');
        $this->getJson('/api/admin/services?per_page=50&min_price=10')->assertOk()
            ->assertJsonPath('data.per_page',50)->assertJsonPath('data.data.0.has_related_activity',false);
        $this->getJson('/api/admin/businesses')->assertOk()->assertJsonPath('data.data.0.has_related_activity',true);
        $this->deleteJson('/api/admin/businesses/'.$business->id)->assertConflict();
        $slot = DB::table('availability_slots')->insertGetId([
            'service_id'=>$id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),
            'capacity'=>5,'status'=>'available','created_at'=>now(),'updated_at'=>now(),
        ]);
        $this->getJson('/api/admin/services')->assertOk()->assertJsonPath('data.data.0.has_related_activity',true);
        $this->deleteJson('/api/admin/services/'.$id)->assertConflict();
        DB::table('availability_slots')->where('id',$slot)->delete();
        $this->deleteJson('/api/admin/services/'.$id)->assertOk();
        $this->getJson('/api/admin/businesses')->assertOk()->assertJsonPath('data.data.0.has_related_activity',true);
        $this->putJson('/api/admin/businesses/'.$business->id,[
            'name_en'=>$business->name_en,'type'=>'commercial','owner_id'=>$owner->id,
            'category_id'=>$business->category_id,'location_id'=>$business->location_id,
            'status'=>'draft','latitude'=>31,
        ])->assertUnprocessable()->assertJsonValidationErrors('longitude');
        $this->putJson('/api/admin/businesses/'.$business->id,[
            'name_en'=>$business->name_en,'type'=>'commercial','owner_id'=>$owner->id,
            'category_id'=>$business->category_id,'location_id'=>$business->location_id,
            'status'=>'active',
        ])->assertUnprocessable()->assertJsonValidationErrors('status');
    }
    public function test_admin_verification_documents_and_decisions_are_protected(): void
    {
        $owner = $this->owner();
        $owner->forceFill(['owner_status'=>'pending'])->save();
        $admin = $this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $request = DB::table('verification_requests')->insertGetId([
            'user_id'=>$owner->id,'type'=>'owner','status'=>'pending',
            'notes'=>'Original applicant notes','created_at'=>now(),'updated_at'=>now(),
        ]);
        $other = DB::table('verification_requests')->insertGetId([
            'user_id'=>$owner->id,'type'=>'owner','status'=>'cancelled','created_at'=>now(),'updated_at'=>now(),
        ]);
        $document = DB::table('verification_documents')->insertGetId([
            'verification_request_id'=>$request,'document_type'=>'identity','file_path'=>'verification/fixture.pdf',
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        $url = '/api/admin/verifications/'.$request;
        $this->actingAs($owner,'web');
        $this->getJson($url)->assertForbidden();
        $this->get($url.'/documents/'.$document,['Accept'=>'application/json'])->assertForbidden();
        $this->patchJson($url.'/approve')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($admin,'web');
        $this->getJson('/api/admin/verifications?per_page=25&status=pending')
            ->assertOk()->assertJsonPath('data.per_page',25)->assertJsonPath('data.total',1);
        $this->getJson('/api/admin/verifications?per_page=100')->assertUnprocessable();
        $this->getJson($url)->assertOk()->assertJsonPath('data.documents.0.file_available',false)
            ->assertJsonMissingPath('data.documents.0.file_path');
        $this->patchJson($url.'/approve')->assertUnprocessable()->assertJsonValidationErrors('documents');
        $this->getJson($url.'/documents/'.$document)->assertNotFound();
        Storage::disk('local')->put('verification/fixture.pdf','%PDF-1.4 synthetic fixture');
        $this->getJson('/api/admin/verifications/'.$other.'/documents/'.$document)->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonPath('data.documents.0.file_available',true)
            ->assertJsonMissingPath('data.documents.0.file_path');
        $response = $this->get($url.'/documents/'.$document)->assertOk()->assertHeader('X-Content-Type-Options','nosniff');
        $this->assertStringContainsString('no-store',$response->baseResponse->headers->get('Cache-Control'));
        // A present identity alone must not be enough to approve an owner.
        $this->patchJson($url.'/approve')->assertUnprocessable()->assertJsonValidationErrors('documents');
        $this->assertDatabaseHas('users',['id'=>$owner->id,'owner_status'=>'pending']);
        Storage::disk('local')->put('verification/registration.pdf','%PDF-1.4 synthetic registration');
        DB::table('verification_documents')->insert([
            'verification_request_id'=>$request,'document_type'=>'business_registration','file_path'=>'verification/registration.pdf',
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        $this->patchJson($url.'/approve')->assertOk();
        $this->assertDatabaseHas('verification_requests',['id'=>$request,'status'=>'approved','reviewed_by'=>$admin->id,'notes'=>'Original applicant notes']);
        $this->assertDatabaseHas('users',['id'=>$owner->id,'owner_status'=>'approved']);
        $this->patchJson($url.'/approve')->assertConflict();

        $business = $this->business($owner);
        $business->forceFill(['verification_status'=>'pending'])->save();
        $businessRequest = DB::table('verification_requests')->insertGetId([
            'user_id'=>$owner->id,'business_id'=>$business->id,'type'=>'business','status'=>'pending','created_at'=>now(),'updated_at'=>now(),
        ]);
        $businessUrl = '/api/admin/verifications/'.$businessRequest;
        $this->patchJson($businessUrl.'/reject',['rejection_reason'=>'abc'])->assertUnprocessable()->assertJsonValidationErrors('rejection_reason');
        $this->patchJson($businessUrl.'/reject',['rejection_reason'=>'Missing license'])->assertOk();
        $this->assertDatabaseHas('businesses',['id'=>$business->id,'status'=>'draft','verification_status'=>'rejected']);
        $this->assertDatabaseHas('verification_requests',['id'=>$businessRequest,'status'=>'rejected','rejection_reason'=>'Missing license','reviewed_by'=>$admin->id]);
        $this->patchJson($businessUrl.'/reject',['rejection_reason'=>'Repeated decision'])->assertConflict();
    }
    public function test_admin_booking_dates_and_availability_capacity_are_consistent(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $service=new \App\Models\Service();
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Tour','name_ar'=>'جولة','type'=>'activity',
            'price'=>20,'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true,'capacity'=>4])->save();
        $start=\Carbon\CarbonImmutable::create(2027,1,2,0,30,0,'Asia/Amman')->setTimezone(config('app.timezone','UTC'));
        $slot=new \App\Models\AvailabilitySlot();
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>$start,'ends_at'=>$start->addHour(),'capacity'=>6,'status'=>'available'])->save();
        $base=['user_id'=>$owner->id,'availability_slot_id'=>$slot->id,'unit_price'=>20,'subtotal'=>20,
            'total_amount'=>20,'commission_rate'=>0,'commission_amount'=>0,'payment_type'=>'pay_on_arrival','currency'=>'JOD',
            'quantity'=>1,'created_at'=>$start->subDay(),'updated_at'=>now()];
        foreach ([
            ['confirmed',2,null],['pending_payment',1,now()->addHour()],['pending_payment',1,now()->subHour()],['cancelled',1,null]
        ] as [$status,$quantity,$expires]) {
            DB::table('bookings')->insert(array_merge($base,['booking_number'=>(string)Str::uuid(),'status'=>$status,'quantity'=>$quantity,'expires_at'=>$expires]));
        }
        $this->actingAs($owner,'web');
        $this->getJson('/api/admin/bookings')->assertForbidden();
        $this->getJson('/api/admin/availability-slots')->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->getJson('/api/admin/bookings?date_basis=scheduled&date_from=2027-01-02&date_to=2027-01-02&per_page=25')
            ->assertOk()->assertJsonPath('data.total',4)->assertJsonPath('data.per_page',25);
        $this->getJson('/api/admin/bookings?date_from=2027-01-02&date_to=2027-01-02')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson('/api/admin/bookings?date_from=2027-01-01&date_to=2027-01-01')->assertOk()->assertJsonPath('data.total',4);
        $this->getJson('/api/admin/bookings?per_page=100')->assertUnprocessable();
        $this->getJson('/api/admin/bookings?date_basis=invalid')->assertUnprocessable();
        $this->getJson('/api/admin/availability-slots?date_from=2027-01-02&date_to=2027-01-02&search='.urlencode('جولة'))
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.effective_capacity',4)
            ->assertJsonPath('data.data.0.occupied_quantity',3)->assertJsonPath('data.data.0.remaining_capacity',1);
        $this->getJson('/api/admin/availability-slots?date_from=2027-01-03&date_to=2027-01-02')->assertUnprocessable();
    }
    public function test_admin_offer_period_and_usage_match_checkout_rules(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $service=new \App\Models\Service();
        $service->forceFill(['business_id'=>$business->id,'name_en'=>'Trip','type'=>'activity','price'=>20,
            'pricing_unit'=>'per_person','payment_type'=>'pay_on_arrival','status'=>'active','is_bookable'=>true])->save();
        $slot=new \App\Models\AvailabilitySlot();
        $slot->forceFill(['service_id'=>$service->id,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),'capacity'=>20,'status'=>'available'])->save();
        $base=['business_id'=>$business->id,'service_id'=>$service->id,'offer_type'=>'group','discount_type'=>'percentage',
            'discount_value'=>10,'minimum_quantity'=>1,'status'=>'active','created_at'=>now(),'updated_at'=>now()];
        $id=DB::table('offers')->insertGetId($base+['title_en'=>'Tour discount','title_ar'=>'خصم جولة','starts_at'=>now()->subDay(),'ends_at'=>now()->addDay(),'usage_limit'=>2]);
        DB::table('offers')->insert($base+['title_en'=>'Ended discount','starts_at'=>now()->subDays(2),'ends_at'=>now()->subDay(),'usage_limit'=>null]);
        DB::table('offers')->insert($base+['title_en'=>'Upcoming discount','starts_at'=>now()->addDay(),'ends_at'=>now()->addDays(2),'usage_limit'=>null]);
        foreach ([['confirmed',4,null],['pending_payment',2,now()->addHour()],['pending_payment',1,now()->subHour()],['cancelled',1,null]] as [$status,$quantity,$expires]) {
            DB::table('bookings')->insert([
                'user_id'=>$owner->id,'availability_slot_id'=>$slot->id,'offer_id'=>$id,'booking_number'=>(string)Str::uuid(),
                'quantity'=>$quantity,'unit_price'=>20,'subtotal'=>20*$quantity,'total_amount'=>20*$quantity,'commission_rate'=>0,
                'commission_amount'=>0,'payment_type'=>'pay_on_arrival','currency'=>'JOD','status'=>$status,'expires_at'=>$expires,
                'created_at'=>now(),'updated_at'=>now(),
            ]);
        }
        $url='/api/admin/offers';
        $this->actingAs($owner,'web')->getJson($url)->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->getJson($url.'?period=current&status=active&search='.urlencode('خصم').'&per_page=25')->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',25)
            ->assertJsonPath('data.data.0.used_count',2)->assertJsonPath('data.data.0.remaining_uses',0)
            ->assertJsonPath('data.data.0.period_state','current');
        $this->getJson($url.'?period=ended&status=active')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.period_state','ended')->assertJsonPath('data.data.0.remaining_uses',null);
        $this->getJson($url.'?period=upcoming&offer_type=group')->assertOk()->assertJsonPath('data.total',1)
            ->assertJsonPath('data.data.0.period_state','upcoming');
        $this->getJson($url.'?period=bad')->assertUnprocessable();
        $this->getJson($url.'?per_page=101')->assertUnprocessable();
    }

    public function test_admin_moderation_filters_and_terminal_decisions(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $base=['user_id'=>$owner->id,'business_id'=>$business->id,'created_at'=>now(),'updated_at'=>now()];
        $review=DB::table('reviews')->insertGetId($base+['rating'=>2,'comment'=>'تجربة','status'=>'published']);
        DB::table('reviews')->insert($base+['rating'=>5,'comment'=>'Excellent','status'=>'hidden']);
        $reportBase=['reporter_id'=>$owner->id,'reportable_type'=>'review','reportable_id'=>$review,'created_at'=>now(),'updated_at'=>now()];
        $report=DB::table('reports')->insertGetId($reportBase+['reason'=>'Safety concern','status'=>'pending']);
        DB::table('reports')->insert($reportBase+['reason'=>'Other','status'=>'dismissed']);
        $reviews='/api/admin/reviews'; $reports='/api/admin/reports';
        $this->actingAs($owner,'web');
        $this->getJson($reviews)->assertForbidden();
        $this->getJson($reports)->assertForbidden();
        $this->patchJson($reviews.'/'.$review.'/status',['status'=>'hidden'])->assertForbidden();
        $this->patchJson($reports.'/'.$report,['status'=>'reviewing'])->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->getJson($reviews.'?status=published&rating=2&search='.urlencode('تجربة').'&business_id='.$business->id.'&per_page=25')
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',25)->assertJsonPath('data.data.0.id',$review);
        $this->getJson($reviews.'?rating=6')->assertUnprocessable();
        $this->getJson($reports.'?status=pending&reportable_type=review&reportable_id='.$review.'&per_page=50&search=Safety')
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',50)->assertJsonPath('data.data.0.id',$report);
        $this->getJson($reports.'?per_page=100')->assertUnprocessable();
        $this->patchJson($reviews.'/'.$review.'/status',['status'=>'hidden'])->assertOk();
        $this->patchJson($reviews.'/'.$review.'/status',['status'=>'removed'])->assertOk();
        $this->patchJson($reviews.'/'.$review.'/status',['status'=>'published'])->assertConflict();
        $this->patchJson($reports.'/'.$report,['status'=>'resolved'])->assertUnprocessable();
        $this->patchJson($reports.'/'.$report,['status'=>'reviewing'])->assertOk();
        $this->patchJson($reports.'/'.$report,['status'=>'resolved','resolution'=>'Reviewed'])->assertOk();
        $this->assertDatabaseHas('reports',['id'=>$report,'status'=>'resolved','reviewed_by'=>$admin->id,'resolution'=>'Reviewed']);
        $this->assertDatabaseHas('reviews',['id'=>$review,'status'=>'removed']);
        $this->patchJson($reports.'/'.$report,['status'=>'dismissed','resolution'=>'Repeat'])->assertConflict();
    }

    public function test_admin_outing_filters_cancellation_and_plan_metadata_privacy(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $trip=DB::table('trips')->insertGetId([
            'organizer_id'=>$owner->id,'location_id'=>$business->location_id,'title'=>'Salt walk','description'=>'Test outing',
            'meeting_point'=>'Test meeting point','starts_at'=>now()->addDay(),'ends_at'=>now()->addDay()->addHour(),
            'max_participants'=>4,'estimated_cost'=>10,'status'=>'open','created_at'=>now(),'updated_at'=>now(),
        ]);
        $participant=$this->owner();
        DB::table('trip_participants')->insert(['trip_id'=>$trip,'user_id'=>$participant->id,'status'=>'pending','created_at'=>now(),'updated_at'=>now()]);
        $plan=DB::table('ai_plans')->insertGetId([
            'user_id'=>$owner->id,'location_id'=>$business->location_id,'title'=>'Private title','prompt'=>'Private prompt',
            'plan_type'=>'budget_challenge','language'=>'ar','budget'=>20,'estimated_total'=>15,'status'=>'generated',
            'preferences_snapshot'=>json_encode(['private'=>'value']),'created_at'=>now(),'updated_at'=>now(),
        ]);
        $trips='/api/admin/trips'; $plans='/api/admin/ai-plans';
        $this->actingAs($owner,'web');
        $this->getJson($trips)->assertForbidden();
        $this->getJson($plans)->assertForbidden();
        $this->patchJson($trips.'/'.$trip.'/cancel')->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->getJson($trips.'?status=open&search=Salt&location_id='.$business->location_id.'&organizer_id='.$owner->id.'&per_page=25')
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',25)
            ->assertJsonPath('data.data.0.id',$trip)->assertJsonPath('data.data.0.pending_participants_count',1);
        $this->getJson($trips.'?per_page=100')->assertUnprocessable();
        $this->getJson($plans.'?status=generated&plan_type=budget_challenge&language=ar&location_id='.$business->location_id.'&per_page=50')
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',50)->assertJsonPath('data.data.0.id',$plan)
            ->assertJsonMissingPath('data.data.0.prompt')->assertJsonMissingPath('data.data.0.user_id')
            ->assertJsonMissingPath('data.data.0.title')->assertJsonMissingPath('data.data.0.preferences_snapshot');
        $this->getJson($plans.'?language=de')->assertUnprocessable();
        $this->patchJson($trips.'/'.$trip.'/cancel')->assertOk();
        $this->assertDatabaseHas('trips',['id'=>$trip,'status'=>'cancelled']);
        $this->assertDatabaseHas('trip_participants',['trip_id'=>$trip,'user_id'=>$participant->id,'status'=>'rejected']);
        $this->patchJson($trips.'/'.$trip.'/cancel')->assertConflict();
    }

    public function test_admin_monetization_filters_and_local_dates(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $business->forceFill(['name_ar'=>'نشاط الطلعات'])->save();
        $plan=DB::table('subscription_plans')->insertGetId(['name_en'=>'Basic fixture','name_ar'=>'أساسية','slug'=>'basic-fixture','monthly_price'=>10,'commission_rate'=>5,'created_at'=>now(),'updated_at'=>now()]);
        $start=\Carbon\CarbonImmutable::create(2027,1,2,0,30,0,'Asia/Amman')->setTimezone(config('app.timezone','UTC'));
        $ad=DB::table('advertisements')->insertGetId(['business_id'=>$business->id,'title_en'=>'Banner fixture','type'=>'featured','price'=>7,'starts_at'=>$start,'ends_at'=>$start->addDays(7),'status'=>'pending','created_at'=>now(),'updated_at'=>now()]);
        $sub=DB::table('subscriptions')->insertGetId(['business_id'=>$business->id,'subscription_plan_id'=>$plan,'price'=>10,'commission_rate'=>5,'starts_at'=>now()->subDay(),'ends_at'=>now()->addDay(),'status'=>'active','created_at'=>now(),'updated_at'=>now()]);
        $ads='/api/admin/advertisements'; $subs='/api/admin/subscriptions';
        $this->actingAs($owner,'web');
        $this->getJson($ads)->assertForbidden(); $this->getJson($subs)->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $this->getJson($ads.'?per_page=25&date_from=2027-01-02&date_to=2027-01-02&search='.urlencode('نشاط الطلعات'))->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',25)->assertJsonPath('data.data.0.id',$ad);
        $this->getJson($ads.'?date_from=2027-01-01&date_to=2027-01-01')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($ads.'?per_page=100')->assertUnprocessable();
        $this->getJson($subs.'?period=current&per_page=50&search='.urlencode('أساسية'))->assertOk()
            ->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',50)->assertJsonPath('data.data.0.id',$sub)
            ->assertJsonPath('statistics.active',1);
        $this->getJson($subs.'?period=ended')->assertOk()->assertJsonPath('data.total',0)->assertJsonPath('statistics.active',1);
        $this->getJson($subs.'?period=wrong')->assertUnprocessable();
        $this->getJson($subs.'?per_page=100')->assertUnprocessable();
    }

    public function test_admin_payment_scope_and_jordan_financial_activity(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $day=\Carbon\CarbonImmutable::now('Asia/Amman')->subDay()->startOfDay();
        $paidAt=$day->addMinutes(30)->setTimezone(config('app.timezone','UTC'));
        $ad=DB::table('advertisements')->insertGetId(['business_id'=>$business->id,'title_en'=>'Finance fixture','type'=>'featured','price'=>7,
            'starts_at'=>now()->addDay(),'ends_at'=>now()->addDays(8),'status'=>'active','created_at'=>now(),'updated_at'=>now()]);
        $base=['user_id'=>$owner->id,'advertisement_id'=>$ad,'currency'=>'JOD','payment_method'=>'card','provider'=>'manual','status'=>'paid','paid_at'=>$paidAt,'created_at'=>$paidAt,'updated_at'=>$paidAt];
        $sandbox=DB::table('payments')->insertGetId($base+['amount'=>7,'idempotency_key'=>'sandbox-ad-'.$ad]);
        DB::table('payments')->insert($base+['amount'=>5,'idempotency_key'=>'unverified-fixture']);
        $this->actingAs($owner,'web');
        $this->getJson('/api/admin/finance/dashboard')->assertForbidden();
        $this->getJson('/api/admin/finance/payments')->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $path='/api/admin/finance/payments';
        $result=$this->getJson($path.'?record_scope=sandbox&date_basis=paid&date_from='.$day->toDateString().'&date_to='.$day->toDateString().'&per_page=25')
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.per_page',25)->assertJsonPath('data.data.0.id',$sandbox)
            ->assertJsonPath('data.data.0.record_scope','sandbox')->assertJsonMissingPath('data.data.0.idempotency_key');
        $this->getJson($path.'?record_scope=unverified')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.record_scope','unverified');
        $this->getJson($path.'?record_scope=live')->assertUnprocessable();
        $dashboard=$this->getJson('/api/admin/finance/dashboard')->assertOk()->assertJsonPath('data.sandbox',true)->json('data');
        $this->assertEquals(12,(float)$dashboard['statistics']['gross_payments']);
        $this->assertEquals(7,(float)$dashboard['statistics']['sandbox_gross_payments']);
        $this->assertEquals(5,(float)$dashboard['statistics']['unverified_gross_payments']);
        $activity=collect($dashboard['activity'])->firstWhere('date',$day->toDateString());
        $this->assertNotNull($activity); $this->assertEquals(12,(float)$activity['payments']);
        $this->assertArrayNotHasKey('idempotency_key',$dashboard['recent_payments'][0]);
    }

    public function test_admin_finance_action_queues_pagination_and_jordan_dates(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $business->forceFill(['name_ar'=>'نشاط السحب'])->save();
        $day=\Carbon\CarbonImmutable::create(2027,1,2,0,0,0,'Asia/Amman');
        $stamp=$day->addMinutes(30)->setTimezone(config('app.timezone','UTC'));
        $withdrawal=DB::table('withdrawals')->insertGetId(['business_id'=>$business->id,'amount'=>10,'currency'=>'JOD','method'=>'bank_transfer','status'=>'pending','created_at'=>$stamp,'updated_at'=>$stamp]);
        $ad=DB::table('advertisements')->insertGetId(['business_id'=>$business->id,'title_en'=>'Refund date fixture','type'=>'featured','price'=>7,'starts_at'=>now()->addDay(),'ends_at'=>now()->addDays(8),'status'=>'active','created_at'=>now(),'updated_at'=>now()]);
        $payment=DB::table('payments')->insertGetId(['user_id'=>$owner->id,'advertisement_id'=>$ad,'amount'=>7,'currency'=>'JOD','payment_method'=>'card','provider'=>'manual','status'=>'paid','idempotency_key'=>'refund-date-fixture','paid_at'=>$stamp,'created_at'=>$stamp,'updated_at'=>$stamp]);
        $refund=DB::table('refunds')->insertGetId(['payment_id'=>$payment,'amount'=>2,'reason'=>'Date filter fixture','status'=>'pending','created_at'=>$stamp,'updated_at'=>$stamp]);
        $base='/api/admin/finance/';
        $queues=['refundable-payments','eligible-settlements','settlements','withdrawals','refunds'];
        $this->actingAs($owner,'web');
        foreach($queues as $queue) $this->getJson($base.$queue)->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        foreach($queues as $queue) $this->getJson($base.$queue.'?per_page=25')->assertOk()->assertJsonPath('data.per_page',25);
        foreach(array_slice($queues,0,4) as $queue) $this->getJson($base.$queue.'?per_page=100')->assertUnprocessable();
        $this->getJson($base.'refunds?per_page=101')->assertUnprocessable();
        $this->getJson($base.'withdrawals?date_from=2027-01-02&date_to=2027-01-02&search='.urlencode('نشاط السحب'))
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$withdrawal);
        $this->getJson($base.'withdrawals?date_from=2027-01-01&date_to=2027-01-01')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($base.'withdrawals?date_from=2027-01-03&date_to=2027-01-02')->assertUnprocessable();
        $this->getJson($base.'refunds?date_from=2027-01-02&date_to=2027-01-02')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$refund);
        $this->getJson($base.'refunds?date_from=2027-01-01&date_to=2027-01-01')->assertOk()->assertJsonPath('data.total',0);

    }

    public function test_admin_ledger_filters_separate_cash_and_advertising_and_hide_private_keys(): void
    {
        $owner=$this->owner(); $admin=$this->owner();
        $admin->forceFill(['role'=>'admin','owner_status'=>'not_applied'])->save();
        $business=$this->business($owner);
        $day=\Carbon\CarbonImmutable::create(2027,1,2,0,0,0,'Asia/Amman');
        $stamp=$day->addMinutes(30)->setTimezone(config('app.timezone','UTC'));
        $base=['business_id'=>$business->id,'status'=>'available','created_at'=>$stamp];
        $cash=DB::table('wallet_transactions')->insertGetId($base+['transaction_type'=>'adjustment','direction'=>'credit','amount'=>7.125,'currency'=>'JOD','idempotency_key'=>'ledger-test-cash']);
        DB::table('wallet_transactions')->insert($base+['transaction_type'=>'advertising_credit','direction'=>'credit','amount'=>3.5,'currency'=>'JOD','idempotency_key'=>'ledger-test-ad']);
        DB::table('wallet_transactions')->insert($base+['transaction_type'=>'adjustment','direction'=>'debit','amount'=>2,'currency'=>'USD','idempotency_key'=>'ledger-test-usd']);
        $path='/api/admin/finance/ledger';
        $this->actingAs($owner,'web'); $this->getJson($path)->assertForbidden();
        $this->app['auth']->forgetGuards(); $this->actingAs($admin,'web');
        $all=$this->getJson($path.'?per_page=1')->assertOk()->assertJsonPath('data.total',3)->assertJsonPath('data.per_page',1)->json('data');
        $this->assertCount(3,$all['summary']);
        $this->assertArrayNotHasKey('idempotency_key',$all['data'][0]);
        $this->assertArrayNotHasKey('description',$all['data'][0]);
        $filtered=$this->getJson($path.'?scope=cash&currency=JOD&direction=credit&transaction_type=adjustment&date_from=2027-01-02&date_to=2027-01-02&business_id='.$business->id)
            ->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.data.0.id',$cash)->assertJsonPath('data.summary.0.scope','cash')->json('data');
        $this->assertEquals(7.125,(float)$filtered['summary'][0]['amount']);
        $this->getJson($path.'?scope=advertising')->assertOk()->assertJsonPath('data.total',1)->assertJsonPath('data.summary.0.scope','advertising');
        $this->getJson($path.'?date_from=2027-01-01&date_to=2027-01-01')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($path.'?date_from=2027-01-03&date_to=2027-01-02')->assertUnprocessable();
        $this->getJson($path.'?scope=unknown')->assertUnprocessable();
        $this->getJson($path.'?per_page=101')->assertUnprocessable();
        $this->assertDatabaseCount('wallet_transactions',3);
    }
}
