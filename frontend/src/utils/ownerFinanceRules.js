export const withdrawalMethods = [
    "bank_transfer",
    "mobile_wallet",
];

export const withdrawalStatuses = [
    "pending",
    "approved",
    "processing",
    "completed",
    "rejected",
    "failed",
    "cancelled",
];

export const transactionStatuses = [
    "pending",
    "available",
    "reversed",
];

export function toFils(value) {
    if (value === null || value === undefined) {
        return null;
    }

    const text = String(value).trim();

    if (!/^-?\d+(?:\.\d{1,3})?$/.test(text)) {
        return null;
    }

    const negative = text.startsWith("-");
    const [whole, fraction = ""] = text
        .replace(/^-/, "")
        .split(".");

    const amount =
        Number(whole) * 1000
        + Number(fraction.padEnd(3, "0"));

    if (!Number.isSafeInteger(amount)) {
        return null;
    }

    return negative ? -amount : amount;
}

export function formatMoney(value, currency = "JOD") {
    const amount = toFils(value);

    if (amount === null) return "—";

    return `${(amount / 1000).toLocaleString("en-US", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    })} ${currency}`;
}

export function formatLabel(value) {
    if (!value) return "—";

    return String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Amman",
    }).format(date);
}

export function badgeColor(status) {
    const colors = {
        pending: "warning",
        approved: "info",
        processing: "info",
        available: "success",
        completed: "success",
        rejected: "danger",
        failed: "danger",
        cancelled: "secondary",
        reversed: "secondary",
    };

    return colors[status] ?? "secondary";
}

export function canWithdraw(business, wallet) {
    return Boolean(
        business
        && business.type === "commercial"
        && business.status === "active"
        && business.verification_status === "approved"
        && toFils(wallet?.available) > 0
    );
}

export function validateWithdrawal(form, business, wallet) {
    if (!canWithdraw(business, wallet)) {
        return "This business is not eligible for withdrawals.";
    }

    const amount = toFils(form.amount);

    if (amount === null || amount < 1) {
        return "Enter a valid amount with up to three decimal places.";
    }

    if (amount > 999999999999) {
        return "The amount exceeds the maximum allowed.";
    }

    if (amount > toFils(wallet.available)) {
        return "Insufficient available balance.";
    }

    if (!withdrawalMethods.includes(form.method)) {
        return "Select a valid withdrawal method.";
    }

    return "";
}

export function makeWithdrawalPayload(form) {
    const amount = toFils(form.amount);

    if (amount === null) {
        throw new Error("Invalid withdrawal amount.");
    }

    return {
        amount: (amount / 1000).toFixed(3),
        method: form.method,
    };
}

export function filterFinanceRecords(records, filters) {
    const query = String(filters.search ?? "")
        .trim()
        .toLowerCase();

    return records.filter(record => {
        if (filters.status && record.status !== filters.status) {
            return false;
        }

        if (filters.direction && record.direction !== filters.direction) {
            return false;
        }

        if (filters.method && record.method !== filters.method) {
            return false;
        }

        if (filters.type && record.transaction_type !== filters.type) {
            return false;
        }

        if (!query) return true;

        return [
            record.id,
            record.booking_id,
            record.payment_id,
            record.refund_id,
            record.withdrawal_id,
            record.transaction_type,
            record.method,
            record.amount,
            record.description,
        ].some(value =>
            String(value ?? "").toLowerCase().includes(query)
        );
    });
}

export function paginateFinance(records, requestedPage, perPage = 15) {
    const total = records.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));

    const currentPage = Math.max(
        1,
        Math.min(requestedPage, lastPage)
    );

    const start = (currentPage - 1) * perPage;
    const data = records.slice(start, start + perPage);

    return {
        data,
        total,
        current_page: currentPage,
        last_page: lastPage,
        from: total ? start + 1 : null,
        to: total ? start + data.length : null,
    };
}