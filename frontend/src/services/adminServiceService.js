import api from "./api";

const endpoint = "/api/admin/services";

export async function getServices(params, signal) {
    const response = await api.get(endpoint, { params, signal });
    return response.data;
}

export async function getService(id) {
    const response = await api.get(`${endpoint}/${id}`);
    return response.data;
}

export async function createService(payload) {
    const response = await api.post(endpoint, payload);
    return response.data;
}

export async function updateService(id, payload) {
    const response = await api.put(`${endpoint}/${id}`, payload);
    return response.data;
}

export async function deleteService(id) {
    const response = await api.delete(`${endpoint}/${id}`);
    return response.data;
}