import api from "./api";

export async function createCheckoutBooking(payload) {
    await api.get("/sanctum/csrf-cookie");
    const response = await api.post("/api/customer/bookings", payload);
    return response.data.data;
}

export async function getCheckoutBooking(id, signal) {
    const response = await api.get(`/api/customer/bookings/${id}`, { signal });
    return response.data.data;
}

export async function paySandboxBooking(id) {
    await api.get("/sanctum/csrf-cookie");
    const response = await api.post(`/api/customer/bookings/${id}/pay`);
    return response.data.data;
}
