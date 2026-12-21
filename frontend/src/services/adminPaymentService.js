import api from "./api";

export async function getAdminPayments(params, signal) {
    const response = await api.get(
        "/api/admin/finance/payments",
        { params, signal }
    );

    return response.data;
}