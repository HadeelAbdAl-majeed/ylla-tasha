import { useRef, useState } from "react";

import ManagementModal from "./ManagementModal";

import {
    personName,
    validateDecision,
    withdrawalLedgerStatus
} from "../../utils/adminWithdrawalRules";

import {
    formatMoney,
    formatDate,
    formatLabel
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

import {
    decideWithdrawal
} from "../../services/adminWithdrawalService";

export default function AdminWithdrawalModal({
    record,
    action,
    sandbox,
    onClose,
    onSuccess
}) {
    const [reason, setReason] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);
    const viewing = action === "view";
    const rejecting = action === "reject";

    const ledger = withdrawalLedgerStatus(record);

    async function submit(event) {
        event.preventDefault();

        if (viewing || lock.current || uncertain) return;

        const validation = validateDecision(
            record,
            sandbox,
            action,
            reason,
            confirmed
        );

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const result = await decideWithdrawal(
                record.id,
                action,
                reason
            );

            const expected = rejecting ? "rejected" : "completed";

            if (
                result?.id !== record.id ||
                result?.status !== expected
            ) {
                setUncertain(true);
                setError("Decision outcome could not be verified. Refresh the records.");
                return;
            }

            onSuccess(expected);
        } catch (requestError) {
            const status = requestError.response?.status;

            if (!status || status >= 500 || [404, 409].includes(status)) {
                setUncertain(true);
            }

            setError(getApiError(
                requestError,
                "Unable to process withdrawal. Refresh the records."
            ));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={viewing
                ? "Withdrawal Details"
                : rejecting
                    ? "Reject Withdrawal"
                    : "Complete Withdrawal"}
            large
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <div className="border rounded p-3 mb-4">
                        <div className="text-muted small">
                            Requested Amount
                        </div>

                        <h3 className="mt-2 mb-0">
                            {formatMoney(record.amount, record.currency)}
                        </h3>
                    </div>

                    <dl className="row">
                        {[
                            ["Withdrawal ID", `#${record.id}`],
                            ["Business", record.business?.name_en],
                            ["Owner", personName(record.business?.owner)],
                            ["Owner Email", record.business?.owner?.email],
                            ["Method", formatLabel(record.method)],
                            ["Status", formatLabel(record.status)],
                            ["Requested At", formatDate(record.created_at)],
                            ["Processed At", formatDate(record.processed_at)],
                            ["Reviewed By", personName(record.reviewer)],
                            ["Ledger Status", formatLabel(ledger)]
                        ].map(([label, value]) => (
                            <div className="col-md-6 mb-3" key={label}>
                                <dt className="small text-muted">{label}</dt>
                                <dd className="fw-semibold text-break">
                                    {value ?? "—"}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    {record.rejection_reason && (
                        <div className="alert alert-warning">
                            <strong>Rejection Reason</strong>
                            <div className="text-break mt-2">
                                {record.rejection_reason}
                            </div>
                        </div>
                    )}

                    {ledger === "review_required" && (
                        <div className="alert alert-danger">
                            Ledger reconciliation is required.
                        </div>
                    )}

                    {!viewing && (
                        <>
                            <div className="alert alert-warning">
                                Sandbox operation. No actual bank or mobile
                                wallet transfer will occur.
                            </div>

                            <p>
                                {rejecting
                                    ? "Rejecting releases the reserved amount without debiting the wallet."
                                    : "Completing records one withdrawal debit and releases the reservation."}
                            </p>

                            {rejecting && (
                                <div className="mb-3">
                                    <label
                                        className="form-label"
                                        htmlFor="withdrawal-reason"
                                    >
                                        Rejection Reason
                                    </label>

                                    <textarea
                                        id="withdrawal-reason"
                                        className="form-control"
                                        rows={4}
                                        maxLength={1000}
                                        required
                                        disabled={busy || uncertain}
                                        value={reason}
                                        onChange={event =>
                                            setReason(event.target.value)}
                                    />

                                    <small className="text-muted">
                                        {reason.length}/1000
                                    </small>
                                </div>
                            )}

                            <div className="form-check">
                                <input
                                    type="checkbox"
                                    id="withdrawal-confirmation"
                                    className="form-check-input"
                                    checked={confirmed}
                                    disabled={busy || uncertain}
                                    onChange={event =>
                                        setConfirmed(event.target.checked)}
                                />

                                <label
                                    className="form-check-label"
                                    htmlFor="withdrawal-confirmation"
                                >
                                    I confirm this withdrawal decision.
                                </label>
                            </div>
                        </>
                    )}

                    {error && (
                        <div className="alert alert-danger mt-3" role="alert">
                            {error}
                        </div>
                    )}

                    {uncertain && (
                        <p className="text-danger small">
                            Close this window and refresh before retrying.
                        </p>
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

                    {!viewing && (
                        <button
                            type="submit"
                            className={`btn ${rejecting ? "btn-danger" : "btn-success"}`}
                            disabled={
                                busy ||
                                uncertain ||
                                Boolean(validateDecision(
                                    record,
                                    sandbox,
                                    action,
                                    reason,
                                    confirmed
                                ))
                            }
                        >
                            {busy
                                ? "Processing..."
                                : rejecting
                                    ? "Reject Withdrawal"
                                    : "Complete Withdrawal"}
                        </button>
                    )}
                </div>
            </form>
        </ManagementModal>
    );
}