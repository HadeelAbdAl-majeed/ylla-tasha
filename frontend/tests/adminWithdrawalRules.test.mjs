import test from "node:test";
import assert from "node:assert/strict";

import {
    canDecideWithdrawal,
    validateDecision,
    withdrawalLedgerStatus,
    makeWithdrawalParams,
    validateWithdrawalDates,
    withdrawalBadge,
    personName
} from "../src/utils/adminWithdrawalRules.js";

const record = {
    id: 5,
    business_id: 2,
    amount: "50.000",
    currency: "JOD",
    status: "pending",
    method: "bank_transfer",
    business: {
        type: "commercial",
        status: "active",
        verification_status: "approved"
    },
    wallet_transactions: []
};

test("Complete eligible withdrawal", () => {
    assert.equal(canDecideWithdrawal(record, true, "complete"), true);
});

test("Reject eligible withdrawal", () => {
    assert.equal(canDecideWithdrawal(record, true, "reject"), true);
});

test("Production completion blocked", () => {
    assert.equal(canDecideWithdrawal(record, false, "complete"), false);
});

test("Production rejection blocked", () => {
    assert.equal(canDecideWithdrawal(record, false, "reject"), false);
});

test("Unsupported action blocked", () => {
    assert.equal(canDecideWithdrawal(record, true, "delete"), false);
});

for (const status of [
    "approved", "processing", "completed",
    "rejected", "failed", "cancelled"
]) {
    test(`Non-pending withdrawal blocked: ${status}`, () => {
        assert.equal(canDecideWithdrawal({
            ...record, status
        }, true, "complete"), false);
    });
}

for (const amount of [
    "0", "-1", "0.0001", null, "abc", ""
]) {
    test(`Invalid amount blocked: ${amount}`, () => {
        assert.equal(canDecideWithdrawal({
            ...record, amount
        }, true, "complete"), false);
    });
}

test("Non-JOD withdrawal blocked", () => {
    assert.equal(canDecideWithdrawal({
        ...record, currency: "USD"
    }, true, "complete"), false);
});

test("Existing ledger entry blocks processing", () => {
    assert.equal(canDecideWithdrawal({
        ...record, wallet_transactions: [{ id: 1 }]
    }, true, "complete"), false);
});

test("Missing ledger information blocks processing", () => {
    assert.equal(canDecideWithdrawal({
        ...record, wallet_transactions: undefined
    }, true, "complete"), false);
});

test("Inactive business cannot complete withdrawal", () => {
    assert.equal(canDecideWithdrawal({
        ...record,
        business: { ...record.business, status: "suspended" }
    }, true, "complete"), false);
});

test("Inactive business request can be rejected", () => {
    assert.equal(canDecideWithdrawal({
        ...record,
        business: { ...record.business, status: "suspended" }
    }, true, "reject"), true);
});

test("Unverified business cannot complete withdrawal", () => {
    assert.equal(canDecideWithdrawal({
        ...record,
        business: {
            ...record.business,
            verification_status: "pending"
        }
    }, true, "complete"), false);
});

test("Public place cannot withdraw", () => {
    assert.equal(canDecideWithdrawal({
        ...record,
        business: { ...record.business, type: "public_place" }
    }, true, "complete"), false);
});

test("Mobile wallet supported", () => {
    assert.equal(canDecideWithdrawal({
        ...record, method: "mobile_wallet"
    }, true, "complete"), true);
});

test("Unknown method blocked", () => {
    assert.equal(canDecideWithdrawal({
        ...record, method: "cash"
    }, true, "complete"), false);
});

test("Confirmation required", () => {
    assert.notEqual(
        validateDecision(record, true, "complete", "", false),
        ""
    );
});

test("Confirmed completion valid", () => {
    assert.equal(
        validateDecision(record, true, "complete", "", true),
        ""
    );
});

test("Rejection reason required", () => {
    assert.notEqual(
        validateDecision(record, true, "reject", "", true),
        ""
    );
});

test("Whitespace rejection reason blocked", () => {
    assert.notEqual(
        validateDecision(record, true, "reject", "   ", true),
        ""
    );
});

test("Valid rejection reason accepted", () => {
    assert.equal(
        validateDecision(record, true, "reject", "Invalid account", true),
        ""
    );
});

test("Long rejection reason blocked", () => {
    assert.notEqual(
        validateDecision(record, true, "reject", "x".repeat(1001), true),
        ""
    );
});

test("Pending withdrawal has no debit", () => {
    assert.equal(withdrawalLedgerStatus(record), "not_debited");
});

const debit = {
    withdrawal_id: 5,
    business_id: 2,
    transaction_type: "withdrawal",
    direction: "debit",
    amount: "50.000",
    currency: "JOD",
    status: "available"
};

test("Completed withdrawal reconciled", () => {
    assert.equal(withdrawalLedgerStatus({
        ...record,
        status: "completed",
        wallet_transactions: [debit]
    }), "reconciled");
});

test("Completed withdrawal missing debit flagged", () => {
    assert.equal(withdrawalLedgerStatus({
        ...record, status: "completed"
    }), "review_required");
});

test("Duplicate debits flagged", () => {
    assert.equal(withdrawalLedgerStatus({
        ...record,
        status: "completed",
        wallet_transactions: [debit, debit]
    }), "review_required");
});

test("Incorrect debit amount flagged", () => {
    assert.equal(withdrawalLedgerStatus({
        ...record,
        status: "completed",
        wallet_transactions: [{ ...debit, amount: "49.000" }]
    }), "review_required");
});

test("Incorrect business debit flagged", () => {
    assert.equal(withdrawalLedgerStatus({
        ...record,
        status: "completed",
        wallet_transactions: [{ ...debit, business_id: 9 }]
    }), "review_required");
});

test("Rejected withdrawal with debit flagged", () => {
    assert.equal(withdrawalLedgerStatus({
        ...record,
        status: "rejected",
        wallet_transactions: [debit]
    }), "review_required");
});

test("Missing ledger returns unknown", () => {
    assert.equal(withdrawalLedgerStatus({}), "unknown");
});

test("Empty filters omitted", () => {
    assert.deepEqual(makeWithdrawalParams({}, 1), { page: 1 });
});

test("Search trimmed and filters retained", () => {
    assert.deepEqual(makeWithdrawalParams({
        search: " Petra ",
        status: "pending"
    }, 2), {
        page: 2,
        search: "Petra",
        status: "pending"
    });
});

test("Invalid date range blocked", () => {
    assert.notEqual(
        validateWithdrawalDates("2026-12-15", "2026-12-01"),
        ""
    );
});

test("Valid date range accepted", () => {
    assert.equal(
        validateWithdrawalDates("2026-12-01", "2026-12-15"),
        ""
    );
});

test("Completed badge", () => {
    assert.equal(withdrawalBadge("completed"), "success");
});

test("Pending badge", () => {
    assert.equal(withdrawalBadge("pending"), "warning");
});

test("Rejected badge", () => {
    assert.equal(withdrawalBadge("rejected"), "danger");
});

test("Owner name formatted", () => {
    assert.equal(personName({
        first_name: "Test",
        last_name: "Owner"
    }), "Test Owner");
});

test("Missing owner handled", () => {
    assert.equal(personName(null), "—");
});