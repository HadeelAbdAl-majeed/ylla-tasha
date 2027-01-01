import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { subscriptionText, subscriptionName } from "../../utils/ownerSubscriptionPresentation";

import {
    CreditCard,
    CircleCheck,
    Clock,
    CircleX,
    Check,
    Eye,
    RotateCcw,
    Package,
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getSubscriptionOptions,
    getSubscriptions,
    subscribe,
} from "../../services/ownerSubscriptionService";

import {
    subscriptionStatuses,
    subscriptionBlockReason,
    canManageSubscription,
    subscriptionPeriodState,
    planComparison,
    formatMoney,
    formatSubscriptionDate,
    formatLabel,
    enabledFeatures,
    getPlanName,
    subscriptionStatistics,
    filterHistory,
    paginateHistory,
} from "../../utils/ownerSubscriptionRules";

import { getApiError } from "../../utils/management";

const emptyResult = {
    current: null,
    history: [],
};

function StatusBadge({ status, ar }) {
    const colors = {
        active: "success",
        pending: "warning",
        expired: "secondary",
        cancelled: "danger",
    };

    return (
        <span className={`badge text-bg-${colors[status] ?? "secondary"}`}>
            {subscriptionText(ar, formatLabel(status))}
        </span>
    );
}

function FeatureList({ features, t }) {
    const items = enabledFeatures(features);

    return items.length ? (
        <div className="d-grid gap-2">
            {items.map(feature => (
                <div
                    key={feature}
                    className="d-flex align-items-center gap-2"
                >
                    <Check size={16} color="#197653" />
                    <span>{t(feature)}</span>
                </div>
            ))}
        </div>
    ) : (
        <p className="text-muted mb-0">
            {t("No additional features listed.")}
        </p>
    );
}

function SubscriptionDetails({ record, plans, now, ar, t, onClose }) {
    const details = [
        ["Subscription ID", record.id],
        ["Plan", getPlanName(record, plans, ar)],
        ["Price", formatMoney(record.price, ar)],
        ["Commission", `${record.commission_rate}%`],
        ["Start Date", formatSubscriptionDate(record.starts_at, ar)],
        ["End Date", formatSubscriptionDate(record.ends_at, ar)],
        ["Auto Renewal", t(record.auto_renew ? "Enabled" : "Disabled")],
        ["Period", t(formatLabel(subscriptionPeriodState(record, now)))],
    ];

    return (
        <ManagementModal
            title={t("Subscription Details")}
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body" dir={ar ? "rtl" : "ltr"}>
                        <div className="mb-3">
                            <StatusBadge status={record.status} ar={ar} />
                        </div>

                        {details.map(([label, value]) => (
                            <div
                                key={label}
                                className="management-detail-row"
                            >
                                <strong>{t(label)}</strong>
                                <span>{value}</span>
                            </div>
                        ))}

                        <hr />

                        <h6 className="fw-bold mb-3">
                            {t("Subscription Features")}
                        </h6>

                        <FeatureList
                            features={record.features_snapshot}
                            t={t}
                        />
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

function SubscribeModal({
    business,
    current,
    plan,
    requestId,
    needsRefresh,
    ar,
    t,
    onClose,
    onSaved,
}) {
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);

    const blocked = needsRefresh ? "Subscription dates have changed or the period has ended. Refresh before selecting another plan." : subscriptionBlockReason(business, current, plan);

    async function submit(event) {
        event.preventDefault();

        if (lock.current || !confirmed || blocked) return;

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            await subscribe(
                business.id,
                plan.id,
                requestId
            );

            onSaved();
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={t("Confirm Subscription")}
            onClose={onClose}
            busy={busy}
        >
            {close => (
                <form onSubmit={submit} dir={ar ? "rtl" : "ltr"}>
                    <div className="modal-body" dir={ar ? "rtl" : "ltr"}>

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {t(error)}
                            </div>
                        )}

                        <div className="alert alert-warning">
                            {t("Sandbox environment only. No real card payment will be processed.")}
                        </div>

                        {[
                            ["Business", subscriptionName(business.name_en, business.name_ar, ar)],
                            ["Plan", subscriptionName(plan.name_en, plan.name_ar, ar)],
                            ["Monthly Price", formatMoney(plan.monthly_price, ar)],
                            ["Commission", `${plan.commission_rate}%`],
                            ["Duration", t("One month")],
                            ["Auto Renewal", t("Disabled")],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="management-detail-row"
                            >
                                <strong>{t(label)}</strong>
                                <span>{value}</span>
                            </div>
                        ))}

                        {current && Number(current.price) === 0 && (
                            <p className="small text-muted mt-3">
                                {t("Your current free subscription will be replaced when the new plan is activated.")}
                            </p>
                        )}

                        {blocked && (
                            <div className="alert alert-warning mt-3">
                                {t(blocked)}
                            </div>
                        )}

                        <div className="form-check mt-4">
                            <input
                                id="confirm-subscription"
                                type="checkbox"
                                className="form-check-input"
                                checked={confirmed}
                                disabled={busy}
                                onChange={event =>
                                    setConfirmed(event.target.checked)
                                }
                            />

                            <label
                                htmlFor="confirm-subscription"
                                className="form-check-label"
                            >
                                {t("I confirm the selected plan and its terms.")}
                            </label>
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
                            disabled={busy || !confirmed || Boolean(blocked)}
                        >
                            {t(busy ? "Processing..." : "Confirm Subscription")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function PlanCard({ plan, business, current, disabled, ar, t, onSelect }) {
    const reason = subscriptionBlockReason(
        business,
        current,
        plan
    );

    const selected = current
        && String(current.subscription_plan_id) === String(plan.id);

    return (
        <article className="management-card h-100 p-4 d-flex flex-column" style={selected ? {borderColor:"#197653"} : undefined}>

            <div className="d-flex justify-content-between align-items-center mb-3">
                <Package size={25} color="#197653" />

                {selected && (
                    <span className="management-badge success">
                        {t("Current Plan")}
                    </span>
                )}
            </div>

            <h4 className="fw-bold">{subscriptionName(plan.name_en, plan.name_ar, ar)}</h4>

            <h3 className="fw-bold mt-2" style={{ color: "#197653" }}>
                {formatMoney(plan.monthly_price, ar)}
            </h3>

            <span className="text-muted">{t("Per month")}</span>

            <p className="mt-3">
                {subscriptionName(plan.description_en, plan.description_ar, ar)}
            </p>

            <div className="management-detail-row">
                <strong>{t("Commission")}</strong>
                <span>{plan.commission_rate}%</span>
            </div>

            <div className="management-detail-row">
                <strong>{t("Advertising Credit")}</strong>
                <span>{formatMoney(plan.advertising_credit, ar)}</span>
            </div>

            <hr />

            <div className="mb-4">
                <FeatureList features={plan.features} t={t} />
            </div>

            <div className="mt-auto">
                {reason && (
                    <p className="small text-muted">{t(reason)}</p>
                )}

                <button
                    type="button"
                    className="management-primary-btn w-100"
                    disabled={disabled || Boolean(reason)}
                    onClick={() => onSelect(plan)}
                >
                    {t(selected ? "Current Plan" : "Select Plan")}
                </button>
            </div>
        </article>
    );
}

function PlanComparison({ plans, ar, t }) {
    const comparison = planComparison(plans);
    if (comparison.plans.length === 0) return null;
    return (
        <section className="management-card p-3 mb-4">
            <h5 className="fw-bold mb-2">{t("Compare plans")}</h5>
            <div className="table-responsive">
                <table className="table management-table">
                    <thead><tr><th scope="col">{t("Plan terms")}</th>{comparison.plans.map(plan => <th scope="col" key={plan.id}>{subscriptionName(plan.name_en, plan.name_ar, ar)}</th>)}</tr></thead>
                    <tbody>
                        <tr><th scope="row">{t("Monthly Price")}</th>{comparison.plans.map(plan => <td key={plan.id}>{formatMoney(plan.monthly_price, ar)}</td>)}</tr>
                        <tr><th scope="row">{t("Commission")}</th>{comparison.plans.map(plan => <td key={plan.id}>{plan.commission_rate}%</td>)}</tr>
                        <tr><th scope="row">{t("Advertising Credit")}</th>{comparison.plans.map(plan => <td key={plan.id}>{formatMoney(plan.advertising_credit, ar)}</td>)}</tr>
                        {comparison.rows.map(row => <tr key={row.key}><th scope="row">{t(row.label)}</th>{row.values.map((value, index) => <td key={comparison.plans[index].id}>{t(value === true ? "Included" : value === false ? "Not included" : "Not listed")}</td>)}</tr>)}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export default function OwnerSubscriptions() {
    const { ar } = useOwnerLanguage();
    const t = value => subscriptionText(ar, value);
    const [now, setNow] = useState(() => Date.now());
    const [showComparison, setShowComparison] = useState(false);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const [options, setOptions] = useState({
        businesses: [],
        plans: [],
    });

    const [businessId, setBusinessId] = useState("");
    const [result, setResult] = useState(emptyResult);

    const [optionsLoading, setOptionsLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);

    const [optionsError, setOptionsError] = useState("");
    const [historyError, setHistoryError] = useState("");

    const [optionsVersion, setOptionsVersion] = useState(0);
    const [historyVersion, setHistoryVersion] = useState(0);

    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [modal, setModal] = useState(null);
    const [notice, setNotice] = useState("");

    const requestIds = useRef(new Map());

    useEffect(() => {
        const controller = new AbortController();

        getSubscriptionOptions(controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                setOptions(data);
                setOptionsLoading(false);
                setOptionsError("");
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setOptionsError(getApiError(error));
                setOptionsLoading(false);
            });

        return () => controller.abort();
    }, [optionsVersion]);

    useEffect(() => {
        if (!businessId) return;

        const controller = new AbortController();

        getSubscriptions(businessId, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                setResult(data);
                setHistoryLoading(false);
                setHistoryError("");
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setHistoryError(getApiError(error));
                setHistoryLoading(false);
            });

        return () => controller.abort();
    }, [businessId, historyVersion]);

    const business = options.businesses.find(
        item => String(item.id) === businessId
    );

    const current = result.current;
    const period = subscriptionPeriodState(current, now);
    const needsRefresh = Boolean(current && period !== "current");

    const statistics = subscriptionStatistics(
        result.history,
        current
    );

    const pagination = paginateHistory(
        filterHistory(result.history, status),
        page
    );

    const loading = optionsLoading || historyLoading;

    function changeBusiness(value) {
        setBusinessId(value);
        setResult(emptyResult);
        setHistoryLoading(Boolean(value));
        setHistoryError("");
        setNotice("");
        setStatus("");
        setPage(1);
        setModal(null);
    }

    function refresh() {
        setOptionsLoading(true);
        setOptionsError("");
        setOptionsVersion(previous => previous + 1);

        if (businessId) {
            setHistoryLoading(true);
            setHistoryError("");
            setHistoryVersion(previous => previous + 1);
        }
    }

    function selectPlan(plan) {
        if (
            loading
            || optionsError
            || historyError
            || needsRefresh
            || subscriptionBlockReason(business, current, plan)
        ) return;

        const key = `${business.id}:${plan.id}`;

        if (!requestIds.current.has(key)) {
            requestIds.current.set(key, crypto.randomUUID());
        }

        setModal({
            mode: "subscribe",
            plan,
            key,
            requestId: requestIds.current.get(key),
        });
    }

    function saved() {
        requestIds.current.delete(modal.key);

        setModal(null);
        setNotice("Subscription activated successfully.");
        setPage(1);
        setStatus("");

        refresh();
    }

    const cards = [
        [
            "Total Subscriptions", "total",
            CreditCard, "green", "Subscription history",
        ],
        [
            "Current Subscription", "active",
            CircleCheck, "gold", "Currently valid subscription",
        ],
        [
            "Expired Subscriptions", "expired",
            Clock, "green", "Recorded expired subscriptions",
        ],
        [
            "Cancelled Subscriptions", "cancelled",
            CircleX, "gold", "Previous cancelled subscriptions",
        ],
    ];

    return (
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>

            <header className="management-header">
                <div>
                    <h1>{t("Subscriptions Management")}</h1>

                    <p>
                        {t("Manage subscription plans for your businesses.")}
                    </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={loading || Boolean(modal)}
                    onClick={refresh}
                >
                    <RotateCcw size={18} />
                    {t("Refresh")}
                </button>
            </header>

            <section className="management-card p-3 mb-4">
                <label
                    htmlFor="subscription-business"
                    className="form-label fw-bold"
                >
                    {t("Select Business")}
                </label>

                <select
                    id="subscription-business"
                    className="form-select"
                    value={businessId}
                    disabled={optionsLoading || Boolean(modal)}
                    onChange={event =>
                        changeBusiness(event.target.value)
                    }
                >
                    <option value="">{t("Choose a business")}</option>

                    {options.businesses.map(item => (
                        <option key={item.id} value={item.id}>
                            {subscriptionName(item.name_en, item.name_ar, ar)}
                        </option>
                    ))}
                </select>

                {!optionsLoading
                    && !optionsError
                    && !options.businesses.length && (
                    <p className="text-muted mt-3 mb-0">
                        {t("No commercial businesses available.")}
                    </p>
                )}
            </section>

            {business && !loading && !optionsError && !canManageSubscription(business) && (
                <div className="alert alert-info">{t("Business must be active and verified.")}</div>
            )}
            {(optionsError || historyError) && (
                <div className="alert alert-danger" role="alert">
                    {t(optionsError || historyError)}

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
                    {t(notice)}
                </div>
            )}

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={
                            !businessId || loading || historyError || optionsError || (key === "active" && needsRefresh)
                                ? null
                                : statistics[key]
                        }
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            <section className="management-card p-4 mb-4">
                <h5 className="fw-bold mb-3">{t("Current Subscription")}</h5>

                {loading ? (
                    <p className="text-muted mb-0" role="status">
                        {t("Loading subscription...")}
                    </p>
                ) : historyError || optionsError ? (
                    <p className="text-muted mb-0">
                        {t("Subscription information is unavailable.")}
                    </p>
                ) : !businessId ? (
                    <p className="text-muted mb-0">
                        {t("Select a business to view its subscription.")}
                    </p>
                ) : current ? (
                    <>
                        <div className="d-flex align-items-center gap-3 mb-3">
                            <h4 className="mb-0">
                                {getPlanName(current, options.plans, ar)}
                            </h4>

                            <StatusBadge status={current.status} ar={ar} />
                        </div>

                        <div className="row g-3">
                            {[
                                ["Monthly Price", formatMoney(current.price, ar)],
                                ["Commission", `${current.commission_rate}%`],
                                ["Started", formatSubscriptionDate(current.starts_at, ar)],
                                ["Expires", formatSubscriptionDate(current.ends_at, ar)],
                            ].map(([label, value]) => (
                                <div key={label} className="col-md-3">
                                    <small className="text-muted">
                                        {t(label)}
                                    </small>

                                    <div className="fw-bold">{value}</div>
                                </div>
                            ))}
                        </div>

                        <div className="small mt-3">{t("Auto Renewal")}: {t(current.auto_renew ? "Enabled" : "Disabled")}</div>
                        {needsRefresh && <div className="alert alert-warning mt-3">{t("Subscription dates have changed or the period has ended. Refresh before selecting another plan.")}</div>}
                        {period === "current" && Number(current.price) > 0 && <p className="small text-muted mt-2">{t("Paid plans cannot be switched until the active period expires.")}</p>}
                        <button
                            type="button"
                            className="management-secondary-btn mt-3"
                            onClick={() => setModal({
                                mode: "details",
                                record: current,
                            })}
                        >
                            <Eye size={16} />
                            {t("View Details")}
                        </button>
                    </>
                ) : (
                    <p className="text-muted mb-0">
                        {t("No active subscription.")}
                    </p>
                )}
            </section>

            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">{t("Available Plans")}</h5>
                <button type="button" className="management-secondary-btn" disabled={optionsLoading || Boolean(optionsError) || !options.plans.length} aria-expanded={showComparison} onClick={() => setShowComparison(value => !value)}>{t(showComparison ? "Hide comparison" : "Compare plans")}</button>
            </div>

            <p className="text-muted">
                {t("Plans cover one month. Activation uses sandbox payments only; no real card is charged.")}
            </p>
            <p className="small text-muted">{t("These are configured plan features, not a guarantee of feature availability.")}</p>

            {!optionsLoading
                && !optionsError
                && !options.plans.length && (
                <div className="management-card p-4 mb-4">
                    {t("No active plans available.")}
                </div>
            )}

            {showComparison && !optionsLoading && !optionsError && <PlanComparison plans={options.plans} ar={ar} t={t}/>}
            <div className="row g-3 mb-4">
                {options.plans.map(plan => (
                    <div
                        className="col-12 col-md-6 col-xl-4"
                        key={plan.id}
                    >
                        <PlanCard
                            plan={plan}
                            business={business}
                            current={current}
                            ar={ar}
                            t={t}
                            disabled={
                                loading
                                || Boolean(optionsError)
                                || Boolean(historyError)
                                || needsRefresh
                            }
                            onSelect={selectPlan}
                        />
                    </div>
                ))}
            </div>

            <section className="management-card">

                <div className="p-3">
                    <h5 className="fw-bold mb-0">
                        {t("Subscription History")}
                    </h5>
                </div>

                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label={t("Filter subscription status")}
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">{t("All Statuses")}</option>

                        {subscriptionStatuses.map(item => (
                            <option key={item} value={item}>
                                {t(formatLabel(item))}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={() => {
                            setStatus("");
                            setPage(1);
                        }}
                    >
                        {t("Reset")}
                    </button>
                </div>

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 5, 6]} className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID",
                                    "Plan",
                                    "Price",
                                    "Commission",
                                    "Start Date",
                                    "End Date",
                                    "Status",
                                    "Actions",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {t(label)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading
                                || historyError
                                || optionsError
                                || !pagination.data.length ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="text-center text-muted py-4"
                                    >
                                        {t(loading
                                            ? "Loading subscriptions..."
                                            : historyError || optionsError
                                                ? "Unable to load subscriptions."
                                                : !businessId ? "Select a business to view its subscription." : "No subscriptions found.")}
                                    </td>
                                </tr>
                            ) : pagination.data.map(record => (
                                <tr key={record.id}>
                                    <td>{record.id}</td>

                                    <td>
                                        {getPlanName(record, options.plans, ar)}
                                    </td>

                                    <td>{formatMoney(record.price, ar)}</td>

                                    <td>{record.commission_rate}%</td>

                                    <td>
                                        {formatSubscriptionDate(record.starts_at, ar)}
                                    </td>

                                    <td>
                                        {formatSubscriptionDate(record.ends_at, ar)}
                                    </td>

                                    <td>
                                        <StatusBadge status={record.status} ar={ar} />
                                        {record.status === "active" && subscriptionPeriodState(record, now) === "ended" && <div className="small text-muted">{t("Period ended")}</div>}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            aria-label={t("View subscription")}
                                            title={t("View subscription")}
                                            onClick={() => setModal({
                                                mode: "details",
                                                record,
                                            })}
                                        >
                                            <Eye size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {!loading && !historyError && !optionsError && pagination.total > 0 && (
                    <div className="management-pagination">
                        <span aria-live="polite">{ar ? `عرض ${pagination.from}–${pagination.to} من ${pagination.total}` : `Showing ${pagination.from}–${pagination.to} of ${pagination.total} subscriptions`}</span>
                        <div className="d-flex align-items-center gap-2">
                            <button type="button" className="management-secondary-btn" disabled={pagination.current_page <= 1} onClick={() => setPage(pagination.current_page-1)}>{t("Previous")}</button>
                            <span>{pagination.current_page}</span>
                            <button type="button" className="management-secondary-btn" disabled={pagination.current_page >= pagination.last_page} onClick={() => setPage(pagination.current_page+1)}>{t("Next")}</button>
                        </div>
                    </div>
                )}
            </section>

            {modal?.mode === "details" && (
                <SubscriptionDetails
                    record={modal.record}
                    plans={options.plans}
                    now={now}
                    ar={ar}
                    t={t}
                    onClose={() => setModal(null)}
                />
            )}

            {modal?.mode === "subscribe" && business && (
                <SubscribeModal
                    business={business}
                    current={current}
                    plan={modal.plan}
                    requestId={modal.requestId}
                    needsRefresh={needsRefresh}
                    ar={ar}
                    t={t}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}
