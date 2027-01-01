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

class CustomerNotificationTest extends TestCase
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

    public function test_activity_is_private_readable_and_transactional(): void
    {
        $customer = $this->owner(); $other = $this->owner(); $admin = $this->owner();
        $admin->forceFill(['role' => 'admin'])->save();
        $customer->forceFill(['owner_status' => 'pending'])->save();
        $other->forceFill(['owner_status' => 'pending'])->save();
        $now = now();
        $fixture = ['type' => 'owner', 'status' => 'pending', 'created_at' => $now, 'updated_at' => $now];
        $a = DB::table('verification_requests')->insertGetId($fixture + ['user_id' => $customer->id]);
        $b = DB::table('verification_requests')->insertGetId($fixture + ['user_id' => $other->id]);
        Storage::disk('local')->put('verification/test.pdf', 'Synthetic supporting document');
        DB::table('verification_documents')->insert([
            'verification_request_id' => $a, 'document_type' => 'identity',
            'file_path' => 'verification/test.pdf', 'created_at' => $now, 'updated_at' => $now,
        ]);
        Storage::disk('local')->put('verification/registration.pdf', 'Synthetic registration document');
        DB::table('verification_documents')->insert([
            'verification_request_id' => $a, 'document_type' => 'business_registration',
            'file_path' => 'verification/registration.pdf', 'created_at' => $now, 'updated_at' => $now,
        ]);
        $url = '/api/customer/notifications';
        $this->getJson($url)->assertUnauthorized();
        $this->actingAs($admin, 'web')->getJson($url)->assertForbidden();
        DB::beginTransaction();
        $other->forceFill(['owner_status' => 'rejected'])->save();
        DB::rollBack();
        $this->assertDatabaseCount('notifications', 0);
        $this->patchJson('/api/admin/verifications/'.$a.'/approve')->assertOk();
        $this->patchJson('/api/admin/verifications/'.$b.'/reject', ['rejection_reason' => 'Private reason'])->assertOk();
        $this->assertDatabaseCount('notifications', 2);
        // An unrelated Laravel notification must stay outside this center.
        $foreign = (string) Str::uuid();
        DB::table('notifications')->insert([
            'id' => $foreign, 'type' => 'other.notification', 'notifiable_type' => $customer->getMorphClass(),
            'notifiable_id' => $customer->id, 'data' => '{}', 'created_at' => $now, 'updated_at' => $now,
        ]);
        $this->app['auth']->forgetGuards(); $this->actingAs($customer->fresh(), 'web');
        $entry = $this->getJson($url.'?filter=unread')->assertOk()
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.unread_count', 1)
            ->assertJsonPath('data.items.0.event', 'owner_approved')->json('data.items.0');
        $this->assertEqualsCanonicalizing(['id','event','subject_id','read_at','created_at'], array_keys($entry));
        $this->getJson($url.'/count')->assertJsonPath('data.unread_count', 1);
        $this->getJson($url.'?filter=x')->assertUnprocessable();
        $this->getJson($url.'?page=10001')->assertUnprocessable();
        $this->patchJson($url.'/'.$foreign.'/read')->assertNotFound();
        $this->app['auth']->forgetGuards(); $this->actingAs($other->fresh(), 'web');
        $this->patchJson($url.'/'.$entry['id'].'/read')->assertNotFound();
        $this->getJson($url)->assertOk()->assertJsonPath('data.items.0.event','owner_rejected')->assertJsonMissing(['rejection_reason' => 'Private reason']);
        $this->patchJson($url.'/read-all')->assertOk()->assertJsonPath('data.unread_count',0);
        $this->app['auth']->forgetGuards(); $this->actingAs($customer->fresh(),'web');
        $this->getJson($url.'/count')->assertJsonPath('data.unread_count',1);
        $this->patchJson($url.'/'.$entry['id'].'/read')->assertOk()->assertJsonPath('data.unread_count',0);
        $this->patchJson($url.'/'.$entry['id'].'/read')->assertOk()->assertJsonPath('data.unread_count',0);
        $this->getJson($url.'?filter=unread')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson($url)->assertOk()->assertJsonPath('data.total',1);
        $this->assertDatabaseHas('notifications',['id'=>$foreign,'read_at'=>null]);
    }
}
