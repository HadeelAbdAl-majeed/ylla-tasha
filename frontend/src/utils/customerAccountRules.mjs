import { validExperienceId } from "./experienceDetailsRules.mjs";
import { getJordanDate } from "./publicSearchRules.mjs";
import { bookingResume } from "./customerAuthRules.mjs";
import { checkoutPath } from "./checkoutRules.mjs";

export const accountFilters = ["all", "upcoming", "pending", "completed"];
const statuses = ["pending_payment", "confirmed", "completed", "cancelled", "expired", "no_show"];
export function accountFilter(value) {
    return accountFilters.includes(value) ? value : "all";
}
export function accountPage(value) {
    return /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 100000 ? Number(value) : 1;
}
export function accountListPath(filter, page = 1) {
    const q = new URLSearchParams();
    const normalized = accountFilter(filter), number = accountPage(page);
    if (normalized !== "all") q.set("filter", normalized);
    if (number !== 1) q.set("page", String(number));
    return "/account/bookings" + (q.size ? "?" + q : "");
}
export function accountBookingPath(id, filter, page) {
    if (!validExperienceId(id)) return accountListPath(filter, page);
    return accountListPath(filter, page).replace("/account/bookings", `/account/bookings/${Number(id)}`);
}
export function accountBookingStatus(item) {
    if (statuses.includes(item?.display_status)) return item.display_status;
    return statuses.includes(item?.status) ? item.status : "unknown";
}
export function isAccountBooking(item) {
    return Boolean(item && validExperienceId(item.id) && typeof item.booking_number === "string" && item.booking_number.trim()
        && statuses.includes(item.status));
}
export function validateAccountPage(payload) {
    const v = payload?.data;
    if (!Array.isArray(v?.data) || !v.data.every(isAccountBooking)
        || !Number.isSafeInteger(v.total) || v.total < 0
        || !Number.isSafeInteger(v.last_page) || v.last_page < 1
        || !Number.isSafeInteger(v.current_page) || v.current_page < 1) throw new Error("Invalid booking list");
    return v;
}
export function validateAccountDashboard(payload) {
    const d = payload?.dashboard;
    if (!d || !["upcoming", "pending", "completed"].every(k => Number.isSafeInteger(d.summary?.[k]) && d.summary[k] >= 0)
        || !["upcoming", "pending", "recent"].every(k => Array.isArray(d[k]) && d[k].every(isAccountBooking))) {
        throw new Error("Invalid account dashboard");
    }
    return d;
}
export function accountPaymentPath(item) {
    if (accountBookingStatus(item) !== "pending_payment" || item?.sandbox_payment_available !== true) return null;
    const slot = item.availability_slot;
    const start = new Date(slot?.starts_at);
    if (!Number.isFinite(start.getTime()) || !validExperienceId(slot?.service_id) || !validExperienceId(item.id)) return null;
    const date = getJordanDate(start);
    if (!bookingResume(date, item.availability_slot_id, item.quantity)) return null;
    return checkoutPath(slot.service_id, date, item.availability_slot_id, item.quantity, item.id);
}
