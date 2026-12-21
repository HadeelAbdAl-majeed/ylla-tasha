export const businessTypes = ["commercial", "public_place"];

export const businessStatuses = [
    "draft", "active", "hidden", "suspended", "archived"
];

export const verificationStatuses = [
    "not_applied", "pending", "approved", "rejected", "suspended"
];

export const emptyBusiness = {
    name_en: "",
    name_ar: "",
    slug: "",
    type: "commercial",
    owner_id: "",
    category_id: "",
    location_id: "",
    status: "draft",
    description_en: "",
    description_ar: "",
    phone: "",
    email: "",
    address_en: "",
    address_ar: "",
    latitude: "",
    longitude: ""
};

export function formatLabel(value) {
    return value
        ? String(value).replaceAll("_", " ")
            .replace(/\b\w/g, char => char.toUpperCase())
        : "—";
}

export function ownerName(owner) {
    return owner
        ? `${owner.first_name} ${owner.last_name}`
        : "—";
}

export function ownershipLocked(business) {
    if (!business) return false;

    return business.verification_status !== "not_applied"
        || ["services_count", "reviews_count", "offers_count", "trips_count"]
            .some(field => Number(business[field]) > 0);
}

export function requiresOwner(type) {
    return type === "commercial";
}

export function canActivate(type, verificationStatus) {
    return type !== "commercial"
        || verificationStatus === "approved";
}

export function makeBusinessForm(business) {
    return Object.fromEntries(
        Object.entries(emptyBusiness).map(([key, value]) => [
            key,
            business ? String(business[key] ?? value) : value
        ])
    );
}

export function makeBusinessPayload(form, editing) {
    const payload = { ...form };

    payload.name_en = form.name_en.trim();

    for (const key of [
        "name_ar", "slug", "description_en", "description_ar",
        "phone", "email", "address_en", "address_ar"
    ]) {
        payload[key] = String(form[key] ?? "").trim() || null;
    }

    payload.owner_id = form.owner_id
        ? Number(form.owner_id)
        : null;

    payload.category_id = Number(form.category_id);
    payload.location_id = Number(form.location_id);

    for (const key of ["latitude", "longitude"]) {
        payload[key] = form[key] === "" || form[key] == null
            ? null
            : Number(form[key]);
    }

    if (!editing) delete payload.status;

    delete payload.verification_status;

    return payload;
}

export function badgeColor(value) {
    if (["active", "approved"].includes(value)) return "success";
    if (["pending", "suspended", "draft"].includes(value)) return "warning";
    if (value === "rejected") return "danger";
    return "neutral";
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-GB", { timeZone: "Asia/Amman" });
}