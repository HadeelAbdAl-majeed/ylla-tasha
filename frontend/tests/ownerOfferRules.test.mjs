import test from "node:test";
import assert from "node:assert/strict";

import {
    offerTypes,
    makeOfferForm,
    validateOffer,
    makeOfferPayload,
    canManageOffers,
    offerStatistics,
    filterOffers,
    toApiDate,
    toDateInput,
    formatDiscount,
} from "../src/utils/ownerOfferRules.js";

const business = {
    id: 1,
    status: "active",
    verification_status: "approved",
};

const services = [{
    id: 2,
    price: "50.000",
    status: "active",
    is_bookable: true,
    payment_type: "full_payment",
}];

const now = Date.parse("2030-01-01T00:00:00Z");

const form = {
    ...makeOfferForm(),
    title_en: "Summer Offer",
    service_id: "2",
    discount_value: "10",
    starts_at: "2030-06-01T10:00",
    ends_at: "2030-07-01T10:00",
};

const validate = (changes = {}, parent = business, catalog = services) =>
    validateOffer({ ...form, ...changes }, parent, catalog, now);

test("Valid offer accepted", () => {
    assert.equal(validate(), "");
});

test("New offers default to draft", () => {
    assert.equal(makeOfferForm().status, "draft");
});

for (const type of offerTypes) {
    test(`${type} accepted`, () => {
        assert.equal(validate({ offer_type: type }), "");
    });
}

test("Unknown offer type rejected", () => {
    assert.notEqual(validate({ offer_type: "unknown" }), "");
});

test("Missing title rejected", () => {
    assert.notEqual(validate({ title_en: " " }), "");
});

test("Excessive title rejected", () => {
    assert.notEqual(validate({ title_en: "a".repeat(201) }), "");
});

test("Excessive description rejected", () => {
    assert.notEqual(validate({
        description_ar: "a".repeat(5001),
    }), "");
});

for (const value of ["0", "-1", "101", "1.0001", "abc", ""]) {
    test(`Invalid percentage ${value} rejected`, () => {
        assert.notEqual(validate({ discount_value: value }), "");
    });
}

test("100 percent accepted by offer rules", () => {
    assert.equal(validate({ discount_value: "100" }), "");
});

test("Fixed discount below price accepted", () => {
    assert.equal(validate({
        discount_type: "fixed_amount",
        discount_value: "49.999",
    }), "");
});

test("Fixed discount equal to price rejected", () => {
    assert.notEqual(validate({
        discount_type: "fixed_amount",
        discount_value: "50",
    }), "");
});

test("Fixed discount without service rejected", () => {
    assert.notEqual(validate({
        discount_type: "fixed_amount",
        service_id: "",
    }), "");
});

test("Percentage business-wide offer accepted", () => {
    assert.equal(validate({ service_id: "" }), "");
});

test("Unknown service rejected", () => {
    assert.notEqual(validate({ service_id: "999" }), "");
});

test("Invalid date rejected", () => {
    assert.notEqual(validate({ starts_at: "invalid" }), "");
});

test("Reversed date range rejected", () => {
    assert.notEqual(validate({
        ends_at: "2030-05-01T10:00",
    }), "");
});

test("Invalid minimum quantity rejected", () => {
    assert.notEqual(validate({ minimum_quantity: "0" }), "");
});

test("Invalid usage limit rejected", () => {
    assert.notEqual(validate({ usage_limit: "-1" }), "");
});

test("Unlimited usage accepted", () => {
    assert.equal(validate({ usage_limit: "" }), "");
});

test("Active offer accepted", () => {
    assert.equal(validate({ status: "active" }), "");
});

test("Unverified business cannot activate offers", () => {
    assert.notEqual(validate(
        { status: "active" },
        { ...business, verification_status: "pending" }
    ), "");
});

test("Expired offer cannot be activated", () => {
    assert.notEqual(validate({
        status: "active",
        starts_at: "2029-01-01T10:00",
        ends_at: "2029-02-01T10:00",
    }), "");
});

test("Inactive service cannot have active offer", () => {
    assert.notEqual(validate(
        { status: "active" },
        business,
        [{ ...services[0], status: "inactive" }]
    ), "");
});

test("Free service cannot have active offer", () => {
    assert.notEqual(validate(
        { status: "active" },
        business,
        [{ ...services[0], payment_type: "free_reservation" }]
    ), "");
});

test("Non-bookable service cannot have active offer", () => {
    assert.notEqual(validate(
        { status: "active" },
        business,
        [{ ...services[0], is_bookable: false }]
    ), "");
});

for (const status of ["suspended", "archived"]) {
    test(`${status} business cannot manage offers`, () => {
        assert.equal(canManageOffers({
            ...business,
            status,
        }), false);
    });
}

test("Suspended verification blocks offer management", () => {
    assert.equal(canManageOffers({
        ...business,
        verification_status: "suspended",
    }), false);
});

test("Payload excludes protected ownership fields", () => {
    const payload = makeOfferPayload({
        ...form,
        business_id: 999,
        owner_id: 999,
    });

    assert.equal("business_id" in payload, false);
    assert.equal("owner_id" in payload, false);
    assert.equal(payload.service_id, 2);
    assert.equal(payload.usage_limit, null);
});

test("Jordan date converts to UTC", () => {
    assert.equal(
        toApiDate("2030-06-01T10:00"),
        "2030-06-01T07:00:00.000Z"
    );
});

test("UTC converts to Jordan local date", () => {
    assert.equal(
        toDateInput("2030-06-01T07:00:00Z"),
        "2030-06-01T10:00:00"
    );
});

test("Statistics reflect actual records", () => {
    assert.deepEqual(offerStatistics([
        { status: "active" },
        { status: "draft" },
        { status: "inactive" },
    ]), {
        total: 3,
        active: 1,
        draft: 1,
        inactive: 1,
    });
});

test("Search and status filters work together", () => {
    assert.equal(filterOffers([
        { title_en: "Summer", status: "active" },
        { title_en: "Summer", status: "draft" },
    ], "summer", "active", "").length, 1);
});

test("Percentage display", () => {
    assert.equal(formatDiscount({
        discount_type: "percentage",
        discount_value: "10.000",
    }), "10%");
});

test("Fixed amount display", () => {
    assert.equal(formatDiscount({
        discount_type: "fixed_amount",
        discount_value: "5",
    }), "5.000 JOD");
});