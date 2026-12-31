import { readExploreQuery, serializeExploreQuery, emptyExploreQuery, parseExploreResult } from "./exploreSearchRules.mjs";

export const mergedExploreDefaults = { ...emptyExploreQuery, place_page: 1, business_id: "", bookable_only: false };
const pageNumber = value => {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 1 && number <= 10000 ? number : 1;
};

export function readMergedExploreQuery(input) {
    const params = new URLSearchParams(input);
    const query = readExploreQuery(params);
    const businessId=params.get("business_id");
    return { ...query, business_id: /^[1-9]\d*$/.test(businessId??"") && Number.isSafeInteger(Number(businessId)) ? businessId : "", bookable_only: params.get("bookable") === "1", page: 1, place_page: pageNumber(params.has("place_page") ? params.get("place_page") : params.get("page")), sort: query.sort === "name" ? "name" : "latest" };
}
export function serializeMergedExploreQuery(query) {
    const params = serializeExploreQuery({ ...query, page: 1, sort: query.sort === "name" ? "name" : "latest" });
    if (query.business_id) params.set("business_id",query.business_id);
    if (query.bookable_only) params.set("bookable", "1");
    if (pageNumber(query.place_page) > 1) params.set("place_page", String(query.place_page));
    return params;
}
export function mergedExploreUrl(query) {
    const params = serializeMergedExploreQuery(query).toString();
    return params ? "/explore?" + params : "/explore";
}
export function legacyPlacesTarget(search, hash = "") {
    return mergedExploreUrl(readMergedExploreQuery(search)) + hash;
}
export function buildPlaceApiParams(query) {
    const params = { per_page: 6, page: pageNumber(query.place_page), sort: query.sort === "name" ? "name" : "latest" };
    for (const key of ["q", "location_id", "category_id", "date", "min_price", "max_price", "business_id"]) {
        if (String(query[key] ?? "") !== "") params[key] = query[key];
    }
    if (query.bookable_only) params.bookable_only = true;
    return params;
}
export function resetExplorePages(query, changes = {}) {
    return { ...query, ...changes, page: 1, place_page: 1 };
}

// Date availability is defined by the service API; business search supports base service price,
// but not date/slot overrides. Intersect both complete result sets before paginating places.
export async function searchFilteredPlaces(params, signal, fetchPlaces, fetchServices) {
    const { date, min_price, max_price, ...base } = params;
    const prices = {};
    if (String(min_price ?? "") !== "") prices.min_price = min_price;
    if (String(max_price ?? "") !== "") prices.max_price = max_price;
    if (!date) return fetchPlaces({ ...base, ...prices }, signal);
    async function all(fetcher, filters) {
        const rows = [];
        for (let page = 1; page <= 10000; page++) {
            if (signal?.aborted) throw new Error("Search cancelled.");
            const data = parseExploreResult(await fetcher({ ...filters, page, per_page: 50 }, signal));
            rows.push(...data.items);
            if (page >= data.lastPage) return rows;
        }
        throw new Error("Pagination limit exceeded.");
    }
    const serviceParams = { date, ...prices, sort: "latest" };
    if (base.location_id) serviceParams.location_id = base.location_id;
    const services = await all(fetchServices, serviceParams);
    const eligible = new Set(services.map(item => String(item.business_id ?? item.business?.id ?? "")).filter(Boolean));
    const matched = eligible.size ? (await all(fetchPlaces, base)).filter(item => eligible.has(String(item.id))) : [];
    const unique = [...new Map(matched.map(item => [String(item.id), item])).values()];
    const page = pageNumber(base.page);
    const perPage = base.per_page || 6;
    return { data: unique.slice((page - 1) * perPage, page * perPage), total: unique.length,
        last_page: Math.max(1, Math.ceil(unique.length / perPage)), current_page: page };
}
// Prioritize the requested everyday categories without inventing IDs or excluding any real category.
const priority = ["hotels", "resorts", "restaurants", "cafes", "chalets", "camps", "guesthouses"];
export function exploreCategories(categories) {
    const seen = new Set();
    return categories.filter(item => {
        const id = String(item?.id ?? "");
        if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0 ||
            seen.has(id) || item.is_active === false || item.is_active === 0 || (!item.name_en && !item.name_ar)) return false;
        seen.add(id);
        return true;
    }).sort((a, b) => {
        const rank = item => priority.includes(item.slug) ? priority.indexOf(item.slug) : priority.length;
        return rank(a) - rank(b);
    });
}
