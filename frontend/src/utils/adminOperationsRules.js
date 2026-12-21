export const modules = {
    availability: {
        title: "Availability Slots",
        description: "Monitor service schedules and configured capacity.",
        endpoint: "/api/admin/availability-slots",
        statuses: ["available", "blocked", "closed"],
        filters: ["service_id"],
        columns: [
            ["id", "ID"],
            ["service.name_en", "Service"],
            ["starts_at", "Starts At", "date"],
            ["ends_at", "Ends At", "date"],
            ["capacity", "Capacity"],
            ["price_override", "Price Override", "money"],
            ["status", "Status", "badge"]
        ],
        details: [
            ["service_id", "Service ID"],
            ["service.business_id", "Business ID"],
            ["created_at", "Created At", "date"]
        ]
    },

    offers: {
        title: "Offers Management",
        description: "Monitor business offers and discount configurations.",
        endpoint: "/api/admin/offers",
        statuses: ["draft", "active", "inactive", "expired"],
        filters: ["business_id"],
        columns: [
            ["id", "ID"],
            ["title_en", "Offer"],
            ["business_id", "Business ID"],
            ["offer_type", "Type", "label"],
            ["discount_type", "Discount Type", "label"],
            ["discount_value", "Discount"],
            ["ends_at", "Ends At", "date"],
            ["status", "Status", "badge"]
        ],
        details: [
            ["title_ar", "Arabic Title"],
            ["description_en", "Description"],
            ["service_id", "Service ID"],
            ["starts_at", "Starts At", "date"],
            ["minimum_quantity", "Minimum Quantity"],
            ["usage_limit", "Usage Limit"]
        ]
    },

    "ai-plans": {
        title: "AI Plans",
        description: "Monitor generated travel plans without exposing private prompts.",
        endpoint: "/api/admin/ai-plans",
        statuses: ["pending", "generated", "failed"],
        filters: [],
        options: {
            plan_type: [
                "budget_challenge",
                "real_time_trip_planner"
            ]
        },
        columns: [
            ["id", "ID"],
            ["location_id", "Location ID"],
            ["plan_type", "Plan Type", "label"],
            ["language", "Language"],
            ["estimated_total", "Estimated Total"],
            ["status", "Status", "badge"],
            ["created_at", "Created At", "date"]
        ],
        details: []
    },

    ledger: {
        title: "Financial Ledger",
        description: "Inspect recorded financial entries without modifying balances.",
        endpoint: "/api/admin/finance/ledger",
        statuses: ["pending", "available", "reversed"],
        filters: ["business_id"],
        options: {
            direction: ["credit", "debit"]
        },
        columns: [
            ["id", "ID"],
            ["business_id", "Business ID"],
            ["transaction_type", "Transaction Type", "label"],
            ["direction", "Direction", "label"],
            ["amount", "Amount", "money"],
            ["currency", "Currency"],
            ["status", "Status", "badge"],
            ["created_at", "Created At", "date"]
        ],
        details: [
            ["booking_id", "Booking ID"],
            ["payment_id", "Payment ID"],
            ["refund_id", "Refund ID"],
            ["withdrawal_id", "Withdrawal ID"],
            ["available_at", "Available At", "date"]
        ]
    },

    reviews: {
        title: "Reviews Moderation",
        description: "Review customer feedback and manage publication status.",
        endpoint: "/api/admin/reviews",
        statuses: [],
        filters: [],
        columns: [
            ["id", "ID"],
            ["user_id", "Customer ID"],
            ["business_id", "Business ID"],
            ["service_id", "Service ID"],
            ["rating", "Rating"],
            ["comment", "Comment"],
            ["status", "Status", "badge"],
            ["created_at", "Created At", "date"]
        ],
        details: [
            ["booking_id", "Booking ID"],
            ["owner_reply", "Owner Reply"],
            ["replied_at", "Replied At", "date"]
        ]
    },

    reports: {
        title: "Reports Management",
        description: "Review reported content and record moderation decisions.",
        endpoint: "/api/admin/reports",
        statuses: ["pending", "reviewing", "resolved", "dismissed"],
        filters: [],
        columns: [
            ["id", "ID"],
            ["reporter_id", "Reporter ID"],
            ["reportable_type", "Reported Type", "type"],
            ["reportable_id", "Reported ID"],
            ["reason", "Reason"],
            ["status", "Status", "badge"],
            ["created_at", "Created At", "date"]
        ],
        details: [
            ["description", "Description"],
            ["reviewed_by", "Reviewer ID"],
            ["resolution", "Resolution"],
            ["resolved_at", "Resolved At", "date"]
        ]
    },

    trips: {
        title: "Trips Management",
        description: "Monitor community trips and cancel eligible trips when necessary.",
        endpoint: "/api/admin/trips",
        statuses: ["open", "full", "completed", "cancelled"],
        filters: [],
        columns: [
            ["id", "ID"],
            ["title", "Trip"],
            ["location_id", "Location ID"],
            ["starts_at", "Starts At", "date"],
            ["max_participants", "Maximum Participants"],
            ["estimated_cost", "Estimated Cost"],
            ["status", "Status", "badge"]
        ],
        details: [
            ["description", "Description"],
            ["meeting_point", "Meeting Point"],
            ["business_id", "Business ID"],
            ["ends_at", "Ends At", "date"]
        ]
    }
};

export function label(value) {
    return String(value ?? "")
        .replaceAll("_", " ")
        .replace(/\b\w/g, char => char.toUpperCase());
}

export function readValue(record, path) {
    return path.split(".").reduce(
        (value, key) => value?.[key],
        record
    );
}

export function badgeColor(status) {
    if ([
        "available", "active", "published",
        "generated", "resolved", "completed", "open"
    ].includes(status)) return "success";

    if ([
        "pending", "reviewing", "full", "blocked"
    ].includes(status)) return "warning";

    if ([
        "removed", "failed", "cancelled", "reversed"
    ].includes(status)) return "danger";

    return "secondary";
}

export function actionOptions(kind, record) {
    if (!record?.id) return [];

    if (kind === "reviews") {
        if (!["published", "hidden"].includes(record.status)) {
            return [];
        }

        return ["published", "hidden", "removed"]
            .filter(status => status !== record.status);
    }

    if (kind === "reports") {
        if (!["pending", "reviewing"].includes(record.status)) {
            return [];
        }

        return ["reviewing", "resolved", "dismissed"]
            .filter(status => status !== record.status);
    }

    if (kind === "trips") {
        return ["open", "full"].includes(record.status)
            ? ["cancelled"]
            : [];
    }

    return [];
}

export function validateAction(
    kind, record, status, resolution, confirmed
) {
    if (!actionOptions(kind, record).includes(status)) {
        return "This action is not permitted.";
    }

    if (kind === "reports") {
        const text = String(resolution ?? "").trim();

        if (text.length > 3000) {
            return "Resolution must not exceed 3000 characters.";
        }

        if (
            ["resolved", "dismissed"].includes(status) &&
            !text
        ) {
            return "A resolution is required.";
        }
    }

    return confirmed ? "" : "Confirmation is required.";
}

export function actionRequest(kind, record, status, resolution) {
    const error = validateAction(
        kind, record, status, resolution, true
    );

    if (error) throw new Error(error);

    const id = record.id;

    if (!/^[1-9]\d*$/.test(String(id))) {
        throw new Error("Invalid record ID.");
    }

    if (kind === "reviews") {
        return {
            url: `/api/admin/reviews/${id}/status`,
            payload: { status }
        };
    }

    if (kind === "reports") {
        return {
            url: `/api/admin/reports/${id}`,
            payload: {
                status,
                resolution: String(resolution ?? "").trim() || null
            }
        };
    }

    if (kind === "trips") {
        return {
            url: `/api/admin/trips/${id}/cancel`,
            payload: {}
        };
    }

    throw new Error("Unsupported action.");
}

export function makeParams(kind, filters, page = 1) {
    const config = modules[kind];

    if (!config) throw new Error("Unknown module.");

    const params = { page };

    if (config.statuses.includes(filters.status)) {
        params.status = filters.status;
    }

    for (const key of config.filters) {
        const value = String(filters[key] ?? "").trim();

        if (value && /^[1-9]\d{0,17}$/.test(value)) {
            params[key] = value;
        }
    }

    for (const [key, values] of Object.entries(config.options ?? {})) {
        if (values.includes(filters[key])) {
            params[key] = filters[key];
        }
    }

    return params;
}