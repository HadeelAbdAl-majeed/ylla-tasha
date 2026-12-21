import api from "./api";

async function allPages(url, signal) {
    const records = [];

    for (let page = 1; ; page += 1) {
        const response = await api.get(url, {
            params: { page },
            signal,
        });

        const pagination = response.data.data;

        if (!Array.isArray(pagination?.data)) {
            throw new Error("Invalid API response.");
        }

        records.push(...pagination.data);

        if (page >= pagination.last_page) {
            return records;
        }
    }
}

function endpoint(businessId, serviceId) {
    return `/api/owner/businesses/${businessId}/services/${serviceId}/slots`;
}

export function getBusinesses(signal) {
    return allPages("/api/owner/businesses", signal);
}

export function getServices(businessId, signal) {
    return allPages(
        `/api/owner/businesses/${businessId}/services`,
        signal
    );
}

export function getSlots(businessId, serviceId, signal) {
    return allPages(
        endpoint(businessId, serviceId),
        signal
    );
}

export async function createSlot(businessId, serviceId, payload) {
    const response = await api.post(
        endpoint(businessId, serviceId),
        payload
    );

    return response.data;
}

export async function updateSlot(
    businessId, serviceId, slotId, payload
) {
    const response = await api.put(
        `${endpoint(businessId, serviceId)}/${slotId}`,
        payload
    );

    return response.data;
}

export async function deleteSlot(businessId, serviceId, slotId) {
    const response = await api.delete(
        `${endpoint(businessId, serviceId)}/${slotId}`
    );

    return response.data;
}