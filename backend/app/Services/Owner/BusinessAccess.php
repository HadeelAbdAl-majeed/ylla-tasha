<?php

namespace App\Services\Owner;

use App\Models\Business;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class BusinessAccess
{
    // Return businesses belonging to the authenticated owner
    public function query(User $owner): Builder
    {
        return Business::query()
            ->where('owner_id', $owner->id)
            ->where('type', 'commercial');
    }

    // Prevent access to another owner's business
    public function find(
        User $owner,
        int $businessId,
        bool $lock = false
    ): Business {
        $query = $this->query($owner);

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->findOrFail($businessId);
    }

    // Recheck owner eligibility inside write transactions
    public function lockOwner(User $owner): User
    {
        $customer = User::lockForUpdate()
            ->findOrFail($owner->id);

        abort_unless(
            $customer->role === 'customer'
            && $customer->status === 'active'
            && $customer->owner_status === 'approved',
            403,
            'Approved owner access is required.'
        );

        return $customer;
    }
}