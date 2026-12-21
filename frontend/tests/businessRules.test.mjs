import test from "node:test";
import assert from "node:assert/strict";

import {
    ownershipLocked,
    requiresOwner,
    canActivate,
    makeBusinessForm,
    makeBusinessPayload,
    badgeColor
} from "../src/utils/businessRules.js";

test("Commercial businesses require an owner", () => {
    assert.equal(requiresOwner("commercial"), true);
});

test("Public places do not require an owner", () => {
    assert.equal(requiresOwner("public_place"), false);
});

test("New businesses have editable ownership", () => {
    assert.equal(ownershipLocked(null), false);
});

test("Unverified businesses without activity are editable", () => {
    assert.equal(ownershipLocked({
        verification_status: "not_applied",
        services_count: 0
    }), false);
});

test("Verification locks ownership", () => {
    for (const status of ["pending", "approved", "rejected", "suspended"]) {
        assert.equal(ownershipLocked({
            verification_status: status
        }), true);
    }
});

test("Related activity locks ownership", () => {
    for (const field of [
        "services_count", "reviews_count", "offers_count", "trips_count"
    ]) {
        assert.equal(ownershipLocked({
            verification_status: "not_applied",
            [field]: 1
        }), true);
    }
});

test("Commercial activation requires approval", () => {
    assert.equal(canActivate("commercial", "pending"), false);
    assert.equal(canActivate("commercial", "approved"), true);
});

test("Public place activation does not require verification", () => {
    assert.equal(canActivate("public_place", "not_applied"), true);
});

test("Creation excludes protected status fields", () => {
    const payload = makeBusinessPayload({
        ...makeBusinessForm(),
        verification_status: "approved"
    }, false);

    assert.equal("status" in payload, false);
    assert.equal("verification_status" in payload, false);
});

test("Update preserves owner and type", () => {
    const payload = makeBusinessPayload({
        ...makeBusinessForm(),
        owner_id: "7",
        type: "commercial",
        status: "hidden"
    }, true);

    assert.equal(payload.owner_id, 7);
    assert.equal(payload.type, "commercial");
    assert.equal(payload.status, "hidden");
});

test("Optional fields are converted to null", () => {
    const payload = makeBusinessPayload(makeBusinessForm(), false);

    assert.equal(payload.name_ar, null);
    assert.equal(payload.owner_id, null);
    assert.equal(payload.latitude, null);
});

test("Zero coordinates are preserved", () => {
    const payload = makeBusinessPayload({
        ...makeBusinessForm(),
        latitude: "0",
        longitude: "0"
    }, false);

    assert.equal(payload.latitude, 0);
    assert.equal(payload.longitude, 0);
});

test("Existing values are preserved in edit form", () => {
    const form = makeBusinessForm({
        owner_id: 5,
        latitude: 0,
        status: "active"
    });

    assert.equal(form.owner_id, "5");
    assert.equal(form.latitude, "0");
    assert.equal(form.status, "active");
});

test("Status colors match original interface", () => {
    assert.equal(badgeColor("approved"), "success");
    assert.equal(badgeColor("draft"), "warning");
    assert.equal(badgeColor("rejected"), "danger");
    assert.equal(badgeColor("archived"), "neutral");
});