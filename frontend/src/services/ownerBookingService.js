import api from "./api";

const endpoint = "/api/owner/bookings";

export async function getBookings(params, signal) {
    const response = await api.get(endpoint, {
        params,
        signal,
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

export async function cancelBooking(id, reason) {
    const response = await api.patch(
        `${endpoint}/${id}/cancel`,
        { reason: reason || null }
    );

    return response.data.data;
}

export async function checkInBooking(id) {
    const response = await api.patch(
        `${endpoint}/${id}/check-in`
    );

    return response.data.data;
}

export async function completeBooking(id) {
    const response = await api.patch(
        `${endpoint}/${id}/complete`
    );

    return response.data.data;
}