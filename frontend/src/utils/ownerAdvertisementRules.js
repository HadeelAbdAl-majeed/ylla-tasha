export const advertisementPrices = Object.freeze({
    featured: 7,
    homepage_banner: 21,
    category: 10,
    sponsored_offer: 7,
});

export const advertisementTypes = Object.keys(advertisementPrices);

export const advertisementStatuses = [
    "pending",
    "approved",
    "rejected",
    "active",
    "expired",
    "cancelled",
];

const day = 86400000;

export function canManageAdvertisements(business) {
    return business?.type === "commercial"
        && business.status === "active"
        && business.verification_status === "approved";
}

export function makeAdvertisementForm() {
    return {
        title_en: "",
        title_ar: "",
        type: "featured",
        offer_id: "",
        starts_at: "",
    };
}

export function parseStart(value) {
    if (!value) return NaN;

    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) {
        return NaN;
    }

    const date = new Date(`${value}+03:00`);

    const instant = date.getTime();
    if (!Number.isFinite(instant)) return NaN;
    const local = new Date(instant + 3 * 3600000).toISOString().slice(0, 19);
    const expected = value.length === 16 ? value + ":00" : value;
    return local === expected ? instant : NaN;
}

export function getEndDate(value) {
    const start = parseStart(value);

    return Number.isFinite(start)
        ? new Date(start + 7 * day).toISOString()
        : null;
}

export function getEligibleOffers(offers, startsAt) {
    const start = parseStart(startsAt);

    if (!Number.isFinite(start)) return [];

    const end = start + 7 * day;

    return offers.filter(offer =>
        offer.status === "active"
        && Date.parse(offer.starts_at) <= start
        && Date.parse(offer.ends_at) >= end
    );
}

export function validateAdvertisement(
    form,
    business,
    offers,
    now
) {
    if (!canManageAdvertisements(business)) {
        return "Business must be active and verified.";
    }

    if (!form.title_en.trim()) {
        return "English title is required.";
    }

    if (
        form.title_en.trim().length > 200
        || form.title_ar.trim().length > 200
    ) {
        return "Titles must not exceed 200 characters.";
    }

    if (!advertisementTypes.includes(form.type)) {
        return "Invalid advertisement type.";
    }

    const start = parseStart(form.starts_at);

    if (!Number.isFinite(start) || !Number.isFinite(now)) {
        return "Invalid start date.";
    }

    if (start <= now) {
        return "Start date must be in the future.";
    }

    if (start > now + 90 * day) {
        return "Start date must be within 90 days.";
    }

    if (form.type === "sponsored_offer") {
        const eligible = getEligibleOffers(
            offers,
            form.starts_at
        );

        if (!eligible.some(
            offer => String(offer.id) === String(form.offer_id)
        )) {
            return "Select an active offer covering the full seven-day period.";
        }
    } else if (form.offer_id) {
        return "Only sponsored advertisements may reference an offer.";
    }

    return "";
}

export function makeAdvertisementPayload(form) {
    const start = parseStart(form.starts_at);

    if (!Number.isFinite(start)) {
        throw new Error("Invalid start date.");
    }

    const payload = {
        title_en: form.title_en.trim(),
        title_ar: form.title_ar.trim() || null,
        type: form.type,
        starts_at: new Date(start).toISOString(),
    };

    if (form.type === "sponsored_offer") {
        const id = Number(form.offer_id);

        if (!Number.isSafeInteger(id) || id < 1) {
            throw new Error("Invalid offer.");
        }

        payload.offer_id = id;
    }

    return payload;
}

export function canPayAdvertisement(business, advertisement, now) {
    return canManageAdvertisements(business)
        && advertisement?.status === "approved"
        && Number.isFinite(now)
        && Date.parse(advertisement.starts_at) > now
        && Number.isFinite(Number(advertisement.price))
        && Number(advertisement.price) > 0;
}

export function advertisementStatistics(records) {
    return {
        total: records.length,
        pending: records.filter(item => item.status === "pending").length,
        approved: records.filter(item => item.status === "approved").length,
        active: records.filter(item => item.status === "active").length,
    };
}

export function filterAdvertisements(records, search, status, type) {
    const term = search.trim().toLowerCase();

    return records.filter(item => {
        const text = [
            item.id,
            item.title_en,
            item.title_ar,
        ].join(" ").toLowerCase();

        return (!term || text.includes(term))
            && (!status || item.status === status)
            && (!type || item.type === type);
    });
}

export function advertisementMetrics(record) {
    const impressions = Number(record.impressions ?? 0);
    const clicks = Number(record.clicks ?? 0);

    return {
        impressions,
        clicks,
        ctr: impressions > 0
            ? `${(clicks / impressions * 100).toFixed(2)}%`
            : "-",
    };
}


export const advertisementWindows = Object.freeze([
    "Scheduled",
    "In campaign window",
    "Window ended",
    "Payment window missed",
    "Not active",
    "Unknown dates",
]);

// The server owns the persisted status and public eligibility.
export function advertisementWindow(record, now) {
    if (!record || !["active", "approved", "pending"].includes(record.status)) {
        return "Not active";
    }
    const start = Date.parse(record.starts_at);
    const end = Date.parse(record.ends_at);
    if (![start, end, now].every(Number.isFinite) || end <= start) {
        return "Unknown dates";
    }
    if (record.status !== "active") {
        return now >= start ? "Payment window missed" : "Not active";
    }
    if (now < start) return "Scheduled";
    if (now >= end) return "Window ended";
    return "In campaign window";
}
