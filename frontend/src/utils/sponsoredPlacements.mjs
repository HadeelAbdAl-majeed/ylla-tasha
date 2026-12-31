const types = new Set(["homepage_banner", "featured", "category", "sponsored_offer"]);
const id = value => /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value));
const title = (data, language) => {
    const first = language === "ar" ? data?.title_ar : data?.title_en;
    const second = language === "ar" ? data?.title_en : data?.title_ar;
    return [first, second].find(value => typeof value === "string" && value.trim())?.trim() || "";
};

export function categoryAdPlacement(query) {
    return id(query.category_id) && query.page === 1 && query.sort === "latest"
        && !query.business_id && !query.q && !query.location_id && !query.date && query.min_price === "" && query.max_price === "";
}

export function offerAdPlacement(params) {
    return !["offer_id", "q", "location_id", "category_id", "sort", "page"].some(key => params.get(key));
}

export function placementParams(placement, categoryId, limit) {
    if (!types.has(placement) || !Number.isInteger(limit) || limit < 1 || limit > 3) return null;
    if (placement === "category" && !id(categoryId)) return null;
    return {
        type: placement,
        per_page: limit,
        ...(placement === "category" ? { category_id: String(categoryId) } : {})
    };
}

export function adCards(rows, placement, language, now, limit) {
    if (!types.has(placement) || !Array.isArray(rows) || !Number.isFinite(now)
        || !Number.isInteger(limit) || limit < 1 || limit > 3) return [];
    const seenAds = new Set();
    const seenTargets = new Set();
    const cards = [];
    for (const item of rows) {
        const starts = Date.parse(item?.starts_at);
        const ends = Date.parse(item?.ends_at);
        const name = title(item, language);
        const business = item?.business;
        const provider = title({title_en: business?.name_en, title_ar: business?.name_ar}, language);
        if (item?.type !== placement || !id(item.id) || !id(item.business_id)
            || String(business?.id) !== String(item.business_id) || !name || !provider
            || !(starts <= now && now < ends) || seenAds.has(String(item.id))) continue;
        if (placement === "sponsored_offer" ? !id(item.offer_id) : item.offer_id != null) continue;
        const to = placement === "sponsored_offer" ? "/offers?offer_id=" + item.offer_id : "/explore?business_id=" + item.business_id;
        if (seenTargets.has(to)) continue;
        cards.push({ id: String(item.id), name, provider, to, isSandbox: item.is_sandbox === true });
        seenAds.add(String(item.id));
        seenTargets.add(to);
        if (cards.length === limit) break;
    }
    return cards;
}
