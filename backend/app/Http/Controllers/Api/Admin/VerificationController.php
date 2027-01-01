<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\VerificationRequest;
use App\Models\VerificationDocument;
use App\Models\User;
use App\Models\Business;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class VerificationController extends Controller
{
    // ==================================================
    // INDEX
    // ==================================================

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:200',
            'type' => 'nullable|in:owner,business',
            'status' => 'nullable|in:pending,approved,rejected,cancelled',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|in:10,25,50',
        ]);

        $query = VerificationRequest::with([
            'user:id,first_name,last_name,email',
            'business:id,name_en,name_ar,verification_status',
            'reviewer:id,first_name,last_name',
        ])->withCount('documents');

        // Search

        if ($request->filled('search')) {

            $search = $validated['search'];

            $query->where(function ($q) use ($search) {

                $q->whereHas('user', function ($userQuery) use ($search) {

                    $userQuery
                        ->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                })->orWhereHas('business', function ($businessQuery) use ($search) {

                    $businessQuery
                        ->where('name_en', 'like', "%{$search}%")
                        ->orWhere('name_ar', 'like', "%{$search}%");
                });
            });
        }

        // Filters

        foreach (['type', 'status'] as $filter) {

            if ($request->filled($filter)) {

                $query->where($filter, $validated[$filter]);
            }
        }

        $verifications = $query
            ->latest('id')
            ->paginate((int) ($validated['per_page'] ?? 10));

        // Statistics

        $statistics = [

            'total' => VerificationRequest::count(),

            'pending' => VerificationRequest::where(
                'status',
                'pending'
            )->count(),

            'approved' => VerificationRequest::where(
                'status',
                'approved'
            )->count(),

            'rejected' => VerificationRequest::where(
                'status',
                'rejected'
            )->count(),

        ];

        return response()->json([
            'success' => true,
            'data' => $verifications,
            'statistics' => $statistics,
        ]);
    }


    // ==================================================
    // SHOW
    // ==================================================

    public function show(
        VerificationRequest $verification
    ): JsonResponse {
        $verification->load([
            'user:id,first_name,last_name,email,phone,status,owner_status',

            'business:id,owner_id,name_en,name_ar,status,verification_status',

            'reviewer:id,first_name,last_name',

            'documents:id,verification_request_id,document_type,file_path,created_at',
        ]);

        foreach ($verification->documents as $document) {
            $document->setAttribute('file_available', $this->documentAvailable($document));
            $document->makeHidden('file_path');
        }

        return response()->json([
            'success' => true,
            'data' => $verification,
        ])->header('Cache-Control', 'private, no-store');
    }


    // ==================================================
    // APPROVE
    // ==================================================

    public function approve(
        Request $request,
        VerificationRequest $verification
    ): JsonResponse {
        $validated = $request->validate([
            'notes' => 'nullable|string|max:5000',
        ]);

        DB::transaction(function () use (
            $request,
            $verification,
            $validated
        ) {

            $verification = VerificationRequest::query()
                ->lockForUpdate()
                ->findOrFail($verification->id);

            $this->ensurePending($verification);

            $this->ensureDocumentsExist($verification);

            $this->updateTargetStatus(
                $verification,
                'approved'
            );

            $verification->status = 'approved';

            $verification->reviewed_by = $request->user()->id;

            $verification->reviewed_at = now();

            $verification->rejection_reason = null;

            if (array_key_exists('notes', $validated)) {

                $verification->notes = $validated['notes'];
            }

            $verification->save();
        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Verification request approved successfully.',
        ]);
    }


    // ==================================================
    // REJECT
    // ==================================================

    public function reject(
        Request $request,
        VerificationRequest $verification
    ): JsonResponse {
        $validated = $request->validate([

            'rejection_reason' => 'required|string|min:5|max:5000',

            'notes' => 'nullable|string|max:5000',

        ]);

        DB::transaction(function () use (
            $request,
            $verification,
            $validated
        ) {

            $verification = VerificationRequest::query()
                ->lockForUpdate()
                ->findOrFail($verification->id);

            $this->ensurePending($verification);

            $this->updateTargetStatus(
                $verification,
                'rejected'
            );

            $verification->status = 'rejected';

            $verification->rejection_reason =
                $validated['rejection_reason'];

            $verification->reviewed_by =
                $request->user()->id;

            $verification->reviewed_at = now();

            if (array_key_exists('notes', $validated)) {

                $verification->notes = $validated['notes'];
            }

            $verification->save();
        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Verification request rejected successfully.',
        ]);
    }


    // ==================================================
    // DOWNLOAD DOCUMENT
    // ==================================================
    public function downloadDocument(
        VerificationRequest $verification,
        VerificationDocument $document
    ) {
        abort_unless(
            (int) $document->verification_request_id
                === (int) $verification->id,
            404
        );

        $disk = Storage::disk('local');

        abort_unless(
            $this->documentAvailable($document),
            404,
            'Document file not found.'
        );

        return response()->download(
            $disk->path($document->file_path),
            null,
            [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ]
        );
    }

    // ==================================================
    // HELPER - ENSURE PENDING
    // ==================================================

    private function ensurePending(
        VerificationRequest $verification
    ): void {
        abort_if(
            $verification->status !== 'pending',
            409,
            'This verification request has already been processed.'
        );
    }


    // ==================================================
    // HELPER - CHECK DOCUMENTS
    // ==================================================

    private function documentAvailable(VerificationDocument $document): bool
    {
        $disk = Storage::disk('local');

        return $disk->exists($document->file_path)
            && is_file($disk->path($document->file_path));
    }

    private function ensureDocumentsExist(
        VerificationRequest $verification
    ): void {
        $documents = $verification->documents()->get();

        if ($documents->isEmpty()) {

            throw ValidationException::withMessages([
                'documents' => [
                    'Verification requires supporting documents.',
                ],
            ]);
        }

        // Owner approval requires both identity and commercial registration.
        if ($verification->type === 'owner') {
            $types = $documents->pluck('document_type');
            if (!$types->contains('identity') || !$types->contains('business_registration')) {
                throw ValidationException::withMessages([
                    'documents' => ['Owner verification requires identity and business registration.'],
                ]);
            }
        }

        foreach ($documents as $document) {

            if (
                !$this->documentAvailable($document)
            ) {

                throw ValidationException::withMessages([
                    'documents' => [
                        'One or more supporting documents are missing.',
                    ],
                ]);
            }
        }
    }


    // ==================================================
    // HELPER - UPDATE TARGET STATUS
    // ==================================================

    private function updateTargetStatus(
        VerificationRequest $verification,
        string $status
    ): void {
        $user = User::query()
            ->lockForUpdate()
            ->findOrFail($verification->user_id);

        // Owner Verification

        if ($verification->type === 'owner') {

            abort_unless(
                $verification->business_id === null,
                409,
                'Invalid owner verification request.'
            );

            abort_unless(
                $user->role === 'customer',
                409,
                'Only customer accounts can become owners.'
            );

            abort_unless(
                $user->owner_status === 'pending',
                409,
                'The owner verification status is no longer pending.'
            );

            if ($status === 'approved') {

                abort_unless(
                    $user->status === 'active',
                    409,
                    'Only active users can be approved.'
                );
            }

            $user->owner_status = $status;

            $user->save();

            return;
        }

        // Business Verification

        if ($verification->type === 'business') {

            abort_if(
                $verification->business_id === null,
                409,
                'Business verification requires a business.'
            );

            $business = Business::query()
                ->lockForUpdate()
                ->findOrFail($verification->business_id);

            abort_unless(
                (int) $business->owner_id === (int) $user->id,
                409,
                'The applicant does not own this business.'
            );

            abort_unless(
                $business->verification_status === 'pending',
                409,
                'The business verification status is no longer pending.'
            );

            if ($status === 'approved') {

                abort_unless(
                    $user->status === 'active'
                        && $user->owner_status === 'approved',
                    409,
                    'The business owner must be active and approved.'
                );

                abort_if(
                    in_array($business->status, [
                        'suspended',
                        'archived',
                    ], true),
                    409,
                    'This business cannot currently be approved.'
                );
            }

            $business->verification_status = $status;

            // Verification does not automatically publish a business.

            $business->save();

            return;
        }

        abort(422, 'Invalid verification type.');
    }
}
