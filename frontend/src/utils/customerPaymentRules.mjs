import { priceInFils, formatFils } from "./experienceDetailsRules.mjs";

export const paymentStatuses = Object.freeze(["pending", "paid", "failed", "cancelled", "partially_refunded", "refunded"]);
export const refundStatuses = Object.freeze(["pending", "processing", "refunded", "failed", "rejected"]);
const methods = ["card", "cash", "wallet", "bank_transfer"];
export const paymentId = value => /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
export const paymentPage = value => paymentId(value) && Number(value) <= 10000 ? Number(value) : 1;
export const paymentStatus = value => paymentStatuses.includes(value) ? value : "all";
export function paymentPath(status = "all", page = 1, bookingId = null) {
    const q = new URLSearchParams();
    if (paymentStatus(status) !== "all") q.set("status", status);
    if (paymentId(bookingId)) q.set("booking_id", String(paymentId(bookingId)));
    if (paymentPage(page) !== 1) q.set("page", String(paymentPage(page)));
    return "/account/payments" + (q.size ? "?" + q : "");
}
const currencyCode = value => typeof value === "string" && /^[A-Z]{3}$/.test(value);
const positive = value => (priceInFils(value) ?? 0) > 0;
const optionalDate = value => value == null || (typeof value === "string" && Number.isFinite(new Date(value).getTime()));
export function validRefund(item, parentId) {
    return Boolean(item && paymentId(item.id) && paymentId(item.payment_id) === paymentId(parentId)
        && positive(item.amount) && refundStatuses.includes(item.status) && optionalDate(item.refunded_at) && optionalDate(item.created_at));
}
export function validPayment(item) {
    return Boolean(item && paymentId(item.id) && paymentId(item.booking_id) && positive(item.amount)
        && currencyCode(item.currency) && paymentStatuses.includes(item.status) && methods.includes(item.payment_method)
        && typeof item.is_sandbox === "boolean" && optionalDate(item.paid_at) && optionalDate(item.created_at)
        && (item.booking == null || (paymentId(item.booking.id) === paymentId(item.booking_id)
            && typeof item.booking.booking_number === "string" && Boolean(item.booking.booking_number.trim())))
        && Array.isArray(item.refunds) && item.refunds.every(row => validRefund(row, item.id)));
}
export function validatePaymentPage(payload, status, bookingId) {
    const d = payload?.data;
    if (payload?.success !== true || !Array.isArray(d?.data) || !d.data.every(item => validPayment(item)
        && (paymentStatus(status) === "all" || item.status === status)
        && (!paymentId(bookingId) || paymentId(item.booking_id) === paymentId(bookingId)))
        || !Number.isSafeInteger(d.total) || d.total < 0
        || !Number.isSafeInteger(d.current_page) || d.current_page < 1
        || !Number.isSafeInteger(d.last_page) || d.last_page < 1)
        throw new Error("Invalid payment history");
    return { items: d.data, total: d.total, page: d.current_page, lastPage: d.last_page };
}
export function paymentAmount(amount, currency, ar) {
    const fils = priceInFils(amount);
    if (fils === null || !currencyCode(currency)) return "—";
    if (currency === "JOD") return formatFils(fils, ar ? "ar" : "en");
    // Historical currencies are rendered as stored, without conversion or rounding to JOD.
    return new Intl.NumberFormat(ar ? "ar-JO" : "en-JO", { style: "currency", currency,
        currencyDisplay: "code", minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(fils / 1000);
}
export function paymentStatusLabel(value, ar) {
    return ({ all: ["All statuses", "كل الحالات"], pending: ["Pending", "قيد الانتظار"], paid: ["Paid", "مدفوع"],
        failed: ["Failed", "فشل"], cancelled: ["Cancelled", "ملغى"], partially_refunded: ["Partially refunded", "مسترد جزئياً"],
        refunded: ["Refunded", "مسترد"], processing: ["Processing", "قيد المعالجة"], rejected: ["Rejected", "مرفوض"] }[value]
        || ["Unknown", "غير معروف"])[ar ? 1 : 0];
}
export function paymentMethodLabel(value, ar) {
    return ({ card: ["Card", "بطاقة"], cash: ["Cash", "نقداً"], wallet: ["Wallet", "محفظة"], bank_transfer: ["Bank transfer", "تحويل بنكي"] }[value]
        || ["Unknown", "غير معروف"])[ar ? 1 : 0];
}
