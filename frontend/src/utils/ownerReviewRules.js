export const ratings = [1, 2, 3, 4, 5];

export function hasReply(review) {
    return typeof review?.owner_reply === "string"
        && review.owner_reply.trim().length > 0;
}

export function canReply(review) {
    return review?.status === "published";
}

export function validateReply(reply) {
    if (typeof reply !== "string" || !reply.trim()) {
        return "Reply is required.";
    }

    if (Array.from(reply.trim()).length > 3000) {
        return "Reply must not exceed 3000 characters.";
    }

    return "";
}

export function makeReplyPayload(reply) {
    const error = validateReply(reply);

    if (error) {
        throw new Error(error);
    }

    return { reply: reply.trim() };
}

export function reviewStatistics(records) {
    const validRatings = records
        .map(item => Number(item.rating))
        .filter(rating => ratings.includes(rating));

    const average = validRatings.length
        ? validRatings.reduce((sum, rating) => sum + rating, 0)
            / validRatings.length
        : 0;

    const replied = records.filter(hasReply).length;

    return {
        total: records.length,
        average: Number(average.toFixed(2)),
        replied,
        unanswered: records.length - replied,
    };
}

export function filterReviews(
    records,
    { search = "", rating = "", reply = "", business = "" } = {}
) {
    const query = search.trim().toLowerCase();

    return records.filter(item => {
        if (rating && Number(item.rating) !== Number(rating)) {
            return false;
        }

        if (business && String(item.business_id) !== String(business)) {
            return false;
        }

        if (reply === "replied" && !hasReply(item)) {
            return false;
        }

        if (reply === "unanswered" && hasReply(item)) {
            return false;
        }

        return !query || [
            item.id,
            item.user_id,
            item.booking_id,
            item.business_id,
            item.service_id,
            item.business?.name_en,
            item.business?.name_ar,
            item.comment,
            item.owner_reply,
        ].some(value =>
            String(value ?? "").toLowerCase().includes(query)
        );
    });
}

export function formatReviewDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return "-";

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Amman",
    }).format(date);
}

export function paginateReviews(records, page, perPage = 10) {
    const total = records.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const currentPage = Math.max(1, Math.min(page, lastPage));
    const offset = (currentPage - 1) * perPage;

    return {
        data: records.slice(offset, offset + perPage),
        current_page: currentPage,
        last_page: lastPage,
        total,
        from: total ? offset + 1 : null,
        to: total ? Math.min(offset + perPage, total) : null,
    };
}