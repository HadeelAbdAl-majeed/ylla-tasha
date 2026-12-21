import api from "./api";

import {
    makeOwnerServicePayload,
    serviceStatistics,
    filterServices,
    paginateServices,
} from "../utils/ownerServiceRules";

function endpoint(businessId) {
    return `/api/owner/businesses/${businessId}/services`;
}

async function getAllPages(url, signal) {
    const records = [];
    let page = 1;

    while (true) {
        const response = await api.get(url, {
            params: { page },
            signal,
        });

        const pagination = response.data.data;

        if (!Array.isArray(pagination?.data)) {
            throw new Error("Invalid pagination response.");
        }

        records.push(...pagination.data);

        if (page >= pagination.last_page) {
            break;
        }

        page += 1;
    }

    return records;
}

export async function getServices(params, signal) {
    const [businesses, options] = await Promise.all([
        getAllPages("/api/owner/businesses", signal),

        api.get("/api/owner/business-options", {
            signal,
        }),
    ]);

    const categories = (
        options.data.data?.categories ?? []
    ).map(category => ({
        ...category,
        is_active: true,
    }));

    const categoryMap = new Map(
        categories.map(category => [
            String(category.id),
            category,
        ])
    );

    const allServices = [];

    // Fetch in small groups to limit concurrent requests.
    for (let i = 0; i < businesses.length; i += 4) {
        const group = businesses.slice(i, i + 4);

        const collections = await Promise.all(
            group.map(async business => {
                const services = await getAllPages(
                    endpoint(business.id),
                    signal
                );

                return services.map(service => ({
                    ...service,
                    business,
                    category: categoryMap.get(
                        String(service.category_id)
                    ) ?? null,
                }));
            })
        );

        allServices.push(...collections.flat());
    }

    allServices.sort(
        (a, b) => Number(b.id) - Number(a.id)
    );

    const filtered = filterServices(
        allServices,
        params
    );

    return {
        data: paginateServices(
            filtered,
            params.page
        ),
        statistics: serviceStatistics(allServices),
        businesses,
        categories,
    };
}

export async function getService(businessId, serviceId) {
    const response = await api.get(
        `${endpoint(businessId)}/${serviceId}`
    );

    return {
        ...response.data,
        ownership_locked: true,
    };
}

export async function createService(form) {
    const response = await api.post(
        endpoint(form.business_id),
        makeOwnerServicePayload(form)
    );

    return response.data;
}

export async function updateService(
    businessId,
    serviceId,
    form
) {
    const response = await api.put(
        `${endpoint(businessId)}/${serviceId}`,
        makeOwnerServicePayload(form)
    );

    return response.data;
}

export async function deleteService(
    businessId,
    serviceId
) {
    const response = await api.delete(
        `${endpoint(businessId)}/${serviceId}`
    );

    return response.data;
}