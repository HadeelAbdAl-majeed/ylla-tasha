import { useEffect, useState } from "react";

import {
    CreditCard,
    CircleCheck,
    Clock,
    Wallet,
    Eye,
    Pencil,
    RotateCcw
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementPagination from "../../components/management/ManagementPagination";
import AdminPlanPricingModal from "../../components/management/AdminPlanPricingModal";
import AdminSubscriptionDetails from "../../components/management/AdminSubscriptionDetails";

import {
    getAdminSubscriptions,
    getAdminSubscriptionPlans
} from "../../services/adminSubscriptionService";

import {
    subscriptionStatuses,
    emptySubscriptionFilters,
    makeSubscriptionParams,
    validateDates,
    subscriptionState,
    subscriptionPaymentState,
    subscriptionBadge
} from "../../utils/adminSubscriptionRules";

import {
    formatMoney,
    formatDate,
    formatLabel
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

function StatusBadge({ status }) {
    return (
        <span className={`badge text-bg-${subscriptionBadge(status)}`}>
            {formatLabel(status)}
        </span>
    );
}

export default function AdminSubscriptions() {
    const [plans, setPlans] = useState([]);
    const [plansLoading, setPlansLoading] = useState(true);
    const [plansError, setPlansError] = useState("");
    const [plansVersion, setPlansVersion] = useState(0);

    const [filters, setFilters] = useState(emptySubscriptionFilters);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);
    const [success, setSuccess] = useState("");
    const [editing, setEditing] = useState(null);
    const [selected, setSelected] = useState(null);
    const [now, setNow] = useState(() => Date.now());

    const dateError = validateDates(
        filters.date_from,
        filters.date_to
    );

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        getAdminSubscriptionPlans(controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                if (!Array.isArray(data)) {
                    throw new Error("Invalid subscription plan response.");
                }

                setPlans(data);
                setPlansLoading(false);
            })
            .catch(requestError => {
                if (controller.signal.aborted) return;

                setPlansError(getApiError(
                    requestError,
                    "Unable to load subscription plans."
                ));

                setPlansLoading(false);
            });

        return () => controller.abort();
    }, [plansVersion]);

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const response = await getAdminSubscriptions(
                    makeSubscriptionParams(filters, page),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                const lastPage = response.data?.last_page ?? 1;

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setResult(response);
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(
                    requestError,
                    "Unable to load subscriptions."
                ));

                setLoading(false);
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, dateError]);

    function refreshPlans() {
        setPlansLoading(true);
        setPlansError("");
        setPlansVersion(previous => previous + 1);
    }

    function refreshSubscriptions() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function changeFilter(key, value) {
        setFilters(previous => ({
            ...previous,
            [key]: value
        }));

        setPage(1);
        refreshSubscriptions();
    }

    function reset() {
        setFilters({ ...emptySubscriptionFilters });
        setPage(1);
        refreshSubscriptions();
    }

    const stats = result?.statistics ?? {};
    const pagination = result?.data;
    const subscriptions = pagination?.data ?? [];
    const blocked = loading || Boolean(error || dateError);

    return (
        <div className="management-page">
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        YLLA-TASHA ADMIN PORTAL
                    </span>

                    <h1>Subscriptions Management</h1>

                    <p>
                        Manage subscription pricing and monitor
                        business subscription records.
                    </p>
                </div>
            </header>

            <div className="dashboard-statistics mb-4">
                {[
                    ["Total Subscriptions", stats.total, CreditCard, "green"],
                    ["Currently Active", stats.active, CircleCheck, "gold"],
                    ["Expired Records", stats.expired, Clock, "green"],
                    ["Cancelled Records", stats.cancelled, Wallet, "gold"]
                ].map(([label, value, Icon, color]) => (
                    <DashboardStatCard
                        key={label}
                        label={label}
                        value={value ?? 0}
                        icon={Icon}
                        color={color}
                        description="Subscription records"
                    />
                ))}
            </div>

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="row g-3">
                    <div className="col-md-4">
                        <small className="text-muted">
                            Gross Subscription Payments
                        </small>

                        <h3 className="mt-2">
                            {stats.gross_payments_jod == null
                                ? "—"
                                : formatMoney(stats.gross_payments_jod)}
                        </h3>

                        <small className="text-muted">
                            Before refunds, JOD payments only
                        </small>
                    </div>

                    <div className="col-md-4">
                        <small className="text-muted">
                            Pending Subscriptions
                        </small>

                        <h3 className="mt-2">{stats.pending ?? "—"}</h3>
                    </div>

                    <div className="col-md-4">
                        <small className="text-muted">
                            Ended Periods Awaiting Status Update
                        </small>

                        <h3 className="mt-2">
                            {stats.elapsed_active ?? "—"}
                        </h3>
                    </div>
                </div>
            </section>

            <section className="dashboard-card mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">Subscription Plans</h5>

                    <button
                        className="management-btn-secondary"
                        disabled={plansLoading}
                        onClick={refreshPlans}
                    >
                        Refresh
                    </button>
                </div>

                {plansError && (
                    <div className="alert alert-danger" role="alert">
                        {plansError}
                    </div>
                )}

                {plansLoading ? (
                    <p className="text-muted">Loading plans...</p>
                ) : !plansError && (
                    <div className="row g-3">
                        {plans.map(plan => (
                            <div
                                className="col-md-6 col-xl-4"
                                key={plan.id}
                            >
                                <div className="border rounded p-4 h-100">
                                    <div className="d-flex justify-content-between gap-2">
                                        <CreditCard size={24} />

                                        <StatusBadge
                                            status={plan.is_active ? "active" : "inactive"}
                                        />
                                    </div>

                                    <h5 className="mt-3">
                                        {plan.name_en}
                                    </h5>

                                    <p className="text-muted">
                                        {plan.description_en}
                                    </p>

                                    <h3>
                                        {formatMoney(plan.monthly_price)}
                                    </h3>

                                    <small className="text-muted">
                                        Per month
                                    </small>

                                    <hr />

                                    <p>
                                        Commission:{" "}
                                        <strong>{plan.commission_rate}%</strong>
                                    </p>

                                    <p>
                                        Advertising Credit:{" "}
                                        <strong>
                                            {formatMoney(plan.advertising_credit)}
                                        </strong>
                                    </p>

                                    <button
                                        className="management-btn-secondary w-100"
                                        onClick={() => setEditing(plan)}
                                    >
                                        <Pencil size={16} /> Edit Pricing
                                    </button>
                                </div>
                            </div>
                        ))}

                        {!plans.length && (
                            <p className="text-muted">
                                No subscription plans found.
                            </p>
                        )}
                    </div>
                )}
            </section>

            <section className="dashboard-card mb-4">
                <h5 className="mb-3">Filter Subscriptions</h5>

                <div className="row g-3">
                    <div className="col-lg-4">
                        <label
                            htmlFor="subscription-search"
                            className="form-label"
                        >
                            Search
                        </label>

                        <input
                            id="subscription-search"
                            className="form-control"
                            placeholder="Business, owner, plan or ID"
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)}
                        />
                    </div>

                    <div className="col-lg-4">
                        <label
                            htmlFor="subscription-status"
                            className="form-label"
                        >
                            Recorded Status
                        </label>

                        <select
                            id="subscription-status"
                            className="form-select"
                            value={filters.status}
                            onChange={event =>
                                changeFilter("status", event.target.value)}
                        >
                            <option value="">All Statuses</option>

                            {subscriptionStatuses.map(status => (
                                <option value={status} key={status}>
                                    {formatLabel(status)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="col-lg-4">
                        <label
                            htmlFor="subscription-plan"
                            className="form-label"
                        >
                            Subscription Plan
                        </label>

                        <select
                            id="subscription-plan"
                            className="form-select"
                            value={filters.plan_id}
                            disabled={plansLoading || Boolean(plansError)}
                            onChange={event =>
                                changeFilter("plan_id", event.target.value)}
                        >
                            <option value="">All Plans</option>

                            {plans.map(plan => (
                                <option value={plan.id} key={plan.id}>
                                    {plan.name_en}
                                </option>
                            ))}
                        </select>
                    </div>

                    {[
                        ["date_from", "Start Date From"],
                        ["date_to", "Start Date To"]
                    ].map(([key, label]) => (
                        <div className="col-md-4" key={key}>
                            <label
                                htmlFor={`subscription-${key}`}
                                className="form-label"
                            >
                                {label}
                            </label>

                            <input
                                id={`subscription-${key}`}
                                type="date"
                                className="form-control"
                                value={filters[key]}
                                onChange={event =>
                                    changeFilter(key, event.target.value)}
                            />
                        </div>
                    ))}

                    <div className="col-md-4 d-flex align-items-end gap-2">
                        <button
                            className="management-btn-secondary"
                            onClick={reset}
                        >
                            <RotateCcw size={16} /> Reset
                        </button>

                        <button
                            className="management-btn-secondary"
                            disabled={Boolean(dateError)}
                            onClick={refreshSubscriptions}
                        >
                            Refresh
                        </button>
                    </div>
                </div>

                {dateError && (
                    <div className="text-danger mt-3" role="alert">
                        {dateError}
                    </div>
                )}
            </section>

            <section className="dashboard-card">
                <h5 className="mb-3">Business Subscriptions</h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Business</th>
                                <th>Plan</th>
                                <th>Price</th>
                                <th>Commission</th>
                                <th>Start Date</th>
                                <th>End Date</th>
                                <th>Status</th>
                                <th>Payment</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !subscriptions.length ? (
                                <tr>
                                    <td
                                        colSpan={10}
                                        className="text-center py-5"
                                    >
                                        {dateError
                                            ? "Correct the date filters."
                                            : loading
                                                ? "Loading subscriptions..."
                                                : error
                                                    ? "Unable to load records."
                                                    : "No subscriptions found."}
                                    </td>
                                </tr>
                            ) : subscriptions.map(s => {
                                const state = subscriptionState(s, now);

                                return (
                                    <tr key={s.id}>
                                        <td>#{s.id}</td>
                                        <td>{s.business?.name_en ?? "—"}</td>
                                        <td>{s.subscription_plan?.name_en ?? "—"}</td>
                                        <td>{formatMoney(s.price)}</td>
                                        <td>{s.commission_rate}%</td>
                                        <td>{formatDate(s.starts_at)}</td>
                                        <td>{formatDate(s.ends_at)}</td>

                                        <td>
                                            <StatusBadge status={state} />

                                            {state !== s.status && (
                                                <small className="d-block text-muted">
                                                    Recorded: {formatLabel(s.status)}
                                                </small>
                                            )}
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={subscriptionPaymentState(s)}
                                            />
                                        </td>

                                        <td>
                                            <button
                                                className="management-btn-secondary"
                                                aria-label={`View subscription ${s.id}`}
                                                onClick={() => setSelected(s)}
                                            >
                                                <Eye size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {!blocked && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        entity="subscriptions"
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {editing && (
                <AdminPlanPricingModal
                    plan={editing}
                    onClose={() => {
                        setEditing(null);
                        refreshPlans();
                    }}
                    onSuccess={() => {
                        setEditing(null);
                        setSuccess("Subscription pricing updated successfully.");
                        refreshPlans();
                        refreshSubscriptions();
                    }}
                />
            )}

            {selected && (
                <AdminSubscriptionDetails
                    subscription={selected}
                    now={now}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}