import { useEffect, useRef, useState } from "react";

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
import ManagementPagination from "../../components/management/ManagementPagination";

import {
    getSubscriptionOptions,
    getSubscriptions,
    subscribe,
} from "../../services/ownerSubscriptionService";

import {
    subscriptionStatuses,
    subscriptionBlockReason,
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

function StatusBadge({ status }) {
    const colors = {
        active: "success",
        pending: "warning",
        expired: "secondary",
        cancelled: "danger",
    };

    return (
        <span className={`badge text-bg-${colors[status] ?? "secondary"}`}>
            {formatLabel(status)}
        </span>
    );
}

function FeatureList({ features }) {
    const items = enabledFeatures(features);

    return items.length ? (
        <div className="d-grid gap-2">
            {items.map(feature => (
                <div
                    key={feature}
                    className="d-flex align-items-center gap-2"
                >
                    <Check size={16} color="#197653" />
                    <span>{feature}</span>
                </div>
            ))}
        </div>
    ) : (
        <p className="text-muted mb-0">
            No additional features listed.
        </p>
    );
}

function SubscriptionDetails({ record, plans, onClose }) {
    const details = [
        ["Subscription ID", record.id],
        ["Plan", getPlanName(record, plans)],
        ["Price", formatMoney(record.price)],
        ["Commission", `${record.commission_rate}%`],
        ["Start Date", formatSubscriptionDate(record.starts_at)],
        ["End Date", formatSubscriptionDate(record.ends_at)],
        ["Auto Renewal", record.auto_renew ? "Enabled" : "Disabled"],
    ];

    return (
        <ManagementModal
            title="Subscription Details"
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        <div className="mb-3">
                            <StatusBadge status={record.status} />
                        </div>

                        {details.map(([label, value]) => (
                            <div
                                key={label}
                                className="management-detail-row"
                            >
                                <strong>{label}</strong>
                                <span>{value}</span>
                            </div>
                        ))}

                        <hr />

                        <h6 className="fw-bold mb-3">
                            Subscription Features
                        </h6>

                        <FeatureList
                            features={record.features_snapshot}
                        />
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

function SubscribeModal({
    business,
    current,
    plan,
    requestId,
    onClose,
    onSaved,
}) {
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);

    const blocked = subscriptionBlockReason(
        business,
        current,
        plan
    );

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
            title="Confirm Subscription"
            onClose={onClose}
            busy={busy}
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <div className="alert alert-warning">
                            Sandbox environment only.
                            No real card payment will be processed.
                        </div>

                        {[
                            ["Business", business.name_en],
                            ["Plan", plan.name_en],
                            ["Monthly Price", formatMoney(plan.monthly_price)],
                            ["Commission", `${plan.commission_rate}%`],
                            ["Duration", "One month"],
                            ["Auto Renewal", "Disabled"],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="management-detail-row"
                            >
                                <strong>{label}</strong>
                                <span>{value}</span>
                            </div>
                        ))}

                        {current && Number(current.price) === 0 && (
                            <p className="small text-muted mt-3">
                                Your current free subscription will be
                                replaced when the new plan is activated.
                            </p>
                        )}

                        {blocked && (
                            <div className="alert alert-warning mt-3">
                                {blocked}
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
                                I confirm the selected plan and its terms.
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
                            disabled={busy || !confirmed || Boolean(blocked)}
                        >
                            {busy ? "Processing..." : "Confirm Subscription"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function PlanCard({ plan, business, current, disabled, onSelect }) {
    const reason = subscriptionBlockReason(
        business,
        current,
        plan
    );

    const selected = current
        && String(current.subscription_plan_id) === String(plan.id);

    return (
        <article className="management-card h-100 p-4 d-flex flex-column">

            <div className="d-flex justify-content-between align-items-center mb-3">
                <Package size={25} color="#197653" />

                {selected && (
                    <span className="badge text-bg-success">
                        Current Plan
                    </span>
                )}
            </div>

            <h4 className="fw-bold">{plan.name_en}</h4>

            <h3 className="fw-bold mt-2" style={{ color: "#197653" }}>
                {formatMoney(plan.monthly_price)}
            </h3>

            <span className="text-muted">Per month</span>

            <p className="mt-3">
                {plan.description_en}
            </p>

            <div className="management-detail-row">
                <strong>Commission</strong>
                <span>{plan.commission_rate}%</span>
            </div>

            <div className="management-detail-row">
                <strong>Advertising Credit</strong>
                <span>{formatMoney(plan.advertising_credit)}</span>
            </div>

            <hr />

            <div className="mb-4">
                <FeatureList features={plan.features} />
            </div>

            <div className="mt-auto">
                {reason && (
                    <p className="small text-muted">{reason}</p>
                )}

                <button
                    type="button"
                    className="management-primary-btn w-100"
                    disabled={disabled || Boolean(reason)}
                    onClick={() => onSelect(plan)}
                >
                    {selected ? "Current Plan" : "Select Plan"}
                </button>
            </div>
        </article>
    );
}

export default function OwnerSubscriptions() {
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
        <div className="management-page">

            <header className="management-header">
                <div>
                    <h1>Subscriptions Management</h1>

                    <p>
                        Manage subscription plans for your businesses.
                    </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={loading}
                    onClick={refresh}
                >
                    <RotateCcw size={18} />
                    Refresh
                </button>
            </header>

            <section className="management-card p-3 mb-4">
                <label
                    htmlFor="subscription-business"
                    className="form-label fw-bold"
                >
                    Select Business
                </label>

                <select
                    id="subscription-business"
                    className="form-select"
                    value={businessId}
                    disabled={optionsLoading}
                    onChange={event =>
                        changeBusiness(event.target.value)
                    }
                >
                    <option value="">Choose a business</option>

                    {options.businesses.map(item => (
                        <option key={item.id} value={item.id}>
                            {item.name_en}
                        </option>
                    ))}
                </select>

                {!optionsLoading
                    && !optionsError
                    && !options.businesses.length && (
                    <p className="text-muted mt-3 mb-0">
                        No commercial businesses available.
                    </p>
                )}
            </section>

            {(optionsError || historyError) && (
                <div className="alert alert-danger" role="alert">
                    {optionsError || historyError}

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

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={
                            !businessId || loading || historyError
                                ? null
                                : statistics[key]
                        }
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            <section className="management-card p-4 mb-4">
                <h5 className="fw-bold mb-3">Current Subscription</h5>

                {loading ? (
                    <p className="text-muted mb-0" role="status">
                        Loading subscription...
                    </p>
                ) : historyError || optionsError ? (
                    <p className="text-muted mb-0">
                        Subscription information is unavailable.
                    </p>
                ) : !businessId ? (
                    <p className="text-muted mb-0">
                        Select a business to view its subscription.
                    </p>
                ) : current ? (
                    <>
                        <div className="d-flex align-items-center gap-3 mb-3">
                            <h4 className="mb-0">
                                {getPlanName(current, options.plans)}
                            </h4>

                            <StatusBadge status={current.status} />
                        </div>

                        <div className="row g-3">
                            {[
                                ["Monthly Price", formatMoney(current.price)],
                                ["Commission", `${current.commission_rate}%`],
                                ["Started", formatSubscriptionDate(current.starts_at)],
                                ["Expires", formatSubscriptionDate(current.ends_at)],
                            ].map(([label, value]) => (
                                <div key={label} className="col-md-3">
                                    <small className="text-muted">
                                        {label}
                                    </small>

                                    <div className="fw-bold">{value}</div>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            className="management-secondary-btn mt-3"
                            onClick={() => setModal({
                                mode: "details",
                                record: current,
                            })}
                        >
                            <Eye size={16} />
                            View Details
                        </button>
                    </>
                ) : (
                    <p className="text-muted mb-0">
                        No active subscription.
                    </p>
                )}
            </section>

            <h5 className="fw-bold mb-3">Available Plans</h5>

            <p className="text-muted">
                Plans are billed monthly. Subscription activation
                currently uses sandbox payments only.
            </p>

            {!optionsLoading
                && !optionsError
                && !options.plans.length && (
                <div className="management-card p-4 mb-4">
                    No active plans available.
                </div>
            )}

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
                            disabled={
                                loading
                                || Boolean(optionsError)
                                || Boolean(historyError)
                            }
                            onSelect={selectPlan}
                        />
                    </div>
                ))}
            </div>

            <section className="management-card">

                <div className="p-3">
                    <h5 className="fw-bold mb-0">
                        Subscription History
                    </h5>
                </div>

                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label="Filter subscription status"
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Statuses</option>

                        {subscriptionStatuses.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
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
                        Reset
                    </button>
                </div>

                <div className="table-responsive">
                    <table className="table management-table">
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
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading
                                || historyError
                                || !pagination.data.length ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="text-center text-muted py-4"
                                    >
                                        {loading
                                            ? "Loading subscriptions..."
                                            : historyError
                                                ? "Unable to load subscriptions."
                                                : "No subscriptions found."}
                                    </td>
                                </tr>
                            ) : pagination.data.map(record => (
                                <tr key={record.id}>
                                    <td>{record.id}</td>

                                    <td>
                                        {getPlanName(record, options.plans)}
                                    </td>

                                    <td>{formatMoney(record.price)}</td>

                                    <td>{record.commission_rate}%</td>

                                    <td>
                                        {formatSubscriptionDate(record.starts_at)}
                                    </td>

                                    <td>
                                        {formatSubscriptionDate(record.ends_at)}
                                    </td>

                                    <td>
                                        <StatusBadge status={record.status} />
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            aria-label="View subscription"
                                            title="View subscription"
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
                    </table>
                </div>

                {!loading && !historyError && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        onChange={setPage}
                        entity="subscriptions"
                    />
                )}
            </section>

            {modal?.mode === "details" && (
                <SubscriptionDetails
                    record={modal.record}
                    plans={options.plans}
                    onClose={() => setModal(null)}
                />
            )}

            {modal?.mode === "subscribe" && business && (
                <SubscribeModal
                    business={business}
                    current={current}
                    plan={modal.plan}
                    requestId={modal.requestId}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}