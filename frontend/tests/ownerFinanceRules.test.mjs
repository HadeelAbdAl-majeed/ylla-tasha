import test from "node:test";
import assert from "node:assert/strict";

import {
    toFils,
    formatMoney,
    formatLabel,
    formatDate,
    badgeColor,
    canWithdraw,
    validateWithdrawal,
    makeWithdrawalPayload,
    filterFinanceRecords,
    paginateFinance,
} from "../src/utils/ownerFinanceRules.js";

const business = {
    id: 1,
    type: "commercial",
    status: "active",
    verification_status: "approved",
};

const wallet = {
    balance: "500.000",
    reserved: "100.000",
    available: "400.000",
};

const validForm = {
    amount: "20.125",
    method: "bank_transfer",
};

const records = [
    {
        id: 1,
        amount: "100.000",
        direction: "credit",
        transaction_type: "booking_revenue",
        status: "available",
        booking_id: 55,
    },
    {
        id: 2,
        amount: "10.000",
        direction: "debit",
        transaction_type: "commission",
        status: "available",
    },
    {
        id: 3,
        amount: "5.000",
        direction: "credit",
        transaction_type: "advertising_credit",
        status: "pending",
    },
];

const cases = [
    ["whole amount", () => assert.equal(toFils("20"), 20000)],
    ["one decimal", () => assert.equal(toFils("20.1"), 20100)],
    ["two decimals", () => assert.equal(toFils("20.12"), 20120)],
    ["three decimals", () => assert.equal(toFils("20.125"), 20125)],
    ["minimum amount", () => assert.equal(toFils("0.001"), 1)],
    ["zero", () => assert.equal(toFils("0"), 0)],
    ["negative balance", () => assert.equal(toFils("-1.125"), -1125)],
    ["reject extra precision", () => assert.equal(toFils("1.0001"), null)],
    ["reject exponent", () => assert.equal(toFils("1e3"), null)],
    ["reject empty amount", () => assert.equal(toFils(""), null)],
    ["reject null", () => assert.equal(toFils(null), null)],
    ["reject undefined", () => assert.equal(toFils(undefined), null)],
    ["reject NaN", () => assert.equal(toFils(NaN), null)],
    ["reject unsafe integer", () => assert.equal(toFils("999999999999999999"), null)],
    ["money precision", () => assert.equal(formatMoney("20"), "20.000 JOD")],
    ["invalid money", () => assert.equal(formatMoney(null), "—")],
    ["currency formatting", () => assert.equal(formatMoney("10", "USD"), "10.000 USD")],
    ["format label", () => assert.equal(formatLabel("bank_transfer"), "Bank Transfer")],
    ["invalid date", () => assert.equal(formatDate("invalid"), "—")],
    ["missing date", () => assert.equal(formatDate(null), "—")],
    ["completed badge", () => assert.equal(badgeColor("completed"), "success")],
    ["rejected badge", () => assert.equal(badgeColor("rejected"), "danger")],
    ["unknown badge", () => assert.equal(badgeColor("unknown"), "secondary")],
    ["eligible business", () => assert.equal(canWithdraw(business, wallet), true)],
    ["reject missing business", () => assert.equal(canWithdraw(null, wallet), false)],
    ["reject draft business", () => assert.equal(canWithdraw({...business, status: "draft"}, wallet), false)],
    ["reject hidden business", () => assert.equal(canWithdraw({...business, status: "hidden"}, wallet), false)],
    ["reject suspended business", () => assert.equal(canWithdraw({...business, status: "suspended"}, wallet), false)],
    ["reject public place", () => assert.equal(canWithdraw({...business, type: "public_place"}, wallet), false)],
    ["reject unverified business", () => assert.equal(canWithdraw({...business, verification_status: "pending"}, wallet), false)],
    ["reject zero available", () => assert.equal(canWithdraw(business, {...wallet, available: "0.000"}), false)],
    ["reject missing wallet", () => assert.equal(canWithdraw(business, null), false)],
    ["valid withdrawal", () => assert.equal(validateWithdrawal(validForm, business, wallet), "")],
    ["mobile wallet method", () => assert.equal(validateWithdrawal({...validForm, method: "mobile_wallet"}, business, wallet), "")],
    ["reject invalid method", () => assert.ok(validateWithdrawal({...validForm, method: "cash"}, business, wallet))],
    ["reject zero withdrawal", () => assert.ok(validateWithdrawal({...validForm, amount: "0"}, business, wallet))],
    ["reject negative withdrawal", () => assert.ok(validateWithdrawal({...validForm, amount: "-20"}, business, wallet))],
    ["reject excess balance", () => assert.ok(validateWithdrawal({...validForm, amount: "400.001"}, business, wallet))],
    ["allow exact balance", () => assert.equal(validateWithdrawal({...validForm, amount: "400.000"}, business, wallet), "")],
    ["reject invalid precision", () => assert.ok(validateWithdrawal({...validForm, amount: "1.1234"}, business, wallet))],
    ["reject maximum overflow", () => assert.ok(validateWithdrawal({...validForm, amount: "1000000000"}, business, {...wallet, available: "2000000000"}))],
    ["payload whitelist", () => assert.deepEqual(makeWithdrawalPayload({...validForm, business_id: 99, status: "completed"}), {amount: "20.125", method: "bank_transfer"})],
    ["payload decimal precision", () => assert.equal(makeWithdrawalPayload({...validForm, amount: "20"}).amount, "20.000")],
    ["reject invalid payload", () => assert.throws(() => makeWithdrawalPayload({...validForm, amount: "invalid"}))],
    ["filter credit", () => assert.equal(filterFinanceRecords(records, {direction: "credit"}).length, 2)],
    ["filter debit", () => assert.equal(filterFinanceRecords(records, {direction: "debit"}).length, 1)],
    ["filter status", () => assert.equal(filterFinanceRecords(records, {status: "pending"}).length, 1)],
    ["filter transaction type", () => assert.equal(filterFinanceRecords(records, {type: "commission"}).length, 1)],
    ["search booking reference", () => assert.equal(filterFinanceRecords(records, {search: "55"}).length, 1)],
    ["combined filters", () => assert.equal(filterFinanceRecords(records, {status: "available", direction: "credit"}).length, 1)],
    ["empty search result", () => assert.equal(filterFinanceRecords(records, {search: "unknown"}).length, 0)],
    ["withdrawal method filter", () => assert.equal(filterFinanceRecords([{method: "bank_transfer"}, {method: "mobile_wallet"}], {method: "bank_transfer"}).length, 1)],
    ["pagination total", () => assert.equal(paginateFinance(records, 1, 2).total, 3)],
    ["pagination first page", () => assert.equal(paginateFinance(records, 1, 2).data.length, 2)],
    ["pagination last page", () => assert.equal(paginateFinance(records, 2, 2).data.length, 1)],
    ["pagination clamp", () => assert.equal(paginateFinance(records, 99, 2).current_page, 2)],
    ["empty pagination", () => assert.equal(paginateFinance([], 1).from, null)],
];

for (const [name, run] of cases) {
    test(`Finance: ${name}`, run);
}