import api from "./api";

export async function getAdminFinanceDashboard(signal) {
    const response = await api.get(
        "/api/admin/finance/dashboard",
        { signal }
    );

    return response.data.data;
}