@extends('layouts.admin')

@section('title', 'Verification Management')
@section('breadcrumb', 'Verifications')

@section('content')

<div id="verificationsManagement" class="management-page">

    {{-- Header --}}

    <div class="management-header">

        <div>
            <h1>Verification Management</h1>

            <p>Review owner and business verification requests.</p>
        </div>

    </div>

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        @foreach ([
        ['Total Requests', 'verificationTotal', 'shield', 'green', 'All verification requests'],
        ['Pending Requests', 'verificationPending', 'clock', 'gold', 'Awaiting admin review'],
        ['Approved Requests', 'verificationApproved', 'shield-check', 'green', 'Approved verifications'],
        ['Rejected Requests', 'verificationRejected', 'shield-x', 'gold', 'Rejected verifications'],
        ] as $stat)

        <div class="dashboard-stat-card stat-card-{{ $stat[3] }}">

            <div class="stat-card-icon">

                <i data-lucide="{{ $stat[2] }}"></i>

            </div>

            <div class="stat-card-content">

                <span class="stat-card-label">
                    {{ $stat[0] }}
                </span>

                <h2 id="{{ $stat[1] }}">&mdash;</h2>

                <p>{{ $stat[4] }}</p>

            </div>

        </div>

        @endforeach

    </div>
    
    {{-- Management Card --}}

    <div class="management-card">

        <div class="management-filters">

            <div class="management-search">

                <i class="icon icon-search"></i>

                <input type="search"
                    id="verificationSearch"
                    class="form-control"
                    placeholder="Search applicant or business...">

            </div>

            <select id="verificationType" class="form-select">

                <option value="">All Types</option>

                <option value="owner">
                    Owner Verification
                </option>

                <option value="business">
                    Business Verification
                </option>

            </select>

            <select id="verificationStatus" class="form-select">

                <option value="">All Statuses</option>

                <option value="pending">Pending</option>

                <option value="approved">Approved</option>

                <option value="rejected">Rejected</option>

                <option value="cancelled">Cancelled</option>

            </select>

            <button type="button"
                id="verificationReset"
                class="management-secondary-btn">

                <i class="icon icon-rotate-ccw"></i>

                Reset

            </button>

        </div>

        {{-- Table --}}

        <div class="table-responsive">

            <table class="table management-table">

                <thead>

                    <tr>

                        <th>ID</th>

                        <th>Applicant</th>

                        <th>Type</th>

                        <th>Business</th>

                        <th>Documents</th>

                        <th>Status</th>

                        <th>Submitted At</th>

                        <th>Actions</th>

                    </tr>

                </thead>

                <tbody id="verificationsBody">

                    <tr>

                        <td colspan="8"
                            class="text-center py-4">

                            Loading verification requests...

                        </td>

                    </tr>

                </tbody>

            </table>

        </div>

        {{-- Pagination --}}

        <div class="management-pagination">

            <span id="verificationPaginationInfo">

                Showing 0 requests

            </span>

            <div class="d-flex align-items-center gap-2">

                <button type="button"
                    id="verificationPrevious"
                    class="management-secondary-btn"
                    aria-label="Previous page"
                    disabled>

                    <i class="icon icon-chevron-left"></i>

                </button>

                <span id="verificationPage"
                    class="management-current-page">

                    1

                </span>

                <button type="button"
                    id="verificationNext"
                    class="management-secondary-btn"
                    aria-label="Next page"
                    disabled>

                    <i class="icon icon-chevron-right"></i>

                </button>

            </div>

        </div>

    </div>

</div>


{{-- Verification Details Modal --}}

<div class="modal fade"
    id="verificationDetailsModal"
    tabindex="-1"
    aria-labelledby="verificationDetailsTitle"
    aria-hidden="true">

    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

        <div class="modal-content management-modal">

            <div class="modal-header">

                <h5 class="modal-title"
                    id="verificationDetailsTitle">

                    Verification Details

                </h5>

                <button type="button"
                    class="btn-close"
                    data-bs-dismiss="modal"
                    aria-label="Close">
                </button>

            </div>

            <div class="modal-body">

                <div id="verificationDetailsBody"></div>

                <hr class="my-4">

                <h6 class="verification-section-title">

                    Supporting Documents

                </h6>

                <div id="verificationDocuments"></div>

            </div>

            <div class="modal-footer">

                <button type="button"
                    class="management-secondary-btn"
                    data-bs-dismiss="modal">

                    Close

                </button>

                <button type="button"
                    id="rejectVerification"
                    class="verification-reject-btn d-none">

                    <i class="icon icon-x"></i>

                    Reject

                </button>

                <button type="button"
                    id="approveVerification"
                    class="management-primary-btn d-none">

                    <i class="icon icon-check"></i>

                    Approve

                </button>

            </div>

        </div>

    </div>

</div>

@endsection