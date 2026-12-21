import ManagementModal from "./ManagementModal";

import {
    formatMoney,
    formatDate,
    formatLabel
} from "../../utils/adminPaymentRules";

import {
    subscriptionPaymentState,
    subscriptionState
} from "../../utils/adminSubscriptionRules";

export default function AdminSubscriptionDetails({
    subscription,
    now,
    onClose
}) {
    const s = subscription;
    const plan = s.subscription_plan;
    const owner = s.business?.owner;

    const details = [
        ["Subscription ID", `#${s.id}`],
        ["Business", s.business?.name_en],
        ["Owner", [owner?.first_name, owner?.last_name].filter(Boolean).join(" ")],
        ["Owner Email", owner?.email],
        ["Plan", plan?.name_en],
        ["Subscription Price", formatMoney(s.price)],
        ["Subscription Commission", `${s.commission_rate}%`],
        ["Current Plan Price", plan ? formatMoney(plan.monthly_price) : "—"],
        ["Current Plan Commission", plan ? `${plan.commission_rate}%` : "—"],
        ["Recorded Status", formatLabel(s.status)],
        ["Period Status", formatLabel(subscriptionState(s, now))],
        ["Payment Status", formatLabel(subscriptionPaymentState(s))],
        ["Starts At", formatDate(s.starts_at)],
        ["Ends At", formatDate(s.ends_at)],
        ["Auto Renew", s.auto_renew ? "Enabled" : "Disabled"],
        ["Created At", formatDate(s.created_at)]
    ];

    return (
        <ManagementModal
            title="Subscription Details"
            large
            onClose={onClose}
        >
            <div className="modal-body">
                <dl className="row">
                    {details.map(([label, value]) => (
                        <div className="col-md-6 mb-3" key={label}>
                            <dt className="text-muted small">
                                {label}
                            </dt>

                            <dd className="fw-semibold text-break">
                                {value || "—"}
                            </dd>
                        </div>
                    ))}
                </dl>

                <h6>Subscribed Features Snapshot</h6>

                <pre
                    className="border rounded p-3 small"
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                    {JSON.stringify(s.features_snapshot ?? [], null, 2)}
                </pre>

                <h6 className="mt-4">Payment History</h6>

                {!s.payments?.length ? (
                    <p className="text-muted">
                        No payment records.
                    </p>
                ) : (
                    <div className="table-responsive">
                        <table className="table management-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Provider</th>
                                    <th>Paid At</th>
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
                    Close
                </button>
            </div>
        </ManagementModal>
    );
}