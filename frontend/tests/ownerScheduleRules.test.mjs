import test from "node:test";
import assert from "node:assert/strict";
import { ownerText, ownerName, jordanDay, weekStart, shiftDay, weekDays, slotsOnDay, dayLabel, scheduleDate, bookingActionHint } from "../src/utils/ownerScheduleRules.js";

const overnight = { id: 1, starts_at: "2030-01-02T20:00:00Z", ends_at: "2030-01-02T23:00:00Z" };
const boundary = { id: 2, starts_at: "2030-01-02T19:00:00Z", ends_at: "2030-01-02T21:00:00Z" };
const invalid = { id: 3, starts_at: "invalid", ends_at: "invalid" };
const booking = { status: "confirmed", availability_slot: { starts_at: "2030-01-02T10:00:00Z", ends_at: "2030-01-02T12:00:00Z" } };
const start = Date.parse(booking.availability_slot.starts_at);
const end = Date.parse(booking.availability_slot.ends_at);

test("Jordan civil day differs from UTC at midnight", () => {
    assert.equal(jordanDay("2030-01-02T21:00:00Z"), "2030-01-03");
    assert.equal(jordanDay("2030-01-02T20:59:59Z"), "2030-01-02");
});
test("Week starts Sunday and crosses the year", () => {
    assert.equal(weekStart("2030-01-02"), "2029-12-30");
    assert.deepEqual(weekDays("2029-12-30"), ["2029-12-30","2029-12-31","2030-01-01","2030-01-02","2030-01-03","2030-01-04","2030-01-05"]);
    assert.equal(shiftDay("2030-01-01", -7), "2029-12-25");
});
test("An overnight slot is visible on both overlapping Jordan dates", () => {
    assert.deepEqual(slotsOnDay([overnight], "2030-01-02"), [overnight]);
    assert.deepEqual(slotsOnDay([overnight], "2030-01-03"), [overnight]);
});
test("A slot ending at midnight is not counted on the next day", () => {
    assert.deepEqual(slotsOnDay([boundary], "2030-01-03"), []);
});
test("Invalid or zero-length intervals do not appear on calendar days", () => {
    assert.deepEqual(slotsOnDay([invalid, { ...boundary, ends_at: boundary.starts_at }], "2030-01-02"), []);
});
test("All dates preserves all records even if schedule is invalid", () => {
    const slots = [overnight, boundary, invalid];
    assert.equal(slotsOnDay(slots, ""), slots);
});
test("Calendar and schedule labels support English and Arabic", () => {
    assert.match(dayLabel("2030-01-02", false), /Jan/);
    assert.match(dayLabel("2030-01-02", true), /[\u0600-\u06ff]/);
    assert.match(scheduleDate("2030-01-02T07:00:00Z", false), /10:00/);
    assert.equal(scheduleDate(null, false), "—");
});
test("Localized names fall back to the other language", () => {
    assert.equal(ownerName({ name_en: "Cafe", name_ar: "مقهى" }, true), "مقهى");
    assert.equal(ownerName({ name_en: "Cafe" }, true), "Cafe");
    assert.equal(ownerName(null, false), "—");
    assert.equal(ownerText(true, "Confirmed"), "مؤكد");
    assert.equal(ownerText(false, "Confirmed"), "Confirmed");
});
test("Booking check-in hints follow the real action time boundaries", () => {
    assert.equal(bookingActionHint(booking, start - 1), "Check-in opens at the scheduled start.");
    assert.equal(bookingActionHint(booking, start), "Check-in is available now.");
    assert.equal(bookingActionHint(booking, end), "Check-in is available now.");
    assert.equal(bookingActionHint(booking, end + 1), "The check-in window has ended.");
});
test("Checked-in booking explains completion availability", () => {
    const checked = { ...booking, checked_in_at: booking.availability_slot.starts_at };
    assert.equal(bookingActionHint(checked, end - 1), "Completion becomes available at the scheduled end after check-in.");
    assert.equal(bookingActionHint(checked, end), "Ready to complete.");
});
test("Cancelled and pending-payment bookings are distinguished", () => {
    assert.equal(bookingActionHint({ ...booking, status: "cancelled" }, start), "This booking is no longer actionable.");
    assert.equal(bookingActionHint({ ...booking, status: "pending_payment" }, start), "Awaiting payment.");
    assert.equal(bookingActionHint({ ...booking, availability_slot: null }, start), "This booking has no valid schedule.");
});
