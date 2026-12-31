export const reviewViews = ["ready", "submitted"];
export function reviewView(value) { return reviewViews.includes(value) ? value : "ready"; }
export function reviewPage(value) {
    const n = Number(value);
    return /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(n) && n >= 1 && n <= 10000 ? n : 1;
}
export function reviewPath(view, page = 1) {
    const params = new URLSearchParams();
    if (reviewView(view) === "submitted") params.set("view", "submitted");
    if (reviewPage(page) !== 1) params.set("page", String(reviewPage(page)));
    return "/account/reviews" + (params.size ? "?" + params : "");
}
export function reviewId(value) { return /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) > 0; }
export const reviewStatuses = ["published", "hidden", "removed"];
export function isReview(value) {
    return value && reviewId(value.id) && Number.isInteger(value.rating) && value.rating >= 1 && value.rating <= 5
        && reviewStatuses.includes(value.status) && (value.booking_id == null || reviewId(value.booking_id))
        && (value.comment == null || typeof value.comment === "string")
        && (value.owner_reply == null || typeof value.owner_reply === "string");
}
export function canWriteReview(item) {
    return Boolean(item && reviewId(item.id) && item.status === "completed" && item.can_review === true);
}
export function canEditReview(item) { return Boolean(isReview(item) && item.status === "published"); }
export function reviewPayload(rating, comment) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || typeof comment !== "string" || Array.from(comment).length > 3000) return null;
    return { rating, comment: comment.trim() || null };
}
export function validateReviewPage(payload, view) {
    const data = payload?.data, summary = payload?.summary;
    const count = n => Number.isSafeInteger(n) && n >= 0;
    if (payload?.success !== true || !Array.isArray(data?.data)
        || !data.data.every(item => view === "ready"
            ? item && reviewId(item.id) && item.status === "completed" && typeof item.booking_number === "string"
            : isReview(item))
        || !count(data.total) || !count(data.current_page) || data.current_page < 1
        || !count(data.last_page) || data.last_page < 1
        || !reviewViews.every(key => count(summary?.[key])) || data.total !== summary[reviewView(view)])
        throw new Error("Invalid review response");
    return { items: data.data, total: data.total, page: data.current_page, lastPage: data.last_page, summary };
}
