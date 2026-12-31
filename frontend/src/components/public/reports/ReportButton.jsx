import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Flag, X, Check } from "lucide-react";
import useAuth from "../../../hooks/useAuth";
import { canAccessPortal } from "../../../utils/authRules";
import { customerAuthPath } from "../../../utils/customerAuthRules.mjs";
import { reportTypes, reportId, reportTypeLabel, reportReasons, reportPayload } from "../../../utils/customerReportRules.mjs";
import { submitCustomerReport } from "../../../services/customerReportService";
import "../../../styles/public/pages/customer-reports.css";

function ReportDialog({ ar, type, id, name, onClose, returnTo }) {
    const modal = useRef(null), lock = useRef(false);
    const titleId = useId(), reasonId = useId(), descriptionId = useId(), feedbackId = useId();
    const [reason, setReason] = useState("");
    const [description, setDescription] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(null);
    useEffect(() => {
        const element = modal.current;
        if (element && !element.open) element.showModal();
        return () => { if (element?.open) element.close(); };
    }, []);
    const t = (en, arabic) => ar ? arabic : en;
    const errors = {
        validation: t("Choose a reason and add details if you choose Other.", "اختر السبب وأضف التفاصيل عند اختيار سبب آخر."),
        duplicate: t("You already have an open report for this item.", "لديك بلاغ مفتوح لهذا العنصر بالفعل."),
        unavailable: t("This item is no longer available to report.", "هذا العنصر لم يعد متاحاً للإبلاغ."),
        limited: t("Too many reports. Please wait and try again.", "تم إرسال بلاغات كثيرة. انتظر قليلاً وحاول مجدداً."),
        session: t("Your session is no longer available. Sign in again.", "جلستك غير متاحة. سجل الدخول مجدداً."),
        unknown: t("We couldn't confirm submission. Check My reports before trying again.", "تعذر تأكيد الإرسال. تحقق من بلاغاتي قبل إعادة المحاولة."),
    };
    const close = () => { if (!lock.current) onClose(); };
    async function submit(event) {
        event.preventDefault();
        if (lock.current || submitted || ["duplicate", "unavailable", "session", "unknown"].includes(error)) return;
        if (!reportPayload(type, id, reason, description)) { setError("validation"); return; }
        lock.current = true; setBusy(true); setError("");
        try {
            setSubmitted(await submitCustomerReport(type, id, reason, description));
        } catch (err) {
            const status = err.response?.status;
            setError(status === 409 ? "duplicate" : status === 404 ? "unavailable" : status === 429 ? "limited"
                : [401, 403, 419].includes(status) ? "session" : status === 422 ? "validation" : "unknown");
        } finally { lock.current = false; setBusy(false); }
    }
    return <dialog className="yt-report-dialog" ref={modal} aria-labelledby={titleId}
        onCancel={e => { e.preventDefault(); close(); }} dir={ar ? "rtl" : "ltr"}>
        <div className="yt-report-dialog-inner">
            <header className="yt-report-dialog-header"><div className="yt-report-symbol"><Flag size={22} aria-hidden="true" /></div>
                <button type="button" className="yt-report-close" disabled={busy} onClick={close} aria-label={t("Close", "إغلاق")}><X size={21} aria-hidden="true" /></button></header>
            {submitted ? <div role="status" className="yt-report-confirm">
                <Check size={35} aria-hidden="true" /><h2 id={titleId}>{t("Report submitted", "تم إرسال البلاغ")}</h2>
                <p>{t("Our moderation team will review your report. Follow its status in your account.", "سيتم مراجعة بلاغك من قبل فريق الإشراف. تابع حالته من حسابك.")}</p>
                <small>{t("Report reference", "رقم البلاغ")} #{submitted.id}</small>
                <div className="yt-report-actions"><Link className="yt-report-primary" to="/account/reports" onClick={onClose}>{t("View my reports", "عرض بلاغاتي")}</Link>
                    <button type="button" className="yt-report-secondary" onClick={close}>{t("Done", "تم")}</button></div>
            </div> : <>
                <h2 id={titleId}>{t("Report a concern", "الإبلاغ عن مشكلة")}</h2>
                <p className="yt-report-target" dir="auto">{reportTypeLabel(type, ar)}{name ? " · " + name : " #" + Number(id)}</p>
                <p>{t("Tell us what happened so our moderation team can review it. Avoid sharing passwords or sensitive personal details.", "وضح سبب البلاغ ليتمكن فريق الإشراف من مراجعته. تجنب مشاركة كلمات المرور أو البيانات الشخصية الحساسة.")}</p>
                <form onSubmit={submit}>
                    <label htmlFor={reasonId}>{t("Reason", "سبب البلاغ")}</label>
                    <select id={reasonId} required value={reason} disabled={busy} onChange={e => setReason(e.target.value)}>
                        <option value="">{t("Choose a reason", "اختر السبب")}</option>
                        {reportReasons.map(([en, arabic]) => <option key={en} value={en}>{ar ? arabic : en}</option>)}
                    </select>
                    <label htmlFor={descriptionId}>{t("Details", "التفاصيل")} {reason !== "Other" && <small>{t("(optional)", "(اختياري)")}</small>}</label>
                    <textarea id={descriptionId} value={description} disabled={busy} required={reason === "Other"} maxLength={3000}
                        rows={4} onChange={e => setDescription(e.target.value)} />
                    <small className="yt-report-counter">{description.length}/3000</small>
                    {error && <div id={feedbackId} role="alert" className="yt-report-error">{errors[error]}</div>}
                    {["duplicate", "unknown"].includes(error) && <Link to="/account/reports" onClick={onClose}>{t("Check my reports", "تحقق من بلاغاتي")}</Link>}
                    {error === "session" && <Link to={customerAuthPath("login", returnTo)}>{t("Sign in", "تسجيل الدخول")}</Link>}
                    <div className="yt-report-actions"><button className="yt-report-primary" type="submit"
                        disabled={busy || ["duplicate", "unavailable", "session", "unknown"].includes(error)}
                        aria-describedby={error ? feedbackId : undefined}>{busy ? t("Submitting…", "جاري الإرسال…") : t("Submit report", "إرسال البلاغ")}</button>
                        <button type="button" className="yt-report-secondary" disabled={busy} onClick={close}>{t("Cancel", "إلغاء")}</button></div>
                </form>
            </>}
        </div>
    </dialog>;
}
export default function ReportButton({ ar, type, id, name, label }) {
    const { user, loading } = useAuth();
    const location = useLocation();
    const [open, setOpen] = useState(false);
    if (loading || !reportTypes.includes(type) || !reportId(id) || (user && !canAccessPortal(user, "customer"))
        || (type === "user" && Number(user?.id) === Number(id))) return null;
    const returnTo = location.pathname + location.search;
    const text = label || ({ business: ar ? "الإبلاغ عن المكان" : "Report place", trip: ar ? "الإبلاغ عن الطلعة" : "Report outing", review: ar ? "الإبلاغ عن التقييم" : "Report review", user: ar ? "الإبلاغ عن المستخدم" : "Report user" }[type]);
    const content = <><Flag size={15} aria-hidden="true" />{text}</>;
    if (!user) return <Link className="yt-report-link" to={customerAuthPath("login", returnTo)}>{content}</Link>;
    return <><button className="yt-report-link" type="button" onClick={() => setOpen(true)}>{content}</button>
        {open && <ReportDialog ar={ar} type={type} id={id} name={name} onClose={() => setOpen(false)} returnTo={returnTo} />}</>;
}
