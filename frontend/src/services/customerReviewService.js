import api from "./api";
import { isReview, reviewId, reviewPayload, reviewView, reviewPage, validateReviewPage } from "../utils/customerReviewRules.mjs";

export async function getCustomerReviews(view, page, signal, serviceId) {
    if (serviceId != null && !reviewId(serviceId)) throw new Error("Invalid experience");
    const response = await api.get("/api/customer/reviews", {
        params: { view: reviewView(view), page: reviewPage(page),
            ...(serviceId != null ? { service_id: Number(serviceId) } : {}) }, signal
    });
    const result = validateReviewPage(response.data, reviewView(view));
    if (serviceId != null && !result.items.every(item => String(reviewView(view) === "ready"
        ? item.availability_slot?.service_id : item.service_id) === String(serviceId))) {
        throw new Error("Review response contains a different experience");
    }
    return result;
}
export async function saveCustomerReview(mode, id, rating, comment) {
    const payload = reviewPayload(rating, comment);
    if (!reviewId(id) || !payload || !["create", "edit"].includes(mode)) throw new Error("Invalid review");
    await api.get("/sanctum/csrf-cookie");
    const response = mode === "create"
        ? await api.post(`/api/customer/bookings/${id}/review`, payload)
        : await api.put(`/api/customer/reviews/${id}`, payload);
    const saved = response.data?.data;
    if (response.data?.success !== true || !isReview(saved)
        || (mode === "create" ? Number(saved.booking_id) !== Number(id) : Number(saved.id) !== Number(id)))
        throw new Error("Unverified response");
    return saved;
}
