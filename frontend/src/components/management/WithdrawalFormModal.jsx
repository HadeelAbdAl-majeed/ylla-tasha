import { useRef, useState } from "react";

import ManagementModal from "./ManagementModal";

import {
    withdrawalMethods,
    validateWithdrawal,
    formatLabel,
    formatMoney,
} from "../../utils/ownerFinanceRules";

import {
    createWithdrawal,
} from "../../services/ownerFinanceService";

import { getApiError } from "../../utils/management";

export default function WithdrawalFormModal({
    business,
    wallet,
    onClose,
    onSaved,
}) {
    const [form, setForm] = useState({
        amount: "",
        method: "",
    });

    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);

    function change(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,
        }));

        setConfirmed(false);
        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current || !confirmed || uncertain) return;

        const validation = validateWithdrawal(
            form,
            business,
            wallet
        );

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            await createWithdrawal(business.id, form);

            onSaved();
        } catch (requestError) {
            const status = requestError.response?.status;

            if (!status || status >= 500) {
                setUncertain(true);

                setError(
                    "The request outcome is uncertain. "
                    + "Close this form and refresh your withdrawal "
                    + "history before submitting another request."
                );
            } else {
                setError(getApiError(requestError));
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title="Request Withdrawal"
            onClose={onClose}
            busy={busy}
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">

                        <div className="alert alert-warning">
                            Sandbox withdrawal only.
                            No real funds will be transferred.
                        </div>

                        {error && (
                            <div
                                className="alert alert-danger"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}

                        <div className="management-detail-row">
                            <strong>Business</strong>
                            <span>{business.name_en}</span>
                        </div>

                        <div className="management-detail-row">
                            <strong>Available Balance</strong>
                            <span>
                                {formatMoney(wallet.available)}
                            </span>
                        </div>

                        <fieldset
                            disabled={busy || uncertain}
                            className="mt-4"
                        >
                            <div className="mb-3">
                                <label
                                    htmlFor="withdrawal-amount"
                                    className="form-label"
                                >
                                    Amount (JOD) *
                                </label>

                                <input
                                    id="withdrawal-amount"
                                    name="amount"
                                    type="text"
                                    inputMode="decimal"
                                    className="form-control"
                                    value={form.amount}
                                    onChange={change}
                                    maxLength={13}
                                    placeholder="0.000"
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="withdrawal-method"
                                    className="form-label"
                                >
                                    Withdrawal Method *
                                </label>

                                <select
                                    id="withdrawal-method"
                                    name="method"
                                    className="form-select"
                                    value={form.method}
                                    onChange={change}
                                    required
                                >
                                    <option value="">
                                        Select a method
                                    </option>

                                    {withdrawalMethods.map(method => (
                                        <option
                                            key={method}
                                            value={method}
                                        >
                                            {formatLabel(method)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="management-detail-row">
                                <strong>Requested Amount</strong>
                                <span>{formatMoney(form.amount)}</span>
                            </div>

                            <p className="small text-muted mt-3">
                                The requested amount will be reserved
                                until an administrator processes
                                your request.
                            </p>

                            <div className="form-check mt-3">
                                <input
                                    id="confirm-withdrawal"
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={confirmed}
                                    onChange={event =>
                                        setConfirmed(event.target.checked)
                                    }
                                />

                                <label
                                    htmlFor="confirm-withdrawal"
                                    className="form-check-label"
                                >
                                    I confirm this withdrawal request.
                                </label>
                            </div>
                        </fieldset>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >
                            Close
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || !confirmed || uncertain}
                        >
                            {busy ? "Submitting..." : "Submit Request"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}