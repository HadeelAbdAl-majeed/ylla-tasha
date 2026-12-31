import { destinationExploreUrl, homeExploreUrl } from "./exploreSearchRules.mjs";

const shortcuts = [
    { key: "restaurants", slug: "restaurants", en: "Restaurants", ar: "المطاعم" },
    { key: "cafes", slug: "cafes", en: "Cafés", ar: "المقاهي" },
    { key: "entertainment", slug: "entertainment", en: "Entertainment", ar: "الترفيه" },
    { key: "outdoor", slug: "adventure", en: "Outdoor", ar: "المغامرات" },
    { key: "culture", slug: "local-experiences", en: "Culture", ar: "التجارب المحلية" }
];

export function homeShortcuts(categories = []) {
    return shortcuts.flatMap(item => {
        const category = categories.find(c => c.slug === item.slug);
        const id = String(category?.id ?? "");
        return /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0
            ? [{ ...item, id }] : [];
    });
}

export function categoryTarget(id) {
    return homeExploreUrl({ activity: String(id ?? "") });
}

export function homeDestinationTarget(destination, locations) {
    return destinationExploreUrl(destination, locations);
}

const locationTypes = {
    country: { en: "Country", ar: "دولة" },
    governorate: { en: "Governorate", ar: "محافظة" },
    city: { en: "City", ar: "مدينة" },
    district: { en: "District", ar: "لواء" },
    area: { en: "Area", ar: "منطقة" }
};

export function homeLocationLabels(locations = [], language = "en") {
    const ar = language === "ar";
    const name = item => ar ? item.name_ar || item.name_en : item.name_en || item.name_ar;
    const labels = new Map();
    const counts = new Map();
    for (const item of locations) {
        const label = name(item);
        counts.set(label, (counts.get(label) || 0) + 1);
    }
    const byId = new Map(locations.map(item => [String(item.id), item]));
    for (const item of locations) {
        const label = name(item);
        const type = locationTypes[item.type]?.[ar ? "ar" : "en"];
        const parent = byId.get(String(item.parent_id));
        const parentName = parent ? name(parent) : "";
        const detail = [type, parentName && parentName !== label ? parentName : ""].filter(Boolean).join(" · ");
        labels.set(String(item.id), counts.get(label) > 1 && detail ? `${label} — ${detail}` : label);
    }
    return labels;
}

// Public outing search offers governorates, while detailed locations remain available
// for card addresses, owner forms and the discovery API's descendant-based queries.
export function governorateLocations(locations = []) {
    return locations.filter(item => item.type === "governorate")
        .sort((a, b) => String(a.name_en || a.name_ar).localeCompare(String(b.name_en || b.name_ar), "en"));
}

export function governorateLocationId(locations = [], id = "") {
    const byId = new Map(locations.map(item => [String(item.id), item]));
    const seen = new Set();
    let item = byId.get(String(id));
    while (item && !seen.has(String(item.id))) {
        if (item.type === "governorate") return String(item.id);
        seen.add(String(item.id));
        item = byId.get(String(item.parent_id));
    }
    return "";
}
