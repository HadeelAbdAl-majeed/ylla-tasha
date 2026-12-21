import {
    makeServiceForm as makeAdminServiceForm,
    makeServicePayload as makeAdminServicePayload,
    validatePayment,
} from "./serviceRules.js";

export function canManageCatalog(business) {
    return Boolean(business)
        && !["suspended", "archived"].includes(business.status)
        && business.verification_status !== "suspended";
}

export function canActivateService(business) {
    return canManageCatalog(business)
        && business.status === "active"
        && business.verification_status === "approved";
}

export function makeServiceForm(service) {
    const form = makeAdminServiceForm(service);

    if (!service) {
        form.status = "inactive";
    }

    return form;
}

export function makeOwnerServicePayload(form) {
    const payload = makeAdminServicePayload(form);

    delete payload.business_id;
    delete payload.owner_id;
    delete payload.service_id;

    return payload;
}

export function validateOwnerService(form, business) {
    if (!form.name_en.trim()) {
        return "English name is required.";
    }

    if (!canManageCatalog(business)) {
        return "This business cannot manage services.";
    }

    if (
        form.status === "active"
        && !canActivateService(business)
    ) {
        return "Activate the verified business first.";
    }

    return validatePayment(form);
}

export function serviceStatistics(services) {
    return {
        total: services.length,

        active: services.filter(
            service => service.status === "active"
        ).length,

        inactive: services.filter(
            service => service.status === "inactive"
        ).length,

        bookable: services.filter(
            service => Boolean(service.is_bookable)
        ).length,
    };
}

export function filterServices(services, filters = {}) {
    const search = String(
        filters.search ?? ""
    ).trim().toLowerCase();

    return services.filter(service => {
        if (search) {
            const text = [
                service.name_en,
                service.name_ar,
                service.business?.name_en,
            ].filter(Boolean).join(" ").toLowerCase();

            if (!text.includes(search)) return false;
        }

        for (const key of [
            "business_id",
            "category_id",
            "type",
            "status",
            "payment_type",
        ]) {
            if (
                filters[key] != null
                && filters[key] !== ""
                && String(service[key]) !== String(filters[key])
            ) {
                return false;
            }
        }

        if (
            filters.is_bookable != null
            && filters.is_bookable !== ""
            && String(Number(Boolean(service.is_bookable)))
                !== String(filters.is_bookable)
        ) {
            return false;
        }

        const price = Number(service.price);

        if (
            filters.min_price != null
            && filters.min_price !== ""
            && price < Number(filters.min_price)
        ) {
            return false;
        }

        if (
            filters.max_price != null
            && filters.max_price !== ""
            && price > Number(filters.max_price)
        ) {
            return false;
        }

        return true;
    });
}

export function paginateServices(services, page = 1, perPage = 10) {
    const total = services.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));

    const currentPage = Math.min(
        lastPage,
        Math.max(1, Number(page) || 1)
    );

    const offset = (currentPage - 1) * perPage;
    const data = services.slice(offset, offset + perPage);

    return {
        data,
        total,
        current_page: currentPage,
        last_page: lastPage,
        per_page: perPage,
        from: total ? offset + 1 : null,
        to: total ? offset + data.length : null,
    };
}