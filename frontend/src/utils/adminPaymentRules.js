export const paymentStatuses = [
    "pending",
    "paid",
    "failed",
    "cancelled",
    "partially_refunded",
    "refunded"
];

export const paymentTargets = [
    "booking",
    "subscription",
    "advertisement"
];

export const paymentMethods = [
    "card",
    "cash",
    "wallet",
    "bank_transfer"
];

export const paymentProviders = ["manual", "stripe"];

export const emptyPaymentFilters = {
    search: "",
    status: "",
    target_type: "",
    payment_method: "",
    provider: "",
    date_from: "",
    date_to: ""
};

export function formatLabel(value) {
    if (!value) return "—";

    return String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

export function formatMoney(amount, currency = "JOD") {
    if (amount === null || amount === undefined || amount === "") {
        return "—";
    }

    const value = Number(amount);

    if (!Number.isFinite(value)) return "—";

    return `${value.toLocaleString("en-US", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3
    })} ${currency}`;
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Amman"
    }).format(date);
}

export function paymentTarget(payment) {
    if (payment?.booking_id != null) {
        return {
            type: "booking",
            id: payment.booking_id,
            label: payment.booking?.booking_number
                ?? `Booking #${payment.booking_id}`
        };
    }

    if (payment?.subscription_id != null) {
        return {
            type: "subscription",
            id: payment.subscription_id,
            label: `Subscription #${payment.subscription_id}`
        };
    }

    if (payment?.advertisement_id != null) {
        return {
            type: "advertisement",
            id: payment.advertisement_id,
            label: payment.advertisement?.title_en
                ?? `Advertisement #${payment.advertisement_id}`
        };
    }

    return { type: null, id: null, label: "—" };
}

export function payerName(payment) {
    const user = payment?.user;

    const name = [
        user?.first_name,
        user?.last_name
    ].filter(Boolean).join(" ").trim();

    return name || (
        payment?.user_id != null
            ? `User #${payment.user_id}`
            : "—"
    );
}

export function badgeColor(status) {
    if (status === "paid") return "success";

    if (["pending", "partially_refunded"].includes(status)) {
        return "warning";
    }

    if (["failed", "cancelled"].includes(status)) {
        return "danger";
    }

    return "neutral";
}

export function validateDateRange(from, to) {
    return from && to && from > to
        ? "End date must not be before start date."
        : "";
}

export function makePaymentParams(filters, page = 1) {
    const params = { page, per_page: 15 };

    for (const key of Object.keys(emptyPaymentFilters)) {
        const value = String(filters[key] ?? "").trim();

        if (value) params[key] = value;
    }

    return params;
}