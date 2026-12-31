import api from "./api";

import {
    mediaEndpoint,
    makeMediaPayload,
} from "../utils/ownerMediaRules";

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

export function getMediaBusinesses(signal) {
    return getAllPages("/api/owner/businesses", signal);
}

export function getMediaServices(businessId, signal) {
    return getAllPages(
        `/api/owner/businesses/${businessId}/services`,
        signal
    );
}

export function getMedia(businessId, serviceId, signal) {
    return getAllPages(
        mediaEndpoint(businessId, serviceId),
        signal
    );
}

export async function createMedia(businessId, serviceId, form) {
    const payload = new FormData();
    const metadata = makeMediaPayload(form);

    payload.append("file", form.file);
    payload.append("alt_text_en", metadata.alt_text_en ?? "");
    payload.append("alt_text_ar", metadata.alt_text_ar ?? "");
    payload.append("sort_order", String(metadata.sort_order));
    payload.append("is_primary", metadata.is_primary ? "1" : "0");

    const response = await api.post(
        mediaEndpoint(businessId, serviceId),
        payload
    );

    return response.data;
}

export async function updateMedia(businessId, serviceId, id, form) {
    const response = await api.put(
        `${mediaEndpoint(businessId, serviceId)}/${id}`,
        makeMediaPayload(form)
    );

    return response.data;
}

export async function deleteMedia(businessId, serviceId, id) {
    const response = await api.delete(
        `${mediaEndpoint(businessId, serviceId)}/${id}`
    );

    return response.data;
}

// Send only this field; the server atomically replaces the current primary image.
export async function setPrimaryMedia(businessId, serviceId, id) {
    if (!/^[1-9]\d*$/.test(String(id))) throw new Error("Invalid media ID.");
    const response = await api.put(
        `${mediaEndpoint(businessId, serviceId)}/${id}`,
        { is_primary: true }
    );
    return response.data;
}
