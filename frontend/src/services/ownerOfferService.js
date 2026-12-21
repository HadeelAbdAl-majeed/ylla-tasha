import api from "./api";
import { makeOfferPayload } from "../utils/ownerOfferRules";

async function getAllPages(url, signal) {
    const records = [];
    let page = 1;
    let lastPage;

    do {
        signal?.throwIfAborted();

        const response = await api.get(url, {
            params: { page },
            signal,
        });

        const pagination = response.data.data;

        records.push(...pagination.data);
        lastPage = pagination.last_page;
        page += 1;
    } while (page <= lastPage);

    return records;
}

function endpoint(businessId) {
    return `/api/owner/businesses/${businessId}/offers`;
}

export function getOfferBusinesses(signal) {
    return getAllPages("/api/owner/businesses", signal);
}

export async function getOfferCatalog(businessId, signal) {
    const [services, offers] = await Promise.all([
        getAllPages(
            `/api/owner/businesses/${businessId}/services`,
            signal
        ),
        getAllPages(endpoint(businessId), signal),
    ]);

    return { services, offers };
}

export async function createOffer(businessId, form) {
    const response = await api.post(
        endpoint(businessId),
        makeOfferPayload(form)
    );

    return response.data;
}

export async function updateOffer(businessId, id, form) {
    const response = await api.put(
        `${endpoint(businessId)}/${id}`,
        makeOfferPayload(form)
    );

    return response.data;
}

export async function deleteOffer(businessId, id) {
    const response = await api.delete(
        `${endpoint(businessId)}/${id}`
    );

    return response.data;
}