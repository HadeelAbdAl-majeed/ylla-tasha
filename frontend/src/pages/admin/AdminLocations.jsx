import { useEffect, useState } from "react";

import {
    MapPin,
    Map,
    Building2,
    Mountain,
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
    getLocations,
    getLocation,
    createLocation,
    updateLocation,
    deleteLocation
} from "../../services/adminLocationService";

import {
    locationTypes,
    locationColors,
    formatLabel,
    getEligibleParents,
    formatCoordinates
} from "../../utils/locationRules";

const emptyFilters = {
    search: "",
    type: ""
};

const emptyForm = {
    name_en: "",
    name_ar: "",
    type: "city",
    parent_id: "",
    latitude: "",
    longitude: ""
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

function showSuccess(title, message) {
    return Swal.fire({
        icon: "success",
        title,
        text: message,
        confirmButtonColor: "#197653",
        timer: 2000,
        showConfirmButton: false
    });
}

function LocationForm({
    location,
    parents,
    onClose,
    onSaved
}) {
    const editing = Boolean(location);

    const [form, setForm] = useState(() => ({
        ...emptyForm,
        ...(location ? {
            name_en: location.name_en ?? "",
            name_ar: location.name_ar ?? "",
            type: location.type,
            parent_id: String(location.parent_id ?? ""),
            latitude: String(location.latitude ?? ""),
            longitude: String(location.longitude ?? "")
        } : {})
    }));

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const eligibleParents = getEligibleParents(
        parents,
        form.type,
        location?.id
    );

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,
            ...(name === "type" ? {
                parent_id: ""
            } : {})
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
                    text: `Are you sure you want to update ${form.name_en}?`,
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
                name_en: form.name_en.trim(),
                name_ar: form.name_ar.trim() || null,
                type: form.type,
                parent_id: form.type === "country"
                    ? null
                    : Number(form.parent_id),
                latitude: form.latitude === ""
                    ? null
                    : Number(form.latitude),
                longitude: form.longitude === ""
                    ? null
                    : Number(form.longitude)
            };

            const response = editing
                ? await updateLocation(location.id, payload)
                : await createLocation(payload);

            onSaved(editing);

            void showSuccess(
                editing ? "Location Updated" : "Location Created",
                response.message
            );
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={editing ? "Edit Location" : "Add Location"}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            <div className="row g-3">

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="location-name-en"
                                    >
                                        English Name
                                    </label>

                                    <input
                                        id="location-name-en"
                                        name="name_en"
                                        className="form-control"
                                        maxLength={150}
                                        value={form.name_en}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="location-name-ar"
                                    >
                                        Arabic Name
                                    </label>

                                    <input
                                        id="location-name-ar"
                                        name="name_ar"
                                        className="form-control"
                                        maxLength={150}
                                        dir="rtl"
                                        value={form.name_ar}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="location-form-type"
                                    >
                                        Location Type
                                    </label>

                                    <select
                                        id="location-form-type"
                                        name="type"
                                        className="form-select"
                                        value={form.type}
                                        onChange={handleChange}
                                        required
                                    >
                                        {locationTypes.map(type => (
                                            <option key={type} value={type}>
                                                {formatLabel(type)}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="location-parent"
                                    >
                                        Parent Location
                                    </label>

                                    <select
                                        id="location-parent"
                                        name="parent_id"
                                        className="form-select"
                                        value={form.parent_id}
                                        onChange={handleChange}
                                        disabled={form.type === "country"}
                                        required={form.type !== "country"}
                                    >
                                        <option value="">
                                            {form.type === "country"
                                                ? "None - Country"
                                                : "Select Parent Location"}
                                        </option>

                                        {eligibleParents.map(parent => (
                                            <option
                                                key={parent.id}
                                                value={parent.id}
                                            >
                                                {parent.name_en} ({formatLabel(parent.type)})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {[
                                    {
                                        name: "latitude",
                                        label: "Latitude",
                                        min: -90,
                                        max: 90
                                    },
                                    {
                                        name: "longitude",
                                        label: "Longitude",
                                        min: -180,
                                        max: 180
                                    }
                                ].map(field => (
                                    <div
                                        className="col-md-6"
                                        key={field.name}
                                    >
                                        <label
                                            className="form-label"
                                            htmlFor={`location-${field.name}`}
                                        >
                                            {field.label}
                                        </label>

                                        <input
                                            id={`location-${field.name}`}
                                            type="number"
                                            name={field.name}
                                            className="form-control"
                                            min={field.min}
                                            max={field.max}
                                            step="0.0000001"
                                            placeholder="Optional"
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
                            disabled={busy}
                            onClick={close}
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
                                    : "Save Location"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function LocationDetails({ location, onClose }) {
    const details = {
        ID: location.id,
        "English Name": location.name_en,
        "Arabic Name": location.name_ar,
        Type: formatLabel(location.type),
        "Parent Location": location.parent?.name_en ?? "None",
        "Child Locations": location.children_count,
        Latitude: location.latitude,
        Longitude: location.longitude
    };

    return (
        <ManagementModal
            title="Location Details"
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
                                <strong>{value ?? "Not Set"}</strong>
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

export default function AdminLocations() {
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
            try {
                const data = await getLocations({
                    ...filters,
                    page
                }, controller.signal);

                if (controller.signal.aborted) return;

                if (page > data.data.last_page) {
                    setPage(Math.max(1, data.data.last_page));
                    return;
                }

                setResult(data);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getError(requestError));
                setLoading(false);
            }
        }

        const timer = setTimeout(load, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version]);

    function changeFilter(name, value) {
        setLoading(true);
        setError("");

        setFilters(previous => ({
            ...previous,
            [name]: value
        }));

        setPage(1);
    }

    function resetFilters() {
        setLoading(true);
        setError("");
        setFilters({ ...emptyFilters });
        setPage(1);
    }

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function changePage(nextPage) {
        setLoading(true);
        setError("");
        setPage(nextPage);
    }

    function handleSaved(editing) {
        setModal(null);

        if (!editing) {
            setPage(1);
        }

        refresh();
    }

    async function openLocation(id, mode) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const location = await getLocation(id);

            setModal({ mode, location });
        } catch (requestError) {
            await showError(requestError);
        } finally {
            setActionBusy(false);
        }
    }

    async function handleDelete(location) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: "Delete Location?",
                text: `Are you sure you want to delete ${location.name_en}?`,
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

            const response = await deleteLocation(location.id);

            refresh();

            await showSuccess(
                "Location Deleted",
                response.message
            );
        } catch (requestError) {
            await showError(requestError);
        } finally {
            setActionBusy(false);
        }
    }

    const statistics = result?.statistics ?? {};
    const pagination = result?.data;
    const locations = pagination?.data ?? [];
    const parents = result?.parents ?? [];

    const cards = [
        {
            label: "Total Locations",
            value: statistics.total,
            icon: MapPin,
            color: "green",
            description: "Registered destinations"
        },
        {
            label: "Governorates",
            value: statistics.governorates,
            icon: Map,
            color: "gold",
            description: "Jordanian governorates"
        },
        {
            label: "Cities",
            value: statistics.cities,
            icon: Building2,
            color: "green",
            description: "Registered cities"
        },
        {
            label: "Districts & Areas",
            value: statistics.areas,
            icon: Mountain,
            color: "gold",
            description: "Local destinations"
        }
    ];

    return (
        <div
            id="locationsManagement"
            className="management-page"
        >
            <header className="management-header">
                <div>
                    <h1>Locations Management</h1>
                    <p>Manage destinations and geographical locations.</p>
                </div>

                <button
                    type="button"
                    className="management-btn-primary"
                    disabled={loading || actionBusy || !result}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    Add Location
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(card => (
                    <DashboardStatCard
                        key={card.label}
                        {...card}
                    />
                ))}
            </div>

            <section className="management-card">

                <div className="management-card-header">
                    <div>
                        <h2>All Locations</h2>
                        <p>Organize destinations across Jordan.</p>
                    </div>
                </div>

                <div className="management-filters">
                    <div className="management-search">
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
                            placeholder="Search locations..."
                            aria-label="Search locations"
                            maxLength={150}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label="Location type"
                        value={filters.type}
                        onChange={event =>
                            changeFilter("type", event.target.value)
                        }
                    >
                        <option value="">All Types</option>

                        {locationTypes.map(type => (
                            <option key={type} value={type}>
                                {formatLabel(type)}
                            </option>
                        ))}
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
                                    "Location",
                                    "Arabic Name",
                                    "Type",
                                    "Parent Location",
                                    "Coordinates",
                                    "Actions"
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !locations.length ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="text-center text-muted py-5"
                                    >
                                        {loading
                                            ? "Loading locations..."
                                            : error
                                                ? "Unable to load locations."
                                                : "No locations found."}
                                    </td>
                                </tr>
                            ) : locations.map(location => (
                                <tr key={location.id}>
                                    <td>#{location.id}</td>

                                    <td>
                                        <div className="management-user">
                                            <span className="management-avatar">
                                                <MapPin size={18} />
                                            </span>

                                            <strong>{location.name_en}</strong>
                                        </div>
                                    </td>

                                    <td dir="auto">
                                        {location.name_ar ?? "-"}
                                    </td>

                                    <td>
                                        <span className={`management-badge ${
                                            locationColors[location.type]
                                                ?? "neutral"
                                        }`}>
                                            {formatLabel(location.type)}
                                        </span>
                                    </td>

                                    <td>
                                        {location.parent?.name_en ?? "None"}
                                    </td>

                                    <td>
                                        {formatCoordinates(location)}
                                    </td>

                                    <td>
                                        <div className="management-actions">
                                            <button
                                                type="button"
                                                className="management-action"
                                                title="View Location"
                                                aria-label="View Location"
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    openLocation(location.id, "view")
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action"
                                                title="Edit Location"
                                                aria-label="Edit Location"
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    openLocation(location.id, "edit")
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action delete"
                                                title="Delete Location"
                                                aria-label="Delete Location"
                                                disabled={actionBusy}
                                                onClick={() =>
                                                    handleDelete(location)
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
                        {pagination?.total ?? 0} locations
                    </span>

                    <div className="pagination-buttons">
                        <button
                            type="button"
                            className="management-btn-secondary"
                            disabled={loading || Boolean(error) || page <= 1}
                            onClick={() => changePage(page - 1)}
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
                            onClick={() => changePage(page + 1)}
                        >
                            Next
                        </button>
                    </div>
                </div>
            </section>

            {modal?.mode === "view" && (
                <LocationDetails
                    location={modal.location}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" ||
                modal?.mode === "edit") && (
                <LocationForm
                    location={modal.location}
                    parents={parents}
                    onClose={() => setModal(null)}
                    onSaved={handleSaved}
                />
            )}
        </div>
    );
}