import { toFils } from "./adminSettlementRules.js";

export const withdrawalStatuses = [
    "pending",
    "approved",
    "processing",
    "completed",
    "rejected",
    "failed",
    "cancelled"
];

export const withdrawalMethods = [
    "bank_transfer",
    "mobile_wallet"
];

export const emptyWithdrawalFilters = {
    search: "",
    status: "",
    method: "",
    date_from: "",
    date_to: ""
};

export function makeWithdrawalParams(filters, page = 1) {
    const params = { page };

    for (const key of Object.keys(emptyWithdrawalFilters)) {
        const value = String(filters[key] ?? "").trim();

        if (value) params[key] = value;
    }

    return params;
}

export function validateWithdrawalDates(from, to) {
    return from && to && from > to
        ? "End date must not be before start date."
        : "";
}

export function personName(person) {
    return [
        person?.first_name,
        person?.last_name
    ].filter(Boolean).join(" ").trim() || "—";
}

export function withdrawalBadge(status) {
    if (status === "completed") return "success";

    if (["pending", "approved", "processing"].includes(status)) {
        return "warning";
    }

    if (["rejected", "failed", "cancelled"].includes(status)) {
        return "danger";
    }

    return "secondary";
}

export function canDecideWithdrawal(record, sandbox, action) {
    if (
        sandbox !== true ||
        record?.status !== "pending" ||
        record?.currency !== "JOD" ||
        record?.business?.type !== "commercial" ||
        !record?.id ||
        !(toFils(record.amount) > 0) ||
        !Array.isArray(record.wallet_transactions) ||
        record.wallet_transactions.length !== 0
    ) {
        return false;
    }

    if (action === "reject") return true;

    if (action !== "complete") return false;

    return record.business.status === "active"
        && record.business.verification_status === "approved"
        && withdrawalMethods.includes(record.method);
}

export function validateDecision(
    record,
    sandbox,
    action,
    reason,
    confirmed
) {
    if (!canDecideWithdrawal(record, sandbox, action)) {
        return "This withdrawal is not eligible for the selected action.";
    }

    if (action === "reject") {
        const text = String(reason ?? "").trim();

        if (!text) return "Rejection reason is required.";

        if (text.length > 1000) {
            return "Rejection reason must not exceed 1000 characters.";
        }
    }

    if (confirmed !== true) {
        return "Please confirm the withdrawal decision.";
    }

    return "";
}

export function withdrawalLedgerStatus(record) {
    const entries = record?.wallet_transactions;

    if (!Array.isArray(entries)) return "unknown";

    if (record.status === "completed") {
        const entry = entries[0];

        return entries.length === 1
            && entry.withdrawal_id === record.id
            && entry.business_id === record.business_id
            && entry.transaction_type === "withdrawal"
            && entry.direction === "debit"
            && entry.currency === record.currency
            && entry.status === "available"
            && toFils(entry.amount) > 0
            && toFils(entry.amount) === toFils(record.amount)
            ? "reconciled"
            : "review_required";
    }

    return entries.length === 0
        ? "not_debited"
        : "review_required";
}