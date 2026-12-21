import { useEffect, useRef, useState } from "react";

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
} from "../../utils/ownerOfferRules";

import { getApiError } from "../../utils/management";

function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    return Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat("en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Amman",
        }).format(date)
        : "-";
}

function OfferBadge({ status }) {
    const color = status === "active"
        ? "success"
        : status === "draft" ? "warning" : "neutral";

    return (
        <span className={`management-badge ${color}`}>
            {formatLabel(status)}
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
    offer, business, services, onClose, onSaved,
}) {
    const editing = Boolean(offer);

    const [form, setForm] = useState(() => makeOfferForm(offer));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [statusOnly, setStatusOnly] = useState(false);

    const lock = useRef(false);

    const options = values => values.map(value => ({
        value,
        label: formatLabel(value),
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
                label={label}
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
            form, business, services, Date.now()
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
            title={editing ? "Edit Offer" : "Add Offer"}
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

                        {editing && (
                            <div className="alert alert-info">
                                Referenced offers allow status changes only.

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
                                        Change status only
                                    </label>
                                </div>
                            </div>
                        )}

                        <fieldset disabled={busy || statusOnly}>
                            <h6 className="fw-bold mb-3">
                                Offer Information
                            </h6>

                            <div className="row g-3">
                                {field("title_en", "English Title", {
                                    required: true,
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
                                            label: "All eligible services",
                                        },
                                        ...services.map(item => ({
                                            value: String(item.id),
                                            label: item.name_en,
                                        })),
                                    ],
                                })}

                                {field("offer_type", "Offer Type", {
                                    options: options(offerTypes),
                                    required: true,
                                })}

                                {field("description_en", "English Description", {
                                    rows: 3,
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
                                Discount Settings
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
                                    placeholder: "Unlimited",
                                })}
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                Validity Period — Jordan Time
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

                        <div className="row g-3 mt-2">
                            {field("status", "Status", {
                                options: options(offerStatuses),
                                required: true,
                                disabled: busy,
                            })}
                        </div>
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
                            {busy ? "Saving..." : "Save Offer"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function OfferDetails({ offer, services, onClose }) {
    const service = services.find(
        item => String(item.id) === String(offer.service_id)
    );

    const details = [
        ["ID", offer.id],
        ["English Title", offer.title_en],
        ["Arabic Title", offer.title_ar],
        ["Service", offer.service_id
            ? service?.name_en ?? `#${offer.service_id}`
            : "All eligible services"],
        ["Offer Type", formatLabel(offer.offer_type)],
        ["Discount Type", formatLabel(offer.discount_type)],
        ["Discount", formatDiscount(offer)],
        ["Minimum Quantity", offer.minimum_quantity],
        ["Usage Limit", offer.usage_limit ?? "Unlimited"],
        ["Start Date", formatDate(offer.starts_at)],
        ["End Date", formatDate(offer.ends_at)],
        ["Status", formatLabel(offer.status)],
        ["English Description", offer.description_en],
        ["Arabic Description", offer.description_ar],
        ["Created At", formatDate(offer.created_at)],
        ["Updated At", formatDate(offer.updated_at)],
    ];

    return (
        <ManagementModal title="Offer Details" onClose={onClose} large>
            {close => (
                <>
                    <div className="modal-body">
                        {details.map(([label, value]) => (
                            <div className="management-detail-row" key={label}>
                                <strong>{label}</strong>

                                <span style={{
                                    overflowWrap: "anywhere",
                                    whiteSpace: "pre-wrap",
                                }}>
                                    {value ?? "-"}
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

export default function OwnerOffers() {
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

    const statistics = offerStatistics(records);

    const filtered = filterOffers(records, search, status, type);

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
        setPage(1);
    }

    function saved(message) {
        setModal(null);
        setNotice(message);
        refresh();
    }

    async function remove(offer) {
        if (!writable) return;

        setBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: "Delete Offer?",
                text: "Referenced offers cannot be deleted.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Delete",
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
                title: "Unable to delete offer",
                text: getApiError(requestError),
            });
        } finally {
            setBusy(false);
        }
    }

    const cards = [
        ["Total Offers", "total", Tag, "green", "All business offers"],
        ["Active Offers", "active", CircleCheck, "gold", "Active status"],
        ["Draft Offers", "draft", FileText, "green", "Unpublished offers"],
        ["Inactive Offers", "inactive", CircleX, "gold", "Disabled offers"],
    ];

    return (
        <div className="management-page">
            <header className="management-header">
                <div>
                    <h1>Offers Management</h1>
                    <p>Manage your business discounts and promotional offers.</p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={!writable}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    Add Offer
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

            {notice && (
                <div className="alert alert-success" role="status">
                    {notice}
                </div>
            )}

            <section className="management-card">
                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label="Select business"
                        value={businessId}
                        disabled={busy || loadingBusinesses}
                        onChange={event =>
                            changeBusiness(event.target.value)
                        }
                    >
                        <option value="">Select Business</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <input
                        type="search"
                        className="form-control"
                        aria-label="Search offers"
                        placeholder="Search offers..."
                        maxLength={200}
                        value={search}
                        onChange={event => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />

                    <select
                        className="form-select"
                        aria-label="Filter by status"
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Statuses</option>

                        {offerStatuses.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Filter by offer type"
                        value={type}
                        onChange={event => {
                            setType(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Offer Types</option>

                        {offerTypes.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={resetFilters}
                    >
                        Reset
                    </button>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={busy || loading}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                {business && !canManageOffers(business) && (
                    <div className="alert alert-warning">
                        Offers are read-only due to the business status.
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID", "Offer", "Service",
                                    "Type", "Discount", "Starts At",
                                    "Ends At", "Status", "Actions",
                                ].map(label => (
                                    <th scope="col" key={label}>
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !businessId || !visible.length ? (
                                <tr>
                                    <td colSpan={9} className="text-center py-4 text-muted">
                                        {loading ? "Loading offers..."
                                            : error ? "Unable to load offers."
                                            : !businessId ? "Select a business."
                                            : "No offers found."}
                                    </td>
                                </tr>
                            ) : visible.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>

                                    <td>
                                        <strong>{item.title_en}</strong>

                                        <div className="small text-muted" dir="rtl">
                                            {item.title_ar}
                                        </div>
                                    </td>

                                    <td>
                                        {item.service_id
                                            ? services.find(service =>
                                                String(service.id) === String(item.service_id)
                                            )?.name_en ?? `#${item.service_id}`
                                            : "All eligible services"}
                                    </td>

                                    <td>{formatLabel(item.offer_type)}</td>
                                    <td>{formatDiscount(item)}</td>
                                    <td>{formatDate(item.starts_at)}</td>
                                    <td>{formatDate(item.ends_at)}</td>
                                    <td><OfferBadge status={item.status} /></td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                aria-label="View offer"
                                                title="View offer"
                                                onClick={() =>
                                                    setModal({ mode: "view", offer: item })
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                aria-label="Edit offer"
                                                title="Edit offer"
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
                                                aria-label="Delete offer"
                                                title="Delete offer"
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
                    </table>
                </div>

                {!loading && !error && filtered.length > 0 && (
                    <div className="d-flex justify-content-between align-items-center p-3">
                        <span className="small text-muted">
                            {filtered.length} offers — Page {currentPage} of {lastPage}
                        </span>

                        <div className="d-flex gap-2">
                            <button
                                type="button"
                                className="management-secondary-btn"
                                aria-label="Previous page"
                                disabled={currentPage <= 1}
                                onClick={() => setPage(currentPage - 1)}
                            >
                                <ChevronLeft size={16} />
                            </button>

                            <button
                                type="button"
                                className="management-secondary-btn"
                                aria-label="Next page"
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
                    services={services}
                    onClose={() => setModal(null)}
                />
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <OfferForm
                    offer={modal.offer}
                    business={business}
                    services={services}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}