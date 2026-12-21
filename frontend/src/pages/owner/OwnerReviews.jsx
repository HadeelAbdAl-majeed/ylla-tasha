import { useEffect, useRef, useState } from "react";

import {
    Star,
    MessageSquare,
    MessageCircle,
    CircleCheck,
    Eye,
    Reply,
    RotateCcw,
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import {
    getReviews,
    replyToReview,
} from "../../services/ownerReviewService";

import {
    ratings,
    hasReply,
    canReply,
    validateReply,
    reviewStatistics,
    filterReviews,
    formatReviewDate,
    paginateReviews,
} from "../../utils/ownerReviewRules";

import { getApiError } from "../../utils/management";

const emptyFilters = {
    search: "",
    rating: "",
    reply: "",
    business: "",
};

function RatingStars({ rating }) {
    return (
        <span
            className="d-inline-flex align-items-center gap-1"
            aria-label={`${rating} out of 5 stars`}
        >
            {ratings.map(value => (
                <Star
                    key={value}
                    size={15}
                    aria-hidden="true"
                    color="#D9A441"
                    fill={value <= Number(rating)
                        ? "#D9A441"
                        : "none"}
                />
            ))}

            <strong className="ms-1">{rating}/5</strong>
        </span>
    );
}

function ReplyBadge({ review }) {
    return (
        <span className={`badge ${
            hasReply(review)
                ? "text-bg-success"
                : "text-bg-warning"
        }`}>
            {hasReply(review) ? "Replied" : "Unanswered"}
        </span>
    );
}

function ReviewModal({ review, editing, onClose, onSaved }) {
    const [reply, setReply] = useState(review.owner_reply ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);

    async function submit(event) {
        event.preventDefault();

        if (lock.current || !canReply(review)) return;

        const validation = validateReply(reply);

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            await replyToReview(review.id, reply);

            onSaved(
                hasReply(review)
                    ? "Reply updated successfully."
                    : "Reply published successfully."
            );
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    const details = [
        ["Review ID", review.id],
        ["Customer ID", review.user_id],
        ["Booking ID", review.booking_id],
        ["Business", review.business?.name_en
            ?? `#${review.business_id}`],
        ["Service ID", review.service_id ?? "-"],
        ["Created At", formatReviewDate(review.created_at)],
        ["Replied At", formatReviewDate(review.replied_at)],
    ];

    return (
        <ManagementModal
            title={editing ? "Reply to Review" : "Review Details"}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <div className="mb-4">
                            <RatingStars rating={review.rating} />

                            <div className="mt-2">
                                <ReplyBadge review={review} />
                            </div>
                        </div>

                        {details.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{label}</strong>
                                <span>{value ?? "-"}</span>
                            </div>
                        ))}

                        <hr />

                        <h6 className="fw-bold">Customer Review</h6>

                        <p
                            dir="auto"
                            style={{
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                            }}
                        >
                            {review.comment || "No written comment."}
                        </p>

                        <hr />

                        {editing ? (
                            <>
                                <label
                                    htmlFor="owner-review-reply"
                                    className="form-label fw-bold"
                                >
                                    Your Reply
                                </label>

                                <textarea
                                    id="owner-review-reply"
                                    className="form-control"
                                    rows={6}
                                    maxLength={3000}
                                    required
                                    dir="auto"
                                    disabled={busy}
                                    value={reply}
                                    onChange={event => {
                                        setReply(event.target.value);
                                        setError("");
                                    }}
                                    placeholder="Write a professional reply..."
                                />

                                <div className="small text-muted mt-2">
                                    {reply.length}/3000 characters
                                </div>
                            </>
                        ) : (
                            <>
                                <h6 className="fw-bold">Owner Reply</h6>

                                <p
                                    dir="auto"
                                    style={{
                                        whiteSpace: "pre-wrap",
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {review.owner_reply || "No reply yet."}
                                </p>
                            </>
                        )}

                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >
                            {editing ? "Cancel" : "Close"}
                        </button>

                        {editing && (
                            <button
                                type="submit"
                                className="management-primary-btn"
                                disabled={busy || !canReply(review)}
                            >
                                {busy ? "Saving..." : "Publish Reply"}
                            </button>
                        )}
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

export default function OwnerReviews() {
    const [records, setRecords] = useState([]);
    const [businesses, setBusinesses] = useState([]);
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [modal, setModal] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        getReviews(controller.signal)
            .then(result => {
                if (controller.signal.aborted) return;

                setRecords(result.reviews);
                setBusinesses(result.businesses);
                setLoading(false);
                setError("");
            })
            .catch(requestError => {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            });

        return () => controller.abort();
    }, [version]);

    const statistics = reviewStatistics(records);
    const filtered = filterReviews(records, filters);
    const pagination = paginateReviews(filtered, page);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value,
        }));

        setPage(1);
    }

    function resetFilters() {
        setFilters(emptyFilters);
        setPage(1);
    }

    function saved(message) {
        setModal(null);
        setNotice(message);
        refresh();
    }

    const cards = [
        [
            "Total Reviews", "total",
            MessageSquare, "green", "Published customer reviews",
        ],
        [
            "Average Rating", "average",
            Star, "gold", "Average rating out of 5",
        ],
        [
            "Replied Reviews", "replied",
            CircleCheck, "green", "Reviews with an owner reply",
        ],
        [
            "Unanswered Reviews", "unanswered",
            MessageCircle, "gold", "Reviews awaiting a reply",
        ],
    ];

    return (
        <div className="management-page">
            <header className="management-header">
                <div>
                    <h1>Reviews Management</h1>

                    <p>
                        Monitor customer feedback and respond to reviews.
                    </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={loading}
                    onClick={refresh}
                >
                    <RotateCcw size={18} />
                    Refresh Reviews
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            {notice && (
                <div className="alert alert-success" role="status">
                    {notice}
                </div>
            )}

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={refresh}
                    >
                        Retry
                    </button>
                </div>
            )}

            <section className="management-card">
                <div className="management-filters">

                    <input
                        type="search"
                        className="form-control"
                        placeholder="Search reviews..."
                        aria-label="Search reviews"
                        maxLength={200}
                        value={filters.search}
                        onChange={event =>
                            changeFilter("search", event.target.value)
                        }
                    />

                    <select
                        className="form-select"
                        aria-label="Filter by business"
                        value={filters.business}
                        onChange={event =>
                            changeFilter("business", event.target.value)
                        }
                    >
                        <option value="">All Businesses</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Filter by rating"
                        value={filters.rating}
                        onChange={event =>
                            changeFilter("rating", event.target.value)
                        }
                    >
                        <option value="">All Ratings</option>

                        {[...ratings].reverse().map(rating => (
                            <option key={rating} value={rating}>
                                {rating} {rating === 1 ? "Star" : "Stars"}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Filter by reply status"
                        value={filters.reply}
                        onChange={event =>
                            changeFilter("reply", event.target.value)
                        }
                    >
                        <option value="">All Replies</option>
                        <option value="replied">Replied</option>
                        <option value="unanswered">Unanswered</option>
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={resetFilters}
                    >
                        Reset
                    </button>
                </div>

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID",
                                    "Customer",
                                    "Business",
                                    "Service",
                                    "Rating",
                                    "Comment",
                                    "Reply Status",
                                    "Date",
                                    "Actions",
                                ].map(label => (
                                    <th scope="col" key={label}>
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !pagination.data.length ? (
                                <tr>
                                    <td
                                        colSpan={9}
                                        className="text-center py-4 text-muted"
                                    >
                                        {loading
                                            ? "Loading reviews..."
                                            : error
                                                ? "Unable to load reviews."
                                                : "No reviews found."}
                                    </td>
                                </tr>
                            ) : pagination.data.map(review => (
                                <tr key={review.id}>
                                    <td>{review.id}</td>

                                    <td>#{review.user_id}</td>

                                    <td>
                                        {review.business?.name_en
                                            ?? `#${review.business_id}`}
                                    </td>

                                    <td>
                                        {review.service_id
                                            ? `#${review.service_id}`
                                            : "-"}
                                    </td>

                                    <td>
                                        <RatingStars rating={review.rating} />
                                    </td>

                                    <td>
                                        <div
                                            className="text-truncate"
                                            style={{ maxWidth: 220 }}
                                            dir="auto"
                                            title={review.comment ?? ""}
                                        >
                                            {review.comment || "-"}
                                        </div>
                                    </td>

                                    <td>
                                        <ReplyBadge review={review} />
                                    </td>

                                    <td>
                                        {formatReviewDate(review.created_at)}
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title="View review"
                                                aria-label="View review"
                                                onClick={() =>
                                                    setModal({
                                                        review,
                                                        editing: false,
                                                    })
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={hasReply(review)
                                                    ? "Edit reply"
                                                    : "Reply"}
                                                aria-label={hasReply(review)
                                                    ? "Edit reply"
                                                    : "Reply"}
                                                disabled={!canReply(review)}
                                                onClick={() =>
                                                    setModal({
                                                        review,
                                                        editing: true,
                                                    })
                                                }
                                            >
                                                <Reply size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {!loading && !error && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        onChange={setPage}
                        entity="reviews"
                    />
                )}
            </section>

            {modal && (
                <ReviewModal
                    key={`${modal.review.id}-${modal.editing}`}
                    review={modal.review}
                    editing={modal.editing}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}