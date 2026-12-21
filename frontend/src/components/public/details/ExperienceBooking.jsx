import { useEffect, useRef, useState } from "react";
import { CalendarDays, Clock, ArrowRight, ShieldCheck, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { bookingResume, customerAuthPath, customerBookingReturn } from "../../../utils/customerAuthRules.mjs";
import useAuth from "../../../hooks/useAuth";
import { canAccessPortal } from "../../../utils/authRules";
import { getJordanDate, isSearchDate } from "../../../utils/publicSearchRules.mjs";
import { initialBookingDate, usableSlots, estimateTotal, priceInFils, formatFils, pricingUnit } from "../../../utils/experienceDetailsRules.mjs";
import { getExperienceAvailability, previewExperienceBooking } from "../../../services/experienceDetailsService";

const jordanZone = "Asia/Amman";

function SlotPicker({ experience, date, language, onDateChange, today, resume, exploreReturn }) {
    const ar = language === "ar";
    const locale = ar ? "ar-JO" : "en-JO";
    const { user, loading: authLoading } = useAuth();
    const canBook = canAccessPortal(user, "customer");
    const navigate = useNavigate();
    const resumeSlotId = resume?.slotId;
    const resumeUnits = resume?.quantity;
    const [resumeNotice, setResumeNotice] = useState(false);
    const [state, setState] = useState({ status: "loading", slots: [], more: false, nextPage: 2 });
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [selected, setSelected] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [nextDate, setNextDate] = useState("idle");
    const [quoteState, setQuoteState] = useState({ status: "idle", quote: null });
    const actionRef = useRef(null);
    const slot = state.slots.find(item => String(item.id) === selected);
    const capacity = Math.min(Number(slot?.remaining_capacity || 0), 1000);
    const total = slot ? estimateTotal(slot.price, quantity, capacity) : null;
    const unit = pricingUnit(experience.pricing_unit, ar);
    const unitPrice = priceInFils(slot?.price ?? experience.price);

    useEffect(() => {
        const controller = new AbortController();
        async function loadSlots() {
            try {
                let at = page;
                let payload = await getExperienceAvailability(experience.id, date, at, controller.signal);
                let items = usableSlots(payload, date, new Date());
                const restoring = page === 1 && retry === 0 && Boolean(resumeSlotId);
                // A saved selection is only a hint. Re-fetch availability and locate the slot.
                while (restoring && !items.some(item => String(item.id) === resumeSlotId) && payload.next_page_url && at < 20) {
                    at += 1;
                    payload = await getExperienceAvailability(experience.id, date, at, controller.signal);
                    items = [...items, ...usableSlots(payload, date, new Date())];
                    if (controller.signal.aborted) return;
                }
                if (controller.signal.aborted) return;
                setState(previous => ({
                    status: "ready",
                    slots: page === 1 ? items : [...new Map([...previous.slots, ...items].map(item => [String(item.id), item])).values()],
                    more: Boolean(payload.next_page_url),
                    nextPage: at + 1
                }));
                if (restoring) {
                    const match = items.find(item => String(item.id) === resumeSlotId);
                    if (match) {
                        setSelected(String(match.id));
                        setQuantity(Math.min(resumeUnits, Number(match.remaining_capacity), 1000));
                    }
                    setResumeNotice(!match || resumeUnits > Number(match.remaining_capacity));
                }
            } catch (error) {
                if (!controller.signal.aborted) setState(previous => ({
                    ...previous, status: [404, 422].includes(error.response?.status) ? "unavailable" : "error"
                }));
            }
        }
        loadSlots();
        return () => controller.abort();
    }, [experience.id, date, page, retry, resumeSlotId, resumeUnits]);

    useEffect(() => () => actionRef.current?.abort(), []);

    function resetQuote() {
        actionRef.current?.abort();
        setQuoteState({ status: "idle", quote: null });
    }

    function selectSlot(value) {
        resetQuote();
        setSelected(value);
        setQuantity(1);
        setResumeNotice(false);
    }

    function changeQuantity(value) {
        if (value < 1 || value > capacity) return;
        resetQuote();
        setQuantity(value);
    }

    function refresh() {
        resetQuote();
        setSelected("");
        setNextDate("idle");
        setQuantity(1);
        setState({ status: "loading", slots: [], more: false, nextPage: 2 });
        setResumeNotice(false);
        setPage(1);
        setRetry(value => value + 1);
    }

    async function findNextDate() {
        actionRef.current?.abort();
        const controller = new AbortController();
        actionRef.current = controller;
        setNextDate("loading");
        try {
            const payload = await getExperienceAvailability(experience.id, "", 1, controller.signal);
            const next = usableSlots(payload, "", new Date())[0];
            if (!controller.signal.aborted) {
                const value = next ? getJordanDate(new Date(next.starts_at)) : "";
                if (value && value !== date) onDateChange(value);
                else setNextDate(value ? "same" : "empty");
            }
        } catch {
            if (!controller.signal.aborted) setNextDate("error");
        }
    }

    async function requestQuote() {
        if (!canBook || !slot || total === null || quoteState.status === "loading") return;
        actionRef.current?.abort();
        const controller = new AbortController();
        actionRef.current = controller;
        setQuoteState({ status: "loading", quote: null });
        try {
            const quote = await previewExperienceBooking(slot.id, quantity, controller.signal);
            if (priceInFils(quote?.total_amount) === null || priceInFils(quote?.unit_price) === null
                || Number(quote?.availability_slot_id) !== Number(slot.id)
                || Number(quote?.quantity) !== quantity || quote?.currency !== "JOD") {
                throw new Error("Invalid booking quote.");
            }
            if (!controller.signal.aborted) setQuoteState({ status: "ready", quote });
        } catch (error) {
            if (!controller.signal.aborted) {
                const status = error.response?.status;
                setQuoteState({ status: [404, 409, 422].includes(status) ? "conflict" : "error", quote: null });
            }
        }
    }

    function continueBooking() {
        if (canBook) { requestQuote(); return; }
        navigate(customerAuthPath("login", customerBookingReturn(experience.id, date, slot?.id, quantity), exploreReturn));
    }

    const time = new Intl.DateTimeFormat(locale, {
        timeZone: jordanZone, hour: "numeric", minute: "2-digit"
    });
    const dateLabel = new Intl.DateTimeFormat(locale, { timeZone: jordanZone, month: "short", day: "numeric" });

    function timeLabel(item) {
        const start = new Date(item.starts_at);
        const end = new Date(item.ends_at);
        return `${time.format(start)} – ${getJordanDate(start) !== getJordanDate(end) ? dateLabel.format(end) + " " : ""}${time.format(end)} · ${formatFils(priceInFils(item.price), language)}`;
    }

    return (
        <div className="yt-detail-booking-card">
            <div className="yt-detail-book-price">
                <small>{slot ? ar ? "سعر الموعد" : "Selected slot price" : ar ? "السعر الأساسي" : "Base price"}</small>
                <div><strong>{formatFils(unitPrice, language)}</strong><span> / {unit}</span></div>
            </div>
            <h2>{ar ? "اختر موعدك" : "Choose your date"}</h2>
            <label className="yt-detail-book-label">
                {ar ? "التاريخ" : "Date"}
                <span className="yt-detail-book-field"><CalendarDays size={19} aria-hidden="true" />
                    <input type="date" min={today} max="9998-12-31" value={date}
                        onChange={event => {
                            if (isSearchDate(event.target.value) && event.target.value >= today) onDateChange(event.target.value);
                        }} />
                </span>
            </label>
            <label className="yt-detail-book-label">
                {ar ? "الموعد المتاح" : "Available time"}
                <span className="yt-detail-book-field"><Clock size={19} aria-hidden="true" />
                    <select value={selected} disabled={!state.slots.length || state.status !== "ready"}
                        onChange={event => selectSlot(event.target.value)}>
                        <option value="">{ar ? "اختر موعداً" : "Choose a time"}</option>
                        {state.slots.map(item => <option key={item.id} value={item.id}>{timeLabel(item)}</option>)}
                    </select>
                </span>
            </label>
            {state.status === "loading" && <p className="yt-detail-book-note" role="status">{ar ? "جاري تحميل المواعيد…" : "Loading available times…"}</p>}
            {["error", "unavailable"].includes(state.status) && <div role="alert" className="yt-detail-book-error">
                <p>{ar ? "تعذر تحميل المواعيد. تحقق من التاريخ وحاول مجدداً." : "Unable to load times. Check the date and try again."}</p>
                <button type="button" className="yt-detail-text-button" onClick={refresh}>{ar ? "إعادة المحاولة" : "Retry"}</button>
            </div>}
            {state.status === "ready" && !state.slots.length && <div className="yt-detail-book-note">
                <p>{ar ? "لا توجد مواعيد متاحة في هذا اليوم." : "No available times on this date."}</p>
                <button type="button" className="yt-detail-text-button" disabled={nextDate === "loading"} onClick={findNextDate}>
                    {nextDate === "loading" ? ar ? "جاري البحث…" : "Searching…" : ar ? "أقرب موعد متاح" : "Find next available date"}
                </button>
                {nextDate === "empty" && <p role="status">{ar ? "لا توجد مواعيد قادمة حالياً." : "No upcoming times are available."}</p>}
                {["same", "error"].includes(nextDate) && <p role="status">{ar ? "يرجى تحديث المواعيد." : "Please refresh availability."}</p>}
            </div>}
            {state.more && state.status === "ready" && <button type="button" className="yt-detail-text-button" onClick={() => {
                resetQuote(); setState(previous => ({ ...previous, status: "loading" })); setPage(state.nextPage);
            }}>{ar ? "تحميل مواعيد أخرى" : "Load more times"}</button>}
            {resumeNotice && <p className="yt-detail-book-note" role="status">{ar ? "تغير توفر الموعد أو الكمية. راجع اختيارك قبل المتابعة." : "Availability or capacity changed. Review your selection before continuing."}</p>}
            {slot && <p className="yt-detail-available" role="status"><Check size={15} aria-hidden="true" />
                {ar ? `${slot.remaining_capacity} وحدة متاحة` : `${slot.remaining_capacity} units available`}</p>}
            <div className="yt-detail-quantity">
                <div><b>{experience.pricing_unit === "per_person" ? ar ? "عدد الأشخاص" : "Guests" : ar ? "الكمية" : "Quantity"}</b><small>{ar ? "سعر الوحدة" : "Price per"} {unit}</small></div>
                <div className="yt-detail-counter">
                    <button type="button" aria-label={ar ? "تقليل الكمية" : "Decrease quantity"} disabled={!slot || quantity <= 1} onClick={() => changeQuantity(quantity - 1)}>−</button>
                    <b aria-live="polite">{quantity}</b>
                    <button type="button" aria-label={ar ? "زيادة الكمية" : "Increase quantity"} disabled={!slot || quantity >= capacity} onClick={() => changeQuantity(quantity + 1)}>+</button>
                </div>
            </div>
            <div className="yt-detail-estimate">
                {slot && <div><span>{formatFils(unitPrice, language)} × {quantity}</span><b>{formatFils(total, language)}</b></div>}
                <div className="yt-detail-estimate-total"><b>{ar ? "الإجمالي التقديري" : "Estimated total"}</b><strong>{formatFils(total, language)}</strong></div>
                {slot && total === null && <p role="alert">{ar ? "الكمية أو الإجمالي غير صالح." : "Invalid quantity or total."}</p>}
            </div>
            <button className="yt-button yt-button-primary yt-detail-book-cta" type="button"
                disabled={authLoading || !slot || total === null || state.status !== "ready" || quoteState.status === "loading"}
                onClick={continueBooking}>
                {quoteState.status === "loading" ? ar ? "جاري التحقق…" : "Checking…"  : !canBook ? ar ? "سجّل الدخول للمتابعة" : "Sign in to continue" : ar ? "متابعة الحجز" : "Continue to booking"} <ArrowRight size={19} aria-hidden="true" />
            </button>
            {!canBook && !authLoading && <p className="yt-detail-book-note" role="status">
                {ar ? "سجّل الدخول للمتابعة. سنحتفظ بالموعد والكمية." : "Sign in to continue. We will keep your chosen date, time and quantity."}
            </p>}
            <p className="yt-detail-secure"><ShieldCheck size={15} aria-hidden="true" /> {ar ? "يؤكد الخادم السعر والتوفر" : "Final price and availability checked by the server"}</p>
            {quoteState.status === "ready" && <div className="yt-detail-quote" role="status">
                <b>{ar ? "عرض السعر المؤكد من الخادم" : "Server-verified quote"}</b>
                <strong>{formatFils(priceInFils(quoteState.quote.total_amount), language)}</strong>
                {quoteState.quote.deposit_amount != null && <p>{ar ? "العربون" : "Deposit"}: {formatFils(priceInFils(quoteState.quote.deposit_amount), language)}</p>}
                <p>{ar ? "لم يتم إنشاء حجز أو خصم أي مبلغ. إتمام الحجز في المرحلة القادمة." : "No booking or payment was created. Checkout is the next stage."}</p>
            </div>}
            {["conflict", "error"].includes(quoteState.status) && <div className="yt-detail-book-error" role="alert">
                <p>{quoteState.status === "conflict" ? ar ? "تعذر اعتماد الاختيار. حدّث المواعيد وتحقق من الكمية." : "Selection could not be verified. Refresh availability and quantity." : ar ? "تعذر التحقق من السعر." : "Unable to verify the quote."}</p>
                <button className="yt-detail-text-button" type="button" onClick={refresh}>{ar ? "تحديث المواعيد" : "Refresh availability"}</button>
            </div>}
        </div>
    );
}

export default function ExperienceBooking({ experience, language, searchDate, resumeSlot, resumeQuantity, exploreReturn }) {
    const ar = language === "ar";
    const [today, setToday] = useState(() => getJordanDate(new Date()));
    const [date, setDate] = useState(() => initialBookingDate(searchDate, new Date()));
    const resume = date === searchDate ? bookingResume(searchDate, resumeSlot, resumeQuantity) : null;
    const bookable = experience.is_bookable && experience.business?.type === "commercial";

    function changeDate(value) {
        const now = getJordanDate(new Date());
        setToday(now);
        setDate(isSearchDate(value) && value >= now ? value : now);
    }

    return (
        <aside className="yt-detail-booking" aria-label={ar ? "الحجز" : "Booking"}>
            {bookable ? <SlotPicker key={date} experience={experience} language={language} date={date}
                today={today} onDateChange={changeDate} resume={resume} exploreReturn={exploreReturn} /> : (
                <div className="yt-detail-booking-card">
                    <div className="yt-detail-book-price"><small>{ar ? "السعر الأساسي" : "Base price"}</small>
                        <div><strong>{formatFils(priceInFils(experience.price), language)}</strong><span> / {pricingUnit(experience.pricing_unit, ar)}</span></div>
                    </div>
                    <h2>{ar ? "الحجز الإلكتروني غير متاح" : "Online booking unavailable"}</h2>
                    <p className="yt-detail-book-note">{ar ? "يمكنك الاطلاع على معلومات التجربة." : "You can still explore the experience information."}</p>
                </div>
            )}
        </aside>
    );
}
