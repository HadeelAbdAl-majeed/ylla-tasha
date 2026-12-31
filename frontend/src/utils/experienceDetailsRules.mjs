import { getJordanDate, isSearchDate } from "./publicSearchRules.mjs";

export function validExperienceId(value) {
    const text = String(value ?? "");
    return /^\d+$/.test(text) && Number.isSafeInteger(Number(text)) && Number(text) > 0;
}

export function experiencePath(id, date = "") {
    if (!validExperienceId(id)) return "/explore";
    return `/experiences/${id}${isSearchDate(date) ? `?date=${date}` : ""}`;
}

export function initialBookingDate(value, now) {
    const today = getJordanDate(now);
    return isSearchDate(value) && value >= today ? value : today;
}

export function priceInFils(value) {
    if (typeof value !== "string" && typeof value !== "number") return null;
    const text = String(value);
    if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(text)) return null;
    const [whole, fraction = ""] = text.split(".");
    const result = Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
    return Number.isSafeInteger(result) && result <= 999999999999 ? result : null;
}

export function estimateTotal(price, quantity, remaining) {
    const unit = priceInFils(price);
    const limit = Math.min(Number(remaining), 1000);
    if (unit === null || !Number.isInteger(quantity) || quantity < 1
        || !Number.isInteger(limit) || quantity > limit) return null;
    const total = unit * quantity;
    return Number.isSafeInteger(total) && total <= 999999999999 ? total : null;
}

export function formatFils(fils, language) {
    if (fils === null || !Number.isSafeInteger(fils)) return "—";
    return new Intl.NumberFormat(language === "ar" ? "ar-JO" : "en-JO", {
        style: "currency", currency: "JOD", minimumFractionDigits: 3, maximumFractionDigits: 3
    }).format(fils / 1000);
}

export function pricingUnit(unit, ar) {
    const labels = {
        per_person: ["person", "شخص"], per_group: ["group", "مجموعة"],
        per_hour: ["hour", "ساعة"], per_day: ["day", "يوم"],
        per_night: ["night", "ليلة"], per_unit: ["unit", "وحدة"], fixed: ["booking", "حجز"]
    };
    return labels[unit]?.[ar ? 1 : 0] || (ar ? "وحدة" : "unit");
}

export function usableSlots(payload, date, now) {
    if (!Array.isArray(payload?.data)) throw new Error("Invalid availability response.");
    return payload.data.filter(slot => {
        const starts = new Date(slot.starts_at);
        const ends = new Date(slot.ends_at);
        return validExperienceId(slot.id) && Number.isInteger(Number(slot.remaining_capacity))
            && Number(slot.remaining_capacity) > 0 && priceInFils(slot.price) !== null
            && Number.isFinite(starts.getTime()) && Number.isFinite(ends.getTime())
            && starts > now && ends > starts && (!date || getJordanDate(starts) === date);
    });
}

export function safeExploreReturn(value) {
    return typeof value === "string" && (value === "/explore" || value.startsWith("/explore?"))
        ? value : "/explore";
}

// The importer stores attribution in a trailing section of the bilingual description.
// Preserve every credit, but keep it out of the booking description.
export function splitExperienceDescription(value) {
    const text = typeof value === "string" ? value : "";
    const marker = /^[ \t]*(?:Photo credits|Reference imagery|مصادر الصور(?: المرجعية)?)[ \t]*:[ \t]*\r?$/im.exec(text);
    if (!marker) return { description: text, credits: "" };
    return { description: text.slice(0, marker.index).trimEnd(), credits: text.slice(marker.index + marker[0].length).trim() };
}
