import test from "node:test";
import assert from "node:assert/strict";
import { checkoutPath, checkoutTotals, isCheckoutQuote, isCheckoutBooking, validAttempt, checkoutStorageKey } from "./checkoutRules.mjs";
const quote = {currency:"JOD",payment_type:"full_payment",quantity:2,unit_price:"15.000",subtotal:"30.000",discount_amount:"0.000",total_amount:"30.000",deposit_amount:null,availability_slot_id:7,service_id:6,checkout_fingerprint:"a".repeat(64),starts_at:"2027-01-01T07:00:00Z",ends_at:"2027-01-01T08:00:00Z"};
const selection={slotId:"7",quantity:2};
test("checkout path keeps selection and valid receipt id",()=>{
    assert.equal(checkoutPath(6,"2027-01-01",7,2,8),"/experiences/6?date=2027-01-01&slot=7&qty=2&checkout=1&booking=8");
    assert.equal(checkoutPath("bad","2027-01-01",7,2),"/explore");
});
test("integer fils and payment terms reject invalid amounts",()=>{
    assert.deepEqual(checkoutTotals(quote),{total:30000,unit:15000,subtotal:30000,discount:0,due:30000,balance:0,quantity:2});
    assert.equal(checkoutTotals({...quote,payment_type:"deposit",deposit_amount:"10.000"}).balance,20000);
    assert.equal(checkoutTotals({...quote,payment_type:"pay_on_arrival"}).due,0);
    assert.equal(checkoutTotals({...quote,payment_type:"free_reservation"}),null);
    assert.equal(checkoutTotals({...quote,currency:"USD"}),null);
    assert.equal(checkoutTotals({...quote,total_amount:"1.000"}),null);
});
test("quote and receipt must match current selection and actual service",()=>{
    assert.ok(isCheckoutQuote(quote,6,selection));
    assert.equal(isCheckoutQuote({...quote,checkout_fingerprint:"invalid"},6,selection),false);
    assert.equal(isCheckoutQuote(quote,5,selection),false);
    const booking={...quote,id:8,booking_number:"YT-C123",availability_slot:{service_id:6}};
    assert.ok(isCheckoutBooking(booking,6,selection,8));
    assert.equal(isCheckoutBooking(booking,6,selection,9),false);
    assert.equal(isCheckoutBooking(booking,6,{...selection,quantity:1},8),false);
});
test("retry storage scoped to customer, service, slot and quantity",()=>{
    assert.notEqual(checkoutStorageKey(1,6,selection),checkoutStorageKey(2,6,selection));
    assert.ok(validAttempt({key:"12345678-1234-4123-8123-123456789abc",fingerprint:"a".repeat(64),bookingId:8}));
    assert.equal(validAttempt({key:"fake",fingerprint:"a".repeat(64)}),false);
});
