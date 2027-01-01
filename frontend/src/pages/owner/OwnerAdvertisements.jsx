import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { adText, adName, adPlacement } from "../../utils/ownerAdvertisementPresentation";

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
    advertisementWindow,
    advertisementWindows,
} from "../../utils/ownerAdvertisementRules";

import {
    formatMoney as money,
    formatSubscriptionDate as date,
    formatLabel as label,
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

function AdvertisementBadge({ status, t }) {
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
            {t(label(status))}
        </span>
    );
}

function DetailRows({ rows, t }) {
    return rows.map(([label, value]) => (
        <div
            className="management-detail-row"
            key={label}
        >
            <strong>{t(label)}</strong>

            <span style={{
                overflowWrap: "anywhere",
                whiteSpace: "pre-wrap",
            }}>
                {value ?? "-"}
            </span>
        </div>
    ));
}

function AdvertisementDetails({ record, offers, onClose, now, ar, t }) {
    const formatMoney = value => money(value, ar);
    const formatDate = value => date(value, ar);
    const formatLabel = value => t(label(value));
    const metrics = advertisementMetrics(record);

    const offer = offers.find(
        item => String(item.id) === String(record.offer_id)
    );

    return (
        <ManagementModal
            title={t("Advertisement Details")}
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        <div className="mb-3">
                            <AdvertisementBadge status={record.status} t={t} />
                        </div>

                        <DetailRows t={t} rows={[
                            ["Advertisement ID", record.id],
                            ["English Title", record.title_en],
                            ["Arabic Title", record.title_ar],
                            ["Type", formatLabel(record.type)],
                            ["Offer", record.offer_id
                                ? (offer ? adName(offer, ar, "title") : `#${record.offer_id}`)
                                : "-"],
                            ["Price", formatMoney(record.price)],
                            ["Start Date", formatDate(record.starts_at)],
                            ["End Date", formatDate(record.ends_at)],
                            ["Created At", formatDate(record.created_at)],
                            ["Campaign period", t(advertisementWindow(record, now))],
                        ]} />

                        <p className="small text-muted mt-3">{t("Campaign period is based on dates, not a guarantee of public visibility.")}</p>
                        <hr />

                        <h6 className="fw-bold mb-3">
                            {t("Recorded Performance")}
                        </h6>

                        <DetailRows t={t} rows={[
                            ["Impressions", metrics.impressions],
                            ["Clicks", metrics.clicks],
                            ["Click-through Rate", metrics.ctr],
                        ]} />

                        {record.rejection_reason && (
                            <div className="alert alert-danger mt-3">
                                <strong>
                            {t("Rejection Reason")}
                        </strong>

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
                            {t("Close")}
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

function AdvertisementForm({
    initialType,
    business,
    offers,
    onClose,
    onSaved,
    ar, t,
}) {
    const formatMoney = value => money(value, ar);
    const formatDate = value => date(value, ar);
    const formatLabel = value => t(label(value));
    const [form, setForm] = useState(() => ({ ...makeAdvertisementForm(), type: initialType || "featured" }));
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
            setError(t(validation));
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            await createAdvertisement(business.id, form);

            onSaved(t("Advertisement submitted for admin review."));
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={t("Create Advertisement")}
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
                            {t("Your advertisement must be approved by an administrator before payment.")}
                        </div>

                        <fieldset disabled={busy}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label
                                        htmlFor="ad-title-en"
                                        className="form-label"
                                    >
                            {t("English Title *")}
                        </label>

                                    <input
                                        dir="ltr"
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
                            {t("Arabic Title")}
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
                            {t("Advertisement Type *")}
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
                            {t("Start Date (Jordan Time) *")}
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
                            {t("Sponsored Offer *")}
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
                            {t("Select an eligible offer")}
                        </option>

                                            {eligibleOffers.map(offer => (
                                                <option
                                                    key={offer.id}
                                                    value={offer.id}
                                                >
                                                    {adName(offer, ar, "title")}
                                                </option>
                                            ))}
                                        </select>

                                        {!eligibleOffers.length && (
                                            <small className="text-muted">
                            {t("Select a start date with an active offer covering all seven days.")}
                        </small>
                                        )}
                                    </div>
                                )}
                            </div>
                        </fieldset>

                        <hr className="my-4" />

                        <h6 className="fw-bold mb-3">
                            {t("Advertisement Summary")}
                        </h6>

                        <DetailRows t={t} rows={[
                            ["Business", adName(business, ar)],
                            ["Duration", t("7 days")],
                            ["Estimated Price", formatMoney(
                                advertisementPrices[form.type]
                            )],
                            ["End Date", formatDate(
                                getEndDate(form.starts_at)
                            )],
                            ["Initial Status", t("Pending")],
                        ]} />

                        {form.type === "sponsored_offer" && <p className="small text-muted mt-3">{t("The selected offer must still meet public visibility rules.")}</p>}
                        <p className="small text-muted mt-3 mb-0">
                            {t("Final price and dates are calculated by the server.")}
                        </p>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                            disabled={busy}
                        >
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || now === null}
                        >
                            {busy ? t("Submitting...") : t("Submit for Review")}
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
    ar, t,
}) {
    const formatMoney = value => money(value, ar);
    const formatDate = value => date(value, ar);
    const formatLabel = value => t(label(value));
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

            onSaved(t("Advertisement payment recorded successfully."));
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={t("Advertisement Payment")}
            onClose={onClose}
            busy={busy}
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        <div className="alert alert-warning">
                            {t("Sandbox payment only. No real card payment will be processed.")}
                        </div>

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <DetailRows t={t} rows={[
                            ["Advertisement", adName(record, ar, "title")],
                            ["Business", adName(business, ar)],
                            ["Type", formatLabel(record.type)],
                            ["Amount", formatMoney(record.price)],
                            ["Start Date", formatDate(record.starts_at)],
                            ["End Date", formatDate(record.ends_at)],
                        ]} />

                        {!eligible && now !== null && (
                            <div className="alert alert-warning mt-3">
                            {t("This advertisement is no longer eligible for payment.")}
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
                            {t("I confirm this sandbox payment.")}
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
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || !confirmed || !eligible}
                        >
                            {busy ? t("Processing...") : t("Confirm Payment")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

export default function OwnerAdvertisements() {
    const { ar } = useOwnerLanguage();
    const t = value => adText(ar, value);
    const formatMoney = value => money(value, ar);
    const formatDate = value => date(value, ar);
    const formatLabel = value => t(label(value));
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
    const [windowFilter, setWindowFilter] = useState("");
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
    ).filter(record => !windowFilter || advertisementWindow(record, now) === windowFilter);

    const pagination = paginateHistory(filtered, page);

    function resetFilters() {
        setSearch("");
        setStatus("");
        setType("");
        setWindowFilter("");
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
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>

            <header className="management-header">
                <div>
                    <h1>
                            {t("Advertisements Management")}
                        </h1>

                    <p>
                            {t("Promote your businesses and manage advertisement requests and payments.")}
                        </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={!writable}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                            {t("Create Advertisement")}
                        </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={
                            !businessId || loading || error
                                ? null
                                : statistics[key]
                        }
                        icon={Icon}
                        color={color}
                        description={t(description)}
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
                            {t("Retry")}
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
                            {t("Select Business")}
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
                        <option value="">
                            {t("Choose a business")}
                        </option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {adName(item, ar)}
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
                            {t("Refresh")}
                        </button>
                </div>

                {business && !canManageAdvertisements(business) && (
                    <div className="alert alert-warning mt-3 mb-0">
                            {t("Only active and verified commercial businesses can create or pay for advertisements.")}
                        </div>
                )}

                {!loadingBusinesses && !businessError
                    && !businesses.length && (
                    <p className="text-muted mt-3 mb-0">
                            {t("No commercial businesses available.")}
                        </p>
                )}
            </section>

            <div className="alert alert-info">{t("Review → Sandbox payment → Scheduled display")}<div className="small mt-1">{t("Actual visibility depends on public eligibility; recorded counters do not guarantee reach.")}</div></div>
            <h5 className="fw-bold mb-3">
                            {t("Advertisement Packages")}
                        </h5>

            <div className="row g-3 mb-4">
                {advertisementTypes.map(item => (
                    <div
                        className="col-12 col-sm-6 col-xl-3"
                        key={item}
                    >
                        <article className="management-card p-3 h-100 d-flex flex-column">
                            <Megaphone size={23} color="#197653" />

                            <h6 className="fw-bold mt-3">
                                {formatLabel(item)}
                            </h6>

                            <h5 style={{ color: "#197653" }}>
                                {formatMoney(advertisementPrices[item])}
                            </h5>

                            <p className="text-muted mb-0">
                            {t("Seven-day advertisement")}
                        </p>
                            <p className="small text-muted mt-2">{t(adPlacement(item))}</p>
                            <button type="button" className="management-secondary-btn w-100 mt-auto" disabled={!writable} onClick={() => setModal({ mode: "create", type: item })}>{t("Choose package")}</button>
                        </article>
                    </div>
                ))}
            </div>

            <section className="management-card">

                <div className="management-filters">
                    <input
                        type="search"
                        className="form-control"
                        placeholder={t("Search advertisements...")}
                        aria-label={t("Search advertisements")}
                        value={search}
                        onChange={event => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />

                    <select
                        className="form-select"
                        aria-label={t("Filter advertisement status")}
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">
                            {t("All Statuses")}
                        </option>

                        {advertisementStatuses.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Filter advertisement type")}
                        value={type}
                        onChange={event => {
                            setType(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">
                            {t("All Types")}
                        </option>

                        {advertisementTypes.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
                            </option>
                        ))}
                    </select>

                    <select className="form-select" aria-label={t("Filter campaign period")} value={windowFilter} onChange={event => { setWindowFilter(event.target.value); setPage(1); }}>
                        <option value="">{t("All campaign periods")}</option>
                        {advertisementWindows.map(item => <option key={item} value={item}>{t(item)}</option>)}
                    </select>
                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={resetFilters}
                    >
                            {t("Reset")}
                        </button>
                </div>

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 3, 4, 8, 9]} className="table management-table">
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
                                    "Recorded status",
                                    "Campaign period",
                                    "Actions",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {t(label)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !pagination.data.length ? (
                                <tr>
                                    <td
                                        colSpan={11}
                                        className="text-center text-muted py-4"
                                    >
                                        {loading
                                            ? t("Loading advertisements...")
                                            : error
                                                ? t("Unable to load advertisements.")
                                                : !businessId
                                                    ? t("Select a business.")
                                                    : t("No advertisements found.")}
                                    </td>
                                </tr>
                            ) : pagination.data.map(record => (
                                <tr key={record.id}>
                                    <td>{record.id}</td>
                                    <td>{adName(record, ar, "title")}</td>
                                    <td>{formatLabel(record.type)}</td>
                                    <td>{formatMoney(record.price)}</td>
                                    <td>{formatDate(record.starts_at)}</td>
                                    <td>{formatDate(record.ends_at)}</td>
                                    <td>{record.impressions ?? 0}</td>
                                    <td>{record.clicks ?? 0}</td>

                                    <td>
                                        <AdvertisementBadge
                                            status={record.status}
                                            t={t}
                                        />
                                    </td>

                                    <td><span className="small">{t(advertisementWindow(record, now))}</span>{advertisementWindow(record, now) === "Payment window missed" && <p className="small text-muted mb-0" style={{ maxWidth: "15rem", whiteSpace: "normal" }}>{t("Campaign date has passed. Refresh or create a new request.")}</p>}</td>
                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={t("View advertisement")}
                                                aria-label={t("View advertisement")}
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
                                                    title={t("Pay advertisement")}
                                                    aria-label={t("Pay advertisement")}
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
                    </CompactDashboardTable>
                </div>

                {!loading && !error && (
                    <div className="management-pagination">
                        <span>{t("Page")} {pagination.current_page} {t("of")} {pagination.last_page} · {pagination.total}</span>
                        <div className="pagination-buttons">
                            <button type="button" className="management-btn-secondary" disabled={pagination.current_page <= 1} onClick={() => setPage(pagination.current_page - 1)}>{t("Previous")}</button>
                            <button type="button" className="management-btn-secondary" disabled={pagination.current_page >= pagination.last_page} onClick={() => setPage(pagination.current_page + 1)}>{t("Next")}</button>
                        </div>
                    </div>
                )}
            </section>

            {modal?.mode === "create" && business && (
                <AdvertisementForm
                    initialType={modal.type}
                    ar={ar} t={t}
                    business={business}
                    offers={offers}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}

            {modal?.mode === "details" && (
                <AdvertisementDetails
                    now={now} ar={ar} t={t}
                    record={modal.record}
                    offers={offers}
                    onClose={() => setModal(null)}
                />
            )}

            {modal?.mode === "payment" && business && (
                <PaymentModal
                    ar={ar} t={t}
                    business={business}
                    record={modal.record}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}
