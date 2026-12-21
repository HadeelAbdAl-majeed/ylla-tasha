@extends('layouts.admin')

@section('title', 'Businesses Management')
@section('breadcrumb', 'Businesses')

@section('content')

<div id="businessesManagement" class="management-page">

    {{-- Page Header --}}

    <div class="management-header">

        <div>
            <h1>Businesses Management</h1>

            <p>
                Manage businesses, public places and their information.
            </p>
        </div>

        <button type="button"
            id="addBusiness"
            class="management-primary-btn">

            <i class="icon icon-plus"></i>

            Add Business

        </button>

    </div>


    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        @foreach ([
        ['Total Businesses', 'businessTotal', 'building-2', 'green', 'Registered businesses'],
        ['Active Businesses', 'businessActive', 'circle-check', 'gold', 'Active business listings'],
        ['Verified Businesses', 'businessVerified', 'shield-check', 'green', 'Approved verifications'],
        ['Pending Verification', 'businessPending', 'clock', 'gold', 'Awaiting verification'],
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

    {{-- Businesses Table --}}

    <div class="management-card">

        {{-- Search & Filters --}}

        <div class="management-filters">

            <div class="management-search">

                <i class="icon icon-search"></i>

                <input type="search"
                    id="businessSearch"
                    class="form-control"
                    placeholder="Search businesses...">

            </div>

            <select id="businessType" class="form-select">

                <option value="">All Types</option>
                <option value="commercial">Commercial</option>
                <option value="public_place">Public Place</option>

            </select>

            <select id="businessStatus" class="form-select">

                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="hidden">Hidden</option>
                <option value="suspended">Suspended</option>
                <option value="archived">Archived</option>

            </select>

            <select id="businessVerification" class="form-select">

                <option value="">All Verification Statuses</option>
                <option value="not_applied">Not Applied</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>

            </select>

            <select id="businessCategoryFilter" class="form-select">
                <option value="">All Categories</option>
            </select>

            <select id="businessLocationFilter" class="form-select">
                <option value="">All Locations</option>
            </select>

            <button type="button"
                id="businessReset"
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
                        <th>Business</th>
                        <th>Owner</th>
                        <th>Category</th>
                        <th>Location</th>
                        <th>Type</th>
                        <th>Services</th>
                        <th>Verification</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="businessesBody">

                    <tr>
                        <td colspan="10" class="text-center py-4">
                            Loading businesses...
                        </td>
                    </tr>

                </tbody>

            </table>

        </div>


        {{-- Pagination --}}

        <div class="management-pagination">

            <span id="businessPaginationInfo">
                Showing 0 businesses
            </span>

            <div class="d-flex align-items-center gap-2">

                <button type="button"
                    id="businessPrevious"
                    class="management-secondary-btn"
                    disabled>

                    <i class="icon icon-chevron-left"></i>

                </button>

                <span id="businessPage"
                    class="management-current-page">

                    1

                </span>

                <button type="button"
                    id="businessNext"
                    class="management-secondary-btn"
                    disabled>

                    <i class="icon icon-chevron-right"></i>

                </button>

            </div>

        </div>

    </div>

</div>


{{-- Add / Edit Business Modal --}}

<div class="modal fade"
    id="businessModal"
    tabindex="-1"
    aria-labelledby="businessModalTitle"
    aria-hidden="true">

    <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">

        <div class="modal-content management-modal">

            <form id="businessForm">

                <div class="modal-header">

                    <h5 class="modal-title" id="businessModalTitle">
                        Add Business
                    </h5>

                    <button type="button"
                        class="btn-close"
                        data-bs-dismiss="modal"
                        aria-label="Close">
                    </button>

                </div>


                <div class="modal-body">

                    <div id="businessError"
                        class="alert alert-danger d-none"
                        role="alert">
                    </div>

                    <input type="hidden" id="businessId">


                    {{-- Basic Information --}}

                    <h6 class="fw-bold mb-3">
                        Basic Information
                    </h6>

                    <div class="row g-3">

                        <div class="col-md-6">

                            <label for="businessNameEn" class="form-label">
                                English Name *
                            </label>

                            <input type="text"
                                id="businessNameEn"
                                name="name_en"
                                class="form-control"
                                maxlength="200"
                                required>

                        </div>

                        <div class="col-md-6">

                            <label for="businessNameAr" class="form-label">
                                Arabic Name
                            </label>

                            <input type="text"
                                id="businessNameAr"
                                name="name_ar"
                                class="form-control"
                                maxlength="200"
                                dir="rtl">

                        </div>

                        <div class="col-md-6">

                            <label for="businessSlug" class="form-label">
                                Slug
                            </label>

                            <input type="text"
                                id="businessSlug"
                                name="slug"
                                class="form-control"
                                maxlength="200"
                                placeholder="Generated automatically">

                        </div>

                        <div class="col-md-6">

                            <label for="businessFormType" class="form-label">
                                Business Type *
                            </label>

                            <select id="businessFormType"
                                name="type"
                                class="form-select"
                                required>

                                <option value="commercial">
                                    Commercial
                                </option>

                                <option value="public_place">
                                    Public Place
                                </option>

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="businessOwner" class="form-label">
                                Owner
                            </label>

                            <select id="businessOwner"
                                name="owner_id"
                                class="form-select">

                                <option value="">Select Owner</option>

                            </select>

                            <small class="text-muted">
                                Required for commercial businesses.
                            </small>

                        </div>

                        <div class="col-md-6">

                            <label for="businessCategory" class="form-label">
                                Category *
                            </label>

                            <select id="businessCategory"
                                name="category_id"
                                class="form-select"
                                required>

                                <option value="">Select Category</option>

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="businessLocation" class="form-label">
                                Location *
                            </label>

                            <select id="businessLocation"
                                name="location_id"
                                class="form-select"
                                required>

                                <option value="">Select Location</option>

                            </select>

                        </div>

                        <div class="col-md-6"
                            id="businessStatusGroup">

                            <label for="businessFormStatus" class="form-label">
                                Status
                            </label>

                            <select id="businessFormStatus"
                                name="status"
                                class="form-select">

                                <option value="draft">Draft</option>
                                <option value="active">Active</option>
                                <option value="hidden">Hidden</option>
                                <option value="suspended">Suspended</option>
                                <option value="archived">Archived</option>

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="businessDescriptionEn" class="form-label">
                                English Description
                            </label>

                            <textarea id="businessDescriptionEn"
                                name="description_en"
                                class="form-control"
                                maxlength="5000"
                                rows="3"></textarea>

                        </div>

                        <div class="col-md-6">

                            <label for="businessDescriptionAr" class="form-label">
                                Arabic Description
                            </label>

                            <textarea id="businessDescriptionAr"
                                name="description_ar"
                                class="form-control"
                                maxlength="5000"
                                rows="3"
                                dir="rtl"></textarea>

                        </div>

                    </div>


                    <hr class="my-4">


                    {{-- Contact Information --}}

                    <h6 class="fw-bold mb-3">
                        Contact Information
                    </h6>

                    <div class="row g-3">

                        <div class="col-md-6">

                            <label for="businessPhone" class="form-label">
                                Phone
                            </label>

                            <input type="tel"
                                id="businessPhone"
                                name="phone"
                                class="form-control"
                                maxlength="20">

                        </div>

                        <div class="col-md-6">

                            <label for="businessEmail" class="form-label">
                                Email
                            </label>

                            <input type="email"
                                id="businessEmail"
                                name="email"
                                class="form-control"
                                maxlength="255">

                        </div>

                        <div class="col-md-6">

                            <label for="businessAddressEn" class="form-label">
                                English Address
                            </label>

                            <textarea id="businessAddressEn"
                                name="address_en"
                                class="form-control"
                                maxlength="1000"
                                rows="2"></textarea>

                        </div>

                        <div class="col-md-6">

                            <label for="businessAddressAr" class="form-label">
                                Arabic Address
                            </label>

                            <textarea id="businessAddressAr"
                                name="address_ar"
                                class="form-control"
                                maxlength="1000"
                                rows="2"
                                dir="rtl"></textarea>

                        </div>

                    </div>


                    <hr class="my-4">


                    {{-- Coordinates --}}

                    <h6 class="fw-bold mb-3">
                        Geographic Coordinates
                    </h6>

                    <div class="row g-3">

                        <div class="col-md-6">

                            <label for="businessLatitude" class="form-label">
                                Latitude
                            </label>

                            <input type="number"
                                id="businessLatitude"
                                name="latitude"
                                class="form-control"
                                min="-90"
                                max="90"
                                step="0.0000001">

                        </div>

                        <div class="col-md-6">

                            <label for="businessLongitude" class="form-label">
                                Longitude
                            </label>

                            <input type="number"
                                id="businessLongitude"
                                name="longitude"
                                class="form-control"
                                min="-180"
                                max="180"
                                step="0.0000001">

                        </div>

                    </div>

                </div>


                {{-- Modal Footer --}}

                <div class="modal-footer">

                    <button type="button"
                        class="management-secondary-btn"
                        data-bs-dismiss="modal">

                        Cancel

                    </button>

                    <button type="submit"
                        id="saveBusiness"
                        class="management-primary-btn">

                        <i class="icon icon-save"></i>

                        Save Business

                    </button>

                </div>

            </form>

        </div>

    </div>

</div>


{{-- Business Details Modal --}}

<div class="modal fade"
    id="businessDetailsModal"
    tabindex="-1"
    aria-labelledby="businessDetailsTitle"
    aria-hidden="true">

    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

        <div class="modal-content management-modal">

            <div class="modal-header">

                <h5 class="modal-title" id="businessDetailsTitle">
                    Business Details
                </h5>

                <button type="button"
                    class="btn-close"
                    data-bs-dismiss="modal"
                    aria-label="Close">
                </button>

            </div>

            <div class="modal-body" id="businessDetailsBody">

                Loading business details...

            </div>

            <div class="modal-footer">

                <button type="button"
                    class="management-secondary-btn"
                    data-bs-dismiss="modal">

                    Close

                </button>

            </div>

        </div>

    </div>

</div>

@endsection