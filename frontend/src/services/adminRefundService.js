import api from "./api";

export async function getRefunds(params, signal) {
    const response = await api.get(
        "/api/admin/finance/refunds",
        { params, signal }
    );

    return response.data;
}

export async function getRefundablePayments(params, signal) {
    const response = await api.get(
        "/api/admin/finance/refundable-payments",
        { params, signal }
    );

    return response.data;
}

export async function executeRefund(bookingId, payload) {
    const response = await api.post(
        `/api/admin/finance/bookings/${bookingId}/refund`,
        payload
    );

    return response.data.data;
}