export const emptyBookingFilters = {
    search: "",
    status: "",
    payment_type: "",
    date_from: "",
    date_to: ""
};

export const bookingStatuses = [
    "pending_payment",
    "confirmed",
    "completed",
    "cancelled",
    "expired",
    "no_show"
];

export const bookingPaymentTypes = [
    "full_payment",
    "deposit",
    "pay_on_arrival",
    "free_reservation"
];

export function formatLabel(value) {
    if (!value) return "—";

    return String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );
}

export function formatMoney(value, currency = "JOD") {
    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return "—";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "—";
    }

    return `${amount.toLocaleString("en-US", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3
    })} ${currency || "JOD"}`;
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("en-GB", {
        timeZone: "Asia/Amman",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

export function fullName(user) {
    if (!user) {
        return "Unavailable Customer";
    }

    return [
        user.first_name,
        user.last_name
    ].filter(Boolean).join(" ").trim() ||
        "Unavailable Customer";
}

export function badgeColor(status) {
    const colors = {
        confirmed: "success",
        completed: "success",
        pending_payment: "warning",
        cancelled: "danger",
        expired: "neutral",
        no_show: "danger"
    };

    return colors[status] ?? "neutral";
}

export function validateDateRange(from, to) {
    if (from && to && from > to) {
        return "End date must be on or after the start date.";
    }

    return "";
}

export function makeBookingParams(filters, page = 1) {
    const params = { page };

    for (const key of Object.keys(emptyBookingFilters)) {
        const value = String(filters[key] ?? "").trim();

        if (value !== "") {
            params[key] = value;
        }
    }

    return params;
}

export function getBookingRelations(booking) {
    const slot = booking?.availability_slot ?? null;
    const service = slot?.service ?? null;
    const business = service?.business ?? null;

    return {
        slot,
        service,
        business
    };
}

export function getBookingDetailSections(booking, language = "en") {
    const name = item => language === "ar" ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
    const {
        slot,
        service,
        business
    } = getBookingRelations(booking);

    const money = value =>
        formatMoney(value, booking.currency);

    return [
        {
            title: "Booking Information",
            fields: [
                ["Booking ID", booking.id],
                ["Booking Number", booking.booking_number],
                ["Status", booking.status, "status"],
                ["Created At", formatDate(booking.created_at)],
                ["Quantity", booking.quantity],
                ["Offer", (language === "ar" ? booking.offer?.title_ar || booking.offer?.title_en : booking.offer?.title_en || booking.offer?.title_ar) || "No Offer"]
            ]
        },
        {
            title: "Customer Information",
            fields: [
                ["Customer", fullName(booking.user)],
                ["Email", booking.user?.email],
                ["Phone", booking.user?.phone]
            ]
        },
        {
            title: "Service & Schedule",
            fields: [
                ["Business", name(business)],
                ["Service", name(service)],
                ["Service Type", formatLabel(service?.type)],
                ["Pricing Unit", formatLabel(service?.pricing_unit)],
                ["Starts At", formatDate(slot?.starts_at)],
                ["Ends At", formatDate(slot?.ends_at)]
            ]
        },
        {
            title: "Financial Information",
            fields: [
                ["Payment Type", formatLabel(booking.payment_type)],
                ["Unit Price", money(booking.unit_price)],
                ["Subtotal", money(booking.subtotal)],
                ["Discount", money(booking.discount_amount)],
                ["Total Amount", money(booking.total_amount)],
                ["Deposit Amount", money(booking.deposit_amount)],
                [
                    "Commission Rate",
                    booking.commission_rate != null
                        ? `${booking.commission_rate}%`
                        : "—"
                ],
                ["Commission Amount", money(booking.commission_amount)],
                ["Currency", booking.currency]
            ]
        },
        {
            title: "Booking Timeline",
            fields: [
                ["Expires At", formatDate(booking.expires_at)],
                ["Confirmed At", formatDate(booking.confirmed_at)],
                ["Checked In At", formatDate(booking.checked_in_at)],
                ["Completed At", formatDate(booking.completed_at)],
                ["Cancelled At", formatDate(booking.cancelled_at)],
                ["Cancellation Reason", booking.cancellation_reason]
            ]
        }
    ];
}
