@extends('layouts.admin')

@section('title', 'Bookings Management')
@section('breadcrumb', 'Bookings')

@section('content')

<div id="bookingsManagement" class="management-page">

    <div class="management-header">
        <div>
            <h1>Bookings Management</h1>
            <p>Monitor and manage platform reservations.</p>
        </div>
    </div>

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        @foreach ([
        ['Total Bookings', 'bookingTotal', 'calendar-days', 'green', 'All booking records'],
        ['Confirmed', 'bookingConfirmed', 'calendar-check', 'gold', 'Confirmed reservations'],
        ['Completed', 'bookingCompleted', 'circle-check', 'green', 'Completed reservations'],
        ['Pending Payment', 'bookingPending', 'clock', 'gold', 'Awaiting payment'],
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

    {{-- Bookings Table --}}

    <div class="management-card">

        <div class="management-filters">

            <div class="management-search">
                <i class="icon icon-search"></i>

                <input
                    type="search"
                    id="bookingSearch"
                    class="form-control"
                    placeholder="Search bookings..."
                    aria-label="Search bookings">
            </div>

            <select
                id="bookingStatus"
                class="form-select"
                aria-label="Booking status">
                <option value="">All Statuses</option>
                <option value="pending_payment">Pending Payment</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="expired">Expired</option>
                <option value="no_show">No Show</option>
            </select>

            <select
                id="bookingPayment"
                class="form-select"
                aria-label="Payment type">
                <option value="">All Payment Types</option>
                <option value="full_payment">Full Payment</option>
                <option value="deposit">Deposit</option>
                <option value="pay_on_arrival">Pay on Arrival</option>
                <option value="free_reservation">Free Reservation</option>
            </select>

            <div class="booking-date-filter">
                <label for="bookingDateFrom">Created From</label>
                <input
                    type="date"
                    id="bookingDateFrom"
                    class="form-control">
            </div>

            <div class="booking-date-filter">
                <label for="bookingDateTo">Created To</label>
                <input
                    type="date"
                    id="bookingDateTo"
                    class="form-control">
            </div>

            <button
                type="button"
                id="bookingReset"
                class="management-secondary-btn">
                <i class="icon icon-rotate-ccw"></i>
                Reset
            </button>

        </div>

        <div class="table-responsive">

            <table class="table management-table">

                <thead>
                    <tr>
                        <th>Booking Number</th>
                        <th>Customer</th>
                        <th>Business</th>
                        <th>Service</th>
                        <th>Scheduled At</th>
                        <th>Quantity</th>
                        <th>Total Amount</th>
                        <th>Payment Type</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="bookingsBody">
                    <tr>
                        <td colspan="10" class="text-center">
                            Loading bookings...
                        </td>
                    </tr>
                </tbody>

            </table>

        </div>

        <div class="management-pagination">

            <span id="bookingPaginationInfo">
                Loading...
            </span>

            <div class="d-flex align-items-center gap-2">

                <button
                    type="button"
                    id="bookingPrevious"
                    class="management-action-btn"
                    aria-label="Previous page">
                    <i class="icon icon-chevron-left"></i>
                </button>

                <span
                    id="bookingPage"
                    class="management-current-page">
                    1
                </span>

                <button
                    type="button"
                    id="bookingNext"
                    class="management-action-btn"
                    aria-label="Next page">
                    <i class="icon icon-chevron-right"></i>
                </button>

            </div>

        </div>

    </div>

</div>

{{-- Booking Details Modal --}}

<div
    class="modal fade"
    id="bookingDetailsModal"
    tabindex="-1"
    aria-labelledby="bookingDetailsTitle"
    aria-hidden="true">

    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

        <div class="modal-content">

            <div class="modal-header">

                <h5
                    class="modal-title"
                    id="bookingDetailsTitle">
                    Booking Details
                </h5>

                <button
                    type="button"
                    class="btn-close"
                    data-bs-dismiss="modal"
                    aria-label="Close"></button>

            </div>

            <div class="modal-body" id="bookingDetailsBody">
                Loading booking details...
            </div>

            <div class="modal-footer">

                <button
                    type="button"
                    class="management-secondary-btn"
                    data-bs-dismiss="modal">
                    Close
                </button>

            </div>

        </div>

    </div>

</div>

@endsection