import { monetizationText, monetizationName } from "../../utils/adminMonetizationPresentation.mjs";
import ManagementModal from "./ManagementModal";

import {
    formatMoney,
    formatDate,
    formatLabel as rawLabel
} from "../../utils/adminPaymentRules";

import {
    subscriptionPaymentState,
    subscriptionState
} from "../../utils/adminSubscriptionRules";

export default function AdminSubscriptionDetails({
    subscription,
    now,
    onClose,
    language = "en"
}) {
    const t = text => monetizationText(language,text);
    const formatLabel=value=>t(rawLabel(value));
    const s = subscription;
    const plan = s.subscription_plan;
    const owner = s.business?.owner;

    const details = [
        ["Subscription ID", `#${s.id}`],
        ["Business", monetizationName(s.business,language)],
        ["Owner", [owner?.first_name, owner?.last_name].filter(Boolean).join(" ")],
        ["Owner Email", owner?.email],
        ["Plan", monetizationName(plan,language)],
        ["Subscription Price", formatMoney(s.price)],
        ["Subscription Commission", `${s.commission_rate}%`],
        ["Current Plan Price", plan ? formatMoney(plan.monthly_price) : "—"],
        ["Current Plan Commission", plan ? `${plan.commission_rate}%` : "—"],
        ["Recorded Status", formatLabel(s.status)],
        ["Period Status", formatLabel(subscriptionState(s, now))],
        ["Payment Status", formatLabel(subscriptionPaymentState(s))],
        ["Starts At", formatDate(s.starts_at)],
        ["Ends At", formatDate(s.ends_at)],
        ["Auto Renew", s.auto_renew ? t("Enabled") : t("Disabled")],
        ["Created At", formatDate(s.created_at)]
    ];

    return (
        <ManagementModal
            language={language}
            title={t("Subscription Details")}
            large
            onClose={onClose}
        >
            <div className="modal-body">
                <dl className="row">
                    {details.map(([label, value]) => (
                        <div className="col-md-6 mb-3" key={t(label)}>
                            <dt className="text-muted small">
                                {t(label)}
                            </dt>

                            <dd className="fw-semibold text-break">
                                {value || "—"}
                            </dd>
                        </div>
                    ))}
                </dl>

                <h6>{t("Subscribed Features Snapshot")}</h6>

                <pre
                    className="border rounded p-3 small"
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                    {JSON.stringify(s.features_snapshot ?? [], null, 2)}
                </pre>

                <h6 className="mt-4">{t("Payment History")}</h6>

                {!s.payments?.length ? (
                    <p className="text-muted">
                        {t("No payment records.")}
                    </p>
                ) : (
                    <div className="table-responsive">
                        <table className="table management-table">
                            <thead>
                                <tr>
                                    <th>{t("ID")}</th>
                                    <th>{t("Amount")}</th>
                                    <th>{t("Status")}</th>
                                    <th>{t("Provider")}</th>
                                    <th>{t("Paid At")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {s.payments.map(payment => (
                                    <tr key={payment.id}>
                                        <td>#{payment.id}</td>
                                        <td>
                                            {formatMoney(payment.amount, payment.currency)}
                                        </td>
                                        <td>{formatLabel(payment.status)}</td>
                                        <td>{formatLabel(payment.provider)}</td>
                                        <td>{formatDate(payment.paid_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="modal-footer">
                <button
                    className="management-btn-secondary"
                    onClick={onClose}
                >
                    {t("Close")}
                </button>
            </div>
        </ManagementModal>
    );
}
