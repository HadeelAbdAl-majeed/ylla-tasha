import api from "./api";

export async function getOwnerDashboard(signal) {
    const response = await api.get(
        "/api/owner/dashboard",
        { signal }
    );

    return response.data.data;
}