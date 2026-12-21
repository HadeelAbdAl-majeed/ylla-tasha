export const refundStatuses = [
    "pending",
    "processing",
    "refunded",
    "failed",
    "rejected"
];

export const emptyRefundFilters = {
    search: "",
    status: "",
    date_from: "",
    date_to: ""
};

export function validateRefundReason(reason) {
    if (typeof reason !== "string" || !reason.trim()) {
        return "A refund reason is required.";
    }

    if (Array.from(reason.trim()).length > 1000) {
        return "The reason must not exceed 1000 characters.";
    }

    return "";
}

export function makeRefundPayload(reason) {
    const error = validateRefundReason(reason);

    if (error) throw new Error(error);

    return { reason: reason.trim() };
}

export function makeRefundParams(filters, page = 1) {
    const params = { page, per_page: 15 };

    for (const key of Object.keys(emptyRefundFilters)) {
        const value = String(filters[key] ?? "").trim();

        if (value) params[key] = value;
    }

    return params;
}

export function refundBadgeColor(status) {
    if (status === "refunded") return "success";

    if (["pending", "processing"].includes(status)) {
        return "warning";
    }

    if (["failed", "rejected"].includes(status)) {
        return "danger";
    }

    return "neutral";
}

export function processorName(refund) {
    const name = [
        refund?.processor?.first_name,
        refund?.processor?.last_name
    ].filter(Boolean).join(" ").trim();

    return name || (
        refund?.processed_by != null
            ? `User #${refund.processed_by}`
            : "Not recorded"
    );
}

export function canSubmitRefund(payment, sandbox, confirmed, reason) {
    return sandbox === true
        && confirmed === true
        && payment?.booking_id != null
        && payment?.status === "paid"
        && payment?.provider === "manual"
        && payment?.currency === "JOD"
        && Number.isFinite(Number(payment?.amount))
        && Number(payment.amount) > 0
        && !validateRefundReason(reason);
}