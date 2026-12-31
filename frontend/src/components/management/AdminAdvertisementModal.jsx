import { monetizationText, monetizationName } from "../../utils/adminMonetizationPresentation.mjs";
import { useEffect, useRef, useState } from "react";

import ManagementModal from "./ManagementModal";

import {
    personName,
    paymentState,
    deliveryState,
    advertisementCTR,
    validateModeration
} from "../../utils/adminAdvertisementRules";

import {
    formatMoney,
    formatDate,
    formatLabel as rawLabel
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

import {
    moderateAdvertisement
} from "../../services/adminAdvertisementService";

export default function AdminAdvertisementModal({
    ad,
    action,
    onClose,
    onSuccess,
    language = "en"
}) {
    const t = text => monetizationText(language,text);
    const formatLabel=value=>t(rawLabel(value));
    const [reason, setReason] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const lock = useRef(false);
    const viewing = action === "view";
    const rejecting = action === "reject";

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(timer);
    }, []);

    const validation = viewing
        ? ""
        : validateModeration(ad, action, reason, confirmed, now);

    async function submit(event) {
        event.preventDefault();

        if (viewing || lock.current || uncertain) return;

        const issue = validateModeration(
            ad, action, reason, confirmed, Date.now()
        );

        if (issue) {
            setError(issue);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const result = await moderateAdvertisement(
                ad.id, action, reason
            );

            const expected = rejecting ? "rejected" : "approved";

            if (result?.id !== ad.id || result?.status !== expected) {
                setUncertain(true);
                setError("Decision outcome could not be verified. Refresh records.");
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
                "Unable to process advertisement."
            ));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    const details = [
        ["Advertisement ID", `#${ad.id}`],
        ["English Title", ad.title_en],
        ["Arabic Title", ad.title_ar],
        ["Business", monetizationName(ad.business,language)],
        ["Owner", personName(ad.business?.owner)],
        ["Owner Email", ad.business?.owner?.email],
        ["Advertisement Type", formatLabel(ad.type)],
        ["Price", formatMoney(ad.price)],
        ["Status", formatLabel(ad.status)],
        ["Payment Status", formatLabel(paymentState(ad))],
        ["Campaign Period Status", formatLabel(deliveryState(ad, now))],
        ["Starts At", formatDate(ad.starts_at)],
        ["Ends At", formatDate(ad.ends_at)],
        ["Sponsored Offer", ad.offer?.title_en],
        ["Impressions", ad.impressions],
        ["Clicks", ad.clicks],
        ["CTR", advertisementCTR(ad)],
        ["Reviewed By", personName(ad.reviewer)],
        ["Submitted At", formatDate(ad.created_at)]
    ];

    return (
        <ManagementModal
            language={language}
            title={viewing
                ? t("Advertisement Details")
                : rejecting
                    ? t("Reject Advertisement")
                    : t("Approve Advertisement")}
            large
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <div className="border rounded p-3 mb-4">
                        <small className="text-muted">
                            {t("Advertisement")}
                        </small>

                        <h4 className="mt-2 text-break">
                            {monetizationName(ad,language,"title_en","title_ar")}
                        </h4>

                        <strong>{formatMoney(ad.price)}</strong>
                    </div>

                    <dl className="row">
                        {details.map(([label, value]) => (
                            <div className="col-md-6 mb-3" key={t(label)}>
                                <dt className="small text-muted">
                                    {t(label)}
                                </dt>

                                <dd className="fw-semibold text-break">
                                    {value ?? "—"}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    {ad.rejection_reason && (
                        <div className="alert alert-warning">
                            <strong>{t("Rejection Reason")}</strong>

                            <div className="mt-2 text-break">
                                {ad.rejection_reason}
                            </div>
                        </div>
                    )}

                    {ad.payments?.length > 0 && (
                        <section className="mb-4">
                            <h6>{t("Payment History")}</h6>

                            <div className="table-responsive">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>{t("ID")}</th>
                                            <th>{t("Amount")}</th>
                                            <th>{t("Status")}</th>
                                            <th>{t("Paid At")}</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {ad.payments.map(payment => (
                                            <tr key={payment.id}>
                                                <td>#{payment.id}</td>
                                                <td>
                                                    {formatMoney(
                                                        payment.amount,
                                                        payment.currency
                                                    )}
                                                </td>
                                                <td>{formatLabel(payment.status)}</td>
                                                <td>{formatDate(payment.paid_at)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}

                    {!viewing && (
                        <>
                            <div className="alert alert-warning">
                                {rejecting
                                    ? t("The advertisement will be rejected. The owner can view the rejection reason.")
                                    : t("Approval allows the owner to pay. It does not publish the advertisement immediately.")}
                            </div>

                            {rejecting && (
                                <div className="mb-3">
                                    <label
                                        htmlFor="advertisement-reason"
                                        className="form-label"
                                    >
                                        {t("Rejection Reason")}
                                    </label>

                                    <textarea
                                        id="advertisement-reason"
                                        className="form-control"
                                        rows={4}
                                        required
                                        maxLength={1000}
                                        value={reason}
                                        disabled={busy || uncertain}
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
                                    id="advertisement-confirm"
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={confirmed}
                                    disabled={busy || uncertain}
                                    onChange={event =>
                                        setConfirmed(event.target.checked)}
                                />

                                <label
                                    htmlFor="advertisement-confirm"
                                    className="form-check-label"
                                >
                                    {t("I confirm this moderation decision.")}
                                </label>
                            </div>

                            {validation && (
                                <small className="d-block text-muted mt-2">
                                    {t(validation)}
                                </small>
                            )}
                        </>
                    )}

                    {error && (
                        <div className="alert alert-danger mt-3" role="alert">
                            {t(error)}
                        </div>
                    )}

                    {uncertain && (
                        <p className="text-danger small">
                            {t("Close this window and refresh before retrying.")}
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
                        {t("Close")}
                    </button>

                    {!viewing && (
                        <button
                            type="submit"
                            className={`btn ${rejecting ? "btn-danger" : "btn-success"}`}
                            disabled={busy || uncertain || Boolean(validation)}
                        >
                            {busy
                                ? t("Processing...")
                                : rejecting
                                    ? t("Reject Advertisement")
                                    : t("Approve Advertisement")}
                        </button>
                    )}
                </div>
            </form>
        </ManagementModal>
    );
}
