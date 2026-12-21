import test from "node:test";
import assert from "node:assert/strict";

import {
    refundStatuses,
    emptyRefundFilters,
    validateRefundReason,
    makeRefundPayload,
    makeRefundParams,
    refundBadgeColor,
    processorName,
    canSubmitRefund
} from "../src/utils/adminRefundRules.js";

const payment = {
    id: 1,
    booking_id: 10,
    amount: "25.000",
    currency: "JOD",
    provider: "manual",
    status: "paid"
};

test("All refund statuses are supported", () => {
    assert.equal(refundStatuses.length, 5);
});

for (const reason of ["", "   ", null, undefined, 123, []]) {
    test(`Invalid reason rejected: ${JSON.stringify(reason)}`, () => {
        assert.ok(validateRefundReason(reason));
    });
}

test("Valid reason accepted", () => {
    assert.equal(validateRefundReason("Customer request"), "");
});

test("Arabic reason accepted", () => {
    assert.equal(validateRefundReason("طلب استرداد من العميل"), "");
});

test("Maximum reason length accepted", () => {
    assert.equal(validateRefundReason("a".repeat(1000)), "");
});

test("Excessive reason length rejected", () => {
    assert.ok(validateRefundReason("a".repeat(1001)));
});

test("Reason is trimmed", () => {
    assert.deepEqual(makeRefundPayload("  Cancelled trip  "), {
        reason: "Cancelled trip"
    });
});

test("Invalid payload rejected", () => {
    assert.throws(() => makeRefundPayload(""));
});

test("Empty filters omitted", () => {
    assert.deepEqual(makeRefundParams(emptyRefundFilters), {
        page: 1,
        per_page: 15
    });
});

test("Page is preserved", () => {
    assert.equal(makeRefundParams({}, 3).page, 3);
});

test("Search is trimmed", () => {
    assert.equal(makeRefundParams({ search: " Petra " }).search, "Petra");
});

test("Protected fields are excluded", () => {
    const params = makeRefundParams({
        status: "refunded",
        amount: 100,
        processed_by: 1
    });

    assert.equal(params.status, "refunded");
    assert.equal(params.amount, undefined);
    assert.equal(params.processed_by, undefined);
});

for (const [status, color] of [
    ["refunded", "success"],
    ["pending", "warning"],
    ["processing", "warning"],
    ["failed", "danger"],
    ["rejected", "danger"],
    ["unknown", "neutral"]
]) {
    test(`Refund badge: ${status}`, () => {
        assert.equal(refundBadgeColor(status), color);
    });
}

test("Processor name is displayed", () => {
    assert.equal(processorName({
        processor: {
            first_name: "Admin",
            last_name: "User"
        }
    }), "Admin User");
});

test("Processor ID fallback", () => {
    assert.equal(processorName({ processed_by: 5 }), "User #5");
});

test("Missing processor is not invented", () => {
    assert.equal(processorName({}), "Not recorded");
});

test("Eligible sandbox refund can be submitted", () => {
    assert.equal(
        canSubmitRefund(payment, true, true, "Customer request"),
        true
    );
});

test("Production refund blocked", () => {
    assert.equal(canSubmitRefund(payment, false, true, "Reason"), false);
});

test("Confirmation required", () => {
    assert.equal(canSubmitRefund(payment, true, false, "Reason"), false);
});

test("Reason required before submission", () => {
    assert.equal(canSubmitRefund(payment, true, true, ""), false);
});

for (const patch of [
    { booking_id: null },
    { status: "refunded" },
    { status: "pending" },
    { status: "partially_refunded" },
    { provider: "stripe" },
    { currency: "USD" },
    { amount: "0" },
    { amount: "-1" },
    { amount: "invalid" }
]) {
    test(`Ineligible payment rejected: ${JSON.stringify(patch)}`, () => {
        assert.equal(
            canSubmitRefund(
                { ...payment, ...patch },
                true,
                true,
                "Reason"
            ),
            false
        );
    });
}

test("Missing payment rejected", () => {
    assert.equal(canSubmitRefund(null, true, true, "Reason"), false);
});