import test from "node:test";
import assert from "node:assert/strict";

import {
    formatMoney,
    paymentType,
    formatStatus,
    paymentBadge,
    formatDate,
    chartNumber,
} from "../src/utils/adminFinanceRules.js";

const moneyCases = [
    [0, "0.000 JOD"],
    ["0.001", "0.001 JOD"],
    ["12.345", "12.345 JOD"],
    [1000, "1,000.000 JOD"],
    [-10, "-10.000 JOD"],
    [null, "—"],
    [undefined, "—"],
    ["", "—"],
    ["invalid", "—"],
    [Infinity, "—"],
];

for (const [input, expected] of moneyCases) {
    test(`Money formatting: ${input}`, () => {
        assert.equal(formatMoney(input), expected);
    });
}

test("Booking payment type", () => {
    assert.equal(paymentType({ booking_id: 1 }), "Booking");
});

test("Subscription payment type", () => {
    assert.equal(
        paymentType({ subscription_id: 1 }),
        "Subscription"
    );
});

test("Advertisement payment type", () => {
    assert.equal(
        paymentType({ advertisement_id: 1 }),
        "Advertisement"
    );
});

test("Missing payment target", () => {
    assert.equal(paymentType({}), "Unknown");
});

test("Multiple payment targets are invalid", () => {
    assert.equal(
        paymentType({
            booking_id: 1,
            subscription_id: 2,
        }),
        "Unknown"
    );
});

test("Payment status formatting", () => {
    assert.equal(
        formatStatus("partially_refunded"),
        "Partially Refunded"
    );
});

test("Paid status badge", () => {
    assert.equal(paymentBadge("paid"), "text-bg-success");
});

test("Refunded status badge", () => {
    assert.equal(
        paymentBadge("refunded"),
        "text-bg-secondary"
    );
});

test("Pending status badge", () => {
    assert.equal(
        paymentBadge("pending"),
        "text-bg-warning"
    );
});

test("Failed status badge", () => {
    assert.equal(paymentBadge("failed"), "text-bg-danger");
});

test("Invalid date is handled", () => {
    assert.equal(formatDate("invalid"), "—");
});

test("Missing date is handled", () => {
    assert.equal(formatDate(null), "—");
});

test("Chart accepts numeric decimal strings", () => {
    assert.equal(chartNumber("12.345"), 12.345);
});

test("Chart rejects negative values", () => {
    assert.equal(chartNumber(-10), 0);
});

test("Chart rejects invalid values", () => {
    assert.equal(chartNumber("invalid"), 0);
});

test("Chart rejects infinity", () => {
    assert.equal(chartNumber(Infinity), 0);
});