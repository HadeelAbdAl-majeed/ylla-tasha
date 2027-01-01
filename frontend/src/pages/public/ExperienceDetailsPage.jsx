import ReportButton from "../../components/public/reports/ReportButton";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarDays, ChevronRight, ChevronLeft, Clock, MapPin,
    Share, ShieldCheck, Star, Sun, Users, X, Image as PhotoIcon, CreditCard, Compass } from "lucide-react";
import useExperienceFavorites from "../../hooks/useExperienceFavorites";
import FavoriteButton from "../../components/public/favorites/FavoriteButton";
import DiscoveryImage from "../../components/public/cards/DiscoveryImage";
import ExploreResultCard from "../../components/public/explore/ExploreResultCard";
import CheckoutPage from "./CheckoutPage";
import ExperienceBooking from "../../components/public/details/ExperienceBooking";
import ExperienceReviewComposer from "../../components/public/reviews/ExperienceReviewComposer";
import { getExperience, getExperienceReviews } from "../../services/experienceDetailsService";
import { searchExploreOutings } from "../../services/discoveryService";
import { resolveMedia } from "../../utils/discoveryMedia";
import { validExperienceId, safeExploreReturn, formatFils, priceInFils } from "../../utils/experienceDetailsRules.mjs";
import { publicExperienceDescription } from "../../utils/photoAttributions.mjs";
import "../../styles/public/components/discovery.css";
import "../../styles/public/pages/explore.css";
import "../../styles/public/pages/experience-details.css";

function localized(item, prefix, ar) {
    return ar ? item?.[`${prefix}_ar`] || item?.[`${prefix}_en`]
        : item?.[`${prefix}_en`] || item?.[`${prefix}_ar`];
}

function duration(minutes, ar) {
    const value = Number(minutes);
    if (!Number.isFinite(value) || value <= 0) return "";
    return value % 60 === 0 ? `${value / 60} ${ar ? "ساعة" : value === 60 ? "hour" : "hours"}`
        : `${value} ${ar ? "دقيقة" : "min"}`;
}

function Gallery({ experience, language }) {
    const ar = language === "ar";
    const dialogRef = useRef(null);
    const [active, setActive] = useState(0);
    const photos = [...new Map([experience.primary_media, ...(Array.isArray(experience.media) ? experience.media : [])]
        .filter(item => resolveMedia(item)).map(item => [resolveMedia(item), item])).values()];
    const name = localized(experience, "name", ar);
    const current = photos[active] || photos[0];

    function show(index) {
        setActive(index);
        if (dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
    }

    function picture(item) {
        return <DiscoveryImage src={resolveMedia(item)} alt={localized(item, "alt_text", ar) || name} />;
    }

    if (!photos.length) return null;

    return (
        <>
            <div className={`yt-detail-gallery${photos.length < 2 ? " is-single" : ""}`}>
                <button type="button" className="yt-detail-photo" onClick={() => show(0)}
                    aria-label={ar ? "افتح الصورة الأولى" : "Open first photo"}>{picture(photos[0])}</button>
                {photos.length > 1 && <button type="button" className="yt-detail-photo yt-detail-photo-secondary"
                    onClick={() => show(1)} aria-label={ar ? "افتح الصورة الثانية" : "Open second photo"}>{picture(photos[1])}</button>}
                {photos.length > 0 && <button type="button" className="yt-detail-gallery-all" onClick={() => show(0)}>
                    <PhotoIcon size={17} aria-hidden="true" /> {ar ? "عرض الصور" : "View all photos"} ({photos.length})
                </button>}
            </div>
            {photos.length > 0 && <dialog ref={dialogRef} className="yt-detail-gallery-dialog" aria-label={ar ? "صور التجربة" : "Experience photos"}>
                <div className="yt-detail-dialog-heading"><b>{ar ? "صور التجربة" : "Experience photos"} · {active + 1}/{photos.length}</b>
                    <button type="button" aria-label={ar ? "إغلاق" : "Close"} onClick={() => dialogRef.current?.close()}><X size={24} /></button>
                </div>
                <div className="yt-detail-dialog-image">{picture(current)}</div>
                {photos.length > 1 && <div className="yt-detail-dialog-nav">
                    <button type="button" disabled={active <= 0} onClick={() => setActive(value => value - 1)}>{ar ? "السابق" : "Previous"}</button>
                    <span>{active + 1} / {photos.length}</span>
                    <button type="button" disabled={active >= photos.length - 1} onClick={() => setActive(value => value + 1)}>{ar ? "التالي" : "Next"}</button>
                </div>}
            </dialog>}
        </>
    );
}

function Fact({ icon: Icon, label, value }) {
    return value ? <div className="yt-detail-fact"><span><Icon size={22} aria-hidden="true" /></span>
        <div><small>{label}</small><b>{value}</b></div></div> : null;
}

function PolicyRow({ icon: Icon, title, children }) {
    return <div className="yt-detail-policy-row"><Icon size={22} aria-hidden="true" /><div><b>{title}</b><p>{children}</p></div></div>;
}

function DetailsInfo({ experience, language }) {
    const ar = language === "ar";
    const business = experience.business;
    const verified = business?.type === "commercial" && business?.verification_status === "approved";
    const location = localized(business?.location, "name", ar);
    const address = localized(business, "address", ar);
    const environment = { indoor: ["Indoor", "داخلي"], outdoor: ["Outdoor", "خارجي"], mixed: ["Mixed", "مختلط"] };
    const payments = {
        full_payment: ["Full payment is required to confirm your reservation.", "يلزم الدفع الكامل لتأكيد الحجز."],
        deposit: ["A deposit is required to confirm your reservation.", "يلزم دفع عربون لتأكيد الحجز."],
        pay_on_arrival: ["Payment is due on arrival.", "الدفع عند الوصول."],
        free_reservation: ["No payment is required for this reservation.", "لا يلزم دفع مبلغ لهذا الحجز."]
    };
    const policy = experience.cancellation_policy;
    const policyText = typeof policy === "string" ? policy : localized(policy, "description", ar) || localized(policy, "text", ar);
    const policyConfigured = policy && (typeof policy !== "object" || Object.keys(policy).length > 0);
    const notice = Number(experience.minimum_notice_minutes || 0);
    const bookable = experience.is_bookable && business?.type === "commercial";

    return (
        <>
            <section className="yt-detail-section yt-detail-about">
                <h2>{ar ? "عن هذه التجربة" : "About this experience"}</h2>
                <p className="yt-detail-description">{publicExperienceDescription(localized(experience, "description", ar)) || (ar ? "لم يضف مقدم الخدمة وصفاً للتجربة." : "The provider has not added a description yet.")}</p>
                <div className="yt-detail-facts">
                    <Fact icon={Clock} label={ar ? "المدة" : "Duration"} value={duration(experience.duration_minutes, ar)} />
                    <Fact icon={Sun} label={ar ? "البيئة" : "Environment"} value={environment[experience.environment]?.[ar ? 1 : 0]} />
                    <Fact icon={Users} label={ar ? "السعة" : "Capacity"}
                        value={experience.capacity != null ? `${experience.capacity} ${ar ? "وحدة" : "units"}` : ""} />
                    <Fact icon={CalendarDays} label={ar ? "الحجز" : "Booking"}
                        value={bookable ? ar ? "حجز إلكتروني" : "Online booking" : ar ? "غير متاح إلكترونياً" : "Not bookable online"} />
                </div>
            </section>
            {business && <section className="yt-detail-section">
                <h2>{ar ? "مقدم التجربة" : "Your experience provider"}</h2>
                <div className="yt-detail-provider">
                    <span className="yt-detail-provider-icon"><Compass size={26} aria-hidden="true" /></span>
                    <div><b>{localized(business, "name", ar)}</b>
                        {(location || address) && <span><MapPin size={15} aria-hidden="true" /> {[location, address].filter(Boolean).join(" · ")}</span>}
                    </div>
                    {verified && <span className="yt-detail-verified"><ShieldCheck size={17} aria-hidden="true" /> {ar ? "مقدم خدمة موثّق" : "Verified provider"}</span>}
                </div>
                <ReportButton ar={ar} type="business" id={business.id} name={localized(business, "name", ar)} label={ar ? "الإبلاغ عن مقدم الخدمة" : "Report provider"} />
            </section>}
            <section className="yt-detail-section">
                <h2>{ar ? "معلومات مهمة" : "Good to know"}</h2>
                {bookable && <PolicyRow icon={Clock} title={ar ? "الحجز المسبق" : "Advance booking"}>
                    {notice > 0 ? ar ? `الحد الأدنى لمهلة الحجز: ${duration(notice, ar)}.` : `Minimum booking notice: ${duration(notice, ar)}.`
                        : ar ? "لا توجد مهلة إضافية للحجز المسبق." : "No additional advance notice is required."}
                </PolicyRow>}
                {bookable && payments[experience.payment_type] && <PolicyRow icon={CreditCard} title={ar ? "الدفع" : "Payment"}>
                    {payments[experience.payment_type][ar ? 1 : 0]}
                    {experience.payment_type === "deposit" && priceInFils(experience.deposit_amount) !== null
                        ? ` ${ar ? "العربون لكل وحدة:" : "Deposit per unit:"} ${formatFils(priceInFils(experience.deposit_amount), language)}.` : ""}
                </PolicyRow>}
                <PolicyRow icon={ShieldCheck} title={ar ? "سياسة الإلغاء" : "Cancellation policy"}>
                    {typeof policyText === "string" && policyText.trim() ? policyText : policyConfigured
                        ? ar ? "توجد شروط إلغاء خاصة بمقدم الخدمة وتتطلب المراجعة." : "Provider-specific cancellation terms require review."
                        : ar ? "لم يتم نشر شروط إلغاء خاصة. تحقق من شروط الحجز قبل التأكيد." : "No specific cancellation terms have been published. Review the booking conditions before confirming."}
                </PolicyRow>
            </section>
        </>
    );
}

function Reviews({ experience, language, onReviewSaved }) {
    const ar = language === "ar";
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [state, setState] = useState({ status: "loading", items: [], total: null, last: 1 });
    const rating = Number(experience.published_reviews_avg_rating);

    useEffect(() => {
        const controller = new AbortController();
        getExperienceReviews(experience.id, page, controller.signal).then(data => {
            if (!Array.isArray(data?.data) || !Number.isSafeInteger(Number(data.total))) throw new Error("Invalid reviews.");
            if (!controller.signal.aborted) setState(previous => ({
                status: "ready", total: Number(data.total), last: Number(data.last_page),
                items: page === 1 ? data.data : [...new Map([...previous.items, ...data.data].map(item => [String(item.id), item])).values()]
            }));
        }).catch(() => {
            if (!controller.signal.aborted) setState(previous => ({ ...previous, status: "error" }));
        });
        return () => controller.abort();
    }, [experience.id, page, retry]);

    function date(value) {
        const instant = new Date(value);
        return Number.isFinite(instant.getTime()) ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", {
            year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Amman"
        }).format(instant) : "";
    }

    return <section className="yt-detail-section" id="experience-reviews">
        <div className="yt-detail-section-heading">
            <h2>{ar ? "تقييمات الزوار" : "Guest reviews"}</h2>
            {state.total > 0 && Number.isFinite(rating) && rating >= 1 && rating <= 5 &&
                <span className="yt-detail-rating"><Star size={18} fill="currentColor" /> <b>{rating.toFixed(1)}</b> · {state.total} {ar ? "تقييم" : state.total === 1 ? "review" : "reviews"}</span>}
        </div>
        <ExperienceReviewComposer key={experience.id} experienceId={experience.id} ar={ar} onReviewSaved={() => {
            setState(previous => ({ ...previous, status: "loading" }));
            setPage(1);
            setRetry(value => value + 1);
            onReviewSaved();
        }}/>
        {state.items.map(item => <article className="yt-detail-review" key={item.id}>
            <div className="yt-detail-review-head"><span className="yt-detail-review-avatar"><Users size={19} aria-hidden="true" /></span>
                <div><b>{ar ? "تقييم زائر" : "Guest review"}</b><small>{date(item.created_at)}</small></div>
                <span className="yt-detail-review-stars" role="img" aria-label={ar ? `${item.rating} من 5 نجوم` : `${item.rating} out of 5 stars`}>
                    {[1,2,3,4,5].map(n => <Star key={n} size={15} fill={n <= Number(item.rating) ? "currentColor" : "none"} aria-hidden="true"/>)}
                    <span aria-hidden="true">{item.rating}/5</span>
                </span>
            </div>
            {item.comment && <p dir="auto">{item.comment}</p>}
            {item.owner_reply && <div className="yt-detail-review-reply"><b>{ar ? "رد مقدم الخدمة" : "Provider response"}</b><p dir="auto">{item.owner_reply}</p></div>}
            <ReportButton ar={ar} type="review" id={item.id} />
        </article>)}
        {state.status === "loading" && <p role="status">{ar ? "جاري تحميل التقييمات…" : "Loading reviews…"}</p>}
        {state.status === "error" && <div role="alert"><p>{ar ? "تعذر تحميل التقييمات." : "Unable to load reviews."}</p>
            <button type="button" className="yt-detail-text-button" onClick={() => { setState(previous => ({ ...previous, status: "loading" })); setRetry(value => value + 1); }}>{ar ? "إعادة المحاولة" : "Retry"}</button></div>}
        {state.status === "ready" && !state.items.length && <p>{ar ? "لا توجد تقييمات منشورة لهذه التجربة بعد." : "No published reviews for this experience yet."}</p>}
        {state.status === "ready" && page < state.last && <button type="button" className="yt-button yt-button-outline"
            onClick={() => { setState(previous => ({ ...previous, status: "loading" })); setPage(value => value + 1); }}>
            {ar ? "عرض المزيد من التقييمات" : "View more reviews"} <ArrowRight size={17} aria-hidden="true" />
        </button>}
    </section>;
}

function Related({ experience, language }) {
    const ar = language === "ar";
    const [items, setItems] = useState([]);
    const favorite = useExperienceFavorites(items.map(item => item.id));
    useEffect(() => {
        const controller = new AbortController();
        const params = { per_page: 4, sort: "latest" };
        if (experience.category_id) params.category_id = experience.category_id;
        searchExploreOutings(params, controller.signal).then(result => {
            if (!controller.signal.aborted && Array.isArray(result?.data)) setItems(result.data.filter(item => String(item.id) !== String(experience.id)).slice(0, 3));
        }).catch(() => {});
        return () => controller.abort();
    }, [experience.id, experience.category_id]);

    return items.length > 0 && <section className="yt-detail-related">
        <div className="yt-detail-section-heading"><h2>{ar ? "تجارب أخرى للاستكشاف" : "More experiences to explore"}</h2>
            <Link className="yt-detail-text-button" to="/explore">{ar ? "عرض جميع التجارب" : "View all experiences"} <ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="yt-detail-related-grid">{items.map(item => <ExploreResultCard key={item.id} experience={item} language={language} favorite={favorite} returnTo="/explore" />)}</div>
    </section>;
}

function DetailContent({ id, language, searchDate, returnTo, resumeSlot, resumeQuantity }) {
    const ar = language === "ar";
    const [state, setState] = useState({ status: "loading", experience: null });
    const [retry, setRetry] = useState(0);
    const [shareNote, setShareNote] = useState("");
    const favorite = useExperienceFavorites([id]);
    useEffect(() => {
        const controller = new AbortController();
        getExperience(id, controller.signal).then(experience => {
            if (!experience || String(experience.id) !== String(id)) throw new Error("Invalid experience response.");
            if (!controller.signal.aborted) setState({ status: "ready", experience });
        }).catch(error => {
            if (!controller.signal.aborted) setState({ status: error.response?.status === 404 ? "missing" : "error", experience: null });
        });
        return () => controller.abort();
    }, [id, retry]);

    const experience = state.experience;
    const name = localized(experience, "name", ar);
    useEffect(() => {
        const previous = document.title;
        if (name) document.title = `${name} | Ylla Tasha`;
        return () => { document.title = previous; };
    }, [name]);

    async function share() {
        try {
            if (typeof navigator.share === "function") await navigator.share({ title: name, url: window.location.href });
            else if (navigator.clipboard) { await navigator.clipboard.writeText(window.location.href); setShareNote(ar ? "تم نسخ الرابط." : "Link copied."); }
            else setShareNote(ar ? "انسخ رابط الصفحة من شريط العنوان." : "Copy the page URL from your address bar.");
        } catch (error) {
            if (error.name !== "AbortError") setShareNote(ar ? "انسخ رابط الصفحة من شريط العنوان." : "Copy the page URL from your address bar.");
        }
    }

    if (!experience) return <div className="yt-detail-empty" role={state.status === "loading" ? "status" : "alert"}>
        <h1>{state.status === "loading" ? ar ? "جاري تحميل التجربة…" : "Loading experience…" : state.status === "missing" ? ar ? "التجربة غير متاحة" : "Experience not available" : ar ? "تعذر تحميل التجربة" : "Unable to load experience"}</h1>
        {state.status === "error" && <button type="button" className="yt-button yt-button-primary" onClick={() => { setState({ status: "loading", experience: null }); setRetry(value => value + 1); }}>{ar ? "إعادة المحاولة" : "Try again"}</button>}
        <Link className="yt-button yt-button-outline" to={returnTo}>{ar ? "العودة للاستكشاف" : "Back to Explore"}</Link>
    </div>;

    const location = localized(experience.business?.location, "name", ar);
    const category = localized(experience.category, "name", ar);
    const rating = Number(experience.published_reviews_avg_rating);
    const count = Number(experience.published_reviews_count || 0);

    return <>
        <div className="yt-detail-title">
            <div>
                {category && <p className="yt-detail-category">{category}</p>}
                <h1>{name}</h1>
                <div className="yt-detail-meta">
                    {location && <span><MapPin size={17} aria-hidden="true" />{location}</span>}
                    {count > 0 && rating >= 1 && rating <= 5 && <a className="yt-detail-rating" href="#experience-reviews"><Star size={17} fill="currentColor" aria-hidden="true" /> <b>{rating.toFixed(1)}</b> ({count} {ar ? "تقييم" : count === 1 ? "review" : "reviews"})</a>}
                    {duration(experience.duration_minutes, ar) && <span><Clock size={17} aria-hidden="true" />{duration(experience.duration_minutes, ar)}</span>}
                </div>
            </div>
            <div className="yt-detail-title-actions">
                <FavoriteButton favorite={favorite} id={id} name={name} language={language} withLabel />
                <button type="button" onClick={share}><Share size={18} aria-hidden="true" /> {ar ? "مشاركة" : "Share"}</button>
            </div>
        </div>
        {shareNote && <p className="yt-detail-book-note" role="status">{shareNote}</p>}
        <div className="yt-detail-grid">
            <ExperienceBooking experience={experience} language={language} searchDate={searchDate} resumeSlot={resumeSlot} resumeQuantity={resumeQuantity} exploreReturn={returnTo} />
            <div className="yt-detail-content">
                <Gallery experience={experience} language={language} />
                <DetailsInfo experience={experience} language={language} />
                <Reviews experience={experience} language={language} onReviewSaved={() => setRetry(value => value + 1)} />
            </div>
        </div>
        <Related experience={experience} language={language} />
    </>;
}

export default function ExperienceDetailsPage() {
    const { language } = useOutletContext();
    const ar = language === "ar";
    const { id } = useParams();
    const location = useLocation();
    const [params] = useSearchParams();
    const returnTo = safeExploreReturn(location.state?.returnTo);
    const Chevron = ar ? ChevronLeft : ChevronRight;

    if (params.get("checkout") === "1" && validExperienceId(id)) {
        return <CheckoutPage key={`${id}:${params.get("date")}:${params.get("slot")}:${params.get("qty")}:${params.get("booking") || ""}`}
            id={String(Number(id))} language={language} params={params} returnTo={returnTo} />;
    }

    return <div className="yt-container yt-detail">
        <nav className="yt-detail-breadcrumb" aria-label={ar ? "مسار التنقل" : "Breadcrumb"}>
            <Link to="/">{ar ? "الرئيسية" : "Home"}</Link><Chevron size={14} aria-hidden="true" />
            <Link to={returnTo}>{ar ? "استكشف" : "Explore"}</Link><Chevron size={14} aria-hidden="true" />
            <span aria-current="page">{ar ? "تفاصيل التجربة" : "Experience details"}</span>
        </nav>
        {validExperienceId(id) ? <DetailContent key={`${id}:${params.get("date") || ""}`} id={String(Number(id))} language={language} searchDate={params.get("date")} returnTo={returnTo} resumeSlot={params.get("slot")} resumeQuantity={params.get("qty")} />
            : <div className="yt-detail-empty"><h1>{ar ? "التجربة غير متاحة" : "Experience not available"}</h1><Link className="yt-button yt-button-outline" to="/explore">{ar ? "استكشف التجارب" : "Explore experiences"}</Link></div>}
    </div>;
}
