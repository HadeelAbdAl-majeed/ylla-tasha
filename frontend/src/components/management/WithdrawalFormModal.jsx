import { useRef, useState } from "react";

import ManagementModal from "./ManagementModal";
import { financeName } from "../../utils/ownerFinancePresentation";

import {
    withdrawalMethods,
    validateWithdrawal,
    formatLabel as label,
    formatMoney as money,
    normalizeWithdrawalAmount,
    withdrawalPreview,
    maximumWithdrawal,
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
    ar, t,
}) {
    const formatLabel = value => t(label(value));
    const formatMoney = value => money(value, "JOD", ar);
    const [form, setForm] = useState({
        amount: "",
        method: "",
    });

    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);
    const preview = withdrawalPreview(form.amount, wallet);
    const maximum = maximumWithdrawal(wallet);

    function changeField(name, value) {
        setForm(previous => ({
            ...previous,
            [name]: name === "amount" ? normalizeWithdrawalAmount(value) : value,
        }));

        setConfirmed(false);
        setError("");
    }

    function change(event) {
        changeField(event.target.name, event.target.value);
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
            setError(t(validation));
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

            if (!status || status === 408 || status >= 500) {
                setUncertain(true);

                setError(
                    t("The request outcome is uncertain. Close this form and refresh your withdrawal history before submitting another request.")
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
            title={t("Request Withdrawal")}
            onClose={() => onClose(uncertain)}
            busy={busy}
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">

                        <div className="alert alert-warning">
                            {t("Sandbox withdrawal only. No real funds will be transferred.")}
                            <div className="small mt-1">{t("The request reserves funds; no bank details or actual transfer are required in sandbox.")}</div>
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
                            <strong>
                            {t("Business")}
                        </strong>
                            <span>{financeName(business, ar)}</span>
                        </div>

                        <div className="management-detail-row">
                            <strong>
                            {t("Available Balance")}
                        </strong>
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
                            {t("Amount (JOD) *")}
                        </label>

                                <input
                                    id="withdrawal-amount"
                                    dir="ltr"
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
                                {form.amount.trim() && preview === null && <p className="small text-danger mt-2 mb-0" role="status">{t(validateWithdrawal(form, business, wallet))}</p>}
                                <button type="button" className="management-secondary-btn mt-2" disabled={!maximum} onClick={() => changeField("amount", maximum)}>{t("Use maximum")}</button>
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="withdrawal-method"
                                    className="form-label"
                                >
                            {t("Withdrawal Method *")}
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
                            {t("Select a method")}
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
                                <strong>
                            {t("Requested Amount")}
                        </strong>
                                <span>{formatMoney(form.amount)}</span>
                            </div>

                            <div className="management-detail-row">
                                <strong>{t("Estimated remaining available balance")}</strong>
                                <span>{formatMoney(preview)}</span>
                            </div>
                            <p className="small text-muted mt-2">{t("Estimate only. The server confirms the current balance when the request is submitted.")}</p>
                            <p className="small text-muted mt-3">
                            {t("The requested amount will be reserved until an administrator processes your request.")}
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
                            {t("I confirm this withdrawal request.")}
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
                            {t("Close")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || !confirmed || uncertain || preview === null || !withdrawalMethods.includes(form.method)}
                        >
                            {busy ? t("Submitting...") : t("Submit Request")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}
