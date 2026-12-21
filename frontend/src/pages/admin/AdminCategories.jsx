import { useEffect, useState } from "react";

import {
    Layers,
    Folder,
    FolderTree,
    CircleCheck,
    Plus,
    Search,
    RotateCcw,
    Eye,
    Pencil,
    Trash2
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getCategories,
    getCategory,
    createCategory,
    updateCategory,
    deleteCategory
} from "../../services/adminCategoryService";

const emptyFilters = {
    search: "",
    type: "",
    status: ""
};

const emptyForm = {
    name_en: "",
    name_ar: "",
    slug: "",
    parent_id: "",
    icon: "",
    description_en: "",
    description_ar: "",
    is_active: "1"
};

function getError(error) {
    const response = error.response?.data;

    if (response?.errors) {
        return Object.values(response.errors)
            .flat()
            .join(" ");
    }

    return response?.message
        ?? "Something went wrong. Please try again.";
}

function showError(error) {
    return Swal.fire({
        icon: "error",
        title: "Operation Failed",
        text: getError(error),
        confirmButtonColor: "#197653"
    });
}

function showSuccess(message) {
    return Swal.fire({
        icon: "success",
        title: "Success",
        text: message,
        confirmButtonColor: "#197653",
        timer: 2000,
        showConfirmButton: false
    });
}

function CategoryForm({
    category,
    parents,
    onClose,
    onSaved
}) {
    const editing = Boolean(category);

    const [form, setForm] = useState(() => ({
        ...emptyForm,
        ...(category ? {
            name_en: category.name_en ?? "",
            name_ar: category.name_ar ?? "",
            slug: category.slug ?? "",
            parent_id: String(category.parent_id ?? ""),
            icon: category.icon ?? "",
            description_en: category.description_en ?? "",
            description_ar: category.description_ar ?? "",
            is_active: category.is_active ? "1" : "0"
        } : {})
    }));

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const hasChildren = Number(category?.children_count ?? 0) > 0;

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (busy) return;

        setBusy(true);
        setError("");

        try {
            if (editing) {
                const confirmation = await Swal.fire({
                    title: "Save Changes?",
                    text: "Are you sure you want to update this category?",
                    icon: "warning",
                    showCancelButton: true,
                    confirmButtonText: "Yes, Update",
                    cancelButtonText: "Cancel",
                    confirmButtonColor: "#197653",
                    cancelButtonColor: "#718078",
                    reverseButtons: true,
                    focusCancel: true,
                    returnFocus: false
                });

                if (!confirmation.isConfirmed) return;
            }

            const payload = {
                ...form,
                parent_id: form.parent_id
                    ? Number(form.parent_id)
                    : null,
                is_active: form.is_active === "1"
            };

            const result = editing
                ? await updateCategory(category.id, payload)
                : await createCategory(payload);

            onSaved(editing);

            void showSuccess(result.message);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusy(false);
        }
    }

    const fields = [
        {
            name: "name_en",
            label: "English Name",
            maxLength: 150,
            required: true
        },
        {
            name: "name_ar",
            label: "Arabic Name",
            maxLength: 150,
            dir: "rtl"
        },
        {
            name: "slug",
            label: "Slug",
            maxLength: 150,
            placeholder: "Automatically generated"
        }
    ];

    return (
        <ManagementModal
            title={editing ? "Edit Category" : "Add Category"}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">

                        {error && (
                            <div
                                className="alert alert-danger"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            <div className="row g-3">

                                {fields.map(field => (
                                    <div
                                        className="col-md-6"
                                        key={field.name}
                                    >
                                        <label
                                            className="form-label"
                                            htmlFor={`category-${field.name}`}
                                        >
                                            {field.label}
                                        </label>

                                        <input
                                            id={`category-${field.name}`}
                                            name={field.name}
                                            className="form-control"
                                            value={form[field.name]}
                                            onChange={handleChange}
                                            maxLength={field.maxLength}
                                            required={field.required}
                                            placeholder={field.placeholder}
                                            dir={field.dir}
                                        />
                                    </div>
                                ))}

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="category-parent"
                                    >
                                        Parent Category
                                    </label>

                                    <select
                                        id="category-parent"
                                        name="parent_id"
                                        className="form-select"
                                        value={form.parent_id}
                                        onChange={handleChange}
                                        disabled={hasChildren}
                                    >
                                        <option value="">
                                            None - Main Category
                                        </option>

                                        {parents
                                            .filter(parent =>
                                                Number(parent.id) !==
                                                Number(category?.id)
                                            )
                                            .map(parent => (
                                                <option
                                                    key={parent.id}
                                                    value={parent.id}
                                                >
                                                    {parent.name_en}
                                                </option>
                                            ))
                                        }
                                    </select>
                                </div>

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="category-icon"
                                    >
                                        Icon
                                    </label>

                                    <input
                                        id="category-icon"
                                        name="icon"
                                        className="form-control"
                                        placeholder="e.g. hotel"
                                        maxLength={255}
                                        value={form.icon}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="category-status"
                                    >
                                        Status
                                    </label>

                                    <select
                                        id="category-status"
                                        name="is_active"
                                        className="form-select"
                                        value={form.is_active}
                                        onChange={handleChange}
                                    >
                                        <option value="1">Active</option>
                                        <option value="0">Inactive</option>
                                    </select>
                                </div>

                                {[
                                    {
                                        name: "description_en",
                                        label: "English Description"
                                    },
                                    {
                                        name: "description_ar",
                                        label: "Arabic Description",
                                        dir: "rtl"
                                    }
                                ].map(field => (
                                    <div
                                        className="col-12"
                                        key={field.name}
                                    >
                                        <label
                                            className="form-label"
                                            htmlFor={`category-${field.name}`}
                                        >
                                            {field.label}
                                        </label>

                                        <textarea
                                            id={`category-${field.name}`}
                                            name={field.name}
                                            className="form-control"
                                            rows={3}
                                            maxLength={5000}
                                            dir={field.dir}
                                            value={form[field.name]}
                                            onChange={handleChange}
                                        />
                                    </div>
                                ))}

                            </div>
                        </fieldset>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-btn-secondary"
                            onClick={close}
                            disabled={busy}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="management-btn-primary"
                            disabled={busy}
                        >
                            {busy
                                ? "Saving..."
                                : editing
                                    ? "Save Changes"
                                    : "Save Category"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function CategoryDetails({ category, onClose }) {
    const details = {
        ID: category.id,
        "English Name": category.name_en,
        "Arabic Name": category.name_ar,
        Slug: category.slug,
        Parent: category.parent?.name_en ?? "Main Category",
        Subcategories: category.children_count,
        Icon: category.icon,
        Status: category.is_active ? "Active" : "Inactive",
        "English Description": category.description_en,
        "Arabic Description": category.description_ar
    };

    return (
        <ManagementModal
            title="Category Details"
            onClose={onClose}
        >
            {close => (
                <>
                    <div className="modal-body">
                        {Object.entries(details).map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <span>{label}</span>
                                <strong>{value ?? "-"}</strong>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-btn-secondary"
                            onClick={close}
                        >
                            Close
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function AdminCategories() {
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [modal, setModal] = useState(null);
    const [actionBusy, setActionBusy] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            setLoading(true);
            setError("");

            try {
                const data = await getCategories({
                    ...filters,
                    page
                }, controller.signal);

                if (controller.signal.aborted) return;

                if (
                    data.data.data.length === 0 &&
                    page > 1
                ) {
                    setPage(Math.max(1, data.data.last_page));
                    return;
                }

                setResult(data);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getError(requestError));
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        const timer = setTimeout(load, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version]);

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value
        }));

        setPage(1);
    }

    function resetFilters() {
        setFilters({ ...emptyFilters });
        setPage(1);
    }

    function refresh() {
        setVersion(previous => previous + 1);
    }

    function handleSaved(editing) {
        setModal(null);

        if (!editing) {
            setPage(1);
        }

        refresh();
    }

    async function openCategory(id, mode) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const category = await getCategory(id);

            setModal({ mode, category });
        } catch (requestError) {
            await showError(requestError);
        } finally {
            setActionBusy(false);
        }
    }

    async function handleDelete(category) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: "Delete Category?",
                text: `Are you sure you want to delete ${category.name_en}?`,
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes, Delete",
                cancelButtonText: "Cancel",
                confirmButtonColor: "#B33A3A",
                cancelButtonColor: "#718078",
                reverseButtons: true,
                focusCancel: true
            });

            if (!confirmation.isConfirmed) return;

            const response = await deleteCategory(category.id);

            refresh();

            await showSuccess(response.message);
        } catch (requestError) {
            await showError(requestError);
        } finally {
            setActionBusy(false);
        }
    }

    const statistics = result?.statistics ?? {};
    const pagination = result?.data;
    const categories = pagination?.data ?? [];
    const parents = result?.parents ?? [];

    const cards = [
        {
            label: "Total Categories",
            value: statistics.total,
            icon: Layers,
            color: "green",
            description: "All platform categories"
        },
        {
            label: "Main Categories",
            value: statistics.main,
            icon: Folder,
            color: "gold",
            description: "Parent categories"
        },
        {
            label: "Subcategories",
            value: statistics.sub,
            icon: FolderTree,
            color: "green",
            description: "Child categories"
        },
        {
            label: "Active Categories",
            value: statistics.active,
            icon: CircleCheck,
            color: "gold",
            description: "Available categories"
        }
    ];

    return (
        <div
            id="categoriesManagement"
            className="management-page"
        >
            <header className="management-header">
                <div>
                    <h1>Categories Management</h1>
                    <p>Manage tourism categories and subcategories.</p>
                </div>

                <button
                    type="button"
                    className="management-btn-primary"
                    disabled={loading || actionBusy || !result}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    Add Category
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(card => (
                    <DashboardStatCard
                        key={card.label}
                        {...card}
                        value={card.value ?? 0}
                    />
                ))}
            </div>

            <section className="management-card">

                <div className="management-card-header">
                    <div>
                        <h2>All Categories</h2>
                        <p>Organize platform categories.</p>
                    </div>
                </div>

                <div className="management-filters">

                    <div
                        className="management-search"
                        style={{ position: "relative" }}
                    >
                        <Search
                            size={17}
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                left: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#718078",
                                pointerEvents: "none"
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder="Search categories..."
                            aria-label="Search categories"
                            maxLength={150}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label="Category type"
                        value={filters.type}
                        onChange={event =>
                            changeFilter("type", event.target.value)
                        }
                    >
                        <option value="">All Types</option>
                        <option value="main">Main Category</option>
                        <option value="sub">Subcategory</option>
                    </select>

                    <select
                        className="form-select"
                        aria-label="Category status"
                        value={filters.status}
                        onChange={event =>
                            changeFilter("status", event.target.value)
                        }
                    >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    <button
                        type="button"
                        className="management-btn-secondary"
                        onClick={resetFilters}
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}

                        <button
                            type="button"
                            className="management-btn-secondary ms-3"
                            onClick={refresh}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table align-middle">
                        <thead>
                            <tr>
                                {[
                                    "ID",
                                    "Category",
                                    "Arabic Name",
                                    "Parent",
                                    "Subcategories",
                                    "Status",
                                    "Actions"
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !categories.length ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="text-center text-muted py-5"
                                    >
                                        {loading
                                            ? "Loading categories..."
                                            : error
                                                ? "Unable to load categories."
                                                : "No categories found."}
                                    </td>
                                </tr>
                            ) : categories.map(category => (
                                <tr key={category.id}>

                                    <td>#{category.id}</td>

                                    <td>
                                        <div className="management-user">
                                            <span className="management-avatar">
                                                <Layers size={18} />
                                            </span>

                                            <div className="management-user-info">
                                                <strong>
                                                    {category.name_en}
                                                </strong>

                                                <small>
                                                    {category.slug}
                                                </small>
                                            </div>
                                        </div>
                                    </td>

                                    <td dir="auto">
                                        {category.name_ar ?? "-"}
                                    </td>

                                    <td>
                                        {category.parent?.name_en
                                            ?? "Main Category"}
                                    </td>

                                    <td>{category.children_count}</td>

                                    <td>
                                        <span className={`management-badge ${
                                            category.is_active
                                                ? "success"
                                                : "neutral"
                                        }`}>
                                            {category.is_active
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </td>

                                    <td>
                                        <div className="management-actions">
                                            <button
                                                type="button"
                                                className="management-action"
                                                title="View Category"
                                                aria-label="View Category"
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    openCategory(category.id, "view")
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action"
                                                title="Edit Category"
                                                aria-label="Edit Category"
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    openCategory(category.id, "edit")
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action delete"
                                                title="Delete Category"
                                                aria-label="Delete Category"
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    handleDelete(category)
                                                }
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>

                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="management-pagination">
                    <span>
                        Showing {pagination?.from ?? 0} to{" "}
                        {pagination?.to ?? 0} of{" "}
                        {pagination?.total ?? 0} categories
                    </span>

                    <div className="pagination-buttons">
                        <button
                            type="button"
                            className="management-btn-secondary"
                            disabled={loading || Boolean(error) || page <= 1}
                            onClick={() =>
                                setPage(previous => previous - 1)
                            }
                        >
                            Previous
                        </button>

                        <span>{page}</span>

                        <button
                            type="button"
                            className="management-btn-secondary"
                            disabled={
                                loading ||
                                Boolean(error) ||
                                page >= (pagination?.last_page ?? 1)
                            }
                            onClick={() =>
                                setPage(previous => previous + 1)
                            }
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>

            {modal?.mode === "view" && (
                <CategoryDetails
                    category={modal.category}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" ||
                modal?.mode === "edit") && (
                <CategoryForm
                    category={modal.category}
                    parents={parents}
                    onClose={() => setModal(null)}
                    onSaved={handleSaved}
                />
            )}
        </div>
    );
}