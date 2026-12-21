import api from "./api";

import {
    normalizeStatistics,
} from "../utils/ownerBusinessRules";

const endpoint = "/api/owner/businesses";

export async function getBusinesses(params, signal) {
    const filters = {
        search: params.search,
        status: params.status,
        verification_status: params.verification_status,
        page: params.page,
    };

    const [list, dashboard, options] = await Promise.all([
        api.get(endpoint, {
            params: filters,
            signal,
        }),

        api.get("/api/owner/dashboard", { signal }),

        api.get("/api/owner/business-options", { signal }),
    ]);

    const choices = options.data.data ?? options.data;

    return {
        ...list.data,
        statistics: normalizeStatistics(dashboard.data.data),
        categories: choices.categories ?? [],
        locations: choices.locations ?? [],
    };
}

export async function getBusiness(id) {
    const response = await api.get(`${endpoint}/${id}`);
    return response.data.data;
}

export async function createBusiness(payload) {
    const response = await api.post(endpoint, payload);
    return response.data;
}

export async function updateBusiness(id, payload) {
    const response = await api.patch(
        `${endpoint}/${id}`,
        payload
    );

    return response.data;
}

export async function deleteBusiness(id) {
    const response = await api.delete(`${endpoint}/${id}`);
    return response.data;
}

export async function updateBusinessStatus(id, status) {
    const response = await api.patch(
        `${endpoint}/${id}/status`,
        { status }
    );

    return response.data;
}

export async function getVerifications(id, page = 1, signal) {
    const response = await api.get(
        `${endpoint}/${id}/verifications`,
        {
            params: { page },
            signal,
        }
    );

    return response.data;
}

export async function submitVerification(id, payload) {
    const response = await api.post(
        `${endpoint}/${id}/verifications`,
        payload
    );

    return response.data;
}