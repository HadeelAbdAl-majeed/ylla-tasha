export const serviceTypes = [
    "accommodation", "dining", "activity",
    "event", "local_experience", "other"
];

export const pricingUnits = [
    "per_person", "per_group", "per_hour",
    "per_day", "per_night", "per_unit", "fixed"
];

export const paymentTypes = [
    "full_payment", "deposit",
    "pay_on_arrival", "free_reservation"
];

export const serviceStatuses = [
    "active", "inactive", "archived"
];

export const environments = [
    "indoor", "outdoor", "mixed"
];

export const emptyService = {
    name_en: "",
    name_ar: "",
    business_id: "",
    category_id: "",
    type: "accommodation",
    status: "active",
    description_en: "",
    description_ar: "",
    price: "",
    pricing_unit: "per_person",
    payment_type: "full_payment",
    deposit_amount: "",
    duration_minutes: "",
    capacity: "",
    minimum_notice_minutes: "0",
    environment: "mixed",
    is_bookable: "1"
};

export const emptyFilters = {
    search: "",
    business_id: "",
    category_id: "",
    type: "",
    status: "",
    payment_type: "",
    is_bookable: "",
    min_price: "",
    max_price: ""
};

export function formatLabel(value) {
    return value
        ? String(value).replaceAll("_", " ")
            .replace(/\b\w/g, char => char.toUpperCase())
        : "—";
}

export function formatMoney(value) {
    if (value == null || value === "") return "—";

    return Number.isFinite(Number(value))
        ? `${Number(value).toFixed(3)} JOD`
        : "—";
}

export function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-GB", {
            timeZone: "Asia/Amman"
        });
}

export function makeServiceForm(service) {
    const form = { ...emptyService };

    if (!service) return form;

    for (const key of Object.keys(form)) {
        form[key] = String(service[key] ?? form[key]);
    }

    form.is_bookable = service.is_bookable ? "1" : "0";

    return form;
}

export function changeServiceField(form, name, value) {
    const next = { ...form, [name]: value };

    if (name === "payment_type") {
        if (value !== "deposit") {
            next.deposit_amount = "";
        }

        if (value === "free_reservation") {
            next.price = "0";
        } else if (
            form.payment_type === "free_reservation"
        ) {
            next.price = "";
        }
    }

    return next;
}

export function availableCategories(categories, currentId) {
    return categories.filter(category =>
        category.is_active ||
        (
            currentId != null &&
            currentId !== "" &&
            Number(category.id) === Number(currentId)
        )
    );
}

export function validatePayment(form) {
    const price = Number(form.price);
    const deposit = Number(form.deposit_amount);

    if (
        form.price === "" ||
        !Number.isFinite(price) ||
        price < 0 ||
        price > 999999999.999
    ) {
        return "Please enter a valid service price.";
    }

    if (form.payment_type === "free_reservation") {
        return price === 0
            ? ""
            : "Free reservations must have a price of zero.";
    }

    if (price <= 0) {
        return "Paid services must have a price greater than zero.";
    }

    if (form.payment_type === "deposit") {
        if (
            !Number.isFinite(deposit) ||
            deposit <= 0 ||
            deposit >= price
        ) {
            return "The deposit must be greater than zero and less than the service price.";
        }
    }

    return "";
}

export function makeServicePayload(form) {
    const payload = { ...form };

    payload.name_en = form.name_en.trim();
    payload.business_id = Number(form.business_id);

    payload.category_id = form.category_id
        ? Number(form.category_id)
        : null;

    payload.is_bookable = form.is_bookable === "1";

    payload.minimum_notice_minutes =
        Number(form.minimum_notice_minutes);

    for (const key of [
        "name_ar", "description_en", "description_ar"
    ]) {
        payload[key] = form[key].trim() || null;
    }

    for (const key of ["duration_minutes", "capacity"]) {
        payload[key] = form[key] === ""
            ? null
            : Number(form[key]);
    }

    payload.deposit_amount =
        form.payment_type === "deposit"
            ? form.deposit_amount
            : null;

    return payload;
}

export function makeFilterParams(filters, page) {
    const params = { page };

    for (const [key, value] of Object.entries(filters)) {
        const cleaned = String(value).trim();

        if (cleaned !== "") {
            params[key] = cleaned;
        }
    }

    return params;
}

export function validateFilters(filters) {
    if (
        filters.min_price !== "" &&
        Number(filters.min_price) < 0
    ) {
        return "Minimum price cannot be negative.";
    }

    if (
        filters.max_price !== "" &&
        Number(filters.max_price) < 0
    ) {
        return "Maximum price cannot be negative.";
    }

    if (
        filters.min_price !== "" &&
        filters.max_price !== "" &&
        Number(filters.max_price) < Number(filters.min_price)
    ) {
        return "Maximum price must be greater than or equal to minimum price.";
    }

    return "";
}