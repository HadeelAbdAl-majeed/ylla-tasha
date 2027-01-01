const t = (ar, en, arabic) => ar ? arabic : en;
const nameFor = (value, ar) => ar ? value?.name_ar || value?.name_en : value?.name_en || value?.name_ar;
export function dateFor(value, ar) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", {
        dateStyle: "medium", timeZone: "Asia/Amman"
    }).format(date) : "";
}
export function reviewItem(item, submitted, ar) {
    const slot = submitted ? item.booking?.availability_slot : item.availability_slot;
    const service = submitted ? item.service : slot?.service;
    const business = submitted ? item.business : service?.business;
    return {
        title: nameFor(service, ar) || nameFor(business, ar) || t(ar, "Past experience", "تجربة سابقة"),
        provider: [service && nameFor(business, ar), nameFor(business?.location, ar)].filter(Boolean).join(" · "),
        date: dateFor(slot?.starts_at || (submitted ? null : item.completed_at), ar)
    };
}
