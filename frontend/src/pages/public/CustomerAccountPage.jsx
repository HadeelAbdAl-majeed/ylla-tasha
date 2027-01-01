import CustomerNotifications from "../../components/public/notifications/CustomerNotifications";
import CustomerPayments from "../../components/public/payments/CustomerPayments";
import { paymentPath } from "../../utils/customerPaymentRules.mjs";
import CustomerReports from "../../components/public/reports/CustomerReports";
import CustomerReviews, { BookingReviewPanel } from "../../components/public/reviews/CustomerReviews";
import { reviewView, reviewPage } from "../../utils/customerReviewRules.mjs";
import OwnerApplication from "./OwnerApplication";
import CustomerSettings from "./CustomerSettings";
import ProfileAvatar from "../../components/public/layout/ProfileAvatar";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, useLocation, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarDays, Check, Clock, Compass, Heart, Star, Flag, Wallet, Bell, Users, CalendarRange, Handshake, Settings } from "lucide-react";
import MyOutings from "../../components/public/trips/MyOutings";
import SavedItems from "../../components/public/favorites/SavedItems";
import { favoriteType, favoritePage } from "../../utils/favoriteRules.mjs";
import useAuth from "../../hooks/useAuth";
import { canAccessPortal } from "../../utils/authRules";
import { customerAuthPath } from "../../utils/customerAuthRules.mjs";
import { formatFils, priceInFils, pricingUnit, validExperienceId } from "../../utils/experienceDetailsRules.mjs";
import { accountFilter, accountPage, accountFilters, accountListPath, accountBookingPath,
    accountBookingStatus, isAccountBooking, validateAccountPage, validateAccountDashboard, accountPaymentPath } from "../../utils/customerAccountRules.mjs";
import { getCustomerBookings, getCustomerBooking, cancelCustomerBooking } from "../../services/customerAccountService";
import "../../styles/public/pages/customer-account.css";

const nameFor = (item, ar) => ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
const localeFor = ar => ar ? "ar-JO" : "en-JO";
function dateTime(value, ar) {
    const date = new Date(value);
    return value && Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat(localeFor(ar), { timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short" }).format(date) : "—";
}
function amount(value, ar) {
    return formatFils(priceInFils(value), ar ? "ar" : "en");
}
function statusLabel(item, ar) {
    const status = accountBookingStatus(item);
    const labels = { confirmed: ["Confirmed","مؤكد"], pending_payment: ["Pending payment","بانتظار الدفع"],
        completed: ["Completed","مكتمل"], cancelled: ["Cancelled","ملغى"], expired: ["Expired","منتهي الصلاحية"],
        no_show: ["No show","عدم حضور"], unknown: ["Unknown","غير معروف"] };
    return labels[status][ar ? 1 : 0];
}
function filterLabel(filter, ar) {
    return { all: ar ? "الكل" : "All", upcoming: ar ? "القادمة والجارية" : "Upcoming & active",
        pending: ar ? "بانتظار الدفع" : "Pending payment", completed: ar ? "مكتملة" : "Completed" }[filter];
}
function Badge({ booking, ar }) {
    return <span className={`yt-account-status status-${accountBookingStatus(booking)}`}>{statusLabel(booking, ar)}</span>;
}
function BookingCard({ booking, ar, filter = "all", page = 1 }) {
    const slot = booking.availability_slot, service = slot?.service, business = service?.business;
    return <article className="yt-account-booking">
        <div className="yt-account-booking-main">
            <span className="yt-account-thumb">{nameFor(service?.category, ar) || (ar ? "تجربة" : "Experience")}</span>
            <div><h3>{nameFor(service, ar) || (ar ? "حجز تجربة" : "Experience reservation")}</h3>
                <p>{[nameFor(business, ar), nameFor(business?.location, ar)].filter(Boolean).join(" · ") || booking.booking_number}</p></div>
        </div>
        <div className="yt-account-booking-meta"><span>{dateTime(slot?.starts_at, ar)}</span>
            <span>{booking.quantity} / {pricingUnit(service?.pricing_unit, ar)}</span>
            <strong>{amount(booking.total_amount, ar)}</strong></div>
        <div className="yt-account-booking-action"><Badge booking={booking} ar={ar} />
            <Link className="yt-account-button outline compact" to={accountBookingPath(booking.id, filter, page)}>{ar ? "عرض الحجز" : "View booking"}</Link>
            {booking.status === "completed" && booking.can_review === true && <Link className="yt-account-button compact" to={accountBookingPath(booking.id, filter, page) + "#booking-review"}>{ar ? "اكتب تقييماً" : "Write a review"}</Link>}</div>
    </article>;
}
function Empty({ ar, title, text, explore = true }) {
    return <div className="yt-account-empty"><span className="yt-account-icon"><CalendarDays size={23} aria-hidden="true" /></span>
        <h3>{title || (ar ? "لا توجد حجوزات هنا" : "No bookings here yet")}</h3>
        <p>{text || (ar ? "تظهر حجوزاتك هنا بعد إنشائها." : "Your reservations will appear here when created.")}</p>
        {explore && <Link className="yt-account-button" to="/explore">{ar ? "استكشف التجارب" : "Explore experiences"} <ArrowRight size={16} aria-hidden="true" /></Link>}</div>;
}
function LoadBox({ ar, error, onRetry }) {
    return <div className="yt-account-empty" role={error ? "alert" : "status"}>
        <p>{error ? ar ? "تعذر تحميل البيانات. حاول مجدداً." : "Unable to load your bookings. Please try again."
            : ar ? "جاري تحميل حجوزاتك…" : "Loading your bookings…"}</p>
        {error && <button type="button" className="yt-account-button outline" onClick={onRetry}>{ar ? "إعادة المحاولة" : "Retry"}</button>}
    </div>;
}
function Overview({ ar, user }) {
    const [state, setState] = useState({ status: "loading", data: null });
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        getCustomerBookings({ dashboard: true }, controller.signal).then(payload => {
            const data = validateAccountDashboard(payload);
            if (!controller.signal.aborted) setState({ status: "ready", data });
        }).catch(() => { if (!controller.signal.aborted) setState({ status: "error", data: null }); });
        return () => controller.abort();
    }, [retry]);
    const data = state.data;
    return <>
        <header className="yt-account-welcome"><div><h1>{ar ? "أهلاً بعودتك" : "Welcome back"}{user.first_name ? `, ${user.first_name}` : ""}!</h1>
            <p>{ar ? "تابع حجوزاتك وخطط لطشتك القادمة." : "Manage your bookings and plan your next outing."}</p></div>
            <Link className="yt-account-button" to="/explore">{ar ? "استكشف التجارب" : "Explore experiences"} <ArrowRight size={17} aria-hidden="true" /></Link></header>
        {!data ? <LoadBox ar={ar} error={state.status === "error"} onRetry={() => { setState({ status: "loading", data: null }); setRetry(v => v + 1); }} /> : <>
            <div className="yt-account-counts">
                {[["upcoming", CalendarDays], ["pending", Clock], ["completed", Check]].map(([key, Icon]) =>
                    <Link key={key} className="yt-account-count" to={accountListPath(key)}>
                        <span className="yt-account-icon"><Icon size={22} aria-hidden="true" /></span>
                        <div><strong>{data.summary[key]}</strong><small>{filterLabel(key, ar)}</small></div></Link>)}
            </div>
            <section className="yt-account-section"><div className="yt-account-section-heading"><h2>{ar ? "طشاتك القادمة" : "Your next outings"}</h2>
                <Link to="/account/bookings">{ar ? "جميع الحجوزات" : "All bookings"} <ArrowRight size={16} aria-hidden="true" /></Link></div>
                {data.upcoming.length || data.pending.length ? <div className="yt-account-bookings">
                    {[...data.upcoming, ...data.pending].map(booking => <BookingCard key={booking.id} booking={booking} ar={ar} />)}
                </div> : <Empty ar={ar} title={ar ? "لا توجد حجوزات قادمة" : "No upcoming bookings"} />}</section>
            <section className="yt-account-section"><div className="yt-account-section-heading"><h2>{ar ? "آخر حجز مكتمل" : "Recent completed booking"}</h2>
                <Link to={accountListPath("completed")}>{ar ? "سجل الحجوزات" : "Booking history"} <ArrowRight size={16} aria-hidden="true" /></Link></div>
                {data.recent.length ? <div className="yt-account-bookings">{data.recent.map(booking => <BookingCard key={booking.id} booking={booking} ar={ar} filter="completed" />)}</div>
                    : <Empty ar={ar} explore={false} title={ar ? "لا توجد حجوزات مكتملة" : "No completed bookings"} text={ar ? "تظهر التجارب المكتملة هنا." : "Completed outings will appear here."} />}</section>
        </>}
        <section className="yt-account-section"><div className="yt-account-panel yt-saved-shortcut"><span className="yt-account-icon"><Heart size={23} aria-hidden="true" /></span>
            <div><h2>{ar ? "المفضلة" : "Saved items"}</h2><p>{ar ? "ارجع للأشياء التي أحببتها." : "Come back to the things you loved."}</p></div>
            <Link className="yt-account-button outline" to="/account/saved">{ar ? "عرض المفضلة" : "View saved items"}</Link></div></section>
        <section className="yt-account-section"><div className="yt-account-panel yt-saved-shortcut"><span className="yt-account-icon"><Users size={23} aria-hidden="true" /></span>
            <div><h2>{ar ? "طلعاتي" : "My outings"}</h2><p>{ar ? "تابع طلبات الانضمام والطلعات اللي نظمتها." : "Check your requests and manage the outings you host."}</p></div>
            <Link className="yt-account-button outline" to="/account/outings">{ar ? "عرض طلعاتي" : "View my outings"}</Link></div></section>
        <section className="yt-account-section"><div className="yt-account-panel yt-saved-shortcut"><span className="yt-account-icon"><Star size={23} aria-hidden="true" /></span>
            <div><h2>{ar ? "تقييماتي" : "My reviews"}</h2><p>{ar ? "شارك تجربتك بعد إكمال الحجز." : "Share your experience after a completed booking."}</p></div>
            <Link className="yt-account-button outline" to="/account/reviews">{ar ? "عرض تقييماتي" : "View my reviews"}</Link></div></section>
        <section className="yt-account-section"><div className="yt-account-panel yt-saved-shortcut"><span className="yt-account-icon"><Flag size={23} aria-hidden="true" /></span>
            <div><h2>{ar ? "بلاغاتي" : "My reports"}</h2><p>{ar ? "تابع حالة البلاغات التي أرسلتها." : "Track reports you have submitted."}</p></div>
            <Link className="yt-account-button outline" to="/account/reports">{ar ? "عرض بلاغاتي" : "View my reports"}</Link></div></section>
        <section className="yt-account-section"><div className="yt-account-panel yt-saved-shortcut"><span className="yt-account-icon"><Wallet size={23} aria-hidden="true" /></span>
            <div><h2>{ar ? "مدفوعاتي" : "My payments"}</h2><p>{ar ? "تابع مدفوعات الحجوزات والاستردادات." : "Track booking payments and refunds."}</p></div>
            <Link className="yt-account-button outline" to="/account/payments">{ar ? "عرض مدفوعاتي" : "View my payments"}</Link></div></section>
        <section className="yt-account-banner"><div><h2>{ar ? "شو طشتك الجاية؟" : "What’s your next outing?"}</h2>
            <p>{ar ? "اكتشف تجربة مع الأصدقاء أو العائلة أو لحالك." : "Find something to do with friends, family or on your own."}</p></div>
            <Link className="yt-account-button" to="/explore"><Compass size={18} aria-hidden="true" />{ar ? "اكتشف طشتك" : "Find an experience"}</Link></section>
    </>;
}
function BookingList({ ar, filter, page }) {
    const [state, setState] = useState({ status: "loading", data: null });
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        getCustomerBookings({ filter, page }, controller.signal).then(payload => {
            const data = validateAccountPage(payload);
            if (!controller.signal.aborted) setState({ status: "ready", data });
        }).catch(() => { if (!controller.signal.aborted) setState({ status: "error", data: null }); });
        return () => controller.abort();
    }, [filter, page, retry]);
    const data = state.data;
    return <>
        <header className="yt-account-welcome"><div><h1>{ar ? "حجوزاتي" : "My bookings"}</h1>
            <p>{ar ? "تابع حجوزاتك وحالتها الحالية." : "Review reservations and their current status."}</p></div>
            <Link className="yt-account-button" to="/explore">{ar ? "ابحث عن تجربة" : "Find an experience"}</Link></header>
        <nav className="yt-account-filters" aria-label={ar ? "تصفية الحجوزات" : "Filter bookings"}>
            {accountFilters.map(key => <Link key={key} to={accountListPath(key)} aria-current={key === filter ? "page" : undefined}
                className={key === filter ? "active" : ""}>{filterLabel(key, ar)}</Link>)}</nav>
        {!data ? <LoadBox ar={ar} error={state.status === "error"} onRetry={() => { setState({ status: "loading", data: null }); setRetry(v => v + 1); }} /> : <>
            <p className="yt-account-result-count" role="status">{data.total} {ar ? "حجز" : "bookings"}</p>
            {data.data.length ? <div className="yt-account-bookings">{data.data.map(booking => <BookingCard key={booking.id} booking={booking} ar={ar} filter={filter} page={page} />)}</div>
                : <Empty ar={ar} explore={filter === "all" && page === 1} text={ar ? "لا توجد نتائج لهذا العرض." : "No results for this view."} />}
            {(data.last_page > 1 || page > 1) && <nav className="yt-account-pagination" aria-label={ar ? "صفحات الحجوزات" : "Booking pages"}>
                {page > 1 && <Link className="yt-account-button outline compact" to={accountListPath(filter, Math.min(page - 1, data.last_page))}>{ar ? "السابق" : "Previous"}</Link>}
                <span>{ar ? "صفحة" : "Page"} {page} / {data.last_page}</span>
                {page < data.last_page && <Link className="yt-account-button outline compact" to={accountListPath(filter, page + 1)}>{ar ? "التالي" : "Next"}</Link>}
            </nav>}
        </>}
    </>;
}

function BookingDetail({ ar, bookingId, filter, page }) {
    const { hash } = useLocation();
    const [state, setState] = useState({ status: "loading", booking: null });
    const [retry, setRetry] = useState(0);
    const [confirm, setConfirm] = useState(false);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const lock = useRef(false);
    useEffect(() => {
        if (!validExperienceId(bookingId)) return;
        const controller = new AbortController();
        getCustomerBooking(bookingId, controller.signal).then(booking => {
            if (!isAccountBooking(booking) || Number(booking.id) !== Number(bookingId)) throw new Error("Invalid booking");
            if (!controller.signal.aborted) setState({ status: "ready", booking });
        }).catch(error => {
            if (!controller.signal.aborted) setState({ status: error.response?.status === 404 ? "missing" : "error", booking: null });
        });
        return () => controller.abort();
    }, [bookingId, retry]);
    function refresh() {
        setConfirm(false);
        setState({ status: "loading", booking: null });
        setRetry(v => v + 1);
    }
    async function cancel() {
        if (lock.current || !state.booking?.can_cancel || !confirm) return;
        lock.current = true;
        setBusy(true); setMessage("");
        try {
            await cancelCustomerBooking(bookingId, reason.trim());
            setMessage(ar ? "تم إرسال الإلغاء. جاري تحديث الحالة." : "Cancellation sent. Refreshing the booking status.");
        } catch {
            setMessage(ar ? "تعذر التأكد من الإلغاء. تم طلب تحديث حالة الحجز." : "Cancellation could not be verified. Refreshing the booking status.");
        } finally {
            lock.current = false; setBusy(false); refresh();
        }
    }
    const booking = state.booking;
    useEffect(() => {
        if (hash === "#booking-review" && booking?.status === "completed") document.getElementById("booking-review")?.scrollIntoView({ block: "start" });
    }, [hash, booking]);
    if (!validExperienceId(bookingId)) return <Empty ar={ar} explore={false} title={ar ? "حجز غير صالح" : "Invalid booking"} />;
    if (!booking) return <>
        <Link className="yt-account-back" to={accountListPath(filter, page)}>{ar ? "العودة لحجوزاتي" : "Back to my bookings"}</Link>
        {state.status === "missing" ? <Empty ar={ar} explore={false} title={ar ? "الحجز غير موجود" : "Booking not found"} text={ar ? "لا يتوفر هذا الحجز في حسابك." : "This reservation is not available in your account."} />
            : <LoadBox ar={ar} error={state.status === "error"} onRetry={refresh} />}
        {message && <p role="status" className="yt-account-note">{message}</p>}
    </>;
    const slot = booking.availability_slot, service = slot?.service, business = service?.business;
    const payment = accountPaymentPath(booking);
    const policy = booking.cancellation_policy_snapshot;
    const policyText = typeof policy === "string" ? policy : ar ? policy?.description_ar || policy?.text_ar || policy?.description_en || policy?.text_en
        : policy?.description_en || policy?.text_en || policy?.description_ar || policy?.text_ar;
    return <>
        <Link className="yt-account-back" to={accountListPath(filter, page)}>{ar ? "العودة لحجوزاتي" : "Back to my bookings"}</Link>
        <header className="yt-account-welcome"><div><h1>{nameFor(service, ar) || (ar ? "تفاصيل الحجز" : "Booking details")}</h1><p>{nameFor(business, ar)}</p></div><Badge booking={booking} ar={ar} /></header>
        <section className="yt-account-panel"><h2>{ar ? "تفاصيل الحجز" : "Booking details"}</h2>
            <div className="yt-account-facts">
                <div><small>{ar ? "رقم الحجز" : "Reference"}</small><b dir="ltr">{booking.booking_number}</b></div>
                <div><small>{ar ? "الإجمالي" : "Total amount"}</small><b>{amount(booking.total_amount, ar)}</b></div>
                <div><small>{ar ? "موعد البداية" : "Starts"}</small><b>{dateTime(slot?.starts_at, ar)}</b></div>
                <div><small>{ar ? "موعد الانتهاء" : "Ends"}</small><b>{dateTime(slot?.ends_at, ar)}</b></div>
                <div><small>{ar ? "الكمية" : "Quantity"}</small><b>{booking.quantity} / {pricingUnit(service?.pricing_unit, ar)}</b></div>
                <div><small>{ar ? "الموقع" : "Location"}</small><b>{nameFor(business?.location, ar) || "—"}</b></div>
                <div><small>{ar ? "الخصم" : "Discount"}</small><b>{amount(booking.discount_amount, ar)}</b></div>
                {booking.deposit_amount != null && <div><small>{ar ? "العربون" : "Deposit"}</small><b>{amount(booking.deposit_amount, ar)}</b></div>}
            </div>
            <div className="yt-account-actions">{payment && <Link className="yt-account-button" to={payment}>{ar ? "متابعة الدفع التجريبي" : "Resume sandbox payment"}</Link>}
                <Link className="yt-account-button outline" to={paymentPath("all",1,booking.id)}>{ar ? "سجل مدفوعات الحجز" : "Booking payment history"}</Link></div>
            {accountBookingStatus(booking) === "pending_payment" && <p className="yt-account-note">{ar ? "مهلة الحجز حتى: " : "Reservation hold until: "}{dateTime(booking.expires_at, ar)}</p>}
        </section>
        {booking.status === "completed" && <BookingReviewPanel ar={ar} booking={booking} onRefresh={refresh} />}
        <section className="yt-account-panel"><h2>{ar ? "الإلغاء" : "Cancellation"}</h2>
            <p>{policyText || (policy && Object.keys(policy).length ? ar ? "توجد شروط خاصة تتطلب مراجعة مقدم الخدمة." : "Provider-specific conditions require review."
                : ar ? "لم يتم نشر شروط خاصة." : "No specific cancellation conditions have been published.")}</p>
            {booking.can_cancel ? confirm ? <div className="yt-account-confirm" role="group" aria-label={ar ? "تأكيد الإلغاء" : "Confirm cancellation"}>
                <p>{ar ? "هل أنت متأكد؟ سيتم إلغاء الحجز وتحرير السعة." : "Are you sure? This will cancel the reservation and release its capacity."}</p>
                <label>{ar ? "سبب الإلغاء (اختياري)" : "Reason (optional)"}
                    <textarea maxLength={1000} rows={3} value={reason} disabled={busy} onChange={e => setReason(e.target.value)} /></label>
                <div className="yt-account-actions"><button type="button" className="yt-account-button danger" disabled={busy} onClick={cancel}>{busy ? ar ? "جاري الإلغاء…" : "Cancelling…" : ar ? "تأكيد الإلغاء" : "Confirm cancellation"}</button>
                    <button type="button" className="yt-account-button outline" disabled={busy} onClick={() => setConfirm(false)}>{ar ? "الاحتفاظ بالحجز" : "Keep booking"}</button></div></div>
                : <button type="button" className="yt-account-button danger outline" onClick={() => { setConfirm(true); setMessage(""); }}>{ar ? "إلغاء الحجز" : "Cancel booking"}</button>
                : <p className="yt-account-note">{ar ? "الإلغاء الذاتي غير متاح حسب حالة الحجز وشروطه الحالية." : "Self-service cancellation is unavailable under the current booking status and conditions."}</p>}
            {message && <p role="status" className="yt-account-note">{message}</p>}
            <button type="button" className="yt-account-button outline" disabled={busy} onClick={refresh}>{ar ? "تحديث الحالة" : "Refresh status"}</button>
        </section>
    </>;
}

export default function CustomerAccountPage() {
    const { language } = useOutletContext();
    const ar = language === "ar";
    const { user, loading } = useAuth();
    const location = useLocation();
    const { bookingId, outingId } = useParams();
    const outings = /^\/account\/outings(?:\/|$)/.test(location.pathname);
    const [search] = useSearchParams();
    const filter = accountFilter(search.get("filter")), page = accountPage(search.get("page"));
    const payments = location.pathname.replace(/\/$/, "") === "/account/payments";
    const notifications = location.pathname.replace(/\/$/, "") === "/account/notifications";
    const reports = location.pathname.replace(/\/$/, "") === "/account/reports";
    const reviews = location.pathname.replace(/\/$/, "") === "/account/reviews";
    const reviewsView = reviewView(search.get("view")), reviewsPage = reviewPage(search.get("page"));
    const saved = location.pathname === "/account/saved" || location.pathname === "/account/saved/";
    const savedType = favoriteType(search.get("type")), savedPage = favoritePage(search.get("page"));
    const ownerApplication = location.pathname.replace(/\/$/, "") === "/account/owner-application";
    const settings = location.pathname.replace(/\/$/, "") === "/account/settings";
    const overview = location.pathname === "/account" || location.pathname === "/account/";
    if (loading) return <div className="yt-account"><LoadBox ar={ar} /></div>;
    if (!user) return <Navigate to={customerAuthPath("login", location.pathname + location.search)} replace />;
    if (!canAccessPortal(user, "customer")) return <div className="yt-account"><Empty ar={ar} title={ar ? "هذه الصفحة لحسابات العملاء" : "This page is for customer accounts"} text={ar ? "استخدم حساب عميل للوصول إلى حجوزاتك." : "Use a customer account to access reservations."} /></div>;
    const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
    return <div className="yt-account">
        <nav className="yt-account-crumb" aria-label={ar ? "مسار التنقل" : "Breadcrumb"}><Link to="/">{ar ? "الرئيسية" : "Home"}</Link><span>›</span>
            <Link to="/account">{ar ? "حسابي" : "My account"}</Link><span>›</span>
            <span aria-current="page">{ownerApplication ? ar ? "طلب الانضمام" : "Owner application" : settings ? ar ? "الإعدادات" : "Settings" : overview ? ar ? "نظرة عامة" : "Overview" : outings ? ar ? "طلعاتي" : "My outings" : payments ? ar ? "مدفوعاتي" : "My payments" : notifications ? ar ? "الإشعارات" : "Notifications" : reports ? ar ? "بلاغاتي" : "My reports" : reviews ? ar ? "تقييماتي" : "My reviews" : saved ? ar ? "المفضلة" : "Saved items" : ar ? "حجوزاتي" : "My bookings"}</span></nav>
        <div className="yt-account-layout">
            <aside className="yt-account-side"><div className="yt-account-profile"><ProfileAvatar user={user} variant="sidebar"/>
                <div><b>{name || (ar ? "حسابي" : "My account")}</b><small>{ar ? "عميل" : "Customer"}</small></div></div>
                <nav aria-label={ar ? "أقسام الحساب" : "Account sections"}>
                    <NavLink end to="/account"><Compass size={19} aria-hidden="true" />{ar ? "نظرة عامة" : "Overview"}</NavLink>
                    <NavLink to="/account/bookings"><CalendarDays size={19} aria-hidden="true" />{ar ? "حجوزاتي" : "My bookings"}</NavLink>
                    <NavLink to="/account/notifications"><Bell size={19} aria-hidden="true" />{ar ? "الإشعارات" : "Notifications"}</NavLink>
                    <NavLink to="/account/payments"><Wallet size={19} aria-hidden="true" />{ar ? "مدفوعاتي" : "My payments"}</NavLink>
                    <NavLink to="/planner#plans"><CalendarRange size={19} aria-hidden="true" />{ar ? "خططي" : "My plans"}</NavLink>
                    <NavLink to="/account/outings"><Users size={19} aria-hidden="true" />{ar ? "طلعاتي" : "My outings"}</NavLink>
                    <NavLink to="/account/reviews"><Star size={19} aria-hidden="true" />{ar ? "تقييماتي" : "My reviews"}</NavLink>
                    <NavLink to="/account/reports"><Flag size={19} aria-hidden="true" />{ar ? "بلاغاتي" : "My reports"}</NavLink>
                    <NavLink to="/account/owner-application"><Handshake size={19} aria-hidden="true" />{ar ? "انضم كشريك" : "Become a partner"}</NavLink>
                    <NavLink to="/account/settings"><Settings size={19} aria-hidden="true" />{ar ? "إعدادات الحساب" : "Account settings"}</NavLink>
                    <NavLink to="/account/saved"><Heart size={19} aria-hidden="true" />{ar ? "المفضلة" : "Saved items"}</NavLink>
                </nav></aside>
            <div className="yt-account-content" key={user.id}>
                {ownerApplication ? <OwnerApplication ar={ar} /> : settings ? <CustomerSettings ar={ar} /> : overview ? <Overview ar={ar} user={user} /> : outings ? <MyOutings ar={ar} id={outingId} /> : payments ? <CustomerPayments ar={ar} /> : notifications ? <CustomerNotifications ar={ar} /> : reports ? <CustomerReports ar={ar} /> : reviews ? <CustomerReviews ar={ar} view={reviewsView} page={reviewsPage} /> : saved ? <SavedItems key={`${savedType}:${savedPage}`} ar={ar} type={savedType} page={savedPage} /> : bookingId ? <BookingDetail key={bookingId} ar={ar} bookingId={bookingId} filter={filter} page={page} />
                    : <BookingList key={`${filter}:${page}`} ar={ar} filter={filter} page={page} />}
            </div>
        </div>
    </div>;
}
