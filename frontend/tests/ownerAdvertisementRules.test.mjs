import test from "node:test";
import assert from "node:assert/strict";

import {
    advertisementPrices,
    advertisementTypes,
    advertisementStatuses,
    canManageAdvertisements,
    makeAdvertisementForm,
    parseStart,
    getEndDate,
    getEligibleOffers,
    validateAdvertisement,
    makeAdvertisementPayload,
    canPayAdvertisement,
    advertisementStatistics,
    filterAdvertisements,
    advertisementMetrics,
} from "../src/utils/ownerAdvertisementRules.js";

const now = Date.parse("2026-12-15T08:00:00Z");

const business = {
    id: 1,
    type: "commercial",
    status: "active",
    verification_status: "approved",
};

const form = {
    ...makeAdvertisementForm(),
    title_en: "Discover Petra",
    starts_at: "2026-12-16T11:00",
};

const offer = {
    id: 5,
    status: "active",
    starts_at: "2026-12-15T08:00:00Z",
    ends_at: "2026-12-24T08:00:00Z",
};

const ad = {
    id: 10,
    status: "approved",
    price: "7.000",
    starts_at: "2026-12-16T08:00:00Z",
};

test("All four prices match backend", () => {
    assert.deepEqual(advertisementPrices, {
        featured: 7,
        homepage_banner: 21,
        category: 10,
        sponsored_offer: 7,
    });
});

test("Four advertisement types", () => {
    assert.equal(advertisementTypes.length, 4);
});

test("Six advertisement statuses", () => {
    assert.equal(advertisementStatuses.length, 6);
});

test("Active verified commercial business is eligible", () => {
    assert.equal(canManageAdvertisements(business), true);
});

for (const status of [
    "draft", "hidden", "suspended", "archived",
]) {
    test(`${status} business cannot advertise`, () => {
        assert.equal(canManageAdvertisements({
            ...business, status,
        }), false);
    });
}

for (const verification_status of [
    "not_applied", "pending", "rejected", "suspended",
]) {
    test(`${verification_status} verification blocks advertising`, () => {
        assert.equal(canManageAdvertisements({
            ...business, verification_status,
        }), false);
    });
}

test("Public place cannot advertise", () => {
    assert.equal(canManageAdvertisements({
        ...business, type: "public_place",
    }), false);
});

test("Missing business cannot advertise", () => {
    assert.equal(canManageAdvertisements(null), false);
});

test("Valid advertisement accepted", () => {
    assert.equal(validateAdvertisement(
        form, business, [], now
    ), "");
});

test("English title required", () => {
    assert.notEqual(validateAdvertisement({
        ...form, title_en: " ",
    }, business, [], now), "");
});

test("English title length enforced", () => {
    assert.notEqual(validateAdvertisement({
        ...form, title_en: "a".repeat(201),
    }, business, [], now), "");
});

test("Arabic title length enforced", () => {
    assert.notEqual(validateAdvertisement({
        ...form, title_ar: "a".repeat(201),
    }, business, [], now), "");
});

test("Invalid type rejected", () => {
    assert.notEqual(validateAdvertisement({
        ...form, type: "invalid",
    }, business, [], now), "");
});

test("Invalid date rejected", () => {
    assert.notEqual(validateAdvertisement({
        ...form, starts_at: "invalid",
    }, business, [], now), "");
});

test("Past date rejected", () => {
    assert.notEqual(validateAdvertisement({
        ...form, starts_at: "2026-12-14T11:00",
    }, business, [], now), "");
});

test("Current time rejected", () => {
    assert.notEqual(validateAdvertisement({
        ...form, starts_at: "2026-12-15T11:00",
    }, business, [], now), "");
});

test("Start beyond ninety days rejected", () => {
    assert.notEqual(validateAdvertisement({
        ...form, starts_at: "2027-06-01T11:00",
    }, business, [], now), "");
});

test("Jordan time converted to UTC", () => {
    assert.equal(
        parseStart("2026-12-16T11:00"),
        Date.parse("2026-12-16T08:00:00Z")
    );
});

test("End date is seven days later", () => {
    assert.equal(
        getEndDate(form.starts_at),
        "2026-12-23T08:00:00.000Z"
    );
});

test("Eligible offer covers entire advertisement", () => {
    assert.equal(
        getEligibleOffers([offer], form.starts_at).length,
        1
    );
});

test("Inactive offer rejected", () => {
    assert.equal(getEligibleOffers([
        { ...offer, status: "inactive" },
    ], form.starts_at).length, 0);
});

test("Offer starting too late rejected", () => {
    assert.equal(getEligibleOffers([
        { ...offer, starts_at: "2026-12-17T08:00:00Z" },
    ], form.starts_at).length, 0);
});

test("Offer ending too early rejected", () => {
    assert.equal(getEligibleOffers([
        { ...offer, ends_at: "2026-12-20T08:00:00Z" },
    ], form.starts_at).length, 0);
});

test("Sponsored advertisement requires offer", () => {
    assert.notEqual(validateAdvertisement({
        ...form, type: "sponsored_offer",
    }, business, [offer], now), "");
});

test("Valid sponsored advertisement accepted", () => {
    assert.equal(validateAdvertisement({
        ...form, type: "sponsored_offer", offer_id: "5",
    }, business, [offer], now), "");
});

test("Other advertisement types reject offer references", () => {
    assert.notEqual(validateAdvertisement({
        ...form, offer_id: "5",
    }, business, [offer], now), "");
});

test("Payload excludes server-controlled fields", () => {
    assert.deepEqual(makeAdvertisementPayload({
        ...form,
        business_id: 99,
        price: 0,
        status: "active",
        ends_at: "2030-01-01",
    }), {
        title_en: "Discover Petra",
        title_ar: null,
        type: "featured",
        starts_at: "2026-12-16T08:00:00.000Z",
    });
});

test("Sponsored payload includes numeric offer ID", () => {
    assert.equal(makeAdvertisementPayload({
        ...form,
        type: "sponsored_offer",
        offer_id: "5",
    }).offer_id, 5);
});

test("Approved future advertisement can be paid", () => {
    assert.equal(
        canPayAdvertisement(business, ad, now),
        true
    );
});

for (const status of [
    "pending", "rejected", "active", "expired", "cancelled",
]) {
    test(`${status} advertisement cannot be paid`, () => {
        assert.equal(canPayAdvertisement(
            business,
            { ...ad, status },
            now
        ), false);
    });
}

test("Started advertisement cannot be paid", () => {
    assert.equal(canPayAdvertisement(
        business,
        { ...ad, starts_at: "2026-12-14T08:00:00Z" },
        now
    ), false);
});

test("Zero price cannot be paid", () => {
    assert.equal(canPayAdvertisement(
        business,
        { ...ad, price: 0 },
        now
    ), false);
});

test("Unverified business cannot pay", () => {
    assert.equal(canPayAdvertisement(
        { ...business, verification_status: "pending" },
        ad,
        now
    ), false);
});

test("Statistics reflect recorded statuses", () => {
    assert.deepEqual(advertisementStatistics([
        { status: "pending" },
        { status: "approved" },
        { status: "active" },
        { status: "rejected" },
    ]), {
        total: 4,
        pending: 1,
        approved: 1,
        active: 1,
    });
});

test("Search and status filters work together", () => {
    assert.equal(filterAdvertisements([
        { title_en: "Petra", status: "active", type: "featured" },
        { title_en: "Petra", status: "pending", type: "featured" },
    ], "petra", "active", "featured").length, 1);
});

test("CTR calculated from recorded metrics", () => {
    assert.deepEqual(advertisementMetrics({
        impressions: 100,
        clicks: 5,
    }), {
        impressions: 100,
        clicks: 5,
        ctr: "5.00%",
    });
});

test("Zero impressions do not divide by zero", () => {
    assert.equal(advertisementMetrics({
        impressions: 0,
        clicks: 0,
    }).ctr, "-");
});