import test from "node:test";
import assert from "node:assert/strict";

import {
    approvalError,
    validateModeration,
    paymentState,
    deliveryState,
    advertisementCTR,
    advertisementBadge,
    advertisementPrices,
    makeAdvertisementParams,
    validateAdvertisementDates
} from "../src/utils/adminAdvertisementRules.js";

const now = Date.parse("2030-01-01T00:00:00Z");

const ad = {
    id: 1,
    business_id: 2,
    status: "pending",
    type: "featured",
    price: "7.000",
    offer_id: null,
    starts_at: "2030-01-02T00:00:00Z",
    ends_at: "2030-01-09T00:00:00Z",
    payments: [],
    business: {
        type: "commercial",
        status: "active",
        verification_status: "approved",
        deleted_at: null,
        category: { is_active: true },
        owner: {
            role: "customer",
            status: "active",
            owner_status: "approved",
            deleted_at: null
        }
    }
};

test("Valid pending advertisement can be approved", () => {
    assert.equal(approvalError(ad, now), "");
});

for (const [type, price] of Object.entries(advertisementPrices)) {
    test(`Correct package price: ${type}`, () => {
        const record = {
            ...ad,
            type,
            price,
            ...(type === "sponsored_offer" ? {
                offer_id: 8,
                offer: {
                    id: 8,
                    business_id: 2,
                    status: "active",
                    starts_at: ad.starts_at,
                    ends_at: ad.ends_at
                }
            } : {})
        };

        assert.equal(approvalError(record, now), "");
    });
}

for (const status of [
    "approved", "rejected", "active", "expired", "cancelled"
]) {
    test(`Non-pending advertisement blocked: ${status}`, () => {
        assert.notEqual(approvalError({ ...ad, status }, now), "");
    });
}

test("Incorrect price blocked", () => {
    assert.notEqual(approvalError({ ...ad, price: 1 }, now), "");
});

test("Unknown package blocked", () => {
    assert.notEqual(approvalError({ ...ad, type: "other" }, now), "");
});

test("Expired approval window blocked", () => {
    assert.notEqual(
        approvalError(ad, Date.parse(ad.starts_at)),
        ""
    );
});

test("Incorrect campaign duration blocked", () => {
    assert.notEqual(approvalError({
        ...ad,
        ends_at: "2030-01-10T00:00:00Z"
    }, now), "");
});

test("Invalid campaign date blocked", () => {
    assert.notEqual(approvalError({
        ...ad, starts_at: "invalid"
    }, now), "");
});

for (const business of [
    { status: "suspended" },
    { verification_status: "pending" },
    { type: "public_place" },
    { deleted_at: "2030-01-01" },
    { category: { is_active: false } }
]) {
    test(`Ineligible business: ${JSON.stringify(business)}`, () => {
        assert.notEqual(approvalError({
            ...ad,
            business: { ...ad.business, ...business }
        }, now), "");
    });
}

for (const owner of [
    { status: "suspended" },
    { owner_status: "pending" },
    { role: "admin" },
    { deleted_at: "2030-01-01" }
]) {
    test(`Ineligible owner: ${JSON.stringify(owner)}`, () => {
        assert.notEqual(approvalError({
            ...ad,
            business: {
                ...ad.business,
                owner: { ...ad.business.owner, ...owner }
            }
        }, now), "");
    });
}

test("Missing sponsored offer blocked", () => {
    assert.notEqual(approvalError({
        ...ad, type: "sponsored_offer"
    }, now), "");
});

test("Unexpected offer blocked", () => {
    assert.notEqual(approvalError({
        ...ad, offer_id: 8
    }, now), "");
});

test("Unpaid advertisement detected", () => {
    assert.equal(paymentState(ad), "unpaid");
});

test("Missing payment information blocked", () => {
    assert.equal(paymentState({}), "unknown");
});

const payment = {
    status: "paid",
    currency: "JOD",
    amount: "7.000",
    paid_at: "2030-01-01T00:00:00Z"
};

test("Paid advertisement detected", () => {
    assert.equal(paymentState({
        ...ad, payments: [payment]
    }), "paid");
});

test("Duplicate payments flagged", () => {
    assert.equal(paymentState({
        ...ad, payments: [payment, payment]
    }), "review_required");
});

test("Incorrect payment amount flagged", () => {
    assert.equal(paymentState({
        ...ad,
        payments: [{ ...payment, amount: 3 }]
    }), "review_required");
});

test("Paid pending advertisement cannot be approved", () => {
    assert.notEqual(approvalError({
        ...ad, payments: [payment]
    }, now), "");
});

test("Approval requires confirmation", () => {
    assert.notEqual(
        validateModeration(ad, "approve", "", false, now),
        ""
    );
});

test("Confirmed approval accepted", () => {
    assert.equal(
        validateModeration(ad, "approve", "", true, now),
        ""
    );
});

test("Rejection reason required", () => {
    assert.notEqual(
        validateModeration(ad, "reject", "", true, now),
        ""
    );
});

test("Whitespace rejection reason blocked", () => {
    assert.notEqual(
        validateModeration(ad, "reject", "   ", true, now),
        ""
    );
});

test("Long rejection reason blocked", () => {
    assert.notEqual(
        validateModeration(ad, "reject", "x".repeat(1001), true, now),
        ""
    );
});

test("Valid rejection accepted", () => {
    assert.equal(
        validateModeration(ad, "reject", "Invalid content", true, now),
        ""
    );
});

test("Unsupported action blocked", () => {
    assert.notEqual(
        validateModeration(ad, "delete", "", true, now),
        ""
    );
});

const active = {
    ...ad,
    status: "active",
    payments: [payment]
};

test("Future paid campaign is scheduled", () => {
    assert.equal(deliveryState(active, now), "scheduled");
});

test("Current paid campaign period detected", () => {
    assert.equal(
        deliveryState(active, Date.parse(ad.starts_at)),
        "within_campaign_period"
    );
});

test("Ended campaign period detected", () => {
    assert.equal(
        deliveryState(active, Date.parse(ad.ends_at)),
        "period_ended"
    );
});

test("Active unpaid campaign flagged", () => {
    assert.equal(
        deliveryState({ ...active, payments: [] }, now),
        "review_required"
    );
});

test("CTR calculated", () => {
    assert.equal(
        advertisementCTR({ impressions: 100, clicks: 5 }),
        "5.00%"
    );
});

test("Zero impressions handled", () => {
    assert.equal(
        advertisementCTR({ impressions: 0, clicks: 0 }),
        "—"
    );
});

test("Empty filters omitted", () => {
    assert.deepEqual(makeAdvertisementParams({}, 1), { page: 1 });
});

test("Search trimmed and filters retained", () => {
    assert.deepEqual(makeAdvertisementParams({
        search: " Petra ",
        status: "pending"
    }, 2), {
        page: 2,
        search: "Petra",
        status: "pending"
    });
});

test("Invalid date range blocked", () => {
    assert.notEqual(
        validateAdvertisementDates("2030-02-01", "2030-01-01"),
        ""
    );
});

test("Valid date range accepted", () => {
    assert.equal(
        validateAdvertisementDates("2030-01-01", "2030-02-01"),
        ""
    );
});

test("Approved badge", () => {
    assert.equal(advertisementBadge("approved"), "success");
});

test("Rejected badge", () => {
    assert.equal(advertisementBadge("rejected"), "danger");
});