import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, MapPin, Star, X } from "lucide-react";
import { getCustomerReviews, saveCustomerReview } from "../../../services/customerReviewService";
import { canEditReview, canWriteReview, reviewId, reviewPath, reviewPayload, reviewViews } from "../../../utils/customerReviewRules.mjs";
import { accountBookingPath, accountListPath } from "../../../utils/customerAccountRules.mjs";
import "../../../styles/public/pages/customer-reviews.css";

const t = (ar, en, arabic) => ar ? arabic : en;
const nameFor = (value, ar) => ar ? value?.name_ar || value?.name_en : value?.name_en || value?.name_ar;
const number = (value, ar) => new Intl.NumberFormat(ar ? "ar-JO" : "en-JO").format(value);
function dateFor(value, ar) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", {
        dateStyle: "medium", timeZone: "Asia/Amman"
    }).format(date) : "";
}
function reviewItem(item, submitted, ar) {
    const slot = submitted ? item.booking?.availability_slot : item.availability_slot;
    const service = submitted ? item.service : slot?.service;
    const business = submitted ? item.business : service?.business;
    return {
        title: nameFor(service, ar) || nameFor(business, ar) || t(ar, "Past experience", "تجربة سابقة"),
        provider: [service && nameFor(business, ar), nameFor(business?.location, ar)].filter(Boolean).join(" · "),
        date: dateFor(slot?.starts_at || (submitted ? null : item.completed_at), ar)
    };
}
function ReviewItem({ info }) {
    return <div className="yt-review-item"><span className="yt-review-thumb"><MapPin size={25} aria-hidden="true" /></span>
        <div><h3>{info.title}</h3>{info.provider && <p>{info.provider}</p>}{info.date && <p>{info.date}</p>}</div></div>;
}
const labels = {
    published: ["Published", "منشور"],
    hidden: ["Hidden", "مخفي"],
    removed: ["Removed", "مزال"]
};
function Status({ ar, status }) {
    return <span className={`yt-review-status is-${status}`}>{labels[status]?.[ar ? 1 : 0]}</span>;
}
function Stars({ ar, rating }) {
    return <div className="yt-review-rating" aria-label={t(ar, `${rating} out of 5 stars`, `${rating} من 5 نجوم`)} role="img">
        {[1, 2, 3, 4, 5].map(n => <Star key={n} size={18} fill={n <= rating ? "currentColor" : "none"} className={n <= rating ? "filled" : ""} aria-hidden="true" />)}
        <span aria-hidden="true">{number(rating, ar)}/5</span></div>;
}
function ReviewCard({ ar, item, submitted, onCompose }) {
    const info = reviewItem(item, submitted, ar);
    const bookingId = submitted ? item.booking?.id : item.id;
    return <article className={`yt-review-card${submitted ? "" : " ready-card"}`}>
        <div className="yt-review-card-head">
            <ReviewItem info={info} />
            {submitted && <Status ar={ar} status={item.status} />}
        </div>
        {submitted && <>
            <Stars ar={ar} rating={item.rating} />
            <p className="yt-review-comment" dir="auto">{item.comment || t(ar, "No written comment.", "بدون تعليق مكتوب.")}</p>
            {item.owner_reply && <div className="yt-review-reply"><strong>{t(ar, "Provider response", "رد مقدم الخدمة")}</strong><p dir="auto">{item.owner_reply}</p></div>}
            {item.status !== "published" && <p className="yt-review-note">{item.status === "hidden"
                ? t(ar, "This review is hidden and cannot be edited.", "هذا التقييم مخفي ولا يمكن تعديله.")
                : t(ar, "This review was removed and cannot be edited.", "تمت إزالة هذا التقييم ولا يمكن تعديله.")}</p>}
        </>}
        <div className="yt-review-card-foot">
            {submitted && <small>{dateFor(item.updated_at || item.created_at, ar)}</small>}
            <div className="yt-review-actions">
                {reviewId(bookingId) && <Link className="yt-account-button outline compact"
                    to={accountBookingPath(bookingId, "completed", 1)}>{t(ar, "View booking", "عرض الحجز")}</Link>}
                {!submitted && <button type="button" className="yt-account-button compact"
                    onClick={() => onCompose({ mode: "create", id: bookingId, info })}>{t(ar, "Write a review", "اكتب تقييماً")}</button>}
                {submitted && canEditReview(item) && <button type="button" className="yt-account-button outline compact"
                    onClick={() => onCompose({ mode: "edit", id: item.id, item, info })}>{t(ar, "Edit review", "تعديل التقييم")}</button>}
            </div>
        </div>
    </article>;
}

function ReviewDialog({ ar, target, onClose, onSaved, onRecheck }) {
    const dialog = useRef(null), lock = useRef(false);
    const titleId = useId(), ratingId = useId(), commentId = useId(), errorId = useId();
    const [rating, setRating] = useState(target.item?.rating || 0);
    const [comment, setComment] = useState(target.item?.comment || "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const ratingLabels = ar ? ["سيئة جداً", "سيئة", "مقبولة", "جيدة", "ممتازة"] : ["Very poor", "Poor", "Okay", "Good", "Excellent"];
    useEffect(() => {
        const element = dialog.current;
        if (element && !element.open) element.showModal();
        return () => { if (element?.open) element.close(); };
    }, []);
    const count = Array.from(comment).length;
    async function submit(e) {
        e.preventDefault();
        if (lock.current || error === "conflict") return;
        if (!reviewPayload(rating, comment)) { setError("validation"); return; }
        lock.current = true; setBusy(true); setError(null);
        try {
            await saveCustomerReview(target.mode, target.id, rating, comment);
            onSaved();
        } catch (err) {
            const status = err.response?.status;
            setError([404, 409].includes(status) ? "conflict" : [401, 403, 419].includes(status) ? "session"
                : status === 429 ? "limit" : status === 422 ? "validation" : "unverified");
        } finally { lock.current = false; setBusy(false); }
    }
    const messages = {
        conflict: t(ar, "The booking or review has changed. Refresh to see its current status.", "تغيّرت حالة الحجز أو التقييم. حدّث الصفحة للتحقق من الحالة."),
        session: t(ar, "Your session may have changed. Close and refresh your account.", "ربما تغيّرت جلسة الدخول. أغلق النافذة وحدّث حسابك."),
        limit: t(ar, "Too many attempts. Wait a moment before trying again.", "محاولات كثيرة. انتظر قليلاً قبل المحاولة مجدداً."),
        validation: t(ar, "Choose 1–5 stars and use at most 3,000 characters.", "اختر من 1 إلى 5 نجوم، وبحد أقصى 3000 حرف."),
        unverified: t(ar, "The save could not be verified. Refresh before trying again.", "تعذر تأكيد الحفظ. تحقق من القائمة قبل إعادة المحاولة.")
    };
    const recheck = ["conflict", "session", "unverified"].includes(error);
    return <dialog className="yt-review-dialog" aria-labelledby={titleId} ref={dialog}
        onCancel={e => { e.preventDefault(); if (!lock.current) onClose(); }}>
        <form onSubmit={submit}>
            <div className="yt-review-dialog-heading"><div>
                <h2 id={titleId}>{target.mode === "edit" ? t(ar, "Edit your review", "عدّل تقييمك") : t(ar, "How was your experience?", "كيف كانت تجربتك؟")}</h2>
                <p>{t(ar, "Your feedback helps others choose their next outing.", "تقييمك يساعد الآخرين في اختيار طشتهم القادمة.")}</p></div>
                <button type="button" className="yt-review-close" aria-label={t(ar, "Close", "إغلاق")} disabled={busy} onClick={onClose}><X size={20} /></button>
            </div>
            <div className="yt-review-dialog-item"><ReviewItem info={target.info} /></div>
            <fieldset className="yt-review-stars-field" disabled={busy} aria-describedby={ratingId}>
                <legend>{t(ar, "Your rating (required)", "تقييمك (مطلوب)")}</legend>
                <div className="yt-review-star-options">
                    {[1, 2, 3, 4, 5].map(n => <label key={n} className={n <= rating ? "selected" : ""}>
                        <input type="radio" name={titleId} value={n} checked={rating === n}
                            required onChange={() => { setRating(n); if (error === "validation") setError(null); }}
                            aria-label={`${number(n, ar)}/5 · ${ratingLabels[n - 1]}`} />
                        <Star size={27} fill={n <= rating ? "currentColor" : "none"} aria-hidden="true" />
                    </label>)}
                </div>
                <p id={ratingId}>{rating ? `${number(rating, ar)}/5 · ${ratingLabels[rating - 1]}` : t(ar, "Choose a rating", "اختر تقييمك")}</p>
            </fieldset>
            <label className="yt-review-label" htmlFor={commentId}>{t(ar, "Your review (optional)", "تعليقك (اختياري)")}</label>
            <textarea id={commentId} dir="auto" rows={4} value={comment} disabled={busy} maxLength={6000}
                onChange={e => { setComment(e.target.value); if (error === "validation") setError(null); }}
                placeholder={t(ar, "What did you enjoy? What could be better?", "ماذا أعجبك؟ وما الذي يمكن تحسينه؟")} aria-describedby={error ? errorId : undefined} />
            <div className={`yt-review-counter${count > 3000 ? " invalid" : ""}`}>{number(count, ar)} / {number(3000, ar)}</div>
            {error && <p className="yt-review-error" role="alert" id={errorId}>{messages[error]}</p>}
            <div className="yt-review-dialog-actions">
                <button className="yt-account-button outline" type="button" disabled={busy} onClick={onClose}>{t(ar, "Cancel", "إلغاء")}</button>
                {recheck ? <button className="yt-account-button" type="button" onClick={onRecheck}>{t(ar, "Refresh status", "تحديث الحالة")}</button>
                    : <button className="yt-account-button" type="submit" disabled={busy || count > 3000}>{busy ? t(ar, "Saving…", "جارٍ الحفظ…")
                        : target.mode === "edit" ? t(ar, "Save changes", "حفظ التعديلات") : t(ar, "Submit review", "إرسال التقييم")}</button>}
            </div>
        </form>
    </dialog>;
}
export function BookingReviewPanel({ ar, booking, onRefresh }) {
    const [compose, setCompose] = useState(false);
    const navigate = useNavigate();
    const canWrite = canWriteReview(booking);
    return <section className="yt-account-panel yt-booking-review" id="booking-review">
        <h2>{t(ar, "Your experience review", "تقييم تجربتك")}</h2>
        <p>{canWrite ? t(ar, "Tell others about your completed experience.", "شارك الآخرين رأيك بتجربتك المكتملة.")
            : t(ar, "Check your reviews and their latest status in your account.", "تابع تقييماتك وحالتها الحالية من حسابك.")}</p>
        {canWrite ? <button className="yt-account-button" type="button" onClick={() => setCompose(true)}><Star size={17} aria-hidden="true" />{t(ar, "Write a review", "اكتب تقييماً")}</button>
            : <Link className="yt-account-button outline" to={reviewPath("submitted")}>{t(ar, "View my reviews", "عرض تقييماتي")}</Link>}
        {compose && <ReviewDialog ar={ar} target={{ mode: "create", id: booking.id, info: reviewItem(booking, false, ar) }}
            onClose={() => setCompose(false)} onRecheck={() => { setCompose(false); onRefresh(); }}
            onSaved={() => { setCompose(false); navigate(reviewPath("submitted")); }} />}
    </section>;
}
export default function CustomerReviews({ ar, view, page }) {
    const navigate = useNavigate();
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState(null);
    const [compose, setCompose] = useState(null);
    const [notice, setNotice] = useState(null);
    const key = `${view}:${page}:${retry}`;
    useEffect(() => {
        const controller = new AbortController();
        getCustomerReviews(view, page, controller.signal)
            .then(data => { if (!controller.signal.aborted) setResult({ key, data }); })
            .catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
        return () => controller.abort();
    }, [key, view, page]);
    const data = result?.key === key ? result.data : null;
    const failed = result?.key === key && result.error;
    const submitted = view === "submitted";
    function refresh() { setRetry(n => n + 1); }
    function onSaved() {
        setNotice(compose.mode);
        setCompose(null);
        navigate(reviewPath("submitted"));
        refresh();
    }
    return <div className="yt-customer-reviews">
        <header className="yt-account-welcome yt-review-heading"><div><h1>{t(ar, "My reviews", "تقييماتي")}</h1>
            <p>{t(ar, "Share your experience and keep track of your feedback.", "شارك تجربتك وتابع تقييماتك.")}</p></div>
            <Link to={accountListPath("completed")} className="yt-account-button outline">{t(ar, "My bookings", "حجوزاتي")} <ArrowRight size={16} aria-hidden="true" /></Link></header>
        <nav className="yt-review-tabs" aria-label={t(ar, "Review status", "حالة التقييم")}>
            {reviewViews.map(v => <Link key={v} className={v === view ? "active" : ""} aria-current={v === view ? "page" : undefined}
                to={reviewPath(v)} onClick={() => setNotice(null)}>
                {v === "ready" ? t(ar, "Ready to review", "بانتظار التقييم") : t(ar, "Submitted", "تم التقييم")}
                {data && <span>{number(data.summary[v], ar)}</span>}</Link>)}
        </nav>
        {notice && <p className="yt-review-success" role="status">{notice === "edit" ? t(ar, "Your review was updated.", "تم تحديث تقييمك.")
            : t(ar, "Thank you! Your review was submitted.", "شكراً! تم إرسال تقييمك.")}</p>}
        {!data ? <div className="yt-account-empty" role={failed ? "alert" : "status"}>
            <p>{failed ? t(ar, "Unable to load your reviews.", "تعذر تحميل تقييماتك.") : t(ar, "Loading reviews…", "جارٍ تحميل التقييمات…")}</p>
            {failed && <button type="button" className="yt-account-button outline" onClick={refresh}>{t(ar, "Retry", "أعد المحاولة")}</button>}
        </div> : <>
            <div className="yt-review-section-heading"><h2>{submitted ? t(ar, "Your submitted reviews", "تقييماتك المرسلة") : t(ar, "Experiences you can review", "تجاربك الجاهزة للتقييم")}</h2>
                <span role="status">{number(data.total, ar)} {t(ar, data.total === 1 ? "item" : "items", "عنصر")}</span></div>
            {data.items.length ? <div className="yt-review-list">{data.items.map(item => <ReviewCard ar={ar} key={item.id}
                item={item} submitted={submitted} onCompose={setCompose} />)}</div>
                : <div className="yt-account-empty"><span className="yt-account-icon"><Star size={24} aria-hidden="true" /></span>
                    <h3>{data.total ? t(ar, "No items on this page", "لا توجد عناصر في هذه الصفحة")
                        : submitted ? t(ar, "No reviews yet", "لا توجد تقييمات بعد") : t(ar, "You're all caught up!", "لا توجد تجارب بانتظار التقييم")}</h3>
                    <p>{data.total ? t(ar, "Return to the previous page.", "ارجع إلى الصفحة السابقة.")
                        : submitted ? t(ar, "Your submitted reviews will appear here.", "ستظهر تقييماتك المرسلة هنا.")
                            : t(ar, "Completed bookings without a review will appear here.", "ستظهر هنا حجوزاتك المكتملة التي لم تقيّمها.")}</p>
                    {submitted && !data.total && <Link to={reviewPath("ready")} className="yt-account-button outline">{t(ar, "Ready to review", "بانتظار التقييم")}</Link>}</div>}
            {(data.lastPage > 1 || page > 1) && <nav className="yt-account-pagination" aria-label={t(ar, "Review pages", "صفحات التقييمات")}>
                {page > 1 && <Link className="yt-account-button outline compact" to={reviewPath(view, Math.min(page - 1, data.lastPage))}>{t(ar, "Previous", "السابق")}</Link>}
                <span>{t(ar, "Page", "صفحة")} {number(page, ar)} / {number(data.lastPage, ar)}</span>
                {page < data.lastPage && <Link className="yt-account-button outline compact" to={reviewPath(view, page + 1)}>{t(ar, "Next", "التالي")}</Link>}</nav>}
        </>}
        {compose && <ReviewDialog ar={ar} target={compose} onClose={() => setCompose(null)}
            onSaved={onSaved} onRecheck={() => { setCompose(null); setNotice(null); refresh(); }} />}
    </div>;
}
