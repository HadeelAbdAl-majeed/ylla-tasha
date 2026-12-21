import test from "node:test";
import assert from "node:assert/strict";

import {
    paymentStatuses,
    paymentTargets,
    paymentMethods,
    paymentProviders,
    emptyPaymentFilters,
    formatLabel,
    formatMoney,
    formatDate,
    paymentTarget,
    payerName,
    badgeColor,
    validateDateRange,
    makePaymentParams
} from "../src/utils/adminPaymentRules.js";

test("All six payment statuses are supported", () => {
    assert.equal(paymentStatuses.length, 6);
});

test("All payment targets are supported", () => {
    assert.equal(paymentTargets.length, 3);
});

test("All payment methods are supported", () => {
    assert.equal(paymentMethods.length, 4);
});

test("Both payment providers are supported", () => {
    assert.equal(paymentProviders.length, 2);
});

test("Payment labels are readable", () => {
    assert.equal(formatLabel("partially_refunded"), "Partially Refunded");
});

test("Missing label is handled", () => {
    assert.equal(formatLabel(null), "—");
});

test("JOD has three decimal places", () => {
    assert.equal(formatMoney("20"), "20.000 JOD");
});

test("Fils are preserved", () => {
    assert.equal(formatMoney("0.001"), "0.001 JOD");
});

test("Invalid money is handled", () => {
    assert.equal(formatMoney("invalid"), "—");
});

test("Missing amount is not represented as zero", () => {
    assert.equal(formatMoney(null), "—");
});

test("Currency is preserved", () => {
    assert.equal(formatMoney("10", "USD"), "10.000 USD");
});

test("Booking target is detected", () => {
    assert.equal(paymentTarget({ booking_id: 5 }).type, "booking");
});

test("Booking number is displayed", () => {
    assert.equal(paymentTarget({
        booking_id: 5,
        booking: { booking_number: "BK-123" }
    }).label, "BK-123");
});

test("Subscription target is detected", () => {
    assert.equal(
        paymentTarget({ subscription_id: 7 }).type,
        "subscription"
    );
});

test("Advertisement target is detected", () => {
    assert.equal(
        paymentTarget({ advertisement_id: 8 }).type,
        "advertisement"
    );
});

test("Advertisement title is displayed", () => {
    assert.equal(paymentTarget({
        advertisement_id: 8,
        advertisement: { title_en: "Visit Petra" }
    }).label, "Visit Petra");
});

test("Missing target is handled", () => {
    assert.equal(paymentTarget({}).type, null);
});

test("Payer name is formatted", () => {
    assert.equal(payerName({
        user: { first_name: "Test", last_name: "User" }
    }), "Test User");
});

test("Missing payer relation uses user ID", () => {
    assert.equal(payerName({ user_id: 9 }), "User #9");
});

test("Paid status uses success color", () => {
    assert.equal(badgeColor("paid"), "success");
});

test("Pending status uses warning color", () => {
    assert.equal(badgeColor("pending"), "warning");
});

test("Failed status uses danger color", () => {
    assert.equal(badgeColor("failed"), "danger");
});

test("Refunded status uses neutral color", () => {
    assert.equal(badgeColor("refunded"), "neutral");
});

test("Invalid date is handled", () => {
    assert.equal(formatDate("invalid"), "—");
});

test("Reversed date range is rejected", () => {
    assert.ok(validateDateRange("2026-12-15", "2026-12-01"));
});

test("Equal dates are accepted", () => {
    assert.equal(
        validateDateRange("2026-12-15", "2026-12-15"),
        ""
    );
});

test("Open-ended date range is accepted", () => {
    assert.equal(validateDateRange("", "2026-12-15"), "");
});

test("Empty filters are omitted", () => {
    assert.deepEqual(
        makePaymentParams(emptyPaymentFilters),
        { page: 1, per_page: 15 }
    );
});

test("Search is trimmed", () => {
    assert.equal(makePaymentParams({
        search: "  Petra  "
    }).search, "Petra");
});

test("Pagination is preserved", () => {
    assert.equal(makePaymentParams({}, 3).page, 3);
});

test("Protected fields are not included in filters", () => {
    const params = makePaymentParams({
        status: "paid",
        idempotency_key: "private",
        amount: 100
    });

    assert.equal(params.status, "paid");
    assert.equal(params.idempotency_key, undefined);
    assert.equal(params.amount, undefined);
});