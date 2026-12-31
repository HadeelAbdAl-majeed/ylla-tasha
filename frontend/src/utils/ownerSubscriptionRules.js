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

function numericValue(value) {
    return (typeof value === "number" || (typeof value === "string" && value.trim() !== ""))
        && Number.isFinite(Number(value));
}

export function validPlan(plan) {
    return Boolean(
        plan
        && plan.is_active === true
        && /^[1-9]\d*$/.test(String(plan.id))
        && Number.isSafeInteger(Number(plan.id))
        && plan.monthly_price != null
        && plan.commission_rate != null
        && numericValue(plan.monthly_price)
        && Number(plan.monthly_price) >= 0
        && numericValue(plan.commission_rate)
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

export function formatMoney(value, ar = false) {
    if (!numericValue(value)) {
        return "-";
    }

    return new Intl.NumberFormat(ar ? "ar-JO" : "en-JO", {
        style: "currency",
        currency: "JOD",
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(Number(value));
}

export function formatSubscriptionDate(value, ar = false) {
    if (!value) return "-";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return "-";

    return new Intl.DateTimeFormat(ar ? "ar-JO" : "en-GB", {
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

export function getPlanName(record, plans, ar = false) {
    if (!record) return "-";
    const name = plan => ar ? plan?.name_ar || plan?.name_en : plan?.name_en || plan?.name_ar;
    return name(record.subscription_plan)
        || name(plans.find(plan => String(plan.id) === String(record.subscription_plan_id)))
        || (ar ? `باقة #${record.subscription_plan_id}` : `Plan #${record.subscription_plan_id}`);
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

export function subscriptionPeriodState(record, now) {
    if (record?.status !== "active") return "not_active";
    const start = record.starts_at ? Date.parse(record.starts_at) : NaN;
    const end = record.ends_at ? Date.parse(record.ends_at) : NaN;
    if (![start, end, now].every(Number.isFinite) || end <= start) return "unknown";
    if (now >= end) return "ended";
    if (now < start) return "not_started";
    return "current";
}

export function planComparison(plans) {
    const eligible = plans.filter(validPlan);
    const keys = [...new Set(eligible.flatMap(plan =>
        Object.entries(plan.features ?? {}).filter(([, value]) => typeof value === "boolean").map(([key]) => key)
    ))];
    return {
        plans: eligible,
        rows: keys.map(key => ({
            key, label: formatLabel(key),
            values: eligible.map(plan => typeof plan.features?.[key] === "boolean" ? plan.features[key] : null),
        })),
    };
}
