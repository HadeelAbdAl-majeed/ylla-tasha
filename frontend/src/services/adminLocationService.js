import api from "./api";

const endpoint = "/api/admin/locations";

export async function getLocations(params, signal) {
    const response = await api.get(endpoint, {
        params,
        signal
    });

    return response.data;
}

export async function getLocation(id) {
    const response = await api.get(`${endpoint}/${id}`);

    return response.data.data;
}

export async function createLocation(payload) {
    const response = await api.post(endpoint, payload);

    return response.data;
}

export async function updateLocation(id, payload) {
    const response = await api.put(`${endpoint}/${id}`, payload);

    return response.data;
}

export async function deleteLocation(id) {
    const response = await api.delete(`${endpoint}/${id}`);

    return response.data;
}