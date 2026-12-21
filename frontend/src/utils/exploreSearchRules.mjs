import { isSearchDate } from "./publicSearchRules.mjs";

export const EXPLORE_PAGE_SIZE = 6;
export const exploreSorts = ["latest", "name", "price_asc", "price_desc"];

export const emptyExploreQuery = {
    q: "",
    location_id: "",
    category_id: "",
    date: "",
    min_price: "",
    max_price: "",
    sort: "latest",
    page: 1
};

const filterKeys = ["q", "location_id", "category_id", "date", "min_price", "max_price"];
const pricePattern = /^\d{1,9}(?:\.\d{1,3})?$/;

function validId(value) {
    const raw = String(value ?? "");
    const number = Number(raw);
    return /^\d+$/.test(raw) && Number.isSafeInteger(number) && number > 0
        ? String(number)
        : "";
}

export function readExploreQuery(input) {
    const params = new URLSearchParams(input);
    const rawPage = Number(params.get("page"));
    const sort = params.get("sort");
    return {
        q: (params.get("q") ?? "").trim().slice(0, 100),
        location_id: validId(params.get("location_id")),
        category_id: validId(params.get("category_id")),
        date: (params.get("date") ?? "").slice(0, 24),
        min_price: (params.get("min_price") ?? "").trim().slice(0, 24),
        max_price: (params.get("max_price") ?? "").trim().slice(0, 24),
        sort: exploreSorts.includes(sort) ? sort : "latest",
        page: Number.isSafeInteger(rawPage) && rawPage >= 1 && rawPage <= 10000
            ? rawPage
            : 1
    };
}

export function validateExploreQuery(query, today) {
    if (query.date && (!isSearchDate(query.date) || query.date < today)) return "date";
    for (const key of ["min_price", "max_price"]) {
        const price = String(query[key] ?? "");
        if (price && (!pricePattern.test(price) || Number(price) > 999999999)) {
            return "price";
        }
    }
    if (query.min_price !== "" && query.max_price !== ""
        && Number(query.min_price) > Number(query.max_price)) {
        return "range";
    }
    return "";
}

export function serializeExploreQuery(query) {
    const params = new URLSearchParams();
    for (const key of filterKeys) {
        const value = String(query[key] ?? "").trim();
        if (value !== "") params.set(key, value);
    }
    if (exploreSorts.includes(query.sort) && query.sort !== "latest") {
        params.set("sort", query.sort);
    }
    if (Number.isSafeInteger(query.page) && query.page > 1 && query.page <= 10000) {
        params.set("page", String(query.page));
    }
    return params;
}

export function exploreUrl(query = {}) {
    const suffix = serializeExploreQuery(query).toString();
    return suffix ? `/explore?${suffix}` : "/explore";
}

export function homeExploreUrl(filters) {
    return exploreUrl({
        location_id: validId(filters.location),
        category_id: validId(filters.activity),
        date: isSearchDate(filters.date) ? filters.date : "",
        max_price: filters.budget ?? ""
    });
}

export function buildExploreApiParams(query) {
    const params = {
        page: query.page,
        per_page: EXPLORE_PAGE_SIZE,
        sort: query.sort
    };
    for (const key of filterKeys) {
        const value = String(query[key] ?? "").trim();
        if (value !== "") params[key] = value;
    }
    return params;
}

export function getRootCategory(categories, id) {
    const byId = new Map(categories.map(item => [String(item.id), item]));
    const visited = new Set();
    let current = byId.get(String(id));
    while (current) {
        const key = String(current.id);
        if (visited.has(key)) return "";
        visited.add(key);
        if (!current.parent_id) return key;
        current = byId.get(String(current.parent_id));
    }
    return "";
}

export function destinationExploreUrl(destination, locations) {
    const names = [destination?.en?.name, destination?.ar?.name]
        .filter(Boolean).map(name => name.trim().toLocaleLowerCase());
    const location = locations.find(item =>
        [item.name_en, item.name_ar].filter(Boolean)
            .some(name => names.includes(name.trim().toLocaleLowerCase()))
    );
    return location
        ? exploreUrl({ location_id: validId(location.id) })
        : exploreUrl({ q: destination?.en?.name || destination?.ar?.name || "" });
}

export function paginationPages(page, lastPage) {
    if (lastPage <= 5) return Array.from({ length: lastPage }, (_, i) => i + 1);
    const start = Math.max(1, Math.min(page - 2, lastPage - 4));
    return Array.from({ length: 5 }, (_, i) => start + i);
}

export function parseExploreResult(value) {
    const total = Number(value?.total);
    const last = Number(value?.last_page);
    const current = Number(value?.current_page);
    if (!Array.isArray(value?.data)
        || !Number.isSafeInteger(total) || total < 0
        || !Number.isSafeInteger(last) || last < 1
        || !Number.isSafeInteger(current) || current < 1
        || !value.data.every(item => validId(item?.id))) {
        throw new Error("Invalid experience search response.");
    }
    return { items: value.data, total, lastPage: Math.min(last, 10000), currentPage: current };
}
