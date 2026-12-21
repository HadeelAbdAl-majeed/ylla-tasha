import test from "node:test";
import assert from "node:assert/strict";

import {
    toFils,
    fromFils,
    settlementAmounts,
    settlementParams,
    canSettle
} from "../src/utils/adminSettlementRules.js";

for (const [input, expected] of [
    ["100.000", 100000],
    ["0.001", 1],
    ["10.5", 10500],
    ["0", 0],
    ["999999999.999", 999999999999],
    [25, 25000]
]) {
    test(`Convert to fils: ${input}`, () => {
        assert.equal(toFils(input), expected);
    });
}

for (const input of [
    null, undefined, "", "abc", "-1",
    "0.0001", "1e5", Infinity, {}, []
]) {
    test(`Invalid money: ${String(input)}`, () => {
        assert.equal(toFils(input), null);
    });
}

test("Convert fils without losing precision", () => {
    assert.equal(fromFils(10001), "10.001");
});

test("Reject negative fils", () => {
    assert.equal(fromFils(-1), null);
});

test("Standard settlement", () => {
    assert.deepEqual(settlementAmounts("100.000", "10.000"), {
        gross: "100.000",
        commission: "10.000",
        net: "90.000"
    });
});

test("Deposit settlement uses collected funds", () => {
    assert.equal(settlementAmounts("20.000", "7.500").net, "12.500");
});

test("Zero commission", () => {
    assert.equal(settlementAmounts("20", "0").net, "20.000");
});

test("Commission equals collected amount", () => {
    assert.equal(settlementAmounts("10", "10").net, "0.000");
});

test("Commission exceeds collected amount", () => {
    assert.equal(settlementAmounts("10", "11"), null);
});

test("Zero collected funds", () => {
    assert.equal(settlementAmounts("0", "0"), null);
});

test("Missing commission rejected", () => {
    assert.equal(settlementAmounts("10", null), null);
});

test("Fractional precision preserved", () => {
    assert.equal(settlementAmounts("0.003", "0.001").net, "0.002");
});

test("Empty search omitted", () => {
    assert.deepEqual(settlementParams("", 1), { page: 1 });
});

test("Search trimmed", () => {
    assert.deepEqual(settlementParams(" Petra ", 2), {
        page: 2,
        search: "Petra"
    });
});

const payment = {
    booking_id: 10,
    status: "paid",
    provider: "manual",
    currency: "JOD",
    amount: "100.000",
    paid_at: "2026-01-01",
    booking: {
        status: "completed",
        currency: "JOD",
        completed_at: "2026-01-02",
        checked_in_at: "2026-01-02",
        commission_amount: "10.000",
        availability_slot: {
            service: {
                business: { type: "commercial" }
            }
        }
    }
};

test("Eligible settlement allowed", () => {
    assert.equal(canSettle(payment, true, true), true);
});

test("Production execution blocked", () => {
    assert.equal(canSettle(payment, false, true), false);
});

test("Confirmation required", () => {
    assert.equal(canSettle(payment, true, false), false);
});

for (const patch of [
    { status: "refunded" },
    { status: "pending" },
    { provider: "stripe" },
    { currency: "USD" },
    { booking_id: null },
    { paid_at: null },
    { amount: "0" },
    { amount: "1" }
]) {
    test(`Ineligible payment: ${JSON.stringify(patch)}`, () => {
        assert.equal(canSettle({ ...payment, ...patch }, true, true), false);
    });
}

for (const patch of [
    { status: "confirmed" },
    { status: "cancelled" },
    { completed_at: null },
    { checked_in_at: null },
    { commission_amount: "-1" },
    { commission_amount: "101" },
    { currency: "USD" },
    { availability_slot: null }
]) {
    test(`Ineligible booking: ${JSON.stringify(patch)}`, () => {
        assert.equal(canSettle({
            ...payment,
            booking: { ...payment.booking, ...patch }
        }, true, true), false);
    });
}