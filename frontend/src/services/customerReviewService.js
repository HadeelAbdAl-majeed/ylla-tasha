import api from "./api";
import { isReview, reviewId, reviewPayload, reviewView, reviewPage, validateReviewPage } from "../utils/customerReviewRules.mjs";

export async function getCustomerReviews(view, page, signal) {
    const response = await api.get("/api/customer/reviews", {
        params: { view: reviewView(view), page: reviewPage(page) }, signal
    });
    return validateReviewPage(response.data, reviewView(view));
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
