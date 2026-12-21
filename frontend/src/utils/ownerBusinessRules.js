import {
    makeBusinessForm as makeAdminBusinessForm,
    makeBusinessPayload as makeAdminBusinessPayload,
} from "./businessRules.js";

export {
    businessStatuses,
    verificationStatuses,
    formatLabel,
    badgeColor,
    formatDate,
} from "./businessRules.js";

export function canEditBusiness(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && !["pending", "suspended"].includes(
            business.verification_status
        );
}

export function canDeleteBusiness(business) {
    return Boolean(business)
        && business.status === "draft"
        && business.verification_status === "not_applied"
        && Number(business.services_count ?? 0) === 0;
}

export function canChangeStatus(business) {
    return Boolean(business)
        && business.verification_status === "approved"
        && !["suspended", "archived"].includes(business.status);
}

export function canRequestVerification(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && ["not_applied", "rejected"].includes(
            business.verification_status
        );
}

export function identityLocked(business) {
    return business?.verification_status === "approved";
}

export function makeBusinessForm(business) {
    return makeAdminBusinessForm(business);
}

export function makeBusinessPayload(form, business) {
    const payload = makeAdminBusinessPayload(
        form,
        Boolean(business)
    );

    const allowed = [
        "name_en",
        "name_ar",
        "category_id",
        "location_id",
        "description_en",
        "description_ar",
        "phone",
        "email",
        "address_en",
        "address_ar",
        "latitude",
        "longitude",
    ];

    const protectedIdentity = [
        "name_en",
        "name_ar",
        "category_id",
        "location_id",
        "address_en",
        "address_ar",
        "latitude",
        "longitude",
    ];

    return Object.fromEntries(
        allowed
            .filter(key =>
                !identityLocked(business)
                || !protectedIdentity.includes(key)
            )
            .map(key => [key, payload[key]])
    );
}

export function normalizeStatistics(data) {
    const stats = data?.statistics?.businesses ?? {};

    return {
        total: stats.total,
        active: stats.active,
        verified: stats.verified,
        pending: stats.pending_verification,
    };
}