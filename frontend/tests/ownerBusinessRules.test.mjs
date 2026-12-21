import test from "node:test";
import assert from "node:assert/strict";

import {
    canEditBusiness,
    canDeleteBusiness,
    canChangeStatus,
    canRequestVerification,
    identityLocked,
    makeBusinessForm,
    makeBusinessPayload,
    normalizeStatistics,
} from "../src/utils/ownerBusinessRules.js";

const draft = {
    status: "draft",
    verification_status: "not_applied",
    services_count: 0,
};

const approved = {
    status: "active",
    verification_status: "approved",
};

test("Draft business can be edited", () => {
    assert.equal(canEditBusiness(draft), true);
});

test("Pending verification prevents editing", () => {
    assert.equal(canEditBusiness({
        ...draft,
        verification_status: "pending",
    }), false);
});

test("Suspended business cannot be edited", () => {
    assert.equal(canEditBusiness({
        ...draft,
        status: "suspended",
    }), false);
});

test("Archived business cannot be edited", () => {
    assert.equal(canEditBusiness({
        ...draft,
        status: "archived",
    }), false);
});

test("Suspended verification prevents editing", () => {
    assert.equal(canEditBusiness({
        ...draft,
        verification_status: "suspended",
    }), false);
});

test("Unused draft is eligible for deletion", () => {
    assert.equal(canDeleteBusiness(draft), true);
});

test("Draft with services cannot be deleted", () => {
    assert.equal(canDeleteBusiness({
        ...draft,
        services_count: 2,
    }), false);
});

test("Approved business cannot be deleted", () => {
    assert.equal(canDeleteBusiness(approved), false);
});

test("Unverified business cannot be activated", () => {
    assert.equal(canChangeStatus(draft), false);
});

test("Approved business can change status", () => {
    assert.equal(canChangeStatus(approved), true);
});

test("Archived business cannot change status", () => {
    assert.equal(canChangeStatus({
        ...approved,
        status: "archived",
    }), false);
});

test("Suspended business cannot change status", () => {
    assert.equal(canChangeStatus({
        ...approved,
        status: "suspended",
    }), false);
});

test("Draft can request verification", () => {
    assert.equal(canRequestVerification(draft), true);
});

test("Rejected verification can be resubmitted", () => {
    assert.equal(canRequestVerification({
        ...draft,
        verification_status: "rejected",
    }), true);
});

test("Approved verification cannot be resubmitted", () => {
    assert.equal(canRequestVerification(approved), false);
});

test("Verified identity is locked", () => {
    assert.equal(identityLocked(approved), true);
});

test("Protected administrative fields are excluded", () => {
    const form = {
        ...makeBusinessForm(),
        name_en: "Test Business",
        category_id: "1",
        location_id: "2",
        owner_id: "999",
        type: "public_place",
        status: "active",
        slug: "custom-slug",
    };

    const payload = makeBusinessPayload(form);

    for (const field of [
        "owner_id",
        "type",
        "status",
        "slug",
        "verification_status",
    ]) {
        assert.equal(field in payload, false);
    }
});

test("Approved identity fields are excluded from updates", () => {
    const form = makeBusinessForm(approved);
    const payload = makeBusinessPayload(form, approved);

    for (const field of [
        "name_en",
        "name_ar",
        "category_id",
        "location_id",
        "address_en",
        "address_ar",
        "latitude",
        "longitude",
    ]) {
        assert.equal(field in payload, false);
    }

    assert.equal("phone" in payload, true);
    assert.equal("description_en" in payload, true);
});

test("Owner statistics are normalized", () => {
    assert.deepEqual(
        normalizeStatistics({
            statistics: {
                businesses: {
                    total: 5,
                    active: 3,
                    verified: 2,
                    pending_verification: 1,
                },
            },
        }),
        {
            total: 5,
            active: 3,
            verified: 2,
            pending: 1,
        }
    );
});

test("Missing statistics are not invented", () => {
    assert.equal(normalizeStatistics({}).total, undefined);
});