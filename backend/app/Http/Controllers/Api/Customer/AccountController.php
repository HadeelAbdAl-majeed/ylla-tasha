<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    // Delete the authenticated customer account
    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => [
                'required',
                'string',
                'max:72',
            ],
            'confirm_delete' => [
                'required',
                'accepted',
            ],
        ]);

        // Execute account deletion inside a transaction
        DB::transaction(function () use ($user, $validated) {

            // Find and lock the customer record
            $customer = User::lockForUpdate()
                ->findOrFail($user->id);

            // Verify the current password
            if (!Hash::check(
                $validated['current_password'],
                $customer->password
            )) {
                throw ValidationException::withMessages([
                    'current_password' => 'The current password is incorrect.',
                ]);
            }

            // Check whether account deletion is allowed
            $this->ensureAccountCanBeDeleted($customer);

            // Revoke personal access tokens
            $customer->tokens()->delete();

            // Rotate remember token
            $customer->setRememberToken(Str::random(60));

            $customer->save();

            // Delete all customer sessions
            DB::table('sessions')
                ->where('user_id', $customer->id)
                ->delete();

            // Soft delete the customer account
            $customer->delete();
        });

        // Logout the current customer
        Auth::guard('web')->logout();

        // Invalidate the current session
        $request->session()->invalidate();

        // Generate a new CSRF token
        $request->session()->regenerateToken();

        return response()->json([
            'success' => true,
            'message' => 'Account deleted successfully.',
        ], 200);
    }

    // Check account deletion business rules
    private function ensureAccountCanBeDeleted(User $user): void
    {
        // Check for active bookings
        $hasActiveBookings = DB::table('bookings')
            ->where('user_id', $user->id)
            ->whereIn('status', [
                'pending_payment',
                'confirmed',
            ])
            ->exists();

        if ($hasActiveBookings) {
            abort(409, 'You have active bookings.');
        }

        // Check for related businesses
        $hasBusinesses = DB::table('businesses')
            ->where('owner_id', $user->id)
            ->exists();

        if ($hasBusinesses) {
            abort(409, 'You have businesses linked to your account.');
        }

        // Check for pending verification requests
        $hasPendingVerifications = DB::table('verification_requests')
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->exists();

        if ($hasPendingVerifications) {
            abort(409, 'You have pending verification requests.');
        }

        // Check for pending payments
        $hasPendingPayments = DB::table('payments')
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->exists();

        if ($hasPendingPayments) {
            abort(409, 'You have pending payments.');
        }

        // Check for pending or processing refunds
        $hasPendingRefunds = DB::table('refunds')
            ->join('payments', 'refunds.payment_id', '=', 'payments.id')
            ->where('payments.user_id', $user->id)
            ->whereIn('refunds.status', [
                'pending',
                'processing',
            ])
            ->exists();

        if ($hasPendingRefunds) {
            abort(409, 'You have pending refunds.');
        }

        // Check for active organized trips
        $hasActiveTrips = DB::table('trips')
            ->where('organizer_id', $user->id)
            ->whereIn('status', [
                'open',
                'full',
            ])
            ->exists();

        if ($hasActiveTrips) {
            abort(409, 'You have active organized trips.');
        }

        // Check for active trip participation
        $hasActiveParticipation = DB::table('trip_participants')
            ->join('trips', 'trip_participants.trip_id', '=', 'trips.id')
            ->where('trip_participants.user_id', $user->id)
            ->whereIn('trip_participants.status', [
                'pending',
                'accepted',
            ])
            ->whereIn('trips.status', [
                'open',
                'full',
            ])
            ->exists();

        if ($hasActiveParticipation) {
            abort(409, 'You have active trip participation.');
        }
    }
}
