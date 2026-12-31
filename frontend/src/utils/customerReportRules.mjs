export const reportTypes = Object.freeze(["business", "trip", "review", "user"]);
export const reportStatuses = Object.freeze(["pending", "reviewing", "resolved", "dismissed"]);
export const reportReasons = Object.freeze([
    ["Misleading information", "معلومات مضللة"],
    ["Inappropriate content", "محتوى غير لائق"],
    ["Harassment or abusive behavior", "إساءة أو مضايقة"],
    ["Safety concern", "مشكلة تتعلق بالسلامة"],
    ["Spam or fraud", "احتيال أو محتوى مزعج"],
    ["Other", "سبب آخر"],
]);
export const reportId = value => /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
export const reportStatus = value => reportStatuses.includes(value) ? value : "all";
export const reportPage = value => reportId(value) && Number(value) <= 10000 ? Number(value) : 1;
export function reportPath(status, page = 1) {
    const query = new URLSearchParams();
    if (reportStatus(status) !== "all") query.set("status", status);
    if (reportPage(page) !== 1) query.set("page", String(reportPage(page)));
    return "/account/reports" + (query.size ? "?" + query : "");
}
export function reportPayload(type, id, reason, description) {
    if (!reportTypes.includes(type) || !reportId(id) || !reportReasons.some(x => x[0] === reason)
        || typeof description !== "string" || [...description].length > 3000
        || (reason === "Other" && !description.trim())) return null;
    return { type, id: Number(id), reason, description: description.trim() || null };
}
export function reportTypeLabel(type, ar) {
    return ({ business: ["Provider", "مقدم خدمة"], trip: ["Group outing", "طلعة جماعية"],
        review: ["Review", "تقييم"], user: ["User", "مستخدم"] }[type] || ["Report", "بلاغ"])[ar ? 1 : 0];
}
export function reportStatusLabel(status, ar) {
    return ({ all: ["All", "الكل"], pending: ["Submitted", "تم الإرسال"], reviewing: ["Under review", "قيد المراجعة"],
        resolved: ["Resolved", "تمت المعالجة"], dismissed: ["Dismissed", "مرفوض"] }[status] || ["Unknown", "غير معروف"])[ar ? 1 : 0];
}
export function reportReasonLabel(reason, ar) {
    const known = reportReasons.find(x => x[0] === reason);
    return known ? known[ar ? 1 : 0] : reason;
}
export function isReport(item) {
    return Boolean(item && reportId(item.id) && reportId(item.reportable_id) && reportTypes.includes(item.reportable_type)
        && reportStatuses.includes(item.status) && typeof item.reason === "string"
        && (item.description == null || typeof item.description === "string")
        && typeof item.created_at === "string" && (item.resolved_at == null || typeof item.resolved_at === "string"));
}
export function validateReportPage(payload, status) {
    const data = payload?.data;
    const count = n => Number.isSafeInteger(n) && n >= 0;
    if (payload?.success !== true || !Array.isArray(data?.data) || !data.data.every(item => isReport(item)
        && (reportStatus(status) === "all" || item.status === status))
        || !count(data.total) || !count(data.current_page) || data.current_page < 1 || !count(data.last_page) || data.last_page < 1)
        throw new Error("Invalid reports response");
    return { items: data.data, total: data.total, page: data.current_page, lastPage: data.last_page };
}
export function reportTarget(item, ar) {
    if (!isReport(item)) return null;
    const target = item.target;
    const type = item.reportable_type;
    const name = type === "business" ? (ar ? target?.name_ar || target?.name_en : target?.name_en || target?.name_ar)
        : type === "trip" ? target?.title : null;
    return typeof name === "string" && name.trim()
        ? { name, path: type === "business" ? null : "/outings/" + Number(item.reportable_id) } : null;
}
