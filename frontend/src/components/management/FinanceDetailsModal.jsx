import ManagementModal from "./ManagementModal";

import {
    formatMoney,
    formatLabel,
    formatDate,
    badgeColor,
} from "../../utils/ownerFinanceRules";

export default function FinanceDetailsModal({
    record,
    withdrawalMode,
    onClose,
}) {
    const rows = withdrawalMode
        ? [
            ["Withdrawal ID", record.id],
            ["Amount", formatMoney(record.amount, record.currency)],
            ["Method", formatLabel(record.method)],
            ["Requested At", formatDate(record.created_at)],
            ["Processed At", formatDate(record.processed_at)],
            ["Rejection Reason", record.rejection_reason],
        ]
        : [
            ["Transaction ID", record.id],
            ["Transaction Type", formatLabel(record.transaction_type)],
            ["Direction", formatLabel(record.direction)],
            ["Amount", formatMoney(record.amount, record.currency)],
            ["Booking ID", record.booking_id],
            ["Payment ID", record.payment_id],
            ["Refund ID", record.refund_id],
            ["Withdrawal ID", record.withdrawal_id],
            ["Description", record.description],
            ["Available At", formatDate(record.available_at)],
            ["Created At", formatDate(record.created_at)],
        ];

    return (
        <ManagementModal
            title={
                withdrawalMode
                    ? "Withdrawal Details"
                    : "Transaction Details"
            }
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        <div className="mb-3">
                            <span className={
                                `badge text-bg-${badgeColor(record.status)}`
                            }>
                                {formatLabel(record.status)}
                            </span>
                        </div>

                        {rows.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{label}</strong>

                                <span style={{
                                    overflowWrap: "anywhere",
                                    whiteSpace: "pre-wrap",
                                }}>
                                    {value ?? "—"}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                        >
                            Close
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}