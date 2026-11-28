@extends('layouts.admin')

@section('title', 'Users Management')
@section('breadcrumb', 'Users')

@section('content')

<div id="usersManagement" class="management-page">

    <header class="management-header">

        <div>
            <h1>Users Management</h1>
            <p>Manage platform users and account statuses.</p>
        </div>

        <button
            type="button"
            id="addUserBtn"
            class="management-btn-primary">
            <i data-lucide="plus"></i>
            Add User
        </button>

    </header>

    <div id="usersMessage"
        class="alert d-none"
        role="alert">
    </div>

    {{-- Statistics --}}

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        <div class="dashboard-stat-card stat-card-green">

            <div class="stat-card-icon">
                <i data-lucide="users"></i>
            </div>

            <div class="stat-card-content">

                <span class="stat-card-label">
                    Total Users
                </span>

                <h2 id="usersTotal">&mdash;</h2>

                <p>Registered users</p>

            </div>

        </div>

        <div class="dashboard-stat-card stat-card-gold">

            <div class="stat-card-icon">
                <i data-lucide="user-check"></i>
            </div>

            <div class="stat-card-content">

                <span class="stat-card-label">
                    Active Users
                </span>

                <h2 id="usersActive">&mdash;</h2>

                <p>Active user accounts</p>

            </div>

        </div>

        <div class="dashboard-stat-card stat-card-green">

            <div class="stat-card-icon">
                <i data-lucide="building-2"></i>
            </div>

            <div class="stat-card-content">

                <span class="stat-card-label">
                    Approved Owners
                </span>

                <h2 id="usersOwners">&mdash;</h2>

                <p>Approved business owners</p>

            </div>

        </div>

        <div class="dashboard-stat-card stat-card-gold">

            <div class="stat-card-icon">
                <i data-lucide="user-x"></i>
            </div>

            <div class="stat-card-content">

                <span class="stat-card-label">
                    Restricted Users
                </span>

                <h2 id="usersRestricted">&mdash;</h2>

                <p>Suspended and banned users</p>

            </div>

        </div>

    </div>

    {{-- Users Table --}}

    <section class="management-card">

        <div class="management-card-header">

            <div>
                <h2>All Users</h2>
                <p>Search and manage registered accounts.</p>
            </div>

        </div>

        {{-- Filters --}}

        <div class="management-filters">

            <div class="management-search">

                <i data-lucide="search"></i>

                <input
                    type="search"
                    id="usersSearch"
                    class="form-control"
                    placeholder="Search name, email or phone..."
                    aria-label="Search users">

            </div>

            <select id="roleFilter"
                class="form-select"
                aria-label="Filter by role">

                <option value="">All Roles</option>
                <option value="customer">Customer</option>
                <option value="admin">Admin</option>

            </select>

            <select id="statusFilter"
                class="form-select"
                aria-label="Filter by status">

                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="banned">Banned</option>

            </select>

            <select id="ownerFilter"
                class="form-select"
                aria-label="Filter by owner status">

                <option value="">All Owner Statuses</option>
                <option value="not_applied">Not Applied</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>

            </select>

            <button
                type="button"
                id="resetFilters"
                class="management-btn-secondary">
                <i data-lucide="rotate-ccw"></i>
                Reset
            </button>

        </div>

        <div class="table-responsive">

            <table class="table management-table align-middle">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Owner Status</th>
                        <th>Status</th>
                        <th>Joined</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="usersTableBody">

                    <tr>
                        <td colspan="8"
                            class="text-center py-5">
                            Loading users...
                        </td>
                    </tr>

                </tbody>

            </table>

        </div>

        {{-- Pagination --}}

        <div class="management-pagination">

            <span id="usersPaginationInfo"></span>

            <div class="pagination-buttons">

                <button
                    type="button"
                    id="usersPrevious"
                    class="management-btn-secondary"
                    disabled>
                    Previous
                </button>

                <span id="usersCurrentPage">1</span>

                <button
                    type="button"
                    id="usersNext"
                    class="management-btn-secondary"
                    disabled>
                    Next
                </button>

            </div>

        </div>

    </section>

    {{-- Create / Edit Modal --}}

    <div class="modal fade"
        id="userModal"
        tabindex="-1"
        aria-labelledby="userModalTitle"
        aria-hidden="true">

        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

            <div class="modal-content management-modal">

                <form id="userForm">

                    <div class="modal-header">

                        <h5 class="modal-title"
                            id="userModalTitle">
                            Add User
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close">
                        </button>

                    </div>

                    <div class="modal-body">

                        <div id="userFormError"
                            class="alert alert-danger d-none"
                            role="alert">
                        </div>

                        <input type="hidden" id="userId">

                        <div class="row g-3">

                            <div class="col-md-6">

                                <label for="firstName"
                                    class="form-label">
                                    First Name
                                </label>

                                <input
                                    id="firstName"
                                    name="first_name"
                                    class="form-control"
                                    maxlength="100"
                                    required>

                            </div>

                            <div class="col-md-6">

                                <label for="lastName"
                                    class="form-label">
                                    Last Name
                                </label>

                                <input
                                    id="lastName"
                                    name="last_name"
                                    class="form-control"
                                    maxlength="100"
                                    required>

                            </div>

                            <div class="col-md-6">

                                <label for="userEmail"
                                    class="form-label">
                                    Email
                                </label>

                                <input
                                    type="email"
                                    id="userEmail"
                                    name="email"
                                    class="form-control"
                                    maxlength="255"
                                    required>

                            </div>

                            <div class="col-md-6">

                                <label for="userPhone"
                                    class="form-label">
                                    Phone
                                </label>

                                <input
                                    type="tel"
                                    id="userPhone"
                                    name="phone"
                                    class="form-control"
                                    maxlength="20"
                                    required>

                            </div>

                            <div class="col-12">

                                <label for="userPassword"
                                    class="form-label">
                                    Password
                                </label>

                                <input
                                    type="password"
                                    id="userPassword"
                                    name="password"
                                    class="form-control"
                                    autocomplete="new-password"
                                    minlength="8"
                                    maxlength="72">

                                <small
                                    id="passwordHelp"
                                    class="text-muted">
                                    Minimum 8 characters.
                                </small>

                            </div>

                            <div class="col-md-6">

                                <label for="userStatus"
                                    class="form-label">
                                    Account Status
                                </label>

                                <select
                                    id="userStatus"
                                    name="status"
                                    class="form-select"
                                    required>
                                    <option value="active">
                                        Active
                                    </option>

                                    <option value="suspended">
                                        Suspended
                                    </option>

                                    <option value="banned">
                                        Banned
                                    </option>
                                </select>

                            </div>

                            <div class="col-md-6">

                                <label for="userLanguage"
                                    class="form-label">
                                    Preferred Language
                                </label>

                                <select
                                    id="userLanguage"
                                    name="preferred_language"
                                    class="form-select"
                                    required>
                                    <option value="en">
                                        English
                                    </option>

                                    <option value="ar">
                                        Arabic
                                    </option>
                                </select>

                            </div>

                        </div>

                    </div>

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="management-btn-secondary"
                            data-bs-dismiss="modal">
                            Cancel
                        </button>

                        <button
                            type="submit"
                            id="saveUserBtn"
                            class="management-btn-primary">
                            Save User
                        </button>

                    </div>

                </form>

            </div>

        </div>

    </div>

    {{-- View Details Modal --}}

    <div class="modal fade"
        id="userDetailsModal"
        tabindex="-1"
        aria-labelledby="userDetailsTitle"
        aria-hidden="true">

        <div class="modal-dialog modal-dialog-centered">

            <div class="modal-content management-modal">

                <div class="modal-header">

                    <h5 class="modal-title"
                        id="userDetailsTitle">
                        User Details
                    </h5>

                    <button
                        type="button"
                        class="btn-close"
                        data-bs-dismiss="modal"
                        aria-label="Close">
                    </button>

                </div>

                <div class="modal-body"
                    id="userDetailsBody">
                </div>

                <div class="modal-footer">

                    <button
                        type="button"
                        class="management-btn-secondary"
                        data-bs-dismiss="modal">
                        Close
                    </button>

                </div>

            </div>

        </div>

    </div>

</div>

@endsection