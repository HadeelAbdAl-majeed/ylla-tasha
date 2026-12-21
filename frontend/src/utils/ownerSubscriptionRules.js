export const subscriptionStatuses = [
    "pending",
    "active",
    "expired",
    "cancelled",
];

export function canManageSubscription(business) {
    return business?.type === "commercial"
        && business.status === "active"
        && business.verification_status === "approved";
}

export function validPlan(plan) {
    return Boolean(
        plan
        && plan.is_active
        && plan.monthly_price != null
        && plan.commission_rate != null
        && Number.isFinite(Number(plan.monthly_price))
        && Number(plan.monthly_price) >= 0
        && Number.isFinite(Number(plan.commission_rate))
        && Number(plan.commission_rate) >= 0
        && Number(plan.commission_rate) <= 100
    );
}

export function subscriptionBlockReason(business, current, plan) {
    if (!canManageSubscription(business)) {
        return "Business must be active and verified.";
    }

    if (!validPlan(plan)) {
        return "This subscription plan is unavailable.";
    }

    if (current && Number(current.price) > 0) {
        return "Paid subscription is still active.";
    }

    if (
        current
        && String(current.subscription_plan_id) === String(plan.id)
    ) {
        return "This plan is already active.";
    }

    return "";
}

export function makeSubscriptionPayload(planId, requestId) {
    const id = Number(planId);

    if (!Number.isSafeInteger(id) || id < 1) {
        throw new Error("Invalid subscription plan.");
    }

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(requestId)) {
        throw new Error("Invalid request identifier.");
    }

    return {
        plan_id: id,
        request_id: requestId,
    };
}

export function formatMoney(value) {
    if (value == null || !Number.isFinite(Number(value))) {
        return "-";
    }

    return new Intl.NumberFormat("en-JO", {
        style: "currency",
        currency: "JOD",
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(Number(value));
}

export function formatSubscriptionDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return "-";

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Amman",
    }).format(date);
}

export function formatLabel(value) {
    return String(value ?? "-")
        .replaceAll("_", " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}

export function enabledFeatures(features) {
    return Object.entries(features ?? {})
        .filter(([, enabled]) => enabled === true)
        .map(([name]) => formatLabel(name));
}

export function getPlanName(record, plans) {
    if (!record) return "-";

    return record.subscription_plan?.name_en
        ?? plans.find(
            plan => String(plan.id)
                === String(record.subscription_plan_id)
        )?.name_en
        ?? `Plan #${record.subscription_plan_id}`;
}

export function subscriptionStatistics(history, current) {
    return {
        total: history.length,
        active: current ? 1 : 0,
        expired: history.filter(
            item => item.status === "expired"
        ).length,
        cancelled: history.filter(
            item => item.status === "cancelled"
        ).length,
    };
}

export function filterHistory(history, status) {
    return status
        ? history.filter(item => item.status === status)
        : history;
}

export function paginateHistory(records, page, perPage = 10) {
    const total = records.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const currentPage = Math.max(1, Math.min(page, lastPage));
    const offset = (currentPage - 1) * perPage;

    return {
        data: records.slice(offset, offset + perPage),
        current_page: currentPage,
        last_page: lastPage,
        total,
        from: total ? offset + 1 : null,
        to: total ? Math.min(offset + perPage, total) : null,
    };
}