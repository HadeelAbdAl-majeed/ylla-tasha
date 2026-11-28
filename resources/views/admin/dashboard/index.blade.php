@extends('layouts.admin')

@section('title', 'Dashboard')
@section('breadcrumb', 'Dashboard')

@section('content')

<div id="adminDashboard" class="dashboard-page">

    {{-- Dashboard Header --}}

    <header class="dashboard-header">

        <div class="dashboard-header-content">

            <span class="dashboard-welcome">
                YLLA-TASHA ADMIN PORTAL
            </span>

            <h1>Dashboard Overview</h1>

            <p>
                Monitor your platform and manage your
                tourism business operations.
            </p>

        </div>

    </header>

    {{-- Loading State --}}

    <div id="dashboardLoading"
        class="dashboard-loading"
        role="status">

        <div class="spinner-border spinner-border-sm"
            aria-hidden="true">
        </div>

        <span>Loading dashboard data...</span>

    </div>

    {{-- Error State --}}

    <div id="dashboardError"
        class="alert alert-danger d-none"
        role="alert">
    </div>

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        <x-admin.stat-card
            label="Total Users"
            id="totalUsers"
            icon="users"
            color="green"
            description="Registered users" />

        <x-admin.stat-card
            label="Total Businesses"
            id="totalBusinesses"
            icon="building-2"
            color="gold"
            description="Registered businesses" />

        <x-admin.stat-card
            label="Total Services"
            id="totalServices"
            icon="briefcase-business"
            color="green"
            description="Platform services" />

        <x-admin.stat-card
            label="Total Bookings"
            id="totalBookings"
            icon="calendar-days"
            color="gold"
            description="All booking records" />

    </div>
    {{-- Dashboard Charts --}}

    <div class="dashboard-charts">

        {{-- Booking Activity --}}

        <section class="dashboard-card">

            <div class="dashboard-card-header">

                <div>

                    <h3>
                        <i data-lucide="chart-no-axes-column-increasing"></i>
                        Booking Activity
                    </h3>

                    <p>Daily booking activity</p>

                </div>

                <span class="dashboard-period">
                    <i data-lucide="calendar-days"></i>
                    Last 30 Days
                </span>

            </div>

            <div class="dashboard-chart-container">

                <canvas
                    id="bookingActivityChart"
                    role="img"
                    aria-label="Daily booking activity chart">
                </canvas>

            </div>

        </section>

        {{-- Booking Status --}}

        <section class="dashboard-card">

            <div class="dashboard-card-header">

                <div>

                    <h3>
                        <i data-lucide="circle-check"></i>
                        Booking Status
                    </h3>

                    <p>Distribution by booking status</p>

                </div>

            </div>

            <div class="booking-status-layout">

                <div class="booking-doughnut">

                    <canvas
                        id="bookingStatusChart"
                        role="img"
                        aria-label="Booking status distribution chart">
                    </canvas>

                    <div class="doughnut-center">

                        <strong id="bookingStatusTotal">
                            &mdash;
                        </strong>

                        <span>Total Bookings</span>

                    </div>

                </div>

                <div
                    id="bookingStatusLegend"
                    class="booking-status-legend">
                </div>

            </div>

        </section>

    </div>

    {{-- Recent Bookings --}}

    <section class="dashboard-card recent-bookings-card">

        <div class="dashboard-card-header">

            <div>

                <h3>
                    <i data-lucide="calendar-days"></i>
                    Recent Bookings
                </h3>

                <p>Latest booking records on the platform</p>

            </div>

            @if (Route::has('admin.bookings.index'))

            <a
                href="{{ route('admin.bookings.index') }}"
                class="dashboard-view-all">

                View All Bookings

                <i data-lucide="arrow-right"></i>

            </a>

            @endif

        </div>

        <div class="table-responsive">

            <table class="table dashboard-table align-middle">

                <thead>

                    <tr>
                        <th>Booking ID</th>
                        <th>Customer</th>
                        <th>Business</th>
                        <th>Service</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>

                </thead>

                <tbody id="recentBookingsBody">

                    <tr>

                        <td colspan="7"
                            class="text-center text-muted py-4">

                            Loading bookings...

                        </td>

                    </tr>

                </tbody>

            </table>

        </div>

    </section>

</div>

@endsection