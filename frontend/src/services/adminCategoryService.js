import api from "./api";

const endpoint = "/api/admin/categories";

export async function getCategories(params, signal) {
    const response = await api.get(endpoint, {
        params,
        signal
    });

    return response.data;
}

export async function getCategory(id) {
    const response = await api.get(`${endpoint}/${id}`);

    return response.data.data;
}

export async function createCategory(payload) {
    const response = await api.post(endpoint, payload);

    return response.data;
}

export async function updateCategory(id, payload) {
    const response = await api.put(`${endpoint}/${id}`, payload);

    return response.data;
}

export async function deleteCategory(id) {
    const response = await api.delete(`${endpoint}/${id}`);

    return response.data;
}