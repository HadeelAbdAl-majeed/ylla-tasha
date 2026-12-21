import { useEffect, useState } from "react";

import {
    CreditCard,
    CircleCheck,
    CircleX,
    Clock,
    RotateCcw,
    Search,
    Eye,
    Undo2,
    Ban
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import { getAdminPayments } from "../../services/adminPaymentService";
import { getApiError } from "../../utils/management";

import {
    paymentStatuses,
    paymentTargets,
    paymentMethods,
    paymentProviders,
    emptyPaymentFilters,
    formatLabel,
    formatMoney,
    formatDate,
    paymentTarget,
    payerName,
    badgeColor,
    validateDateRange,
    makePaymentParams
} from "../../utils/adminPaymentRules";

function PaymentBadge({ status }) {
    return (
        <span className={`management-badge ${badgeColor(status)}`}>
            {formatLabel(status)}
        </span>
    );
}

function PaymentDetails({ payment, onClose }) {
    const target = paymentTarget(payment);

    const fields = [
        ["Payment ID", `#${payment.id}`],
        ["Payer", payerName(payment)],
        ["Email", payment.user?.email ?? "—"],
        ["Payment Type", formatLabel(target.type)],
        ["Reference", target.label],
        ["Amount", formatMoney(payment.amount, payment.currency)],
        ["Payment Method", formatLabel(payment.payment_method)],
        ["Provider", formatLabel(payment.provider)],
        ["Status", <PaymentBadge status={payment.status} />],
        ["Created At", formatDate(payment.created_at)],
        ["Paid At", formatDate(payment.paid_at)],
        ["Updated At", formatDate(payment.updated_at)]
    ];

    return (
        <ManagementModal
            title={`Payment #${payment.id}`}
            large
            onClose={onClose}
        >
            <div className="modal-body">
                <h6 className="mb-3">Payment Information</h6>

                <dl className="row">
                    {fields.map(([label, value]) => (
                        <div className="col-md-6 mb-3" key={label}>
                            <dt className="text-muted small">{label}</dt>
                            <dd className="fw-semibold mt-1">{value}</dd>
                        </div>
                    ))}
                </dl>

                <hr />

                <h6>Refund History</h6>

                {!payment.refunds?.length ? (
                    <p className="text-muted">No refund records.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle">
                            <thead>
                                <tr>
                                    <th>Refund ID</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Refunded At</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payment.refunds.map(refund => (
                                    <tr key={refund.id}>
                                        <td>#{refund.id}</td>
                                        <td>
                                            {formatMoney(
                                                refund.amount,
                                                payment.currency
                                            )}
                                        </td>
                                        <td>{formatLabel(refund.status)}</td>
                                        <td>{formatDate(refund.refunded_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="alert alert-light border mb-0">
                    Financial records are read-only.
                    Refunds are managed through a separate workflow.
                </div>
            </div>

            <div className="modal-footer">
                <button
                    type="button"
                    className="management-btn-secondary"
                    onClick={onClose}
                >
                    Close
                </button>
            </div>
        </ManagementModal>
    );
}

function FilterSelect({ label, name, value, options, onChange }) {
    return (
        <div className="col-sm-6 col-lg-3">
            <label className="form-label" htmlFor={`payment-${name}`}>
                {label}
            </label>

            <select
                id={`payment-${name}`}
                className="form-select"
                value={value}
                onChange={event => onChange(name, event.target.value)}
            >
                <option value="">All</option>

                {options.map(option => (
                    <option key={option} value={option}>
                        {formatLabel(option)}
                    </option>
                ))}
            </select>
        </div>
    );
}

export default function AdminPayments() {
    const [filters, setFilters] = useState({ ...emptyPaymentFilters });
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);
    const [delay, setDelay] = useState(0);

    const dateError = validateDateRange(
        filters.date_from,
        filters.date_to
    );

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const data = await getAdminPayments(
                    makePaymentParams(filters, page),
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    const lastPage = data.data?.last_page ?? 1;

                    if (page > lastPage) {
                        setPage(lastPage);
                        return;
                    }

                    setResult(data);
                    setLoading(false);
                }
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setError(
                        getApiError(
                            requestError,
                            "Unable to load payments."
                        )
                    );

                    setLoading(false);
                }
            }
        }, delay);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, delay, dateError]);

    function changeFilter(name, value) {
        const next = { ...filters, [name]: value };

        setFilters(next);
        setPage(1);
        setError("");
        setDelay(name === "search" ? 350 : 0);
        setLoading(!validateDateRange(next.date_from, next.date_to));
    }

    function reset() {
        setFilters({ ...emptyPaymentFilters });
        setPage(1);
        setDelay(0);
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function refresh() {
        setLoading(true);
        setError("");
        setDelay(0);
        setVersion(previous => previous + 1);
    }

    function changePage(nextPage) {
        setLoading(true);
        setError("");
        setDelay(0);
        setPage(nextPage);
    }

    const stats = result?.statistics ?? {};
    const pagination = result?.data;
    const payments = pagination?.data ?? [];
    const blocked = loading || Boolean(error) || Boolean(dateError);

    const cards = [
        ["Total Payments", "total", CreditCard, "green", "All transactions"],
        ["Paid", "paid", CircleCheck, "green", "Fully paid transactions"],
        ["Pending", "pending", Clock, "gold", "Awaiting payment"],
        ["Failed", "failed", CircleX, "gold", "Failed transactions"],
        ["Refunded", "refunded", Undo2, "green", "Fully refunded"],
        ["Partially Refunded", "partially_refunded", Undo2, "gold", "Partial refunds"],
        ["Cancelled", "cancelled", Ban, "gold", "Cancelled transactions"]
    ];

    return (
        <div className="management-page">
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        YLLA-TASHA ADMIN PORTAL
                    </span>

                    <h1>Payments Management</h1>

                    <p>
                        Monitor booking, subscription and advertisement payments.
                    </p>
                </div>
            </header>

            <div className="dashboard-statistics mb-4">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={stats[key] ?? 0}
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            <section className="dashboard-card mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">Payment Filters</h5>

                    <button
                        type="button"
                        className="management-btn-secondary"
                        onClick={reset}
                    >
                        <RotateCcw size={16} /> Reset
                    </button>
                </div>

                <div className="row g-3">
                    <div className="col-12">
                        <label className="form-label" htmlFor="payment-search">
                            Search Payments
                        </label>

                        <div className="input-group">
                            <span className="input-group-text">
                                <Search size={18} />
                            </span>

                            <input
                                id="payment-search"
                                className="form-control"
                                maxLength={200}
                                placeholder="Payment ID, booking number, name or email"
                                value={filters.search}
                                onChange={event =>
                                    changeFilter("search", event.target.value)
                                }
                            />
                        </div>
                    </div>

                    {[
                        ["Status", "status", paymentStatuses],
                        ["Payment Type", "target_type", paymentTargets],
                        ["Method", "payment_method", paymentMethods],
                        ["Provider", "provider", paymentProviders]
                    ].map(([label, name, options]) => (
                        <FilterSelect
                            key={name}
                            label={label}
                            name={name}
                            options={options}
                            value={filters[name]}
                            onChange={changeFilter}
                        />
                    ))}

                    {[
                        ["Created From", "date_from"],
                        ["Created To", "date_to"]
                    ].map(([label, name]) => (
                        <div className="col-md-6" key={name}>
                            <label className="form-label" htmlFor={name}>
                                {label}
                            </label>

                            <input
                                id={name}
                                type="date"
                                className="form-control"
                                value={filters[name]}
                                onChange={event =>
                                    changeFilter(name, event.target.value)
                                }
                            />
                        </div>
                    ))}
                </div>

                {dateError && (
                    <div className="alert alert-warning mt-3 mb-0" role="alert">
                        {dateError}
                    </div>
                )}
            </section>

            <section className="dashboard-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">Payment Records</h5>

                    <button
                        type="button"
                        className="management-btn-secondary"
                        onClick={refresh}
                        disabled={loading || Boolean(dateError)}
                    >
                        <RotateCcw size={16} /> Refresh
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>Payment ID</th>
                                <th>Payer</th>
                                <th>Type</th>
                                <th>Reference</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Provider</th>
                                <th>Status</th>
                                <th>Created At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !payments.length ? (
                                <tr>
                                    <td colSpan={10} className="text-center py-5">
                                        {dateError || (
                                            loading
                                                ? "Loading payments..."
                                                : error
                                                    ? "Unable to load payments."
                                                    : "No payments found."
                                        )}
                                    </td>
                                </tr>
                            ) : payments.map(payment => {
                                const target = paymentTarget(payment);

                                return (
                                    <tr key={payment.id}>
                                        <td className="fw-semibold">#{payment.id}</td>
                                        <td>{payerName(payment)}</td>
                                        <td>{formatLabel(target.type)}</td>
                                        <td>{target.label}</td>
                                        <td>{formatMoney(payment.amount, payment.currency)}</td>
                                        <td>{formatLabel(payment.payment_method)}</td>
                                        <td>{formatLabel(payment.provider)}</td>
                                        <td><PaymentBadge status={payment.status} /></td>
                                        <td>{formatDate(payment.created_at)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="management-btn-secondary"
                                                aria-label={`View payment ${payment.id}`}
                                                onClick={() => setSelected(payment)}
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
                        onChange={changePage}
                        entity="payments"
                    />
                )}
            </section>

            {selected && (
                <PaymentDetails
                    payment={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}