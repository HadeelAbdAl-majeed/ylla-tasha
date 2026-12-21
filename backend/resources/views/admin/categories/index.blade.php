@extends('layouts.admin')

@section('title', 'Categories Management')
@section('breadcrumb', 'Categories')

@section('content')

<div id="categoriesManagement" class="management-page">

    <header class="management-header">

        <div>
            <h1>Categories Management</h1>
            <p>Manage tourism categories and subcategories.</p>
        </div>

        <button type="button"
            id="addCategory"
            class="management-btn-primary">

            <i data-lucide="plus"></i>
            Add Category

        </button>

    </header>

    {{-- Statistics Cards --}}

    <div class="dashboard-statistics">

        @foreach ([
        ['Total Categories', 'categoryTotal', 'layers', 'green', 'All platform categories'],
        ['Main Categories', 'categoryMain', 'folder', 'gold', 'Parent categories'],
        ['Subcategories', 'categorySub', 'folder-tree', 'green', 'Child categories'],
        ['Active Categories', 'categoryActive', 'circle-check', 'gold', 'Available categories'],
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

    {{-- Categories Table --}}

    <section class="management-card">

        <div class="management-card-header">
            <div>
                <h2>All Categories</h2>
                <p>Organize platform categories.</p>
            </div>
        </div>

        <div class="management-filters">

            <div class="management-search">

                <i data-lucide="search"></i>

                <input type="search"
                    id="categorySearch"
                    class="form-control"
                    placeholder="Search categories..."
                    aria-label="Search categories">

            </div>

            <select id="categoryType"
                class="form-select"
                aria-label="Category type">

                <option value="">All Types</option>
                <option value="main">Main Category</option>
                <option value="sub">Subcategory</option>

            </select>

            <select id="categoryStatus"
                class="form-select"
                aria-label="Category status">

                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>

            </select>

            <button type="button"
                id="categoryReset"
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
                        <th>Category</th>
                        <th>Arabic Name</th>
                        <th>Parent</th>
                        <th>Subcategories</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="categoriesBody">

                    <tr>
                        <td colspan="7" class="text-center py-5">
                            Loading categories...
                        </td>
                    </tr>

                </tbody>

            </table>

        </div>

        <div class="management-pagination">

            <span id="categoryPaginationInfo"></span>

            <div class="pagination-buttons">

                <button type="button"
                    id="categoryPrevious"
                    class="management-btn-secondary"
                    disabled>
                    Previous
                </button>

                <span id="categoryPage">1</span>

                <button type="button"
                    id="categoryNext"
                    class="management-btn-secondary"
                    disabled>
                    Next
                </button>

            </div>

        </div>

    </section>

    {{-- Create / Edit Modal --}}

    <div class="modal fade"
        id="categoryModal"
        tabindex="-1"
        aria-labelledby="categoryModalTitle"
        aria-hidden="true">

        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">

            <div class="modal-content management-modal">

                <form id="categoryForm">

                    <div class="modal-header">

                        <h5 id="categoryModalTitle" class="modal-title">
                            Add Category
                        </h5>

                        <button type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close">
                        </button>

                    </div>

                    <div class="modal-body">

                        <div id="categoryError"
                            class="alert alert-danger d-none"
                            role="alert">
                        </div>

                        <input type="hidden" id="categoryId">

                        <div class="row g-3">

                            <div class="col-md-6">

                                <label class="form-label" for="categoryNameEn">
                                    English Name
                                </label>

                                <input id="categoryNameEn"
                                    name="name_en"
                                    class="form-control"
                                    maxlength="150"
                                    required>

                            </div>

                            <div class="col-md-6">

                                <label class="form-label" for="categoryNameAr">
                                    Arabic Name
                                </label>

                                <input id="categoryNameAr"
                                    name="name_ar"
                                    class="form-control"
                                    maxlength="150"
                                    dir="rtl">

                            </div>

                            <div class="col-md-6">

                                <label class="form-label" for="categorySlug">
                                    Slug
                                </label>

                                <input id="categorySlug"
                                    name="slug"
                                    class="form-control"
                                    maxlength="150"
                                    placeholder="Automatically generated">

                            </div>

                            <div class="col-md-6">

                                <label class="form-label" for="categoryParent">
                                    Parent Category
                                </label>

                                <select id="categoryParent"
                                    name="parent_id"
                                    class="form-select">

                                    <option value="">
                                        None - Main Category
                                    </option>

                                </select>

                            </div>

                            <div class="col-md-6">

                                <label class="form-label" for="categoryIcon">
                                    Icon
                                </label>

                                <input id="categoryIcon"
                                    name="icon"
                                    class="form-control"
                                    maxlength="255"
                                    placeholder="e.g. hotel">

                            </div>

                            <div class="col-md-6">

                                <label class="form-label" for="categoryIsActive">
                                    Status
                                </label>

                                <select id="categoryIsActive"
                                    name="is_active"
                                    class="form-select">

                                    <option value="1">Active</option>
                                    <option value="0">Inactive</option>

                                </select>

                            </div>

                            <div class="col-12">

                                <label class="form-label" for="categoryDescriptionEn">
                                    English Description
                                </label>

                                <textarea id="categoryDescriptionEn"
                                    name="description_en"
                                    class="form-control"
                                    rows="3"
                                    maxlength="5000"></textarea>

                            </div>

                            <div class="col-12">

                                <label class="form-label" for="categoryDescriptionAr">
                                    Arabic Description
                                </label>

                                <textarea id="categoryDescriptionAr"
                                    name="description_ar"
                                    class="form-control"
                                    rows="3"
                                    maxlength="5000"
                                    dir="rtl"></textarea>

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
                            id="saveCategory"
                            class="management-btn-primary">
                            Save Category
                        </button>

                    </div>

                </form>

            </div>

        </div>

    </div>

    {{-- Details Modal --}}

    <div class="modal fade"
        id="categoryDetailsModal"
        tabindex="-1"
        aria-labelledby="categoryDetailsTitle"
        aria-hidden="true">

        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">

            <div class="modal-content management-modal">

                <div class="modal-header">

                    <h5 class="modal-title" id="categoryDetailsTitle">
                        Category Details
                    </h5>

                    <button type="button"
                        class="btn-close"
                        data-bs-dismiss="modal"
                        aria-label="Close">
                    </button>

                </div>

                <div class="modal-body" id="categoryDetailsBody"></div>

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