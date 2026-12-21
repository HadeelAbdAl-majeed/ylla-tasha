<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use App\Models\User;

class ContactController extends Controller
{
    // Update customer email
    public function updateEmail(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],

            'current_password' => [
                'required',
                'string',
                'max:72',
            ],
        ]);

        // Verify current password
        $this->verifyPassword(
            $user,
            $validated['current_password']
        );

        // Update email only if it has changed
        if ($user->email !== $validated['email']) {
            $user->email = $validated['email'];
            // Reset email verification
            // Resets the previous email verification because the new email address has not been verified
            $user->email_verified_at = null;
            $user->save();
        }
        return response()->json([
            'success' => true,
            'message' => 'Email updated successfully.',
            'data' => $user->refresh(),
        ], 200);
    }

    // Update customer phone number
    public function updatePhone(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'phone' => [
                'required',
                'string',
                'max:20',
                'regex:/^\+?[0-9]{7,15}$/',
            ],
            'current_password' => [
                'required',
                'string',
                'max:72',
            ],
        ]);

        // Verify current password
        $this->verifyPassword(
            $user,
            $validated['current_password']
        );

        // Update phone only if it has changed
        if ($user->phone !== $validated['phone']) {
            $user->phone = $validated['phone'];
            // Reset phone verification
            $user->phone_verified_at = null;
            $user->save();
        }

        return response()->json([
            'success' => true,
            'message' => 'Phone updated successfully.',
            'data' => $user->refresh(),
        ], 200);
    }

    // Verify the customer's current password
    private function verifyPassword(User $user,string $password): void
    {
        if (!Hash::check($password, $user->password)) {

            throw ValidationException::withMessages([
                'current_password' => 'The current password is incorrect.',
            ]);
        }
    }
}
