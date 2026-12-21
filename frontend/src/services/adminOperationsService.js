import api from "./api";

import {
    modules,
    actionRequest
} from "../utils/adminOperationsRules";

export async function getOperationsOverview(signal) {
    const response = await api.get(
        "/api/admin/operations/overview",
        { signal }
    );

    return response.data.data;
}

export async function getOperationsRecords(kind, params, signal) {
    const config = modules[kind];

    if (!config) throw new Error("Unknown operations module.");

    const response = await api.get(config.endpoint, {
        params,
        signal
    });

    const data = response.data.data;

    if (!Array.isArray(data?.data)) {
        throw new Error("Invalid records response.");
    }

    return data;
}

export async function executeOperationsAction(
    kind, record, status, resolution
) {
    const request = actionRequest(
        kind, record, status, resolution
    );

    const response = await api.patch(
        request.url,
        request.payload
    );

    return response.data.data;
}