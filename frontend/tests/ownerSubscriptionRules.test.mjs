import test from "node:test";
import assert from "node:assert/strict";

import {
    canManageSubscription,
    validPlan,
    subscriptionBlockReason,
    makeSubscriptionPayload,
    formatMoney,
    formatSubscriptionDate,
    enabledFeatures,
    getPlanName,
    subscriptionStatistics,
    filterHistory,
    paginateHistory,
} from "../src/utils/ownerSubscriptionRules.js";

const business = {
    id: 1,
    type: "commercial",
    status: "active",
    verification_status: "approved",
};

const plan = {
    id: 2,
    name_en: "Pro",
    is_active: true,
    monthly_price: "15.000",
    commission_rate: "7.00",
};

const uuid = "12345678-1234-4234-8234-123456789abc";

test("Approved active commercial business is eligible", () => {
    assert.equal(canManageSubscription(business), true);
});

for (const status of ["draft", "hidden", "suspended", "archived"]) {
    test(`${status} business is blocked`, () => {
        assert.equal(canManageSubscription({
            ...business, status,
        }), false);
    });
}

for (const verification_status of [
    "pending", "rejected", "suspended", "not_applied",
]) {
    test(`${verification_status} verification is blocked`, () => {
        assert.equal(canManageSubscription({
            ...business, verification_status,
        }), false);
    });
}

test("Public place is blocked", () => {
    assert.equal(canManageSubscription({
        ...business, type: "public_place",
    }), false);
});

test("Missing business is blocked", () => {
    assert.equal(canManageSubscription(null), false);
});

test("Valid paid plan accepted", () => {
    assert.equal(validPlan(plan), true);
});

test("Free plan accepted", () => {
    assert.equal(validPlan({
        ...plan, monthly_price: 0,
    }), true);
});

test("Inactive plan rejected", () => {
    assert.equal(validPlan({
        ...plan, is_active: false,
    }), false);
});

test("Negative price rejected", () => {
    assert.equal(validPlan({
        ...plan, monthly_price: -1,
    }), false);
});

test("Missing price rejected", () => {
    assert.equal(validPlan({
        ...plan, monthly_price: null,
    }), false);
});

test("Invalid commission rejected", () => {
    assert.equal(validPlan({
        ...plan, commission_rate: 101,
    }), false);
});

test("First subscription is allowed", () => {
    assert.equal(
        subscriptionBlockReason(business, null, plan),
        ""
    );
});

test("Active paid subscription blocks switching", () => {
    assert.notEqual(subscriptionBlockReason(
        business,
        { subscription_plan_id: 1, price: "10.000" },
        plan
    ), "");
});

test("Free subscription can be upgraded", () => {
    assert.equal(subscriptionBlockReason(
        business,
        { subscription_plan_id: 1, price: "0.000" },
        plan
    ), "");
});

test("Current plan cannot be purchased again", () => {
    assert.notEqual(subscriptionBlockReason(
        business,
        { subscription_plan_id: 2, price: "0.000" },
        plan
    ), "");
});

test("Payload contains only permitted fields", () => {
    assert.deepEqual(makeSubscriptionPayload("2", uuid), {
        plan_id: 2,
        request_id: uuid,
    });
});

test("Invalid plan ID rejected", () => {
    assert.throws(() => makeSubscriptionPayload(0, uuid));
});

test("Fractional plan ID rejected", () => {
    assert.throws(() => makeSubscriptionPayload(1.5, uuid));
});

test("Invalid UUID rejected", () => {
    assert.throws(() => makeSubscriptionPayload(2, "invalid"));
});

test("Money uses three decimal places", () => {
    assert.match(formatMoney(15), /15\.000/);
});

test("Invalid money is handled", () => {
    assert.equal(formatMoney("invalid"), "-");
});

test("Invalid date is handled", () => {
    assert.equal(formatSubscriptionDate("invalid"), "-");
});

test("Only enabled features are displayed", () => {
    assert.deepEqual(enabledFeatures({
        basic_reports: true,
        premium_analytics: false,
    }), ["Basic Reports"]);
});

test("Missing features are handled", () => {
    assert.deepEqual(enabledFeatures(null), []);
});

test("Plan name resolved from active plans", () => {
    assert.equal(getPlanName({
        subscription_plan_id: 2,
    }, [plan]), "Pro");
});

test("Historical plan name has safe fallback", () => {
    assert.equal(getPlanName({
        subscription_plan_id: 99,
    }, [plan]), "Plan #99");
});

test("Current plan relation takes precedence", () => {
    assert.equal(getPlanName({
        subscription_plan_id: 2,
        subscription_plan: { name_en: "Saved Plan" },
    }, [plan]), "Saved Plan");
});

test("Statistics use actual subscription history", () => {
    assert.deepEqual(subscriptionStatistics([
        { status: "active" },
        { status: "expired" },
        { status: "cancelled" },
    ], { id: 1 }), {
        total: 3,
        active: 1,
        expired: 1,
        cancelled: 1,
    });
});

test("No current subscription is counted correctly", () => {
    assert.equal(subscriptionStatistics([], null).active, 0);
});

test("History filters by status", () => {
    assert.equal(filterHistory([
        { status: "active" },
        { status: "expired" },
    ], "expired").length, 1);
});

test("Pagination handles empty history", () => {
    assert.equal(paginateHistory([], 1).total, 0);
});

test("Pagination clamps out of range pages", () => {
    assert.equal(
        paginateHistory([{ id: 1 }], 99).current_page,
        1
    );
});