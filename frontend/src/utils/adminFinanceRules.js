export function formatMoney(value) {
    if (
        value == null ||
        String(value).trim() === "" ||
        !Number.isFinite(Number(value))
    ) {
        return "—";
    }

    return `${Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    })} JOD`;
}

export function paymentType(payment) {
    const targets = [
        [payment?.booking_id, "Booking"],
        [payment?.subscription_id, "Subscription"],
        [payment?.advertisement_id, "Advertisement"],
    ].filter(([id]) => id != null);

    return targets.length === 1
        ? targets[0][1]
        : "Unknown";
}

export function formatStatus(status) {
    if (!status) return "Unknown";

    return String(status)
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

export function paymentBadge(status) {
    switch (status) {
        case "paid":
            return "text-bg-success";

        case "pending":
        case "partially_refunded":
            return "text-bg-warning";

        case "failed":
        case "cancelled":
            return "text-bg-danger";

        case "refunded":
            return "text-bg-secondary";

        default:
            return "text-bg-light";
    }
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Amman",
    }).format(date);
}

export function chartNumber(value) {
    const number = Number(value);

    return Number.isFinite(number) && number >= 0
        ? number
        : 0;
}