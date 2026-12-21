export const slotStatuses = [
    "available",
    "blocked",
    "closed",
];

export const emptySlotForm = {
    starts_at: "",
    ends_at: "",
    capacity: "1",
    price_override: "",
    status: "blocked",
};

export function canManageSlots(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && business.verification_status !== "suspended";
}

export function canPublishSlot(business, service) {
    return canManageSlots(business)
        && business.status === "active"
        && business.verification_status === "approved"
        && service?.status === "active"
        && Boolean(service.is_bookable);
}

export function toDateInput(value) {
    if (!value) return "";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return "";

    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Amman",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hourCycle: "h23",
        }).formatToParts(date).map(part => [
            part.type, part.value
        ])
    );

    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

export function toApiDate(value) {
    if (!value) return null;

    const date = new Date(`${value}+03:00`);

    return Number.isFinite(date.getTime())
        ? date.toISOString()
        : null;
}

export function makeSlotForm(slot) {
    if (!slot) return { ...emptySlotForm };

    return {
        starts_at: toDateInput(slot.starts_at),
        ends_at: toDateInput(slot.ends_at),
        capacity: String(slot.capacity ?? 1),
        price_override: String(slot.price_override ?? ""),
        status: slot.status,
    };
}

export function validateSlot(
    form,
    business,
    service,
    now = Date.now()
) {
    if (!canManageSlots(business) || !service) {
        return "This service cannot manage availability.";
    }

    const start = Date.parse(toApiDate(form.starts_at));
    const end = Date.parse(toApiDate(form.ends_at));

    if (!Number.isFinite(start) || start <= now) {
        return "Start date must be in the future.";
    }

    if (!Number.isFinite(end) || end <= start) {
        return "End date must be after start date.";
    }

    const capacity = Number(form.capacity);

    if (
        !Number.isInteger(capacity)
        || capacity < 1
        || capacity > 4294967295
    ) {
        return "Enter a valid capacity.";
    }

    if (
        service.capacity != null
        && capacity > Number(service.capacity)
    ) {
        return "Capacity exceeds service limit.";
    }

    if (!slotStatuses.includes(form.status)) {
        return "Invalid slot status.";
    }

    if (
        form.status === "available"
        && !canPublishSlot(business, service)
    ) {
        return "Service is not bookable.";
    }

    if (form.price_override !== "") {
        const raw = String(form.price_override);
        const price = Number(raw);

        if (
            !/^\d+(\.\d{1,3})?$/.test(raw)
            || !Number.isFinite(price)
            || price < 0
            || price > 999999999.999
        ) {
            return "Enter a valid price with up to 3 decimals.";
        }

        if (
            service.payment_type === "free_reservation"
                ? price !== 0
                : price <= 0
        ) {
            return "Invalid price for this payment type.";
        }

        if (
            service.payment_type === "deposit"
            && price <= Number(service.deposit_amount)
        ) {
            return "Override must exceed the deposit.";
        }
    }

    return "";
}

export function makeSlotPayload(form) {
    return {
        starts_at: toApiDate(form.starts_at),
        ends_at: toApiDate(form.ends_at),
        capacity: Number(form.capacity),
        price_override: form.price_override === ""
            ? null : Number(form.price_override),
        status: form.status,
    };
}

export function formatSlotDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return "-";

    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Amman",
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

export function slotStatistics(slots) {
    return {
        total: slots.length,
        available: slots.filter(
            slot => slot.status === "available"
        ).length,
        blocked: slots.filter(
            slot => slot.status === "blocked"
        ).length,
        closed: slots.filter(
            slot => slot.status === "closed"
        ).length,
    };
}