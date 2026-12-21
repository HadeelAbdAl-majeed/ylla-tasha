import api from "./api";

const endpoint = "/api/admin/bookings";

export async function getBookings(params, signal) {
    const response = await api.get(endpoint, {
        params,
        signal
    });

    return response.data;
}

export async function getBooking(id, signal) {
    const response = await api.get(
        `${endpoint}/${id}`,
        { signal }
    );

    return response.data.data;
}