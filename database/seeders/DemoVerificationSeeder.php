<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Business;
use App\Models\VerificationRequest;
use App\Models\VerificationDocument;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Barryvdh\DomPDF\Facade\Pdf;

class DemoVerificationSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment(['local', 'testing'])) {
            return;
        }

        // Pending demo owners

        $users = User::query()
            ->where('role', 'customer')
            ->where('status', 'active')
            ->where('owner_status', 'pending')
            ->where('email', 'like', '%@yllatasha.test')
            ->get();

        foreach ($users as $user) {

            DB::transaction(function () use ($user) {

                $verification = VerificationRequest::query()
                    ->where('user_id', $user->id)
                    ->where('type', 'owner')
                    ->where('status', 'pending')
                    ->first();

                if (!$verification) {

                    $verification = new VerificationRequest();

                    $verification->user_id = $user->id;

                    $verification->type = 'owner';

                    $verification->status = 'pending';

                    $verification->notes =
                        'Demo owner verification request.';

                    $verification->save();
                }

                $this->createDemoDocument(
                    $verification,
                    'identity'
                );
            });
        }

        // Pending demo business verifications

        $businesses = Business::query()
            ->where('verification_status', 'pending')
            ->whereHas('owner', function ($query) {

                $query->where('status', 'active')
                    ->where('owner_status', 'approved')
                    ->where('email', 'like', '%@yllatasha.test');
            })
            ->get();

        foreach ($businesses as $business) {

            DB::transaction(function () use ($business) {

                $verification = VerificationRequest::query()
                    ->where('business_id', $business->id)
                    ->where('type', 'business')
                    ->where('status', 'pending')
                    ->first();

                if (!$verification) {

                    $verification = new VerificationRequest();

                    $verification->user_id = $business->owner_id;

                    $verification->business_id = $business->id;

                    $verification->type = 'business';

                    $verification->status = 'pending';

                    $verification->notes =
                        'Demo business verification request.';

                    $verification->save();
                }

                $this->createDemoDocument(
                    $verification,
                    'business_registration'
                );
            });
        }
    }



    private function createDemoDocument(
        VerificationRequest $verification,
        string $type
    ): void {
        $path = "verification-documents/demo/{$verification->id}-{$type}.pdf";

        $oldPath = "verification-documents/demo/{$verification->id}-{$type}.txt";

        $documentType = ucwords(str_replace('_', ' ', $type));

        $html = "
        <html>
        <head>
            <style>
                body {
                    font-family: DejaVu Sans, sans-serif;
                    padding: 30px;
                    color: #0b392d;
                }

                h1 {
                    color: #197653;
                    font-size: 28px;
                }

                .header {
                    border-bottom: 3px solid #d9a441;
                    padding-bottom: 15px;
                    margin-bottom: 30px;
                }

                .details {
                    background: #f7f4ed;
                    padding: 20px;
                    border: 1px solid #dddddd;
                }

                .warning {
                    margin-top: 40px;
                    padding: 15px;
                    border: 1px solid #dc3545;
                    color: #dc3545;
                    text-align: center;
                }
            </style>
        </head>

        <body>

            <div class='header'>
                <h1>Ylla-Tasha</h1>
                <p>Verification Supporting Document</p>
            </div>

            <div class='details'>

                <h2>{$documentType}</h2>

                <p>
                    <strong>Request ID:</strong>
                    {$verification->id}
                </p>

                <p>
                    <strong>Applicant ID:</strong>
                    {$verification->user_id}
                </p>

                <p>
                    <strong>Verification Type:</strong>
                    {$verification->type}
                </p>

                <p>
                    <strong>Document Type:</strong>
                    {$documentType}
                </p>

            </div>

            <div class='warning'>
                <strong>DEMO DOCUMENT - FOR TESTING ONLY</strong>

                <p>
                    This document is not an official identity,
                    license or registration certificate.
                </p>
            </div>

        </body>
        </html>
    ";

        $pdf = Pdf::loadHTML($html)->setPaper('a4');

        if (!Storage::disk('local')->put($path, $pdf->output())) {
            throw new \RuntimeException('Unable to save demo PDF.');
        }

        $document = VerificationDocument::query()
            ->where('verification_request_id', $verification->id)
            ->where('document_type', $type)
            ->whereIn('file_path', [$oldPath, $path])
            ->first();

        if (!$document) {

            $document = new VerificationDocument();

            $document->verification_request_id =
                $verification->id;

            $document->document_type = $type;
        }

        $document->file_path = $path;

        $document->save();

        if (Storage::disk('local')->exists($oldPath)) {

            Storage::disk('local')->delete($oldPath);
        }
    }
}
