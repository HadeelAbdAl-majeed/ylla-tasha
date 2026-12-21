import test from "node:test";
import assert from "node:assert/strict";

import {
    emptyBookingFilters,
    bookingStatuses,
    bookingPaymentTypes,
    formatLabel,
    formatMoney,
    formatDate,
    fullName,
    badgeColor,
    validateDateRange,
    makeBookingParams,
    getBookingRelations,
    getBookingDetailSections
} from "../src/utils/bookingRules.js";

test("Default filters match the admin API", () => {
    assert.deepEqual(emptyBookingFilters, {
        search: "",
        status: "",
        payment_type: "",
        date_from: "",
        date_to: ""
    });
});

test("All six booking statuses are supported", () => {
    assert.deepEqual(bookingStatuses, [
        "pending_payment",
        "confirmed",
        "completed",
        "cancelled",
        "expired",
        "no_show"
    ]);
});

test("All four payment types are supported", () => {
    assert.deepEqual(bookingPaymentTypes, [
        "full_payment",
        "deposit",
        "pay_on_arrival",
        "free_reservation"
    ]);
});

test("JOD uses three decimal places", () => {
    assert.equal(formatMoney("20.5"), "20.500 JOD");
});

test("Free bookings preserve zero amount", () => {
    assert.equal(formatMoney(0), "0.000 JOD");
});

test("Missing monetary values are not converted to zero", () => {
    assert.equal(formatMoney(null), "—");
    assert.equal(formatMoney(undefined), "—");
    assert.equal(formatMoney(""), "—");
});

test("Invalid monetary values are handled", () => {
    assert.equal(formatMoney("invalid"), "—");
    assert.equal(formatMoney(Infinity), "—");
});

test("Currency is preserved", () => {
    assert.equal(formatMoney("25", "USD"), "25.000 USD");
});

test("Thousands separator is preserved", () => {
    assert.equal(formatMoney(1250), "1,250.000 JOD");
});

test("Booking labels are formatted", () => {
    assert.equal(
        formatLabel("pending_payment"),
        "Pending Payment"
    );

    assert.equal(
        formatLabel("pay_on_arrival"),
        "Pay On Arrival"
    );
});

test("Missing labels are handled", () => {
    assert.equal(formatLabel(null), "—");
});

test("Dates use Jordan timezone", () => {
    const formatted = formatDate(
        "2026-12-14T09:00:00Z"
    );

    assert.match(formatted, /12:00/);
});

test("Invalid dates are handled", () => {
    assert.equal(formatDate("invalid"), "—");
    assert.equal(formatDate(null), "—");
});

test("Customer full name is preserved", () => {
    assert.equal(fullName({
        first_name: "Test",
        last_name: "Customer"
    }), "Test Customer");
});

test("Unavailable customer is handled", () => {
    assert.equal(
        fullName(null),
        "Unavailable Customer"
    );
});

test("Booking status colors match original design", () => {
    assert.equal(badgeColor("confirmed"), "success");
    assert.equal(badgeColor("completed"), "success");
    assert.equal(badgeColor("pending_payment"), "warning");
    assert.equal(badgeColor("cancelled"), "danger");
    assert.equal(badgeColor("expired"), "neutral");
    assert.equal(badgeColor("no_show"), "danger");
});

test("Valid date range is accepted", () => {
    assert.equal(validateDateRange(
        "2026-12-01",
        "2026-12-14"
    ), "");
});

test("Same-day date range is accepted", () => {
    assert.equal(validateDateRange(
        "2026-12-14",
        "2026-12-14"
    ), "");
});

test("Reversed date range is rejected", () => {
    assert.notEqual(validateDateRange(
        "2026-12-14",
        "2026-12-01"
    ), "");
});

test("Open-ended date ranges are accepted", () => {
    assert.equal(
        validateDateRange("2026-12-01", ""),
        ""
    );

    assert.equal(
        validateDateRange("", "2026-12-14"),
        ""
    );
});

test("Empty filters are omitted", () => {
    assert.deepEqual(
        makeBookingParams(emptyBookingFilters, 1),
        { page: 1 }
    );
});

test("Active filters use correct API field names", () => {
    assert.deepEqual(makeBookingParams({
        search: " YT-123 ",
        status: "confirmed",
        payment_type: "deposit",
        date_from: "2026-12-01",
        date_to: "2026-12-14"
    }, 2), {
        page: 2,
        search: "YT-123",
        status: "confirmed",
        payment_type: "deposit",
        date_from: "2026-12-01",
        date_to: "2026-12-14"
    });
});

test("Unknown filter fields are omitted", () => {
    assert.deepEqual(makeBookingParams({
        ...emptyBookingFilters,
        unexpected: "value"
    }), { page: 1 });
});

test("Nested booking relations are extracted", () => {
    const booking = {
        availability_slot: {
            id: 1,
            service: {
                id: 2,
                business: { id: 3 }
            }
        }
    };

    const result = getBookingRelations(booking);

    assert.equal(result.slot.id, 1);
    assert.equal(result.service.id, 2);
    assert.equal(result.business.id, 3);
});

test("Missing relations do not crash rendering", () => {
    assert.deepEqual(getBookingRelations({}), {
        slot: null,
        service: null,
        business: null
    });
});

test("All five original detail sections are preserved", () => {
    const sections = getBookingDetailSections({
        id: 1,
        status: "confirmed"
    });

    assert.deepEqual(
        sections.map(section => section.title),
        [
            "Booking Information",
            "Customer Information",
            "Service & Schedule",
            "Financial Information",
            "Booking Timeline"
        ]
    );
});

test("Financial details preserve zero and null values", () => {
    const sections = getBookingDetailSections({
        total_amount: "0.000",
        deposit_amount: null,
        commission_rate: "0.00",
        currency: "JOD"
    });

    const financial = Object.fromEntries(
        sections.find(section =>
            section.title === "Financial Information"
        ).fields
    );

    assert.equal(financial["Total Amount"], "0.000 JOD");
    assert.equal(financial["Deposit Amount"], "—");
    assert.equal(financial["Commission Rate"], "0.00%");
});

test("Booking timeline preserves cancellation reason", () => {
    const sections = getBookingDetailSections({
        status: "cancelled",
        cancellation_reason: "Customer requested cancellation"
    });

    const timeline = Object.fromEntries(
        sections.find(section =>
            section.title === "Booking Timeline"
        ).fields
    );

    assert.equal(
        timeline["Cancellation Reason"],
        "Customer requested cancellation"
    );
});