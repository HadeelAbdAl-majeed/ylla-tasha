import api from "./api";
import { paymentId, paymentPage, paymentStatus, validatePaymentPage } from "../utils/customerPaymentRules.mjs";

export async function getCustomerPayments(status, page, bookingId, signal) {
    const params = { scope: "booking", page: paymentPage(page) };
    if (paymentStatus(status) !== "all") params.status = status;
    if (paymentId(bookingId)) params.booking_id = paymentId(bookingId);
    const response = await api.get("/api/customer/payments", { params, signal });
    return validatePaymentPage(response.data, status, bookingId);
}
