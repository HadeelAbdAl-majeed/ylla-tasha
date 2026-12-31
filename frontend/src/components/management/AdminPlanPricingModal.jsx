import { monetizationText, monetizationName } from "../../utils/adminMonetizationPresentation.mjs";
import { useRef, useState } from "react";

import ManagementModal from "./ManagementModal";

import {
    validatePlanUpdate,
    makePlanPayload
} from "../../utils/adminSubscriptionRules";

import {
    updateAdminSubscriptionPlan
} from "../../services/adminSubscriptionService";

import { formatMoney } from "../../utils/adminPaymentRules";
import { getApiError } from "../../utils/management";

export default function AdminPlanPricingModal({
    plan,
    onClose,
    onSuccess,
    language = "en"
}) {
    const t = text => monetizationText(language,text);
    const [values, setValues] = useState({
        monthly_price: String(plan.monthly_price),
        commission_rate: String(plan.commission_rate)
    });

    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);

    const validation = validatePlanUpdate(
        plan,
        values,
        confirmed
    );

    function change(key, value) {
        setValues(previous => ({
            ...previous,
            [key]: value
        }));

        setConfirmed(false);
        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current || validation || uncertain) return;

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const payload = makePlanPayload(values);

            const result = await updateAdminSubscriptionPlan(
                plan.id,
                payload
            );

            if (
                result?.id !== plan.id ||
                Number(result.monthly_price) !== Number(payload.monthly_price) ||
                Number(result.commission_rate) !== Number(payload.commission_rate)
            ) {
                setUncertain(true);
                setError("Update could not be verified. Refresh plans.");
                return;
            }

            onSuccess();
        } catch (requestError) {
            const status = requestError.response?.status;

            if (!status || status >= 500 || [404, 409].includes(status)) {
                setUncertain(true);
            }

            setError(getApiError(
                requestError,
                "Unable to update subscription plan."
            ));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            language={language}
            title={t("Edit Subscription Pricing")}
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <h4>{monetizationName(plan,language)}</h4>

                    <div className="border rounded p-3 mb-3">
                        <small className="text-muted">
                            {t("Current Pricing")}
                        </small>

                        <div className="mt-2">
                            {formatMoney(plan.monthly_price)} {t("/ month")}
                        </div>

                        <div>
                            {t("Commission:")} {plan.commission_rate}%
                        </div>
                    </div>

                    <div className="alert alert-warning">
                        {t("Pricing changes apply to future subscriptions. Existing subscription prices and commission snapshots will remain unchanged.")}
                    </div>

                    <div className="mb-3">
                        <label
                            htmlFor="plan-price"
                            className="form-label"
                        >
                            {t("Monthly Price (JOD)")}
                        </label>

                        <input
                            id="plan-price"
                            className="form-control"
                            type="text"
                            inputMode="decimal"
                            maxLength={13}
                            value={values.monthly_price}
                            disabled={busy || uncertain}
                            required
                            onChange={event =>
                                change("monthly_price", event.target.value)}
                        />
                    </div>

                    <div className="mb-3">
                        <label
                            htmlFor="plan-commission"
                            className="form-label"
                        >
                            {t("Commission Rate (%)")}
                        </label>

                        <input
                            id="plan-commission"
                            className="form-control"
                            type="text"
                            inputMode="decimal"
                            maxLength={6}
                            value={values.commission_rate}
                            disabled={busy || uncertain}
                            required
                            onChange={event =>
                                change("commission_rate", event.target.value)}
                        />
                    </div>

                    <div className="form-check">
                        <input
                            id="confirm-pricing"
                            type="checkbox"
                            className="form-check-input"
                            checked={confirmed}
                            disabled={busy || uncertain}
                            onChange={event =>
                                setConfirmed(event.target.checked)}
                        />

                        <label
                            htmlFor="confirm-pricing"
                            className="form-check-label"
                        >
                            {t("I confirm these pricing changes.")}
                        </label>
                    </div>

                    {validation && (
                        <small className="text-muted d-block mt-2">
                            {t(validation)}
                        </small>
                    )}

                    {error && (
                        <div className="alert alert-danger mt-3" role="alert">
                            {t(error)}
                        </div>
                    )}

                    {uncertain && (
                        <small className="text-danger">
                            {t("Close and refresh before retrying.")}
                        </small>
                    )}
                </div>

                <div className="modal-footer">
                    <button
                        type="button"
                        className="management-btn-secondary"
                        disabled={busy}
                        onClick={onClose}
                    >
                        {t("Cancel")}
                    </button>

                    <button
                        type="submit"
                        className="btn btn-success"
                        disabled={busy || uncertain || Boolean(validation)}
                    >
                        {busy ? t("Saving...") : t("Save Pricing")}
                    </button>
                </div>
            </form>
        </ManagementModal>
    );
}
