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

class OwnerBusinessTest extends TestCase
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

    public function test_owner_can_create_business(): void
    {
        $owner = $this->owner();

        $this->actingAs($owner, 'web')
            ->postJson('/api/owner/businesses', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.owner_id', $owner->id)
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.verification_status', 'not_applied');
    }

    public function test_owner_cannot_assign_protected_fields(): void
    {
        $owner = $this->owner();

        $this->actingAs($owner, 'web')
            ->postJson('/api/owner/businesses', array_merge(
                $this->payload(),
                [
                    'status' => 'active',
                    'verification_status' => 'approved',
                ]
            ))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'status',
                'verification_status',
            ]);
    }

    public function test_business_list_is_scoped_to_owner(): void
    {
        $owner = $this->owner();
        $mine = $this->business($owner);
        $this->business($this->owner());

        $this->actingAs($owner, 'web')
            ->getJson('/api/owner/businesses')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.id', $mine->id);
    }

    public function test_owner_cannot_access_another_business(): void
    {
        $owner = $this->owner();
        $business = $this->business($this->owner());

        $this->actingAs($owner, 'web')
            ->getJson('/api/owner/businesses/' . $business->id)
            ->assertNotFound();
    }

    public function test_owner_cannot_update_another_business(): void
    {
        $owner = $this->owner();
        $business = $this->business($this->owner());

        $this->actingAs($owner, 'web')
            ->patchJson(
                '/api/owner/businesses/' . $business->id,
                ['name_en' => 'Unauthorized change']
            )
            ->assertNotFound();
    }

    public function test_owner_can_update_owned_draft(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);

        $this->actingAs($owner, 'web')
            ->patchJson(
                '/api/owner/businesses/' . $business->id,
                ['name_en' => 'Updated Business']
            )
            ->assertOk()
            ->assertJsonPath('data.name_en', 'Updated Business');
    }

    public function test_unverified_business_cannot_be_activated(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);

        $this->actingAs($owner, 'web')
            ->patchJson(
                '/api/owner/businesses/' . $business->id . '/status',
                ['status' => 'active']
            )
            ->assertConflict();
    }

    public function test_verified_business_can_be_activated(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);

        $business->verification_status = 'approved';
        $business->save();

        $this->actingAs($owner, 'web')
            ->patchJson(
                '/api/owner/businesses/' . $business->id . '/status',
                ['status' => 'active']
            )
            ->assertOk()
            ->assertJsonPath('data.status', 'active');
    }

    public function test_owner_can_delete_unused_draft(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);

        $this->actingAs($owner, 'web')
            ->deleteJson('/api/owner/businesses/' . $business->id)
            ->assertOk();

        $this->assertSoftDeleted('businesses', [
            'id' => $business->id,
        ]);
    }

    public function test_owner_cannot_delete_verified_business(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);

        $business->verification_status = 'approved';
        $business->save();

        $this->actingAs($owner, 'web')
            ->deleteJson('/api/owner/businesses/' . $business->id)
            ->assertConflict();
    }

    public function test_owner_can_submit_verification(): void
    {
        $owner = $this->owner();
        $business = $this->business($owner);

        $url = '/api/owner/businesses/'
            . $business->id . '/verifications';

        $this->actingAs($owner, 'web')
            ->post($url, [
                'document_type' => 'business_registration',
                'document' => UploadedFile::fake()
                    ->create('registration.pdf', 100, 'application/pdf'),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonMissingPath('data.documents.0.file_path');

        $this->assertDatabaseHas('businesses', [
            'id' => $business->id,
            'verification_status' => 'pending',
        ]);

        $this->assertDatabaseHas('verification_requests', [
            'business_id' => $business->id,
            'user_id' => $owner->id,
            'type' => 'business',
            'status' => 'pending',
        ]);

        $path = DB::table('verification_documents')
            ->latest('id')
            ->value('file_path');

        Storage::disk('local')->assertExists($path);

        // Prevent duplicate pending verification requests
        $this->post($url, [
            'document_type' => 'business_registration',
            'document' => UploadedFile::fake()
                ->create('second.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])
            ->assertConflict();

        $this->assertDatabaseCount('verification_requests', 1);
    }

    public function test_owner_cannot_view_another_verification(): void
    {
        $owner = $this->owner();
        $business = $this->business($this->owner());

        $this->actingAs($owner, 'web')
            ->getJson(
                '/api/owner/businesses/'
                . $business->id . '/verifications'
            )
            ->assertNotFound();
    }
}