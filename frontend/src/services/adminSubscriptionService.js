import api from "./api";

export async function getAdminSubscriptions(params, signal) {
    const response = await api.get(
        "/api/admin/subscriptions",
        { params, signal }
    );

    return response.data;
}

export async function getAdminSubscriptionPlans(signal) {
    const response = await api.get(
        "/api/admin/subscription-plans",
        { signal }
    );

    return response.data.data;
}

export async function updateAdminSubscriptionPlan(id, payload) {
    const response = await api.patch(
        `/api/admin/subscription-plans/${id}`,
        payload
    );

    return response.data.data;
}