import api from "../../services/api";
import { offerSuffix } from "../../utils/promotions.mjs";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import { canAccessPortal } from "../../utils/authRules";
import { bookingResume, customerAuthPath, customerBookingReturn } from "../../utils/customerAuthRules.mjs";
import { formatFils, pricingUnit, validExperienceId } from "../../utils/experienceDetailsRules.mjs";
import { checkoutPath, checkoutTotals, checkoutStorageKey, isCheckoutBooking, isCheckoutQuote, validAttempt } from "../../utils/checkoutRules.mjs";
import { getExperience, previewExperienceBooking } from "../../services/experienceDetailsService";
import { createCheckoutBooking, getCheckoutBooking, paySandboxBooking } from "../../services/checkoutService";
import "../../styles/public/pages/checkout.css";

function readAttempt(key) {
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return { attempt: null, blocked: false };
        const value = JSON.parse(raw);
        return validAttempt(value) ? { attempt: value, blocked: false } : { attempt: null, blocked: true };
    } catch {
        return { attempt: null, blocked: true };
    }
}
function localName(item, ar) {
    return ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
}
function policyText(policy, ar) {
    if (typeof policy === "string" && policy.trim()) return policy;
    const text = ar ? policy?.description_ar || policy?.text_ar || policy?.description_en || policy?.text_en
        : policy?.description_en || policy?.text_en || policy?.description_ar || policy?.text_ar;
    if (typeof text === "string" && text.trim()) return text;
    return policy && Object.keys(policy).length
        ? ar ? "توجد شروط خاصة تتطلب مراجعة مقدم الخدمة." : "Provider-specific terms require review."
        : ar ? "لم يتم نشر شروط إلغاء خاصة." : "No specific cancellation terms have been published.";
}

function CheckoutContent({ promo, offerId, id, language, date, slotId, quantity, requestedBooking, userId, returnTo }) {
    const ar = language === "ar";
    const navigate = useNavigate();
    const selection = { slotId, quantity };
    const storageKey = checkoutStorageKey(userId, id, selection)+(offerId?":offer:"+offerId:"");
    const [stored, setStored] = useState(() => readAttempt(storageKey));
    const [data, setData] = useState({ experience: null, quote: null, booking: null, status: "loading" });
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [conflict, setConflict] = useState(false);
    const [reload, setReload] = useState(0);
    const lock = useRef(false);
    const bookingId = requestedBooking || stored.attempt?.bookingId;
    const recover = Boolean(stored.attempt && !bookingId);
    const editPath = customerBookingReturn(id, date, slotId, quantity)+promo;

    useEffect(() => {
        const controller = new AbortController();
        const selection = { slotId, quantity };
        async function load() {
            try {
                const experience = await getExperience(id, controller.signal).catch(error => {
                    if (bookingId || recover) return null;
                    throw error;
                });
                if (experience && String(experience.id) !== id) throw new Error("Invalid experience");
                if (!experience && !bookingId && !recover) throw new Error("Missing experience");
                if (bookingId) {
                    const booking = await getCheckoutBooking(bookingId, controller.signal);
                    if (!isCheckoutBooking(booking, id, selection, bookingId)) throw new Error("Invalid booking");
                    if (!controller.signal.aborted) setData({ experience, booking, quote: null, status: "ready" });
                } else if (recover) {
                    if (!controller.signal.aborted) setData({ experience, booking: null, quote: null, status: "recover" });
                } else {
                    if (offerId) await api.get("/sanctum/csrf-cookie", {signal:controller.signal});
                    const quote = offerId ? (await api.post("/api/customer/bookings/preview",{availability_slot_id:Number(slotId),quantity,offer_id:offerId},{signal:controller.signal})).data.data : await previewExperienceBooking(slotId, quantity, controller.signal);
                    if (Number(quote?.offer_id??0)!==offerId || !isCheckoutQuote(quote, id, selection)) throw new Error("Invalid quote");
                    if (!controller.signal.aborted) setData({ experience, booking: null, quote, status: "ready" });
                }
            } catch {
                if (!controller.signal.aborted) setData({ experience: null, quote: null, booking: null, status: "error" });
            }
        }
        load();
        return () => controller.abort();
    }, [offerId, id, slotId, quantity, bookingId, recover, reload]);

    function refresh() {
        setMessage("");
        setData(previous => ({ ...previous, status: "loading" }));
        setReload(value => value + 1);
    }

    async function create() {
        if (lock.current || bookingId || stored.blocked || (!data.quote && !stored.attempt)) return;
        lock.current = true;
        setBusy(true);
        setMessage("");
        setConflict(false);
        try {
            const attempt = stored.attempt || { key: crypto.randomUUID(), fingerprint: data.quote.checkout_fingerprint };
            // Persist before sending. Failed storage means no booking request is sent.
            sessionStorage.setItem(storageKey, JSON.stringify(attempt));
            setStored({ attempt, blocked: false });
            const booking = await createCheckoutBooking({
                availability_slot_id: Number(slotId), quantity, ...(offerId?{offer_id:offerId}:{}),
                checkout_key: attempt.key, expected_quote: attempt.fingerprint
            });
            if (!validExperienceId(booking?.id) || Number(booking.availability_slot_id) !== Number(slotId)
                || Number(booking.offer_id??0)!==offerId || Number(booking.quantity) !== quantity) throw new Error("Invalid booking response");
            // Store the successful reference before navigating; subsequent reads are GET only.
            sessionStorage.setItem(storageKey, JSON.stringify({ ...attempt, bookingId: booking.id }));
            navigate(checkoutPath(id, date, slotId, quantity, booking.id)+promo, { replace: true, state: { returnTo } });
        } catch (error) {
            const rejected = error?.response?.status === 409 || error?.response?.status === 422;
            setConflict(rejected);
            setMessage(rejected
                ? ar ? "رفض الخادم الطلب. راجع السعر والتوفر قبل محاولة جديدة." : "The server rejected the request. Recheck price and availability before a new attempt."
                : ar ? "تعذر تأكيد نتيجة الطلب. أعد نفس الطلب فقط لتجنب حجز مكرر." : "The request outcome is uncertain. Retry the same request to avoid duplicate bookings.");
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    function discardRejected() {
        if (!conflict || lock.current || bookingId) return;
        try {
            sessionStorage.removeItem(storageKey);
            setStored({ attempt: null, blocked: false });
            setConflict(false);
            refresh();
        } catch {
            setMessage(ar ? "تعذر تحديث حالة الطلب المحفوظة." : "Unable to reset the saved request.");
        }
    }

    async function pay() {
        const booking = data.booking;
        if (lock.current || !booking || booking.status !== "pending_payment" || !booking.sandbox_payment_available) return;
        if (!booking.expires_at || new Date(booking.expires_at).getTime() <= Date.now()) {
            setMessage(ar ? "انتهت مهلة الحجز. حدّث الحالة." : "The reservation hold has expired. Refresh status.");
            return;
        }
        lock.current = true;
        setBusy(true);
        setMessage("");
        try {
            await paySandboxBooking(booking.id);
            const current = await getCheckoutBooking(booking.id);
            if (!isCheckoutBooking(current, id, selection, booking.id)) throw new Error("Invalid booking");
            setData(previous => ({ ...previous, booking: current }));
        } catch {
            // A transport failure does not establish a payment outcome.
            setMessage(ar ? "تعذر تأكيد نتيجة الدفع التجريبي. حدّث حالة الحجز قبل إعادة المحاولة." : "Sandbox payment outcome could not be verified. Refresh booking status before retrying.");
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    const booking = data.booking;
    const quote = data.quote;
    const value = booking || quote;
    const totals = checkoutTotals(value);
    const pending = booking?.status === "pending_payment";
    const confirmed = booking?.status === "confirmed";
    const stage = confirmed ? 3 : booking ? 2 : 1;
    const slot = booking?.availability_slot || quote;
    const title = localName(data.experience, ar) || (ar ? "التجربة المحجوزة" : "Booked experience");
    const provider = localName(data.experience?.business, ar);
    const category = localName(data.experience?.category, ar);
    const money = amount => formatFils(amount, language);
    const fmtDate = value => {
        const time = new Date(value);
        return value && Number.isFinite(time.getTime()) ? new Intl.DateTimeFormat(ar ? "ar-JO" : "en-JO", {
            timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short"
        }).format(time) : "—";
    };
    const paymentLabels = { full_payment: ar ? "دفع كامل" : "Full payment", deposit: ar ? "عربون" : "Deposit",
        pay_on_arrival: ar ? "دفع عند الوصول" : "Pay on arrival", free_reservation: ar ? "حجز مجاني" : "Free reservation" };

    return <div className="yt-checkout">
        <nav className="yt-checkout-crumb" aria-label={ar ? "مسار التنقل" : "Breadcrumb"}>
            <Link to="/">{ar ? "الرئيسية" : "Home"}</Link><span>›</span>
            <Link to={returnTo}>{ar ? "استكشف" : "Explore"}</Link><span>›</span>
            {!bookingId && !recover && <><Link to={editPath} state={{ returnTo }}>{ar ? "تفاصيل التجربة" : "Experience details"}</Link><span>›</span></>}
            <span aria-current="page">{ar ? "الحجز" : "Booking"}</span>
        </nav>
        <header className="yt-checkout-intro"><h1>{confirmed ? ar ? "تم تأكيد الحجز" : "Booking confirmed"
            : booking ? ar ? "حالة الحجز" : "Booking status" : ar ? "راجع حجزك" : "Review your booking"}</h1>
            <p>{booking ? ar ? "تظهر الحالة المسجلة لدى الخادم." : "Status verified by the server." : ar ? "راجع التفاصيل قبل إنشاء الحجز." : "Review the details before creating your reservation."}</p></header>
        <ol className="yt-checkout-steps" aria-label={ar ? "مراحل الحجز" : "Booking progress"}>
            {[ar ? "المراجعة" : "Review", ar ? "الدفع" : "Payment", ar ? "التأكيد" : "Confirmation"].map((label, i) =>
                <li key={i} className={i + 1 === stage ? "current" : i + 1 < stage ? "done" : ""} aria-current={i + 1 === stage ? "step" : undefined}><span>{i + 1 < stage ? <Check size={15} aria-hidden="true" /> : i + 1}</span>{label}</li>)}
        </ol>
        {data.status === "loading" ? <div className="yt-checkout-panel" role="status">{ar ? "جاري التحقق…" : "Verifying…"}</div>
            : data.status === "error" ? <div className="yt-checkout-panel" role="alert">{offerId>0&&!bookingId&&<p>{ar?"راجع مدة العرض والحد الأدنى والموعد.":"Check the offer dates, minimum quantity and availability."} <Link to="/offers">{ar?"العروض":"Offers"}</Link></p>}<p>{ar ? "تعذر التحقق من الحجز أو التوفر." : "Unable to verify booking or availability."}</p>
                <button type="button" className="yt-checkout-button" onClick={refresh}>{ar ? "إعادة المحاولة" : "Retry"}</button>
                {!bookingId && !recover && <Link to={editPath} state={{ returnTo }}>{ar ? "تعديل الاختيار" : "Edit selection"}</Link>}</div>
            : <div className="yt-checkout-grid"><div className="yt-checkout-info">
                <section className="yt-checkout-panel"><h2>{ar ? "طشتك" : "Your outing"}</h2>
                    <div className="yt-checkout-experience"><span className="yt-checkout-thumb">{category || (ar ? "تجربة" : "Experience")}</span><div><h3>{title}</h3><p>{provider}</p></div></div>
                    <div className="yt-checkout-facts">
                        <div><small>{ar ? "الموعد" : "Starts"}</small><b>{fmtDate(slot?.starts_at)}</b></div>
                        <div><small>{ar ? "الانتهاء" : "Ends"}</small><b>{fmtDate(slot?.ends_at)}</b></div>
                        <div><small>{ar ? "الكمية" : "Quantity"}</small><b>{quantity} / {pricingUnit(data.experience?.pricing_unit, ar)}</b></div>
                        <div><small>{ar ? "نوع الدفع" : "Payment type"}</small><b>{paymentLabels[value?.payment_type] || "—"}</b></div>
                    </div></section>
                {quote && !booking && <section className="yt-checkout-panel"><h2>{ar ? "قبل الحجز" : "Before you book"}</h2><h3>{ar ? "سياسة الإلغاء" : "Cancellation policy"}</h3><p>{policyText(quote.cancellation_policy_snapshot, ar)}</p>
                    <p className="yt-checkout-note">{ar ? "يعاد التحقق من السعر والتوفر عند إنشاء الحجز." : "Price and availability are rechecked when the reservation is created."}</p></section>}
                {pending && <section className="yt-checkout-panel"><h2>{ar ? "الدفع التجريبي" : "Sandbox payment"}</h2><p>{ar ? "محاكاة فقط. لا نطلب بيانات بطاقة ولا نخصم مبالغ حقيقية." : "Simulation only. No card details are collected and no real money is charged."}</p><p className="yt-checkout-note">{ar ? "مهلة الحجز حتى:" : "Reservation hold until:"} {fmtDate(booking.expires_at)}</p>
                    {!booking.sandbox_payment_available && <p role="status">{ar ? "الدفع التجريبي غير متاح في هذه البيئة." : "Sandbox payment is unavailable in this environment."}</p>}</section>}
                {booking && <section className="yt-checkout-panel" role="status"><h2>{confirmed ? ar ? "تم التأكيد" : "Confirmed" : ar ? "حالة الطلب" : "Reservation status"}</h2>
                    <b dir="ltr">{booking.booking_number}</b><p>{confirmed ? ar ? "تم تأكيد الحجز من الخادم." : "The server confirmed your reservation."
                        : pending ? ar ? "بانتظار الدفع." : "Pending payment." : booking.status}</p>
                    {confirmed && totals?.due > 0 && booking.sandbox_payment_available && <p>{ar ? "هذه الواجهة تدعم الدفع التجريبي فقط." : "This checkout supports sandbox payment only."}</p>}</section>}
                {recover && !booking && <section className="yt-checkout-panel"><h2>{ar ? "استعادة الطلب السابق" : "Recover previous request"}</h2><p>{ar ? "يوجد طلب محفوظ. إعادة إرساله بنفس المعرف تستعيد الحجز إن أنشئ، أو تكمل الطلب إن لم ينشأ." : "A saved request exists. Retrying the same key retrieves the reservation if created, or completes the original request if it was not created."}</p></section>}
            </div><aside className="yt-checkout-panel yt-checkout-summary"><h2>{ar ? "ملخص الحجز" : "Booking summary"}</h2>
                <div className="yt-checkout-row"><span>{ar ? "المجموع الفرعي" : "Subtotal"}</span><b>{money(totals?.subtotal ?? null)}</b></div>
                <div className="yt-checkout-row"><span>{ar ? "الخصم" : "Discount"}</span><b>{money(totals?.discount ?? null)}</b></div>
                <div className="yt-checkout-row yt-checkout-total"><span>{ar ? "الإجمالي" : "Total"}</span><strong>{money(totals?.total ?? null)}</strong></div>
                {totals && <><div className="yt-checkout-row"><span>{ar ? "المبلغ الإلكتروني" : "Online amount"}</span><b>{money(totals.due)}</b></div>
                    {totals.balance > 0 && <div className="yt-checkout-row"><span>{ar ? "المتبقي حسب الشروط" : "Remaining per terms"}</span><b>{money(totals.balance)}</b></div>}</>}
                {!booking && !stored.blocked && !conflict && <button type="button" className="yt-checkout-button" disabled={busy || (!quote && !recover) || Boolean(quote && totals?.due > 0 && !quote.sandbox_payment_available)} onClick={create}>
                    {busy ? ar ? "جاري الإرسال…" : "Submitting…" : recover ? ar ? "إعادة نفس الطلب" : "Retry same request" : ar ? "إنشاء الحجز" : "Create reservation"} <ArrowRight size={18} aria-hidden="true" /></button>}
                {!booking && quote && totals?.due > 0 && !quote.sandbox_payment_available && <p role="alert">{ar ? "لا توجد بوابة دفع متاحة؛ لا يمكن إنشاء حجز يتطلب الدفع الإلكتروني هنا." : "No payment gateway is available; a payable reservation cannot be created here."}</p>}
                {pending && booking.sandbox_payment_available && <button type="button" className="yt-checkout-button" disabled={busy || Boolean(message)} onClick={pay}>{busy ? ar ? "جاري التحقق…" : "Checking…" : ar ? "تنفيذ دفع تجريبي" : "Simulate payment"}</button>}
                {booking && <button type="button" className="yt-checkout-button outline" disabled={busy} onClick={refresh}>{ar ? "تحديث حالة الحجز" : "Refresh booking status"}</button>}
                {!booking && conflict && <button type="button" className="yt-checkout-button outline" disabled={busy} onClick={discardRejected}>{ar ? "مراجعة عرض جديد" : "Review a new quote"}</button>}
                {stored.blocked && <p role="alert">{ar ? "تعذر الوصول للطلب المحفوظ. لم يتم إرسال حجز جديد." : "Saved request could not be accessed. No new booking request was sent."}</p>}
                {message && <p className="yt-checkout-note" role="alert">{message}</p>}
                {!booking && !recover && !busy && <Link className="yt-checkout-button outline" to={editPath} state={{ returnTo }}>{ar ? "تعديل الاختيار" : "Edit selection"}</Link>}
                {booking && <Link className="yt-checkout-button outline" to={`/account/bookings/${booking.id}`}>{ar ? "عرض الحجز في حسابي" : "View booking in my account"}</Link>}
                {booking && <Link className="yt-checkout-button outline" to={returnTo}>{ar ? "متابعة الاستكشاف" : "Continue exploring"}</Link>}
                <p className="yt-checkout-secure"><ShieldCheck size={15} aria-hidden="true" />{ar ? "السعر والحالة من الخادم" : "Server-verified price and status"}</p>
            </aside></div>}
    </div>;
}

export default function CheckoutPage({ id, language, params, returnTo }) {
    const ar = language === "ar";
    const { user, loading } = useAuth();
    const selection = bookingResume(params.get("date"), params.get("slot"), params.get("qty"));
    const requestedBooking = params.get("booking");
    const promo=offerSuffix(params),offerId=promo?Number(params.get("offer")):0;
    const valid = (!params.has("offer")||offerId) && selection && (!requestedBooking || validExperienceId(requestedBooking));
    if (loading) return <div className="yt-checkout" role="status">{ar ? "جاري التحميل…" : "Loading…"}</div>;
    if (!valid) return <div className="yt-checkout"><h1>{ar ? "اختيار غير صالح" : "Invalid selection"}</h1><Link to={`/experiences/${id}`}>{ar ? "العودة للتجربة" : "Back to experience"}</Link></div>;
    const returnPath = checkoutPath(id, selection.date, selection.slotId, selection.quantity, requestedBooking)+promo;
    if (!canAccessPortal(user, "customer")) return <div className="yt-checkout"><h1>{ar ? "سجّل الدخول للمتابعة" : "Sign in to continue"}</h1><Link className="yt-checkout-button" to={customerAuthPath("login", returnPath, returnTo)}>{ar ? "تسجيل الدخول" : "Sign in"}</Link></div>;
    return <CheckoutContent key={user.id+":"+offerId} promo={promo} offerId={offerId} id={id} language={language} date={selection.date} slotId={selection.slotId} quantity={selection.quantity} requestedBooking={requestedBooking} userId={user.id} returnTo={returnTo} />;
}
