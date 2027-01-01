// YLLA_GOVERNORATES_ONLY_V1
import {governorateLocations, governorateLocationId} from "../../utils/homeThemeRules.mjs";
import useDashboardLanguage from "../../hooks/useDashboardLanguage";
import { dashboardText } from "../../utils/dashboardText.mjs";
import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";

import {
    Building2, CircleCheck, ShieldCheck, Clock,
    Plus, Search, RotateCcw, Eye, Pencil, Trash2,
    ChevronLeft, ChevronRight, Save
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getBusinesses, getBusiness, createBusiness,
    updateBusiness, deleteBusiness, updateBusinessStatus
} from "../../services/ownerBusinessService";

import {
    businessStatuses, verificationStatuses,
    formatLabel, identityLocked,
    canEditBusiness, canDeleteBusiness, canChangeStatus,
    makeBusinessForm, makeBusinessPayload,
    badgeColor, formatDate
} from "../../utils/ownerBusinessRules";

const emptyFilters = {
    search: "",
    status: "",
    verification_status: "",
};

function getError(error) {
    const data = error.response?.data;

    return data?.errors
        ? Object.values(data.errors).flat().join(" ")
        : data?.message ?? "Something went wrong. Please try again.";
}

function showError(error, language) {
    return Swal.fire({
        icon: "error",
        title: dashboardText(language,"Error"),
        text: dashboardText(language,getError(error)),
        confirmButtonColor: "#197653"
    });
}

function showSuccess(message, language) {
    return Swal.fire({
        icon: "success",
        title: dashboardText(language,"Success"),
        text: dashboardText(language,message),
        confirmButtonColor: "#197653"
    });
}

function Badge({ value }) {
    const dashboardLocale = useDashboardLanguage();
    return (
        <span className={`management-badge ${badgeColor(value)}`}>
            {dashboardText(dashboardLocale, formatLabel(value))}
        </span>
    );
}

function SelectField({
    name, label, value, onChange, options,
    placeholder, required = false, disabled = false
}) {
    const dashboardLocale = useDashboardLanguage();
    return (
        <div className="col-md-6">
            <label className="form-label" htmlFor={`business-${name}`}>
                {label}{required ? " *" : ""}
            </label>

            <select
                id={`business-${name}`}
                name={name}
                className="form-select"
                value={value}
                onChange={onChange}
                required={required}
                disabled={disabled}
            >
                {placeholder && <option value="">{placeholder}</option>}

                {options.map(option => (
                    <option
                        key={typeof option === "string" ? option : option.id}
                        value={typeof option === "string" ? option : option.id}
                    >
                        {typeof option === "string"
                            ? dashboardText(dashboardLocale, formatLabel(option))
                            : option.label}
                    </option>
                ))}
            </select>


        </div>
    );
}

function TextField({
    name, label, value, onChange,
    required = false, maxLength,
    type = "text", rows, min, max,
    placeholder, rtl = false, disabled = false
}) {
    const props = {
        id: `business-${name}`,
        name,
        value,
        onChange,
        required,
        maxLength,
        placeholder,
        className: "form-control",
        dir: rtl ? "rtl" : undefined, disabled
    };

    return (
        <div className="col-md-6">
            <label className="form-label" htmlFor={props.id}>
                {label}{required ? " *" : ""}
            </label>

            {rows ? (
                <textarea {...props} rows={rows} />
            ) : (
                <input
                    {...props}
                    type={type}
                    min={min}
                    max={max}
                    step={type === "number" ? "0.0000001" : undefined}
                />
            )}
        </div>
    );
}

function BusinessForm({
    business, categories, locations, onClose, onSaved
}) {
    const dashboardLocale = useDashboardLanguage();
    const { ar } = useOwnerLanguage();
    const editing = Boolean(business);
    const locked = identityLocked(business);

    const [form, setForm] = useState(() => makeBusinessForm(business));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    function change(event) {
        const { name, value } = event.target;
        setForm(previous => ({ ...previous, [name]: value }));
    }

    function text(name, label, options = {}) {
        return (
            <TextField
                name={name}
                label={label}
                value={form[name]}
                onChange={change}
                {...options}
            />
        );
    }

    function select(name, label, options, extra = {}) {
        return (
            <SelectField
                name={name}
                label={label}
                value={form[name]}
                onChange={change}
                options={options}
                {...extra}
            />
        );
    }

    async function submit(event) {
        event.preventDefault();

        if (busy) return;

        setError("");
        if (!locked && (String(form.latitude ?? "").trim() === "") !== (String(form.longitude ?? "").trim() === "")) {
            setError(ar ? "أدخل خط العرض والطول معاً أو اتركهما فارغين." : dashboardText(dashboardLocale, "Enter both coordinates or leave both blank."));
            return;
        }
        setBusy(true);

        try {
            if (editing) {
                const confirmation = await Swal.fire({
                    target: document.querySelector(".modal.show") ?? document.body,
                    title: dashboardText(dashboardLocale, "Save changes?"),
                    text: dashboardText(dashboardLocale, "Are you sure you want to update this business?"),
                    icon: "question",
                    showCancelButton: true,
                    confirmButtonText: dashboardText(dashboardLocale, "Yes, Save Changes"),
                    cancelButtonText: dashboardText(dashboardLocale, "Cancel"),
                    confirmButtonColor: "#197653",
                    cancelButtonColor: "#6c757d",
                    reverseButtons: true,
                    returnFocus: false
                });

                if (!confirmation.isConfirmed) return;
            }

            const payload = makeBusinessPayload(form, business);

            const response = editing
                ? await updateBusiness(business.id, payload)
                : await createBusiness(payload);

            onSaved(editing);
            void showSuccess(response.message,dashboardLocale);
        } catch (requestError) {
            setError(getError(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={editing ? dashboardText(dashboardLocale, "Edit Business") : dashboardText(dashboardLocale, "Add Business")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            <div className="alert alert-info" role="status">
                                {locked ? (ar ? "الهوية والموقع موثقان. تعديلهما يتطلب مراجعة الإدارة." : dashboardText(dashboardLocale, "Verified identity and location require admin review to change.")) : (ar ? "تبدأ المنشأة الجديدة كمسودة قبل التحقق والنشر." : dashboardText(dashboardLocale, "New businesses start as drafts before verification and publication."))}
                            </div>
                            <h6 className="fw-bold mb-3">{dashboardText(dashboardLocale, "Basic Information")}</h6>

                            <div className="row g-3">
                                {text("name_en", dashboardText(dashboardLocale, "English Name"), {
                                    required: true, maxLength: 200, disabled: locked
                                })}

                                {text("name_ar", dashboardText(dashboardLocale, "Arabic Name"), {
                                    maxLength: 200, rtl: true, disabled: locked
                                })}







                                {select("category_id", dashboardText(dashboardLocale, "Category"),
                                    categories.map(item => ({
                                        id: item.id, label: ar ? item.name_ar || item.name_en : item.name_en
                                    })), {
                                        placeholder: dashboardText(dashboardLocale, "Select Category"), disabled: locked,
                                        required: true
                                    }
                                )}

                                {select("location_id", dashboardText(dashboardLocale, "Governorate"),
                                    governorateLocations(locations).map(item => ({
                                        id: item.id,
                                        label: ar ? item.name_ar || item.name_en : item.name_en
                                    })), {
                                        value: governorateLocationId(locations, form.location_id),
                                        placeholder: dashboardText(dashboardLocale, "Select Governorate"), disabled: locked,
                                        required: true
                                    }
                                )}



                                {text("description_en", dashboardText(dashboardLocale, "English Description"), {
                                    rows: 3, maxLength: 5000
                                })}

                                {text("description_ar", dashboardText(dashboardLocale, "Arabic Description"), {
                                    rows: 3, maxLength: 5000, rtl: true
                                })}
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">{dashboardText(dashboardLocale, "Contact Information")}</h6>

                            <div className="row g-3">
                                {text("phone", dashboardText(dashboardLocale, "Phone"), {
                                    type: "tel", maxLength: 20
                                })}

                                {text("email", dashboardText(dashboardLocale, "Email"), {
                                    type: "email", maxLength: 255
                                })}

                                {text("address_en", dashboardText(dashboardLocale, "English Address"), {
                                    rows: 2, maxLength: 1000, disabled: locked
                                })}

                                {text("address_ar", dashboardText(dashboardLocale, "Arabic Address"), {
                                    rows: 2, maxLength: 1000, disabled: locked, rtl: true
                                })}
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">{dashboardText(dashboardLocale, "Geographic Coordinates")}</h6>

                            <div className="row g-3">
                                {text("latitude", dashboardText(dashboardLocale, "Latitude"), {
                                    type: "number", min: -90, max: 90, disabled: locked
                                })}

                                {text("longitude", dashboardText(dashboardLocale, "Longitude"), {
                                    type: "number", min: -180, max: 180, disabled: locked
                                })}
                            </div>
                        </fieldset>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >{dashboardText(dashboardLocale, "Cancel")}</button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy}
                        >
                            <Save size={17} />
                            {busy ? "Saving..." : editing
                                ? dashboardText(dashboardLocale, "Save Changes") : dashboardText(dashboardLocale, "Save Business")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function BusinessDetails({ business, onClose }) {
    const dashboardLocale = useDashboardLanguage();
    const details = [
        [dashboardText(dashboardLocale, "ID"), business.id],
        [dashboardText(dashboardLocale, "English Name"), business.name_en],
        [dashboardText(dashboardLocale, "Arabic Name"), business.name_ar],
        [dashboardText(dashboardLocale, "Slug"), business.slug],
        [dashboardText(dashboardLocale, "Type"), dashboardText(dashboardLocale, formatLabel(business.type))],



        [dashboardText(dashboardLocale, "Category"), business.category?.name_en],
        [dashboardText(dashboardLocale, "Location"), business.location?.name_en],
        [dashboardText(dashboardLocale, "Status"), dashboardText(dashboardLocale, formatLabel(business.status))],
        [dashboardText(dashboardLocale, "Verification"), dashboardText(dashboardLocale, formatLabel(business.verification_status))],
        [dashboardText(dashboardLocale, "Services"), business.services_count],



        [dashboardText(dashboardLocale, "Phone"), business.phone],
        [dashboardText(dashboardLocale, "Email"), business.email],
        [dashboardText(dashboardLocale, "English Address"), business.address_en],
        [dashboardText(dashboardLocale, "Arabic Address"), business.address_ar],
        [dashboardText(dashboardLocale, "Latitude"), business.latitude],
        [dashboardText(dashboardLocale, "Longitude"), business.longitude],
        [dashboardText(dashboardLocale, "English Description"), business.description_en],
        [dashboardText(dashboardLocale, "Arabic Description"), business.description_ar],
        [dashboardText(dashboardLocale, "Created At"), formatDate(business.created_at)],
        [dashboardText(dashboardLocale, "Updated At"), formatDate(business.updated_at)]
    ];

    return (
        <ManagementModal title={dashboardText(dashboardLocale, "Business Details")} onClose={onClose} large>
            {close => (
                <>
                    <div className="modal-body">
                        {details.map(([label, value]) => (
                            <div className="management-detail-row" key={label}>
                                <strong>{label}</strong>
                                <span style={{
                                    overflowWrap: "anywhere",
                                    whiteSpace: "pre-wrap"
                                }}>
                                    {value == null || value === "" ? "—" : value}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                        >{dashboardText(dashboardLocale, "Close")}</button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function OwnerBusinesses() {
    const dashboardLocale = useDashboardLanguage();
    const { ar } = useOwnerLanguage();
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
                const data = await getBusinesses({
                    ...filters,
                    search: filters.search.trim(),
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
        setPage(1);
        setFilters(previous => ({ ...previous, [name]: value }));
    }

    function reset() {
        setLoading(true);
        setError("");
        setPage(1);
        setFilters({ ...emptyFilters });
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

    function saved(editing) {
        setModal(null);

        if (!editing) setPage(1);

        refresh();
    }

    async function openBusiness(id, mode) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const business = await getBusiness(id);
            setModal({ mode, business });
        } catch (requestError) {
            await showError(requestError,dashboardLocale);
        } finally {
            setActionBusy(false);
        }
    }

    async function removeBusiness(business) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: dashboardText(dashboardLocale, "Delete Business?"),
                text: dashboardText(dashboardLocale, "Are you sure you want to delete this business?"),
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: dashboardText(dashboardLocale, "Yes, Delete"),
                cancelButtonText: dashboardText(dashboardLocale, "Cancel"),
                confirmButtonColor: "#dc3545",
                cancelButtonColor: "#6c757d",
                reverseButtons: true,
                focusCancel: true
            });

            if (!confirmation.isConfirmed) return;

            const response = await deleteBusiness(business.id);

            refresh();

            await showSuccess(response.message,dashboardLocale);
        } catch (requestError) {
            await showError(requestError,dashboardLocale);
        } finally {
            setActionBusy(false);
        }
    }

    async function changeStatus(business) {
        if (actionBusy || !canChangeStatus(business)) return;

        const nextStatus = business.status === "active"
            ? "hidden"
            : "active";

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: nextStatus === "active"
                    ? dashboardText(dashboardLocale, "Activate Business?")
                    : dashboardText(dashboardLocale, "Hide Business?"),
                text: dashboardText(dashboardLocale, "Confirm the business status change."),
                icon: "question",
                showCancelButton: true,
                confirmButtonText: dashboardText(dashboardLocale, "Confirm"),
                confirmButtonColor: "#197653",
                cancelButtonColor: "#6c757d",
                reverseButtons: true,
            });

            if (!confirmation.isConfirmed) return;

            const response = await updateBusinessStatus(
                business.id,
                nextStatus
            );

            refresh();
            await showSuccess(response.message,dashboardLocale);
        } catch (error) {
            await showError(error,dashboardLocale);
        } finally {
            setActionBusy(false);
        }
    }

    const statistics = result?.statistics ?? {};
    const pagination = result?.data;
    const businesses = pagination?.data ?? [];

    const categories = result?.categories ?? [];
    const locations = result?.locations ?? [];

    const cards = [
        [dashboardText(dashboardLocale, "Total Businesses"), "total", Building2, "green", dashboardText(dashboardLocale, "Registered businesses")],
        [dashboardText(dashboardLocale, "Active Businesses"), "active", CircleCheck, "gold", dashboardText(dashboardLocale, "Active business listings")],
        [dashboardText(dashboardLocale, "Verified Businesses"), "verified", ShieldCheck, "green", dashboardText(dashboardLocale, "Approved verifications")],
        [dashboardText(dashboardLocale, "Pending Verification"), "pending", Clock, "gold", dashboardText(dashboardLocale, "Awaiting verification")]
    ];

    const filterOptions = [
        ["status", dashboardText(dashboardLocale, "All Statuses"), businessStatuses],
        ["verification_status", dashboardText(dashboardLocale, "All Verification Statuses"), verificationStatuses],
    ];

    return (
        <div id="businessesManagement" className="management-page">
            <header className="management-header">
                <div>
                    <h1>{ar ? "منشآتي" : dashboardText(dashboardLocale, "My Businesses")}</h1>
                    <p>{ar ? "إدارة منشآتك ومعلوماتها وحالة التحقق." : dashboardText(dashboardLocale, "Manage your businesses, their information and verification status.")}</p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={loading || actionBusy || !result}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {ar ? "إضافة منشأة" : dashboardText(dashboardLocale, "Add Business")}
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            <section className="management-card">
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
                            placeholder={ar ? "ابحث عن منشأة..." : dashboardText(dashboardLocale, "Search businesses...")}
                            aria-label={ar ? "البحث عن المنشآت" : dashboardText(dashboardLocale, "Search businesses")}
                            maxLength={200}
                            value={filters.search}
                            onChange={event => changeFilter("search", event.target.value)}
                        />
                    </div>

                    {filterOptions.map(([name, placeholder, options]) => (
                        <select
                            key={name}
                            className="form-select"
                            aria-label={placeholder}
                            value={filters[name]}
                            onChange={event => changeFilter(name, event.target.value)}
                        >
                            <option value="">{placeholder}</option>

                            {options.map(option => (
                                <option
                                    key={typeof option === "string" ? option : option.id}
                                    value={typeof option === "string" ? option : option.id}
                                >
                                    {typeof option === "string"
                                        ? dashboardText(dashboardLocale, formatLabel(option)) : (ar ? option.name_ar || option.name_en : option.name_en)}
                                </option>
                            ))}
                        </select>
                    ))}

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={reset}
                    >
                        <RotateCcw size={16} />{dashboardText(dashboardLocale, "Reset")}</button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                        <button
                            type="button"
                            className="management-secondary-btn ms-3"
                            onClick={refresh}
                        >{dashboardText(dashboardLocale, "Retry")}</button>
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 3, 6, 7]} className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    dashboardText(dashboardLocale, "ID"), dashboardText(dashboardLocale, "Business"), dashboardText(dashboardLocale, "Category"),
                                    dashboardText(dashboardLocale, "Location"), dashboardText(dashboardLocale, "Type"), dashboardText(dashboardLocale, "Services"),
                                    dashboardText(dashboardLocale, "Verification"), dashboardText(dashboardLocale, "Status"), dashboardText(dashboardLocale, "Actions")
                                ].map(label => (
                                    <th key={label} scope="col">{label}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !businesses.length ? (
                                <tr>
                                    <td colSpan={9} className="text-center py-4 text-muted">
                                        {loading ? dashboardText(dashboardLocale, "Loading businesses...")
                                            : error ? dashboardText(dashboardLocale, "Unable to load businesses.")
                                            : ar ? "لا توجد منشآت مطابقة." : dashboardText(dashboardLocale, "No businesses found.")}
                                    </td>
                                </tr>
                            ) : businesses.map(business => (
                                <tr key={business.id}>
                                    <td>{business.id}</td>

                                    <td>
                                        <div className="management-user">
                                            <div className="management-avatar">
                                                <Building2 size={18} />
                                            </div>
                                            <div>
                                                <strong>{ar ? business.name_ar || business.name_en : business.name_en}</strong>
                                                <small>{business.slug}</small>
                                            </div>
                                        </div>
                                    </td>


                                    <td>{(ar ? business.category?.name_ar || business.category?.name_en : business.category?.name_en) ?? "—"}</td>
                                    <td>{(ar ? business.location?.name_ar || business.location?.name_en : business.location?.name_en) ?? "—"}</td>
                                    <td>{dashboardText(dashboardLocale, formatLabel(business.type))}</td>
                                    <td>{business.services_count ?? 0}</td>
                                    <td><Badge value={business.verification_status} /></td>
                                    <td><Badge value={business.status} /></td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={dashboardText(dashboardLocale, "View Business")}
                                                aria-label={dashboardText(dashboardLocale, "View Business")}
                                                disabled={actionBusy}
                                                onClick={() => openBusiness(business.id, "view")}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={dashboardText(dashboardLocale, "Edit Business")}
                                                aria-label={dashboardText(dashboardLocale, "Edit Business")}
                                                disabled={actionBusy || !canEditBusiness(business)}
                                                onClick={() => openBusiness(business.id, "edit")}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn danger"
                                                title={dashboardText(dashboardLocale, "Delete Business")}
                                                aria-label={dashboardText(dashboardLocale, "Delete Business")}
                                                disabled={actionBusy || !canDeleteBusiness(business)}
                                                onClick={() => removeBusiness(business)}
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={business.status === "active"
                                                    ? dashboardText(dashboardLocale, "Hide Business")
                                                    : dashboardText(dashboardLocale, "Activate Business")}
                                                aria-label={business.status === "active"
                                                    ? dashboardText(dashboardLocale, "Hide Business")
                                                    : dashboardText(dashboardLocale, "Activate Business")}
                                                disabled={actionBusy || !canChangeStatus(business)}
                                                onClick={() => changeStatus(business)}
                                            >
                                                <CircleCheck size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                <div className="management-pagination">
                    <span>{dashboardText(dashboardLocale, "Showing")}{pagination?.from ?? 0}–{pagination?.to ?? 0}
                        {" "}{dashboardText(dashboardLocale, "of")}{pagination?.total ?? 0}{dashboardText(dashboardLocale, "businesses")}</span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label={dashboardText(dashboardLocale, "Previous page")}
                            disabled={loading || Boolean(error) || page <= 1}
                            onClick={() => changePage(page - 1)}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">{page}</span>

                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label={dashboardText(dashboardLocale, "Next page")}
                            disabled={loading || Boolean(error)
                                || page >= (pagination?.last_page ?? 1)}
                            onClick={() => changePage(page + 1)}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {modal?.mode === "view" && (
                <BusinessDetails
                    business={modal.business}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <BusinessForm
                    business={modal.business}

                    categories={categories}
                    locations={locations}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}