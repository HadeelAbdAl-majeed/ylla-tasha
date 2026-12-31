export const offerTypes = [
    "last_minute", "weekday", "group", "seasonal",
    "family", "early_bird", "limited", "bundle",
];

export const offerStatuses = ["draft", "active", "inactive"];

export const discountTypes = ["percentage", "fixed_amount"];

export function canManageOffers(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && business.verification_status !== "suspended";
}

export function formatLabel(value) {
    return String(value ?? "")
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

export function toDateInput(value) {
    if (!value) return "";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Amman",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}`;
}

export function toApiDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(String(value))) return null;
    const local = value.length === 16 ? value + ":00" : value;
    const date = new Date(`${local}+03:00`);
    if (!Number.isFinite(date.getTime())) return null;
    // Reject silent JS normalization (e.g. February 30, 24:00).
    const localCheck = new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 19);
    return localCheck === local ? date.toISOString() : null;
}

export function makeOfferForm(offer = null) {
    return {
        service_id: String(offer?.service_id ?? ""),
        title_en: offer?.title_en ?? "",
        title_ar: offer?.title_ar ?? "",
        description_en: offer?.description_en ?? "",
        description_ar: offer?.description_ar ?? "",
        offer_type: offer?.offer_type ?? "seasonal",
        discount_type: offer?.discount_type ?? "percentage",
        discount_value: String(offer?.discount_value ?? ""),
        starts_at: toDateInput(offer?.starts_at),
        ends_at: toDateInput(offer?.ends_at),
        minimum_quantity: String(offer?.minimum_quantity ?? 1),
        usage_limit: String(offer?.usage_limit ?? ""),
        status: offer?.status ?? "draft",
    };
}

export function validateOffer(form, business, services, now) {
    if (!canManageOffers(business)) {
        return "This business cannot manage offers.";
    }

    if (!form.title_en.trim()) {
        return "English title is required.";
    }

    if (form.title_en.length > 200 || form.title_ar.length > 200) {
        return "Titles must not exceed 200 characters.";
    }

    if (
        form.description_en.length > 5000
        || form.description_ar.length > 5000
    ) {
        return "Descriptions must not exceed 5000 characters.";
    }

    if (!offerTypes.includes(form.offer_type)) {
        return "Invalid offer type.";
    }

    if (!discountTypes.includes(form.discount_type)) {
        return "Invalid discount type.";
    }

    if (!offerStatuses.includes(form.status)) {
        return "Invalid offer status.";
    }

    const service = services.find(
        item => String(item.id) === String(form.service_id)
    );

    if (form.service_id && !service) {
        return "Select a service belonging to this business.";
    }

    const discount = Number(form.discount_value);

    if (
        !/^\d+(\.\d{1,3})?$/.test(form.discount_value)
        || discount <= 0
        || discount > 999999999.999
    ) {
        return "Enter a valid positive discount with up to 3 decimal places.";
    }

    if (form.discount_type === "percentage" && discount > 100) {
        return "Percentage discount cannot exceed 100%.";
    }

    if (
        form.discount_type === "fixed_amount"
        && (!service || discount >= Number(service.price))
    ) {
        return "Fixed discount requires a service and must be below its price.";
    }

    const starts = toApiDate(form.starts_at);
    const ends = toApiDate(form.ends_at);

    if (!starts || !ends || Date.parse(ends) <= Date.parse(starts)) {
        return "End date must be after the start date.";
    }

    const validQuantity = value =>
        /^\d+$/.test(String(value))
        && Number(value) >= 1
        && Number(value) <= 4294967295;

    if (!validQuantity(form.minimum_quantity)) {
        return "Enter a valid minimum quantity.";
    }

    if (form.usage_limit !== "" && !validQuantity(form.usage_limit)) {
        return "Enter a valid usage limit.";
    }

    if (form.status === "active") {
        if (
            business.status !== "active"
            || business.verification_status !== "approved"
        ) {
            return "Active offers require an active verified business.";
        }

        if (!Number.isFinite(now) || Date.parse(ends) <= now) {
            return "Expired offers cannot be activated.";
        }

        if (service && (
            service.status !== "active"
            || !service.is_bookable
            || service.payment_type === "free_reservation"
        )) {
            return "The selected service is not eligible for an active offer.";
        }
    }

    return "";
}

export function makeOfferPayload(form) {
    return {
        service_id: form.service_id ? Number(form.service_id) : null,
        title_en: form.title_en.trim(),
        title_ar: form.title_ar.trim() || null,
        description_en: form.description_en.trim() || null,
        description_ar: form.description_ar.trim() || null,
        offer_type: form.offer_type,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        starts_at: toApiDate(form.starts_at),
        ends_at: toApiDate(form.ends_at),
        minimum_quantity: Number(form.minimum_quantity),
        usage_limit: form.usage_limit === ""
            ? null : Number(form.usage_limit),
        status: form.status,
    };
}

export function offerStatistics(records) {
    return {
        total: records.length,
        active: records.filter(item => item.status === "active").length,
        draft: records.filter(item => item.status === "draft").length,
        inactive: records.filter(item => item.status === "inactive").length,
    };
}

export function formatDiscount(offer) {
    return offer.discount_type === "percentage"
        ? `${Number(offer.discount_value)}%`
        : `${Number(offer.discount_value).toFixed(3)} JOD`;
}

export function filterOffers(records, search, status, type) {
    const query = search.trim().toLowerCase();

    return records.filter(item =>
        (!status || item.status === status)
        && (!type || item.offer_type === type)
        && (!query || [
            item.title_en,
            item.title_ar,
            item.description_en,
            item.description_ar,
        ].some(value =>
            String(value ?? "").toLowerCase().includes(query)
        ))
    );
}

export const offerWindows = ["scheduled", "within_dates", "expired", "invalid_dates"];

export function offerWindow(offer, now) {
    if (offer?.status !== "active") return "not_active";
    const start = offer.starts_at ? Date.parse(offer.starts_at) : NaN;
    const end = offer.ends_at ? Date.parse(offer.ends_at) : NaN;
    if (![start, end, now].every(Number.isFinite) || end <= start) return "invalid_dates";
    if (now >= end) return "expired";
    if (now < start) return "scheduled";
    return "within_dates";
}

export function filterOfferWindows(records, windowFilter, now) {
    return windowFilter ? records.filter(item => offerWindow(item, now) === windowFilter) : records;
}

export function offerActivationBlock(form, business, services, now) {
    if (!canManageOffers(business)) return "This business cannot manage offers.";
    if (business.status !== "active" || business.verification_status !== "approved") {
        return "Active offers require an active verified business.";
    }
    const service = services.find(item => String(item.id) === String(form.service_id));
    if (form.service_id && !service) return "Select a service belonging to this business.";
    if (service && (service.status !== "active" || !service.is_bookable || service.payment_type === "free_reservation")) {
        return "The selected service is not eligible for an active offer.";
    }
    const end = toApiDate(form.ends_at);
    if (!end || !Number.isFinite(now) || Date.parse(end) <= now) {
        return "Set a valid future end date to activate the offer.";
    }
    return "";
}

// Illustrative arithmetic only, never a checkout quote. Work in JOD fils.
export function offerPriceExample(form, services) {
    const service = services.find(item => String(item.id) === String(form.service_id));
    if (!service || !["percentage", "fixed_amount"].includes(form.discount_type)) return null;
    if (!/^\d+(\.\d{1,3})?$/.test(String(form.discount_value))) return null;
    const price = Math.round(Number(service.price) * 1000);
    const discount = Number(form.discount_value);
    if (!Number.isSafeInteger(price) || price <= 0 || !Number.isFinite(discount) || discount <= 0) return null;
    if (form.discount_type === "percentage" && discount > 100) return null;
    if (form.discount_type === "fixed_amount" && discount >= price / 1000) return null;
    const reduction = form.discount_type === "percentage"
        ? Math.round(price * (discount / 100)) : Math.round(discount * 1000);
    return {before: price / 1000, after: (price - reduction) / 1000};
}
