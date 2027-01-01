export const emptyFilters = {
    search: "",
    type: "",
    status: ""
};

export const verificationTypes = [
    { value: "owner", label: "Owner Verification" },
    { value: "business", label: "Business Verification" }
];

export const verificationStatuses = [
    "pending",
    "approved",
    "rejected",
    "cancelled"
];

export function isPending(verification) {
    return verification?.status === "pending";
}

export function canApprove(verification) {
    return isPending(verification) &&
        Array.isArray(verification.documents) &&
        verification.documents.length > 0 &&
        verification.documents.every(document => document?.file_available === true) &&
        (verification.type !== "owner" || ["identity", "business_registration"].every(
            type => verification.documents.some(document => document.document_type === type)
        ));
}

export function canReject(verification) {
    return isPending(verification);
}

export function validateRejectionReason(value) {
    const reason = String(value ?? "").trim();

    if (Array.from(reason).length < 5) {
        return "Please enter a reason of at least 5 characters.";
    }

    if (Array.from(reason).length > 5000) {
        return "The rejection reason cannot exceed 5000 characters.";
    }

    return "";
}

export function fullName(user) {
    if (!user) return "—";

    return `${user.first_name ?? ""} ${user.last_name ?? ""}`
        .trim() || "—";
}

export function formatLabel(value) {
    if (!value) return "—";

    return String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, char => char.toUpperCase());
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-GB", {
        timeZone: "Asia/Amman"
    });
}

export function badgeColor(status) {
    const colors = {
        pending: "warning",
        approved: "success",
        rejected: "danger",
        cancelled: "neutral"
    };

    return colors[status] ?? "neutral";
}

export function makeFilterParams(filters, page) {
    const params = { page };

    for (const [key, value] of Object.entries(filters)) {
        const cleaned = String(value ?? "").trim();

        if (cleaned !== "") {
            params[key] = cleaned;
        }
    }

    return params;
}

export function documentFilename(disposition, documentId) {
    const fallback = `verification-document-${documentId}`;

    const header = String(disposition ?? "");

    const encoded = header.match(
        /filename\*=UTF-8''([^;]+)/i
    );

    const regular = header.match(
        /filename="?([^";]+)"?/i
    );

    let filename = regular?.[1] ?? fallback;

    if (encoded) {
        try {
            filename = decodeURIComponent(encoded[1]);
        } catch {
            // Keep regular filename or fallback.
        }
    }

    filename = Array.from(filename, character => {
        const code = character.charCodeAt(0);

        const forbidden = '<>:"/\\|?*';

        return code < 32 ||
            code === 127 ||
            forbidden.includes(character)
            ? "_"
            : character;
    }).join("").trim();

    if (!filename || /^\.+$/.test(filename)) {
        return fallback;
    }

    return filename;
}
