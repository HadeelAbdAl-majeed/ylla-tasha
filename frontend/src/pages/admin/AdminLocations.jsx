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
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSizes, catalogPageSize, catalogDeleteReason, catalogText, catalogName, validCatalogCoordinates } from "../../utils/adminCatalogRules.mjs";
import "../../styles/legacy/admin/admin-catalog.css";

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
    onSaved,
    language = "en"
}) {
    const t = text => catalogText(language, text);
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
        if (!validCatalogCoordinates(form.latitude, form.longitude)) {
            setError(t("Provide both valid coordinates or clear both."));
            return;
        }

        setBusy(true);
        setError("");

        try {
            if (editing) {
                const confirmation = await Swal.fire({
                    title: t("Save Changes?"),
                    text: `Are you sure you want to update ${form.name_en}?`,
                    icon: "warning",
                    showCancelButton: true,
                    confirmButtonText: t("Yes, Update"),
                    cancelButtonText: t("Cancel"),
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
                editing ? t("Location Updated") : t("Location Created"),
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
            title={editing ? t("Edit Location") : t("Add Location")}
            onClose={onClose}
            language={language}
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
                                        {t("English Name")}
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
                                        {t("Arabic Name")}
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
                                        {t("Location Type")}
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
                                                {t(formatLabel(type))}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-6">
                                    <label
                                        className="form-label"
                                        htmlFor="location-parent"
                                    >
                                        {t("Parent Location")}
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
                                                ? t("None - Country")
                                                : t("Select Parent Location")}
                                        </option>

                                        {eligibleParents.map(parent => (
                                            <option
                                                key={parent.id}
                                                value={parent.id}
                                            >
                                                {catalogName(parent, language)} ({t(formatLabel(parent.type))})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {[
                                    {
                                        name: "latitude",
                                        label: t("Latitude"),
                                        min: -90,
                                        max: 90
                                    },
                                    {
                                        name: "longitude",
                                        label: t("Longitude"),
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
                                            {t(field.label)}
                                        </label>

                                        <input
                                            id={`location-${field.name}`}
                                            type="number"
                                            name={field.name}
                                            className="form-control"
                                            min={field.min}
                                            max={field.max}
                                            step="0.0000001"
                                            placeholder={t("Optional")}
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
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-btn-primary"
                            disabled={busy}
                        >
                            {busy
                                ? t("Saving...")
                                : editing
                                    ? t("Save Changes")
                                    : t("Save Location")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function LocationDetails({ location, onClose, language = "en" }) {
    const t = text => catalogText(language, text);
    const details = {
        ID: location.id,
        "English Name": location.name_en,
        "Arabic Name": location.name_ar,
        Type: t(formatLabel(location.type)),
        "Parent Location": catalogName(location.parent, language) ?? t("None"),
        "Child Locations": location.children_count,
        Latitude: location.latitude,
        Longitude: location.longitude
    };

    return (
        <ManagementModal
            title={t("Location Details")}
            onClose={onClose}
            language={language}
        >
            {close => (
                <>
                    <div className="modal-body">
                        {Object.entries(details).map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <span>{t(label)}</span>
                                <strong>{value ?? t("Not Set")}</strong>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-btn-secondary"
                            onClick={close}
                        >
                            {t("Close")}
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function AdminLocations() {
    const { language, toggleLanguage } = useAdminCatalogLanguage();
    const t = text => catalogText(language, text);
    const [perPage, setPerPage] = useState(10);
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
                    page, per_page: perPage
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
    }, [filters, page, version, perPage]);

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
        setPerPage(10);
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
        if (actionBusy || catalogDeleteReason(location, "location")) return;

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: t("Delete Location?"),
                text: `Are you sure you want to delete ${location.name_en}?`,
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: t("Yes, Delete"),
                cancelButtonText: t("Cancel"),
                confirmButtonColor: "#B33A3A",
                cancelButtonColor: "#718078",
                reverseButtons: true,
                focusCancel: true
            });

            if (!confirmation.isConfirmed) return;

            const response = await deleteLocation(location.id);

            refresh();

            await showSuccess(
                t("Location Deleted"),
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
            label: t("Total Locations"),
            value: statistics.total,
            icon: MapPin,
            color: "green",
            description: t("Registered destinations")
        },
        {
            label: t("Governorates"),
            value: statistics.governorates,
            icon: Map,
            color: "gold",
            description: t("Jordanian governorates")
        },
        {
            label: t("Cities"),
            value: statistics.cities,
            icon: Building2,
            color: "green",
            description: t("Registered cities")
        },
        {
            label: t("Districts & Areas"),
            value: statistics.areas,
            icon: Mountain,
            color: "gold",
            description: t("Local destinations")
        }
    ];

    return (
        <div
            id="locationsManagement"
            className="management-page yt-admin-catalog"
            lang={language}
            dir={language === "ar" ? "rtl" : "ltr"}
        >
            <header className="management-header">
                <div>
                    <h1>{t("Locations Management")}</h1>
                    <p>{t("Manage destinations and geographical locations.")}</p>
                </div>

                <div className="yt-admin-catalog-actions">
                <button type="button" className="management-btn-secondary" onClick={toggleLanguage} disabled={actionBusy}>{language === "ar" ? "English" : "العربية"}</button>
                <button
                    type="button"
                    className="management-btn-primary"
                    disabled={loading || actionBusy || !result}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {t("Add Location")}
                </button>
                </div>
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
                        <h2>{t("All Locations")}</h2>
                        <p>{t("Organize destinations across Jordan.")}</p>
                    </div>
                </div>

                <div className="management-filters">
                    <div className="management-search">
                        <Search
                            size={17}
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                insetInlineStart: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#718078",
                                pointerEvents: "none"
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder={t("Search locations...")}
                            aria-label={t("Search locations")}
                            maxLength={150}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label={t("Location type")}
                        value={filters.type}
                        onChange={event =>
                            changeFilter("type", event.target.value)
                        }
                    >
                        <option value="">{t("All Types")}</option>

                        {locationTypes.map(type => (
                            <option key={type} value={type}>
                                {t(formatLabel(type))}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-btn-secondary"
                        onClick={resetFilters}
                    >
                        <RotateCcw size={16} />
                        {t("Reset")}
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
                            {t("Retry")}
                        </button>
                    </div>
                )}

                <div className="yt-admin-catalog-page-size">
                    <label htmlFor="location-page-size">{t("Records per page")}</label>
                    <select id="location-page-size" className="form-select" value={perPage} onChange={event => { setLoading(true); setError(""); setPage(1); setPerPage(catalogPageSize(event.target.value)); }}>
                        {catalogPageSizes.map(size => <option key={size} value={size}>{size}</option>)}
                    </select>
                </div>
                <div className="table-responsive">
                    <table className="table management-table align-middle">
                        <thead>
                            <tr>
                                {[
                                    t("ID"),
                                    t("Location"),
                                    t("Arabic Name"),
                                    t("Type"),
                                    t("Parent Location"),
                                    t("Coordinates"),
                                    t("Actions")
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {t(label)}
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
                                            ? t("Loading locations...")
                                            : error
                                                ? t("Unable to load locations.")
                                                : t("No locations found.")}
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
                                            {t(formatLabel(location.type))}
                                        </span>
                                    </td>

                                    <td>
                                        {catalogName(location.parent, language) ?? t("None")}
                                    </td>

                                    <td>
                                        {t(formatCoordinates(location))}
                                    </td>

                                    <td>
                                        <div className="management-actions">
                                            <button
                                                type="button"
                                                className="management-action"
                                                title={t("View Location")}
                                                aria-label={t("View Location")}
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
                                                title={t("Edit Location")}
                                                aria-label={t("Edit Location")}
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
                                                title={t("Delete Location")}
                                                aria-label={t("Delete Location")}
                                                disabled={actionBusy || Boolean(catalogDeleteReason(location, "location"))}
                                                onClick={() =>
                                                    handleDelete(location)
                                                }
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                            {catalogDeleteReason(location, "location") && <small className="yt-admin-catalog-note">{t(catalogDeleteReason(location, "location") === "linked" ? t("Linked records exist") : t("Deletion unavailable"))}</small>}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <ManagementPagination pagination={pagination} loading={loading || Boolean(error)} onChange={changePage} language={language} entity="locations" />
            </section>

            {modal?.mode === "view" && (
                <LocationDetails
                    location={modal.location}
                    language={language}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" ||
                modal?.mode === "edit") && (
                <LocationForm
                    location={modal.location}
                    language={language}
                    parents={parents}
                    onClose={() => setModal(null)}
                    onSaved={handleSaved}
                />
            )}
        </div>
    );
}
