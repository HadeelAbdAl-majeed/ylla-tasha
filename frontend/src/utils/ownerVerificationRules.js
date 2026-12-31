export const documentTypes = [
    "business_registration",
    "business_license",
    "other",
];

export const allowedExtensions = [
    "pdf", "jpg", "jpeg", "png",
];

export const maximumFileSize = 5 * 1024 * 1024;

export function canSubmitVerification(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && ["not_applied", "rejected"].includes(
            business.verification_status
        );
}

// Client-side guidance only. Laravel validates the actual uploaded file content.
export function validateVerificationDocument(document) {
    if (!document) {
        return "Select a supporting document.";
    }

    const name = String(document.name ?? "");
    const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();

    if (name.lastIndexOf(".") <= 0 || !allowedExtensions.includes(extension)) {
        return "Only PDF, JPG, JPEG and PNG files are allowed.";
    }

    if (
        !Number.isFinite(document.size)
        || document.size <= 0
    ) {
        return "The selected document is empty or invalid.";
    }

    if (document.size > maximumFileSize) {
        return "The document must not exceed 5 MB.";
    }

    return "";
}

export function validateVerification(form) {
    if (!documentTypes.includes(form.document_type)) {
        return "Select a valid document type.";
    }

    const documentError = validateVerificationDocument(form.document);
    if (documentError) return documentError;

    if (String(form.notes ?? "").length > 5000) {
        return "Notes must not exceed 5000 characters.";
    }

    return "";
}

export function verificationStatistics(records) {
    return {
        total: records.length,
        pending: records.filter(
            item => item.status === "pending"
        ).length,
        approved: records.filter(
            item => item.status === "approved"
        ).length,
        rejected: records.filter(
            item => item.status === "rejected"
        ).length,
    };
}

export function filterVerifications(records, filters) {
    const search = String(filters.search ?? "")
        .trim()
        .toLowerCase();

    return records.filter(item => {
        const matchesSearch = !search || [
            item.id,
            item.business?.name_en,
            item.business?.name_ar,
        ].some(value =>
            String(value ?? "").toLowerCase().includes(search)
        );

        return matchesSearch
            && (!filters.status || item.status === filters.status)
            && (
                !filters.business_id
                || String(item.business_id) === String(filters.business_id)
            );
    });
}

export function paginateVerifications(records, page = 1) {
    const perPage = 10;
    const total = records.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const currentPage = Math.max(1, Math.min(page, lastPage));
    const offset = (currentPage - 1) * perPage;

    return {
        data: records.slice(offset, offset + perPage),
        current_page: currentPage,
        last_page: lastPage,
        total,
        from: total ? offset + 1 : 0,
        to: Math.min(offset + perPage, total),
    };
}
