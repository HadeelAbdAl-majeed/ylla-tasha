export function toFils(value) {
    if (typeof value !== "number" && typeof value !== "string") {
        return null;
    }

    const text = String(value).trim();

    if (!/^\d+(?:\.\d{1,3})?$/.test(text)) {
        return null;
    }

    const [whole, decimal = ""] = text.split(".");

    const result = Number(whole) * 1000
        + Number(decimal.padEnd(3, "0"));

    return Number.isSafeInteger(result) ? result : null;
}

export function fromFils(value) {
    if (!Number.isSafeInteger(value) || value < 0) {
        return null;
    }

    return `${Math.floor(value / 1000)}.${String(value % 1000).padStart(3, "0")}`;
}

export function settlementAmounts(gross, commission) {
    const revenue = toFils(gross);
    const fee = toFils(commission);

    if (
        revenue === null ||
        fee === null ||
        revenue <= 0 ||
        fee > revenue
    ) {
        return null;
    }

    return {
        gross: fromFils(revenue),
        commission: fromFils(fee),
        net: fromFils(revenue - fee)
    };
}

export function canSettle(payment, sandbox, confirmed) {
    return sandbox === true
        && confirmed === true
        && payment?.booking_id != null
        && payment?.status === "paid"
        && payment?.provider === "manual"
        && payment?.currency === "JOD"
        && Boolean(payment?.paid_at)
        && payment?.booking?.status === "completed"
        && Boolean(payment?.booking?.completed_at)
        && Boolean(payment?.booking?.checked_in_at)
        && payment?.booking?.currency === "JOD"
        && payment?.booking?.availability_slot?.service?.business?.type === "commercial"
        && settlementAmounts(
            payment.amount,
            payment.booking.commission_amount
        ) !== null;
}

export function settlementParams(search, page = 1) {
    const params = { page };

    if (String(search ?? "").trim()) {
        params.search = String(search).trim();
    }

    return params;
}