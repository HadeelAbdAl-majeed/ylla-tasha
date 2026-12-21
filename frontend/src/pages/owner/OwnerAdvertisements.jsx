import { useEffect, useRef, useState } from "react";

import {
    Megaphone,
    Clock,
    CircleCheck,
    Activity,
    Plus,
    Eye,
    CreditCard,
    RotateCcw,
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import {
    getAdvertisementBusinesses,
    getAdvertisementCatalog,
    createAdvertisement,
    payAdvertisement,
} from "../../services/ownerAdvertisementService";

import {
    advertisementPrices,
    advertisementTypes,
    advertisementStatuses,
    canManageAdvertisements,
    makeAdvertisementForm,
    getEndDate,
    getEligibleOffers,
    validateAdvertisement,
    canPayAdvertisement,
    advertisementStatistics,
    filterAdvertisements,
    advertisementMetrics,
} from "../../utils/ownerAdvertisementRules";

import {
    formatMoney,
    formatSubscriptionDate as formatDate,
    formatLabel,
    paginateHistory,
} from "../../utils/ownerSubscriptionRules";

import { getApiError } from "../../utils/management";

function useClock() {
    const [now, setNow] = useState(null);

    useEffect(() => {
        const update = () => setNow(Date.now());

        update();

        const timer = setInterval(update, 1000);

        return () => clearInterval(timer);
    }, []);

    return now;
}

function AdvertisementBadge({ status }) {
    const colors = {
        pending: "warning",
        approved: "info",
        rejected: "danger",
        active: "success",
        expired: "secondary",
        cancelled: "secondary",
    };

    return (
        <span className={`badge text-bg-${colors[status] ?? "secondary"}`}>
            {formatLabel(status)}
        </span>
    );
}

function DetailRows({ rows }) {
    return rows.map(([label, value]) => (
        <div
            className="management-detail-row"
            key={label}
        >
            <strong>{label}</strong>

            <span style={{
                overflowWrap: "anywhere",
                whiteSpace: "pre-wrap",
            }}>
                {value ?? "-"}
            </span>
        </div>
    ));
}

function AdvertisementDetails({ record, offers, onClose }) {
    const metrics = advertisementMetrics(record);

    const offer = offers.find(
        item => String(item.id) === String(record.offer_id)
    );

    return (
        <ManagementModal
            title="Advertisement Details"
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        <div className="mb-3">
                            <AdvertisementBadge status={record.status} />
                        </div>

                        <DetailRows rows={[
                            ["Advertisement ID", record.id],
                            ["English Title", record.title_en],
                            ["Arabic Title", record.title_ar],
                            ["Type", formatLabel(record.type)],
                            ["Offer", record.offer_id
                                ? offer?.title_en ?? `#${record.offer_id}`
                                : "-"],
                            ["Price", formatMoney(record.price)],
                            ["Start Date", formatDate(record.starts_at)],
                            ["End Date", formatDate(record.ends_at)],
                            ["Created At", formatDate(record.created_at)],
                        ]} />

                        <hr />

                        <h6 className="fw-bold mb-3">
                            Recorded Performance
                        </h6>

                        <DetailRows rows={[
                            ["Impressions", metrics.impressions],
                            ["Clicks", metrics.clicks],
                            ["Click-through Rate", metrics.ctr],
                        ]} />

                        {record.rejection_reason && (
                            <div className="alert alert-danger mt-3">
                                <strong>Rejection Reason</strong>

                                <p className="mb-0 mt-2">
                                    {record.rejection_reason}
                                </p>
                            </div>
                        )}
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

function AdvertisementForm({
    business,
    offers,
    onClose,
    onSaved,
}) {
    const [form, setForm] = useState(makeAdvertisementForm);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);
    const now = useClock();

    const eligibleOffers = getEligibleOffers(
        offers,
        form.starts_at
    );

    function change(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,
            ...(
                name === "type" || name === "starts_at"
                    ? { offer_id: "" }
                    : {}
            ),
        }));

        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current) return;

        const validation = validateAdvertisement(
            form,
            business,
            offers,
            now
        );

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            await createAdvertisement(business.id, form);

            onSaved("Advertisement submitted for admin review.");
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title="Create Advertisement"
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

                        <div className="alert alert-info">
                            Your advertisement must be approved by an
                            administrator before payment.
                        </div>

                        <fieldset disabled={busy}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label
                                        htmlFor="ad-title-en"
                                        className="form-label"
                                    >
                                        English Title *
                                    </label>

                                    <input
                                        id="ad-title-en"
                                        name="title_en"
                                        className="form-control"
                                        value={form.title_en}
                                        onChange={change}
                                        maxLength={200}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        htmlFor="ad-title-ar"
                                        className="form-label"
                                    >
                                        Arabic Title
                                    </label>

                                    <input
                                        id="ad-title-ar"
                                        name="title_ar"
                                        className="form-control"
                                        value={form.title_ar}
                                        onChange={change}
                                        maxLength={200}
                                        dir="rtl"
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label
                                        htmlFor="ad-type"
                                        className="form-label"
                                    >
                                        Advertisement Type *
                                    </label>

                                    <select
                                        id="ad-type"
                                        name="type"
                                        className="form-select"
                                        value={form.type}
                                        onChange={change}
                                        required
                                    >
                                        {advertisementTypes.map(type => (
                                            <option key={type} value={type}>
                                                {formatLabel(type)}
                                                {" - "}
                                                {formatMoney(advertisementPrices[type])}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-6">
                                    <label
                                        htmlFor="ad-start"
                                        className="form-label"
                                    >
                                        Start Date (Jordan Time) *
                                    </label>

                                    <input
                                        id="ad-start"
                                        name="starts_at"
                                        type="datetime-local"
                                        className="form-control"
                                        value={form.starts_at}
                                        onChange={change}
                                        required
                                    />
                                </div>

                                {form.type === "sponsored_offer" && (
                                    <div className="col-12">
                                        <label
                                            htmlFor="ad-offer"
                                            className="form-label"
                                        >
                                            Sponsored Offer *
                                        </label>

                                        <select
                                            id="ad-offer"
                                            name="offer_id"
                                            className="form-select"
                                            value={form.offer_id}
                                            onChange={change}
                                            required
                                        >
                                            <option value="">
                                                Select an eligible offer
                                            </option>

                                            {eligibleOffers.map(offer => (
                                                <option
                                                    key={offer.id}
                                                    value={offer.id}
                                                >
                                                    {offer.title_en}
                                                </option>
                                            ))}
                                        </select>

                                        {!eligibleOffers.length && (
                                            <small className="text-muted">
                                                Select a start date with an
                                                active offer covering all
                                                seven days.
                                            </small>
                                        )}
                                    </div>
                                )}
                            </div>
                        </fieldset>

                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            Advertisement Summary
                        </h6>

                        <DetailRows rows={[
                            ["Business", business.name_en],
                            ["Duration", "7 days"],
                            ["Estimated Price", formatMoney(
                                advertisementPrices[form.type]
                            )],
                            ["End Date", formatDate(
                                getEndDate(form.starts_at)
                            )],
                            ["Initial Status", "Pending"],
                        ]} />

                        <p className="small text-muted mt-3 mb-0">
                            Final price and dates are calculated by
                            the server.
                        </p>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                            disabled={busy}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || now === null}
                        >
                            {busy ? "Submitting..." : "Submit for Review"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function PaymentModal({
    business,
    record,
    onClose,
    onSaved,
}) {
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);
    const now = useClock();

    const eligible = canPayAdvertisement(
        business,
        record,
        now
    );

    async function submit(event) {
        event.preventDefault();

        if (lock.current || !confirmed || !eligible) return;

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            await payAdvertisement(
                business.id,
                record.id
            );

            onSaved("Advertisement payment recorded successfully.");
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title="Advertisement Payment"
            onClose={onClose}
            busy={busy}
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        <div className="alert alert-warning">
                            Sandbox payment only. No real card
                            payment will be processed.
                        </div>

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <DetailRows rows={[
                            ["Advertisement", record.title_en],
                            ["Business", business.name_en],
                            ["Type", formatLabel(record.type)],
                            ["Amount", formatMoney(record.price)],
                            ["Start Date", formatDate(record.starts_at)],
                            ["End Date", formatDate(record.ends_at)],
                        ]} />

                        {!eligible && now !== null && (
                            <div className="alert alert-warning mt-3">
                                This advertisement is no longer
                                eligible for payment.
                            </div>
                        )}

                        <div className="form-check mt-4">
                            <input
                                id="confirm-ad-payment"
                                type="checkbox"
                                className="form-check-input"
                                checked={confirmed}
                                disabled={busy}
                                onChange={event =>
                                    setConfirmed(event.target.checked)
                                }
                            />

                            <label
                                htmlFor="confirm-ad-payment"
                                className="form-check-label"
                            >
                                I confirm this sandbox payment.
                            </label>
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
                            disabled={busy || !confirmed || !eligible}
                        >
                            {busy ? "Processing..." : "Confirm Payment"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

export default function OwnerAdvertisements() {
    const [businesses, setBusinesses] = useState([]);
    const [businessId, setBusinessId] = useState("");
    const [records, setRecords] = useState([]);
    const [offers, setOffers] = useState([]);

    const [version, setVersion] = useState(0);
    const [loadingBusinesses, setLoadingBusinesses] = useState(true);
    const [loadingRecords, setLoadingRecords] = useState(false);

    const [businessError, setBusinessError] = useState("");
    const [recordError, setRecordError] = useState("");

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [type, setType] = useState("");
    const [page, setPage] = useState(1);

    const [modal, setModal] = useState(null);
    const [notice, setNotice] = useState("");

    const now = useClock();

    useEffect(() => {
        const controller = new AbortController();

        getAdvertisementBusinesses(controller.signal)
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

        getAdvertisementCatalog(
            businessId,
            controller.signal
        )
            .then(data => {
                if (controller.signal.aborted) return;

                setRecords(data.advertisements);
                setOffers(data.offers);
                setRecordError("");
                setLoadingRecords(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setRecordError(getApiError(error));
                setLoadingRecords(false);
            });

        return () => controller.abort();
    }, [businessId, version]);

    const business = businesses.find(
        item => String(item.id) === businessId
    );

    const loading = loadingBusinesses || loadingRecords;
    const error = businessError || recordError;

    const writable = !loading
        && !error
        && canManageAdvertisements(business);

    const statistics = advertisementStatistics(records);

    const filtered = filterAdvertisements(
        records,
        search,
        status,
        type
    );

    const pagination = paginateHistory(filtered, page);

    function resetFilters() {
        setSearch("");
        setStatus("");
        setType("");
        setPage(1);
    }

    function changeBusiness(value) {
        setBusinessId(value);
        setRecords([]);
        setOffers([]);
        setRecordError("");
        setLoadingRecords(Boolean(value));
        setNotice("");
        setModal(null);
        resetFilters();
    }

    function refresh() {
        setLoadingBusinesses(true);
        setLoadingRecords(Boolean(businessId));
        setBusinessError("");
        setRecordError("");
        setVersion(previous => previous + 1);
    }

    function saved(message) {
        setModal(null);
        setNotice(message);
        refresh();
    }

    const cards = [
        [
            "Total Advertisements", "total",
            Megaphone, "green", "All business advertisements",
        ],
        [
            "Pending Review", "pending",
            Clock, "gold", "Awaiting administrator review",
        ],
        [
            "Approved", "approved",
            CircleCheck, "green", "Approved advertisement status",
        ],
        [
            "Active", "active",
            Activity, "gold", "Active advertisement status",
        ],
    ];

    return (
        <div className="management-page">

            <header className="management-header">
                <div>
                    <h1>Advertisements Management</h1>

                    <p>
                        Promote your businesses and manage advertisement
                        requests and payments.
                    </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={!writable}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    Create Advertisement
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={
                            !businessId || loading || error
                                ? null
                                : statistics[key]
                        }
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={refresh}
                    >
                        Retry
                    </button>
                </div>
            )}

            {notice && (
                <div className="alert alert-success" role="status">
                    {notice}
                </div>
            )}

            <section className="management-card p-3 mb-4">
                <label
                    htmlFor="advertisement-business"
                    className="form-label fw-bold"
                >
                    Select Business
                </label>

                <div className="d-flex gap-2 flex-wrap">
                    <select
                        id="advertisement-business"
                        className="form-select flex-grow-1"
                        value={businessId}
                        disabled={loadingBusinesses}
                        onChange={event =>
                            changeBusiness(event.target.value)
                        }
                    >
                        <option value="">Choose a business</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={refresh}
                        disabled={loading}
                    >
                        <RotateCcw size={16} />
                        Refresh
                    </button>
                </div>

                {business && !canManageAdvertisements(business) && (
                    <div className="alert alert-warning mt-3 mb-0">
                        Only active and verified commercial businesses
                        can create or pay for advertisements.
                    </div>
                )}

                {!loadingBusinesses && !businessError
                    && !businesses.length && (
                    <p className="text-muted mt-3 mb-0">
                        No commercial businesses available.
                    </p>
                )}
            </section>

            <h5 className="fw-bold mb-3">
                Advertisement Packages
            </h5>

            <div className="row g-3 mb-4">
                {advertisementTypes.map(item => (
                    <div
                        className="col-12 col-sm-6 col-xl-3"
                        key={item}
                    >
                        <article className="management-card p-3 h-100">
                            <Megaphone size={23} color="#197653" />

                            <h6 className="fw-bold mt-3">
                                {formatLabel(item)}
                            </h6>

                            <h4 style={{ color: "#197653" }}>
                                {formatMoney(advertisementPrices[item])}
                            </h4>

                            <p className="text-muted mb-0">
                                Seven-day advertisement
                            </p>
                        </article>
                    </div>
                ))}
            </div>

            <section className="management-card">

                <div className="management-filters">
                    <input
                        type="search"
                        className="form-control"
                        placeholder="Search advertisements..."
                        aria-label="Search advertisements"
                        value={search}
                        onChange={event => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />

                    <select
                        className="form-select"
                        aria-label="Filter advertisement status"
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Statuses</option>

                        {advertisementStatuses.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Filter advertisement type"
                        value={type}
                        onChange={event => {
                            setType(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Types</option>

                        {advertisementTypes.map(item => (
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
                </div>

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID",
                                    "Advertisement",
                                    "Type",
                                    "Price",
                                    "Start Date",
                                    "End Date",
                                    "Impressions",
                                    "Clicks",
                                    "Status",
                                    "Actions",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !pagination.data.length ? (
                                <tr>
                                    <td
                                        colSpan={10}
                                        className="text-center text-muted py-4"
                                    >
                                        {loading
                                            ? "Loading advertisements..."
                                            : error
                                                ? "Unable to load advertisements."
                                                : !businessId
                                                    ? "Select a business."
                                                    : "No advertisements found."}
                                    </td>
                                </tr>
                            ) : pagination.data.map(record => (
                                <tr key={record.id}>
                                    <td>{record.id}</td>
                                    <td>{record.title_en}</td>
                                    <td>{formatLabel(record.type)}</td>
                                    <td>{formatMoney(record.price)}</td>
                                    <td>{formatDate(record.starts_at)}</td>
                                    <td>{formatDate(record.ends_at)}</td>
                                    <td>{record.impressions ?? 0}</td>
                                    <td>{record.clicks ?? 0}</td>

                                    <td>
                                        <AdvertisementBadge
                                            status={record.status}
                                        />
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title="View advertisement"
                                                aria-label="View advertisement"
                                                onClick={() => setModal({
                                                    mode: "details",
                                                    record,
                                                })}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            {record.status === "approved" && (
                                                <button
                                                    type="button"
                                                    className="management-action-btn"
                                                    title="Pay advertisement"
                                                    aria-label="Pay advertisement"
                                                    disabled={
                                                        !writable
                                                        || !canPayAdvertisement(
                                                            business,
                                                            record,
                                                            now
                                                        )
                                                    }
                                                    onClick={() => setModal({
                                                        mode: "payment",
                                                        record,
                                                    })}
                                                >
                                                    <CreditCard size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {!loading && !error && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        onChange={setPage}
                        entity="advertisements"
                    />
                )}
            </section>

            {modal?.mode === "create" && business && (
                <AdvertisementForm
                    business={business}
                    offers={offers}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}

            {modal?.mode === "details" && (
                <AdvertisementDetails
                    record={modal.record}
                    offers={offers}
                    onClose={() => setModal(null)}
                />
            )}

            {modal?.mode === "payment" && business && (
                <PaymentModal
                    business={business}
                    record={modal.record}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}