import { useEffect, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";

import {
    BriefcaseBusiness, CircleCheck, CalendarCheck,
    CircleX, Plus, Search, RotateCcw, Layers,
    Eye, Pencil, Trash2, ChevronLeft, ChevronRight
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getServices, getService, createService,
    updateService, deleteService
} from "../../services/ownerServiceService";

import { getApiError } from "../../utils/management";

import {
    serviceTypes, pricingUnits, paymentTypes,
    serviceStatuses, environments, emptyFilters,
    formatLabel, formatMoney, formatDate,
    changeServiceField,
    availableCategories,
    makeFilterParams,
    validateFilters
} from "../../utils/serviceRules";

import {
    makeServiceForm,
    canManageCatalog,
    validateOwnerService,
} from "../../utils/ownerServiceRules";

const bookingOptions = [
    { id: "1", label: "Bookable" },
    { id: "0", label: "Not Bookable" }
];

function notify(icon, text) {
    return Swal.fire({
        icon,
        title: icon === "success" ? "Success" : "Error",
        text,
        confirmButtonColor: "#197653"
    });
}

function Badge({ label, active }) {
    return (
        <span className={`management-badge ${active ? "success" : "neutral"}`}>
            {label}
        </span>
    );
}

function SelectOptions({ options }) {
    return options.map(option => {
        const value = typeof option === "string"
            ? option : option.id;

        const label = typeof option === "string"
            ? formatLabel(option)
            : option.label ?? option.name_en;

        return (
            <option key={value} value={value}>
                {label}
            </option>
        );
    });
}

function ServiceField({
    name, label, value, onChange,
    options, placeholder, required = false,
    disabled = false, readOnly = false,
    type = "text", rows, maxLength,
    min, max, step, rtl = false
}) {
    const id = `service-${name}`;

    const props = {
        id,
        name,
        value,
        onChange,
        required,
        disabled
    };

    return (
        <div className="col-md-6">
            <label className="form-label" htmlFor={id}>
                {label}{required ? " *" : ""}
            </label>

            {options ? (
                <select {...props} className="form-select">
                    {placeholder && (
                        <option value="">{placeholder}</option>
                    )}
                    <SelectOptions options={options} />
                </select>
            ) : rows ? (
                <textarea
                    {...props}
                    className="form-control"
                    rows={rows}
                    maxLength={maxLength}
                    dir={rtl ? "rtl" : undefined}
                />
            ) : (
                <input
                    {...props}
                    className="form-control"
                    type={type}
                    maxLength={maxLength}
                    min={min}
                    max={max}
                    step={step}
                    readOnly={readOnly}
                    dir={rtl ? "rtl" : undefined}
                />
            )}
        </div>
    );
}

function ServiceForm({
    service, ownershipLocked,
    businesses, categories, onClose, onSaved
}) {
    const { ar } = useOwnerLanguage();
    const editing = Boolean(service);

    const [form, setForm] = useState(
        () => makeServiceForm(service)
    );

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const businessOptions = businesses
        .filter(item =>
            canManageCatalog(item)
            || Number(item.id) === Number(service?.business_id)
        )
        .map(item => ({
        id: item.id,
        label: `${item.name_en} (${formatLabel(item.status)})`
    }));

    if (
        service?.business_id &&
        !businessOptions.some(
            item => Number(item.id) === Number(service.business_id)
        )
    ) {
        businessOptions.push({
            id: service.business_id,
            label: service.business?.name_en ??
                `Business #${service.business_id}`
        });
    }

    const categoryOptions = availableCategories(
        categories, null
    );

    function change(event) {
        const { name, value } = event.target;

        setForm(previous =>
            changeServiceField(previous, name, value)
        );
    }

    function field(name, label, extra = {}) {
        return (
            <ServiceField
                name={name}
                label={label}
                value={form[name]}
                onChange={change}
                {...extra}
            />
        );
    }

    async function submit(event) {
        event.preventDefault();

        if (busy) return;

        setError("");

        const selectedBusiness = businesses.find(
            item => String(item.id) === String(form.business_id)
        );

        const validationError = validateOwnerService(
            form,
            selectedBusiness
        );

        if (validationError) {
            setError(validationError);
            return;
        }

        setBusy(true);

        try {
            if (editing) {
                const confirmation = await Swal.fire({
                    target: document.querySelector(".modal.show") ??
                        document.body,
                    title: "Save changes?",
                    text: "Are you sure you want to update this service?",
                    icon: "question",
                    showCancelButton: true,
                    confirmButtonText: "Yes, Save Changes",
                    cancelButtonText: "Cancel",
                    confirmButtonColor: "#197653",
                    reverseButtons: true,
                    returnFocus: false
                });

                if (!confirmation.isConfirmed) return;
            }

            const response = editing
                ? await updateService(
                    service.business_id,
                    service.id,
                    form
                )
                : await createService(form);

            onSaved(editing);
            void notify("success", response.message);
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={editing ? (ar ? "تعديل الخدمة" : "Edit Service") : (ar ? "إضافة خدمة" : "Add Service")}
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
                            <div className="alert alert-info" role="status">{ar ? "حدد وحدة التسعير وشروط الحجز بعناية. السعر بالدينار الأردني لكل وحدة مختارة." : "Choose the pricing unit and booking requirements carefully. Prices are in JOD per selected unit."}</div>
                            <h6 className="fw-bold mb-3">
                                {ar ? "المعلومات الأساسية" : "Basic Information"}
                            </h6>

                            <div className="row g-3">
                                {field("name_en", "English Name", {
                                    required: true, maxLength: 200
                                })}

                                {field("name_ar", "Arabic Name", {
                                    maxLength: 200, rtl: true
                                })}

                                {field("business_id", "Business", {
                                    options: businessOptions,
                                    placeholder: "Select Business",
                                    required: true,
                                    disabled: editing || ownershipLocked
                                })}

                                {field("category_id", "Category", {
                                    options: categoryOptions,
                                    placeholder: "No Category"
                                })}

                                {field("type", "Service Type", {
                                    options: serviceTypes,
                                    required: true
                                })}

                                {field("status", "Status", {
                                    options: serviceStatuses,
                                    required: true
                                })}

                                {field("description_en", "English Description", {
                                    rows: 3, maxLength: 5000
                                })}

                                {field("description_ar", "Arabic Description", {
                                    rows: 3, maxLength: 5000, rtl: true
                                })}
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                Pricing &amp; Payment
                            </h6>

                            <div className="row g-3">
                                {field("price", "Price (JOD)", {
                                    type: "number",
                                    required: true,
                                    min: form.payment_type === "free_reservation"
                                        ? 0 : 0.001,
                                    max: 999999999.999,
                                    step: 0.001,
                                    readOnly: form.payment_type === "free_reservation"
                                })}

                                {field("pricing_unit", "Pricing Unit", {
                                    options: pricingUnits,
                                    required: true
                                })}

                                {field("payment_type", "Payment Type", {
                                    options: paymentTypes,
                                    required: true
                                })}

                                {form.payment_type === "deposit" &&
                                    field("deposit_amount", "Deposit Amount (JOD)", {
                                        type: "number",
                                        required: true,
                                        min: 0.001,
                                        max: 999999999.999,
                                        step: 0.001
                                    })
                                }
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                Booking Settings
                            </h6>

                            <div className="row g-3">
                                {field("duration_minutes", "Duration (Minutes)", {
                                    type: "number",
                                    min: 1, max: 4294967295, step: 1
                                })}

                                {field("capacity", "Capacity", {
                                    type: "number",
                                    min: 1, max: 4294967295, step: 1
                                })}

                                {field("minimum_notice_minutes", "Minimum Notice (Minutes)", {
                                    type: "number",
                                    min: 0, max: 4294967295,
                                    step: 1, required: true
                                })}

                                {field("environment", "Environment", {
                                    options: environments,
                                    required: true
                                })}

                                {field("is_bookable", "Booking Availability", {
                                    options: bookingOptions,
                                    required: true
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
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy}
                        >
                            {busy ? "Saving..." : editing
                                ? "Save Changes" : "Save Service"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function ServiceDetails({ service, onClose }) {
    const details = [
        ["ID", service.id],
        ["English Name", service.name_en],
        ["Arabic Name", service.name_ar],
        ["Business", service.business?.name_en],
        ["Category", service.category?.name_en],
        ["Type", formatLabel(service.type)],
        ["Price", formatMoney(service.price)],
        ["Pricing Unit", formatLabel(service.pricing_unit)],
        ["Payment Type", formatLabel(service.payment_type)],
        ["Deposit", formatMoney(service.deposit_amount)],
        ["Duration (Minutes)", service.duration_minutes],
        ["Capacity", service.capacity],
        ["Minimum Notice (Minutes)", service.minimum_notice_minutes],
        ["Environment", formatLabel(service.environment)],
        ["Bookable", service.is_bookable ? "Yes" : "No"],
        ["Status", formatLabel(service.status)],
        ["English Description", service.description_en],
        ["Arabic Description", service.description_ar],
        ["Created At", formatDate(service.created_at)],
        ["Updated At", formatDate(service.updated_at)]
    ];

    return (
        <ManagementModal title="Service Details" onClose={onClose} large>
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
                                    {value == null || value === ""
                                        ? "—" : value}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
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

export default function OwnerServices() {
    const { ar } = useOwnerLanguage();
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [modal, setModal] = useState(null);
    const [actionBusy, setActionBusy] = useState(false);

    const filterError = validateFilters(filters);

    useEffect(() => {
        if (filterError) return;

        const controller = new AbortController();

        async function load() {
            try {
                const response = await getServices(
                    makeFilterParams(filters, page),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (page > response.data.last_page) {
                    setPage(Math.max(1, response.data.last_page));
                    return;
                }

                setResult(response);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            }
        }

        const timer = setTimeout(load, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, filterError]);

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value
        }));

        setLoading(true);
        setError("");
        setPage(1);
    }

    function reset() {
        setFilters({ ...emptyFilters });
        setPage(1);
        setLoading(true);
        setError("");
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

    async function openService(service, mode) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const response = await getService(
                service.business_id,
                service.id
            );

            setModal({
                mode,
                service: {
                    ...response.data,
                    business: service.business,
                    category: categories.find(
                        item => Number(item.id)
                            === Number(response.data.category_id)
                    ) ?? null,
                },
                ownershipLocked: Boolean(response.ownership_locked)
            });
        } catch (requestError) {
            await notify("error", getApiError(requestError));
        } finally {
            setActionBusy(false);
        }
    }

    async function removeService(service) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: "Delete Service?",
                text: "Are you sure you want to delete this service?",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes, Delete",
                cancelButtonText: "Cancel",
                confirmButtonColor: "#dc3545",
                reverseButtons: true,
                focusCancel: true
            });

            if (!confirmation.isConfirmed) return;

            const response = await deleteService(
                service.business_id,
                service.id
            );

            refresh();

            await notify("success", response.message);
        } catch (requestError) {
            await notify("error", getApiError(requestError));
        } finally {
            setActionBusy(false);
        }
    }

    const statistics = result?.statistics ?? {};
    const pagination = result?.data;
    const services = pagination?.data ?? [];
    const businesses = result?.businesses ?? [];
    const categories = result?.categories ?? [];

    const cards = [
        ["Total Services", "total", BriefcaseBusiness, "green", "All your business services"],
        ["Active Services", "active", CircleCheck, "gold", "Active service listings"],
        ["Bookable Services", "bookable", CalendarCheck, "green", "Booking-enabled services"],
        ["Inactive Services", "inactive", CircleX, "gold", "Inactive service listings"]
    ];

    const filterOptions = [
        ["business_id", "All Businesses", businesses],
        ["category_id", "All Categories", categories],
        ["type", "All Types", serviceTypes],
        ["status", "All Statuses", serviceStatuses],
        ["payment_type", "All Payment Types", paymentTypes],
        ["is_bookable", "All Booking Settings", bookingOptions]
    ];

    return (
        <div id="servicesManagement" className="management-page">
            <header className="management-header">
                <div>
                    <h1>{ar ? "خدماتي وتجربتي" : "My Services & Experiences"}</h1>
                    <p>{ar ? "إدارة الخدمات والأسعار وإعدادات الحجز لمنشآتك." : "Manage your business services, pricing and booking settings."}</p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={
                        loading
                        || actionBusy
                        || !result
                        || Boolean(filterError)
                        || !businesses.some(canManageCatalog)
                    }
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {ar ? "إضافة خدمة" : "Add Service"}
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
                            placeholder={ar ? "ابحث عن خدمة..." : "Search services..."}
                            aria-label={ar ? "البحث عن الخدمات" : "Search services"}
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    {filterOptions.map(([name, placeholder, options]) => (
                        <select
                            key={name}
                            className="form-select"
                            aria-label={placeholder}
                            value={filters[name]}
                            onChange={event =>
                                changeFilter(name, event.target.value)
                            }
                        >
                            <option value="">{placeholder}</option>
                            <SelectOptions options={options} />
                        </select>
                    ))}

                    {[
                        ["min_price", "Min Price"],
                        ["max_price", "Max Price"]
                    ].map(([name, label]) => (
                        <input
                            key={name}
                            type="number"
                            className="form-control service-price-filter"
                            aria-label={label}
                            placeholder={label}
                            min="0"
                            step="0.001"
                            value={filters[name]}
                            onChange={event =>
                                changeFilter(name, event.target.value)
                            }
                        />
                    ))}

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={reset}
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>
                </div>

                {(error || filterError) && (
                    <div className="alert alert-danger" role="alert">
                        {filterError || error}

                        {!filterError && (
                            <button
                                type="button"
                                className="management-secondary-btn ms-3"
                                onClick={refresh}
                            >
                                Retry
                            </button>
                        )}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID", "Service", "Business", "Type",
                                    "Price (JOD)", "Payment", "Bookable",
                                    "Status", "Actions"
                                ].map(label => (
                                    <th key={label} scope="col">{label}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {filterError || loading || error || !services.length ? (
                                <tr>
                                    <td colSpan={9} className="text-center py-4 text-muted">
                                        {filterError
                                            ? "Please correct the price filters."
                                            : loading
                                                ? "Loading services..."
                                                : error
                                                    ? "Unable to load services."
                                                    : (ar ? "لا توجد خدمات مطابقة." : "No services found.")}
                                    </td>
                                </tr>
                            ) : services.map(service => (
                                <tr key={service.id}>
                                    <td>{service.id}</td>

                                    <td>
                                        <div className="management-user">
                                            <div className="management-avatar">
                                                <Layers size={18} />
                                            </div>

                                            <div>
                                                <strong>{ar ? service.name_ar || service.name_en : service.name_en}</strong>
                                                <small>
                                                    {(ar ? service.category?.name_ar || service.category?.name_en : service.category?.name_en) ?? (ar ? "بدون تصنيف" : "No category")}
                                                </small>
                                            </div>
                                        </div>
                                    </td>

                                    <td>{(ar ? service.business?.name_ar || service.business?.name_en : service.business?.name_en) ?? "—"}</td>
                                    <td>{formatLabel(service.type)}</td>

                                    <td>
                                        {formatMoney(service.price)}
                                        {" / "}
                                        {formatLabel(service.pricing_unit)}
                                    </td>

                                    <td>{formatLabel(service.payment_type)}</td>

                                    <td>
                                        <Badge
                                            label={service.is_bookable ? "Yes" : "No"}
                                            active={service.is_bookable}
                                        />
                                    </td>

                                    <td>
                                        <Badge
                                            label={formatLabel(service.status)}
                                            active={service.status === "active"}
                                        />
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title="View Service"
                                                aria-label="View Service"
                                                disabled={actionBusy}
                                                onClick={() => openService(service, "view")}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title="Edit Service"
                                                aria-label="Edit Service"
                                                disabled={actionBusy || !canManageCatalog(service.business)}
                                                onClick={() => openService(service, "edit")}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn danger"
                                                title="Delete Service"
                                                aria-label="Delete Service"
                                                disabled={actionBusy || !canManageCatalog(service.business)}
                                                onClick={() => removeService(service)}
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
                        Showing {pagination?.from ?? 0}–{pagination?.to ?? 0}
                        {" "}of {pagination?.total ?? 0} services
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label="Previous page"
                            disabled={loading || Boolean(error || filterError) || page <= 1}
                            onClick={() => changePage(page - 1)}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">
                            {page}
                        </span>

                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label="Next page"
                            disabled={loading || Boolean(error || filterError)
                                || page >= (pagination?.last_page ?? 1)}
                            onClick={() => changePage(page + 1)}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {modal?.mode === "view" && (
                <ServiceDetails
                    service={modal.service}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <ServiceForm
                    service={modal.service}
                    ownershipLocked={modal.ownershipLocked}
                    businesses={businesses}
                    categories={categories}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}