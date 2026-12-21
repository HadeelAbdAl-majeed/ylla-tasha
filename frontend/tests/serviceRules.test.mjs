import test from "node:test";
import assert from "node:assert/strict";

import {
    makeServiceForm,
    changeServiceField,
    availableCategories,
    validatePayment,
    makeServicePayload,
    makeFilterParams,
    validateFilters,
    emptyFilters,
    formatMoney
} from "../src/utils/serviceRules.js";

test("Default service settings", () => {
    const form = makeServiceForm();

    assert.equal(form.status, "active");
    assert.equal(form.environment, "mixed");
    assert.equal(form.is_bookable, "1");
    assert.equal(form.minimum_notice_minutes, "0");
});

test("Free reservation automatically sets zero price", () => {
    const form = changeServiceField(
        makeServiceForm(),
        "payment_type",
        "free_reservation"
    );

    assert.equal(form.price, "0");
    assert.equal(form.deposit_amount, "");
});

test("Changing from free reservation clears price", () => {
    const form = changeServiceField({
        ...makeServiceForm(),
        payment_type: "free_reservation",
        price: "0"
    }, "payment_type", "full_payment");

    assert.equal(form.price, "");
});

test("Free reservation accepts zero", () => {
    assert.equal(validatePayment({
        price: "0",
        payment_type: "free_reservation"
    }), "");
});

test("Free reservation rejects positive price", () => {
    assert.notEqual(validatePayment({
        price: "10",
        payment_type: "free_reservation"
    }), "");
});

test("Paid services reject zero price", () => {
    assert.notEqual(validatePayment({
        price: "0",
        payment_type: "full_payment"
    }), "");
});

test("Valid deposit is accepted", () => {
    assert.equal(validatePayment({
        price: "50",
        payment_type: "deposit",
        deposit_amount: "10"
    }), "");
});

test("Deposit equal to price is rejected", () => {
    assert.notEqual(validatePayment({
        price: "50",
        payment_type: "deposit",
        deposit_amount: "50"
    }), "");
});

test("Deposit above price is rejected", () => {
    assert.notEqual(validatePayment({
        price: "50",
        payment_type: "deposit",
        deposit_amount: "60"
    }), "");
});

test("Zero deposit is rejected", () => {
    assert.notEqual(validatePayment({
        price: "50",
        payment_type: "deposit",
        deposit_amount: "0"
    }), "");
});

test("Non-deposit payment clears deposit", () => {
    const form = changeServiceField({
        ...makeServiceForm(),
        payment_type: "deposit",
        deposit_amount: "10"
    }, "payment_type", "pay_on_arrival");

    assert.equal(form.deposit_amount, "");
});

test("Only active categories are available for new assignment", () => {
    const categories = [
        { id: 1, is_active: true },
        { id: 2, is_active: false }
    ];

    assert.deepEqual(
        availableCategories(categories).map(item => item.id),
        [1]
    );
});

test("Existing inactive category is preserved", () => {
    const categories = [
        { id: 1, is_active: true },
        { id: 2, is_active: false }
    ];

    assert.equal(
        availableCategories(categories, 2).length,
        2
    );
});

test("Payload preserves locked business identifier", () => {
    const payload = makeServicePayload({
        ...makeServiceForm(),
        business_id: "12"
    });

    assert.equal(payload.business_id, 12);
});

test("Optional fields become null", () => {
    const payload = makeServicePayload(makeServiceForm());

    assert.equal(payload.category_id, null);
    assert.equal(payload.duration_minutes, null);
    assert.equal(payload.capacity, null);
    assert.equal(payload.deposit_amount, null);
});

test("Booking availability is converted to boolean", () => {
    const payload = makeServicePayload({
        ...makeServiceForm(),
        is_bookable: "0"
    });

    assert.equal(payload.is_bookable, false);
});

test("Filters preserve zero values", () => {
    const params = makeFilterParams({
        ...emptyFilters,
        is_bookable: "0",
        min_price: "0"
    }, 1);

    assert.equal(params.is_bookable, "0");
    assert.equal(params.min_price, "0");
    assert.equal("search" in params, false);
});

test("Invalid price range is rejected", () => {
    assert.notEqual(validateFilters({
        ...emptyFilters,
        min_price: "100",
        max_price: "50"
    }), "");
});

test("Valid price range is accepted", () => {
    assert.equal(validateFilters({
        ...emptyFilters,
        min_price: "0",
        max_price: "50"
    }), "");
});

test("JOD uses three decimal places", () => {
    assert.equal(formatMoney(15.5), "15.500 JOD");
    assert.equal(formatMoney(0), "0.000 JOD");
    assert.equal(formatMoney(null), "—");
});