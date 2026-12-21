import api from "./api";

export async function getAdminAdvertisements(params, signal) {
    const response = await api.get(
        "/api/admin/advertisements",
        { params, signal }
    );

    return response.data;
}

export async function moderateAdvertisement(id, action, reason) {
    const payload = { action };

    if (action === "reject") {
        payload.reason = reason.trim();
    }

    const response = await api.patch(
        `/api/admin/advertisements/${id}`,
        payload
    );

    return response.data.data;
}