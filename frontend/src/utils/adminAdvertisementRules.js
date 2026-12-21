export const advertisementStatuses = [
    "pending",
    "approved",
    "rejected",
    "active",
    "expired",
    "cancelled"
];

export const advertisementPrices = {
    featured: 7,
    homepage_banner: 21,
    category: 10,
    sponsored_offer: 7
};

export const advertisementTypes = Object.keys(advertisementPrices);

export const emptyAdvertisementFilters = {
    search: "",
    status: "",
    type: "",
    date_from: "",
    date_to: ""
};

export function makeAdvertisementParams(filters, page = 1) {
    const params = { page };

    for (const key of Object.keys(emptyAdvertisementFilters)) {
        const value = String(filters[key] ?? "").trim();

        if (value) params[key] = value;
    }

    return params;
}

export function validateAdvertisementDates(from, to) {
    return from && to && from > to
        ? "End date must not be before start date."
        : "";
}

export function advertisementBadge(status) {
    if (["active", "approved"].includes(status)) return "success";
    if (status === "pending") return "warning";
    if (["rejected", "cancelled"].includes(status)) return "danger";

    return "secondary";
}

export function personName(person) {
    return [
        person?.first_name,
        person?.last_name
    ].filter(Boolean).join(" ").trim() || "—";
}

export function paymentState(ad) {
    if (!Array.isArray(ad?.payments)) return "unknown";

    if (ad.payments.length === 0) return "unpaid";

    if (ad.payments.length !== 1) return "review_required";

    const payment = ad.payments[0];

    if (
        payment.status === "paid" &&
        payment.currency === "JOD" &&
        payment.paid_at &&
        Number(payment.amount) === Number(ad.price) &&
        Number(ad.price) > 0
    ) {
        return "paid";
    }

    return "review_required";
}

export function approvalError(ad, now) {
    if (!ad?.id || ad.status !== "pending") {
        return "Advertisement is no longer pending.";
    }

    if (paymentState(ad) !== "unpaid") {
        return "Payment reconciliation is required.";
    }

    const business = ad.business;
    const owner = business?.owner;

    if (
        !business ||
        business.deleted_at ||
        business.type !== "commercial" ||
        business.status !== "active" ||
        business.verification_status !== "approved"
    ) {
        return "Business is not eligible for advertising.";
    }

    if (
        !owner ||
        owner.deleted_at ||
        owner.role !== "customer" ||
        owner.status !== "active" ||
        owner.owner_status !== "approved"
    ) {
        return "Business owner is not eligible.";
    }

    if (
        business.category?.is_active !== true &&
        business.category?.is_active !== 1
    ) {
        return "Business category is inactive.";
    }

    const start = Date.parse(ad.starts_at);
    const end = Date.parse(ad.ends_at);

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        !Number.isFinite(now) ||
        start <= now ||
        end - start !== 7 * 86400000
    ) {
        return "Advertisement schedule is invalid.";
    }

    if (
        !Object.hasOwn(advertisementPrices, ad.type) ||
        Number(ad.price) !== advertisementPrices[ad.type]
    ) {
        return "Advertisement price requires review.";
    }

    if (ad.type === "sponsored_offer") {
        const offer = ad.offer;

        if (
            !offer ||
            offer.id !== ad.offer_id ||
            offer.business_id !== ad.business_id ||
            offer.status !== "active" ||
            !(Date.parse(offer.starts_at) <= start) ||
            !(Date.parse(offer.ends_at) >= end)
        ) {
            return "Sponsored offer does not cover the advertisement period.";
        }
    } else if (ad.offer_id != null) {
        return "Unexpected sponsored offer.";
    }

    return "";
}

export function validateModeration(ad, action, reason, confirmed, now) {
    if (!ad?.id || ad.status !== "pending") {
        return "Advertisement is no longer pending.";
    }

    if (paymentState(ad) !== "unpaid") {
        return "Payment reconciliation is required.";
    }

    if (action === "approve") {
        const error = approvalError(ad, now);
        if (error) return error;
    } else if (action === "reject") {
        const text = String(reason ?? "").trim();

        if (!text) return "Rejection reason is required.";

        if (text.length > 1000) {
            return "Rejection reason must not exceed 1000 characters.";
        }
    } else {
        return "Unsupported action.";
    }

    return confirmed === true
        ? ""
        : "Please confirm your decision.";
}

export function deliveryState(ad, now) {
    if (ad?.status !== "active") {
        return ad?.status ?? "unknown";
    }

    if (paymentState(ad) !== "paid") {
        return "review_required";
    }

    const start = Date.parse(ad.starts_at);
    const end = Date.parse(ad.ends_at);

    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        return "review_required";
    }

    if (now >= end) return "period_ended";
    if (now < start) return "scheduled";

    return "within_campaign_period";
}

export function advertisementCTR(ad) {
    const impressions = Number(ad?.impressions);
    const clicks = Number(ad?.clicks);

    if (
        !Number.isFinite(impressions) ||
        !Number.isFinite(clicks) ||
        impressions <= 0 ||
        clicks < 0
    ) {
        return "—";
    }

    return `${((clicks / impressions) * 100).toFixed(2)}%`;
}