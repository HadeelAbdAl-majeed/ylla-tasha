@extends('layouts.admin')

@section('title', 'Locations Management')
@section('breadcrumb', 'Locations')

@section('content')

<div id="locationsManagement" class="management-page">

    <header class="management-header">

        <div>
            <h1>Locations Management</h1>
            <p>Manage destinations and geographical locations.</p>
        </div>

        <button type="button"
            id="addLocation"
            class="management-btn-primary">

            <i data-lucide="plus"></i>
            Add Location

        </button>

    </header>

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        @foreach ([
        ['Total Locations', 'locationTotal', 'map-pin', 'green', 'Registered destinations'],
        ['Governorates', 'locationGovernorates', 'map', 'gold', 'Jordanian governorates'],
        ['Cities', 'locationCities', 'building-2', 'green', 'Registered cities'],
        ['Districts & Areas', 'locationAreas', 'mountain', 'gold', 'Local destinations'],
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

    {{-- Locations Table --}}

    <section class="management-card">

        <div class="management-card-header">
            <div>
                <h2>All Locations</h2>
                <p>Organize destinations across Jordan.</p>
            </div>
        </div>

        <div class="management-filters">

            <div class="management-search">

                <i data-lucide="search"></i>

                <input type="search"
                    id="locationSearch"
                    class="form-control"
                    placeholder="Search locations..."
                    aria-label="Search locations">

            </div>

            <select id="locationType"
                class="form-select"
                aria-label="Location type">

                <option value="">All Types</option>
                <option value="country">Country</option>
                <option value="governorate">Governorate</option>
                <option value="city">City</option>
                <option value="district">District</option>
                <option value="area">Area</option>

            </select>

            <button type="button"
                id="locationReset"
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
                        <th>Location</th>
                        <th>Arabic Name</th>
                        <th>Type</th>
                        <th>Parent Location</th>
                        <th>Coordinates</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="locationsBody">

                    <tr>
                        <td colspan="7" class="text-center py-5">
                            Loading locations...
                        </td>
                    </tr>

                </tbody>

            </table>

        </div>

        <div class="management-pagination">

            <span id="locationPaginationInfo"></span>

            <div class="pagination-buttons">

                <button type="button"
                    id="locationPrevious"
                    class="management-btn-secondary"
                    disabled>
                    Previous
                </button>

                <span id="locationPage">1</span>

                <button type="button"
                    id="locationNext"
                    class="management-btn-secondary"
                    disabled>
                    Next
                </button>

            </div>

        </div>

    </section>

    {{-- Create / Edit Modal --}}

    <div class="modal fade"
        id="locationModal"
        tabindex="-1"
        aria-labelledby="locationModalTitle"
        aria-hidden="true">

        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

            <div class="modal-content management-modal">

                <form id="locationForm">

                    <div class="modal-header">

                        <h5 class="modal-title" id="locationModalTitle">
                            Add Location
                        </h5>

                        <button type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close">
                        </button>

                    </div>

                    <div class="modal-body">

                        <div id="locationError"
                            class="alert alert-danger d-none"
                            role="alert">
                        </div>

                        <input type="hidden" id="locationId">

                        <div class="row g-3">

                            <div class="col-md-6">

                                <label for="locationNameEn"
                                    class="form-label">
                                    English Name
                                </label>

                                <input id="locationNameEn"
                                    name="name_en"
                                    class="form-control"
                                    maxlength="150"
                                    required>

                            </div>

                            <div class="col-md-6">

                                <label for="locationNameAr"
                                    class="form-label">
                                    Arabic Name
                                </label>

                                <input id="locationNameAr"
                                    name="name_ar"
                                    class="form-control"
                                    maxlength="150"
                                    dir="rtl">

                            </div>

                            <div class="col-md-6">

                                <label for="locationFormType"
                                    class="form-label">
                                    Location Type
                                </label>

                                <select id="locationFormType"
                                    name="type"
                                    class="form-select"
                                    required>

                                    <option value="country">Country</option>
                                    <option value="governorate">Governorate</option>
                                    <option value="city">City</option>
                                    <option value="district">District</option>
                                    <option value="area">Area</option>

                                </select>

                            </div>

                            <div class="col-md-6">

                                <label for="locationParent"
                                    class="form-label">
                                    Parent Location
                                </label>

                                <select id="locationParent"
                                    name="parent_id"
                                    class="form-select">

                                    <option value="">Select Parent</option>

                                </select>

                            </div>

                            <div class="col-md-6">

                                <label for="locationLatitude"
                                    class="form-label">
                                    Latitude
                                </label>

                                <input type="number"
                                    id="locationLatitude"
                                    name="latitude"
                                    class="form-control"
                                    step="0.0000001"
                                    min="-90"
                                    max="90"
                                    placeholder="Optional">

                            </div>

                            <div class="col-md-6">

                                <label for="locationLongitude"
                                    class="form-label">
                                    Longitude
                                </label>

                                <input type="number"
                                    id="locationLongitude"
                                    name="longitude"
                                    class="form-control"
                                    step="0.0000001"
                                    min="-180"
                                    max="180"
                                    placeholder="Optional">

                            </div>

                        </div>

                    </div>

                    <div class="modal-footer">

                        <button type="button"
                            class="management-btn-secondary"
                            data-bs-dismiss="modal">
                            Cancel
                        </button>

                        <button type="submit"
                            id="saveLocation"
                            class="management-btn-primary">
                            Save Location
                        </button>

                    </div>

                </form>

            </div>

        </div>

    </div>

    {{-- Details Modal --}}

    <div class="modal fade"
        id="locationDetailsModal"
        tabindex="-1"
        aria-labelledby="locationDetailsTitle"
        aria-hidden="true">

        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">

            <div class="modal-content management-modal">

                <div class="modal-header">

                    <h5 class="modal-title" id="locationDetailsTitle">
                        Location Details
                    </h5>

                    <button type="button"
                        class="btn-close"
                        data-bs-dismiss="modal"
                        aria-label="Close">
                    </button>

                </div>

                <div class="modal-body" id="locationDetailsBody"></div>

                <div class="modal-footer">

                    <button type="button"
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