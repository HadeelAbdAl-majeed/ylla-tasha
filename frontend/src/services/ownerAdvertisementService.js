import api from "./api";

import {
    makeAdvertisementPayload,
} from "../utils/ownerAdvertisementRules";

function endpoint(businessId) {
    return `/api/owner/businesses/${businessId}/advertisements`;
}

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

export async function getAdvertisementBusinesses(signal) {
    const records = await getAllPages(
        "/api/owner/businesses",
        signal
    );

    return records.filter(
        business => business.type === "commercial"
    );
}

export async function getAdvertisementCatalog(businessId, signal) {
    const [advertisements, offers] = await Promise.all([
        getAllPages(endpoint(businessId), signal),
        getAllPages(
            `/api/owner/businesses/${businessId}/offers`,
            signal
        ),
    ]);

    return { advertisements, offers };
}

export async function createAdvertisement(businessId, form) {
    const response = await api.post(
        endpoint(businessId),
        makeAdvertisementPayload(form)
    );

    return response.data.data;
}

export async function payAdvertisement(businessId, advertisementId) {
    const response = await api.post(
        `${endpoint(businessId)}/${advertisementId}/pay`
    );

    return response.data.data;
}