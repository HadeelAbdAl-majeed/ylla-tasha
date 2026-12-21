import test from "node:test";
import assert from "node:assert/strict";

import {
    validatePlanPrice,
    validateCommission,
    validatePlanUpdate,
    makePlanPayload,
    subscriptionState,
    subscriptionPaymentState,
    subscriptionBadge,
    makeSubscriptionParams,
    validateDates
} from "../src/utils/adminSubscriptionRules.js";

for (const price of ["0", "7", "19.999", "999999999.999"]) {
    test(`Valid price: ${price}`, () => {
        assert.equal(validatePlanPrice(price), "");
    });
}

for (const price of [
    "",
    "-1",
    "1.0001",
    "1000000000",
    "abc",
    "1e3",
    "Infinity"
]) {
    test(`Invalid price: ${price}`, () => {
        assert.notEqual(validatePlanPrice(price), "");
    });
}

for (const rate of ["0", "5.25", "100", "100.00"]) {
    test(`Valid commission: ${rate}`, () => {
        assert.equal(validateCommission(rate), "");
    });
}

for (const rate of [
    "",
    "-1",
    "100.01",
    "2.001",
    "abc",
    "1e2"
]) {
    test(`Invalid commission: ${rate}`, () => {
        assert.notEqual(validateCommission(rate), "");
    });
}

const plan = {
    id: 1,
    monthly_price: "10.000",
    commission_rate: "5.00"
};

const values = {
    monthly_price: "20",
    commission_rate: "4.5"
};

test("Valid pricing update", () => {
    assert.equal(validatePlanUpdate(plan, values, true), "");
});

test("Confirmation required", () => {
    assert.notEqual(validatePlanUpdate(plan, values, false), "");
});

test("Missing plan rejected", () => {
    assert.notEqual(validatePlanUpdate(null, values, true), "");
});

test("Unchanged pricing rejected", () => {
    assert.notEqual(validatePlanUpdate(plan, {
        monthly_price: "10",
        commission_rate: "5"
    }, true), "");
});

test("Payload uses correct decimal precision", () => {
    assert.deepEqual(makePlanPayload(values), {
        monthly_price: "20.000",
        commission_rate: "4.50"
    });
});

const now = Date.parse("2030-01-15T00:00:00Z");

const subscription = {
    status: "active",
    starts_at: "2030-01-01T00:00:00Z",
    ends_at: "2030-02-01T00:00:00Z",
    price: "10.000",
    payments: []
};

test("Active subscription detected", () => {
    assert.equal(subscriptionState(subscription, now), "active");
});

test("Elapsed period detected without modifying recorded status", () => {
    assert.equal(
        subscriptionState(
            subscription,
            Date.parse(subscription.ends_at)
        ),
        "period_ended"
    );

    assert.equal(subscription.status, "active");
});

test("Future subscription detected", () => {
    assert.equal(
        subscriptionState(
            subscription,
            Date.parse("2029-12-31T00:00:00Z")
        ),
        "scheduled"
    );
});

test("Invalid subscription dates flagged", () => {
    assert.equal(subscriptionState({
        ...subscription,
        starts_at: "invalid"
    }, now), "review_required");
});

test("Cancelled subscription preserved", () => {
    assert.equal(subscriptionState({
        ...subscription,
        status: "cancelled"
    }, now), "cancelled");
});

test("Free subscription without payment", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        price: "0.000"
    }), "free");
});

test("Unpaid subscription detected", () => {
    assert.equal(subscriptionPaymentState(subscription), "unpaid");
});

const payment = {
    amount: "10.000",
    currency: "JOD",
    status: "paid",
    paid_at: "2030-01-01T00:00:00Z"
};

test("Paid subscription detected", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        payments: [payment]
    }), "paid");
});

test("Duplicate payments flagged", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        payments: [payment, payment]
    }), "review_required");
});

test("Incorrect payment currency flagged", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        payments: [{ ...payment, currency: "USD" }]
    }), "review_required");
});

test("Incorrect payment amount flagged", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        payments: [{ ...payment, amount: "5.000" }]
    }), "review_required");
});

test("Missing payment date flagged", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        payments: [{ ...payment, paid_at: null }]
    }), "review_required");
});

test("Refunded payment displayed", () => {
    assert.equal(subscriptionPaymentState({
        ...subscription,
        payments: [{ ...payment, status: "refunded" }]
    }), "refunded");
});

test("Missing price flagged", () => {
    assert.equal(subscriptionPaymentState({
        payments: []
    }), "review_required");
});

test("Missing payment history flagged", () => {
    assert.equal(subscriptionPaymentState({
        price: "10"
    }), "review_required");
});

test("Empty filters omitted", () => {
    assert.deepEqual(makeSubscriptionParams({}, 1), {
        page: 1
    });
});

test("Subscription filters retained", () => {
    assert.deepEqual(makeSubscriptionParams({
        search: " Petra ",
        plan_id: "2",
        status: "active"
    }, 3), {
        page: 3,
        search: "Petra",
        plan_id: "2",
        status: "active"
    });
});

test("Invalid date range rejected", () => {
    assert.notEqual(
        validateDates("2030-02-01", "2030-01-01"),
        ""
    );
});

test("Valid date range accepted", () => {
    assert.equal(
        validateDates("2030-01-01", "2030-02-01"),
        ""
    );
});

test("Active status badge", () => {
    assert.equal(subscriptionBadge("active"), "success");
});

test("Review required badge", () => {
    assert.equal(subscriptionBadge("review_required"), "warning");
});

test("Cancelled status badge", () => {
    assert.equal(subscriptionBadge("cancelled"), "danger");
});