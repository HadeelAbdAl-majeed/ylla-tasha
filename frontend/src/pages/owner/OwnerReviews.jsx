import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { reviewText, reviewName } from "../../utils/ownerReviewPresentation";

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
    reviewScope,
    ratingBreakdown,
    orderReviews,
    replyLength,
    reviewExcerpt,
} from "../../utils/ownerReviewRules";

import { getApiError } from "../../utils/management";

const emptyFilters = {
    search: "",
    rating: "",
    reply: "",
    business: "",
    order: "newest",
};

function RatingStars({ rating, ar }) {
    if (!ratings.includes(Number(rating))) return <span className="text-muted">—</span>;
    return (
        <span
            className="d-inline-flex align-items-center gap-1"
            aria-label={ar ? `${rating} من 5 نجوم` : `${rating} out of 5 stars`}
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

function ReplyBadge({ review, ar }) {
    return (
        <span className={`management-badge ${hasReply(review) ? "success" : "warning"}`}>
            {reviewText(ar, hasReply(review) ? "Replied" : "Unanswered")}
        </span>
    );
}

function ReviewModal({ review, editing, ar, t, onClose, onSaved, onEdit }) {
    const [reply, setReply] = useState(review.owner_reply ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);
    const length = replyLength(reply);
    const validation = validateReply(reply);

    async function submit(event) {
        event.preventDefault();

        if (!editing || lock.current || !canReply(review)) return;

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
        ["Business", reviewName(review.business, ar) || `#${review.business_id}`],
        ["Service ID", review.service_id ?? "-"],
        ["Created At", formatReviewDate(review.created_at, ar)],
        ["Replied At", formatReviewDate(review.replied_at, ar)],
    ];

    return (
        <ManagementModal
            title={t(editing ? (hasReply(review) ? "Edit reply" : "Reply to Review") : "Review Details")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit} dir={ar ? "rtl" : "ltr"}>
                    <div className="modal-body">

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {t(error)}
                            </div>
                        )}

                        <div className="mb-4">
                            <RatingStars rating={review.rating} ar={ar} />

                            <div className="mt-2">
                                <ReplyBadge review={review} ar={ar} />
                            </div>
                        </div>

                        {details.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{t(label)}</strong>
                                <span>{value ?? "-"}</span>
                            </div>
                        ))}

                        <hr />

                        <h6 className="fw-bold">{t("Customer Review")}</h6>

                        <p
                            dir="auto"
                            style={{
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                            }}
                        >
                            {review.comment || t("No written comment.")}
                        </p>

                        <hr />

                        {editing ? (
                            <>
                                <label
                                    htmlFor="owner-review-reply"
                                    className="form-label fw-bold"
                                >
                                    {t("Your Reply")}
                                </label>

                                <textarea
                                    id="owner-review-reply"
                                    className="form-control"
                                    rows={6}
                                    maxLength={6000}
                                    aria-describedby="owner-reply-guidance"
                                    aria-invalid={length > 3000}
                                    required
                                    dir="auto"
                                    disabled={busy}
                                    value={reply}
                                    onChange={event => {
                                        setReply(event.target.value);
                                        setError("");
                                    }}
                                    placeholder={t("Write a professional reply...")}
                                />

                                <div className="small text-muted mt-2">
                                    {length}/3000 {t("characters")}
                                </div>
                                {length > 3000 && <div className="text-danger small" role="alert">{t(validation)}</div>}
                                <p id="owner-reply-guidance" className="small text-muted mt-2 mb-0">{t("Replies are public. Do not include private booking details or customer contact information.")}</p>
                            </>
                        ) : (
                            <>
                                <h6 className="fw-bold">{t("Owner Reply")}</h6>

                                <p
                                    dir="auto"
                                    style={{
                                        whiteSpace: "pre-wrap",
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {review.owner_reply || t("No reply yet.")}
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
                            {t(editing ? "Cancel" : "Close")}
                        </button>

                        {!editing && canReply(review) && (
                            <button type="button" className="management-primary-btn" onClick={onEdit}>
                                <Reply size={16} />{t(hasReply(review) ? "Edit reply" : "Reply")}
                            </button>
                        )}
                        {editing && (
                            <button
                                type="submit"
                                className="management-primary-btn"
                                disabled={busy || !canReply(review) || Boolean(validation)}
                            >
                                {t(busy ? "Saving..." : hasReply(review) ? "Save Reply" : "Publish Reply")}
                            </button>
                        )}
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

export default function OwnerReviews() {
    const { ar } = useOwnerLanguage();
    const t = value => reviewText(ar, value);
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

    const scope = loading || error ? [] : reviewScope(records, filters.business);
    const statistics = reviewStatistics(scope);
    const distribution = ratingBreakdown(scope);
    const selectedBusiness = businesses.find(item => String(item.id) === filters.business);
    const filtered = orderReviews(filterReviews(scope, filters), filters.order);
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
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>
            <header className="management-header">
                <div>
                    <h1>{t("Reviews Management")}</h1>

                    <p>
                        {t("Monitor customer feedback and respond to reviews.")}
                    </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={loading || Boolean(modal)}
                    onClick={refresh}
                >
                    <RotateCcw size={18} />
                    {t("Refresh Reviews")}
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={loading || error || (key === "average" && distribution.total === 0) ? null : statistics[key]}
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            <section className="management-card p-3 mb-3" aria-busy={loading}>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <h6 className="fw-bold mb-0">{t("Rating breakdown")}</h6>
                    <span className="small text-muted">{selectedBusiness ? reviewName(selectedBusiness, ar) || `#${selectedBusiness.id}` : t("All Businesses")}</span>
                </div>
                <div className="row g-3 align-items-center">
                    <div className="col-md-4">
                        <div className="fs-3 fw-bold">{loading || error || !distribution.total ? "—" : statistics.average.toFixed(2)} / 5</div>
                        <div className="small text-muted">{t("Published ratings")}: {loading || error ? "—" : distribution.total}</div>
                        <div className="mt-3 fw-semibold">{t("Reply rate")}: {distribution.replyRate == null ? "—" : distribution.replyRate + "%"}</div>
                    </div>
                    <div className="col-md-8">
                        {distribution.rows.map(item => (
                            <div key={item.rating} className="d-flex align-items-center gap-2 mb-2">
                                <span className="d-inline-flex align-items-center gap-1" style={{minWidth:44}}>{item.rating}<Star size={14} fill="#D9A441" color="#D9A441" aria-hidden="true"/></span>
                                <progress className="flex-grow-1" style={{height:10, accentColor:"#D9A441", minWidth:0}} value={item.percent} max={100} aria-label={`${item.rating} ${t("Stars")}: ${item.count}`}/>
                                <span className="small text-muted" style={{minWidth:32,textAlign:"end"}}>{loading || error ? "—" : item.count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {notice && (
                <div className="alert alert-success" role="status">
                    {t(notice)}
                </div>
            )}

            {error && (
                <div className="alert alert-danger" role="alert">
                    {t(error)}

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        disabled={Boolean(modal)}
                        onClick={refresh}
                    >
                        {t("Retry")}
                    </button>
                </div>
            )}

            <section className="management-card">
                <div className="management-filters">

                    <input
                        type="search"
                        className="form-control"
                        placeholder={t("Search reviews...")}
                        aria-label={t("Search reviews")}
                        maxLength={200}
                        value={filters.search}
                        onChange={event =>
                            changeFilter("search", event.target.value)
                        }
                    />

                    <select
                        className="form-select"
                        aria-label={t("Filter by business")}
                        value={filters.business}
                        onChange={event =>
                            changeFilter("business", event.target.value)
                        }
                    >
                        <option value="">{t("All Businesses")}</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {reviewName(item, ar) || `#${item.id}`}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Filter by rating")}
                        value={filters.rating}
                        onChange={event =>
                            changeFilter("rating", event.target.value)
                        }
                    >
                        <option value="">{t("All Ratings")}</option>

                        {[...ratings].reverse().map(rating => (
                            <option key={rating} value={rating}>
                                {rating} {t(rating === 1 ? "Star" : "Stars")}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Filter by reply status")}
                        value={filters.reply}
                        onChange={event =>
                            changeFilter("reply", event.target.value)
                        }
                    >
                        <option value="">{t("All Replies")}</option>
                        <option value="replied">{t("Replied")}</option>
                        <option value="unanswered">{t("Unanswered")}</option>
                    </select>

                    <select className="form-select" aria-label={t("Sort reviews")} value={filters.order} onChange={event => changeFilter("order", event.target.value)}>
                        <option value="newest">{t("Newest first")}</option>
                        <option value="unanswered_first">{t("Unanswered first")}</option>
                        <option value="lowest">{t("Lowest rating first")}</option>
                    </select>
                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={resetFilters}
                    >
                        {t("Reset")}
                    </button>
                </div>

                <div className="p-3" aria-busy={loading}>
                    {loading || error || !pagination.data.length ? (
                        <div className="text-center text-muted py-4" role="status">{t(loading ? "Loading reviews..." : error ? "Unable to load reviews." : "No reviews found.")}</div>
                    ) : (
                        <div className="d-grid gap-3">
                            {pagination.data.map(review => (
                                <article className="management-card p-3" key={review.id}>
                                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                                        <div style={{minWidth:0}}>
                                            <strong style={{overflowWrap:"anywhere"}}>{reviewName(review.business, ar) || `#${review.business_id}`}</strong>
                                            <div className="text-muted small">{t("Review ID")} #{review.id} · {formatReviewDate(review.created_at, ar)}</div>
                                        </div>
                                        <ReplyBadge review={review} ar={ar}/>
                                    </div>
                                    <div className="mt-2"><RatingStars rating={review.rating} ar={ar}/></div>
                                    {review.service_id && <div className="text-muted small mt-1">{t("Service ID")} #{review.service_id}</div>}
                                    <p className="mb-2 mt-3" dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{reviewExcerpt(review.comment) || t("No written comment.")}</p>
                                    {hasReply(review) && <div className="border rounded p-3 mt-2 mb-3">
                                        <strong className="small">{t("Owner Reply")}</strong>
                                        <p className="mb-0 mt-1" dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{reviewExcerpt(review.owner_reply)}</p>
                                    </div>}
                                    <div className="d-flex flex-wrap gap-2 mt-3">
                                        <button type="button" className="management-secondary-btn" onClick={() => setModal({review,editing:false})}><Eye size={16}/>{t("View review")}</button>
                                        {canReply(review) && <button type="button" className="management-primary-btn" onClick={() => setModal({review,editing:true})}><Reply size={16}/>{t(hasReply(review) ? "Edit reply" : "Reply")}</button>}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
                {!loading && !error && pagination.total > 0 && (
                    <div className="management-pagination">
                        <span aria-live="polite">{ar ? `عرض ${pagination.from}–${pagination.to} من ${pagination.total}` : `Showing ${pagination.from}–${pagination.to} of ${pagination.total} reviews`}</span>
                        <div className="d-flex align-items-center gap-2">
                            <button type="button" className="management-secondary-btn" disabled={pagination.current_page <= 1} onClick={() => setPage(pagination.current_page-1)}>{t("Previous")}</button>
                            <span>{pagination.current_page}</span>
                            <button type="button" className="management-secondary-btn" disabled={pagination.current_page >= pagination.last_page} onClick={() => setPage(pagination.current_page+1)}>{t("Next")}</button>
                        </div>
                    </div>
                )}
            </section>

            {modal && (
                <ReviewModal
                    key={`${modal.review.id}-${modal.editing}`}
                    review={modal.review}
                    editing={modal.editing}
                    ar={ar}
                    t={t}
                    onEdit={() => setModal({review:modal.review,editing:true})}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}
