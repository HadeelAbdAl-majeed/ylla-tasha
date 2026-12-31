export const favoriteTypes = ["all", "service", "business", "trip"];
export const favoriteType = value => favoriteTypes.includes(value) ? value : "all";
export const favoriteId = value => /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
export const favoritePage = value => favoriteId(value) && Number(value) <= 10000 ? Number(value) : 1;
export const favoriteKey = (type, id) => favoriteTypes.slice(1).includes(type) && favoriteId(id) ? type + ":" + Number(id) : null;
export function favoritePath(type = "all", page = 1) {
    const query = new URLSearchParams();
    if (favoriteType(type) !== "all") query.set("type", type);
    if (favoritePage(page) > 1) query.set("page", String(favoritePage(page)));
    return "/account/saved" + (query.size ? "?" + query : "");
}
export function favoriteIds(values) {
    return [...new Set(values.filter(favoriteId).map(Number))].sort((a,b) => a-b).slice(0,50);
}
export function parseFavoriteStatus(payload, requested) {
    const ids = payload?.saved_ids;
    if (!Array.isArray(ids) || ids.some(id => !favoriteId(id) || !requested.includes(Number(id)))) throw new Error("Invalid favorite status");
    return favoriteIds(ids);
}
export function parseFavoriteList(payload) {
    const page = payload?.data;
    if (payload?.success !== true || !page || !Array.isArray(page.data) ||
        !Number.isSafeInteger(page.current_page) || page.current_page < 1 ||
        !Number.isSafeInteger(page.last_page) || page.last_page < 1 ||
        !Number.isSafeInteger(page.total) || page.total < 0 ||
        page.data.some(item => !favoriteKey(item.favoritable_type,item.favoritable_id) || !favoriteId(item.id)
            || (item.target !== null && (!item.target || Number(item.target.id) !== Number(item.favoritable_id))))) {
        throw new Error("Invalid saved items response");
    }
    return { items: page.data, page: page.current_page, lastPage: page.last_page, total: page.total };
}
