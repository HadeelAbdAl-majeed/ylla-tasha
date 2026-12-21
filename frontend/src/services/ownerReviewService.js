import api from "./api";
import { makeReplyPayload } from "../utils/ownerReviewRules";

async function getAllPages(url, signal) {
    const records = [];
    let page = 1;

    while (true) {
        signal?.throwIfAborted();

        const response = await api.get(url, {
            params: { page },
            signal,
        });

        const pagination = response.data.data;

        records.push(...pagination.data);

        if (page >= pagination.last_page) {
            return records;
        }

        page += 1;
    }
}

export async function getReviews(signal) {
    const [reviews, businesses] = await Promise.all([
        getAllPages("/api/owner/reviews", signal),
        getAllPages("/api/owner/businesses", signal),
    ]);

    const businessMap = new Map(
        businesses.map(item => [String(item.id), item])
    );

    return {
        businesses,
        reviews: reviews.map(item => ({
            ...item,
            business: businessMap.get(String(item.business_id)) ?? null,
        })),
    };
}

export async function replyToReview(id, reply) {
    const response = await api.put(
        `/api/owner/reviews/${id}/reply`,
        makeReplyPayload(reply)
    );

    return response.data.data;
}