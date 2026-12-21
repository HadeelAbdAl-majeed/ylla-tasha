import test from "node:test";
import assert from "node:assert/strict";

import {
    getBookingActions,
    validateCancellationReason,
} from "../src/utils/ownerBookingRules.js";

const start = Date.parse("2030-01-02T10:00:00Z");
const end = Date.parse("2030-01-02T12:00:00Z");

const booking = {
    status: "confirmed",
    checked_in_at: null,
    availability_slot: {
        starts_at: "2030-01-02T10:00:00Z",
        ends_at: "2030-01-02T12:00:00Z",
    },
};

const actions = (changes, now) =>
    getBookingActions({ ...booking, ...changes }, now);

test("Confirmed future booking can cancel", () => {
    assert.equal(actions({}, start - 1).cancel, true);
});

test("Pending payment can cancel before start", () => {
    assert.equal(actions({
        status: "pending_payment",
    }, start - 1).cancel, true);
});

test("Cannot cancel at start time", () => {
    assert.equal(actions({}, start).cancel, false);
});

test("Checked-in booking cannot cancel", () => {
    assert.equal(actions({
        checked_in_at: "2030-01-01T10:00:00Z",
    }, start - 1).cancel, false);
});

test("Cannot check in before start", () => {
    assert.equal(actions({}, start - 1).checkIn, false);
});

test("Check in at start time", () => {
    assert.equal(actions({}, start).checkIn, true);
});

test("Check in during slot", () => {
    assert.equal(actions({}, start + 1000).checkIn, true);
});

test("Check in at end boundary", () => {
    assert.equal(actions({}, end).checkIn, true);
});

test("Cannot check in after end", () => {
    assert.equal(actions({}, end + 1).checkIn, false);
});

test("Cannot check in twice", () => {
    assert.equal(actions({
        checked_in_at: "2030-01-02T10:00:00Z",
    }, start + 1000).checkIn, false);
});

test("Pending payment cannot check in", () => {
    assert.equal(actions({
        status: "pending_payment",
    }, start).checkIn, false);
});

test("Cannot complete without check in", () => {
    assert.equal(actions({}, end).complete, false);
});

test("Cannot complete before end", () => {
    assert.equal(actions({
        checked_in_at: "2030-01-02T10:00:00Z",
    }, end - 1).complete, false);
});

test("Can complete checked-in booking at end", () => {
    assert.equal(actions({
        checked_in_at: "2030-01-02T10:00:00Z",
    }, end).complete, true);
});

for (const status of [
    "completed",
    "cancelled",
    "expired",
    "no_show",
]) {
    test(`${status} has no actions`, () => {
        assert.deepEqual(actions({ status }, end), {
            cancel: false,
            checkIn: false,
            complete: false,
        });
    });
}

test("Missing schedule denies actions", () => {
    assert.deepEqual(actions({
        availability_slot: null,
    }, start), {
        cancel: false,
        checkIn: false,
        complete: false,
    });
});

test("Invalid current time denies actions", () => {
    assert.equal(actions({}, null).checkIn, false);
});

test("Empty cancellation reason is allowed", () => {
    assert.equal(validateCancellationReason(""), true);
});

test("Valid cancellation reason", () => {
    assert.equal(
        validateCancellationReason("Business closure"),
        true
    );
});

test("Cancellation reason limit", () => {
    assert.equal(
        validateCancellationReason("a".repeat(1000)),
        true
    );

    assert.equal(
        validateCancellationReason("a".repeat(1001)),
        false
    );
});

test("Invalid cancellation reason type", () => {
    assert.equal(validateCancellationReason(null), false);
});