import { useEffect, useRef, useState } from "react";

import {
    Undo2,
    CircleCheck,
    Clock,
    CircleX,
    RotateCcw,
    Eye,
    CreditCard
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import {
    getRefunds,
    getRefundablePayments,
    executeRefund
} from "../../services/adminRefundService";

import {
    refundStatuses,
    emptyRefundFilters,
    makeRefundParams,
    makeRefundPayload,
    validateRefundReason,
    refundBadgeColor,
    processorName,
    canSubmitRefund
} from "../../utils/adminRefundRules";

import {
    formatMoney,
    formatDate,
    formatLabel,
    payerName,
    validateDateRange
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

function RefundBadge({ status }) {
    return (
        <span className={`management-badge ${refundBadgeColor(status)}`}>
            {formatLabel(status)}
        </span>
    );
}

function DetailRows({ fields }) {
    return (
        <dl className="row mb-0">
            {fields.map(([label, value]) => (
                <div className="col-md-6 mb-3" key={label}>
                    <dt className="text-muted small">{label}</dt>
                    <dd className="fw-semibold mt-1 text-break">
                        {value ?? "—"}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

function RefundDetails({ refund, onClose }) {
    const payment = refund.payment;

    return (
        <ManagementModal
            title={`Refund #${refund.id}`}
            large
            onClose={onClose}
        >
            <div className="modal-body">
                <DetailRows fields={[
                    ["Refund ID", `#${refund.id}`],
                    ["Payment ID", `#${refund.payment_id}`],
                    ["Customer", payerName(payment)],
                    ["Email", payment?.user?.email],
                    ["Booking", payment?.booking?.booking_number],
                    ["Original Payment", formatMoney(payment?.amount, payment?.currency ?? "Unknown")],
                    ["Refund Amount", formatMoney(refund.amount, payment?.currency ?? "Unknown")],
                    ["Status", <RefundBadge status={refund.status} />],
                    ["Processed By", processorName(refund)],
                    ["Created At", formatDate(refund.created_at)],
                    ["Refunded At", formatDate(refund.refunded_at)]
                ]} />

                <hr />

                <h6>Refund Reason</h6>

                <p className="text-break mb-0">
                    {refund.reason || "—"}
                </p>
            </div>

            <div className="modal-footer">
                <button
                    className="management-btn-secondary"
                    onClick={onClose}
                >
                    Close
                </button>
            </div>
        </ManagementModal>
    );
}

function RefundForm({ payment, sandbox, onClose, onSuccess }) {
    const [reason, setReason] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);

    async function submit(event) {
        event.preventDefault();

        if (lock.current || uncertain) return;

        const validation = validateRefundReason(reason);

        if (validation) {
            setError(validation);
            return;
        }

        if (!canSubmitRefund(payment, sandbox, confirmed, reason)) {
            setError("Refund conditions are not satisfied.");
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const refund = await executeRefund(
                payment.booking_id,
                makeRefundPayload(reason)
            );

            onSuccess(refund);
        } catch (requestError) {
            const status = requestError.response?.status;

            if (!status || status >= 500) {
                setUncertain(true);
                setError(
                    "The outcome could not be confirmed. Close this window and refresh the refund history before taking further action."
                );
            } else if (status === 409 || status === 404) {
                setUncertain(true);
                setError(
                    "This payment is no longer eligible. Close this window and refresh the records."
                );
            } else {
                setError(getApiError(
                    requestError,
                    "Unable to process refund."
                ));
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title="Confirm Booking Refund"
            large
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <div className="alert alert-warning">
                        <strong>Sandbox financial operation</strong>

                        <p className="mb-0 mt-2">
                            This action refunds the collected payment,
                            cancels the booking and invalidates its check-in token.
                            No real bank transfer will occur.
                        </p>
                    </div>

                    <DetailRows fields={[
                        ["Payment", `#${payment.id}`],
                        ["Booking", payment.booking?.booking_number],
                        ["Customer", payerName(payment)],
                        ["Refund Amount", formatMoney(payment.amount, payment.currency)],
                        ["Scheduled At", formatDate(payment.booking?.availability_slot?.starts_at)]
                    ]} />

                    <label className="form-label" htmlFor="refund-reason">
                        Refund Reason *
                    </label>

                    <textarea
                        id="refund-reason"
                        className="form-control"
                        rows={4}
                        maxLength={1000}
                        required
                        disabled={busy || uncertain}
                        value={reason}
                        onChange={event => setReason(event.target.value)}
                    />

                    <div className="text-muted small text-end mt-1">
                        {reason.length}/1000
                    </div>

                    <div className="form-check mt-3">
                        <input
                            id="confirm-refund"
                            type="checkbox"
                            className="form-check-input"
                            checked={confirmed}
                            disabled={busy || uncertain}
                            onChange={event => setConfirmed(event.target.checked)}
                        />

                        <label
                            className="form-check-label"
                            htmlFor="confirm-refund"
                        >
                            I confirm the refund amount and booking cancellation.
                        </label>
                    </div>

                    {error && (
                        <div className="alert alert-danger mt-3" role="alert">
                            {error}
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button
                        type="button"
                        className="management-btn-secondary"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="btn btn-danger"
                        disabled={
                            busy || uncertain ||
                            !canSubmitRefund(payment, sandbox, confirmed, reason)
                        }
                    >
                        {busy ? "Processing..." : "Confirm Refund"}
                    </button>
                </div>
            </form>
        </ManagementModal>
    );
}

export default function AdminRefunds() {
    const [mode, setMode] = useState("history");
    const [filters, setFilters] = useState({ ...emptyRefundFilters });
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);

    const dateError = mode === "history"
        ? validateDateRange(filters.date_from, filters.date_to)
        : "";

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const data = mode === "history"
                    ? await getRefunds(
                        makeRefundParams(filters, page),
                        controller.signal
                    )
                    : await getRefundablePayments(
                        { page, search: filters.search.trim() },
                        controller.signal
                    );

                if (controller.signal.aborted) return;

                if (page > (data.data?.last_page ?? 1)) {
                    setPage(data.data.last_page);
                    return;
                }

                setResult(data);
                setLoading(false);
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setError(getApiError(
                        requestError,
                        "Unable to load refund records."
                    ));
                    setLoading(false);
                }
            }
        }, 300);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [mode, filters, page, version, dateError]);

    function refresh() {
        setError("");
        setLoading(true);
        setVersion(value => value + 1);
    }

    function changeMode(nextMode) {
        setMode(nextMode);
        setFilters({ ...emptyRefundFilters });
        setPage(1);
        setResult(null);
        setSelected(null);
        setSuccess("");
        refresh();
    }

    function changeFilter(name, value) {
        const next = { ...filters, [name]: value };

        setFilters(next);
        setPage(1);
        setError("");
        setSuccess("");
        setLoading(
            mode !== "history" ||
            !validateDateRange(next.date_from, next.date_to)
        );
    }

    function reset() {
        setFilters({ ...emptyRefundFilters });
        setPage(1);
        setSuccess("");
        refresh();
    }

    function handleSuccess(refund) {
        changeMode("history");
        setSuccess(`Refund #${refund.id} recorded successfully.`);
    }

    const history = mode === "history";
    const stats = result?.statistics ?? {};
    const pagination = result?.data;
    const records = pagination?.data ?? [];
    const blocked = loading || Boolean(error) || Boolean(dateError);

    return (
        <div className="management-page">
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        YLLA-TASHA ADMIN PORTAL
                    </span>

                    <h1>Refunds Management</h1>

                    <p>
                        Review refund history and manage eligible booking refunds.
                    </p>
                </div>
            </header>

            {history && (
                <div className="dashboard-statistics mb-4">
                    {[
                        ["Total Refunds", "total", Undo2, "green"],
                        ["Refunded", "refunded", CircleCheck, "green"],
                        ["Pending", "pending", Clock, "gold"],
                        ["Processing", "processing", Clock, "gold"],
                        ["Failed", "failed", CircleX, "gold"],
                        ["Rejected", "rejected", CircleX, "gold"]
                    ].map(([label, key, Icon, color]) => (
                        <DashboardStatCard
                            key={key}
                            label={label}
                            value={stats[key] ?? 0}
                            icon={Icon}
                            color={color}
                            description="Refund records"
                        />
                    ))}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="d-flex flex-wrap gap-2 mb-4">
                    <button
                        className={`btn ${history ? "btn-success" : "btn-outline-success"}`}
                        onClick={() => changeMode("history")}
                        aria-pressed={history}
                    >
                        <Undo2 size={16} /> Refund History
                    </button>

                    <button
                        className={`btn ${!history ? "btn-success" : "btn-outline-success"}`}
                        onClick={() => changeMode("eligible")}
                        aria-pressed={!history}
                    >
                        <CreditCard size={16} /> Eligible Payments
                    </button>
                </div>

                {!history && (
                    <div className="alert alert-warning">
                        Only eligible sandbox booking payments are listed.
                        Final eligibility is checked again by the server.
                    </div>
                )}

                {!history && result && result.sandbox !== true && (
                    <div className="alert alert-danger">
                        Refund execution is disabled outside the sandbox.
                    </div>
                )}

                <div className="row g-3">
                    <div className="col-12">
                        <label className="form-label" htmlFor="refund-search">
                            Search
                        </label>

                        <input
                            id="refund-search"
                            className="form-control"
                            maxLength={200}
                            placeholder="Payment ID, booking number, customer or email"
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    {history && (
                        <>
                            <div className="col-md-4">
                                <label className="form-label" htmlFor="refund-status">
                                    Status
                                </label>

                                <select
                                    id="refund-status"
                                    className="form-select"
                                    value={filters.status}
                                    onChange={event =>
                                        changeFilter("status", event.target.value)
                                    }
                                >
                                    <option value="">All Statuses</option>

                                    {refundStatuses.map(status => (
                                        <option key={status} value={status}>
                                            {formatLabel(status)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {[
                                ["Created From", "date_from"],
                                ["Created To", "date_to"]
                            ].map(([label, key]) => (
                                <div className="col-md-4" key={key}>
                                    <label className="form-label" htmlFor={key}>
                                        {label}
                                    </label>

                                    <input
                                        id={key}
                                        type="date"
                                        className="form-control"
                                        value={filters[key]}
                                        onChange={event =>
                                            changeFilter(key, event.target.value)
                                        }
                                    />
                                </div>
                            ))}
                        </>
                    )}
                </div>

                {dateError && (
                    <div className="alert alert-warning mt-3">
                        {dateError}
                    </div>
                )}

                <div className="d-flex gap-2 mt-3">
                    <button
                        className="management-btn-secondary"
                        onClick={reset}
                    >
                        <RotateCcw size={16} /> Reset
                    </button>

                    <button
                        className="management-btn-secondary"
                        onClick={refresh}
                        disabled={loading || Boolean(dateError)}
                    >
                        Refresh
                    </button>
                </div>
            </section>

            <section className="dashboard-card">
                <h5 className="mb-3">
                    {history ? "Refund Records" : "Eligible Booking Payments"}
                </h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>{history ? "Refund ID" : "Payment ID"}</th>
                                <th>Booking</th>
                                <th>Customer</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>{history ? "Processed By" : "Scheduled At"}</th>
                                <th>{history ? "Refunded At" : "Paid At"}</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !records.length ? (
                                <tr>
                                    <td colSpan={8} className="text-center py-5">
                                        {dateError || (
                                            loading
                                                ? "Loading records..."
                                                : error
                                                    ? "Unable to load records."
                                                    : "No records found."
                                        )}
                                    </td>
                                </tr>
                            ) : records.map(record => {
                                const payment = history
                                    ? record.payment
                                    : record;

                                return (
                                    <tr key={record.id}>
                                        <td>#{record.id}</td>

                                        <td>
                                            {payment?.booking?.booking_number ?? "—"}
                                        </td>

                                        <td>{payerName(payment)}</td>

                                        <td>
                                            {formatMoney(
                                                record.amount,
                                                payment?.currency ?? "Unknown"
                                            )}
                                        </td>

                                        <td>
                                            {history
                                                ? <RefundBadge status={record.status} />
                                                : formatLabel(record.status)}
                                        </td>

                                        <td>
                                            {history
                                                ? processorName(record)
                                                : formatDate(payment.booking?.availability_slot?.starts_at)}
                                        </td>

                                        <td>
                                            {formatDate(
                                                history
                                                    ? record.refunded_at
                                                    : payment.paid_at
                                            )}
                                        </td>

                                        <td>
                                            <button
                                                className="management-btn-secondary"
                                                disabled={!history && result?.sandbox !== true}
                                                onClick={() => setSelected(record)}
                                                aria-label={history
                                                    ? `View refund ${record.id}`
                                                    : `Refund payment ${record.id}`}
                                            >
                                                {history
                                                    ? <Eye size={16} />
                                                    : <><Undo2 size={16} /> Refund</>}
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
                        entity={history ? "refunds" : "payments"}
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {selected && (
                history ? (
                    <RefundDetails
                        refund={selected}
                        onClose={() => setSelected(null)}
                    />
                ) : (
                    <RefundForm
                        payment={selected}
                        sandbox={result?.sandbox === true}
                        onSuccess={handleSuccess}
                        onClose={() => {
                            setSelected(null);
                            refresh();
                        }}
                    />
                )
            )}
        </div>
    );
}