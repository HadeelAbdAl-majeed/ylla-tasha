import { useEffect, useRef, useState } from "react";

import {
    Wallet,
    CircleCheck,
    ArrowLeftRight,
    Eye,
    RotateCcw
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import {
    getEligibleSettlements,
    getSettlements,
    executeSettlement
} from "../../services/adminSettlementService";

import {
    settlementAmounts,
    settlementParams,
    canSettle
} from "../../utils/adminSettlementRules";

import {
    formatMoney,
    formatDate
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

function AmountDetails({ amounts }) {
    return (
        <div className="row g-3 mb-3">
            {[
                ["Collected Payment", amounts?.gross],
                ["Platform Commission", amounts?.commission],
                ["Net Owner Earnings", amounts?.net]
            ].map(([label, value]) => (
                <div className="col-md-4" key={label}>
                    <div className="border rounded p-3 h-100">
                        <div className="text-muted small">{label}</div>
                        <strong className="d-block mt-2">
                            {formatMoney(value)}
                        </strong>
                    </div>
                </div>
            ))}
        </div>
    );
}

function SettlementModal({
    record,
    history,
    sandbox,
    onClose,
    onSuccess
}) {
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);

    const amounts = history
        ? record
        : settlementAmounts(
            record.amount,
            record.booking?.commission_amount
        );

    const bookingNumber = history
        ? record.booking_number
        : record.booking?.booking_number;

    const businessName = history
        ? record.business_name
        : record.booking?.availability_slot?.service?.business?.name_en;

    async function submit(event) {
        event.preventDefault();

        if (
            lock.current ||
            uncertain ||
            !canSettle(record, sandbox, confirmed)
        ) return;

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const result = await executeSettlement(record.booking_id);

            if (result?.settled !== true) {
                setUncertain(true);
                setError("Settlement result could not be verified. Refresh the history.");
                return;
            }

            onSuccess();
        } catch (requestError) {
            const status = requestError.response?.status;

            if (!status || status >= 500 || status === 409 || status === 404) {
                setUncertain(true);
                setError(
                    "The settlement may have changed or its outcome is uncertain. Close this window and refresh the records."
                );
            } else {
                setError(getApiError(
                    requestError,
                    "Unable to execute settlement."
                ));
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={history ? "Settlement Details" : "Confirm Settlement"}
            large
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <dl className="row">
                        {[
                            ["Booking", bookingNumber],
                            ["Business", businessName],
                            ["Payment ID", history ? record.payment_id : record.id],
                            ["Date", formatDate(history
                                ? record.created_at
                                : record.booking?.completed_at)]
                        ].map(([label, value]) => (
                            <div className="col-md-6 mb-3" key={label}>
                                <dt className="small text-muted">{label}</dt>
                                <dd className="fw-semibold">{value ?? "—"}</dd>
                            </div>
                        ))}
                    </dl>

                    <AmountDetails amounts={amounts} />

                    {history && record.status === "review_required" && (
                        <div className="alert alert-warning">
                            Ledger reconciliation is required.
                            Net earnings cannot be verified.
                        </div>
                    )}

                    {!history && (
                        <>
                            <div className="alert alert-warning">
                                Sandbox operation. This records booking revenue
                                and commission in the owner's wallet.
                                No external bank transfer will occur.
                            </div>

                            <div className="form-check">
                                <input
                                    id="confirm-settlement"
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={confirmed}
                                    disabled={busy || uncertain}
                                    onChange={event =>
                                        setConfirmed(event.target.checked)}
                                />

                                <label
                                    className="form-check-label"
                                    htmlFor="confirm-settlement"
                                >
                                    I confirm the collected amount, commission
                                    and net owner earnings.
                                </label>
                            </div>
                        </>
                    )}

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
                        Close
                    </button>

                    {!history && (
                        <button
                            type="submit"
                            className="btn btn-success"
                            disabled={
                                busy || uncertain ||
                                !canSettle(record, sandbox, confirmed)
                            }
                        >
                            {busy ? "Processing..." : "Confirm Settlement"}
                        </button>
                    )}
                </div>
            </form>
        </ManagementModal>
    );
}

export default function AdminSettlements() {
    const [mode, setMode] = useState("eligible");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);

    const history = mode === "history";

    useEffect(() => {
        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const load = history
                    ? getSettlements
                    : getEligibleSettlements;

                const data = await load(
                    settlementParams(search, page),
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
                        "Unable to load settlements."
                    ));

                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [history, search, page, version]);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(value => value + 1);
    }

    function changeMode(nextMode) {
        setMode(nextMode);
        setSearch("");
        setPage(1);
        setSelected(null);
        setResult(null);
        setSuccess("");
        refresh();
    }

    function handleSuccess() {
        changeMode("history");
        setSuccess("Settlement recorded. Review the ledger history.");
    }

    const pagination = result?.data;
    const records = pagination?.data ?? [];
    const stats = result?.statistics ?? {};
    const blocked = loading || Boolean(error);

    return (
        <div className="management-page">
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        YLLA-TASHA ADMIN PORTAL
                    </span>

                    <h1>Settlements Management</h1>

                    <p>
                        Manage booking revenue, platform commissions
                        and owner wallet settlements.
                    </p>
                </div>
            </header>

            <div className="dashboard-statistics mb-4">
                <DashboardStatCard
                    label={history ? "Recorded Settlements" : "Eligible Settlements"}
                    value={blocked ? "—" : (
                        history ? stats.recorded ?? 0 : stats.eligible ?? 0
                    )}
                    icon={history ? CircleCheck : Wallet}
                    color="green"
                    description="Settlement records"
                />
            </div>

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="d-flex flex-wrap gap-2 mb-3">
                    <button
                        className={`btn ${!history ? "btn-success" : "btn-outline-success"}`}
                        aria-pressed={!history}
                        onClick={() => changeMode("eligible")}
                    >
                        <Wallet size={16} /> Eligible Settlements
                    </button>

                    <button
                        className={`btn ${history ? "btn-success" : "btn-outline-success"}`}
                        aria-pressed={history}
                        onClick={() => changeMode("history")}
                    >
                        <ArrowLeftRight size={16} /> Settlement History
                    </button>
                </div>

                {!history && (
                    <div className="alert alert-warning">
                        Only completed, checked-in bookings with eligible
                        online payments are listed. Final eligibility is
                        verified by the server.
                    </div>
                )}

                {!history && result && result.sandbox !== true && (
                    <div className="alert alert-danger">
                        Settlement execution is disabled outside the sandbox.
                    </div>
                )}

                <label htmlFor="settlement-search" className="form-label">
                    Search
                </label>

                <input
                    id="settlement-search"
                    className="form-control"
                    placeholder="Booking number, business or payment ID"
                    maxLength={200}
                    value={search}
                    onChange={event => {
                        setSearch(event.target.value);
                        setPage(1);
                        setSuccess("");
                        refresh();
                    }}
                />

                <div className="d-flex gap-2 mt-3">
                    <button
                        className="management-btn-secondary"
                        onClick={() => {
                            setSearch("");
                            setPage(1);
                            refresh();
                        }}
                    >
                        <RotateCcw size={16} /> Reset
                    </button>

                    <button
                        className="management-btn-secondary"
                        disabled={loading}
                        onClick={refresh}
                    >
                        Refresh
                    </button>
                </div>
            </section>

            <section className="dashboard-card">
                <h5 className="mb-3">
                    {history ? "Settlement Records" : "Eligible Bookings"}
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
                                <th>Booking</th>
                                <th>Business</th>
                                <th>Payment</th>
                                <th>Collected</th>
                                <th>Commission</th>
                                <th>Net Earnings</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !records.length ? (
                                <tr>
                                    <td colSpan={8} className="text-center py-5">
                                        {loading
                                            ? "Loading settlements..."
                                            : error
                                                ? "Unable to load records."
                                                : "No settlements found."}
                                    </td>
                                </tr>
                            ) : records.map(record => {
                                const amounts = history
                                    ? record
                                    : settlementAmounts(
                                        record.amount,
                                        record.booking?.commission_amount
                                    );

                                const status = history
                                    ? record.status
                                    : "eligible";

                                return (
                                    <tr key={record.id}>
                                        <td>
                                            {history
                                                ? record.booking_number
                                                : record.booking?.booking_number}
                                        </td>

                                        <td>
                                            {history
                                                ? record.business_name
                                                : record.booking?.availability_slot?.service?.business?.name_en}
                                        </td>

                                        <td>
                                            #{history ? record.payment_id : record.id}
                                        </td>

                                        <td>{formatMoney(amounts?.gross)}</td>
                                        <td>{formatMoney(amounts?.commission)}</td>
                                        <td>{formatMoney(amounts?.net)}</td>

                                        <td>
                                            <span className={`badge ${
                                                status === "review_required"
                                                    ? "text-bg-warning"
                                                    : "text-bg-success"
                                            }`}>
                                                {status.replaceAll("_", " ")}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className="management-btn-secondary"
                                                disabled={
                                                    !history &&
                                                    !canSettle(
                                                        record,
                                                        result?.sandbox,
                                                        true
                                                    )
                                                }
                                                onClick={() => setSelected(record)}
                                            >
                                                {history
                                                    ? <Eye size={16} />
                                                    : <><Wallet size={16} /> Settle</>}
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
                        entity="settlements"
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {selected && (
                <SettlementModal
                    record={selected}
                    history={history}
                    sandbox={result?.sandbox === true}
                    onSuccess={handleSuccess}
                    onClose={() => {
                        setSelected(null);
                        refresh();
                    }}
                />
            )}
        </div>
    );
}