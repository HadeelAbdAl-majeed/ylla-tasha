import test from "node:test";
import assert from "node:assert/strict";

import {
    hasReply,
    canReply,
    validateReply,
    makeReplyPayload,
    reviewStatistics,
    filterReviews,
    formatReviewDate,
    paginateReviews,
} from "../src/utils/ownerReviewRules.js";

const records = [
    {
        id: 1,
        business_id: 10,
        rating: 5,
        status: "published",
        comment: "Excellent experience",
        owner_reply: "Thank you",
    },
    {
        id: 2,
        business_id: 20,
        rating: 3,
        status: "published",
        comment: "Good service",
        owner_reply: null,
    },
    {
        id: 3,
        business_id: 10,
        rating: 1,
        status: "published",
        comment: "Needs improvement",
        owner_reply: null,
    },
];

test("Published reviews can receive replies", () => {
    assert.equal(canReply(records[0]), true);
});

for (const status of ["hidden", "removed"]) {
    test(`${status} reviews cannot receive replies`, () => {
        assert.equal(canReply({ status }), false);
    });
}

test("Missing review cannot receive replies", () => {
    assert.equal(canReply(null), false);
});

test("Existing reply is recognized", () => {
    assert.equal(hasReply(records[0]), true);
});

test("Null reply is unanswered", () => {
    assert.equal(hasReply(records[1]), false);
});

test("Whitespace reply is unanswered", () => {
    assert.equal(hasReply({ owner_reply: "  " }), false);
});

test("Empty reply rejected", () => {
    assert.notEqual(validateReply(""), "");
});

test("Whitespace reply rejected", () => {
    assert.notEqual(validateReply("   "), "");
});

test("Non-string reply rejected", () => {
    assert.notEqual(validateReply(123), "");
});

test("Valid reply accepted", () => {
    assert.equal(validateReply("Thank you"), "");
});

test("Arabic reply accepted", () => {
    assert.equal(validateReply("شكرا على تقييمك"), "");
});

test("Maximum reply length accepted", () => {
    assert.equal(validateReply("a".repeat(3000)), "");
});

test("Excessive reply length rejected", () => {
    assert.notEqual(validateReply("a".repeat(3001)), "");
});

test("Reply payload is trimmed", () => {
    assert.deepEqual(makeReplyPayload(" Thank you "), {
        reply: "Thank you",
    });
});

test("Invalid payload throws", () => {
    assert.throws(() => makeReplyPayload(""));
});

test("Statistics are accurate", () => {
    assert.deepEqual(reviewStatistics(records), {
        total: 3,
        average: 3,
        replied: 1,
        unanswered: 2,
    });
});

test("Empty statistics are safe", () => {
    assert.deepEqual(reviewStatistics([]), {
        total: 0,
        average: 0,
        replied: 0,
        unanswered: 0,
    });
});

test("Invalid ratings excluded from average", () => {
    assert.equal(reviewStatistics([
        { rating: 5 },
        { rating: 10 },
        { rating: null },
    ]).average, 5);
});

test("Average is rounded", () => {
    assert.equal(reviewStatistics([
        { rating: 5 },
        { rating: 4 },
        { rating: 4 },
    ]).average, 4.33);
});

test("Filter by rating", () => {
    assert.equal(filterReviews(records, {
        rating: "5",
    }).length, 1);
});

test("Filter by business", () => {
    assert.equal(filterReviews(records, {
        business: "10",
    }).length, 2);
});

test("Filter replied reviews", () => {
    assert.equal(filterReviews(records, {
        reply: "replied",
    }).length, 1);
});

test("Filter unanswered reviews", () => {
    assert.equal(filterReviews(records, {
        reply: "unanswered",
    }).length, 2);
});

test("Search is case insensitive", () => {
    assert.equal(filterReviews(records, {
        search: "EXCELLENT",
    }).length, 1);
});

test("Search includes owner replies", () => {
    assert.equal(filterReviews(records, {
        search: "thank you",
    }).length, 1);
});

test("Combined filters work", () => {
    assert.equal(filterReviews(records, {
        business: "10",
        rating: "1",
        reply: "unanswered",
    }).length, 1);
});

test("No matching reviews returns empty array", () => {
    assert.deepEqual(filterReviews(records, {
        search: "unmatched",
    }), []);
});

test("Pagination returns correct records", () => {
    const result = paginateReviews(records, 2, 2);

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0].id, 3);
    assert.equal(result.total, 3);
});

test("Pagination clamps invalid page", () => {
    assert.equal(paginateReviews(records, 99, 2).current_page, 2);
});

test("Empty pagination is safe", () => {
    assert.equal(paginateReviews([], 1).total, 0);
    assert.equal(paginateReviews([], 1).last_page, 1);
});

test("Missing date handled", () => {
    assert.equal(formatReviewDate(null), "-");
});

test("Invalid date handled", () => {
    assert.equal(formatReviewDate("invalid"), "-");
});