import test from "node:test";
import assert from "node:assert/strict";

import {
    canManageSlots,
    canPublishSlot,
    validateSlot,
    makeSlotPayload,
    makeSlotForm,
    toApiDate,
    toDateInput,
    slotStatistics,
} from "../src/utils/availabilityRules.js";

const business = {
    status: "active",
    verification_status: "approved",
};

const service = {
    status: "active",
    is_bookable: true,
    capacity: 10,
    payment_type: "full_payment",
};

const now = Date.parse("2030-01-01T00:00:00Z");

const form = {
    starts_at: "2030-01-02T10:00",
    ends_at: "2030-01-02T12:00",
    capacity: "5",
    price_override: "",
    status: "available",
};

const validate = (
    changes = {},
    parent = business,
    target = service
) => validateSlot(
    { ...form, ...changes },
    parent,
    target,
    now
);

test("Valid availability", () => {
    assert.equal(validate(), "");
});

test("Past dates rejected", () => {
    assert.notEqual(
        validate({ starts_at: "2029-01-01T10:00" }),
        ""
    );
});

test("End must follow start", () => {
    assert.notEqual(
        validate({ ends_at: form.starts_at }),
        ""
    );
});

test("Invalid date rejected", () => {
    assert.notEqual(validate({ starts_at: "" }), "");
});

test("Zero capacity rejected", () => {
    assert.notEqual(validate({ capacity: "0" }), "");
});

test("Fractional capacity rejected", () => {
    assert.notEqual(validate({ capacity: "1.5" }), "");
});

test("Capacity limit enforced", () => {
    assert.notEqual(validate({ capacity: "11" }), "");
});

test("Unlimited service capacity supported", () => {
    assert.equal(validate(
        { capacity: "20" },
        business,
        { ...service, capacity: null }
    ), "");
});

test("Suspended business rejected", () => {
    assert.equal(canManageSlots({
        ...business,
        status: "suspended",
    }), false);
});

test("Archived business rejected", () => {
    assert.equal(canManageSlots({
        ...business,
        status: "archived",
    }), false);
});

test("Unverified business cannot publish", () => {
    assert.equal(canPublishSlot({
        ...business,
        verification_status: "pending",
    }, service), false);
});

test("Inactive service cannot publish", () => {
    assert.notEqual(validate({}, business, {
        ...service,
        status: "inactive",
    }), "");
});

test("Non-bookable service cannot publish", () => {
    assert.notEqual(validate({}, business, {
        ...service,
        is_bookable: false,
    }), "");
});

test("Blocked slot allowed for inactive service", () => {
    assert.equal(validate(
        { status: "blocked" },
        business,
        { ...service, status: "inactive" }
    ), "");
});

test("Unknown status rejected", () => {
    assert.notEqual(validate({ status: "invalid" }), "");
});

test("Negative override rejected", () => {
    assert.notEqual(validate({ price_override: "-5" }), "");
});

test("Paid service cannot use zero override", () => {
    assert.notEqual(validate({ price_override: "0" }), "");
});

test("Free reservation accepts zero override", () => {
    assert.equal(validate(
        { price_override: "0" },
        business,
        { ...service, payment_type: "free_reservation" }
    ), "");
});

test("Free reservation rejects positive override", () => {
    assert.notEqual(validate(
        { price_override: "5" },
        business,
        { ...service, payment_type: "free_reservation" }
    ), "");
});

test("Override must exceed deposit", () => {
    assert.notEqual(validate(
        { price_override: "5" },
        business,
        {
            ...service,
            payment_type: "deposit",
            deposit_amount: 5,
        }
    ), "");
});

test("Price precision limited to three decimals", () => {
    assert.notEqual(validate({
        price_override: "12.1234",
    }), "");
});

test("Jordan date converted to UTC", () => {
    assert.equal(
        toApiDate("2030-01-02T10:00"),
        "2030-01-02T07:00:00.000Z"
    );
});

test("UTC date converted to Jordan time", () => {
    assert.equal(
        toDateInput("2030-01-02T07:00:00Z"),
        "2030-01-02T10:00:00"
    );
});

test("New slots default to blocked", () => {
    assert.equal(makeSlotForm().status, "blocked");
});

test("Payload excludes protected IDs", () => {
    const payload = makeSlotPayload({
        ...form,
        service_id: 100,
        business_id: 200,
    });

    assert.equal("service_id" in payload, false);
    assert.equal("business_id" in payload, false);
    assert.equal(payload.capacity, 5);
    assert.equal(payload.price_override, null);
});

test("Statistics match slot statuses", () => {
    assert.deepEqual(slotStatistics([
        { status: "available" },
        { status: "blocked" },
        { status: "closed" },
    ]), {
        total: 3,
        available: 1,
        blocked: 1,
        closed: 1,
    });
});