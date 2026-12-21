export const maxMediaSize = 5 * 1024 * 1024;
export const maxGallerySize = 30;

export function canManageMedia(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && business.verification_status !== "suspended";
}

export function mediaEndpoint(businessId, serviceId = "") {
    const validId = value => /^[1-9]\d*$/.test(String(value));

    if (!validId(businessId)) {
        throw new Error("Invalid business ID.");
    }

    const base = `/api/owner/businesses/${businessId}`;

    if (serviceId === "") return `${base}/media`;

    if (!validId(serviceId)) {
        throw new Error("Invalid service ID.");
    }

    return `${base}/services/${serviceId}/media`;
}

export function makeMediaForm(media = null) {
    return {
        file: null,
        alt_text_en: media?.alt_text_en ?? "",
        alt_text_ar: media?.alt_text_ar ?? "",
        sort_order: String(media?.sort_order ?? 0),
        is_primary: Boolean(media?.is_primary),
    };
}

export function validateMedia(form, editing = false) {
    if (!editing) {
        if (!form.file) return "Select an image.";

        if (!/\.(jpg|jpeg|png|webp)$/i.test(form.file.name)) {
            return "Only JPG, JPEG, PNG and WEBP are allowed.";
        }

        if (
            !Number.isFinite(form.file.size)
            || form.file.size <= 0
            || form.file.size > maxMediaSize
        ) {
            return "Image size must be between 1 byte and 5 MB.";
        }
    }

    if (
        form.alt_text_en.length > 255
        || form.alt_text_ar.length > 255
    ) {
        return "Alternative text must not exceed 255 characters.";
    }

    if (
        !/^\d+$/.test(String(form.sort_order))
        || Number(form.sort_order) > 4294967295
    ) {
        return "Enter a valid non-negative sort order.";
    }

    return "";
}

export function makeMediaPayload(form) {
    return {
        alt_text_en: form.alt_text_en.trim() || null,
        alt_text_ar: form.alt_text_ar.trim() || null,
        sort_order: Number(form.sort_order),
        is_primary: Boolean(form.is_primary),
    };
}

export function mediaStatistics(records) {
    return {
        total: records.length,
        images: records.filter(item => item.media_type === "image").length,
        videos: records.filter(item => item.media_type === "video").length,
        primary: records.filter(item => item.is_primary).length,
    };
}

export function sortMedia(records) {
    return [...records].sort((a, b) =>
        Number(b.is_primary) - Number(a.is_primary)
        || Number(a.sort_order) - Number(b.sort_order)
        || Number(a.id) - Number(b.id)
    );
}

export function safeMediaUrl(value, base) {
    if (!value) return null;

    try {
        const url = new URL(value, base);

        return ["http:", "https:"].includes(url.protocol)
            && !url.username && !url.password
            ? url.href : null;
    } catch {
        return null;
    }
}