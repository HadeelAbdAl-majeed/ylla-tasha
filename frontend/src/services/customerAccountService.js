import api from "./api";

export async function getCustomerBookings({ filter = "all", page = 1, dashboard = false } = {}, signal) {
    const response = await api.get("/api/customer/bookings", {
        params: { filter, page, ...(dashboard ? { dashboard: 1 } : {}) }, signal
    });
    return response.data;
}

export async function getCustomerBooking(id, signal) {
    const response = await api.get(`/api/customer/bookings/${id}`, { signal });
    return response.data.data;
}

export async function cancelCustomerBooking(id, reason) {
    await api.get("/sanctum/csrf-cookie");
    const response = await api.patch(`/api/customer/bookings/${id}/cancel`, reason ? { reason } : {});
    return response.data.data;
}
