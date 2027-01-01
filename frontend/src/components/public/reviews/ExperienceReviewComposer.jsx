import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShieldCheck, Star } from "lucide-react";
import useAuth from "../../../hooks/useAuth";
import { canAccessPortal } from "../../../utils/authRules";
import { customerAuthPath } from "../../../utils/customerAuthRules.mjs";
import { accountListPath } from "../../../utils/customerAccountRules.mjs";
import { getCustomerReviews } from "../../../services/customerReviewService";
import { reviewPath } from "../../../utils/customerReviewRules.mjs";
import { ReviewDialog } from "./CustomerReviews";
import { reviewItem } from "../../../utils/reviewPresentation.mjs";
import "../../../styles/public/pages/customer-account.css";
import "../../../styles/public/pages/experience-reviews.css";

const t = (ar, en, arabic) => ar ? arabic : en;

// Ready reviews come from the authenticated, service-filtered API, not public
// availability. This also supports multiple completed bookings of one experience.
export default function ExperienceReviewComposer({ experienceId, ar, onReviewSaved }) {
    const { user, loading, sessionError } = useAuth();
    const customer = canAccessPortal(user, "customer");
    const userId = customer ? user.id : null;
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [result, setResult] = useState(null);
    const [compose, setCompose] = useState(null);
    const [success, setSuccess] = useState(false);
    const key = `${userId}:${experienceId}:${page}:${revision}`;

    useEffect(() => {
        if (!userId) return;
        const controller = new AbortController();
        getCustomerReviews("ready", page, controller.signal, experienceId)
            .then(data => {
                if (!controller.signal.aborted) setResult({ key, data });
            })
            .catch(() => {
                if (!controller.signal.aborted) setResult({ key, error: true });
            });
        return () => controller.abort();
    }, [userId, experienceId, page, revision, key]);

    const data = result?.key === key ? result.data : null;
    const failed = result?.key === key && result.error;
    function refresh() {
        setPage(1);
        setRevision(value => value + 1);
    }

    return <div className="yt-experience-review-composer">
        <div className="yt-experience-review-intro">
            <span className="yt-experience-review-icon"><Star size={23} aria-hidden="true"/></span>
            <div>
                <h3>{t(ar, "How was your experience?", "كيف كانت تجربتك؟")}</h3>
                <p>{t(ar, "Share your honest feedback after completing your booking.", "شارك رأيك بعد إكمال حجزك.")}</p>
            </div>
            <span className="yt-experience-review-verified"><ShieldCheck size={16} aria-hidden="true"/>{t(ar, "Completed bookings only", "للحجوزات المكتملة فقط")}</span>
        </div>
        {loading ? <p role="status">{t(ar, "Checking your bookings…", "جاري التحقق من حجوزاتك…")}</p>
            : sessionError ? <p role="status">{t(ar, "Refresh the page to verify your session.", "حدّث الصفحة للتحقق من جلسة الدخول.")}</p>
            : !customer ? <div className="yt-experience-review-actions">
                {!user ? <Link className="yt-account-button" to={customerAuthPath("login", "/experiences/" + experienceId + "#experience-reviews")}>{t(ar, "Sign in to review", "سجّل الدخول للتقييم")}</Link>
                    : <p>{t(ar, "Sign in with a customer account to review.", "سجّل الدخول بحساب مستخدم للتقييم.")}</p>}
            </div> : <>
                {success && <div className="yt-experience-review-success" role="status"><CheckCircle2 size={19} aria-hidden="true"/>{t(ar, "Thank you! Your review was submitted.", "شكراً! تم إرسال تقييمك.")}</div>}
                {!data ? <div className="yt-experience-review-actions">
                    <p role={failed ? "alert" : "status"}>{failed ? t(ar, "Unable to check your eligible bookings.", "تعذر التحقق من حجوزاتك المؤهلة.") : t(ar, "Checking your bookings…", "جاري التحقق من حجوزاتك…")}</p>
                    {failed && <button type="button" className="yt-account-button outline" onClick={refresh}>{t(ar, "Try again", "حاول مجدداً")}</button>}
                </div> : <>
                    {data.items.length > 0 ? <div className="yt-experience-review-bookings">
                        {data.items.map(booking => {
                            const info = reviewItem(booking, false, ar);
                            return <div className="yt-experience-review-booking" key={booking.id}>
                                <div><strong>{t(ar, "Completed booking", "حجز مكتمل")}</strong>
                                    <small>{info.date} · <bdi>{booking.booking_number}</bdi></small></div>
                                <button type="button" className="yt-account-button" onClick={() => setCompose({ mode: "create", id: booking.id, info, userId })}>
                                    <Star size={16} aria-hidden="true"/>{t(ar, "Write a review", "اكتب تقييماً")}
                                </button>
                            </div>;
                        })}
                    </div> : <div className="yt-experience-review-actions">
                        <p>{data.total > 0 ? t(ar, "No bookings on this page.", "لا توجد حجوزات في هذه الصفحة.")
                            : data.summary.submitted > 0 ? t(ar, "You have no more bookings to review for this experience.", "لا توجد حجوزات أخرى بانتظار تقييمك لهذه التجربة.")
                            : t(ar, "You can leave a review once your booking is marked completed.", "تقدر تكتب تقييم بعد ما يصير حجزك مكتمل.")}</p>
                        <Link className="yt-account-button outline" to={data.summary.submitted > 0 ? reviewPath("submitted") : accountListPath("completed")}>
                            {data.summary.submitted > 0 ? t(ar, "My reviews", "تقييماتي") : t(ar, "My bookings", "حجوزاتي")}
                        </Link>
                    </div>}
                    {(data.lastPage > 1 || page > 1) && <nav className="yt-experience-review-pages" aria-label={t(ar, "Completed booking pages", "صفحات الحجوزات المكتملة")}>
                        <button className="yt-account-button outline compact" type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>{t(ar, "Previous", "السابق")}</button>
                        <span>{page} / {data.lastPage}</span>
                        <button className="yt-account-button outline compact" type="button" disabled={page >= data.lastPage} onClick={() => setPage(value => value + 1)}>{t(ar, "Next", "التالي")}</button>
                    </nav>}
                </>}
            </>}
        {customer && compose?.userId === userId && <ReviewDialog ar={ar} target={compose}
            onClose={() => setCompose(null)}
            onRecheck={() => { setCompose(null); refresh(); }}
            onSaved={() => { setCompose(null); setSuccess(true); refresh(); onReviewSaved(); }}/>}
    </div>;
}
