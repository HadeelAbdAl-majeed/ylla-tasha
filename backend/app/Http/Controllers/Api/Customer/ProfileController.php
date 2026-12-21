<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    // Display the authenticated customer's profile
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json([
            'success' => true,
            'data' => $user,
        ], 200);
    }

    // Update the authenticated customer's profile
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'first_name' => ['sometimes', 'required', 'string', 'max:100'],
            'last_name' => ['sometimes', 'required', 'string', 'max:100'],
            'date_of_birth' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'preferred_language' => ['sometimes', 'required', 'in:en,ar'],
        ]);
        $user->update($validated);

        // Reload the updated customer
        $user->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => $user,
        ], 200);
    }

    // Change the authenticated customer's password
    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => [
                'required',
                'string',
                'max:72',
            ],

            'password' => [
                'required',
                'string',
                'min:8',
                'max:72',
                'confirmed',
                'different:current_password',
            ],
        ]);

        // Verify the current password
        if (!Hash::check(
            $validated['current_password'],
            $user->password
        )) {
            throw ValidationException::withMessages([
                'current_password' => 'The current password is incorrect.',
            ]);
        }

        // Update password and revoke old credentials
        DB::transaction(function () use ($user, $validated, $request) {
            $user->update([
                'password' => $validated['password'],
            ]);

            // Invalidate existing remember-me credentials
            $user->setRememberToken(Str::random(60));

            $user->save();

            // Revoke personal access tokens
            $user->tokens()->delete();

            // Delete other database sessions
            DB::table('sessions')
                ->where('user_id', $user->id)
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        });

        //  Regenerate the current session ID
        $request->session()->regenerate(true);
        return response()->json([
            'success' => true,
            'message' => 'Password changed successfully.',
        ], 200);
    }

    // Upload or replace customer avatar
    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => [
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
                'dimensions:max_width=4096,max_height=4096',
            ],
        ]);

        $user = $request->user();

        // Store the new image
        $path = $request->file('avatar')->store('avatars', 'public');

        // Check whether storage succeeded
        if (!$path) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to upload avatar.',
            ], 500);
        }

        try {
            $oldAvatar = DB::transaction(function () use ($user, $path) {

                $customer = $user->newQuery()->lockForUpdate()->findOrFail($user->id);
                $oldAvatar = $customer->avatar;

                $customer->update([
                    'avatar' => $path,
                ]);
                return $oldAvatar;
            });
        } catch (\Throwable $exception) {

            // Remove new image if database update fails
            Storage::disk('public')->delete($path);

            throw $exception;
        }

        // Delete the previous uploaded avatar
        $this->removeAvatarFile($oldAvatar);

        return response()->json([
            'success' => true,
            'message' => 'Avatar uploaded successfully.',
            'data' => $user->refresh(),
            'avatar_url' =>asset('storage/' . $path),
        ], 200);
    }

    // Delete customer avatar
    public function deleteAvatar(Request $request): JsonResponse
    {
        $user = $request->user();

        $oldAvatar = DB::transaction(function () use ($user) {

            $customer = $user->newQuery()->lockForUpdate()->findOrFail($user->id);
            $oldAvatar = $customer->avatar;

            $customer->update([
                'avatar' => null,
            ]);

            return $oldAvatar;
        });

        // Delete the stored image
        $this->removeAvatarFile($oldAvatar);

        return response()->json([
            'success' => true,
            'message' => 'Avatar deleted successfully.',
            'data' => $user->refresh(),
        ], 200);
    }

    // Delete only files created by the avatar upload process
    private function removeAvatarFile(?string $path): void
    {
        if (!$path || !preg_match(
            '/^avatars\/[a-zA-Z0-9]{40}\.(jpg|jpeg|png|webp)$/',
            $path
        )) {
            return;
        }

        try {

            if (!Storage::disk('public')->delete($path)) {
                report(new \RuntimeException(
                    'Unable to delete old avatar.'
                ));
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }
}
