<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\VerificationRequest;
use App\Services\Owner\BusinessAccess;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;
use RuntimeException;

class BusinessVerificationController extends Controller
{
    public function __construct(
        private BusinessAccess $access
    ) {}

    // Display verification history for an owned business
    public function index(
        Request $request,
        int $business
    ): JsonResponse {
        $record = $this->access->find(
            $request->user(),
            $business
        );

        $applications = VerificationRequest::query()
            ->where('business_id', $record->id)
            ->where('user_id', $request->user()->id)
            ->where('type', 'business')
            ->with('documents:id,verification_request_id,document_type,created_at')
            ->latest('id')
            ->paginate(10);

        return response()->json([
            'success' => true,
            'verification_status' => $record->verification_status,
            'data' => $applications,
        ]);
    }

    // Submit a business verification request
    public function store(
        Request $request,
        int $business
    ): JsonResponse {
        // Check ownership before accepting documents
        $this->access->find($request->user(), $business);

        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:5000'],

            'document_type' => [
                'required',
                'in:business_registration,business_license,other',
            ],

            'document' => [
                'required',
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:5120',
            ],
        ]);

        $path = null;

        try {
            $application = DB::transaction(function () use (
                $request,
                $business,
                $validated,
                &$path
            ) {
                $owner = $this->access->lockOwner($request->user());

                $record = $this->access->find(
                    $owner,
                    $business,
                    true
                );

                abort_if(
                    in_array(
                        $record->status,
                        ['suspended', 'archived'],
                        true
                    ),
                    409,
                    'This business cannot request verification.'
                );

                abort_unless(
                    in_array(
                        $record->verification_status,
                        ['not_applied', 'rejected'],
                        true
                    ),
                    409,
                    'Business cannot submit another verification request.'
                );

                $pending = VerificationRequest::query()
                    ->where('business_id', $record->id)
                    ->where('type', 'business')
                    ->where('status', 'pending')
                    ->exists();

                abort_if(
                    $pending,
                    409,
                    'A pending verification request already exists.'
                );

                // Store documents outside public storage
                $path = $request->file('document')->store(
                    'verification/businesses/' . $record->id,
                    'local'
                );

                if (!$path) {
                    throw new RuntimeException('Document upload failed.');
                }

                $application = new VerificationRequest();
                $application->user_id = $owner->id;
                $application->business_id = $record->id;
                $application->type = 'business';
                $application->status = 'pending';
                $application->notes = $validated['notes'] ?? null;
                $application->save();

                $application->documents()->create([
                    'document_type' => $validated['document_type'],
                    'file_path' => $path,
                ]);

                $record->verification_status = 'pending';
                $record->save();

                return $application->load(
                    'documents:id,verification_request_id,document_type,created_at'
                );
            });
        } catch (Throwable $exception) {
            if ($path) {
                try {
                    if (!Storage::disk('local')->delete($path)) {
                        report(new RuntimeException(
                            'Verification document cleanup failed.'
                        ));
                    }
                } catch (Throwable $cleanupException) {
                    report($cleanupException);
                }
            }

            throw $exception;
        }

        return response()->json([
            'success' => true,
            'message' => 'Verification request submitted.',
            'data' => $application,
        ], 201);
    }
}