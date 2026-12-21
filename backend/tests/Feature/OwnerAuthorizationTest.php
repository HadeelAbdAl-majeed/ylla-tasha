<?php

namespace Tests\Feature;

use App\Models\User;
use Tests\TestCase;

class OwnerAuthorizationTest extends TestCase
{
    // Build an in-memory user without touching the database
    private function makeUser(
        string $ownerStatus = 'approved',
        string $status = 'active',
        string $role = 'customer'
    ): User {
        $user = new User();

        $user->forceFill([
            'id' => 1,
            'first_name' => 'Test',
            'last_name' => 'Owner',
            'email' => 'owner@example.test',
            'role' => $role,
            'status' => $status,
            'owner_status' => $ownerStatus,
        ]);

        return $user;
    }

    public function test_guest_cannot_access_owner_profile(): void
    {
        $this->getJson('/api/owner/me')
            ->assertUnauthorized();
    }

    public function test_approved_owner_can_access_profile(): void
    {
        $this->actingAs($this->makeUser(), 'web')
            ->getJson('/api/owner/me')
            ->assertOk()
            ->assertJsonPath('data.owner_status', 'approved');
    }

    public function test_pending_owner_is_forbidden(): void
    {
        $this->actingAs($this->makeUser('pending'), 'web')
            ->getJson('/api/owner/me')
            ->assertForbidden();
    }

    public function test_regular_customer_is_forbidden(): void
    {
        $this->actingAs($this->makeUser('not_applied'), 'web')
            ->getJson('/api/owner/me')
            ->assertForbidden();
    }

    public function test_rejected_owner_is_forbidden(): void
    {
        $this->actingAs($this->makeUser('rejected'), 'web')
            ->getJson('/api/owner/me')
            ->assertForbidden();
    }

    public function test_suspended_owner_is_forbidden(): void
    {
        $this->actingAs($this->makeUser('suspended'), 'web')
            ->getJson('/api/owner/me')
            ->assertForbidden();
    }

    public function test_inactive_account_is_forbidden(): void
    {
        $this->actingAs(
            $this->makeUser('approved', 'suspended'),
            'web'
        )->getJson('/api/owner/me')
            ->assertForbidden();
    }

    public function test_admin_cannot_access_owner_profile(): void
    {
        $this->actingAs(
            $this->makeUser('approved', 'active', 'admin'),
            'web'
        )->getJson('/api/owner/me')
            ->assertForbidden();
    }

    public function test_pending_owner_cannot_access_dashboard(): void
    {
        $this->actingAs($this->makeUser('pending'), 'web')
            ->getJson('/api/owner/dashboard')
            ->assertForbidden();
    }
}