// URL-safe filters shared by the community listing and its pagination.
import { tripId, tripMoney, tripPage, jordanInstant } from "./tripRules.mjs";

export const audiences = ["anyone", "women", "men", "families"];
export const costBases = ["estimate", "per_person", "shared_total"];
export const sorts = ["soonest", "latest", "price_asc"];
export const validDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !!jordanInstant(value + "T00:00") && value < "2038-01-01";
export const validAge = value => /^\d{2}$/.test(String(value)) && Number(value) >= 18 && Number(value) <= 99;

export function readCommunityFilters(params) {
    const get = key => params.get(key) || "";
    const id = key => tripId(get(key)) ? String(Number(get(key))) : "";
    const day = key => validDay(get(key)) ? get(key) : "";
    const from = day("from"), to = day("to");
    return {
        q: get("q").trim().slice(0,100), location_id: id("location_id"), category_id: id("category_id"),
        budget: tripMoney(get("budget")) && Number(get("budget")) <= 999999999 ? get("budget") : "",
        from, to: from && to && to < from ? "" : to,
        audience: audiences.includes(get("audience")) ? get("audience") : "",
        posted_by: ["member","provider"].includes(get("posted_by")) ? get("posted_by") : "",
        age: validAge(get("age")) ? get("age") : "",
        sort: sorts.includes(get("sort")) ? get("sort") : "soonest",
        page: tripPage(get("page"))
    };
}
export function communitySearch(filters) {
    const params = new URLSearchParams();
    const clean = readCommunityFilters(new URLSearchParams(Object.entries(filters).filter(([,v])=>v!==null && v!==undefined)));
    for (const [key,value] of Object.entries(clean)) {
        if (value !== "" && !(key==="page" && value===1) && !(key==="sort" && value==="soonest")) params.set(key,String(value));
    }
    return params;
}
export function communityApiFilters(filters) {
    const {page, ...rest} = filters;
    return Object.fromEntries(Object.entries(rest).filter(([,value])=>value!==""));
}
export function participationPreferences(form) {
    const audience = form.audience || "anyone", cost_basis = form.cost_basis || "estimate";
    const min = form.min_age || "", max = form.max_age || "";
    if (!audiences.includes(audience) || !costBases.includes(cost_basis) ||
        (min && !validAge(min)) || (max && !validAge(max)) ||
        (min && max && Number(min)>Number(max))) throw new Error("preferences");
    return {audience,cost_basis,min_age:min?Number(min):null,max_age:max?Number(max):null};
}
export const hasPreferences = trip => (trip.audience && trip.audience!=="anyone") || !!trip.min_age || !!trip.max_age;
export function preferenceLabels(trip, ar) {
    const audience = {anyone:["Anyone","الجميع"],women:["Women only","للنساء فقط"],men:["Men only","للرجال فقط"],families:["Families","للعائلات"]};
    const result = [audience[trip.audience || "anyone"]?.[ar?1:0] || audience.anyone[ar?1:0]];
    if (trip.min_age || trip.max_age) result.push(ar ? `العمر ${trip.min_age||18}–${trip.max_age||99}` : `Ages ${trip.min_age||18}–${trip.max_age||99}`);
    return result;
}
