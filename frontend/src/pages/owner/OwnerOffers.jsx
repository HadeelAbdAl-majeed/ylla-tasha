import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { offerText, offerName } from "../../utils/ownerOfferPresentation";

import {
    Tag, CircleCheck, FileText, CircleX,
    Plus, Eye, Pencil, Trash2, RotateCcw,
    ChevronLeft, ChevronRight,
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getOfferBusinesses,
    getOfferCatalog,
    createOffer,
    updateOffer,
    deleteOffer,
} from "../../services/ownerOfferService";

import {
    offerTypes,
    offerStatuses,
    discountTypes,
    canManageOffers,
    formatLabel,
    makeOfferForm,
    validateOffer,
    offerStatistics,
    formatDiscount,
    filterOffers,
    offerWindows,
    offerWindow,
    filterOfferWindows,
    offerActivationBlock,
    offerPriceExample,
} from "../../utils/ownerOfferRules";

import { getApiError } from "../../utils/management";

function formatDate(value, ar) {
    if (!value) return "-";

    const date = new Date(value);

    return Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Amman",
        }).format(date)
        : "-";
}

function OfferBadge({ status, ar }) {
    const color = status === "active"
        ? "success"
        : status === "draft" ? "warning" : "neutral";

    return (
        <span className={`management-badge ${color}`}>
            {offerText(ar, formatLabel(status))}
        </span>
    );
}

function OfferField({
    name, label, value, onChange,
    options, rows, ...attributes
}) {
    const id = `offer-${name}`;

    const props = {
        id,
        name,
        value,
        onChange,
        ...attributes,
    };

    return (
        <div className="col-md-6">
            <label htmlFor={id} className="form-label">
                {label}{attributes.required ? " *" : ""}
            </label>

            {options ? (
                <select {...props} className="form-select">
                    {options.map(option => (
                        <option
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </option>
                    ))}
                </select>
            ) : rows ? (
                <textarea
                    {...props}
                    rows={rows}
                    className="form-control"
                />
            ) : (
                <input {...props} className="form-control" />
            )}
        </div>
    );
}

function OfferForm({
    offer, business, services, now, ar, t, onClose, onSaved,
}) {
    const editing = Boolean(offer);

    const [form, setForm] = useState(() => makeOfferForm(offer));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [statusOnly, setStatusOnly] = useState(false);

    const lock = useRef(false);
    const activationBlock = offerActivationBlock(form, business, services, now);
    const priceExample = offerPriceExample(form, services);

    const options = values => values.map(value => ({
        value,
        label: t(formatLabel(value)),
    }));

    function change(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    }

    function field(name, label, attributes = {}) {
        return (
            <OfferField
                name={name}
                label={t(label)}
                value={form[name]}
                onChange={change}
                {...attributes}
            />
        );
    }

    function changeMode(checked) {
        setStatusOnly(checked);

        if (checked) {
            setForm(previous => ({
                ...makeOfferForm(offer),
                status: previous.status,
            }));
        }

        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current) return;

        const validation = validateOffer(
            form, business, services, now
        );

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            if (editing) {
                await updateOffer(business.id, offer.id, form);
            } else {
                await createOffer(business.id, form);
            }

            onSaved(editing ? "Offer updated." : "Offer created.");
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={t(editing ? "Edit Offer" : "Add Offer")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit} dir={ar ? "rtl" : "ltr"}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {t(error)}
                            </div>
                        )}

                        {editing && (
                            <div className="alert alert-info">
                                {t("Referenced offers allow status changes only.")}

                                <div className="form-check mt-2">
                                    <input
                                        id="offer-status-only"
                                        type="checkbox"
                                        className="form-check-input"
                                        checked={statusOnly}
                                        disabled={busy}
                                        onChange={event =>
                                            changeMode(event.target.checked)
                                        }
                                    />

                                    <label
                                        htmlFor="offer-status-only"
                                        className="form-check-label"
                                    >
                                        {t("Change status only")}
                                    </label>
                                </div>
                            </div>
                        )}

                        <fieldset disabled={busy || statusOnly}>
                            <h6 className="fw-bold mb-3">
                                {t("Offer Information")}
                            </h6>

                            <div className="row g-3">
                                {field("title_en", "English Title", {
                                    required: true,
                                    dir: "ltr",
                                    maxLength: 200,
                                })}

                                {field("title_ar", "Arabic Title", {
                                    maxLength: 200,
                                    dir: "rtl",
                                })}

                                {field("service_id", "Service", {
                                    options: [
                                        {
                                            value: "",
                                            label: t("All eligible services"),
                                        },
                                        ...services.map(item => ({
                                            value: String(item.id),
                                            label: offerName(item.name_en, item.name_ar, ar),
                                        })),
                                    ],
                                })}

                                {field("offer_type", "Offer Type", {
                                    options: options(offerTypes),
                                    required: true,
                                })}

                                {field("description_en", "English Description", {
                                    rows: 3,
                                    dir: "ltr",
                                    maxLength: 5000,
                                })}

                                {field("description_ar", "Arabic Description", {
                                    rows: 3,
                                    maxLength: 5000,
                                    dir: "rtl",
                                })}
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                {t("Discount Settings")}
                            </h6>

                            <div className="row g-3">
                                {field("discount_type", "Discount Type", {
                                    options: options(discountTypes),
                                    required: true,
                                })}

                                {field(
                                    "discount_value",
                                    form.discount_type === "percentage"
                                        ? "Discount (%)"
                                        : "Discount (JOD)",
                                    {
                                        type: "number",
                                        required: true,
                                        min: "0.001",
                                        max: form.discount_type === "percentage"
                                            ? 100 : 999999999.999,
                                        step: "0.001",
                                    }
                                )}

                                {field("minimum_quantity", "Minimum Quantity", {
                                    type: "number",
                                    min: 1,
                                    max: 4294967295,
                                    step: 1,
                                    required: true,
                                })}

                                {field("usage_limit", "Usage Limit", {
                                    type: "number",
                                    min: 1,
                                    max: 4294967295,
                                    step: 1,
                                    placeholder: t("Unlimited"),
                                })}
                            </div>

                            {priceExample && (
                                <div className="border rounded p-3 mt-3">
                                    <strong>{t("Illustrative price per pricing unit")}</strong>
                                    <div className="d-flex align-items-center gap-3 mt-2" dir="ltr">
                                        <s className="text-muted">{priceExample.before.toFixed(3)} JOD</s>
                                        <strong className="text-success">{priceExample.after.toFixed(3)} JOD</strong>
                                    </div>
                                    <small className="text-muted">{t("Example only. Final price and eligibility are confirmed at checkout.")}</small>
                                </div>
                            )}
                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                {t("Validity Period \u2014 Jordan Time")}
                            </h6>

                            <div className="row g-3">
                                {field("starts_at", "Start Date", {
                                    type: "datetime-local",
                                    step: 1,
                                    required: true,
                                })}

                                {field("ends_at", "End Date", {
                                    type: "datetime-local",
                                    step: 1,
                                    required: true,
                                })}
                            </div>
                        </fieldset>

                        {activationBlock && (
                            <div className="alert alert-info mt-3" role="status">
                                <strong>{t("Activation requirements")}</strong>
                                <div>{t(activationBlock)}</div>
                                {form.status !== "active" && <small>{t("Save as draft or inactive until ready.")}</small>}
                            </div>
                        )}
                        <div className="row g-3 mt-2">
                            {field("status", "Status", {
                                options: options(offerStatuses),
                                required: true,
                                disabled: busy,
                            })}
                        </div>
                    </div>

                    <div className="modal-footer" dir={ar ? "rtl" : "ltr"}>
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
                            disabled={busy || (form.status === "active" && Boolean(activationBlock))}
                        >
                            {t(busy ? "Saving..." : "Save Offer")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function OfferDetails({ offer, services, now, ar, t, onClose }) {
    const service = services.find(
        item => String(item.id) === String(offer.service_id)
    );

    const details = [
        ["ID", offer.id],
        ["English Title", offer.title_en],
        ["Arabic Title", offer.title_ar],
        ["Service", offer.service_id
            ? offerName(service?.name_en, service?.name_ar, ar) || `#${offer.service_id}`
            : t("All eligible services")],
        ["Offer Type", t(formatLabel(offer.offer_type))],
        ["Discount Type", t(formatLabel(offer.discount_type))],
        ["Discount", formatDiscount(offer)],
        ["Minimum Quantity", offer.minimum_quantity],
        ["Usage Limit", offer.usage_limit ?? t("Unlimited")],
        ["Start Date", formatDate(offer.starts_at, ar)],
        ["End Date", formatDate(offer.ends_at, ar)],
        ["Status", t(formatLabel(offer.status))],
        ["Validity", t(formatLabel(offerWindow(offer, now)))],
        ["English Description", offer.description_en],
        ["Arabic Description", offer.description_ar],
        ["Created At", formatDate(offer.created_at, ar)],
        ["Updated At", formatDate(offer.updated_at, ar)],
    ];

    return (
        <ManagementModal title={t("Offer Details")} onClose={onClose} large>
            {close => (
                <>
                    <div className="modal-body" dir={ar ? "rtl" : "ltr"}>
                        {details.map(([label, value]) => (
                            <div className="management-detail-row" key={label}>
                                <strong>{t(label)}</strong>

                                <span style={{
                                    overflowWrap: "anywhere",
                                    whiteSpace: "pre-wrap",
                                }}>
                                    {value ?? "-"}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer" dir={ar ? "rtl" : "ltr"}>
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

export default function OwnerOffers() {
    const { ar } = useOwnerLanguage();
    const t = value => offerText(ar, value);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const [businesses, setBusinesses] = useState([]);
    const [businessId, setBusinessId] = useState("");
    const [services, setServices] = useState([]);
    const [records, setRecords] = useState([]);
    const [version, setVersion] = useState(0);
    const [loadingBusinesses, setLoadingBusinesses] = useState(true);
    const [loadingOffers, setLoadingOffers] = useState(false);
    const [businessError, setBusinessError] = useState("");
    const [offerError, setOfferError] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [type, setType] = useState("");
    const [windowFilter, setWindowFilter] = useState("");
    const mutationLock = useRef(false);
    const [page, setPage] = useState(1);
    const [modal, setModal] = useState(null);
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        getOfferBusinesses(controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                setBusinesses(data);
                setBusinessError("");
                setLoadingBusinesses(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setBusinessError(getApiError(error));
                setLoadingBusinesses(false);
            });

        return () => controller.abort();
    }, [version]);

    useEffect(() => {
        if (!businessId) return;

        const controller = new AbortController();

        getOfferCatalog(businessId, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                setServices(data.services);
                setRecords(data.offers);
                setOfferError("");
                setLoadingOffers(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setOfferError(getApiError(error));
                setLoadingOffers(false);
            });

        return () => controller.abort();
    }, [businessId, version]);

    const business = businesses.find(
        item => String(item.id) === businessId
    );

    const loading = loadingBusinesses || loadingOffers;
    const error = businessError || offerError;

    const writable = !loading
        && !error
        && !busy
        && canManageOffers(business);

    const statistics = offerStatistics(loading || error ? [] : records);

    const filtered = filterOfferWindows(filterOffers(records, search, status, type), windowFilter, now);

    const lastPage = Math.max(1, Math.ceil(filtered.length / 10));
    const currentPage = Math.min(page, lastPage);

    const visible = filtered.slice(
        (currentPage - 1) * 10,
        currentPage * 10
    );

    function refresh() {
        setLoadingBusinesses(true);
        setLoadingOffers(Boolean(businessId));
        setBusinessError("");
        setOfferError("");
        setVersion(previous => previous + 1);
    }

    function changeBusiness(value) {
        setBusinessId(value);
        setRecords([]);
        setServices([]);
        setNotice("");
        setOfferError("");
        setLoadingOffers(Boolean(value));
        setPage(1);
    }

    function resetFilters() {
        setSearch("");
        setStatus("");
        setType("");
        setWindowFilter("");
        setPage(1);
    }

    function saved(message) {
        setModal(null);
        setNotice(message);
        refresh();
    }

    async function remove(offer) {
        if (!writable || mutationLock.current) return;

        mutationLock.current = true;
        setBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: t("Delete Offer?"),
                text: t("Referenced offers cannot be deleted."),
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: t("Delete"),
                cancelButtonText: t("Cancel"),
                confirmButtonColor: "#dc3545",
                focusCancel: true,
            });

            if (!confirmation.isConfirmed) return;

            await deleteOffer(businessId, offer.id);

            setNotice("Offer deleted.");
            refresh();
        } catch (requestError) {
            await Swal.fire({
                icon: "error",
                title: t("Unable to delete offer"),
                text: t(getApiError(requestError)),
            });
        } finally {
            mutationLock.current = false;
            setBusy(false);
        }
    }

    const cards = [
        ["Total Offers", "total", Tag, "green", "All business offers"],
        ["Active Offers", "active", CircleCheck, "gold", "Configured active, including scheduled or expired"],
        ["Draft Offers", "draft", FileText, "green", "Unpublished offers"],
        ["Inactive Offers", "inactive", CircleX, "gold", "Disabled offers"],
    ];

    return (
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>
            <header className="management-header">
                <div>
                    <h1>{t("Offers Management")}</h1>
                    <p>{t("Manage your business discounts and promotional offers.")}</p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={!writable}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {t("Add Offer")}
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

            {notice && (
                <div className="alert alert-success" role="status">
                    {t(notice)}
                </div>
            )}

            <section className="management-card">
                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label={t("Select business")}
                        value={businessId}
                        disabled={busy || loadingBusinesses || Boolean(modal)}
                        onChange={event =>
                            changeBusiness(event.target.value)
                        }
                    >
                        <option value="">{t("Select Business")}</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {offerName(item.name_en, item.name_ar, ar)}
                            </option>
                        ))}
                    </select>

                    <input
                        type="search"
                        className="form-control"
                        aria-label={t("Search offers")}
                        placeholder={t("Search offers...")}
                        maxLength={200}
                        value={search}
                        onChange={event => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />

                    <select
                        className="form-select"
                        aria-label={t("Filter by status")}
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">{t("All Statuses")}</option>

                        {offerStatuses.map(item => (
                            <option key={item} value={item}>
                                {t(formatLabel(item))}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Filter by offer type")}
                        value={type}
                        onChange={event => {
                            setType(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">{t("All Offer Types")}</option>

                        {offerTypes.map(item => (
                            <option key={item} value={item}>
                                {t(formatLabel(item))}
                            </option>
                        ))}
                    </select>

                    <select className="form-select" aria-label={t("Filter by validity")} value={windowFilter} onChange={event => {setWindowFilter(event.target.value);setPage(1);}}>
                        <option value="">{t("All validity periods")}</option>
                        {offerWindows.map(item => <option key={item} value={item}>{t(formatLabel(item))}</option>)}
                    </select>
                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={resetFilters}
                    >
                        {t("Reset")}
                    </button>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={busy || loading || Boolean(modal)}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                        {t("Refresh")}
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}
                    </div>
                )}

                {business && !canManageOffers(business) && (
                    <div className="alert alert-warning">
                        {t("Offers are read-only due to the business status.")}
                    </div>
                )}

                {businessId && !loading && !error && records.length > 0 && <p className="small text-muted px-3 mb-2">{t("Validity reflects dates only; checkout confirms actual eligibility.")}</p>}
                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 4, 7, 8]} className="table management-table" aria-busy={loading}>
                        <thead>
                            <tr>
                                {[
                                    "ID", "Offer", "Service",
                                    "Type", "Discount", "Starts At",
                                    "Ends At", "Status", "Validity", "Actions",
                                ].map(label => (
                                    <th scope="col" key={label}>
                                        {t(label)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !businessId || !visible.length ? (
                                <tr>
                                    <td colSpan={10} className="text-center py-4 text-muted">
                                        {t(loading ? "Loading offers..."
                                            : error ? "Unable to load offers."
                                            : !businessId ? "Select a business."
                                            : "No offers found.")}
                                    </td>
                                </tr>
                            ) : visible.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>

                                    <td>
                                        <strong>{offerName(item.title_en, item.title_ar, ar)}</strong>

                                        <div className="small text-muted" dir={ar ? "ltr" : "rtl"}>
                                            {item.title_ar && item.title_en ? (ar ? item.title_en : item.title_ar) : null}
                                        </div>
                                    </td>

                                    <td>
                                        {item.service_id
                                            ? offerName(services.find(service => String(service.id) === String(item.service_id))?.name_en, services.find(service => String(service.id) === String(item.service_id))?.name_ar, ar) || `#${item.service_id}`
                                            : t("All eligible services")}
                                    </td>

                                    <td>{t(formatLabel(item.offer_type))}</td>
                                    <td>{formatDiscount(item)}</td>
                                    <td>{formatDate(item.starts_at, ar)}</td>
                                    <td>{formatDate(item.ends_at, ar)}</td>
                                    <td><OfferBadge status={item.status} ar={ar} /></td>
                                    <td>{t(formatLabel(offerWindow(item, now)))}</td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                aria-label={t("View offer")}
                                                title={t("View offer")}
                                                onClick={() =>
                                                    setModal({ mode: "view", offer: item })
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                aria-label={t("Edit offer")}
                                                title={t("Edit offer")}
                                                disabled={!writable}
                                                onClick={() =>
                                                    setModal({ mode: "edit", offer: item })
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn danger"
                                                aria-label={t("Delete offer")}
                                                title={t("Delete offer")}
                                                disabled={!writable}
                                                onClick={() => remove(item)}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {!loading && !error && filtered.length > 0 && (
                    <div className="d-flex justify-content-between align-items-center p-3">
                        <span className="small text-muted">
                            {ar ? `${filtered.length} عرض — صفحة ${currentPage} من ${lastPage}` : `${filtered.length} offers — Page ${currentPage} of ${lastPage}`}
                        </span>

                        <div className="d-flex gap-2">
                            <button
                                type="button"
                                className="management-secondary-btn"
                                aria-label={t("Previous page")}
                                disabled={currentPage <= 1}
                                onClick={() => setPage(currentPage - 1)}
                            >
                                <ChevronLeft size={16} />
                            </button>

                            <button
                                type="button"
                                className="management-secondary-btn"
                                aria-label={t("Next page")}
                                disabled={currentPage >= lastPage}
                                onClick={() => setPage(currentPage + 1)}
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </section>

            {modal?.mode === "view" && (
                <OfferDetails
                    offer={modal.offer}
                    now={now}
                    ar={ar}
                    t={t}
                    services={services}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <OfferForm
                    offer={modal.offer}
                    now={now}
                    ar={ar}
                    t={t}
                    business={business}
                    services={services}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}
