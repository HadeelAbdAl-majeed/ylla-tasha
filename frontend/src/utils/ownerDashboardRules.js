export function normalizeOwnerDashboard(data) {
    const statistics = data?.statistics ?? {};

    const businesses = statistics.businesses ?? {};
    const services = statistics.services ?? {};
    const bookings = statistics.bookings ?? {};

    const statuses = {};

    const keys = [
        "confirmed",
        "completed",
        "cancelled",
        "pending_payment",
    ];

    const hasStatusData = keys.every(
        key => bookings[key] != null
    );

    if (hasStatusData) {
        for (const key of keys) {
            statuses[key] = Number(bookings[key]);
        }

        for (const key of ["expired", "no_show"]) {
            if (bookings[key] != null) statuses[key] = Number(bookings[key]);
        }

        const knownTotal = Object.values(statuses)
            .reduce((sum, value) => sum + value, 0);

        if (bookings.total != null) {
            const remaining = Number(bookings.total) - knownTotal;

            if (remaining > 0) {
                statuses.other = remaining;
            }
        }
    }

    return {
        statistics: {
            total_businesses: businesses.total,
            active_businesses: businesses.active,
            total_services: services.total,
            total_bookings: bookings.total,
        },

        booking_status: statuses,

        booking_activity: Array.isArray(data?.booking_activity) ? data.booking_activity : [],

        recent_bookings: (
            data?.recent_bookings ?? []
        ).map(booking => {
            const slot = booking.availability_slot;
            const service = slot?.service;

            return {
                id: booking.id,
                booking_number: booking.booking_number,
                business: service?.business?.name_en,
                service: service?.name_en,
                quantity: booking.quantity,
                amount: booking.total_amount,
                status: booking.status,
                date: formatDate(booking.created_at),
            };
        }),
    };
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "Asia/Amman",
    }).format(date);
}