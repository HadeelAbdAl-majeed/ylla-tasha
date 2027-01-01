<?php

namespace Tests\Feature;

use App\Models\AvailabilitySlot;
use App\Models\Booking;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class CrossPortalJourneyTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $database = getenv('DB_DATABASE');
        if (!app()->environment('testing')
            || !preg_match('/^ylla_tasha_test_[a-f0-9]{12}$/D', (string) $database)) {
            throw new \RuntimeException('Refusing to use a non-isolated database.');
        }
        config([
            'database.default' => 'mysql',
            'database.connections.mysql.database' => $database,
            'database.connections.mysql.url' => null,
        ]);
        DB::purge('mysql');
        if (DB::selectOne('SELECT DATABASE() AS database_name')->database_name !== $database) {
            throw new \RuntimeException('Testing database isolation failed.');
        }
        $this->assertSame('array', config('mail.default'));
        $this->artisan('migrate:fresh', ['--force' => true])->assertExitCode(0);
        Storage::fake('local');
        Storage::fake('public');
    }

    private function account(string $role = 'customer', string $ownerStatus = 'not_applied'): User
    {
        $user = new User();
        $user->forceFill([
            'first_name' => 'Journey',
            'last_name' => 'Fixture',
            'email' => Str::uuid().'@example.test',
            'phone' => '0790000000',
            'password' => Hash::make('TestPassword123'),
            'role' => $role,
            'status' => 'active',
            'owner_status' => $ownerStatus,
            'preferred_language' => 'en',
        ]);
        $user->save();
        return $user;
    }

    private function switchActor(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->actingAs($user->fresh(), 'web');
    }

    public function test_contact_changes_require_correct_current_password(): void
    {
        // The class setUp already refuses to migrate any non-isolated test database.
        // Use separate accounts so contact endpoint rate limits do not overlap.
        foreach (['email' => Str::uuid().'@example.test', 'phone' => '+962791234567'] as $field => $replacement) {
            $user = $this->account();
            $verification = $field.'_verified_at';
            $user->forceFill([$verification => now()])->save();
            $original = $user->{$field};
            $this->switchActor($user);
            $url = '/api/customer/profile/'.$field;

            $this->patchJson($url, [$field => $replacement])
                ->assertUnprocessable()->assertJsonValidationErrors('current_password');
            $this->patchJson($url, [$field => $replacement, 'current_password' => 'WrongTestPassword'])
                ->assertUnprocessable()->assertJsonValidationErrors('current_password');
            $this->assertSame($original, $user->fresh()->{$field});
            $this->assertNotNull($user->fresh()->{$verification});

            $this->patchJson($url, [$field => $replacement, 'current_password' => 'TestPassword123'])
                ->assertOk()->assertJsonPath('data.'.$field, $replacement);
            $this->assertSame($replacement, $user->fresh()->{$field});
            $this->assertNull($user->fresh()->{$verification});
        }
    }

    public function test_real_cross_portal_domain_journey(): void
    {
        $admin = $this->account('admin');
        $applicant = $this->account();
        $buyer = $this->account();
        $unrelatedOwner = $this->account('customer', 'approved');

        $this->getJson('/api/admin/me')->assertUnauthorized();
        $this->getJson('/api/owner/me')->assertUnauthorized();
        $this->getJson('/api/customer/me')->assertUnauthorized();

        // Customer applies for ownership; neither the customer nor a pending applicant can use admin/owner privileges.
        $this->switchActor($applicant);
        $this->getJson('/api/owner/me')->assertForbidden();
        $this->post('/api/customer/owner-application', [
            'identity_document' => UploadedFile::fake()->create('identity.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertUnprocessable()->assertJsonValidationErrors('business_registration_document');
        $this->assertDatabaseMissing('verification_requests', ['user_id' => $applicant->id, 'type' => 'owner']);
        $this->assertDatabaseHas('users', ['id' => $applicant->id, 'owner_status' => 'not_applied']);
        $ownerRequest = $this->post('/api/customer/owner-application', [
            'identity_document' => UploadedFile::fake()->create('identity.pdf', 100, 'application/pdf'),
            'business_registration_document' => UploadedFile::fake()->create('registration.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('owner_status', 'pending')->assertJsonCount(2, 'data.documents')
            ->assertJsonMissingPath('data.documents.0.file_path')->assertJsonMissingPath('data.documents.1.file_path')->json('data.id');
        foreach (['identity', 'business_registration'] as $type) {
            $document = DB::table('verification_documents')->where('verification_request_id', $ownerRequest)->where('document_type', $type)->first();
            $this->assertNotNull($document);
            Storage::disk('local')->assertExists($document->file_path);
        }
        $this->switchActor($applicant);
        $this->getJson('/api/owner/me')->assertForbidden();
        $this->patchJson('/api/admin/verifications/'.$ownerRequest.'/approve')->assertForbidden();

        $this->switchActor($admin);
        $this->getJson('/api/customer/me')->assertForbidden();
        $this->getJson('/api/owner/me')->assertForbidden();
        $this->patchJson('/api/admin/verifications/'.$ownerRequest.'/approve')->assertOk();
        $this->patchJson('/api/admin/verifications/'.$ownerRequest.'/approve')->assertConflict();

        $this->switchActor($applicant);
        $this->getJson('/api/owner/me')->assertOk()->assertJsonPath('data.owner_status', 'approved');
        $category = DB::table('categories')->insertGetId([
            'name_en' => 'Journey Category', 'name_ar' => 'فئة تجربة',
            'slug' => Str::uuid()->toString(), 'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $location = DB::table('locations')->insertGetId([
            'name_en' => 'Jordan', 'type' => 'country',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $business = $this->postJson('/api/owner/businesses', [
            'name_en' => 'Journey Business', 'category_id' => $category, 'location_id' => $location,
        ])->assertCreated()->assertJsonPath('data.status', 'draft')->json('data.id');

        $ownerBusiness = '/api/owner/businesses/'.$business;
        $publicBusiness = '/api/discovery/businesses/'.$business;
        $this->getJson($publicBusiness)->assertNotFound();
        $this->patchJson($ownerBusiness.'/status', ['status' => 'active'])->assertConflict();
        $request = $this->post($ownerBusiness.'/verifications', [
            'document_type' => 'business_registration',
            'document' => UploadedFile::fake()->create('registration.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.status', 'pending')->json('data.id');

        $this->switchActor($unrelatedOwner);
        $this->getJson($ownerBusiness)->assertNotFound();
        $this->patchJson('/api/admin/verifications/'.$request.'/approve')->assertForbidden();

        $this->switchActor($admin);
        $this->patchJson('/api/admin/verifications/'.$request.'/approve')->assertOk();
        // Approval is not implicit publication.
        $this->getJson($publicBusiness)->assertNotFound();

        $this->switchActor($applicant);
        $this->patchJson($ownerBusiness.'/status', ['status' => 'active'])
            ->assertOk()->assertJsonPath('data.status', 'active');

        $service = $this->postJson($ownerBusiness.'/services', [
            'name_en' => 'Journey Experience', 'type' => 'activity', 'price' => 20,
            'pricing_unit' => 'per_person', 'payment_type' => 'full_payment',
            'capacity' => 2, 'minimum_notice_minutes' => 0, 'environment' => 'outdoor',
            'is_bookable' => true, 'status' => 'active',
        ])->assertCreated()->json('data.id');
        $start = now()->addDays(2)->startOfHour();
        $slot = $this->postJson($ownerBusiness.'/services/'.$service.'/slots', [
            'starts_at' => $start->format('Y-m-d H:i:s'),
            'ends_at' => $start->copy()->addHour()->format('Y-m-d H:i:s'),
            'capacity' => 2, 'status' => 'available',
        ])->assertCreated()->json('data.id');

        $publicService = '/api/discovery/services/'.$service;
        $this->getJson($publicBusiness)->assertOk()->assertJsonPath('data.id', $business);
        $this->getJson($publicService)->assertOk()->assertJsonPath('data.id', $service);
        $this->getJson($publicService.'/availability')->assertOk()
            ->assertJsonPath('data.data.0.remaining_capacity', 2);
        $input = ['availability_slot_id' => $slot, 'quantity' => 2];
        $this->postJson('/api/customer/bookings/preview', $input)->assertConflict();

        $this->switchActor($buyer);
        $quote = $this->postJson('/api/customer/bookings/preview', $input)
            ->assertOk()->assertJsonPath('data.total_amount', '40.000')->json('data');
        $checkout = $input + [
            'checkout_key' => (string) Str::uuid(), 'expected_quote' => $quote['checkout_fingerprint'],
        ];
        $booking = $this->postJson('/api/customer/bookings', $checkout)
            ->assertCreated()->assertJsonPath('data.status', 'pending_payment')->json('data.id');
        $this->postJson('/api/customer/bookings', $checkout)
            ->assertCreated()->assertJsonPath('data.id', $booking);
        $this->assertDatabaseCount('bookings', 1);

        $customerBooking = '/api/customer/bookings/'.$booking;
        $ownerBooking = '/api/owner/bookings/'.$booking;
        $this->postJson($customerBooking.'/pay')->assertCreated()->assertJsonPath('data.amount', '40.000');
        $this->postJson($customerBooking.'/pay')->assertOk();
        $this->assertDatabaseCount('payments', 1);
        $this->getJson($customerBooking)->assertOk()->assertJsonPath('data.status', 'confirmed');
        $this->getJson($publicService.'/availability')->assertOk()->assertJsonCount(0, 'data.data');
        $this->postJson($customerBooking.'/review', ['rating' => 5])->assertConflict();
        $this->getJson($ownerBooking)->assertForbidden();

        $this->switchActor($unrelatedOwner);
        $this->getJson($ownerBooking)->assertNotFound();
        $this->getJson($customerBooking)->assertNotFound();
        $this->patchJson($ownerBooking.'/check-in')->assertNotFound();

        $this->switchActor($admin);
        $this->getJson('/api/admin/bookings/'.$booking)->assertOk()->assertJsonPath('data.id', $booking);
        $this->postJson('/api/admin/finance/bookings/'.$booking.'/settle')->assertConflict();

        $this->switchActor($applicant);
        $this->getJson($ownerBooking)->assertOk()->assertJsonPath('data.status', 'confirmed');
        $this->patchJson($ownerBooking.'/check-in')->assertConflict();
        $slotRecord = AvailabilitySlot::findOrFail($slot);
        $this->travelTo($slotRecord->starts_at->copy()->addMinutes(10));
        try {
            $this->patchJson($ownerBooking.'/check-in')->assertOk();
            $this->patchJson($ownerBooking.'/complete')->assertConflict();
            $this->travelTo($slotRecord->ends_at->copy()->addMinute());
            $this->patchJson($ownerBooking.'/complete')->assertOk()->assertJsonPath('data.status', 'completed');

            $this->switchActor($buyer);
            $this->getJson($customerBooking)->assertOk()->assertJsonPath('data.status', 'completed');
            $review = $this->postJson($customerBooking.'/review', ['rating' => 5, 'comment' => 'Synthetic journey review'])
                ->assertCreated()->assertJsonPath('data.status', 'published')->json('data.id');
            $this->postJson($customerBooking.'/review', ['rating' => 4])->assertConflict();

            $this->switchActor($applicant);
            $this->putJson('/api/owner/reviews/'.$review.'/reply', ['reply' => 'Thank you'])
                ->assertOk()->assertJsonPath('data.owner_reply', 'Thank you');
            $this->getJson($publicService.'/reviews')->assertOk()->assertJsonPath('data.data.0.id', $review);

            $this->switchActor($admin);
            $this->patchJson('/api/admin/reviews/'.$review.'/status', ['status' => 'hidden'])
                ->assertOk()->assertJsonPath('data.status', 'hidden');
            $this->getJson($publicService.'/reviews')->assertOk()->assertJsonPath('data.total', 0);
            $this->postJson('/api/admin/finance/bookings/'.$booking.'/settle')->assertSuccessful()
                ->assertJsonPath('data.settled', true);
            $this->postJson('/api/admin/finance/bookings/'.$booking.'/settle')->assertSuccessful()
                ->assertJsonPath('data.settled', true);
            $this->assertDatabaseHas('wallet_transactions', [
                'booking_id' => $booking, 'business_id' => $business,
                'transaction_type' => 'booking_revenue', 'direction' => 'credit',
                'amount' => '40.000',
            ]);
            $this->assertSame(1, DB::table('wallet_transactions')
                ->where('booking_id', $booking)->where('transaction_type', 'booking_revenue')->count());
            $bookingRecord = Booking::findOrFail($booking);
            $net = number_format(40 - (float) $bookingRecord->commission_amount, 3, '.', '');

            $this->switchActor($applicant);
            $this->getJson($ownerBusiness.'/wallet')->assertOk()->assertJsonPath('data.available', $net);
            $this->switchActor($unrelatedOwner);
            $this->getJson($ownerBusiness.'/wallet')->assertNotFound();
        } finally {
            $this->travelBack();
        }
    }
}
