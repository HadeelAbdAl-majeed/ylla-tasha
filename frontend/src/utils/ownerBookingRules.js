export function getBookingActions(booking, now) {
    const denied = {
        cancel: false,
        checkIn: false,
        complete: false,
    };

    if (!booking || !Number.isFinite(now)) {
        return denied;
    }

    const start = Date.parse(
        booking.availability_slot?.starts_at ?? ""
    );

    const end = Date.parse(
        booking.availability_slot?.ends_at ?? ""
    );

    if (
        !Number.isFinite(start)
        || !Number.isFinite(end)
        || end <= start
    ) {
        return denied;
    }

    const confirmed = booking.status === "confirmed";
    const checkedIn = Boolean(booking.checked_in_at);

    return {
        cancel:
            ["confirmed", "pending_payment"].includes(
                booking.status
            )
            && !checkedIn
            && now < start,

        checkIn:
            confirmed
            && !checkedIn
            && now >= start
            && now <= end,

        complete:
            confirmed
            && checkedIn
            && now >= end,
    };
}

export function validateCancellationReason(reason) {
    return typeof reason === "string"
        && reason.length <= 1000;
}