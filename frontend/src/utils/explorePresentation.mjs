import { EXPLORE_PAGE_SIZE } from "./exploreSearchRules.mjs";
import { homeLocationLabels } from "./homeThemeRules.mjs";
import { formatFils, priceInFils } from "./experienceDetailsRules.mjs";

const removable = ["q", "location_id", "category_id", "date", "min_price", "max_price", "bookable_only", "business_id"];

export function removeExploreFilter(query, key) {
    if (!removable.includes(key)) return query;
    return { ...query, [key]: key==="bookable_only"?false:"", page: 1 };
}

export function exploreFilterSummaries(query, options, language) {
    const ar = language === "ar";
    const locationLabels = homeLocationLabels(options.locations, language);
    const category = options.categories.find(item => String(item.id) === query.category_id);
    const categoryName = category && (ar ? category.name_ar || category.name_en : category.name_en || category.name_ar);
    const labels = [
        ["q", query.q],
        ["business_id", query.business_id && (ar ? "مقدم خدمة محدد" : "Selected provider")],
        ["location_id", query.location_id && (locationLabels.get(query.location_id) || (ar ? "الموقع المحدد" : "Selected location"))],
        ["category_id", query.category_id && (categoryName || (ar ? "النشاط المحدد" : "Selected activity"))],
        ["date", query.date],
        ["min_price", query.min_price !== "" && query.min_price != null && (ar ? "الحد الأدنى: " : "Min: ") + formatFils(priceInFils(query.min_price), language)],
        ["max_price", query.max_price !== "" && query.max_price != null && (ar ? "الحد الأعلى: " : "Max: ") + formatFils(priceInFils(query.max_price), language)]
    ];
    return labels.filter(([, label]) => Boolean(label)).map(([key, label]) => ({ key, label }));
}

export function exploreResultRange(result) {
    if (!result || result.items.length === 0 || result.total <= 0) return null;
    const first = (result.currentPage - 1) * EXPLORE_PAGE_SIZE + 1;
    if (first > result.total) return null;
    return { first, last: Math.min(result.total, first + result.items.length - 1), total: result.total };
}

export function exploreCardFacts(experience) {
    const amount = experience.available_from_price ?? experience.price;
    const price = priceInFils(amount);
    const score = Number(experience.published_reviews_avg_rating);
    const reviews = Number(experience.published_reviews_count);
    const rating = Number.isFinite(score) && score >= 1 && score <= 5
        && Number.isSafeInteger(reviews) && reviews > 0
        ? { score, reviews } : null;
    return { price, from: experience.available_from_price != null, rating };
}
