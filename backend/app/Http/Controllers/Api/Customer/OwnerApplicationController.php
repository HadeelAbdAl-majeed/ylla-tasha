<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\VerificationRequest;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class OwnerApplicationController extends Controller
{
    // Display the customer's latest owner application
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        // Get the latest owner application
        $application = VerificationRequest::where('user_id', $user->id)
            ->where('type', 'owner')
            ->with('documents')
            ->latest('id')
            ->first();

        return response()->json([
            'success' => true,
            'owner_status' => $user->owner_status,
            'data' => $application,
        ], 200);
    }

    // Submit a new owner application
    public function store(Request $request): JsonResponse
    {
        // Validate application data
        $validated = $request->validate([
            'notes' => [
                'nullable',
                'string',
                'max:5000',
            ],
            'identity_document' => [
                'required',
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:5120',
            ],
        ]);

        // Get authenticated customer
        $user = $request->user();

        // Track uploaded file for cleanup
        $path = null;

        try {

            $application = DB::transaction(function () use (
                $request,
                $user,
                $validated,
                &$path
            ) {

                // Lock the customer record
                $customer = User::lockForUpdate()
                    ->findOrFail($user->id);

                // Check account status
                if ($customer->status !== 'active') {
                    abort(403, 'Your account is not active.');
                }

                // Check owner application eligibility
                if (!in_array($customer->owner_status, [
                    'not_applied',
                    'rejected',
                ], true)) {
                    abort(409, 'You cannot submit an owner application.');
                }

                // Prevent duplicate pending applications
                $hasPendingApplication = VerificationRequest::where(
                    'user_id',$customer->id)
                    ->where('type', 'owner')
                    ->where('status', 'pending')
                    ->exists();

                if ($hasPendingApplication) {
                    abort(409, 'You already have a pending application.');
                }

                // Store identity document privately
                $path = $request->file('identity_document')
                    ->store('verification/owners', 'local');

                // Check whether upload succeeded
                if (!$path) {
                    throw new \RuntimeException(
                        'Unable to upload identity document.'
                    );
                }

                // Create verification request
                $application = new VerificationRequest();

                $application->user_id = $customer->id;
                $application->business_id = null;
                $application->type = 'owner';
                $application->status = 'pending';
                $application->notes = $validated['notes'] ?? null;

                $application->save();

                // Create related verification document
                $application->documents()->create([
                    'document_type' => 'identity',
                    'file_path' => $path,
                ]);

                // Update customer owner status
                $customer->owner_status = 'pending';

                $customer->save();

                // Return application with its documents
                return $application->load('documents');
            });

        } catch (\Throwable $exception) {

            // Remove uploaded document if the transaction fails
            if ($path) {
                try {
                    Storage::disk('local')->delete($path);
                } catch (\Throwable $cleanupException) {
                    report($cleanupException);
                }
            }

            throw $exception;
        }

        return response()->json([
            'success' => true,
            'message' => 'Owner application submitted successfully.',
            'owner_status' => 'pending',
            'data' => $application,
        ], 201);
    }
}