export function getJordanDate(instant) {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Amman",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(instant).map(({ type, value }) => [type, value])
    );

    return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isSearchDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const year = Number(value.slice(0, 4));
    if (year < 1 || year >= 9999) return false;

    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime())
        && date.toISOString().slice(0, 10) === value;
}

export function buildSearchParams(filters, page = 1) {
    const params = {
        page,
        per_page: 12,
        sort: "latest"
    };

    for (const [field, key] of [
        ["location", "location_id"],
        ["activity", "category_id"]
    ]) {
        const value = Number(filters[field]);

        if (Number.isSafeInteger(value) && value > 0) {
            params[key] = value;
        }
    }

    if (
        filters.budget != null &&
        String(filters.budget).trim() !== ""
    ) {
        const value = Number(filters.budget);

        if (
            Number.isFinite(value) &&
            value >= 0 &&
            value <= 999999999
        ) {
            params.max_price = value;
        }
    }

    if (isSearchDate(filters.date)) {
        params.date = filters.date;
    }

    return params;
}