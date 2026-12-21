import api from "./api";

export async function getEligibleSettlements(params, signal) {
    const response = await api.get(
        "/api/admin/finance/eligible-settlements",
        { params, signal }
    );

    return response.data;
}

export async function getSettlements(params, signal) {
    const response = await api.get(
        "/api/admin/finance/settlements",
        { params, signal }
    );

    return response.data;
}

export async function executeSettlement(bookingId) {
    const response = await api.post(
        `/api/admin/finance/bookings/${bookingId}/settle`
    );

    return response.data.data;
}