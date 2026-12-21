import api from "./api";

export async function getAdminWithdrawals(params, signal) {
    const response = await api.get(
        "/api/admin/finance/withdrawals",
        { params, signal }
    );

    return response.data;
}

export async function decideWithdrawal(id, action, reason) {
    const payload = { action };

    if (action === "reject") {
        payload.reason = reason.trim();
    }

    const response = await api.patch(
        `/api/admin/finance/withdrawals/${id}`,
        payload
    );

    return response.data.data;
}