import { useEffect, useState } from "react";

import {
    BriefcaseBusiness, CircleCheck, CalendarCheck,
    CircleX, Plus, Search, RotateCcw, Layers,
    Eye, Pencil, Trash2
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogName, catalogPageSizes, catalogPageSize } from "../../utils/adminCatalogRules.mjs";
import { listingText, listingDeleteReason } from "../../utils/adminListingsRules.mjs";

import {
    getServices, getService, createService,
    updateService, deleteService
} from "../../services/adminServiceService";

import { getApiError } from "../../utils/management";

import {
    serviceTypes, pricingUnits, paymentTypes,
    serviceStatuses, environments, emptyFilters,
    formatLabel, formatMoney, formatDate,
    makeServiceForm, changeServiceField,
    availableCategories, validatePayment,
    makeServicePayload, makeFilterParams,
    validateFilters
} from "../../utils/serviceRules";

const bookingOptions = [
    { id: "1", label: "Bookable" },
    { id: "0", label: "Not Bookable" }
];

function notify(icon, text, language = "en") {
    const t = text => listingText(language, text);
    return Swal.fire({
        icon,
        title: icon === "success" ? t("Success") : t("Error"),
        text: t(text),
        confirmButtonColor: "#197653"
    });
}

function Badge({ label, active, language = "en" }) {
    const t = text => listingText(language, text);
    return (
        <span className={`management-badge ${active ? "success" : "neutral"}`}>
            {t(label)}
        </span>
    );
}

function SelectOptions({ options, language = "en" }) {
    const t = text => listingText(language, text);
    return options.map(option => {
        const value = typeof option === "string"
            ? option : option.id;

        const label = typeof option === "string"
            ? t(formatLabel(option))
            : option.label ?? catalogName(option, language);

        return (
            <option key={value} value={value}>
                {t(label)}
            </option>
        );
    });
}

function ServiceField({
    name, label, value, onChange,
    options, placeholder, required = false,
    disabled = false, readOnly = false,
    type = "text", rows, maxLength,
    min, max, step, rtl = false, language = "en" }) {
    const t = text => listingText(language, text);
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
                {t(label)}{required ? " *" : ""}
            </label>

            {options ? (
                <select {...props} className="form-select">
                    {placeholder && (
                        <option value="">{t(placeholder)}</option>
                    )}
                    <SelectOptions language={language} options={options} />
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
    businesses, categories, onClose, onSaved, language = "en" }) {
    const t = text => listingText(language, text);
    const editing = Boolean(service);

    const [form, setForm] = useState(
        () => makeServiceForm(service)
    );

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const businessOptions = businesses.map(item => ({
        id: item.id,
        label: `${catalogName(item, language)} (${t(formatLabel(item.status))})`
    }));

    if (
        service?.business_id &&
        !businessOptions.some(
            item => Number(item.id) === Number(service.business_id)
        )
    ) {
        businessOptions.push({
            id: service.business_id,
            label: catalogName(service.business, language) ??
                `Business #${service.business_id}`
        });
    }

    const categoryOptions = availableCategories(
        categories, service?.category_id
    );

    function change(event) {
        const { name, value } = event.target;

        setForm(previous =>
            changeServiceField(previous, name, value)
        );
    }

    function field(name, label, extra = {}) {
        return (
            <ServiceField language={language}
                name={name}
                label={t(label)}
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

        const validationError = validatePayment(form);

        if (validationError) {
            setError(t(validationError));
            return;
        }

        setBusy(true);

        try {
            if (editing) {
                const confirmation = await Swal.fire({
                    target: document.querySelector(".modal.show") ??
                        document.body,
                    title: t("Save changes?"),
                    text: t("Are you sure you want to update this service?"),
                    icon: "question",
                    showCancelButton: true,
                    confirmButtonText: t("Yes, Save Changes"),
                    cancelButtonText: t("Cancel"),
                    confirmButtonColor: "#197653",
                    reverseButtons: true,
                    returnFocus: false
                });

                if (!confirmation.isConfirmed) return;
            }

            const payload = makeServicePayload(form);

            const response = editing
                ? await updateService(service.id, payload)
                : await createService(payload);

            onSaved(editing);
            void notify("success", response.message, language);
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ManagementModal language={language}
            title={editing ? t("Edit Service") : t("Add Service")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {t(error)}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            <h6 className="fw-bold mb-3">
                                {t("Basic Information")}
                            </h6>

                            <div className="row g-3">
                                {field("name_en", t("English Name"), {
                                    required: true, maxLength: 200
                                })}

                                {field("name_ar", t("Arabic Name"), {
                                    maxLength: 200, rtl: true
                                })}

                                {field("business_id", t("Business"), {
                                    options: businessOptions,
                                    placeholder: t("Select Business"),
                                    required: true,
                                    disabled: ownershipLocked
                                })}

                                {field("category_id", t("Category"), {
                                    options: categoryOptions,
                                    placeholder: t("No Category")
                                })}

                                {field("type", t("Service Type"), {
                                    options: serviceTypes,
                                    required: true
                                })}

                                {field("status", t("Status"), {
                                    options: serviceStatuses,
                                    required: true
                                })}

                                {field("description_en", t("English Description"), {
                                    rows: 3, maxLength: 5000
                                })}

                                {field("description_ar", t("Arabic Description"), {
                                    rows: 3, maxLength: 5000, rtl: true
                                })}
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                {t("Pricing & Payment")}
                            </h6>

                            <div className="row g-3">
                                {field("price", t("Price (JOD)"), {
                                    type: "number",
                                    required: true,
                                    min: form.payment_type === "free_reservation"
                                        ? 0 : 0.001,
                                    max: 999999999.999,
                                    step: 0.001,
                                    readOnly: form.payment_type === "free_reservation"
                                })}

                                {field("pricing_unit", t("Pricing Unit"), {
                                    options: pricingUnits,
                                    required: true
                                })}

                                {field("payment_type", t("Payment Type"), {
                                    options: paymentTypes,
                                    required: true
                                })}

                                {form.payment_type === "deposit" &&
                                    field("deposit_amount", t("Deposit Amount (JOD)"), {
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
                                {t("Booking Settings")}
                            </h6>

                            <div className="row g-3">
                                {field("duration_minutes", t("Duration (Minutes)"), {
                                    type: "number",
                                    min: 1, max: 4294967295, step: 1
                                })}

                                {field("capacity", t("Capacity"), {
                                    type: "number",
                                    min: 1, max: 4294967295, step: 1
                                })}

                                {field("minimum_notice_minutes", t("Minimum Notice (Minutes)"), {
                                    type: "number",
                                    min: 0, max: 4294967295,
                                    step: 1, required: true
                                })}

                                {field("environment", t("Environment"), {
                                    options: environments,
                                    required: true
                                })}

                                {field("is_bookable", t("Booking Availability"), {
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
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy}
                        >
                            {busy ? t("Saving...") : editing
                                ? t("Save Changes") : t("Save Service")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function ServiceDetails({ service, onClose, language = "en" }) {
    const t = text => listingText(language, text);
    const details = [
        [t("ID"), service.id],
        [t("English Name"), service.name_en],
        [t("Arabic Name"), service.name_ar],
        [t("Business"), catalogName(service.business, language)],
        [t("Category"), catalogName(service.category, language)],
        [t("Type"), t(formatLabel(service.type))],
        [t("Price"), formatMoney(service.price)],
        [t("Pricing Unit"), t(formatLabel(service.pricing_unit))],
        [t("Payment Type"), t(formatLabel(service.payment_type))],
        [t("Deposit"), formatMoney(service.deposit_amount)],
        [t("Duration (Minutes)"), service.duration_minutes],
        [t("Capacity"), service.capacity],
        [t("Minimum Notice (Minutes)"), service.minimum_notice_minutes],
        [t("Environment"), t(formatLabel(service.environment))],
        [t("Bookable"), service.is_bookable ? t("Yes") : t("No")],
        [t("Status"), t(formatLabel(service.status))],
        [t("English Description"), service.description_en],
        [t("Arabic Description"), service.description_ar],
        [t("Created At"), formatDate(service.created_at)],
        [t("Updated At"), formatDate(service.updated_at)]
    ];

    return (
        <ManagementModal language={language} title={t("Service Details")} onClose={onClose} large>
            {close => (
                <>
                    <div className="modal-body">
                        {details.map(([label, value]) => (
                            <div className="management-detail-row" key={label}>
                                <strong>{t(label)}</strong>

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
                            {t("Close")}
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function AdminServices() {
    const { language, toggleLanguage } = useAdminCatalogLanguage();
    const t = text => listingText(language, text);
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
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
                    { ...makeFilterParams(filters, page), per_page: perPage },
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
    }, [filters, page, perPage, version, filterError]);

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

    async function openService(id, mode) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const response = await getService(id);

            setModal({
                mode,
                service: response.data,
                ownershipLocked: Boolean(response.ownership_locked)
            });
        } catch (requestError) {
            await notify("error", getApiError(requestError), language);
        } finally {
            setActionBusy(false);
        }
    }

    async function removeService(id) {
        if (actionBusy) return;

        setActionBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: t("Delete Service?"),
                text: t("Are you sure you want to delete this service?"),
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: t("Yes, Delete"),
                cancelButtonText: t("Cancel"),
                confirmButtonColor: "#dc3545",
                reverseButtons: true,
                focusCancel: true
            });

            if (!confirmation.isConfirmed) return;

            const response = await deleteService(id);

            refresh();

            await notify("success", response.message, language);
        } catch (requestError) {
            await notify("error", getApiError(requestError), language);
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
        [t("Total Services"), "total", BriefcaseBusiness, "green", t("All platform services")],
        [t("Active Services"), "active", CircleCheck, "gold", t("Active service listings")],
        [t("Bookable Services"), "bookable", CalendarCheck, "green", t("Booking-enabled services")],
        [t("Inactive Services"), "inactive", CircleX, "gold", t("Inactive service listings")]
    ];

    const filterOptions = [
        ["business_id", t("All Businesses"), businesses],
        ["category_id", t("All Categories"), categories],
        ["type", t("All Types"), serviceTypes],
        ["status", t("All Statuses"), serviceStatuses],
        ["payment_type", t("All Payment Types"), paymentTypes],
        ["is_bookable", t("All Booking Settings"), bookingOptions]
    ];

    return (
        <div id="servicesManagement" className="management-page" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
            <header className="management-header">
                <div>
                    <h1>{t("Services Management")}</h1>
                    <p>{t("Manage services, pricing and booking settings.")}</p>
                </div>

                <button type="button" className="management-secondary-btn" onClick={toggleLanguage} disabled={actionBusy}>{language === "ar" ? "English" : "العربية"}</button>
                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={loading || actionBusy || !result || Boolean(filterError)}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {t("Add Service")}
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            <section className="management-card">
                <div className="management-filters">
                    <select className="form-select" aria-label={t("Records per page")} value={perPage} onChange={event => { setPerPage(catalogPageSize(event.target.value)); setPage(1); setLoading(true); setError(""); }}>
                        {catalogPageSizes.map(size => <option key={size} value={size}>{size}</option>)}
                    </select>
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
                            placeholder={t("Search services...")}
                            aria-label={t("Search services")}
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
                            aria-label={t(placeholder)}
                            value={filters[name]}
                            onChange={event =>
                                changeFilter(name, event.target.value)
                            }
                        >
                            <option value="">{t(placeholder)}</option>
                            <SelectOptions language={language} options={options} />
                        </select>
                    ))}

                    {[
                        ["min_price", t("Min Price")],
                        ["max_price", t("Max Price")]
                    ].map(([name, label]) => (
                        <input
                            key={name}
                            type="number"
                            className="form-control service-price-filter"
                            aria-label={t(label)}
                            placeholder={t(label)}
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
                        {t("Reset")}
                    </button>
                </div>

                {(error || filterError) && (
                    <div className="alert alert-danger" role="alert">
                        {t(filterError || error)}

                        {!filterError && (
                            <button
                                type="button"
                                className="management-secondary-btn ms-3"
                                onClick={refresh}
                            >
                                {t("Retry")}
                            </button>
                        )}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    t("ID"), t("Service"), t("Business"), t("Type"),
                                    t("Price"), t("Payment"), t("Bookable"),
                                    t("Status"), t("Actions")
                                ].map(label => (
                                    <th key={label} scope="col">{t(label)}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {filterError || loading || error || !services.length ? (
                                <tr>
                                    <td colSpan={9} className="text-center py-4 text-muted">
                                        {filterError
                                            ? t("Please correct the price filters.")
                                            : loading
                                                ? t("Loading services...")
                                                : error
                                                    ? t("Unable to load services.")
                                                    : t("No services found.")}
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
                                                <strong>{catalogName(service, language)}</strong>
                                                <small>
                                                    {catalogName(service.category, language) ?? t("No category")}
                                                </small>
                                            </div>
                                        </div>
                                    </td>

                                    <td>{catalogName(service.business, language) ?? "—"}</td>
                                    <td>{t(formatLabel(service.type))}</td>

                                    <td>
                                        {formatMoney(service.price)}
                                        {" / "}
                                        {t(formatLabel(service.pricing_unit))}
                                    </td>

                                    <td>{t(formatLabel(service.payment_type))}</td>

                                    <td>
                                        <Badge language={language}
                                            label={service.is_bookable ? t("Yes") : t("No")}
                                            active={service.is_bookable}
                                        />
                                    </td>

                                    <td>
                                        <Badge language={language}
                                            label={t(formatLabel(service.status))}
                                            active={service.status === "active"}
                                        />
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={t("View Service")}
                                                aria-label={t("View Service")}
                                                disabled={actionBusy}
                                                onClick={() => openService(service.id, "view")}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={t("Edit Service")}
                                                aria-label={t("Edit Service")}
                                                disabled={actionBusy}
                                                onClick={() => openService(service.id, "edit")}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn danger"
                                                title={t(listingDeleteReason(service) || "Delete Service")}
                                                aria-label={t("Delete Service")}
                                                disabled={actionBusy || Boolean(listingDeleteReason(service))}
                                                onClick={() => removeService(service.id)}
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

                <ManagementPagination pagination={pagination} loading={loading || Boolean(error || filterError)} onChange={changePage} language={language} entity="services" />
            </section>

            {modal?.mode === "view" && (
                <ServiceDetails language={language}
                    service={modal.service}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <ServiceForm language={language}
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
