import test from "node:test";
import assert from "node:assert/strict";
import {
    normalizeWithdrawalAmount, withdrawalPreview, maximumWithdrawal, validateWithdrawal,
    makeWithdrawalPayload, ledgerScope, ledgerScopes, withdrawalProgress,
    filterFinanceRecords, formatMoney, formatDate
} from "../src/utils/ownerFinanceRules.js";
import { financeText, financeName } from "../src/utils/ownerFinancePresentation.js";

const wallet = { balance: "500.000", reserved: "100.000", available: "400.000" };
const business = { type: "commercial", status: "active", verification_status: "approved" };
const entry = { id: 1, currency: "JOD", transaction_type: "booking_revenue", status: "available" };

test("Arabic and Persian digits and Arabic decimal input normalize without rounding", () => {
    assert.equal(normalizeWithdrawalAmount("٢٠٫١٢٥"), "20.125");
    assert.equal(normalizeWithdrawalAmount("۲۰٫۱۲۵"), "20.125");
    const form = { amount: "٢٠٫١٢٥", method: "bank_transfer" };
    assert.equal(validateWithdrawal(form, business, wallet), "");
    assert.deepEqual(makeWithdrawalPayload(form), { amount: "20.125", method: "bank_transfer" });
});
test("Malformed separators, exponent and excess precision are rejected", () => {
    for (const amount of ["1,000", "١٬٠٠٠", "1e3", "١٫٠٠٠١", "١٫٢٫٣"]) {
        assert.equal(withdrawalPreview(amount, wallet), null);
    }
});
test("Preview subtracts only from authoritative available amount in fils", () => {
    assert.equal(withdrawalPreview("20.125", wallet), "379.875");
    assert.equal(withdrawalPreview("0.001", wallet), "399.999");
    assert.equal(withdrawalPreview("400.000", wallet), "0.000");
    assert.equal(wallet.available, "400.000");
});
test("Preview refuses insufficient balance, invalid wallet and zero", () => {
    for (const amount of ["400.001", "0", "-2", ""]) assert.equal(withdrawalPreview(amount, wallet), null);
    assert.equal(withdrawalPreview("1", null), null);
    assert.equal(withdrawalPreview("1", { available: "-2" }), null);
});
test("Maximum withdrawal respects the server limit", () => {
    assert.equal(maximumWithdrawal(wallet), "400.000");
    assert.equal(maximumWithdrawal({ available: "1000000000.000" }), "999999999.999");
    assert.equal(maximumWithdrawal({ available: "0" }), "");
    assert.equal(withdrawalPreview("1000000000", { available: "2000000000" }), null);
});
test("Payload guard checks positive amount, limit and method", () => {
    for (const amount of ["0", "-0.001", "1000000000"]) {
        assert.throws(() => makeWithdrawalPayload({ amount, method: "bank_transfer" }));
    }
    assert.throws(() => makeWithdrawalPayload({ amount: "1", method: "cash" }));
});
test("Ledger scope reflects backend cash inclusion, not just credit/debit", () => {
    assert.equal(ledgerScope(entry), "Included in cash balance");
    assert.equal(ledgerScope({ ...entry, transaction_type: "advertising_credit" }), "Advertising credit — non-cash");
    assert.equal(ledgerScope({ ...entry, status: "pending" }), "Pending — excluded");
    assert.equal(ledgerScope({ ...entry, status: "reversed" }), "Reversed — excluded");
    assert.equal(ledgerScope({ ...entry, currency: "USD" }), "Other currency — excluded");
    assert.equal(ledgerScope({ status: "available" }), "Unclassified entry");
});
test("Cash scope filter combines with status and search", () => {
    const rows = [entry, { ...entry, id: 2, transaction_type: "advertising_credit" }];
    assert.deepEqual(filterFinanceRecords(rows, { status: "available", cashScope: "Included in cash balance" }), [entry]);
    assert.deepEqual(filterFinanceRecords(rows, { search: "2", cashScope: "Included in cash balance" }), []);
});
test("Withdrawal status copy distinguishes reserved and terminal requests", () => {
    assert.equal(withdrawalProgress("pending"), "Pending review — funds reserved");
    for (const status of ["approved", "processing"]) assert.match(withdrawalProgress(status), /reserved/);
    for (const status of ["rejected", "failed", "cancelled"]) assert.match(withdrawalProgress(status), /no longer reserved/);
    assert.match(withdrawalProgress("completed"), /simulated/);
});
test("Localized balances retain JOD and date display is Jordan zoned", () => {
    assert.equal(formatMoney("20.125"), "20.125 JOD");
    assert.match(formatMoney("20.125", "JOD", true), /JOD/);
    assert.notEqual(formatMoney("20.125", "JOD", true), formatMoney("20.125"));
    assert.match(formatDate("2026-12-26T08:00:00Z"), /11:00/);
    assert.notEqual(formatDate("2026-12-26T08:00:00Z", true), "—");
    for (const scope of ledgerScopes) assert.notEqual(financeText(true, scope), scope);
    assert.equal(financeName({ name_en: "Cafe" }, true), "Cafe");
});
