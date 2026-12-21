export const subscriptionStatuses = [
    "pending",
    "active",
    "expired",
    "cancelled"
];

export const emptySubscriptionFilters = {
    search: "",
    status: "",
    plan_id: "",
    date_from: "",
    date_to: ""
};

export function makeSubscriptionParams(filters, page = 1) {
    const params = { page };

    for (const key of Object.keys(emptySubscriptionFilters)) {
        const value = String(filters[key] ?? "").trim();

        if (value) params[key] = value;
    }

    return params;
}

export function validateDates(from, to) {
    return from && to && from > to
        ? "End date must not be before start date."
        : "";
}

export function validatePlanPrice(value) {
    const text = String(value ?? "").trim();

    if (!/^\d{1,9}(\.\d{1,3})?$/.test(text)) {
        return "Enter a valid price with up to three decimal places.";
    }

    if (Number(text) > 999999999.999) {
        return "Price exceeds the allowed maximum.";
    }

    return "";
}

export function validateCommission(value) {
    const text = String(value ?? "").trim();

    if (
        !/^\d{1,3}(\.\d{1,2})?$/.test(text) ||
        Number(text) > 100
    ) {
        return "Commission must be between 0 and 100, with up to two decimals.";
    }

    return "";
}

export function validatePlanUpdate(plan, values, confirmed) {
    if (!plan?.id) return "Subscription plan is missing.";

    const priceError = validatePlanPrice(values.monthly_price);
    if (priceError) return priceError;

    const commissionError = validateCommission(values.commission_rate);
    if (commissionError) return commissionError;

    if (
        Number(plan.monthly_price) === Number(values.monthly_price) &&
        Number(plan.commission_rate) === Number(values.commission_rate)
    ) {
        return "No pricing changes supplied.";
    }

    return confirmed
        ? ""
        : "Confirm that these changes apply to future subscriptions.";
}

export function makePlanPayload(values) {
    return {
        monthly_price: Number(values.monthly_price).toFixed(3),
        commission_rate: Number(values.commission_rate).toFixed(2)
    };
}

export function subscriptionState(subscription, now) {
    if (subscription?.status !== "active") {
        return subscription?.status ?? "unknown";
    }

    const start = Date.parse(subscription.starts_at);
    const end = Date.parse(subscription.ends_at);

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        !Number.isFinite(now) ||
        end <= start
    ) {
        return "review_required";
    }

    if (now >= end) return "period_ended";
    if (now < start) return "scheduled";

    return "active";
}

export function subscriptionPaymentState(subscription) {
    const payments = subscription?.payments;
    const price = Number(subscription?.price);

    if (
        subscription?.price == null ||
        !Number.isFinite(price) ||
        price < 0 ||
        !Array.isArray(payments)
    ) {
        return "review_required";
    }

    if (price === 0 && payments.length === 0) {
        return "free";
    }

    if (payments.length === 0) return "unpaid";
    if (payments.length !== 1) return "review_required";

    const payment = payments[0];

    if (
        price <= 0 ||
        payment.currency !== "JOD" ||
        Number(payment.amount) !== price
    ) {
        return "review_required";
    }

    if (
        ["paid", "refunded", "partially_refunded"].includes(payment.status) &&
        !payment.paid_at
    ) {
        return "review_required";
    }

    return payment.status;
}

export function subscriptionBadge(status) {
    if (["active", "paid", "free"].includes(status)) {
        return "success";
    }

    if ([
        "pending",
        "scheduled",
        "review_required",
        "partially_refunded",
        "unpaid"
    ].includes(status)) {
        return "warning";
    }

    if (["cancelled", "failed", "refunded"].includes(status)) {
        return "danger";
    }

    return "secondary";
}