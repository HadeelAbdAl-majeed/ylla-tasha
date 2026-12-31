export const adminUserPageSizes = [10, 25, 50];
export function normalizeAdminUserPageSize(value) {
    const size = Number(value);
    return adminUserPageSizes.includes(size) ? size : 10;
}
export function adminUserDeleteReason(user) {
    if (!user || user.role !== "customer") return "protected";
    if (user.has_business_records === true || user.has_business_records === 1) return "business";
    return user.has_business_records === false || user.has_business_records === 0 ? "" : "unknown";
}
const arabic = { customer:"عميل", admin:"مدير", active:"نشط", suspended:"موقوف", banned:"محظور", not_applied:"لم يتقدم", pending:"قيد المراجعة", approved:"معتمد", rejected:"مرفوض", en:"الإنجليزية", ar:"العربية" };
export function adminUserLabel(value, language) {
    const key = String(value ?? "");
    if (language === "ar" && Object.hasOwn(arabic,key)) return arabic[key];
    return key ? key.replaceAll("_"," ").replace(/\b\w/g, char => char.toUpperCase()) : "—";
}
export function adminUserPayload(form, editing) {
    const payload = Object.fromEntries(["first_name","last_name","email","phone","status","preferred_language"].map(key=>[key,form[key]]));
    if (!editing || form.password) payload.password = form.password;
    return payload;
}
export function validateAdminUserPassword(value, editing = false) {
    if (editing && value === "") return true;
    return typeof value === "string" && [...value].length >= 8 && new TextEncoder().encode(value).length <= 72;
}
