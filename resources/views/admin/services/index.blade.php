@extends('layouts.admin')

@section('title', 'Services Management')
@section('breadcrumb', 'Services')

@section('content')

@php
$types = [
'accommodation' => 'Accommodation',
'dining' => 'Dining',
'activity' => 'Activity',
'event' => 'Event',
'local_experience' => 'Local Experience',
'other' => 'Other',
];

$pricingUnits = [
'per_person' => 'Per Person',
'per_group' => 'Per Group',
'per_hour' => 'Per Hour',
'per_day' => 'Per Day',
'per_night' => 'Per Night',
'per_unit' => 'Per Unit',
'fixed' => 'Fixed',
];

$paymentTypes = [
'full_payment' => 'Full Payment',
'deposit' => 'Deposit',
'pay_on_arrival' => 'Pay on Arrival',
'free_reservation' => 'Free Reservation',
];

$statuses = [
'active' => 'Active',
'inactive' => 'Inactive',
'archived' => 'Archived',
];
@endphp

<div id="servicesManagement" class="management-page">

    {{-- Header --}}

    <div class="management-header">
        <div>
            <h1>Services Management</h1>
            <p>Manage services, pricing and booking settings.</p>
        </div>

        <button type="button"
            id="addService"
            class="management-primary-btn">

            <i class="icon icon-plus"></i>
            Add Service

        </button>
    </div>

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        @foreach ([
        ['Total Services', 'serviceTotal', 'briefcase-business', 'green', 'All platform services'],
        ['Active Services', 'serviceActive', 'circle-check', 'gold', 'Active service listings'],
        ['Bookable Services', 'serviceBookable', 'calendar-check', 'green', 'Booking-enabled services'],
        ['Inactive Services', 'serviceInactive', 'circle-x', 'gold', 'Inactive service listings'],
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

    {{-- Filters and Table --}}

    <div class="management-card">

        <div class="management-filters">

            <div class="management-search">

                <i class="icon icon-search"></i>

                <input type="search"
                    id="serviceSearch"
                    class="form-control"
                    placeholder="Search services...">

            </div>

            <select id="serviceBusinessFilter" class="form-select">
                <option value="">All Businesses</option>
            </select>

            <select id="serviceCategoryFilter" class="form-select">
                <option value="">All Categories</option>
            </select>

            <select id="serviceTypeFilter" class="form-select">

                <option value="">All Types</option>

                @foreach ($types as $value => $label)
                <option value="{{ $value }}">{{ $label }}</option>
                @endforeach

            </select>

            <select id="serviceStatusFilter" class="form-select">

                <option value="">All Statuses</option>

                @foreach ($statuses as $value => $label)
                <option value="{{ $value }}">{{ $label }}</option>
                @endforeach

            </select>

            <select id="servicePaymentFilter" class="form-select">

                <option value="">All Payment Types</option>

                @foreach ($paymentTypes as $value => $label)
                <option value="{{ $value }}">{{ $label }}</option>
                @endforeach

            </select>

            <select id="serviceBookableFilter" class="form-select">

                <option value="">All Booking Settings</option>
                <option value="1">Bookable</option>
                <option value="0">Not Bookable</option>

            </select>

            <input type="number"
                id="serviceMinPrice"
                class="form-control service-price-filter"
                placeholder="Min Price"
                min="0"
                step="0.001">

            <input type="number"
                id="serviceMaxPrice"
                class="form-control service-price-filter"
                placeholder="Max Price"
                min="0"
                step="0.001">

            <button type="button"
                id="serviceReset"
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
                        <th>Service</th>
                        <th>Business</th>
                        <th>Type</th>
                        <th>Price</th>
                        <th>Payment</th>
                        <th>Bookable</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="servicesBody">
                    <tr>
                        <td colspan="9" class="text-center py-4">
                            Loading services...
                        </td>
                    </tr>
                </tbody>

            </table>

        </div>

        {{-- Pagination --}}

        <div class="management-pagination">

            <span id="servicePaginationInfo">
                Showing 0 services
            </span>

            <div class="d-flex align-items-center gap-2">

                <button type="button"
                    id="servicePrevious"
                    class="management-secondary-btn"
                    aria-label="Previous page"
                    disabled>

                    <i class="icon icon-chevron-left"></i>

                </button>

                <span id="servicePage" class="management-current-page">
                    1
                </span>

                <button type="button"
                    id="serviceNext"
                    class="management-secondary-btn"
                    aria-label="Next page"
                    disabled>

                    <i class="icon icon-chevron-right"></i>

                </button>

            </div>

        </div>

    </div>

</div>


{{-- Add / Edit Modal --}}

<div class="modal fade"
    id="serviceModal"
    tabindex="-1"
    aria-labelledby="serviceModalTitle"
    aria-hidden="true">

    <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">

        <div class="modal-content management-modal">

            <form id="serviceForm">

                <div class="modal-header">

                    <h5 class="modal-title" id="serviceModalTitle">
                        Add Service
                    </h5>

                    <button type="button"
                        class="btn-close"
                        data-bs-dismiss="modal"
                        aria-label="Close">
                    </button>

                </div>

                <div class="modal-body">

                    <div id="serviceError"
                        class="alert alert-danger d-none"
                        role="alert">
                    </div>

                    <input type="hidden" id="serviceId">

                    <h6 class="fw-bold mb-3">Basic Information</h6>

                    <div class="row g-3">

                        <div class="col-md-6">

                            <label for="serviceNameEn" class="form-label">
                                English Name *
                            </label>

                            <input type="text"
                                id="serviceNameEn"
                                name="name_en"
                                class="form-control"
                                maxlength="200"
                                required>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceNameAr" class="form-label">
                                Arabic Name
                            </label>

                            <input type="text"
                                id="serviceNameAr"
                                name="name_ar"
                                class="form-control"
                                maxlength="200"
                                dir="rtl">

                        </div>

                        <div class="col-md-6">

                            <label for="serviceBusiness" class="form-label">
                                Business *
                            </label>

                            <select id="serviceBusiness"
                                name="business_id"
                                class="form-select"
                                required>
                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceCategory" class="form-label">
                                Category
                            </label>

                            <select id="serviceCategory"
                                name="category_id"
                                class="form-select">
                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceType" class="form-label">
                                Service Type *
                            </label>

                            <select id="serviceType"
                                name="type"
                                class="form-select"
                                required>

                                @foreach ($types as $value => $label)
                                <option value="{{ $value }}">{{ $label }}</option>
                                @endforeach

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceStatus" class="form-label">
                                Status *
                            </label>

                            <select id="serviceStatus"
                                name="status"
                                class="form-select"
                                required>

                                @foreach ($statuses as $value => $label)
                                <option value="{{ $value }}">{{ $label }}</option>
                                @endforeach

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceDescriptionEn" class="form-label">
                                English Description
                            </label>

                            <textarea id="serviceDescriptionEn"
                                name="description_en"
                                class="form-control"
                                maxlength="5000"
                                rows="3"></textarea>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceDescriptionAr" class="form-label">
                                Arabic Description
                            </label>

                            <textarea id="serviceDescriptionAr"
                                name="description_ar"
                                class="form-control"
                                maxlength="5000"
                                rows="3"
                                dir="rtl"></textarea>

                        </div>

                    </div>

                    <hr class="my-4">

                    <h6 class="fw-bold mb-3">Pricing & Payment</h6>

                    <div class="row g-3">

                        <div class="col-md-6">

                            <label for="servicePrice" class="form-label">
                                Price (JOD) *
                            </label>

                            <input type="number"
                                id="servicePrice"
                                name="price"
                                class="form-control"
                                min="0"
                                max="999999999.999"
                                step="0.001"
                                required>

                        </div>

                        <div class="col-md-6">

                            <label for="servicePricingUnit" class="form-label">
                                Pricing Unit *
                            </label>

                            <select id="servicePricingUnit"
                                name="pricing_unit"
                                class="form-select"
                                required>

                                @foreach ($pricingUnits as $value => $label)
                                <option value="{{ $value }}">{{ $label }}</option>
                                @endforeach

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="servicePaymentType" class="form-label">
                                Payment Type *
                            </label>

                            <select id="servicePaymentType"
                                name="payment_type"
                                class="form-select"
                                required>

                                @foreach ($paymentTypes as $value => $label)
                                <option value="{{ $value }}">{{ $label }}</option>
                                @endforeach

                            </select>

                        </div>

                        <div class="col-md-6 d-none" id="serviceDepositGroup">

                            <label for="serviceDeposit" class="form-label">
                                Deposit Amount (JOD) *
                            </label>

                            <input type="number"
                                id="serviceDeposit"
                                name="deposit_amount"
                                class="form-control"
                                min="0.001"
                                step="0.001"
                                disabled>

                        </div>

                    </div>

                    <hr class="my-4">

                    <h6 class="fw-bold mb-3">Booking Settings</h6>

                    <div class="row g-3">

                        <div class="col-md-6">

                            <label for="serviceDuration" class="form-label">
                                Duration (Minutes)
                            </label>

                            <input type="number"
                                id="serviceDuration"
                                name="duration_minutes"
                                class="form-control"
                                min="1"
                                step="1">

                        </div>

                        <div class="col-md-6">

                            <label for="serviceCapacity" class="form-label">
                                Capacity
                            </label>

                            <input type="number"
                                id="serviceCapacity"
                                name="capacity"
                                class="form-control"
                                min="1"
                                step="1">

                        </div>

                        <div class="col-md-6">

                            <label for="serviceNotice" class="form-label">
                                Minimum Notice (Minutes)
                            </label>

                            <input type="number"
                                id="serviceNotice"
                                name="minimum_notice_minutes"
                                class="form-control"
                                min="0"
                                step="1"
                                value="0"
                                required>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceEnvironment" class="form-label">
                                Environment *
                            </label>

                            <select id="serviceEnvironment"
                                name="environment"
                                class="form-select">

                                <option value="indoor">Indoor</option>
                                <option value="outdoor">Outdoor</option>
                                <option value="mixed" selected>Mixed</option>

                            </select>

                        </div>

                        <div class="col-md-6">

                            <label for="serviceBookable" class="form-label">
                                Booking Availability
                            </label>

                            <select id="serviceBookable"
                                name="is_bookable"
                                class="form-select">

                                <option value="1">Bookable</option>
                                <option value="0">Not Bookable</option>

                            </select>

                        </div>

                    </div>

                </div>

                <div class="modal-footer">

                    <button type="button"
                        class="management-secondary-btn"
                        data-bs-dismiss="modal">

                        Cancel

                    </button>

                    <button type="submit"
                        id="saveService"
                        class="management-primary-btn">

                        Save Service

                    </button>

                </div>

            </form>

        </div>

    </div>

</div>


{{-- Details Modal --}}

<div class="modal fade"
    id="serviceDetailsModal"
    tabindex="-1"
    aria-labelledby="serviceDetailsTitle"
    aria-hidden="true">

    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

        <div class="modal-content management-modal">

            <div class="modal-header">

                <h5 class="modal-title" id="serviceDetailsTitle">
                    Service Details
                </h5>

                <button type="button"
                    class="btn-close"
                    data-bs-dismiss="modal"
                    aria-label="Close">
                </button>

            </div>

            <div class="modal-body" id="serviceDetailsBody">
                Loading service details...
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