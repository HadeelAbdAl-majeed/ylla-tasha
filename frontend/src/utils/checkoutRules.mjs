import { priceInFils, validExperienceId } from "./experienceDetailsRules.mjs";
import { customerBookingReturn } from "./customerAuthRules.mjs";

const types = ["full_payment", "deposit", "pay_on_arrival", "free_reservation"];
export const isFingerprint = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
export const isCheckoutKey = value => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);

export function checkoutPath(experienceId, date, slot, quantity, bookingId) {
    const path = customerBookingReturn(experienceId, date, slot, quantity);
    if (!path.startsWith("/experiences/")) return "/explore";
    return path + (path.includes("?") ? "&" : "?") + "checkout=1" +
        (validExperienceId(bookingId) ? "&booking=" + Number(bookingId) : "");
}

export function checkoutTotals(value) {
    if (!value || value.currency !== "JOD" || !types.includes(value.payment_type)) return null;
    const total = priceInFils(value.total_amount), unit = priceInFils(value.unit_price);
    const discount = priceInFils(value.discount_amount), subtotal = priceInFils(value.subtotal);
    const quantity = Number(value.quantity);
    if ([total, unit, subtotal, discount].includes(null) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000
        || unit * quantity !== subtotal || subtotal - discount !== total) return null;
    const due = value.payment_type === "full_payment" ? total :
        value.payment_type === "deposit" ? priceInFils(value.deposit_amount) : 0;
    if (due === null || due > total || (value.payment_type === "free_reservation" && total !== 0)
        || (value.payment_type === "deposit" && total > 0 && due === 0)) return null;
    return { total, unit, subtotal, discount, due, balance: total - due, quantity };
}

export function isCheckoutQuote(quote, experienceId, selection) {
    const start = new Date(quote?.starts_at), end = new Date(quote?.ends_at);
    return Boolean(checkoutTotals(quote) && isFingerprint(quote.checkout_fingerprint)
        && Number(quote.service_id) === Number(experienceId)
        && Number(quote.availability_slot_id) === Number(selection.slotId)
        && Number(quote.quantity) === selection.quantity
        && Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) && end > start);
}

export function isCheckoutBooking(booking, experienceId, selection, id) {
    return Boolean(checkoutTotals(booking) && validExperienceId(booking.id)
        && (!id || Number(booking.id) === Number(id))
        && Number(booking.availability_slot?.service_id) === Number(experienceId)
        && Number(booking.availability_slot_id) === Number(selection.slotId)
        && Number(booking.quantity) === selection.quantity
        && typeof booking.booking_number === "string" && booking.booking_number.length > 0);
}

export function checkoutStorageKey(userId, experienceId, selection) {
    return `yt-checkout-v1:${userId}:${experienceId}:${selection.slotId}:${selection.quantity}`;
}

export function validAttempt(value) {
    return Boolean(value && isCheckoutKey(value.key) && isFingerprint(value.fingerprint)
        && (value.bookingId == null || validExperienceId(value.bookingId)));
}
