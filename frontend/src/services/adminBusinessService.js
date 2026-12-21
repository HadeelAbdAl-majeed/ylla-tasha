import api from "./api";

const endpoint = "/api/admin/businesses";

export async function getBusinesses(params, signal) {
    const response = await api.get(endpoint, { params, signal });
    return response.data;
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
    const response = await api.put(`${endpoint}/${id}`, payload);
    return response.data;
}

export async function deleteBusiness(id) {
    const response = await api.delete(`${endpoint}/${id}`);
    return response.data;
}